-- Draws the lobby or a match from the server's snapshots: the sky and the island, every fighter with their
-- real sprites, projectiles, souls, hit sparks, KO effects and trails, with a camera that follows the action.
-- Everything is 2D on the screen (GUI objects), so it looks exactly like the web game.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Rebirth")
local Config = require(Shared.Config)
local Cosmetics = require(Shared.Cosmetics)
local FIGHTERS = require(Shared.Generated.Fighters)
local StageArt = require(Shared.Generated.StageArt)
local LobbyMap = require(Shared.Generated.LobbyMap)
local BossArt = require(Shared.Generated.BossArt)
local Items = require(Shared.Sim.Items)
local StageHz = require(Shared.Sim.StageHz)
local Gfx = require(script.Parent.Gfx)
local Sprites = require(script.Parent.Sprites)
local Ui = require(script.Parent.Ui)
local BossView = require(script.Parent.BossView)

local Renderer = {}

local gui, world, layers
local snaps = {} -- recent snapshots { t = arrival, s = snapshot }
local roster, rosterBySlot, you, isLobby = {}, {}, 0, true
local fighters = {} -- [slot] = drawn parts
local projPool = {} -- reusable projectile frames
local particles = {}
local shake = 0
local cam = { x = 0, y = -90, z = 1.15 }
local screenW, screenH, unit = 1280, 720, 2 -- unit = screen pixels per game pixel at zoom 1
local queueInfo = nil
local padsDrawn = {}
local padHooks = {} -- per-frame updaters of the pads' labels (remade with the pads)
local onFrameHooks = {}
local now = os.clock
local dimTarget = 1 -- how dark the stage is (1 = not at all; a Limit sets it)

local function c3(hex)
	return Color3.fromRGB(bit32.rshift(hex, 16) % 256, bit32.rshift(hex, 8) % 256, hex % 256)
end
Renderer.c3 = c3

-- world point -> screen point
local function toScreen(x, y)
	local s = unit * cam.z
	return (x - cam.x) * s + screenW / 2, (y - cam.y) * s + screenH / 2, s
end
Renderer.toScreen = toScreen

