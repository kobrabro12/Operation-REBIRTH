-- THE BACKROOMS on the player's screen: the NOCLIP RIFTS (glitching tears that jump every SHIFT), the bottles of
-- ALMOND WATER, the MEMENTOS you haven't found, LEVEL 2's water over you, LEVEL 1's lights going out, each level's
-- name card, and a small line with the next SHIFT. The server (server/Features/Backrooms.luau) sends the "br" state.

local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Rebirth")
local Config = require(Shared.Config)
local Ui = require(script.Parent.Ui)

local BackroomsView = {}
local Renderer, Hud, sfx = nil, nil, nil
local B = Config.BACKROOMS
local state = nil -- the last "br" state
local stateAt = 0 -- os.clock() it came
local flashUntil = 0 -- the SHIFT's flicker
local rifts, waters, mementos = {}, {}, {}
local water = nil -- LEVEL 2's water surface (in front of the fighters)
local wall = nil -- LEVEL !'s wall of static (and its glow)
local chaseAt, chase = 0, nil -- when the run started (os.clock) and its { x0, v, a, max } from the server
local line = nil
local ZONES = {}
for i, L in B.levels do ZONES[L.zone] = i end

-- little pixel pictures (8 wide): the almond water bottle and the four mementos
local MAPS = {
	water = { "..WW....", "..ww....", ".AAAA...", ".AYYA...", ".AYYA...", ".AYYA...", ".AYYA...", ".AAAA..." },
	keycard = { "........", "KKKKKKK.", "KwwKbbK.", "KwwKbbK.", "KKKKKKK.", "KbbbbbK.", "KKKKKKK.", "........" },
	tape = { "........", "TTTTTTTT", "TwwTTwwT", "TwoTTowT", "TwwTTwwT", "TTTTTTTT", "TTwwwwTT", "........" },
	duck = { "...DD...", "..DDDk..", "..DDDDo.", "...DD...", ".DDDDDD.", "DDDDDDDD", ".DDDDDD.", "..DDDD.." },
	hat = { "...p....", "...H....", "..HwH...", "..HHH...", ".HwHHH..", ".HHHwH..", "HHHHHHH.", "pppppppp" },
}
local COLORS = {
	W = Color3.fromRGB(240, 240, 230), w = Color3.fromRGB(250, 250, 250), A = Color3.fromRGB(200, 232, 255), Y = Color3.fromRGB(240, 220, 170),
	K = Color3.fromRGB(70, 120, 200), b = Color3.fromRGB(30, 40, 70), T = Color3.fromRGB(50, 46, 60), o = Color3.fromRGB(150, 140, 160),
	D = Color3.fromRGB(255, 214, 64), k = Color3.fromRGB(20, 20, 20), H = Color3.fromRGB(255, 90, 140), p = Color3.fromRGB(255, 214, 64),
}

--- A small picture made of frames from one of MAPS (sized by its parent: a square).
local function picture(name, parent)
	local f = Ui.new("Frame", { BackgroundTransparency = 1, AnchorPoint = Vector2.new(0.5, 1), ZIndex = 6, Visible = false, Parent = parent })
	for y, row in MAPS[name] do
		for x = 1, #row do
			local col = COLORS[string.sub(row, x, x)]
			if col then
				Ui.new("Frame", { BorderSizePixel = 0, BackgroundColor3 = col, Position = UDim2.fromScale((x - 1) / 8, (y - 1) / 8), Size = UDim2.fromScale(1 / 8 + 0.01, 1 / 8 + 0.01), ZIndex = 6, Parent = f })
			end
		end
	end
	return f
end

