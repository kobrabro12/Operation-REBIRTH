-- Draws the lobby or a match from the server's snapshots: the sky and the island, every fighter with their
-- real sprites, projectiles, souls, hit sparks, KO effects and trails, with a camera that follows the action.
-- Everything is 2D on the screen (GUI objects), so it looks exactly like the web game.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Rebirth")
local Config = require(Shared.Config)
local Cosmetics = require(Shared.Cosmetics)
local FIGHTERS = require(Shared.Generated.Fighters)
local StageArt = require(Shared.Generated.StageArt)
local Sprites = require(script.Parent.Sprites)
local Ui = require(script.Parent.Ui)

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
	local art = StageArt["sky-sanctum"]
	Renderer.sky = Sprites.newLabel(layers.Sky, 1)
	Renderer.sky.Image = Sprites.image(art.sky) or ""
	Renderer.island = Sprites.newLabel(layers.Island, 2)
	Renderer.island.Image = Sprites.image(art.island) or ""
	if Renderer.island.Image == "" then
		Renderer.island.BackgroundTransparency = 0
		Renderer.island.BackgroundColor3 = Color3.fromRGB(110, 76, 40)
	end
end

function Renderer.setRoster(r, yourSlot, lobby)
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
	if lobby then Renderer.drawPads() end
end
function Renderer.setQueues(q)
	queueInfo = q
end
function Renderer.you() return you end
function Renderer.rosterEntry(slot) return rosterBySlot[slot] end
function Renderer.onFrame(fn) table.insert(onFrameHooks, fn) end

function Renderer.pushSnap(s)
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
	if p.shape == "round" then Ui.corner(UDim.new(0.5, 0)).Parent = f end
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
			f.BackgroundTransparency = p.fade == false and 0 or (1 - math.min(1, k * 1.6))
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

--------------------------------------------------------------------------- events from the server
function Renderer.onEvents(list)
	for _, e in list do
		if e.k == "spark" then
			spark(e.x, e.y, e.s or 1)
		elseif e.k == "puff" then
			puff(e.x, e.y, c3(e.c or 0xffffff), e.n)
		elseif e.k == "shake" then
			shake = math.max(shake, e.a or 6)
		elseif e.k == "ko" then
			local entry = rosterBySlot[e.killer]
			Renderer.koEffect(e.fx, e.x, e.y, e.victim)
			if entry and e.killer ~= e.slot and not isLobby then
				textBurst(e.x, e.y - 30, "KO!", Ui.GOLD, 40, 60)
			end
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
			local x1, y1, s = toScreen(pad.x - pad.w / 2, 0)
			local w = pad.w * s
			bar.Position = UDim2.fromOffset(x1, y1 - 3 * s)
			bar.Size = UDim2.fromOffset(w, 4 * s)
			local pulse = 0.55 + 0.15 * math.sin(os.clock() * 3)
			glowF.Position = UDim2.fromOffset(x1, y1 - 90 * s)
			glowF.Size = UDim2.fromOffset(w, 87 * s)
			glowF.BackgroundTransparency = pulse
			label.Position = UDim2.fromOffset(x1 + w / 2, y1 - 120 * s)
			sub.Position = UDim2.fromOffset(x1 + w / 2, y1 - 104 * s)
			local qi = queueInfo and queueInfo.q and queueInfo.q[pad.id]
			if qi and qi.n > 0 then
				sub.Text = string.format("%d / %d  -  %s", qi.n, pad.players, (pad.id == "cpu") and "starting" or ("CPUs join in " .. qi.wait .. "s"))
				sub.TextColor3 = Ui.GOLD
			else
				sub.Text = pad.id == "cpu" and "practice against a CPU" or "step on to queue"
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
	p.arrow = Ui.text({ Text = "▼", Font = Ui.BOLD, TextSize = 14, TextXAlignment = Enum.TextXAlignment.Center, AnchorPoint = Vector2.new(0.5, 1), Size = UDim2.fromOffset(30, 16), ZIndex = 9, Stroke = 2, Parent = layers.Tags })
	p.flood = Ui.new("Frame", { BorderSizePixel = 0, BackgroundColor3 = Color3.fromRGB(12, 5, 33), ZIndex = 4, Visible = false, Parent = layers.Back }, {
		Ui.new("UIGradient", { Rotation = 90, Color = ColorSequence.new(Color3.fromRGB(80, 40, 140), Color3.fromRGB(8, 2, 20)) }),
	})
	p.eyes = Ui.text({ Text = "◉   ◉", Font = Ui.BOLD, TextSize = 40, TextColor3 = Color3.fromRGB(255, 220, 90), TextXAlignment = Enum.TextXAlignment.Center, AnchorPoint = Vector2.new(0.5, 0.5), Size = UDim2.fromOffset(300, 60), ZIndex = 10, Visible = false, Parent = layers.Front })
	p.offscreen = Ui.new("Frame", { BorderSizePixel = 0, BackgroundColor3 = Color3.fromRGB(20, 14, 30), BackgroundTransparency = 0.2, AnchorPoint = Vector2.new(0.5, 0.5), Size = UDim2.fromOffset(44, 44), ZIndex = 12, Visible = false, Parent = layers.Tags }, {
		Ui.new("UICorner", { CornerRadius = UDim.new(0.5, 0) }), Ui.stroke(Config.SLOT_COLORS[((slot - 1) % 4) + 1], 3),
	})
	p.offImg = Sprites.newLabel(p.offscreen, 13)
	p.objs = { p.img, p.shield, p.charge, p.respawn, p.tag, p.arrow, p.flood, p.eyes, p.offscreen }
	p.trailT = 0
	fighters[slot] = p
	return p