--------------------------------------------------------------------------- setup
function Renderer.init(screenGui)
	gui = screenGui
	world = Ui.new("Frame", { Name = "World", Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.fromRGB(90, 160, 235), BorderSizePixel = 0, ClipsDescendants = true, ZIndex = 1, Parent = gui })
	layers = {}
	for i, name in { "Sky", "Island", "Back", "Fighters", "Front", "Tags" } do
		layers[name] = Ui.new("Frame", { Name = name, Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, ZIndex = i, Parent = world })
	end
	Renderer.layers = layers -- (client/BackroomsView draws in them)
	-- the dark that falls over the stage during a Limit
	Renderer.dim = Ui.new("Frame", { Name = "Dim", Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.fromRGB(8, 4, 20), BackgroundTransparency = 1, BorderSizePixel = 0, ZIndex = 100, Parent = layers.Back })
	-- STORY: the fog / the bell's dark (a ring of dark round you: a huge stroke on a round frame) and the survive clock
	Renderer.fog = Ui.new("Frame", { Name = "Fog", BackgroundTransparency = 1, AnchorPoint = Vector2.new(0.5, 0.5), Visible = false, ZIndex = 50, Parent = layers.Front }, {
		Ui.new("UICorner", { CornerRadius = UDim.new(0.5, 0) }),
		Ui.new("UIStroke", { Color = Color3.fromRGB(5, 4, 12), Thickness = 1600, Transparency = 0.08 }),
	})
	Renderer.survive = Ui.text({ Text = "", Font = Ui.PIXEL, TextSize = 30, TextColor3 = Ui.WHITE, AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 70), Size = UDim2.fromOffset(500, 40), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 60, Stroke = 3, Visible = false, Parent = gui })
	Renderer.sky = Sprites.newLabel(layers.Sky, 1)
	-- the stage's hazards (Sim/StageHz): drawn over the island and behind the fighters, or in front of them
	Renderer.hzBack = Gfx.new(layers.Island, 3, toScreen)
	Renderer.hzFront = Gfx.new(layers.Front, 6, toScreen)
	-- (and over the whole screen, in the web game's 640 x 360 view: floods, pop-ups on the glass)
	local function view(x, y)
		return x * screenW / 640, y * screenH / 360, screenH / 360
	end
	Renderer.hzScreen = Gfx.new(layers.Front, 40, view)
	Renderer.hzSky = Gfx.new(layers.Sky, 2, view) -- (on the sky, behind the stage: the web game's scroll-factor-0 layers)
	Renderer.banner = Ui.text({ Text = "", Font = Ui.PIXEL, TextSize = 26, TextColor3 = Ui.GOLD, AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 118), Size = UDim2.fromOffset(700, 70),
		TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 61, Stroke = 4, Visible = false, Parent = gui })
	Renderer.tiles = {}
	BossView.init(gui, layers.Island, toScreen, layers.Sky, view)
	Renderer.setStage(Config.LOBBY_STAGE)
end

--- Shows a stage's pictures: its sky and its art tiles (the lobby's SKY CITY is three tiles wide; a match stage is one island).
function Renderer.setStage(id)
	if Renderer.stageId == id then return end
	Renderer.stageId = id
	Renderer.lostOn = 0
	for _, t in Renderer.tiles do t.label:Destroy() end
	Renderer.tiles = {}
	local sky, tiles
	local bossId = string.match(id, "^boss:(.+)$")
	if bossId and BossArt[bossId] then -- a boss arena: what's behind the boss (z 2) and in front of it (z 4)
		local art = BossArt[bossId]
		sky, tiles = art.sky, {}
		for _, t in art.back do table.insert(tiles, { img = t.img, x = t.x, y = t.y, w = t.w, h = t.h, z = 2, base = true }) end
		for _, t in art.front do table.insert(tiles, { img = t.img, x = t.x, y = t.y, w = t.w, h = t.h, z = 4, base = true }) end
		-- a second arena for the boss's last form (HOPPLE's LOST BUILD): shown instead once `bs.v.lost` is on
		for _, t in art.lostFront or {} do table.insert(tiles, { img = t.img, x = t.x, y = t.y, w = t.w, h = t.h, z = 4, lost = true }) end
	elseif id == Config.LOBBY_STAGE then
		sky, tiles = LobbyMap.sky, LobbyMap.tiles
	else
		local art = StageArt[id] or StageArt["sky-sanctum"]
		sky, tiles = art.sky, art.tiles
	end
	Renderer.sky.Image = Sprites.image(sky) or ""
	for _, t in tiles do
		local label = Sprites.newLabel(layers.Island, t.z or 2)
		label.Image = Sprites.image(t.img) or ""
		if label.Image == "" then
			label.BackgroundTransparency = 0
			label.BackgroundColor3 = Color3.fromRGB(110, 76, 40)
		end
		table.insert(Renderer.tiles, { label = label, x = t.x, y = t.y, w = t.w, h = t.h, base = t.base, lost = t.lost, frames = t.frames, fps = t.fps, wander = t.wander })
		if t.frames then -- an animated strip (THE UNDERCITY's NPCs): show one frame of it
			label.ImageRectSize = Vector2.new(t.w, t.h)
		end
		if t.lost then label.Visible = false end
	end
end

--- A boss's other forms: k >= 0.5 swaps the arena's tiles for its `lostFront` ones (HOPPLE's LOST BUILD, the cavern
--- inside VESPERION); k >= 1.5 hides every captured tile (the boss draws its broken arena itself).
function Renderer.setLost(k)
	local mode = k >= 1.5 and 2 or (k >= 0.5 and 1 or 0)
	if (Renderer.lostOn or 0) == mode then return end
	Renderer.lostOn = mode
	for _, t in Renderer.tiles do
		if t.lost then t.label.Visible = mode == 1 elseif t.base then t.label.Visible = mode == 0 end
	end
end

function Renderer.setRoster(r, yourSlot, lobby, stageId)
	Renderer.setStage(stageId or (lobby and Config.LOBBY_STAGE or "sky-sanctum"))
	roster = r or {}
	rosterBySlot = {}
	for _, e in roster do
		rosterBySlot[e.slot] = e
	end
	you = yourSlot or 0
	isLobby = lobby
	-- drop drawn fighters that left
	for slot, parts in fighters do
		if not rosterBySlot[slot] then
			for _, o in parts.objs do o:Destroy() end
			fighters[slot] = nil
		end
	end
	snaps = {}
	for _, p in padsDrawn do p:Destroy() end
	padsDrawn = {}
	padHooks = {}
	if lobby then
		Renderer.drawPads()
		Renderer.drawSpots()
	end
end
function Renderer.setQueues(q)
	queueInfo = q
end
function Renderer.you() return you end
function Renderer.rosterEntry(slot) return rosterBySlot[slot] end
function Renderer.onFrame(fn) table.insert(onFrameHooks, fn) end

function Renderer.pushSnap(s)
	-- (big pictures come the reliable way and can overtake small ones: keep them in order)
	local last = snaps[#snaps]
	if last and s.f and last.s.f and s.f <= last.s.f and last.s.f - s.f < 120 then return end
	table.insert(snaps, { t = now(), s = s })
	while #snaps > 6 do table.remove(snaps, 1) end
end
function Renderer.latest()
	return snaps[#snaps] and snaps[#snaps].s or nil
end

--------------------------------------------------------------------------- particles (sparks, puffs, confetti)
-- p: { x, y, vx, vy, life, size, color, grav, drag, shape = "square" | "round" | "ray", rot, spin, z, fade }
local function addParticle(p)
	local f = Ui.new("Frame", { BorderSizePixel = 0, BackgroundColor3 = p.color or Color3.new(1, 1, 1), ZIndex = p.z or 8, AnchorPoint = Vector2.new(0.5, 0.5), Parent = layers.Front })
	if p.shape == "round" or p.shape == "ring" then Ui.corner(UDim.new(0.5, 0)).Parent = f end
	if p.shape == "ring" then
		f.BackgroundTransparency = 1
		p.stroke = Ui.new("UIStroke", { Thickness = p.thick or 3, Color = p.color or Color3.new(1, 1, 1), Parent = f })
	end
	p.gui = f
	p.age = 0
	p.maxLife = p.life
	table.insert(particles, p)
	return p
end
Renderer.addParticle = addParticle

local function puff(x, y, color, n)
	for _ = 1, n or 6 do
		local a = math.random() * math.pi * 2
		local sp = 0.6 + math.random() * 1.8
		addParticle({ x = x, y = y, vx = math.cos(a) * sp, vy = math.sin(a) * sp - 0.4, life = 18 + math.random() * 14, size = (math.random() < 0.4) and 3 or 2, color = color, grav = 0.04, drag = 0.93 })
	end
end
Renderer.puff = puff

local function spark(x, y, s)
	-- white and gold rays bursting from the hit, plus a flash
	for i = 1, 10 do
		local a = (i / 10) * math.pi * 2 + math.random() * 0.3
		addParticle({ x = x, y = y, vx = math.cos(a) * (2.5 + math.random() * 2) * s, vy = math.sin(a) * (2.5 + math.random() * 2) * s, life = 10 + math.random() * 6,
			size = 3, len = 10 * s, shape = "ray", color = (i % 2 == 0) and Color3.fromRGB(255, 214, 80) or Color3.new(1, 1, 1), drag = 0.82, z = 9 })
	end
	addParticle({ x = x, y = y, vx = 0, vy = 0, life = 6, size = 22 * s, shape = "round", color = Color3.new(1, 1, 1), grow = 1.6 * s, z = 9 })
end
Renderer.spark = spark

local function stepParticles(dtFrames)
	local s = unit * cam.z
	for i = #particles, 1, -1 do
		local p = particles[i]
		p.age += dtFrames
		if p.age >= p.maxLife then
			p.gui:Destroy()
			table.remove(particles, i)
		else
			p.vx *= (p.drag or 0.96) ^ dtFrames
			p.vy = p.vy * (p.drag or 0.96) ^ dtFrames + (p.grav or 0) * dtFrames
			p.x += p.vx * dtFrames
			p.y += p.vy * dtFrames
			if p.grow then p.size += p.grow * dtFrames end
			local sx, sy = toScreen(p.x, p.y)
			local k = 1 - p.age / p.maxLife
			local size = math.max(1, (p.size or 2) * s * 0.5)
			local f = p.gui
			if p.shape == "ray" then
				f.Size = UDim2.fromOffset(math.max(2, (p.len or 8) * s * 0.5 * k), size)
				f.Rotation = math.deg(math.atan2(p.vy, p.vx))
			else
				f.Size = UDim2.fromOffset(size, size)
				if p.spin then f.Rotation += p.spin * dtFrames end
			end
			f.Position = UDim2.fromOffset(sx, sy)
			if p.stroke then
				p.stroke.Transparency = 1 - math.min(1, k * 1.4)
				p.stroke.Thickness = math.max(1, (p.thick or 3) * s * 0.5 * k)
			else
				f.BackgroundTransparency = p.fade == false and 0 or (1 - math.min(1, k * 1.6))
			end
		end
	end
end

--------------------------------------------------------------------------- KO effects (the KOer's cosmetic)
local function textBurst(x, y, text, color, size, life)
	local sx, sy = toScreen(x, y)
	local t = Ui.text({ Text = text, Font = Ui.PIXEL, TextSize = size or 28, TextColor3 = color or Ui.WHITE, AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromOffset(sx, sy), Size = UDim2.fromOffset(400, 60), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 12, Stroke = 3, Parent = layers.Tags })
	local p = { x = x, y = y, vx = 0, vy = -0.25, life = life or 70, gui = t, age = 0, text = true }
	p.maxLife = p.life
	task.delay((life or 70) / 60, function() t:Destroy() end)
	Ui.tween(t, (life or 70) / 60, { TextTransparency = 1 }, Enum.EasingStyle.Quint, Enum.EasingDirection.In)
	return t
end
Renderer.textBurst = textBurst

local KO = {}
function KO.burst(x, y)
	for i = 1, 16 do
		local a = i / 16 * math.pi * 2
		addParticle({ x = x, y = y, vx = math.cos(a) * 5, vy = math.sin(a) * 5, life = 22, size = 4, len = 18, shape = "ray", color = (i % 2 == 0) and Ui.GOLD or Color3.new(1, 1, 1), drag = 0.88, z = 10 })
	end
	addParticle({ x = x, y = y, vx = 0, vy = 0, life = 12, size = 30, shape = "round", color = Color3.new(1, 1, 1), grow = 5, z = 10 })
end
function KO.fireworks(x, y)
	local cols = { Color3.fromRGB(255, 90, 90), Color3.fromRGB(255, 210, 60), Color3.fromRGB(90, 200, 255), Color3.fromRGB(150, 255, 120) }
	for b = 1, 4 do
		task.delay((b - 1) * 0.18, function()
			local bx, by = x + (math.random() - 0.5) * 120, y - 30 - math.random() * 80
			for i = 1, 18 do
				local a = i / 18 * math.pi * 2
				addParticle({ x = bx, y = by, vx = math.cos(a) * 3.2, vy = math.sin(a) * 3.2, life = 40, size = 3, shape = "round", color = cols[b], grav = 0.06, drag = 0.95, z = 10 })
			end
		end)
	end
end
function KO.grave(x, y, victim)
	local sx, sy, s = toScreen(x, y)
	local g = Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.fromOffset(sx, sy + 80), Size = UDim2.fromOffset(90, 110), BackgroundColor3 = Color3.fromRGB(150, 150, 168), BorderSizePixel = 0, ZIndex = 11, Parent = layers.Tags }, {
		Ui.new("UICorner", { CornerRadius = UDim.new(0.45, 0) }), Ui.stroke(Color3.fromRGB(40, 36, 50), 4),
	})
	Ui.text({ Text = "RIP", Font = Ui.PIXEL, TextSize = 26, TextColor3 = Color3.fromRGB(50, 46, 60), Size = UDim2.new(1, 0, 0, 40), Position = UDim2.fromOffset(0, 18), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 12, Parent = g })
	Ui.text({ Text = victim or "", Font = Ui.SEMI, TextSize = 12, TextColor3 = Color3.fromRGB(50, 46, 60), Size = UDim2.new(1, 0, 0, 20), Position = UDim2.fromOffset(0, 60), TextXAlignment = Enum.TextXAlignment.Center, TextTruncate = Enum.TextTruncate.AtEnd, ZIndex = 12, Parent = g })
	Ui.tween(g, 0.35, { Position = UDim2.fromOffset(sx, sy) }, Enum.EasingStyle.Back)
	for i = 1, 10 do
		local a = i * 0.63
		addParticle({ x = x + math.cos(a) * 40, y = y - 40 + math.sin(a) * 20, vx = 0, vy = -0.4, life = 70, size = 3, shape = "round", color = Color3.fromRGB(150, 220, 255), z = 12 })
	end
	task.delay(1.6, function()
		Ui.tween(g, 0.4, { BackgroundTransparency = 1, Position = UDim2.fromOffset(sx, sy + 60) })
		task.delay(0.45, function() g:Destroy() end)
	end)
	local _ = s
end
function KO.star(x, y)
	local sx, sy = toScreen(x, y)
	local t = Ui.text({ Text = "★", Font = Ui.BOLD, TextSize = 10, TextColor3 = Ui.GOLD, AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromOffset(sx, sy), Size = UDim2.fromOffset(300, 300), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 12, Stroke = 3, Parent = layers.Tags })
	Ui.tween(t, 0.5, { TextSize = 140, Rotation = 360 }, Enum.EasingStyle.Back)
	task.delay(0.9, function()
		Ui.tween(t, 0.4, { TextTransparency = 1, TextSize = 200 })
		task.delay(0.45, function() t:Destroy() end)
	end)
	for i = 1, 12 do
		local a = i / 12 * math.pi * 2
		addParticle({ x = x, y = y, vx = math.cos(a) * 4, vy = math.sin(a) * 4, life = 30, size = 4, shape = "square", spin = 12, color = Ui.GOLD, drag = 0.92, z = 11 })
	end
end
function KO.shatter(x, y)
	local cols = { Color3.new(1, 1, 1), Color3.fromRGB(150, 220, 255), Color3.fromRGB(255, 120, 220), Color3.fromRGB(120, 120, 255) }
	for i = 1, 40 do
		local a = math.random() * math.pi * 2
		local sp = 1 + math.random() * 5
		addParticle({ x = x, y = y - 20, vx = math.cos(a) * sp, vy = math.sin(a) * sp - 1, life = 40 + math.random() * 20, size = ({ 3, 4, 6 })[math.random(1, 3)], shape = "square", color = cols[math.random(1, 4)], grav = 0.08, drag = 0.97, spin = (math.random() - 0.5) * 30, z = 11 })
	end
end
-- GHOST PIXELS (THE WANDERER's gift): the fighter comes apart into pale pixels that drift up and away, set free,
-- with a few little pixel ghosts among them floating off in a wobble.
local GHOST_SHAPE = { { 0, -2 }, { -1, -1 }, { 0, -1 }, { 1, -1 }, { -1, 0 }, { 0, 0 }, { 1, 0 }, { -1, 1 }, { 1, 1 } }
function KO.ghostpixels(x, y)
	local cols = { Color3.new(1, 1, 1), Color3.fromRGB(190, 240, 255), Color3.fromRGB(138, 232, 255), Color3.fromRGB(210, 200, 255) }
	for _ = 1, 46 do
		addParticle({ x = x + (math.random() - 0.5) * 34, y = y - 10 - math.random() * 40, vx = (math.random() - 0.5) * 1.6, vy = -0.4 - math.random() * 1.8,
			life = 50 + math.random() * 40, size = ({ 2, 3, 4 })[math.random(1, 3)], shape = "square", color = cols[math.random(1, 4)], grav = -0.03, drag = 0.985, z = 11 })
	end
	for g = 1, 6 do
		local gx, gy = x + (math.random() - 0.5) * 60, y - 20 - math.random() * 30
		local vx, vy = (math.random() - 0.5) * 1.2, -0.8 - math.random() * 0.9
		local life = 70 + g * 6
		for _, o in GHOST_SHAPE do
			addParticle({ x = gx + o[1] * 4, y = gy + o[2] * 4, vx = vx, vy = vy, life = life, size = 4, shape = "square", color = Color3.fromRGB(230, 250, 255), grav = -0.012, drag = 0.99, z = 12 })
		end
		for _, ex in { -1, 1 } do -- its two eyes
			addParticle({ x = gx + ex * 4, y = gy - 4, vx = vx, vy = vy, life = life, size = 2, shape = "square", color = Color3.fromRGB(40, 60, 90), grav = -0.012, drag = 0.99, z = 13 })
		end
	end
	addParticle({ x = x, y = y - 20, vx = 0, vy = 0, life = 18, size = 26, shape = "round", color = Color3.fromRGB(190, 240, 255), grow = 4, z = 10 })
end
function KO.bluescreen(x, y)
	local sx, sy = toScreen(x, y)
	local b = Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromOffset(sx, sy), Size = UDim2.fromOffset(10, 10), BackgroundColor3 = Color3.fromRGB(20, 60, 200), BorderSizePixel = 0, ZIndex = 12, Parent = layers.Tags })
	Ui.text({ Text = ":(\nA FATAL EXCEPTION\nHAS OCCURRED", Font = Ui.PIXEL, TextScaled = true, TextColor3 = Color3.new(1, 1, 1), Size = UDim2.fromScale(0.9, 0.8), Position = UDim2.fromScale(0.05, 0.1), ZIndex = 13, Parent = b })
	Ui.tween(b, 0.18, { Size = UDim2.fromOffset(240, 130) }, Enum.EasingStyle.Back)
	task.delay(0.9, function()
		for _ = 1, 3 do
			b.Position = UDim2.fromOffset(sx + math.random(-12, 12), sy)
			task.wait(0.05)
		end
		Ui.tween(b, 0.15, { Size = UDim2.fromOffset(240, 2) })
		task.delay(0.2, function() b:Destroy() end)
	end)
end
function KO.soulflame(x, y)
	for i = 1, 30 do
		addParticle({ x = x + (math.random() - 0.5) * 50, y = y + math.random() * 10, vx = (math.random() - 0.5) * 0.6, vy = -1.5 - math.random() * 2.5, life = 40 + math.random() * 20,
			size = ({ 4, 6, 8 })[math.random(1, 3)], shape = "round", color = (i % 3 == 0) and Color3.fromRGB(220, 240, 255) or Color3.fromRGB(80, 150, 255), drag = 0.98, grow = -0.08, z = 11 })
	end
	KO.burst(x, y)
end

function Renderer.koEffect(id, x, y, victim)
	local key = string.gsub(id or "ko-burst", "^ko%-", "")
	local fn = KO[key] or KO.burst
	fn(x, y, victim)
end
Renderer.KO = KO

--------------------------------------------------------------------------- the new fighters' special and Limit effects
local DEFAULT_PAL = { light = 0x9ad8f0, core = 0xffffff, deep = 0x3060c0, shade = 0x101030, mid = 0x6080e0, outline = 0x101018 }
local function palOf(slot)
	local e = rosterBySlot[slot]
	local d = e and FIGHTERS[e.fighter]
	return (d and d.pal) or DEFAULT_PAL
end
local function ring(x, y, r, color, life, thick)
	addParticle({ x = x, y = y, vx = 0, vy = 0, life = life or 16, size = r * 0.6, grow = r * 0.12, shape = "ring", thick = thick or 4, color = color, z = 9 })
end
local function rays(x, y, n, speed, color, len, life)
	for i = 1, n do
		local a = (i / n) * math.pi * 2 + math.random() * 0.4
		addParticle({ x = x, y = y, vx = math.cos(a) * speed * (0.7 + math.random() * 0.6), vy = math.sin(a) * speed * (0.7 + math.random() * 0.6), life = life or 14, size = 3, len = len or 12, shape = "ray", color = color, drag = 0.85, z = 9 })
	end
end
local function bits(x, y, n, colors, opts)
	opts = opts or {}
	for _ = 1, n do
		local a = math.random() * math.pi * 2
		local sp = (opts.speed or 2) * (0.4 + math.random())
		addParticle({ x = x + (math.random() - 0.5) * (opts.spread or 10), y = y + (math.random() - 0.5) * (opts.spread or 10), vx = math.cos(a) * sp, vy = math.sin(a) * sp + (opts.up or 0),
			life = (opts.life or 24) + math.random() * 10, size = opts.size or 3, shape = opts.shape or "square", color = colors[math.random(1, #colors)], grav = opts.grav or 0, drag = 0.93, spin = opts.spin, z = 9 })
	end
end
local GLASS = { Color3.fromRGB(180, 120, 255), Color3.fromRGB(255, 210, 90), Color3.fromRGB(90, 170, 255), Color3.fromRGB(255, 90, 120), Color3.fromRGB(120, 255, 190) }
local KFX = {}
KFX.burst = function(e, P) ring(e.x, e.y, e.r, c3(P.light), 16, 5) rays(e.x, e.y, 10, 3, c3(P.core), 14) bits(e.x, e.y, 8, { c3(P.mid), c3(P.light) }) end
KFX.ring = function(e, P) ring(e.x, e.y, e.r, c3(P.light), 20, 6) ring(e.x, e.y, e.r * 0.6, c3(P.core), 14, 3) bits(e.x, e.y, 6, { c3(P.light) }, { shape = "round", up = -0.6 }) end
KFX.pulse = function(e, P) ring(e.x, e.y, e.r, c3(P.mid), 18, 4) end
KFX.pop = function(e, P) ring(e.x, e.y, e.r, Color3.new(1, 1, 1), 14, 6) rays(e.x, e.y, 12, 4, c3(P.light), 16) end
KFX.counter = function(e, P) ring(e.x, e.y, e.r, Ui.GOLD, 18, 6) rays(e.x, e.y, 14, 4, Color3.new(1, 1, 1), 18) end
KFX.blink = function(e, P) ring(e.x, e.y, e.r, c3(P.light), 12, 3) bits(e.x, e.y, 10, { c3(P.light), c3(P.core) }, { speed = 1.6, spread = 30 }) end
KFX.dash = function(e, P) bits(e.x, e.y, 2, { c3(P.light), c3(P.mid) }, { speed = 0.4, spread = 16, life = 16 }) end
KFX.slash = function(e, P)
	for i = 1, 3 do
		addParticle({ x = e.x, y = e.y + (i - 2) * 8, vx = (e.f or 1) * 6, vy = (i - 2) * 1.5, life = 10, size = 4, len = 30, shape = "ray", color = (i == 2) and Color3.new(1, 1, 1) or c3(P.light), drag = 0.8, z = 9 })
	end
end
KFX.fire = function(e, P) bits(e.x, e.y, 12, { Color3.fromRGB(255, 120, 40), Color3.fromRGB(255, 210, 80), Color3.fromRGB(255, 70, 40) }, { up = -1, spread = 30, shape = "round", size = 4 }) end
KFX.ice = function(e, P) ring(e.x, e.y, e.r, Color3.fromRGB(170, 230, 255), 18, 5) bits(e.x, e.y, 14, { Color3.fromRGB(200, 240, 255), Color3.new(1, 1, 1) }, { speed = 3, spin = 12 }) end
KFX.lightning = function(e, P) rays(e.x, e.y, 4, 5, Color3.fromRGB(255, 240, 120), 20, 8) end
KFX.void = function(e, P) ring(e.x, e.y, e.r, c3(P.light), 18, 6) bits(e.x, e.y, 10, { c3(P.void or 0x080610), c3(P.mid) }, { speed = 2.4 }) end
-- Limit hits
KFX.sound = function(e, P) ring(e.x, e.y, 30, c3(P.light), 16, 5) ring(e.x, e.y, 18, c3(P.core), 12, 3) end
KFX.bubbles = function(e, P) for _ = 1, 4 do ring(e.x + (math.random() - 0.5) * 30, e.y + (math.random() - 0.5) * 30, 10, Color3.fromRGB(200, 240, 255), 20, 2) end end
KFX.axe = function(e, P) KFX.slash(e, P) rays(e.x, e.y, 8, 4, c3(P.mid), 18) end
KFX.stars = function(e, P) bits(e.x, e.y - 30, 6, { Color3.new(1, 1, 1), c3(P.light) }, { up = 2, speed = 1, spin = 10, size = 4 }) rays(e.x, e.y, 6, 3, c3(P.light), 12) end
KFX.neon = function(e, P)
	local a = math.random() * math.pi
	for _, d in { -1, 1 } do
		addParticle({ x = e.x, y = e.y, vx = math.cos(a) * 7 * d, vy = math.sin(a) * 7 * d, life = 10, size = 3, len = 40, shape = "ray", color = (d > 0) and Color3.fromRGB(60, 240, 255) or Color3.fromRGB(255, 50, 210), drag = 0.75, z = 9 })
	end
end
KFX.paper = function(e, P) bits(e.x, e.y, 8, { Color3.new(1, 1, 1), Color3.fromRGB(240, 80, 60), Color3.fromRGB(230, 222, 205) }, { speed = 3, spin = 16, size = 5, grav = 0.05 }) KFX.slash(e, P) end
KFX.glass = function(e, P) bits(e.x, e.y, 10, GLASS, { speed = 3.2, spin = 14, size = 4, grav = 0.06 }) end
KFX.notes = function(e, P) bits(e.x, e.y, 4, { c3(P.light), Color3.new(1, 1, 1) }, { up = -1.4, speed = 0.8, size = 4, shape = "round" }) ring(e.x, e.y, 22, c3(P.light), 12, 2) end

--------------------------------------------------------------------------- attack swooshes (the web game's fighterRender drawSwoosh)
-- Each swing draws a pixel crescent (arc / up / back / down), a ring (spin), a sweep along the floor (low / low2) or
-- streaks (jab / thrust) that follows the hit window and fades out after it, in the fighter's colours.
local swooshes = {}
local swooshPool, swooshUsed = {}, 0

--- One square / bar of a swoosh this frame (world coords, centre and size in game pixels).
local function swooshRect(cx, cy, w, h, color, alpha)
	swooshUsed += 1
	local f = swooshPool[swooshUsed]
	if not f then
		f = Ui.new("Frame", { BorderSizePixel = 0, AnchorPoint = Vector2.new(0.5, 0.5), ZIndex = 6, Parent = layers.Front })
		swooshPool[swooshUsed] = f
	end
	local sx, sy, s = toScreen(cx, cy)
	f.Visible = true
	f.Position = UDim2.fromOffset(sx, sy)
	f.Size = UDim2.fromOffset(math.max(1, w * s * 0.5), math.max(1, h * s * 0.5))
	f.BackgroundColor3 = color
	f.BackgroundTransparency = 1 - math.clamp(alpha, 0, 1)
end

--- Draws every live swoosh for this frame and ages them (dtFrames = game frames since the last picture).
local function drawSwooshes(dtFrames)
	swooshUsed = 0
	for i = #swooshes, 1, -1 do
		local S = swooshes[i]
		S.age += dtFrames
		local total = S.d + 7
		if S.age >= total then
			table.remove(swooshes, i)
			continue
		end
		local k = math.min(1, (S.age + 1) / S.d)
		local fade = S.age < S.d and 1 or (1 - (S.age - S.d) / 7)
		local P, f, b = S.pal, S.f, S.b
		local x1, y1, x2, y2 = b[1], b[2], b[3], b[4]
		local bx, by, bh = S.x, S.y, S.bh
		local cols = { c3(P.deep or P.mid), c3(P.mid), c3(P.light), c3(P.core or 0xffffff) }
		local cy = by - bh * 0.55
		local reachX = math.max(math.abs(x1 - bx), math.abs(x2 - bx))
		local function crescent(cx, ccy, r, a0, a1, w)
			local lead = a0 + (a1 - a0) * k
			local len, dir = math.abs(lead - a0), (a1 >= a0) and 1 or -1
			if len < 0.05 then return end
			local steps = math.clamp(math.floor(r * len / 4), 6, 28)
			for j = 0, steps do
				local q = j / steps
				local a = lead - dir * len * q
				local thick = math.max(2, w * (1 - q) ^ 0.8)
				local rr = r - thick / 2
				swooshRect(cx + math.cos(a) * rr * f, ccy + math.sin(a) * rr, thick, thick, cols[math.min(4, math.floor((1 - q) * 3) + 1)], fade * (0.95 - q * 0.6))
			end
		end
		local fx = S.fx
		if fx == "arc" or fx == "slash" or fx == "staff" or fx == "flame" or fx == "aurora" then
			crescent(bx, cy, math.max(20, math.sqrt((reachX * 0.85) ^ 2 + ((y2 - y1) * 0.4) ^ 2)), -1.35, 0.75, 9)
		elseif fx == "up" then
			crescent(bx, cy + 6, math.max(20, math.min(by - y1 - bh * 0.35, 48)), 0.2, -3.35, 9)
		elseif fx == "back" then
			crescent(bx, cy, math.max(20, reachX * 0.9), -1.8, -4.2, 9)
		elseif fx == "down" then
			crescent(bx, cy, math.max(18, y2 - cy), 0.2, 2.9, 8)
		elseif fx == "low" or fx == "low2" then
			local front = f > 0 and x2 or x1
			local runs = { { bx, front } }
			if fx == "low2" then runs = { { bx, front }, { bx, f > 0 and x1 or x2 } } end
			for _, r in runs do
				local len = (r[2] - r[1]) * k
				for j = 0, 2 do
					local l = len * (1 - j * 0.22)
					swooshRect(r[1] + l / 2, by - 3 - j * 4, math.abs(l), 2, cols[4 - j], fade * (0.9 - j * 0.2))
				end
			end
		elseif fx == "jab" or fx == "thrust" or fx == "spear" or fx == "flare" then
			local front = f > 0 and x2 or x1
			local len = (front - bx) * (0.4 + 0.6 * k)
			local yy = (y1 + y2) / 2
			for _, L in { { 0, 1, 4, 2 }, { -4, 0.7, 3, 1 }, { 4, 0.6, 3, 1 }, { -8, 0.4, 2, 1 }, { 8, 0.35, 2, 1 } } do
				local w = len * L[2]
				swooshRect(bx + len - w / 2, yy + L[1], math.abs(w), L[4], cols[L[3]], fade * 0.9)
			end
			swooshRect(bx + len, yy, 4, 6, cols[4], fade)
		else -- spin: a ring the swing goes round
			crescent((x1 + x2) / 2, (y1 + y2) / 2, math.max(14, (x2 - x1) / 2), -1.6, -1.6 + math.pi * 2 * 0.9, 7)
		end
	end
	for j = swooshUsed + 1, #swooshPool do
		swooshPool[j].Visible = false
	end
end

--- A swing's swoosh arrived from the server: drawn a moment later so it lines up with the (slightly delayed) picture.
local function addSwoosh(e)
	local entry = rosterBySlot[e.slot]
	local def = entry and FIGHTERS[entry.fighter]
	if not def then return end
	task.delay(1 / 20, function()
		table.insert(swooshes, { fx = e.fx, x = e.x, y = e.y, f = e.f, b = e.b, d = math.max(2, e.d), age = 0, pal = def.pal or DEFAULT_PAL, bh = def.body.h })
		while #swooshes > 12 do table.remove(swooshes, 1) end
	end)
end

--- Draws one special / Limit effect the server named (Sim/Kit events "kfx").
local function kfx(e)
	local P = palOf(e.slot)
	local fn = KFX[e.fx] or KFX.burst
	fn(e, P)
end

--- A Limit starting, catching, finishing or missing: the dark, a flash and a shake.
local function superEvent(e)
	local P = palOf(e.slot)
	if e.phase == "start" then
		dimTarget = e.dark and 0.35 or 0.6
		ring(e.x, e.y - 30, 60, c3(P.light), 24, 8)
		rays(e.x, e.y - 30, 18, 5, c3(P.core), 22, 20)
	elseif e.phase == "catch" then
		ring(e.x, e.y - 30, 90, Color3.new(1, 1, 1), 18, 6)
		shake = math.max(shake, 6)
	elseif e.phase == "final" then
		ring(e.x, e.y - 30, 140, c3(P.light), 26, 10)
		rays(e.x, e.y - 30, 24, 7, Color3.new(1, 1, 1), 30, 24)
		dimTarget = 1
	else
		dimTarget = 1
	end
end

--------------------------------------------------------------------------- events from the server
function Renderer.onEvents(list)
	for _, e in list do
		if e.k == "spark" then
			spark(e.x, e.y, e.s or 1)
		elseif e.k == "puff" then
			puff(e.x, e.y, c3(e.c or 0xffffff), e.n)
		elseif e.k == "kfx" then
			kfx(e)
		elseif e.k == "swoosh" then
			addSwoosh(e)
		elseif e.k == "super" then
			superEvent(e)
		elseif e.k == "shake" then
			shake = math.max(shake, e.a or 6)
		elseif e.k == "ko" then
			local entry = rosterBySlot[e.killer]
			Renderer.koEffect(e.fx, e.x, e.y, e.victim)
			if entry and e.killer ~= e.slot and not isLobby then
				textBurst(e.x, e.y - 30, "KO!", Ui.GOLD, 40, 60)
			end
		elseif e.k == "cards" then -- the MYSTERY BOX's TA-DA!: a burst of playing cards
			for i = 0, 23 do
				local a = i / 24 * math.pi * 2
				addParticle({ x = e.x, y = e.y, vx = math.cos(a) * 4, vy = math.sin(a) * 4 - 1, life = 30, color = ({ Color3.new(1, 1, 1), c3(0xe02a3a), c3(0x8a40d0), c3(0xf3c358) })[i % 4 + 1], size = 3, grav = 0.1 })
			end
		elseif e.k == "emote" then
			Renderer.emote(e.slot, e.id)
		elseif e.k == "btext" then
			textBurst(e.x, e.y, e.s, c3(e.c or 0xffffff), 20, 70)
		elseif e.k == "bossRage" then
			BossView.rage(e.s)
		elseif e.k == "bossCard" then -- a boss's second name card (HOPPLE.LOST)
			local l = Renderer.latest()
			if l and l.bs then BossView.card(l.bs.id, l.bs.tr, { name = e.name, title = e.title, tag = e.tag }) end
		elseif e.k == "bossTaunt" then
			local l = Renderer.latest()
			BossView.taunt(e.s, l and l.bs and l.bs.id)
		elseif e.k == "text" then
			local s = Renderer.latest()
			if s then
				for _, fe in s.fs do
					if fe[1] == e.slot then textBurst(fe[2], fe[3] - 70, e.s, c3(e.c or 0xffffff), 18, 80) end
				end
			end
		end
	end
end

--------------------------------------------------------------------------- the lobby's pads
--- The city's menu spots (LOCKER, SHOP, ...): a name over each and a soft column of light; brighter when you're in it.
function Renderer.drawSpots()
	for _, spot in Config.SPOTS do
		local glowF = Ui.new("Frame", { BorderSizePixel = 0, BackgroundColor3 = spot.color, BackgroundTransparency = 0.75, ZIndex = 2, Parent = layers.Back }, {
			Ui.new("UIGradient", { Rotation = 90, Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 1), NumberSequenceKeypoint.new(1, 0.2) }) }),
		})
		local label = Ui.text({ Text = spot.name, Font = Ui.PIXEL, TextSize = 16, TextColor3 = spot.color, TextXAlignment = Enum.TextXAlignment.Center, AnchorPoint = Vector2.new(0.5, 1), Size = UDim2.fromOffset(300, 24), ZIndex = 4, Stroke = 3, Parent = layers.Tags })
		table.insert(padsDrawn, glowF)
		table.insert(padsDrawn, label)
		table.insert(padHooks, function()
			local x1, y1, s = toScreen(spot.x - spot.w / 2, spot.y)
			local w = spot.w * s
			local here = Renderer.spotHere == spot
			glowF.Position = UDim2.fromOffset(x1, y1 - 60 * s)
			glowF.Size = UDim2.fromOffset(w, 60 * s)
			glowF.BackgroundTransparency = here and (0.45 + 0.1 * math.sin(os.clock() * 5)) or 0.8
			label.Position = UDim2.fromOffset(x1 + w / 2, y1 - 112 * s)
			label.TextSize = math.floor((here and 20 or 15) * math.clamp(s / 2.3, 0.7, 1.3))
		end)
	end
end

--- Where a wandering NPC is now (x, and 1 / -1 for the way he faces): he walks from x1 to x2 and back every
--- `period` seconds, easing at the ends, timed by the server's clock so every player sees him in the same place.
function Renderer.wanderX(w)
	local t = workspace:GetServerTimeNow()
	local a = (t % w.period) / w.period * math.pi * 2
	local k = 0.5 - 0.5 * math.cos(a)
	return w.x1 + (w.x2 - w.x1) * k, math.sin(a) >= 0 and 1 or -1
end

--- The menu spot you're standing in (lobby only), or nil.
function Renderer.spotAt(s)
	if not isLobby or not s then return nil end
	for _, fe in s.fs do
		if fe[1] == you then
			for _, spot in Config.SPOTS do
				if math.abs(fe[2] - spot.x) <= spot.w / 2 and math.abs(fe[3] - spot.y) < 6 then return spot end
			end
		end
	end
	return nil
end

function Renderer.drawPads()
	for _, pad in Config.PADS do
		local bar = Ui.new("Frame", { BorderSizePixel = 0, BackgroundColor3 = pad.color, ZIndex = 3, Parent = layers.Back })
		local glowF = Ui.new("Frame", { BorderSizePixel = 0, BackgroundColor3 = pad.color, BackgroundTransparency = 0.6, ZIndex = 2, Parent = layers.Back }, {
			Ui.new("UIGradient", { Rotation = 90, Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 1), NumberSequenceKeypoint.new(1, 0.15) }) }),
		})
		local label = Ui.text({ Text = pad.name, Font = Ui.PIXEL, TextSize = 22, TextXAlignment = Enum.TextXAlignment.Center, AnchorPoint = Vector2.new(0.5, 1), Size = UDim2.fromOffset(300, 30), ZIndex = 4, Stroke = 3, Parent = layers.Tags })
		local sub = Ui.text({ Text = "", Font = Ui.SEMI, TextSize = 14, TextColor3 = Ui.DIM, TextXAlignment = Enum.TextXAlignment.Center, AnchorPoint = Vector2.new(0.5, 1), Size = UDim2.fromOffset(300, 20), ZIndex = 4, Stroke = 2, Parent = layers.Tags })
		local ring = Ui.new("Frame", { BorderSizePixel = 0, BackgroundColor3 = Ui.GOLD, ZIndex = 4, AnchorPoint = Vector2.new(0, 0.5), Parent = layers.Tags }, { Ui.corner(4) })
		table.insert(padsDrawn, bar)
		table.insert(padsDrawn, glowF)
		table.insert(padsDrawn, label)
		table.insert(padsDrawn, sub)
		table.insert(padsDrawn, ring)
		table.insert(padHooks, function()
			local x1, y1, s = toScreen(pad.x - pad.w / 2, pad.y or 0)
			local w = pad.w * s
			bar.Position = UDim2.fromOffset(x1, y1 - 3 * s)
			bar.Size = UDim2.fromOffset(w, 4 * s)
			local pulse = 0.55 + 0.15 * math.sin(os.clock() * 3)
			glowF.Position = UDim2.fromOffset(x1, y1 - 90 * s)
			glowF.Size = UDim2.fromOffset(w, 87 * s)
			glowF.BackgroundTransparency = pulse
			label.Position = UDim2.fromOffset(x1 + w / 2, y1 - 172 * s)
			sub.Position = UDim2.fromOffset(x1 + w / 2, y1 - 156 * s)
			local qi = queueInfo and queueInfo.q and queueInfo.q[pad.id]
			if qi and qi.n > 0 then
				sub.Text = string.format("%d / %d  -  %s", qi.n, pad.players, (pad.id == "cpu") and "starting" or ("CPUs join in " .. qi.wait .. "s"))
				sub.TextColor3 = Ui.GOLD
			else
				sub.Text = pad.sub or (pad.id == "cpu" and "practice against a CPU" or "step on to queue")
				sub.TextColor3 = Ui.DIM
			end
			-- your join progress while you stand on it
			local mine = queueInfo and queueInfo.pad == pad.id
			if mine and queueInfo.mine ~= pad.id then
				local k = math.clamp((queueInfo.padT or 0) / Config.PAD_JOIN_FRAMES, 0, 1)
				ring.Visible = true
				ring.Position = UDim2.fromOffset(x1, y1 + 8 * s)
				ring.Size = UDim2.fromOffset(w * k, 3 * s)
			else
				ring.Visible = false
			end
			if queueInfo and queueInfo.mine == pad.id then
				label.Text = pad.name .. "  ✓"
				label.TextColor3 = Ui.GOLD
			else
				label.Text = pad.name
				label.TextColor3 = Ui.WHITE
			end
		end)
	end
