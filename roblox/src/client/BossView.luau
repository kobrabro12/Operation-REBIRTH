-- BOSS FIGHTS on the players' screens: the boss itself (the parts its module sends every snapshot - captured
-- pictures, limbs, boxes, springs; see Sim/Boss), its health bar with its name and difficulty, the freeze-frame name
-- card as the fight starts, ENRAGED and the boss's taunt when you lose.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Rebirth")
local BossArt = require(Shared.Generated.BossArt)
local Boss = require(Shared.Sim.Boss)
local Sprites = require(script.Parent.Sprites)
local Ui = require(script.Parent.Ui)
local Gfx = require(script.Parent.Gfx)

local BossView = {}

local gui, layer, toScreen
local pools = { img = {}, frame = {} }
local used = { img = 0, frame = 0 }
local bar = nil
local OUT = Color3.fromRGB(16, 10, 8)
local ROMAN = Boss.ROMAN
-- bosses drawn by their own module (`draw` behind the arena's front, `drawFront` in front of it), through Gfx
local gBack, gFront, gSky, gScreen = nil, nil, nil, nil
local viewOf -- world point -> the web game's 640 x 360 view (for drawScreen)

local function c3(hex)
	return Color3.fromRGB(bit32.rshift(hex, 16) % 256, bit32.rshift(hex, 8) % 256, hex % 256)
end

--- Sets the module up: the screen, the layer the boss is drawn in (the arena's), the world->screen function.
--- `skyLayer` / `view` = the sky (behind the arena) and the 640 x 360 view function, for the bosses that draw on the
--- sky (`drawSky`) and over the whole screen (`drawScreen`, above even the health bar).
function BossView.init(screenGui, islandLayer, toScreenFn, skyLayer, view)
	gui, layer, toScreen = screenGui, islandLayer, toScreenFn
	gBack, gFront = Gfx.new(layer, 3, toScreen), Gfx.new(layer, 5, toScreen)
	gSky = Gfx.new(skyLayer, 3, view)
	gScreen = Gfx.new(screenGui, 90, view)
	viewOf = function(x, y)
		local sx, sy, s = toScreen(x, y)
		local W, H = screenGui.AbsoluteSize.X, screenGui.AbsoluteSize.Y
		return sx * 640 / math.max(1, W), sy * 360 / math.max(1, H), s * 360 / math.max(1, H)
	end
end
--- The bosses that draw themselves: their module's draw / drawFront, from the snapshot's `v`.
local function drawDrawn(bs)
	for _, g in { gBack, gFront, gSky, gScreen } do g:begin() end
	local K = bs and bs.v and Boss.module(bs.id)
	if K then
		local t = os.clock()
		if K.drawSky then K.drawSky(gSky, bs, t) end
		if K.draw then K.draw(gBack, bs, t) end
		if K.drawFront then K.drawFront(gFront, bs, t) end
		if K.drawScreen then K.drawScreen(gScreen, bs, t, viewOf) end
	end
	for _, g in { gBack, gFront, gSky, gScreen } do g:finish() end
end

local function nextImg()
	used.img += 1
	local im = pools.img[used.img]
	if not im then
		im = Sprites.newLabel(layer, 3)
		im.AnchorPoint = Vector2.new(0.5, 0.5)
		pools.img[used.img] = im
	end
	im.Visible = true
	return im
end
local function nextFrame()
	used.frame += 1
	local f = pools.frame[used.frame]
	if not f then
		f = Ui.new("Frame", { BorderSizePixel = 0, AnchorPoint = Vector2.new(0.5, 0.5), Parent = layer }, { Ui.new("UICorner", { CornerRadius = UDim.new(0, 0) }) })
		pools.frame[used.frame] = f
	end
	f.Visible = true
	f.Rotation = 0
	f.AnchorPoint = Vector2.new(0.5, 0.5)
	f.BackgroundTransparency = 0
	f:FindFirstChildOfClass("UICorner").CornerRadius = UDim.new(0, 0)
	return f
end

--- A straight bar from (x1, y1) to (x2, y2), w game pixels thick, on layer z.
local function segment(x1, y1, x2, y2, w, color, z, alpha)
	local ax, ay, s = toScreen(x1, y1)
	local bx, by = toScreen(x2, y2)
	local len = math.sqrt((bx - ax) ^ 2 + (by - ay) ^ 2)
	local f = nextFrame()
	f.Position = UDim2.fromOffset((ax + bx) / 2, (ay + by) / 2)
	f.Size = UDim2.fromOffset(len + w * s * 0.5, w * s)
	f.Rotation = math.deg(math.atan2(by - ay, bx - ax))
	f.BackgroundColor3 = color
	f.BackgroundTransparency = 1 - (alpha or 1)
	f.ZIndex = z
	return f
end

--- Draws the boss from its snapshot `bs` (or hides it when there's none).
function BossView.draw(bs)
	used.img, used.frame = 0, 0
	if bs then
		local art = BossArt[bs.id]
		for _, p in bs.p or {} do
			local kind = p[1]
			if kind == "i" then
				local pic = art and art.parts[p[2]]
				if pic then
					local x, y, L, flip, alpha, rot, sc = p[3], p[4], p[5], p[6] == 1, p[7], p[8], p[9]
					local im = nextImg()
					im.Image = Sprites.image(pic.img) or ""
					im.ImageRectOffset = Vector2.new(flip and pic.x + pic.w or pic.x, pic.y)
					im.ImageRectSize = Vector2.new(flip and -pic.w or pic.w, pic.h)
					-- the picture's centre from its anchor, mirrored, scaled and turned round the anchor
					local cx, cy = (pic.ox + pic.w / 2) * sc, (pic.oy + pic.h / 2) * sc
					if flip then cx = -cx end
					local co, si = math.cos(rot), math.sin(rot)
					local wx, wy = x + cx * co - cy * si, y + cx * si + cy * co
					local sx, sy, s = toScreen(wx, wy)
					im.Position = UDim2.fromOffset(sx, sy)
					im.Size = UDim2.fromOffset(pic.w * sc * s, pic.h * sc * s)
					im.Rotation = math.deg(rot)
					im.ImageTransparency = 1 - alpha + (bs.fl == 1 and 0.3 or 0)
					im.ZIndex = L == 0 and 3 or 5
				end
			elseif kind == "l" then
				local x1, y1, x2, y2, w, c, hi, L = p[2], p[3], p[4], p[5], p[6], p[7], p[8], p[9]
				local z = L == 0 and 3 or 5
				segment(x1, y1, x2, y2, w + 4, OUT, z)
				segment(x1, y1, x2, y2, w, bs.fl == 1 and Color3.fromRGB(255, 240, 208) or c3(c), z)
				if hi ~= 0 then segment(x1 - 2, y1 - 2, x2 - 2, y2 - 2, math.max(2, w * 0.35), c3(hi), z) end
			elseif kind == "r" or kind == "o" then
				local x, y, w, h, c, a, L = p[2], p[3], p[4], p[5], p[6], p[7], p[8]
				local f = nextFrame()
				local sx, sy, s = toScreen(x, y)
				if kind == "r" then
					f.AnchorPoint = Vector2.new(0, 0)
				else
					f.AnchorPoint = Vector2.new(0.5, 0.5)
					f:FindFirstChildOfClass("UICorner").CornerRadius = UDim.new(0.5, 0)
				end
				f.Position = UDim2.fromOffset(sx, sy)
				f.Size = UDim2.fromOffset(w * s, h * s)
				f.BackgroundColor3 = c3(c)
				f.BackgroundTransparency = 1 - a
				f.ZIndex = L == 0 and 3 or 5
			elseif kind == "z" then -- a coiled spring
				local x1, y1, x2, y2 = p[2], p[3], p[4], p[5]
				local dx, dy = x2 - x1, y2 - y1
				local L = math.max(1, math.sqrt(dx * dx + dy * dy))
				local nx, ny = -dy / L, dx / L
				local coils = math.max(5, math.round(L / 9))
				local px, py = x1, y1
				for i = 1, coils do
					local q = i / coils
					local w = (i == coils) and 0 or ((i % 2 == 1) and 7 or -7)
					local qx, qy = x1 + dx * q + nx * w, y1 + dy * q + ny * w
					segment(px, py, qx, qy, 3, Color3.fromRGB(200, 150, 46), 5)
					px, py = qx, qy
				end
			end
		end
	end
	for i = used.img + 1, #pools.img do pools.img[i].Visible = false end
	for i = used.frame + 1, #pools.frame do pools.frame[i].Visible = false end
	if gBack then drawDrawn(bs) end
	BossView.drawBar(bs)
end

--------------------------------------------------------------------------- the health bar
--- The bar across the top: name, difficulty, the white chip, the health (red when enraged), a tick at half.
function BossView.drawBar(bs)
	if not bs then
		if bar then bar.root.Visible = false end
		return
	end
	local info = Boss.info(bs.id)
	local T = Boss.TIERS[bs.tr] or Boss.TIERS[1]
	if not bar then
		local root = Ui.new("Frame", { Name = "BossBar", AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 58), Size = UDim2.fromOffset(620, 40), BackgroundTransparency = 1, ZIndex = 30, Parent = gui })
		local name = Ui.text({ Text = "", Font = Ui.PIXEL, TextSize = 18, Size = UDim2.new(1, 0, 0, 20), ZIndex = 31, Stroke = 3, Parent = root })
		local tier = Ui.text({ Text = "", Font = Ui.PIXEL, TextSize = 13, Size = UDim2.new(1, 0, 0, 20), TextXAlignment = Enum.TextXAlignment.Right, ZIndex = 31, Stroke = 3, Parent = root })
		local back = Ui.new("Frame", { Position = UDim2.fromOffset(0, 22), Size = UDim2.new(1, 0, 0, 16), BackgroundColor3 = Color3.fromRGB(42, 36, 54), BorderSizePixel = 0, ZIndex = 31, Parent = root }, { Ui.stroke(Color3.fromRGB(7, 6, 14), 3) })
		local chip = Ui.new("Frame", { Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.new(1, 1, 1), BackgroundTransparency = 0.15, BorderSizePixel = 0, ZIndex = 32, Parent = back })
		local hp = Ui.new("Frame", { Size = UDim2.fromScale(1, 1), BorderSizePixel = 0, ZIndex = 33, Parent = back })
		Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.fromScale(0.5, 0), Size = UDim2.new(0, 2, 1, 0), BackgroundColor3 = Color3.fromRGB(7, 6, 14), BorderSizePixel = 0, ZIndex = 34, Parent = back })
		bar = { root = root, name = name, tier = tier, chip = chip, hp = hp }
	end
	bar.root.Visible = true
	bar.name.Text = info.NAME
	bar.tier.Text = T.name
	bar.tier.TextColor3 = c3(T.color)
	bar.hp.Size = UDim2.fromScale(math.clamp(bs.hp / bs.mx, 0, 1), 1)
	bar.chip.Size = UDim2.fromScale(math.clamp(bs.ch / bs.mx, 0, 1), 1)
	bar.hp.BackgroundColor3 = bs.ph == 2 and Color3.fromRGB(255, 58, 58) or c3(info.COLOR)
	if bs.fl == 1 then bar.hp.BackgroundColor3 = Color3.new(1, 1, 1) end