--- A NOCLIP RIFT: a black tear with jittering cyan / magenta / white slices (redrawn every frame by `drawRift`).
local function newRift()
	local holder = Ui.new("Frame", { BackgroundTransparency = 1, AnchorPoint = Vector2.new(0.5, 1), ZIndex = 5, Visible = false, Parent = Renderer.layers.Back })
	local parts = {}
	for i = 1, 10 do
		local col = (i <= 4) and Color3.fromRGB(6, 4, 14) or ({ Color3.fromRGB(60, 240, 255), Color3.fromRGB(255, 70, 200), Color3.fromRGB(255, 255, 255) })[(i % 3) + 1]
		parts[i] = Ui.new("Frame", { BorderSizePixel = 0, BackgroundColor3 = col, ZIndex = 5, Parent = holder })
	end
	local label = Ui.text({ Text = "", Font = Ui.PIXEL, TextSize = 12, TextColor3 = Color3.fromRGB(160, 250, 255), TextXAlignment = Enum.TextXAlignment.Center, AnchorPoint = Vector2.new(0.5, 1), Size = UDim2.fromOffset(160, 16), ZIndex = 6, Stroke = 2, Parent = Renderer.layers.Tags })
	return { holder = holder, parts = parts, label = label }
end

--- Places and shakes one rift at world (x, y) - its slices jump about a few times a second.
local function drawRift(r, x, y, seed, t)
	local sx, sy, sc = Renderer.toScreen(x, y)
	local w, h = 22 * sc, 70 * sc
	r.holder.Visible = true
	r.holder.Position = UDim2.fromOffset(sx, sy)
	r.holder.Size = UDim2.fromOffset(w, h)
	local tick = math.floor(t * 12)
	local rng = Random.new(seed * 977 + tick)
	for i, p in r.parts do
		if i <= 4 then -- the tear itself: a jagged black core
			local k = (i - 1) / 4
			local ww = (0.35 + 0.3 * math.sin(k * 3 + t * 6)) * w
			p.Position = UDim2.fromOffset((w - ww) / 2 + rng:NextNumber(-2, 2) * sc, k * h)
			p.Size = UDim2.fromOffset(ww, h / 4 + 1)
		else -- glitch slices sticking out sideways
			local yy = rng:NextNumber(0, 1) * h
			local ww = rng:NextNumber(0.3, 1.6) * w
			p.Position = UDim2.fromOffset(w / 2 - ww / 2 + rng:NextNumber(-6, 6) * sc, yy)
			p.Size = UDim2.fromOffset(ww, math.max(1, rng:NextNumber(1, 3) * sc))
			p.BackgroundTransparency = rng:NextNumber(0, 0.5)
		end
	end
	r.label.Position = UDim2.fromOffset(sx, sy - h - 4 * sc)
	r.label.Text = (math.floor(t * 2) % 2 == 0) and "NOCLIP" or ">> RUN >>"
	r.label.Visible = true
end

--- Sets up the pieces (after Renderer.init).
function BackroomsView.init(renderer, hud, sfxFn)
	Renderer, Hud, sfx = renderer, hud, sfxFn
	for i = 1, #B.levels * Config.BR.riftsPerLevel do rifts[i] = newRift() end
	for i = 1, #B.levels do waters[i] = picture("water", Renderer.layers.Back) end
	for i, L in B.levels do
		if L.memento then mementos[i] = picture(L.memento.id, Renderer.layers.Back) end
	end
	water = Ui.new("Frame", { BorderSizePixel = 0, BackgroundColor3 = Color3.fromRGB(90, 210, 235), BackgroundTransparency = 0.55, Visible = false, ZIndex = 4, Parent = Renderer.layers.Front }, {
		Ui.new("Frame", { Name = "Top", BorderSizePixel = 0, BackgroundColor3 = Color3.fromRGB(232, 255, 255), BackgroundTransparency = 0.2, Size = UDim2.new(1, 0, 0, 2), ZIndex = 5 }),
	})
	-- LEVEL !'s wall of static: a black-and-red slab with jittering bands, a jagged leading edge and a red glow
	wall = Ui.new("Frame", { BackgroundColor3 = Color3.fromRGB(8, 0, 2), BorderSizePixel = 0, Visible = false, ZIndex = 9, Parent = Renderer.layers.Front })
	for i = 1, 26 do
		Ui.new("Frame", { Name = "S" .. i, BorderSizePixel = 0, BackgroundColor3 = (i % 3 == 0) and Color3.fromRGB(255, 255, 255) or Color3.fromRGB(220, 20, 40), ZIndex = 10, Parent = wall })
	end
	Ui.new("Frame", { Name = "Glow", BorderSizePixel = 0, BackgroundColor3 = Color3.fromRGB(255, 30, 40), BackgroundTransparency = 0.6, Size = UDim2.new(0, 60, 1, 0), Position = UDim2.new(1, 0, 0, 0), ZIndex = 9, Parent = wall })
	line = Ui.text({ Text = "", Font = Ui.PIXEL, TextSize = 16, TextColor3 = Color3.fromRGB(226, 206, 122), AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 64), Size = UDim2.fromOffset(600, 22), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 60, Stroke = 2, Visible = false, Parent = Renderer.layers.Tags })
	Renderer.onFrame(BackroomsView.frame)