end

--------------------------------------------------------------------------- fighters
local function partsFor(slot)
	local p = fighters[slot]
	if p then return p end
	p = { objs = {} }
	p.img = Sprites.newLabel(layers.Fighters, 6)
	p.img.BackgroundColor3 = Config.SLOT_COLORS[((slot - 1) % 4) + 1]
	p.shield = Ui.new("Frame", { BorderSizePixel = 0, BackgroundColor3 = Color3.fromRGB(120, 200, 255), BackgroundTransparency = 0.65, AnchorPoint = Vector2.new(0.5, 0.5), ZIndex = 7, Visible = false, Parent = layers.Fighters }, {
		Ui.new("UICorner", { CornerRadius = UDim.new(0.5, 0) }), Ui.stroke(Color3.fromRGB(200, 240, 255), 2, 0.2),
	})
	p.charge = Ui.new("Frame", { BorderSizePixel = 0, BackgroundColor3 = Color3.fromRGB(150, 210, 255), AnchorPoint = Vector2.new(0.5, 0.5), ZIndex = 8, Visible = false, Parent = layers.Fighters }, {
		Ui.new("UICorner", { CornerRadius = UDim.new(0.5, 0) }), Ui.stroke(Color3.new(1, 1, 1), 2, 0.3),
	})
	p.respawn = Ui.new("Frame", { BorderSizePixel = 0, BackgroundColor3 = Ui.GOLD, AnchorPoint = Vector2.new(0.5, 0), ZIndex = 5, Visible = false, Parent = layers.Fighters }, { Ui.corner(6) })
	p.tag = Ui.text({ Text = "", Font = Ui.SEMI, TextSize = 15, TextXAlignment = Enum.TextXAlignment.Center, AnchorPoint = Vector2.new(0.5, 1), Size = UDim2.fromOffset(220, 20), ZIndex = 9, Stroke = 2, Parent = layers.Tags })
	p.title = Ui.text({ Text = "", Font = Ui.PIXEL, TextSize = 10, TextXAlignment = Enum.TextXAlignment.Center, AnchorPoint = Vector2.new(0.5, 1), Size = UDim2.fromOffset(220, 14), ZIndex = 9, Stroke = 2, Visible = false, Parent = layers.Tags })
	p.arrow = Ui.text({ Text = "▼", Font = Ui.BOLD, TextSize = 14, TextXAlignment = Enum.TextXAlignment.Center, AnchorPoint = Vector2.new(0.5, 1), Size = UDim2.fromOffset(30, 16), ZIndex = 9, Stroke = 2, Parent = layers.Tags })
	p.flood = Ui.new("Frame", { BorderSizePixel = 0, BackgroundColor3 = Color3.fromRGB(12, 5, 33), ZIndex = 4, Visible = false, Parent = layers.Back }, {
		Ui.new("UIGradient", { Rotation = 90, Color = ColorSequence.new(Color3.fromRGB(80, 40, 140), Color3.fromRGB(8, 2, 20)) }),
	})
	p.eyes = Ui.text({ Text = "◉   ◉", Font = Ui.BOLD, TextSize = 40, TextColor3 = Color3.fromRGB(255, 220, 90), TextXAlignment = Enum.TextXAlignment.Center, AnchorPoint = Vector2.new(0.5, 0.5), Size = UDim2.fromOffset(300, 60), ZIndex = 10, Visible = false, Parent = layers.Front })
	p.offscreen = Ui.new("Frame", { BorderSizePixel = 0, BackgroundColor3 = Color3.fromRGB(20, 14, 30), BackgroundTransparency = 0.2, AnchorPoint = Vector2.new(0.5, 0.5), Size = UDim2.fromOffset(44, 44), ZIndex = 12, Visible = false, Parent = layers.Tags }, {
		Ui.new("UICorner", { CornerRadius = UDim.new(0.5, 0) }), Ui.stroke(Config.SLOT_COLORS[((slot - 1) % 4) + 1], 3),
	})
	p.offImg = Sprites.newLabel(p.offscreen, 13)
	p.objs = { p.img, p.shield, p.charge, p.respawn, p.tag, p.title, p.arrow, p.flood, p.eyes, p.offscreen }
	p.trailT = 0
	fighters[slot] = p
	return p