end

--------------------------------------------------------------------------- the big moments
--- A line across the middle of the screen (ENRAGED!, the taunt), fading after `secs`.
local function bigLine(text, color, size, secs)
	local t = Ui.text({ Text = text, Font = Ui.PIXEL, TextSize = size, TextColor3 = color, TextWrapped = true, AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.28),
		Size = UDim2.fromOffset(1000, 120), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 60, Stroke = 4, Parent = gui })
	task.delay(secs, function()
		if t.Parent then Ui.tween(t, 0.5, { TextTransparency = 1 }) end
		task.delay(0.6, function() t:Destroy() end)
	end)
end
function BossView.rage(text)
	bigLine(text, Color3.fromRGB(255, 90, 58), 40, 1.6)
end
function BossView.taunt(text, id)
	local info = Boss.info(id or "colossus")
	bigLine(text, c3(info.COLOR), 30, 3.5)
end

--- The freeze-frame name card as the fight starts: letterbox, BOSS N, the name wiping on, its title, the difficulty.
--- The freeze-frame name card; `over` = { name, title, tag } replaces the boss's own (a second form's card).
--- True if this boss plays its own entrance first (its module has `startIntro`): its name card comes after it.
function BossView.hasIntro(id)
	local K = Boss.info(id)
	return K ~= nil and K.startIntro ~= nil