end

local FLAG = { alive = 1, shield = 2, intangible = 4, flash = 8, respawn = 16, limit = 32, out = 64, possessed = 128, charge = 256, jet = 512, dizzy = 1024, seized = 2048, moving = 4096 }
local function has(flags, bitv) return bit32.band(flags, bitv) ~= 0 end
Renderer.FLAG = FLAG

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
	Sprites.place(p.img, fr, sx, sy, s, ox, oy, fe[4] < 0)
	local transp = 0
	if has(flags, FLAG.intangible) then transp = (math.floor(os.clock() * 20) % 2 == 0) and 0.55 or 0.3 end
	if has(flags, FLAG.flash) then transp = 0.25 end
	if has(flags, FLAG.seized) then transp = 0.5 end
	p.img.ImageTransparency = transp
	p.img.ImageColor3 = has(flags, FLAG.possessed) and Color3.fromRGB(200, 150, 255) or (has(flags, FLAG.dizzy) and Color3.fromRGB(255, 240, 170) or Color3.new(1, 1, 1))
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
	local tagY = sy - (def.headTop or 50) * s - 16
	p.tag.Visible = true
	p.tag.Position = UDim2.fromOffset(sx, tagY)
	local name = entry.label
	if isLobby then
		p.tag.Text = entry.vip and ("[VIP] " .. name) or name
		p.tag.TextColor3 = entry.vip and Ui.GOLD or Ui.WHITE
	else
		p.tag.Text = slot == you and "YOU" or name
		p.tag.TextColor3 = Config.SLOT_COLORS[((slot - 1) % 4) + 1]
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
local function updateCamera(s, dt)
	local tx, ty, tz
	if isLobby then
		tx, ty, tz = 0, -95, 1.12
		-- follow you a little in the lobby
		for _, fe in s.fs do
			if fe[1] == you then tx = math.clamp(fe[2] * 0.35, -120, 120) end
		end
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
		if n == 0 then
			tx, ty, tz = 0, -80, 1
		else
			tx, ty = (x1 + x2) / 2, (y1 + y2) / 2 - 10
			local w, h = (x2 - x1) + 260, (y2 - y1) + 250
			tz = math.clamp(math.min(Config.VIEW_W / w, Config.VIEW_H / h) * 1.05, 0.85, 1.6)
			tx = math.clamp(tx, -260, 260)
			-- keep the lowest fighter above the player plates (the bottom ~25% of the screen)
			ty = math.max(ty, y2 - 70 / tz)
			ty = math.clamp(ty, -230, 40)
		end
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
	-- screen shake
	local shx, shy = 0, 0
	if shake > 0.1 then
		shx, shy = (math.random() - 0.5) * shake * 2, (math.random() - 0.5) * shake * 2
		shake *= 0.88 ^ dtFrames
	end
	world.Position = UDim2.fromOffset(shx, shy)
	-- sky (a little parallax) and the island
	local art = StageArt["sky-sanctum"]
	local skyScale = math.max(screenW / 640, screenH / 360) * 1.12
	Renderer.sky.Size = UDim2.fromOffset(640 * skyScale, 360 * skyScale)
	Renderer.sky.Position = UDim2.fromOffset((screenW - 640 * skyScale) / 2 - cam.x * 0.08 * unit, (screenH - 360 * skyScale) / 2 - (cam.y + 90) * 0.05 * unit)
	local ix, iy, sc = toScreen(art.x, art.y)
	Renderer.island.Position = UDim2.fromOffset(ix, iy)
	Renderer.island.Size = UDim2.fromOffset(art.w * sc, art.h * sc)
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
	stepParticles(dtFrames)
	for _, fn in padHooks do fn() end
	for _, fn in onFrameHooks do fn(s, dt) end
end

return Renderer