end

local FLAG = { alive = 1, shield = 2, intangible = 4, flash = 8, respawn = 16, limit = 32, out = 64, possessed = 128, charge = 256, jet = 512, dizzy = 1024, seized = 2048, moving = 4096, star = 8192, curse = 16384, swift = 32768 }
local function has(flags, bitv) return bit32.band(flags, bitv) ~= 0 end
Renderer.FLAG = FLAG

-- emote bubbles over fighters: [slot] = { g, label, scale, t, anim }
local emotes = {}
local EMOTE_LIFE = 120 -- how long an emote bubble stays up (frames)

--- Pops an emote bubble (Shared/Cosmetics emote id) over a fighter's head; a new one replaces the old.
function Renderer.emote(slot, id)
	local it = Cosmetics.BY_ID[id]
	if not it or it.kind ~= "emote" or not layers then return end
	if emotes[slot] then emotes[slot].g:Destroy() end
	local g = Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 1), Size = UDim2.fromOffset(math.max(70, #it.name * 11 + 24), 36), BackgroundColor3 = Color3.new(1, 1, 1), ZIndex = 11, Parent = layers.Tags }, {
		Ui.corner(10), Ui.stroke(it.color or Ui.GOLD, 3),
	})
	local scale = Ui.new("UIScale", { Parent = g })
	Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.new(0.5, 0, 1, 0), Size = UDim2.fromOffset(10, 10), Rotation = 45, BackgroundColor3 = Color3.new(1, 1, 1), ZIndex = 10, Parent = g })
	local label = Ui.text({ Text = it.name, Font = Ui.PIXEL, TextSize = 16, TextColor3 = it.color or Ui.INK, Size = UDim2.fromScale(1, 1), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 12, Parent = g })
	emotes[slot] = { g = g, label = label, scale = scale, t = 0, anim = it.anim or "pop" }