end

function BossView.card(id, tier, over)
	local info = Boss.info(id)
	over = over or {}
	local T = Boss.TIERS[tier] or Boss.TIERS[1]
	local root = Ui.new("Frame", { Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, ZIndex = 80, Parent = gui })
	local top = Ui.new("Frame", { Size = UDim2.new(1, 0, 0, 0), BackgroundColor3 = Color3.new(0, 0, 0), BorderSizePixel = 0, ZIndex = 80, Parent = root })
	local bot = Ui.new("Frame", { AnchorPoint = Vector2.new(0, 1), Position = UDim2.fromScale(0, 1), Size = UDim2.new(1, 0, 0, 0), BackgroundColor3 = Color3.new(0, 0, 0), BorderSizePixel = 0, ZIndex = 80, Parent = root })
	Ui.tween(top, 0.4, { Size = UDim2.new(1, 0, 0.12, 0) })
	Ui.tween(bot, 0.4, { Size = UDim2.new(1, 0, 0.12, 0) })
	local flash = Ui.new("Frame", { Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.new(1, 1, 1), BackgroundTransparency = 0.4, BorderSizePixel = 0, ZIndex = 81, Parent = root })
	Ui.tween(flash, 0.3, { BackgroundTransparency = 1 })
	local band = Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.68), Size = UDim2.new(1, 0, 0, 130), BackgroundColor3 = Color3.new(0, 0, 0), BackgroundTransparency = 0.45, BorderSizePixel = 0, ZIndex = 81, Parent = root })
	local line = Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.72), Size = UDim2.new(0, 0, 0, 3), BackgroundColor3 = c3(info.COLOR), BorderSizePixel = 0, ZIndex = 82, Parent = root })
	Ui.tween(line, 0.5, { Size = UDim2.new(0.8, 0, 0, 3) })
	local name = Ui.text({ Text = over.name or info.SHORT, Font = Ui.PIXEL, TextSize = 72, TextColor3 = Ui.WHITE, AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.64), Size = UDim2.fromOffset(1200, 90),
		TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 83, Stroke = 5, TextTransparency = 1, Parent = root })
	Ui.tween(name, 0.5, { TextTransparency = 0 })
	local title = Ui.text({ Text = over.title or info.TITLE, Font = Ui.PIXEL, TextSize = 20, TextColor3 = c3(info.COLOR), AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.77), Size = UDim2.fromOffset(1200, 30),
		TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 83, Stroke = 3, Parent = root })
	local tag = Ui.text({ Text = over.tag or ("-  BOSS " .. (ROMAN[id] or "") .. "  -"), Font = Ui.PIXEL, TextSize = 18, TextColor3 = Ui.WHITE, AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.06), Size = UDim2.fromOffset(600, 30),
		TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 83, Parent = root })
	local tr = Ui.text({ Text = T.name, Font = Ui.PIXEL, TextSize = 18, TextColor3 = c3(T.color), AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.94), Size = UDim2.fromOffset(600, 30),
		TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 83, Parent = root })
	task.delay(2.6, function()
		for _, o in root:GetDescendants() do
			if o:IsA("TextLabel") then Ui.tween(o, 0.4, { TextTransparency = 1 }) end
			if o:IsA("Frame") then Ui.tween(o, 0.4, { BackgroundTransparency = 1 }) end
		end
		task.delay(0.5, function() root:Destroy() end)
	end)
	return title, tag, tr, band
end

return BossView