end

--- The "br" state from the server: remember it, and react to what just happened.
function BackroomsView.set(data)
	state, stateAt = data, os.clock()
	local p = data.phase
	if p == "arrive" and chase then return end -- (LEVEL !'s own banner is up)
	if p == "arrive" or p == "noclip" then
		local L = B.levels[data.level]
		if p == "noclip" then
			sfx("glitch")
			sfx("whoosh")
		end
		if L then Hud.big(L.name .. "\n" .. L.sub, p == "noclip" and Color3.fromRGB(160, 250, 255) or Color3.fromRGB(226, 206, 122), 2, 46) end
	elseif p == "run" then
		chase, chaseAt = data.chase, os.clock()
		sfx("alarm")
		Hud.big("LEVEL !\nRUN FOR YOUR LIFE", Color3.fromRGB(255, 60, 60), 2.2, 52)
	elseif p == "escaped" then
		chase = nil
		sfx("coin")
		Hud.big(data.first and "YOU MADE IT\nRING THE BELL... IF YOU DARE" or "YOU MADE IT", Color3.fromRGB(255, 214, 120), 3, 44)
	elseif p == "caught" then
		chase = nil
		sfx("glitch")
		Hud.big("CAUGHT\nBACK TO LEVEL 0", Color3.fromRGB(255, 60, 60), 2.2, 46)
	elseif p == "shift" then
		flashUntil = os.clock() + 1.2
		sfx("buzz")
	elseif p == "dark" then
		sfx("buzz")
	elseif p == "water" then
		sfx("coin")
		Hud.big(data.coins > 0 and ("ALMOND WATER  +" .. data.coins) or "ALMOND WATER", Color3.fromRGB(240, 220, 170), 1.2, 36)
	elseif p == "memento" then
		sfx("coin")
		sfx("whoosh")
		Hud.big(data.all and "ALL FOUR MEMENTOS!\nLEVEL HOPPER" or (data.name .. "\nMEMENTO " .. data.found .. " / " .. (data.of or 4)), Color3.fromRGB(122, 224, 240), 2.5, 40)
	end
end

--- Every frame: draw what's in the levels (only while you're in one of them).
function BackroomsView.frame(_, _)
	local zone = Renderer.zoneId
	local here = ZONES[zone or ""]
	local t = os.clock()
	-- THE WANDERER's talk spot walks with him
	for _, spot in Config.SPOTS do
		if spot.id == "wanderer" then
			for _, L in B.levels do
				if L.wanderer then spot.x = Renderer.wanderX(L.wanderer) end
			end
		end
	end
	if not here or not state then
		for _, r in rifts do
			r.holder.Visible = false
			r.label.Visible = false
		end
		for _, w in waters do w.Visible = false end
		for _, m in mementos do m.Visible = false end
		water.Visible, line.Visible, wall.Visible = false, false, false
		Renderer.forceFog = false
		chase = nil
		return
	end
	-- LEVEL !'s wall, worked out here from when the run started (same sums as the server)
	if chase and B.levels[here].desk then
		local n = (os.clock() - chaseAt) * 60
		local tMax = (chase[4] - chase[2]) / chase[3]
		local wx
		if n < tMax then
			wx = chase[1] + chase[2] * n + 0.5 * chase[3] * n * n
		else
			wx = chase[1] + chase[2] * tMax + 0.5 * chase[3] * tMax * tMax + chase[4] * (n - tMax)
		end
		local Lr = B.levels[here]
		local ax, ay, sc = Renderer.toScreen(Lr.x1 - 400, Lr.y1)
		local bx, by = Renderer.toScreen(wx, Lr.y2)
		wall.Visible = bx > ax
		wall.Position = UDim2.fromOffset(ax, ay)
		wall.Size = UDim2.fromOffset(math.max(0, bx - ax), by - ay)
		local rng = Random.new(math.floor(t * 20))
		for _, b in wall:GetChildren() do
			if string.sub(b.Name, 1, 1) == "S" then
				local h = rng:NextNumber(2, 10) * sc
				b.Position = UDim2.new(1, -rng:NextNumber(0, 120) * sc, 0, rng:NextNumber(0, 1) * (by - ay))
				b.Size = UDim2.fromOffset(rng:NextNumber(20, 120) * sc, h)
				b.BackgroundTransparency = rng:NextNumber(0, 0.5)
			end
		end
		local gl = wall:FindFirstChild("Glow")
		if gl then
			gl.Size = UDim2.new(0, 60 * sc, 1, 0)
			gl.BackgroundTransparency = 0.55 + 0.2 * math.sin(t * 14)
		end
	else
		wall.Visible = false
	end
	-- the SHIFT: the whole picture flickers
	local flick = t < flashUntil and (math.floor(t * 18) % 3 == 0)
	Renderer.dim.BackgroundTransparency = flick and 0.25 or Renderer.dim.BackgroundTransparency
	for i, r in rifts do
		local rr = state.rifts[i]
		if rr and not flick then
			drawRift(r, rr[1], rr[2], i, t)
		else
			r.holder.Visible = false
			r.label.Visible = false
		end
	end
	for i, w in waters do
		local ww = nil
		for _, e in state.waters do
			if e[1] == i then ww = e end
		end
		w.Visible = ww ~= nil
		if ww then
			local sx, sy, sc = Renderer.toScreen(ww[2], ww[3] - 2 + math.sin(t * 3 + i) * 2)
			w.Position = UDim2.fromOffset(sx, sy)
			w.Size = UDim2.fromOffset(14 * sc, 14 * sc)
		end
	end
	for i, m in mementos do
		local L = B.levels[i] -- (only levels with a MEMENTO have one here)
		local have = state.mem and state.mem[L.memento.id]
		m.Visible = not have
		if not have then
			local sx, sy, sc = Renderer.toScreen(L.memento.x, L.memento.y - 3 + math.sin(t * 2) * 3)
			m.Position = UDim2.fromOffset(sx, sy)
			m.Size = UDim2.fromOffset(16 * sc, 16 * sc)
			m.Rotation = math.sin(t * 1.5) * 8
		end
	end
	-- LEVEL 2's water, in front of you, so you look like you're in it
	local L = B.levels[here]
	local P = L.pool
	water.Visible = P ~= nil
	if P then
		local x1, y1 = Renderer.toScreen(P.x1, P.top)
		local x2, y2 = Renderer.toScreen(P.x2, L.y2)
		water.Position = UDim2.fromOffset(x1, y1 + math.sin(t * 2) * 1)
		water.Size = UDim2.fromOffset(x2 - x1, y2 - y1)
	end
	-- LEVEL 1's lights out: only a ring round you
	local dark = false
	for _, k in state.dark or {} do
		if k == here then dark = true end
	end
	Renderer.forceFog = dark
	-- the SHIFT clock
	local left = math.max(0, (state.next or 0) - math.floor(t - stateAt))
	line.Visible = true
	line.Text = L.norift and (chase and "DON'T STOP RUNNING" or "LEVEL !  -  RUN FOR YOUR LIFE") or string.format("%s  -  %s     NOCLIP RIFTS SHIFT IN %d", L.name, L.sub, left)
	line.TextColor3 = (left <= 3 and math.floor(t * 4) % 2 == 0) and Color3.fromRGB(255, 90, 90) or Color3.fromRGB(226, 206, 122)
end

return BackroomsView