end

local function drawFighter(fe, prevFe, alpha, dtFrames)
	local slot = fe[1]
	local entry = rosterBySlot[slot]
	if not entry then return end
	local def = FIGHTERS[entry.fighter]
	if not def then return end
	local p = partsFor(slot)
	local x, y = fe[2], fe[3]
	if prevFe then
		x = prevFe[2] + (fe[2] - prevFe[2]) * alpha
		y = prevFe[3] + (fe[3] - prevFe[3]) * alpha
	end
	local flags = fe[8]
	local alive = has(flags, FLAG.alive)
	for _, o in p.objs do
		if o ~= p.offscreen then o.Visible = false end
	end
	p.offscreen.Visible = false
	if not alive then return end
	local sx, sy, s = toScreen(x, y)
	-- the sprite
	local sheet, frame, moves = fe[5], fe[6], fe[7] == 1
	local fr = Sprites.frame(sheet, frame)
	local ox, oy
	if moves then
		ox, oy = def.movesOrigin[1], def.movesOrigin[2]
	else
		ox, oy = def.originX or 0.5, def.originY or 0.92
	end
	local sz = entry.scale or 1 -- a giant / tiny story foe
	Sprites.place(p.img, fr, sx, sy, s * sz, ox, oy, fe[4] < 0)
	local tear = Renderer.tearK or 0
	if tear > 0 then -- red / cyan copies jittering about - one bold enough to fool you
		if not p.tearGhosts then
			p.tearGhosts = { Sprites.newLabel(layers.Fighters, 6), Sprites.newLabel(layers.Fighters, 6) }
			for _, gl in p.tearGhosts do table.insert(p.objs, gl) end
		end
		for i, side in { -1, 1 } do
			local gl = p.tearGhosts[i]
			local jump = math.floor((os.clock() * 60 + x) / 10)
			local big = jump % 5 == 0
			local off = side * (big and 70 + (jump % 3) * 20 or 8 + ((jump * 13) % 24))
			Sprites.place(gl, fr, sx + off * s, sy + (big and 0 or side * 2) * s, s * sz, ox, oy, fe[4] < 0)
			gl.ImageColor3 = side < 0 and Color3.fromRGB(255, 42, 42) or Color3.fromRGB(48, 224, 255)
			gl.ImageTransparency = 1 - (big and 0.85 or 0.45) * tear
			gl.Visible = true
		end
	end
	local transp = 0
	if has(flags, FLAG.intangible) and not has(flags, FLAG.star) then transp = (math.floor(os.clock() * 20) % 2 == 0) and 0.55 or 0.3 end
	if has(flags, FLAG.flash) then transp = 0.25 end
	if has(flags, FLAG.seized) then transp = 0.5 end
	if entry.invisible and not has(flags, FLAG.respawn) then -- an invisible story foe: a shimmer, seen when hit
		transp = has(flags, FLAG.flash) and 0.15 or (0.88 + 0.05 * math.sin(os.clock() * 12))
	end
	p.img.ImageTransparency = transp
	p.img.ImageColor3 = has(flags, FLAG.star) and Color3.fromHSV((os.clock() * 1.5) % 1, 0.55, 1) -- STAR CANDY: every colour
		or has(flags, FLAG.curse) and Color3.fromRGB(176, 122, 208) -- CURSED SKULL
		or entry.tint and c3(entry.tint):Lerp(Color3.new(1, 1, 1), 0.25)
		or entry.gold and Color3.fromRGB(255, 214, 110):Lerp(Color3.new(1, 1, 1), 0.35 + 0.15 * math.sin(os.clock() * 3)) -- MASTERY 10's GOLD look
		or has(flags, FLAG.possessed) and Color3.fromRGB(200, 150, 255) or (has(flags, FLAG.dizzy) and Color3.fromRGB(255, 240, 170) or Color3.new(1, 1, 1))
	-- SWIFT FEATHER: green streaks behind a running fighter
	if has(flags, FLAG.swift) and has(flags, FLAG.moving) and math.random() < 0.35 * dtFrames then
		addParticle({ x = x - fe[4] * 10, y = y - 6 - math.random() * 30, vx = -fe[4] * 0.8, vy = 0, life = 12, color = Color3.fromRGB(94, 224, 122), size = 2, grav = 0 })
	end
	-- shield bubble
	if has(flags, FLAG.shield) then
		local k = math.clamp(fe[12] / 60, 0.2, 1)
		p.shield.Visible = true
		p.shield.Position = UDim2.fromOffset(sx, sy - def.body.h / 2 * s)
		p.shield.Size = UDim2.fromOffset(60 * k * s, 60 * k * s)
	end
	-- charging fireball at his hand
	if has(flags, FLAG.charge) then
		local k = math.clamp((fe[13] or 0) / 84, 0, 1)
		local hx, hy = toScreen(x + fe[4] * def.handOffset.x, y + def.handOffset.y)
		p.charge.Visible = true
		p.charge.Position = UDim2.fromOffset(hx, hy)
		local r = (5 + 8 * k + math.sin(os.clock() * 20) * 1.2) * 2 * s
		p.charge.Size = UDim2.fromOffset(r, r)
		p.charge.BackgroundColor3 = c3(def.pal.light)
	end
	-- the jet under Soul Summoner's feet
	if has(flags, FLAG.jet) and math.random() < 0.8 * dtFrames then
		addParticle({ x = x + (math.random() - 0.5) * 10, y = y + 4, vx = (math.random() - 0.5) * 0.8, vy = 2 + math.random() * 2, life = 14, size = 4, shape = "round", color = c3(math.random() < 0.5 and def.pal.light or def.pal.core), drag = 0.9, z = 5 })
	end
	-- the respawn platform
	if has(flags, FLAG.respawn) then
		p.respawn.Visible = true
		p.respawn.Position = UDim2.fromOffset(sx, sy)
		p.respawn.Size = UDim2.fromOffset(46 * s, 4 * s)
	end
	-- trails
	local trail = entry.trail and Cosmetics.BY_ID[entry.trail]
	if trail and trail.colors and has(flags, FLAG.moving) then
		p.trailT += dtFrames
		if p.trailT >= 2 then
			p.trailT = 0
			local col = trail.colors[math.random(1, #trail.colors)]
			local shape = (trail.id == "trail-pixels") and "square" or "round"
			addParticle({ x = x - fe[4] * 8 + (math.random() - 0.5) * 8, y = y - 6 - math.random() * def.body.h * 0.8, vx = -fe[4] * 0.3, vy = (trail.id == "trail-flames") and -0.8 or 0.2,
				life = 26, size = (trail.id == "trail-petals") and 4 or 3, shape = shape, color = col, drag = 0.95, z = 5, spin = (trail.id == "trail-petals") and 8 or nil })
		end
	end
	-- the Undertow: his flood spreads over the floor and the deep's eyes open in it
	if has(flags, FLAG.limit) and def.limit and def.limit.type == "undertow" then
		local L = def.limit
		local t = fe[13] or 0
		local w
		if t < L.melt then w = 30 * t / L.melt
		elseif t < L.melt + L.flood then w = 30 + (L.spread - 30) * (t - L.melt) / L.flood
		else w = L.spread end
		local x1, fy = toScreen(math.max(-280, x - w), 0)
		local x2 = toScreen(math.min(280, x + w), 0)
		p.flood.Visible = true
		p.flood.Position = UDim2.fromOffset(x1, fy - 10 * s)
		p.flood.Size = UDim2.fromOffset(x2 - x1, 24 * s)
		if t > L.melt + L.flood then
			p.eyes.Visible = true
			local ex, ey = toScreen(x, -40)
			p.eyes.Position = UDim2.fromOffset(ex, ey)
			p.eyes.TextSize = 28 * s
		end
		p.img.ImageTransparency = math.clamp(t / L.melt, 0, 0.9)
	end
	-- the name tag (and an arrow over you)
	local tagY = sy - (def.headTop or 50) * s * sz - 16
	p.tag.Visible = true
	p.tag.Position = UDim2.fromOffset(sx, tagY)
	local name = entry.label
	if isLobby then
		p.tag.Text = entry.vip and ("[VIP] " .. name) or name
		p.tag.TextColor3 = entry.vip and Ui.GOLD or Ui.WHITE
	else
		p.tag.Text = slot == you and "YOU" or name
		p.tag.TextColor3 = Config.SLOT_COLORS[((slot - 1) % 4) + 1]
		if entry.invisible then p.tag.Visible = has(flags, FLAG.flash) end
	end
	-- the title (from the locker) over the name
	if entry.title and p.tag.Visible then
		p.title.Visible = true
		p.title.Text = entry.title[1]
		p.title.TextColor3 = entry.title[2]
		p.title.Position = UDim2.fromOffset(sx, tagY - 18)
		tagY -= 14
	end
	-- an emote bubble
	local eb = emotes[slot]
	if eb then
		eb.t += dtFrames
		if eb.t > EMOTE_LIFE or not eb.g.Parent then
			eb.g:Destroy()
			emotes[slot] = nil
		else
			local k, dy, rot, sc = eb.t, 0, 0, 1
			if eb.anim == "bounce" then dy = -math.abs(math.sin(k / 8)) * 10
			elseif eb.anim == "pop" then sc = k < 10 and (0.4 + k / 10 * 0.8) or (1.2 - math.min(0.2, (k - 10) / 30))
			elseif eb.anim == "shake" then rot = math.sin(k / 2) * 8
			elseif eb.anim == "float" then dy = -k * 0.25
			elseif eb.anim == "spin" then rot = k < 24 and (1 - k / 24) * 360 or 0 end
			eb.g.Position = UDim2.fromOffset(sx, tagY - 22 + dy)
			eb.g.Rotation = rot
			eb.scale.Scale = sc
			local fade = math.clamp((EMOTE_LIFE - k) / 15, 0, 1)
			eb.g.BackgroundTransparency = 1 - fade
			eb.label.TextTransparency = 1 - fade
			tagY -= 46
		end
	end
	if slot == you then
		p.arrow.Visible = true
		p.arrow.Position = UDim2.fromOffset(sx, tagY - 16)
		p.arrow.TextColor3 = isLobby and Ui.GOLD or Config.SLOT_COLORS[((slot - 1) % 4) + 1]
	end
	-- off the screen: a bubble at the edge showing them
	local margin = 30
	if sx < -10 or sx > screenW + 10 or sy < -10 then
		p.offscreen.Visible = true
		local bx = math.clamp(sx, margin, screenW - margin)
		local by = math.clamp(sy - def.body.h / 2 * s, margin + 40, screenH - margin)
		p.offscreen.Position = UDim2.fromOffset(bx, by)
		local idle = Sprites.frame(sheet, frame)
		Sprites.place(p.offImg, idle, 22, 36, 0.55, ox, oy, fe[4] < 0)
	end
end

--------------------------------------------------------------------------- projectiles
local function projGui(i)
	local g = projPool[i]
	if g then return g end
	g = {}
	g.frame = Ui.new("Frame", { BorderSizePixel = 0, AnchorPoint = Vector2.new(0.5, 0.5), ZIndex = 7, Parent = layers.Front }, {
		Ui.new("UICorner", { Name = "C", CornerRadius = UDim.new(0.5, 0) }),
		Ui.new("UIStroke", { Name = "S", Thickness = 2, Color = Color3.new(1, 1, 1), Transparency = 0.3 }),
	})
	g.core = Ui.new("Frame", { BorderSizePixel = 0, AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromScale(0.5, 0.5), ZIndex = 8, Parent = g.frame }, {
		Ui.new("UICorner", { CornerRadius = UDim.new(0.5, 0) }),
	})
	g.img = Sprites.newLabel(layers.Front, 7)
	projPool[i] = g
	return g
end

-- the look of each new fighter's shots and zones (Sim/Specials looks)
local SOLID_LOOKS = { sword = true, axe = true, mic = true, fish = true, amp = true, pc = true }
local function drawKitThing(g, pr, pal, isZone)
	local look, t = pr[7], pr[6]
	local sx, sy, s = toScreen(pr[2], pr[3])
	local w, h = pr[4] * s, pr[8] * s
	local f, core, stroke = g.frame, g.core, g.frame.S
	f.Position = UDim2.fromOffset(sx, sy)
	f.Size = UDim2.fromOffset(w, h)
	f.BackgroundColor3, core.BackgroundColor3 = c3(pal.light), c3(pal.core)
	stroke.Color = c3(pal.outline or 0x101018)
	stroke.Transparency = 0
	core.Size = UDim2.fromScale(0.5, 0.5)
	core.Position = UDim2.fromScale(0.5, 0.5)
	local rnd = math.random() < 0.5
	if look == "wave" then
		f.C.CornerRadius = UDim.new(0.5, 0)
		f.BackgroundColor3 = c3(pal.mid)
		f.BackgroundTransparency = 0.2
		core.Size = UDim2.fromScale(0.4, 0.8)
		if rnd then addParticle({ x = pr[2], y = pr[3] + (math.random() - 0.5) * pr[8], vx = -pr[9] * 0.6, vy = 0, life = 14, size = 3, shape = "ring", thick = 2, color = c3(pal.light), grow = 0.8, z = 6 }) end
	elseif look == "bubble" then
		f.BackgroundTransparency = 0.75
		f.BackgroundColor3 = c3(pal.light)
		stroke.Color = Color3.new(1, 1, 1)
		core.Size = UDim2.fromScale(0.25, 0.25)
		core.Position = UDim2.fromScale(0.32, 0.3)
		local k = 1 + math.sin(t * 0.2) * 0.06
		f.Size = UDim2.fromOffset(w * k, h / k)
	elseif look == "sword" or look == "axe" or look == "mic" or look == "fish" then
		f.C.CornerRadius = UDim.new(look == "mic" and 0.5 or 0.15, 0)
		f.Rotation = (t * (look == "axe" and 24 or 30)) % 360
		if look == "axe" then
			f.BackgroundColor3, core.BackgroundColor3 = Color3.fromRGB(40, 36, 48), c3(pal.mid)
			stroke.Color = c3(pal.light)
		elseif look == "sword" then
			f.BackgroundColor3, core.BackgroundColor3 = Color3.fromRGB(220, 226, 236), Color3.new(1, 1, 1)
			core.Size = UDim2.fromScale(0.9, 0.3)
		elseif look == "mic" then
			f.BackgroundColor3, core.BackgroundColor3 = Color3.fromRGB(30, 30, 36), Color3.fromRGB(170, 170, 180)
		else
			f.BackgroundColor3, core.BackgroundColor3 = Color3.fromRGB(255, 150, 70), Color3.fromRGB(255, 230, 190)
			f.Rotation = pr[9] < 0 and 180 or 0
		end
		if rnd then addParticle({ x = pr[2], y = pr[3], vx = 0, vy = 0, life = 10, size = 4, shape = "round", color = c3(pal.light), z = 6 }) end
	elseif look == "crane" or look == "star" then
		f.C.CornerRadius = UDim.new(0.1, 0)
		f.Rotation = look == "star" and ((t * 4) % 360) or 45
		f.BackgroundColor3 = look == "crane" and Color3.new(1, 1, 1) or c3(pal.light)
		core.BackgroundColor3 = look == "crane" and c3(pal.mid) or Color3.new(1, 1, 1)
		if look == "star" then
			local k = 1 + math.sin(t * 0.15) * 0.15
			f.Size = UDim2.fromOffset(w * k, h * k)
			if math.random() < 0.15 then addParticle({ x = pr[2] + (math.random() - 0.5) * 20, y = pr[3] + (math.random() - 0.5) * 20, vx = 0, vy = -0.3, life = 20, size = 2, color = Color3.new(1, 1, 1), z = 6 }) end
		end
	elseif look == "moon" then
		f.BackgroundColor3 = c3(pal.light)
		core.BackgroundColor3 = c3(pal.void or 0x080610)
		core.Size = UDim2.fromScale(0.85, 0.85)
		core.Position = UDim2.fromScale(pr[9] < 0 and 0.62 or 0.38, 0.45)
		if rnd then addParticle({ x = pr[2], y = pr[3], vx = -pr[9] * 0.4, vy = 0, life = 14, size = 3, shape = "round", color = c3(pal.mid), z = 6 }) end
	elseif look == "comet" then
		f.BackgroundColor3 = c3(pal.light)
		addParticle({ x = pr[2], y = pr[3], vx = -pr[9] * 0.8, vy = (math.random() - 0.5) * 0.4, life = 18, size = 5, shape = "round", color = c3(math.random() < 0.5 and pal.mid or pal.core), z = 6 })
	elseif look == "amp" or look == "pc" then
		f.C.CornerRadius = UDim.new(0.08, 0)
		if look == "amp" then
			f.BackgroundColor3, core.BackgroundColor3 = Color3.fromRGB(24, 22, 30), Color3.fromRGB(70, 70, 84)
			core.Size = UDim2.fromScale(0.75, 0.4)
			stroke.Color = c3(pal.mid)
		else
			f.BackgroundColor3, core.BackgroundColor3 = Color3.fromRGB(220, 224, 230), c3(pal.mid)
			core.Size = UDim2.fromScale(0.8, 0.6)
			core.Position = UDim2.fromScale(0.5, 0.42)
		end
		core.UICorner.CornerRadius = UDim.new(0.1, 0)
	elseif look == "void" then
		local k = 1 + math.sin(t * 0.3) * 0.08
		f.Size = UDim2.fromOffset(w * k, h * k)
		f.BackgroundColor3, core.BackgroundColor3 = c3(pal.void or 0x080610), c3(pal.deep)
		stroke.Color = c3(pal.light)
		f.Rotation = t * 3
		if math.random() < 0.4 then
			local a = math.random() * math.pi * 2
			addParticle({ x = pr[2] + math.cos(a) * pr[4], y = pr[3] + math.sin(a) * pr[4], vx = -math.cos(a) * 1.2, vy = -math.sin(a) * 1.2, life = 18, size = 2, color = c3(pal.light), z = 6 })
		end
	elseif look == "echo" or look == "ghost" then
		f.C.CornerRadius = UDim.new(0.2, 0)
		f.BackgroundColor3 = c3(pal.mid)
		f.BackgroundTransparency = look == "ghost" and (0.45 + math.sin(t * 0.2) * 0.15) or 0.75
		core.Visible = false
		stroke.Color = c3(pal.light)
		stroke.Transparency = 0.3
	else
		f.BackgroundTransparency = 0.6
		stroke.Color = c3(pal.light)
	end
	if isZone and pr[10] and pr[10] < 20 then
		f.BackgroundTransparency = math.max(f.BackgroundTransparency, 1 - pr[10] / 20)
	end
end

-- ITEMS (Sim/Items): each kind's 8 x 8 picture, built once from its pixel map, then one per item on the stage
local itemGuis = {} -- [item id] = frame
local ITEM_PX = 2 -- game pixels per item pixel (the web game draws them x2)
--- Builds an item's picture: 64 little squares from its map in Sim/Items.
local function itemPicture(kind)
	local f = Ui.new("Frame", { BackgroundTransparency = 1, AnchorPoint = Vector2.new(0.5, 1), Size = UDim2.fromScale(0, 0), ZIndex = 6, Parent = layers.Fighters })
	for y, row in Items.MAPS[kind] do
		for x = 1, #row do
			local col = Items.COLORS[string.sub(row, x, x)]
			if col then
				Ui.new("Frame", { BorderSizePixel = 0, BackgroundColor3 = c3(col), Position = UDim2.fromScale((x - 1) / 8, (y - 1) / 8), Size = UDim2.fromScale(1 / 8 + 0.005, 1 / 8 + 0.005), ZIndex = 6, Parent = f })
			end
		end
	end
	return f
end
--- Places every item in the snapshot (new ones get a picture; gone ones lose theirs).
local function drawItems(list)
	local seen = {}
	for _, it in list or {} do
		local id = it[1]
		seen[id] = true
		local g = itemGuis[id]
		if not g then
			g = itemPicture(it[2])
			itemGuis[id] = g
		end
		local sx, sy, s = toScreen(it[3], it[4])
		g.Position = UDim2.fromOffset(sx, sy)
		g.Size = UDim2.fromOffset(8 * ITEM_PX * s, 8 * ITEM_PX * s)
		g.Visible = it[5] ~= 1
	end
	for id, g in itemGuis do
		if not seen[id] then
			g:Destroy()
			itemGuis[id] = nil
		end
	end
end

-- A DARK stage (MASKED THRONE): a grid of dark cells over the screen, clear round each light (`dk` in the hazard
-- snapshot: a = how dark, r = each fighter's light radius, h = fixed lights { x, y, radius, strength }), like the web
-- game's 160 x 90 darkness canvas
local DARK_W, DARK_H = 40, 24
local darkCells = nil
--- How much a light lets through at distance d (radius r): full in the middle, 0.7 at 55%, nothing at the edge.
local function lightAt(d, r)
	if r <= 0 or d >= r then return 0 end
	local k = d / r
	return k < 0.55 and (1 - k / 0.55 * 0.3) or (0.7 * (1 - (k - 0.55) / 0.45))
end
local function drawDark(dk, fs)
	if not dk then
		if darkCells then
			for _, c in darkCells do c.Visible = false end
		end
		return
	end
	if not darkCells then
		darkCells = {}
		for j = 0, DARK_H - 1 do
			for i = 0, DARK_W - 1 do
				table.insert(darkCells, Ui.new("Frame", { BorderSizePixel = 0, BackgroundColor3 = Color3.fromRGB(6, 3, 14), Position = UDim2.fromScale(i / DARK_W, j / DARK_H),
					Size = UDim2.fromScale(1 / DARK_W + 0.002, 1 / DARK_H + 0.002), ZIndex = 30, Parent = layers.Front }))
			end
		end
	end
	-- every light in screen pixels: fighters (round their middle), then the fixed ones
	local lights = {}
	local _, _, sc = toScreen(0, 0)
	for _, fe in fs or {} do
		if has(fe[8], FLAG.alive) then
			local x, y = toScreen(fe[2], fe[3] - 24)
			table.insert(lights, { x, y, dk.r * sc, 1 })
		end
	end
	for _, L in dk.h or {} do
		local x, y = toScreen(L[1], L[2])
		table.insert(lights, { x, y, L[3] * sc, L[4] })
	end
	local cw, ch = screenW / DARK_W, screenH / DARK_H
	for j = 0, DARK_H - 1 do
		for i = 0, DARK_W - 1 do
			local cx, cy = (i + 0.5) * cw, (j + 0.5) * ch
			local left = 1
			for _, L in lights do
				local d = math.sqrt((cx - L[1]) ^ 2 + (cy - L[2]) ^ 2)
				left *= 1 - L[4] * lightAt(d, L[3])
			end
			local c = darkCells[j * DARK_W + i + 1]
			c.Visible = true
			c.BackgroundTransparency = 1 - dk.a * left
		end
	end
end

--- The stage's hazards from the snapshot (its module's own drawing), and the flashing CAUTION banner.
local function drawHazards(hz, frame, fs)
	local back, front, scr = Renderer.hzBack, Renderer.hzFront, Renderer.hzScreen
	back:begin()
	front:begin()
	scr:begin()
	Renderer.hzSky:begin()
	local M = hz and StageHz.module(Renderer.stageId) or nil
	if M then
		if M.draw then M.draw(back, hz, frame, Renderer.stageId) end
		if M.drawFront then M.drawFront(front, hz, frame, Renderer.stageId) end
		if M.drawScreen then M.drawScreen(scr, hz, frame, Renderer.stageId) end
		if M.drawSky then M.drawSky(Renderer.hzSky, hz, frame, Renderer.stageId) end
		local C = M.CYCLE
		if C and C.color then
			Renderer.banner.TextColor3 = c3(C.color)
		end
	end
	drawDark(hz and hz.dk or nil, fs)
	back:finish()
	front:finish()
	scr:finish()
	Renderer.hzSky:finish()
	Renderer.banner.Visible = hz ~= nil and hz.bn ~= nil and (frame % 16) < 11
	if Renderer.banner.Visible then Renderer.banner.Text = "CAUTION!\n" .. hz.bn end
end

local function drawProjectiles(list)
	local used = 0
	for _, pr in list do
		used += 1
		local g = projGui(used)
		local kind = pr[1]
		local owner = rosterBySlot[pr[5]]
		local def = owner and FIGHTERS[owner.fighter]
		local pal = def and def.pal or { light = 0x9ad8f0, core = 0xffffff, deep = 0x3060c0, shade = 0x101030, mid = 0x6080e0 }
		g.frame.Visible, g.img.Visible = true, false
		g.frame.Rotation = 0
		g.frame.C.CornerRadius = UDim.new(0.5, 0)
		g.frame.S.Transparency = 0.3
		g.core.Visible = true
		g.core.Size, g.core.Position = UDim2.fromScale(0.5, 0.5), UDim2.fromScale(0.5, 0.5)
		g.core.UICorner.CornerRadius = UDim.new(0.5, 0)
		g.frame.S.Color = Color3.new(1, 1, 1)
		g.frame.BackgroundTransparency = 0
		if kind == "fireball" then
			local sx, sy, s = toScreen(pr[2], pr[3])
			local r = pr[4] * 2 * s * (1 + 0.08 * math.sin(pr[6] * 0.8))
			g.frame.Position, g.frame.Size = UDim2.fromOffset(sx, sy), UDim2.fromOffset(r, r)
			g.frame.BackgroundColor3, g.core.BackgroundColor3 = c3(pal.light), c3(pal.core)
			if math.random() < 0.5 then addParticle({ x = pr[2], y = pr[3], vx = (math.random() - 0.5), vy = -0.3, life = 12, size = 3, shape = "round", color = c3(pal.deep), z = 6 }) end
		elseif kind == "bolt" then
			local sx, sy, s = toScreen(pr[2], pr[3])
			g.frame.Position, g.frame.Size = UDim2.fromOffset(sx, sy), UDim2.fromOffset(pr[4] * s, pr[4] * s)
			g.frame.C.CornerRadius = UDim.new(0.2, 0)
			g.frame.Rotation = 45 + pr[6] * 6
			g.frame.BackgroundColor3, g.core.BackgroundColor3 = c3(pal.mid), c3(pal.core)
			if math.random() < 0.5 then addParticle({ x = pr[2], y = pr[3], vx = 0, vy = 0, life = 14, size = 4, shape = "round", color = c3(pal.light), z = 6 }) end
		elseif kind == "orb" then
			local sx, sy, s = toScreen(pr[2], pr[3])
			local phase = pr[7]
			if phase == 0 then
				g.frame.Position, g.frame.Size = UDim2.fromOffset(sx, sy), UDim2.fromOffset(pr[4] * 2 * s, pr[4] * 2 * s)
				g.frame.BackgroundColor3, g.core.BackgroundColor3 = c3(pal.shade), c3(pal.light)
			elseif phase == 1 then
				local k = 1 - (pr[6] / 18) * 0.7
				local r = pr[8] * 2 * s * k
				g.frame.Position, g.frame.Size = UDim2.fromOffset(sx, sy), UDim2.fromOffset(r, r)
				g.frame.BackgroundColor3 = c3(pal.void or 0x0c0521)
				g.frame.BackgroundTransparency = 0.5
				g.core.BackgroundColor3 = c3(pal.light)
			else
				local k = pr[6] / 16
				local r = pr[9] * 2 * s * (0.6 + k)
				g.frame.Position, g.frame.Size = UDim2.fromOffset(sx, sy), UDim2.fromOffset(r, r)
				g.frame.BackgroundColor3 = Color3.new(1, 1, 1)
				g.frame.BackgroundTransparency = k
				g.core.BackgroundColor3 = c3(pal.light)
				g.frame.S.Transparency = k
			end
		elseif kind == "pool" then
			local x1, y1, s = toScreen(pr[2], pr[3])
			local x2 = toScreen(pr[4], pr[3])
			local grow = math.min(1, pr[6] / 10)
			local fade = (pr[7] - pr[6] < 30) and (pr[7] - pr[6]) / 30 or 1
			local cx, half = (x1 + x2) / 2, (x2 - x1) / 2 * grow
			g.frame.Position, g.frame.Size = UDim2.fromOffset(cx, y1 - 1 * s), UDim2.fromOffset(half * 2, 7 * s)
			g.frame.BackgroundColor3 = c3(pal.shade)
			g.frame.BackgroundTransparency = 1 - fade * 0.9
			g.core.BackgroundColor3 = c3(pal.mid)
			g.frame.C.CornerRadius = UDim.new(0.5, 0)
			if math.random() < 0.15 then addParticle({ x = pr[2] + math.random() * (pr[4] - pr[2]), y = pr[3] - 2, vx = 0, vy = -0.4, life = 20, size = 3, shape = "round", color = c3(pal.light), z = 6 }) end
		elseif kind == "shot" or kind == "zone" then
			drawKitThing(g, pr, pal, kind == "zone")
		elseif kind == "soul" or kind == "spirit" then
			g.frame.Visible = false
			g.img.Visible = true
			local sx, sy, s = toScreen(pr[2], pr[3] + math.sin(pr[6] * 0.12) * 2)
			local fr = Sprites.frame("soul_minion", math.floor(pr[6] / 3) % 12)
			local right = pr[4] > 0.05
			Sprites.place(g.img, fr, sx, sy, s * 0.55, 0.5, 0.6, right)
			g.img.ImageTransparency = (pr[8] == 1 and 0.6) or (pr[9] == 1 and 0.4) or 0.05
			g.img.ImageColor3 = (kind == "spirit") and Color3.fromRGB(170, 220, 255) or (pr[7] == 1 and Color3.fromRGB(255, 200, 200) or Color3.new(1, 1, 1))
		end
	end
	for i = used + 1, #projPool do
		projPool[i].frame.Visible = false
		projPool[i].img.Visible = false
	end
end

--------------------------------------------------------------------------- camera and the frame
local lastZone = nil -- the lobby zone the camera kept to last frame
local snapCam = false -- jump straight to the target (no easing) this frame
local function updateCamera(s, dt)
	local tx, ty, tz
	if isLobby then
		-- the city: follow you, but never show past its edges
		tz = 1.15
		tx, ty = 0, -95
		for _, fe in s.fs do
			if fe[1] == you then tx, ty = fe[2], fe[3] - 70 end
		end
		-- the part of the map you're in (the city, or THE UNDERCITY far off to the east): its edges; a hard cut when you
		-- move from one to the other (the grate, the ladder)
		local B = LobbyMap.bounds
		for _, z in LobbyMap.zones or {} do
			if tx >= z.x1 - 300 and tx <= z.x2 + 300 then
				B = z
				break
			end
		end
		Renderer.zoneId = B.id or "city"
		if B ~= lastZone then
			if lastZone ~= nil then snapCam = true end
			lastZone = B
		end
		local halfW, halfH = screenW / 2 / (unit * tz), screenH / 2 / (unit * tz)
		tx = math.clamp(tx, B.x1 + halfW, math.max(B.x1 + halfW, B.x2 - halfW))
		ty = math.clamp(ty, B.y1 + halfH, math.max(B.y1 + halfH, B.y2 - halfH))
	else
		local x1, x2, y1, y2 = 1e9, -1e9, 1e9, -1e9
		local n = 0
		for _, fe in s.fs do
			if has(fe[8], FLAG.alive) and fe[2] > -560 and fe[2] < 560 and fe[3] < 280 then
				x1, x2 = math.min(x1, fe[2]), math.max(x2, fe[2])
				y1, y2 = math.min(y1, fe[3] - 60), math.max(y2, fe[3])
				n += 1
			end
		end
		if s.bs then -- a boss fight: keep the whole arena and the boss in view
			local top = s.bs.top or (s.bs.id == "colossus" and -330 or -260)
			x1, x2, y1, y2 = math.min(x1, -250), math.max(x2, 250), math.min(y1, top), math.max(y2, 10)
			n = math.max(n, 1)
		end
		if n == 0 then
			tx, ty, tz = 0, -80, 1
		else
			tx, ty = (x1 + x2) / 2, (y1 + y2) / 2 - 10
			local w, h = (x2 - x1) + 260, (y2 - y1) + 250
			tz = math.clamp(math.min(Config.VIEW_W / w, Config.VIEW_H / h) * 1.05, 0.85, 1.6)
			tx = math.clamp(tx, -260, 260)
			-- keep the lowest fighter above the player plates (the bottom ~25% of the screen)
			ty = math.max(ty, y2 - 70 / tz)
			ty = math.clamp(ty, s.bs and -260 or -230, 40)
		end
	end
	local cm = s.bs and s.bs.cm
	if cm then -- a boss's cutscene shot (WIPERWARE): its own camera, eased in, or a hard cut
		tx, ty, tz = cm[1], cm[2], cm[3]
		if cm[4] == 1 then cam.x, cam.y, cam.z = tx, ty, tz end
	end
	if snapCam then
		snapCam = false
		cam.x, cam.y, cam.z = tx, ty, tz
	end
	local k = 1 - math.exp(-dt * 4)
	cam.x += (tx - cam.x) * k
	cam.y += (ty - cam.y) * k
	cam.z += (tz - cam.z) * k
end

function Renderer.update(dt)
	if not world then return end
	local ab = world.AbsoluteSize
	screenW, screenH = math.max(1, ab.X), math.max(1, ab.Y)
	unit = screenH / Config.VIEW_H
	if screenW / screenH < 1.5 then unit = screenW / Config.VIEW_W * 1.1 end -- tall / narrow screens
	local dtFrames = math.min(4, dt * 60)
	local s1 = snaps[#snaps]
	if not s1 then return end
	-- show a moment in the past so there are always two snapshots to blend between
	local renderT = now() - 1 / 20
	local a, b = s1, s1
	for i = #snaps, 2, -1 do
		if snaps[i - 1].t <= renderT then
			a, b = snaps[i - 1], snaps[i]
			break
		end
	end
	local alpha = 1
	if a ~= b then alpha = math.clamp((renderT - a.t) / math.max(1e-3, b.t - a.t), 0, 1) end
	local s = b.s
	updateCamera(s, dt)
	-- WIPERWARE's DISPLAY DRIVER FAILURE: torn copies of every fighter (`tear`), the picture upside down (`flip`, eased)
	local bv = not isLobby and s.bs and s.bs.v or nil
	Renderer.tearK = bv and bv.tear or 0
	local rotT = (bv and bv.flip == 1) and 180 or 0
	Renderer.rot = (Renderer.rot or 0) + (rotT - (Renderer.rot or 0)) * math.min(1, dt * 60 * 3 / 26)
	if math.abs(Renderer.rot - rotT) < 0.3 then Renderer.rot = rotT end
	world.Rotation = Renderer.rot
	-- screen shake
	local shx, shy = 0, 0
	if shake > 0.1 then
		shx, shy = (math.random() - 0.5) * shake * 2, (math.random() - 0.5) * shake * 2
		shake *= 0.88 ^ dtFrames
	end
	world.Position = UDim2.fromOffset(shx, shy)
	-- sky (a little parallax) and the stage's art tiles
	local wide = Renderer.stageId == Config.LOBBY_STAGE
	local skyScale = math.max(screenW / 640, screenH / 360) * (wide and 1.3 or 1.12)
	Renderer.sky.Size = UDim2.fromOffset(640 * skyScale, 360 * skyScale)
	local par = wide and 0.025 or 0.08
	Renderer.sky.Position = UDim2.fromOffset((screenW - 640 * skyScale) / 2 - cam.x * par * unit, (screenH - 360 * skyScale) / 2 - (cam.y + 90) * 0.05 * unit)
	for _, t in Renderer.tiles do
		local ix, iy, sc = toScreen(t.x, t.y)
		t.label.Position = UDim2.fromOffset(ix, iy)
		t.label.Size = UDim2.fromOffset(t.w * sc + 1, t.h * sc)
		if t.wander then -- someone walking back and forth (THE WANDERER): same place on every screen (the server clock)
			local wx, face = Renderer.wanderX(t.wander)
			ix, iy, sc = toScreen(wx - t.w / 2, t.y)
			t.label.Position = UDim2.fromOffset(ix, iy)
			local fr = (math.floor(os.clock() * (t.fps or 6)) % t.frames) * t.w
			t.label.ImageRectOffset = Vector2.new(face < 0 and fr + t.w or fr, 0)
			t.label.ImageRectSize = Vector2.new(face < 0 and -t.w or t.w, t.h)
		elseif t.frames then
			t.label.ImageRectOffset = Vector2.new((math.floor(os.clock() * (t.fps or 6)) % t.frames) * t.w, 0)
		end
	end
	-- fighters (blend positions between the two snapshots)
	local prevBySlot = {}
	for _, fe in a.s.fs do prevBySlot[fe[1]] = fe end
	local seen = {}
	for _, fe in s.fs do
		seen[fe[1]] = true
		drawFighter(fe, prevBySlot[fe[1]], alpha, dtFrames)
	end
	for slot, p in fighters do
		if not seen[slot] then
			for _, o in p.objs do o.Visible = false end
		end
	end
	drawProjectiles(s.ps)
	drawItems(not isLobby and s.it or nil)
	drawHazards(not isLobby and s.hz or nil, s.f or 0, s.fs)
	BossView.draw(not isLobby and s.bs or nil)
	Renderer.setLost(not isLobby and s.bs and s.bs.v and s.bs.v.lost or 0)
	drawSwooshes(dtFrames)
	-- the Limit dark: eases toward its target, and lifts once nobody is in a Limit
	local anyLimit = false
	for _, fe in s.fs do
		if has(fe[8], FLAG.limit) then anyLimit = true end
	end
	if not anyLimit then dimTarget = 1 end
	local dim = Renderer.dim
	dim.BackgroundTransparency += (dimTarget - dim.BackgroundTransparency) * math.min(1, dt * 8)
	-- STORY: the fog round you, the survive clock
	local st = s.st
	Renderer.fog.Visible = (isLobby and Renderer.forceFog == true) or (st ~= nil and st.d == 1) or (not isLobby and s.bs ~= nil and s.bs.fg == 1)
	if Renderer.fog.Visible then
		for _, fe in s.fs do
			if fe[1] == you then
				local fx, fy, sc = toScreen(fe[2], fe[3] - 30)
				Renderer.fog.Position = UDim2.fromOffset(fx, fy)
				Renderer.fog.Size = UDim2.fromOffset(150 * sc, 150 * sc)
			end
		end
	end
	Renderer.survive.Visible = st ~= nil and st.s ~= nil
	if Renderer.survive.Visible then
		Renderer.survive.Text = "SURVIVE " .. st.s
		Renderer.survive.TextColor3 = (st.s <= 10 and math.floor(os.clock() * 4) % 2 == 0) and Ui.RED or Ui.WHITE
	end
	stepParticles(dtFrames)
	for _, fn in padHooks do fn() end
	for _, fn in onFrameHooks do fn(s, dt) end
end

return Renderer
