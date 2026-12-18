-- STORY MODE (THE LONG NIGHT) on the player's screen: the world map (nodes, paths, your marker), the battle panel
-- (what's on a node, who you fight as, your SUPPORT spirit), the spirits picker, the cutscenes, and the banners
-- before and after a battle. The server keeps the save and checks every request (Main.server: handlers.story*);
-- Shared/StoryLogic says what's open, so the map and the server agree.

local UserInputService = game:GetService("UserInputService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Rebirth")
local StoryLogic = require(Shared.StoryLogic)
local FIGHTERS = require(Shared.Generated.Fighters)
local Ui = require(script.Parent.Ui)
local Sprites = require(script.Parent.Sprites)

local Story = StoryLogic.data
local A = Story.ART
local StoryScreen = {}

local gui, request, sfx, stagePicture
local root = nil -- the whole story screen while it's open
local save = nil -- the story save the server last sent
local pick = { node = nil, fighter = Story.STORY.start }
local animators = {} -- little idle sprites (map marker, chips, cutscene actors)
local cut = nil -- the cutscene playing: { queue, id, shot, line, typed, ... }

local function c3(hex)
	return Color3.fromRGB(bit32.rshift(hex, 16) % 256, bit32.rshift(hex, 8) % 256, hex % 256)
end
local PURPLE, NIGHT = Color3.fromRGB(180, 138, 255), Color3.fromRGB(10, 8, 24)

--- Sets the module up (called once from Main).
function StoryScreen.init(screenGui, requestFn, sfxFn, stagePictureFn)
	gui, request, sfx, stagePicture = screenGui, requestFn, sfxFn, stagePictureFn
end

function StoryScreen.isOpen() return root ~= nil end

--------------------------------------------------------------------------- little pictures
--- A spirit's 96 px portrait on an ImageLabel (its place on the spirits pages).
local function spiritPortrait(parent, spiritId, z)
	local sp = Story.SPIRITS[spiritId]
	local im = Sprites.newLabel(parent, z)
	if not sp then return im end
	local per = A.perRow * A.rowsPerPage
	local page = sp.art // per + 1
	local i = sp.art % per
	im.Image = Sprites.image(A.pages[page]) or ""
	im.ImageRectOffset = Vector2.new((i % A.perRow) * A.size, (i // A.perRow) * A.size)
	im.ImageRectSize = Vector2.new(A.size, A.size)
	return im
end

--- An idle loop of a fighter inside `parent`, feet at (fx, fy) of the parent's size; tint / flip optional.
local function idle(parent, fid, fx, fy, scale, z, opts)
	local def = FIGHTERS[fid]
	if not def then return nil end
	opts = opts or {}
	local im = Sprites.newLabel(parent, z)
	if opts.tint then im.ImageColor3 = opts.tint end
	local a = { im = im, parent = parent, def = def, sheet = def.looks[1].sheets.idle, fx = fx, fy = fy, scale = scale, flip = opts.flip, t = math.random() * 3 }
	table.insert(animators, a)
	return im, a
end

local function stepAnimators(dt)
	for i = #animators, 1, -1 do
		local a = animators[i]
		if not a.im.Parent then
			table.remove(animators, i)
		else
			a.t += dt
			local size = a.parent.AbsoluteSize
			local fr = Sprites.frame(a.sheet, math.floor(a.t * 10) % math.max(1, math.min(32, Sprites.count(a.sheet))))
			local sc = typeof(a.scale) == "function" and a.scale() or a.scale
			Sprites.place(a.im, fr, size.X * a.fx, size.Y * a.fy, sc, a.def.originX or 0.5, a.def.originY or 0.92, a.flip == true)
		end
	end
end

local function fighterName(fid)
	local d = FIGHTERS[fid]
	return d and string.upper(d.name or fid) or string.upper(fid)
end

--------------------------------------------------------------------------- the map
local mapUi = {}

--- Where a map point sits on the map picture (0..1 of its width / height).
local function onMap(x, y)
	local b = A.box
	return (x - b.x0) / (b.x1 - b.x0), (y - b.y0) / (b.y1 - b.y0)
end

--- A path between two nodes: a dotted line of small squares.
local function drawLink(holder, a, b, lit)
	local ax, ay = onMap(a.x, a.y)
	local bx, by = onMap(b.x, b.y)
	local steps = 9
	for i = 1, steps - 1 do
		local t = i / steps
		Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(ax + (bx - ax) * t, ay + (by - ay) * t), Size = UDim2.fromOffset(4, 4),
			BackgroundColor3 = lit and Color3.fromRGB(255, 224, 138) or Color3.fromRGB(110, 90, 150), BackgroundTransparency = lit and 0.1 or 0.35, BorderSizePixel = 0, ZIndex = 43, Parent = holder })
	end
end

--- One node on the map, drawn by its kind and state; clicking it selects it.
local function drawNode(holder, n, st)
	local x, y = onMap(n.x, n.y)
	local big = (n.kind == "boss" or n.kind == "final") and 34 or (n.kind == "fighter" and 30 or (n.kind == "chest" and 18 or 26))
	local btn = Ui.new("TextButton", { Text = "", AutoButtonColor = false, AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(x, y), Size = UDim2.fromOffset(big, big),
		BackgroundColor3 = Color3.fromRGB(14, 10, 30), BorderSizePixel = 0, ZIndex = 45, Parent = holder })
	local col = PURPLE
	if n.kind == "spirit" then
		local sp = Story.SPIRITS[n.ref]
		col = c3(Story.TIERS[sp.tier].color)
		Ui.corner(UDim.new(0.5, 0)).Parent = btn
		if st == "cleared" then
			local im = spiritPortrait(btn, n.ref, 46)
			im.Size = UDim2.fromScale(1, 1)
			Ui.corner(UDim.new(0.5, 0)).Parent = im
		else -- a ball of shadow with eyes
			btn.BackgroundColor3 = Color3.fromRGB(20, 8, 36)
			Ui.text({ Text = st == "locked" and "?" or "• •", Font = Ui.BOLD, TextSize = 12, TextColor3 = st == "locked" and Ui.DIM or col, Size = UDim2.fromScale(1, 1), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 46, Parent = btn })
		end
	elseif n.kind == "fighter" then
		btn.Rotation = 45
		col = Color3.fromRGB(122, 216, 224)
		local face = Ui.new("Frame", { BackgroundTransparency = 1, Rotation = -45, Size = UDim2.fromScale(1, 1), ZIndex = 46, Parent = btn })
		idle(face, n.ref, 0.5, 0.98, 0.32, 46, { tint = st ~= "cleared" and Color3.fromRGB(110, 90, 160) or nil })
	elseif n.kind == "boss" or n.kind == "final" then
		col = n.kind == "final" and Color3.fromRGB(255, 74, 106) or Color3.fromRGB(255, 176, 58)
		Ui.corner(8).Parent = btn
		btn.BackgroundColor3 = Color3.fromRGB(40, 10, 16)
		Ui.text({ Text = n.kind == "final" and "★" or "!", Font = Ui.BOLD, TextSize = 22, TextColor3 = col, Size = UDim2.fromScale(1, 1), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 46, Parent = btn })
	elseif n.kind == "chest" then
		col = Ui.GOLD
		Ui.corner(4).Parent = btn
		btn.BackgroundColor3 = st == "cleared" and Color3.fromRGB(60, 50, 30) or Color3.fromRGB(170, 120, 30)
	elseif n.kind == "start" then
		col = Ui.WHITE
		Ui.corner(UDim.new(0.5, 0)).Parent = btn
		Ui.text({ Text = "★", Font = Ui.BOLD, TextSize = 18, TextColor3 = Ui.GOLD, Size = UDim2.fromScale(1, 1), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 46, Parent = btn })
	end
	local stroke = Ui.stroke(st == "locked" and Color3.fromRGB(90, 80, 110) or col, pick.node == n.id and 4 or 2)
	stroke.Parent = btn
	if st == "open" and n.kind ~= "start" then -- open nodes pulse
		local tw = game:GetService("TweenService"):Create(stroke, TweenInfo.new(0.7, Enum.EasingStyle.Sine, Enum.EasingDirection.InOut, -1, true), { Transparency = 0.7 })
		tw:Play()
	end
	if pick.node == n.id then
		Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(x, y), Size = UDim2.fromOffset(big + 14, big + 14), BackgroundTransparency = 1, ZIndex = 44, Parent = holder }, {
			Ui.corner(UDim.new(0.5, 0)), Ui.stroke(Ui.GOLD, 2, 0.2),
		})
	end
	btn.Activated:Connect(function()
		if cut then return end
		pick.node = n.id
		if sfx then sfx("menu") end
		StoryScreen.redraw()
	end)
end

--- The map: the picture, region names, paths, nodes and you.
local function buildMap(parent, states)
	local holder = Ui.new("Frame", { Name = "Map", AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromScale(1, 1),
		BackgroundColor3 = NIGHT, BorderSizePixel = 0, ZIndex = 41, Parent = parent }, {
		Ui.new("UIAspectRatioConstraint", { AspectRatio = (A.box.x1 - A.box.x0) / (A.box.y1 - A.box.y0) }), Ui.corner(10), Ui.stroke(Color3.fromRGB(80, 60, 130), 2),
	})
	local pic = Sprites.newLabel(holder, 42)
	pic.Image = Sprites.image(A.map) or ""
	pic.Size = UDim2.fromScale(1, 1)
	Ui.corner(10).Parent = pic
	-- region names (once something there is in sight)
	local regionSeen = {}
	for _, n in Story.NODES do
		if states[n.id] ~= "hidden" then regionSeen[n.region] = true end
	end
	for id, r in Story.REGIONS do
		if regionSeen[id] then
			local x, y = onMap(r.x, r.y)
			Ui.text({ Text = r.name, Font = Ui.PIXEL, TextSize = 14, TextColor3 = c3(r.glow), AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(x, y), Size = UDim2.fromOffset(260, 18),
				TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 44, Stroke = 2, Parent = holder })
		end
	end
	-- a found secret's islet
	for _, n in Story.NODES do
		if n.secret and states[n.id] ~= "hidden" then
			local x, y = onMap(n.x, n.y)
			Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(x, y), Size = UDim2.fromOffset(46, 46), BackgroundColor3 = c3(Story.REGIONS[n.region].ground), BorderSizePixel = 0, ZIndex = 42, Parent = holder }, {
				Ui.corner(UDim.new(0.5, 0)), Ui.stroke(Color3.fromRGB(255, 210, 63), 2, 0.3),
			})
		end
	end
	-- paths from every cleared node to what it shows
	for _, n in Story.NODES do
		if states[n.id] == "cleared" then
			for _, id in n.links do
				local m = StoryLogic.byId[id]
				if m and states[id] ~= "hidden" then drawLink(holder, n, m, states[id] == "cleared") end
			end
		end
	end
	for _, n in Story.NODES do
		if states[n.id] ~= "hidden" then drawNode(holder, n, states[n.id]) end
	end
	-- you, standing on the last place you won
	local at = StoryLogic.byId[save.at] or StoryLogic.byId.start
	local x, y = onMap(at.x, at.y)
	local you = Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.fromScale(x, y), Size = UDim2.fromOffset(60, 60), BackgroundTransparency = 1, ZIndex = 47, Parent = holder })
	idle(you, pick.fighter, 0.5, 0.82, 0.45, 48)
	return holder
end

--------------------------------------------------------------------------- the panel
local function chip(parent, text, color, order)
	local f = Ui.new("Frame", { Size = UDim2.fromOffset(0, 22), AutomaticSize = Enum.AutomaticSize.X, BackgroundColor3 = color, BackgroundTransparency = 0.75, BorderSizePixel = 0, LayoutOrder = order or 0, ZIndex = 52, Parent = parent }, {
		Ui.corner(6), Ui.new("UIPadding", { PaddingLeft = UDim.new(0, 8), PaddingRight = UDim.new(0, 8) }),
	})
	Ui.text({ Text = text, Font = Ui.BOLD, TextSize = 12, TextColor3 = color:Lerp(Color3.new(1, 1, 1), 0.5), Size = UDim2.fromOffset(0, 22), AutomaticSize = Enum.AutomaticSize.X, ZIndex = 53, Parent = f })
	return f
end

--- The right-hand panel: what's on the selected node, and the FIGHT button.
local function buildPanel(parent, states)
	local n = StoryLogic.byId[pick.node] or StoryLogic.byId.start
	local st = states[n.id]
	local p = Ui.panel({ AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -14, 0, 74), Size = UDim2.new(0, 340, 1, -88), Color = Color3.fromRGB(16, 12, 30), Trim = PURPLE, ZIndex = 50, Parent = parent })
	local list = Ui.new("ScrollingFrame", { Position = UDim2.fromOffset(14, 12), Size = UDim2.new(1, -28, 1, -150), BackgroundTransparency = 1, BorderSizePixel = 0, ScrollBarThickness = 4,
		CanvasSize = UDim2.new(), AutomaticCanvasSize = Enum.AutomaticSize.Y, ZIndex = 51, Parent = p }, {
		Ui.new("UIListLayout", { Padding = UDim.new(0, 8), SortOrder = Enum.SortOrder.LayoutOrder }),
	})
	local order = 0
	local function line(text, size, color, font)
		order += 1
		return Ui.text({ Text = text, Font = font or Ui.SEMI, TextSize = size, TextColor3 = color or Ui.WHITE, TextWrapped = true, Size = UDim2.new(1, 0, 0, 0), AutomaticSize = Enum.AutomaticSize.Y,
			LayoutOrder = order, ZIndex = 52, Parent = list })
	end
	local B = StoryLogic.battle(n)
	local kind, name, lore = "", "", ""
	if n.kind == "start" then
		kind, name = "THE FALLEN SANCTUM", "WHERE THE NIGHT BEGAN"
		lore = "THE FLOOR IS STILL WARM WHERE THE STAR BROKE. EVERYONE ELSE WAS TAKEN UP INTO THE DARK. FOLLOW THE PATHS. FREE THE ECHOES. BRING THEM HOME."
	elseif n.kind == "chest" then
		kind, name = "STAR CACHE", st == "cleared" and "AN EMPTY CACHE" or "A STAR CACHE"
		lore = st == "cleared" and "YOU ALREADY EMPTIED THIS ONE." or ("SOMETHING THE STAR LEFT BEHIND: " .. n.coins .. " COINS.")
	elseif n.kind == "spirit" then
		local sp = Story.SPIRITS[n.ref]
		kind, name, lore = (sp.secret and "SECRET " or "") .. "SPIRIT BATTLE", sp.name, string.upper(sp.lore or "")
	elseif n.kind == "fighter" then
		kind, name, lore = "RESCUE", fighterName(n.ref), "A HOLLOW WEARS THEIR FACE. BEAT IT AND THEY JOIN YOU."
	else
		kind, name, lore = n.kind == "final" and "THE END OF THE NIGHT" or "WARDEN", B.title, "A WARDEN OF THE DARK. IT WILL NOT GO EASY."
	end
	line(kind, 13, PURPLE, Ui.BOLD)
	line(name, 20, Ui.WHITE, Ui.BOLD)
	if n.kind == "spirit" then
		local sp = Story.SPIRITS[n.ref]
		order += 1
		local row = Ui.new("Frame", { Size = UDim2.new(1, 0, 0, 96), BackgroundTransparency = 1, LayoutOrder = order, ZIndex = 52, Parent = list })
		local pic = Ui.new("Frame", { Size = UDim2.fromOffset(96, 96), BackgroundColor3 = Color3.fromRGB(8, 6, 18), ZIndex = 52, Parent = row }, { Ui.corner(10), Ui.stroke(c3(Story.TIERS[sp.tier].color), 2) })
		if st == "cleared" then
			local im = spiritPortrait(pic, sp.id, 53)
			im.Size = UDim2.fromScale(1, 1)
		else
			Ui.text({ Text = "?", Font = Ui.PIXEL, TextSize = 44, TextColor3 = Color3.fromRGB(110, 90, 160), Size = UDim2.fromScale(1, 1), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 53, Parent = pic })
		end
		Ui.text({ Text = Story.TIERS[sp.tier].name .. "\nPOWER " .. Ui.num(sp.power) .. "\nGIFT: " .. (Story.PERK_TEXT[sp.perk] or sp.perk), Font = Ui.BOLD, TextSize = 13,
			TextColor3 = c3(Story.TIERS[sp.tier].color), TextWrapped = true, TextYAlignment = Enum.TextYAlignment.Top, Position = UDim2.fromOffset(108, 4), Size = UDim2.new(1, -108, 1, -4), ZIndex = 52, Parent = row })
	end
	if lore ~= "" then line(lore, 13, Ui.DIM, Ui.BODY) end
	if B then
		line("STAGE: " .. string.upper(string.gsub(B.stage, "-", " ")), 12, Color3.fromRGB(138, 216, 255), Ui.BOLD)
		for _, t in B.ruleText or {} do line("•  " .. t, 13, Color3.fromRGB(255, 224, 138), Ui.SEMI) end
		local yours, theirs = StoryLogic.power(save), B.power or 0
		line("YOUR POWER " .. Ui.num(yours) .. "   vs   " .. Ui.num(theirs), 13, yours >= theirs and Ui.GREEN or Ui.RED, Ui.BOLD)
	end
	if st == "locked" then line("LOCKED:  " .. StoryLogic.lockReason(save, n), 13, Ui.RED, Ui.BOLD) end
	-- who you fight as (your freed fighters)
	local bottom = Ui.new("Frame", { AnchorPoint = Vector2.new(0, 1), Position = UDim2.new(0, 14, 1, -12), Size = UDim2.new(1, -28, 0, 130), BackgroundTransparency = 1, ZIndex = 51, Parent = p })
	Ui.text({ Text = "FIGHT AS", Font = Ui.BOLD, TextSize = 12, TextColor3 = Ui.DIM, Size = UDim2.new(1, 0, 0, 14), ZIndex = 52, Parent = bottom })
	local chips = Ui.new("ScrollingFrame", { Position = UDim2.fromOffset(0, 16), Size = UDim2.new(1, 0, 0, 52), BackgroundTransparency = 1, BorderSizePixel = 0, ScrollBarThickness = 3,
		ScrollingDirection = Enum.ScrollingDirection.X, CanvasSize = UDim2.new(), AutomaticCanvasSize = Enum.AutomaticSize.X, ZIndex = 52, Parent = bottom }, {
		Ui.new("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, Padding = UDim.new(0, 6) }),
	})
	for i, fid in StoryLogic.freedFighters(save) do
		local b = Ui.new("TextButton", { Text = "", AutoButtonColor = false, Size = UDim2.fromOffset(44, 44), BackgroundColor3 = Color3.fromRGB(30, 24, 50), LayoutOrder = i, ZIndex = 53, Parent = chips }, {
			Ui.corner(8), Ui.stroke(fid == pick.fighter and Ui.GOLD or Color3.fromRGB(80, 70, 110), fid == pick.fighter and 3 or 1),
		})
		idle(b, fid, 0.5, 0.95, 0.3, 54)
		b.Activated:Connect(function()
			pick.fighter = fid
			if sfx then sfx("menu") end
			StoryScreen.redraw()
		end)
	end
	-- the support spirit + FIGHT
	local sup = StoryLogic.support(save)
	Ui.button({ Text = sup and ("SUPPORT: " .. sup.name) or "SUPPORT: NONE", TextSize = 11, Color = Color3.fromRGB(60, 44, 100), Position = UDim2.fromOffset(0, 74), Size = UDim2.new(0.5, -4, 0, 48), ZIndex = 53, Parent = bottom }, function()
		StoryScreen.spirits()
	end)
	local can = st == "open" or (st == "cleared" and B ~= nil)
	local label = n.kind == "chest" and "OPEN" or (st == "cleared" and "FIGHT AGAIN" or "FIGHT!")
	Ui.button({ Text = can and label or (st == "locked" and "LOCKED" or "-"), TextSize = 20, Color = can and Ui.GOLD or Color3.fromRGB(60, 56, 70), TextColor = can and Ui.INK or Ui.DIM,
		AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, 0, 0, 74), Size = UDim2.new(0.5, -4, 0, 48), ZIndex = 53, Parent = bottom }, function()
		if not can or cut then return end
		if sfx then sfx("go") end
		local a, b = request("storyFight", n.id, pick.fighter)
		if n.kind == "chest" and type(a) == "table" then
			save = a
			StoryScreen.redraw()
			StoryScreen.toast("+" .. (b and b.coins or 0) .. " COINS", Ui.GOLD)
		elseif not a then
			StoryScreen.toast(b or "CAN'T DO THAT YET", Ui.RED)
		end
	end)
end

--------------------------------------------------------------------------- the whole screen
--- Rebuilds the screen from the save (after any change).
function StoryScreen.redraw()
	if not root then return end
	for _, c in root:GetChildren() do
		if c.Name ~= "Cut" and c.Name ~= "Toast" then c:Destroy() end
	end
	-- the top bar
	Ui.text({ Text = "THE LONG NIGHT", Font = Ui.PIXEL, TextSize = 30, TextColor3 = Ui.GOLD, Position = UDim2.fromOffset(20, 14), Size = UDim2.fromOffset(400, 40), ZIndex = 50, Stroke = 3, Parent = root })
	local P = StoryLogic.progress(save)
	Ui.text({ Text = string.format("%d%%   -   %d SPIRITS   -   %d FRIENDS FREED   -   %d WARDENS", P.pct, P.spirits, P.fighters, P.wardens), Font = Ui.BOLD, TextSize = 14, TextColor3 = Ui.DIM,
		Position = UDim2.fromOffset(330, 22), Size = UDim2.fromOffset(600, 26), ZIndex = 50, Parent = root })
	Ui.button({ Text = "BACK TO THE CITY", TextSize = 14, Color = Color3.fromRGB(70, 60, 110), AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -14, 0, 14), Size = UDim2.fromOffset(190, 44), ZIndex = 55, Parent = root }, function()
		if cut then return end
		request("storyLeave")
	end)
	local area = Ui.new("Frame", { Position = UDim2.fromOffset(14, 74), Size = UDim2.new(1, -382, 1, -88), BackgroundTransparency = 1, ZIndex = 41, Parent = root })
	local states = {}
	for _, n in Story.NODES do states[n.id] = StoryLogic.state(save, n.id) end
	if not pick.node or states[pick.node] == "hidden" then
		pick.node = nil
		for _, n in Story.NODES do
			if states[n.id] == "open" and n.kind ~= "chest" then
				pick.node = n.id
				break
			end
		end
		pick.node = pick.node or save.at or "start"
	end
	buildMap(area, states)
	buildPanel(root, states)
end

--- Opens the story screen with the save the server sent; `after` = a battle's result (cutscenes, banners).
function StoryScreen.open(newSave, after)
	save = newSave
	if not save.freed[pick.fighter] then pick.fighter = Story.STORY.start end
	if root then root:Destroy() end
	animators = {}
	root = Ui.new("Frame", { Name = "Story", Size = UDim2.fromScale(1, 1), BackgroundColor3 = NIGHT, BorderSizePixel = 0, Active = true, ZIndex = 40, Parent = gui }, {
		Ui.gradient(Color3.fromRGB(14, 10, 36), Color3.fromRGB(4, 3, 12), 90),
	})
	pick.node = nil
	StoryScreen.redraw()
	-- what to play: this battle's cutscenes, then anything newly due (a region's opening, the secret)
	local queue = {}
	if after and after.cuts then
		for _, id in after.cuts do table.insert(queue, id) end
	end
	for _, id in StoryLogic.dueCuts(save) do
		if not table.find(queue, id) then table.insert(queue, id) end
	end
	if after and after.res then
		local r = after.res
		if r.fighter then StoryScreen.toast(fighterName(r.fighter) .. " JOINS YOU!  +" .. r.coins .. " COINS", Color3.fromRGB(122, 216, 224))
		elseif r.spirit then StoryScreen.toast((Story.SPIRITS[r.spirit] and Story.SPIRITS[r.spirit].name or "A SPIRIT") .. " IS FREE!  +" .. r.coins .. " COINS", Ui.GOLD)
		elseif r.coins > 0 then StoryScreen.toast("+" .. r.coins .. " COINS", Ui.GOLD) end
	end
	if #queue > 0 then StoryScreen.playCuts(queue) end
end

function StoryScreen.close()
	if root then root:Destroy() end
	root, cut = nil, nil
end

--- A short message across the top of the map.
function StoryScreen.toast(text, color)
	if not root then return end
	local old = root:FindFirstChild("Toast")
	if old then old:Destroy() end
	local t = Ui.text({ Name = "Toast", Text = text, Font = Ui.PIXEL, TextSize = 26, TextColor3 = color or Ui.WHITE, AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 64), Size = UDim2.fromOffset(900, 40),
		TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 90, Stroke = 3, Parent = root })
	task.delay(3.5, function()
		if t.Parent then Ui.tween(t, 0.5, { TextTransparency = 1 }) end
		task.delay(0.6, function() t:Destroy() end)
	end)
end

--------------------------------------------------------------------------- the spirits picker
--- Your freed spirits: pick one as your SUPPORT (its power and gift come with you), or none.
function StoryScreen.spirits()
	if not root or cut then return end
	local o = Ui.new("TextButton", { Name = "Cut", Text = "", AutoButtonColor = false, Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.new(0, 0, 0), BackgroundTransparency = 0.35, ZIndex = 70, Parent = root })
	local p = Ui.panel({ AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromScale(0.8, 0.8), Color = Color3.fromRGB(18, 14, 34), Trim = PURPLE, ZIndex = 71, Parent = o })
	Ui.text({ Text = "YOUR SPIRITS  -  PICK YOUR SUPPORT", Font = Ui.PIXEL, TextSize = 24, TextColor3 = Ui.GOLD, Position = UDim2.fromOffset(20, 12), Size = UDim2.new(1, -40, 0, 34), ZIndex = 72, Stroke = 2, Parent = p })
	local grid = Ui.new("ScrollingFrame", { Position = UDim2.fromOffset(20, 56), Size = UDim2.new(1, -40, 1, -120), BackgroundTransparency = 1, BorderSizePixel = 0, ScrollBarThickness = 5,
		CanvasSize = UDim2.new(), AutomaticCanvasSize = Enum.AutomaticSize.Y, ZIndex = 72, Parent = p }, {
		Ui.new("UIGridLayout", { CellSize = UDim2.fromOffset(150, 150), CellPadding = UDim2.fromOffset(10, 10), SortOrder = Enum.SortOrder.LayoutOrder }),
	})
	local function choose(id)
		if sfx then sfx("menu") end
		local s2 = request("storySupport", id)
		if type(s2) == "table" then save = s2 end
		o:Destroy()
		StoryScreen.redraw()
	end
	local list = {}
	for id in save.spirits do
		if Story.SPIRITS[id] then table.insert(list, Story.SPIRITS[id]) end
	end
	table.sort(list, function(a, b) return a.power > b.power end)
	for i, sp in list do
		local card = Ui.new("TextButton", { Text = "", AutoButtonColor = false, BackgroundColor3 = Color3.fromRGB(28, 22, 48), LayoutOrder = i, ZIndex = 73, Parent = grid }, {
			Ui.corner(10), Ui.stroke(save.support == sp.id and Ui.GOLD or c3(Story.TIERS[sp.tier].color), save.support == sp.id and 4 or 2),
		})
		local im = spiritPortrait(card, sp.id, 74)
		im.Position, im.Size = UDim2.fromOffset(27, 6), UDim2.fromOffset(96, 96)
		Ui.text({ Text = sp.name, Font = Ui.BOLD, TextSize = 10, TextWrapped = true, TextXAlignment = Enum.TextXAlignment.Center, Position = UDim2.fromOffset(4, 102), Size = UDim2.new(1, -8, 0, 24), ZIndex = 74, Parent = card })
		Ui.text({ Text = Ui.num(sp.power) .. "  " .. string.upper(sp.perk), Font = Ui.BOLD, TextSize = 11, TextColor3 = c3(Story.TIERS[sp.tier].color), TextXAlignment = Enum.TextXAlignment.Center,
			Position = UDim2.fromOffset(4, 126), Size = UDim2.new(1, -8, 0, 18), ZIndex = 74, Parent = card })
		card.Activated:Connect(function() choose(sp.id) end)
	end
	if #list == 0 then
		Ui.text({ Text = "NO SPIRITS YET. FREE ONE ON THE MAP AND IT WILL WANT TO HELP.", Font = Ui.BOLD, TextSize = 16, TextColor3 = Ui.DIM, Size = UDim2.fromOffset(700, 40), ZIndex = 74, Parent = grid })
	end
	Ui.button({ Text = "NO SUPPORT", Color = Color3.fromRGB(70, 60, 100), AnchorPoint = Vector2.new(0, 1), Position = UDim2.new(0, 20, 1, -14), Size = UDim2.fromOffset(180, 44), ZIndex = 74, Parent = p }, function() choose(nil) end)
	Ui.button({ Text = "CLOSE", Color = Ui.RED, AnchorPoint = Vector2.new(1, 1), Position = UDim2.new(1, -20, 1, -14), Size = UDim2.fromOffset(140, 44), ZIndex = 74, Parent = p }, function() o:Destroy() end)
end

--------------------------------------------------------------------------- cutscenes
local BG = { -- the backgrounds that aren't a stage: colour bands top -> bottom
	sky = { 0x07061a, 0x100c34, 0x1a1450 }, void = { 0x020108, 0x07041a, 0x0c0624 }, star = { 0x120a34, 0x2a1660, 0x4a2a90 },
	eater = { 0x14020a, 0x2a0612, 0x07020a }, dawn = { 0x3a2a6a, 0xd86a7a, 0xffc88a },
}

--- Shows one shot: its background, actors, title or first line.
local function showShot()
	local layer = cut.layer
	for _, c in layer:GetChildren() do c:Destroy() end
	local shot = cut.shots[cut.shot]
	cut.line, cut.typed, cut.t = 1, 0, 0
	local bg = shot.bg or "void"
	if string.sub(bg, 1, 6) == "stage:" then
		local f = Ui.new("Frame", { Size = UDim2.fromScale(1, 1), BackgroundColor3 = NIGHT, BorderSizePixel = 0, ClipsDescendants = true, ZIndex = 81, Parent = layer })
		stagePicture(f, string.sub(bg, 7), 82)
		if shot.ruined then Ui.new("Frame", { Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.fromRGB(20, 6, 30), BackgroundTransparency = 0.45, BorderSizePixel = 0, ZIndex = 84, Parent = f }) end
	else
		local cols = BG[bg] or BG.void
		local f = Ui.new("Frame", { Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.new(1, 1, 1), BorderSizePixel = 0, ZIndex = 81, Parent = layer }, {
			Ui.new("UIGradient", { Rotation = 90, Color = ColorSequence.new({ ColorSequenceKeypoint.new(0, c3(cols[1])), ColorSequenceKeypoint.new(0.5, c3(cols[2])), ColorSequenceKeypoint.new(1, c3(cols[3])) }) }),
		})
		if bg == "eater" then -- VESPERION's mouth: a huge dark maw with a red rim
			local open = shot.open or 0.3
			Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.42), Size = UDim2.fromScale(0.5 + open * 0.4, 0.12 + open * 0.5), BackgroundColor3 = Color3.fromRGB(2, 0, 4), ZIndex = 82, Parent = f }, {
				Ui.corner(UDim.new(0.5, 0)), Ui.stroke(Color3.fromRGB(255, 74, 106), 4),
			})
		end
	end
	for i = 1, 40 do -- stars / shards
		local fx = shot.fx or {}
		if table.find(fx, "stars") or table.find(fx, "shards") or bg == "sky" or bg == "void" then
			local isShard = table.find(fx, "shards") and i % 2 == 0
			local d = Ui.new("Frame", { Position = UDim2.fromScale(math.random(), math.random() * 0.7), Size = UDim2.fromOffset(isShard and 4 or 2, isShard and 7 or 2), Rotation = isShard and 30 or 0,
				BackgroundColor3 = isShard and Color3.fromRGB(190, 140, 255) or Ui.WHITE, BackgroundTransparency = math.random() * 0.5, BorderSizePixel = 0, ZIndex = 85, Parent = layer })
			if isShard then Ui.tween(d, 3 + math.random() * 3, { Position = UDim2.fromScale(d.Position.X.Scale - 0.1, 1.05) }, Enum.EasingStyle.Linear) end
		end
	end
	-- the actors (the web game's 640 x 360 view: x, y = feet)
	cut.actors = {}
	for _, a in shot.actors or {} do
		local holder = Ui.new("Frame", { BackgroundTransparency = 1, Size = UDim2.fromScale(1, 1), ZIndex = 86, Parent = layer })
		local im, an = idle(holder, a.f, a.x / 640, a.y / 360, function() return (a.s or 0.5) * 7 * layer.AbsoluteSize.Y / 720 end, 87,
			{ tint = a.hollow and Color3.fromRGB(110, 86, 170) or nil, flip = a.flip })
		if im then
			if a.glow then -- a soft aura behind them
				local x, y = a.x / 640, a.y / 360
				Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(x, y - 0.1), Size = UDim2.fromScale(0.16, 0.28), BackgroundColor3 = PURPLE, BackgroundTransparency = 0.8, BorderSizePixel = 0, ZIndex = 86, Parent = holder }, { Ui.corner(UDim.new(0.5, 0)) })
			end
			table.insert(cut.actors, { a = a, im = im, an = an })
			if a.fade == "in" then
				im.ImageTransparency = 1
				Ui.tween(im, 1.2, { ImageTransparency = 0 })
			end
		end
	end
	-- flash / shake moments
	for _, e in shot.fx or {} do
		local kind, at = string.match(e, "^(%a+)@(%d+)$")
		if kind == "flash" then
			task.delay(tonumber(at) / 60, function()
				if not cut or not cut.layer.Parent then return end
				local fl = Ui.new("Frame", { Size = UDim2.fromScale(1, 1), BackgroundColor3 = Ui.WHITE, BorderSizePixel = 0, ZIndex = 95, Parent = cut.layer })
				Ui.tween(fl, 0.5, { BackgroundTransparency = 1 })
			end)
		end
	end
	cut.box.Visible = shot.title == nil
	cut.title.Visible = shot.title ~= nil
	if shot.title then
		cut.title.Text = shot.title[1]
		cut.sub.Text = shot.title[2] or ""
		cut.titleEnds = os.clock() + (shot.len or 200) / 60
	end
end

--- The next line (or the next shot, or the next cutscene, or the end).
local function advance()
	if not cut then return end
	local shot = cut.shots[cut.shot]
	local lines = shot.lines or {}
	local cur = lines[cut.line]
	if cur and cut.typed < #cur[2] then -- still typing: show the whole line
		cut.typed = #cur[2]
		return
	end
	if cut.line < #lines then
		cut.line += 1
		cut.typed = 0
		return
	end
	if cut.shot < #cut.shots then
		cut.shot += 1
		showShot()
		return
	end
	task.spawn(request, "storySeen", cut.id)
	save.seen[cut.id] = true
	table.remove(cut.queue, 1)
	if #cut.queue > 0 then
		StoryScreen.startCut()
	else
		cut.root:Destroy()
		cut = nil
	end
end
StoryScreen.advance = advance

--- Starts the first cutscene in the queue.
function StoryScreen.startCut()
	local id = cut.queue[1]
	local c = Story.CUTS[id]
	if not c then
		table.remove(cut.queue, 1)
		if #cut.queue > 0 then return StoryScreen.startCut() end
		cut.root:Destroy()
		cut = nil
		return
	end
	cut.id, cut.shots, cut.shot = id, c.shots, 1
	showShot()
end

--- Plays cutscenes one after another over the map (J / space / click goes on, SKIP skips them all).
function StoryScreen.playCuts(queue)
	if not root then return end
	if cut then
		for _, id in queue do table.insert(cut.queue, id) end
		return
	end
	local o = Ui.new("TextButton", { Name = "Cut", Text = "", AutoButtonColor = false, Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.new(0, 0, 0), BorderSizePixel = 0, ZIndex = 80, Parent = root })
	local layer = Ui.new("Frame", { Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, ClipsDescendants = true, ZIndex = 80, Parent = o })
	local box = Ui.panel({ AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -24), Size = UDim2.new(0.86, 0, 0, 130), Color = Color3.fromRGB(8, 6, 18), Trim = PURPLE, ZIndex = 96, Parent = o })
	local speaker = Ui.text({ Text = "", Font = Ui.PIXEL, TextSize = 20, Position = UDim2.fromOffset(20, 10), Size = UDim2.new(1, -40, 0, 24), ZIndex = 97, Stroke = 2, Parent = box })
	local text = Ui.text({ Text = "", Font = Ui.BOLD, TextSize = 18, TextWrapped = true, TextYAlignment = Enum.TextYAlignment.Top, Position = UDim2.fromOffset(20, 40), Size = UDim2.new(1, -40, 1, -50), ZIndex = 97, Parent = box })
	local title = Ui.text({ Text = "", Font = Ui.PIXEL, TextSize = 64, TextColor3 = Ui.GOLD, AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.45), Size = UDim2.fromOffset(1000, 80), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 97, Stroke = 4, Visible = false, Parent = o })
	local sub = Ui.text({ Text = "", Font = Ui.BOLD, TextSize = 18, TextColor3 = Ui.DIM, AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.fromScale(0.5, 0.53), Size = UDim2.fromOffset(1000, 30), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 97, Parent = title })
	sub.Position = UDim2.new(0.5, 0, 1, 6)
	Ui.button({ Text = "SKIP", TextSize = 14, Color = Color3.fromRGB(60, 50, 90), AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -16, 0, 16), Size = UDim2.fromOffset(110, 40), ZIndex = 99, Parent = o }, function()
		if not cut then return end
		for _, id in cut.queue do
			task.spawn(request, "storySeen", id)
			save.seen[id] = true
		end
		o:Destroy()
		cut = nil
	end)
	Ui.text({ Text = "CLICK / SPACE TO GO ON", Font = Ui.SEMI, TextSize = 12, TextColor3 = Ui.DIM, AnchorPoint = Vector2.new(1, 1), Position = UDim2.new(1, -16, 1, -8), Size = UDim2.fromOffset(240, 16), TextXAlignment = Enum.TextXAlignment.Right, ZIndex = 97, Parent = box })
	o.Activated:Connect(advance)
	cut = { queue = table.clone(queue), root = o, layer = layer, box = box, speaker = speaker, text = text, title = title, sub = sub, t = 0 }
	StoryScreen.startCut()
end

UserInputService.InputBegan:Connect(function(input, processed)
	if not cut then return end
	local k = input.KeyCode
	if k == Enum.KeyCode.Space or k == Enum.KeyCode.J or k == Enum.KeyCode.Return or k == Enum.KeyCode.ButtonA then advance() end
end)

--- Every frame: idle loops, the typewriter, walking actors, title cards.
function StoryScreen.step(dt)
	if not root then return end
	stepAnimators(dt)
	if not cut or not cut.shots then return end
	local shot = cut.shots[cut.shot]
	cut.t += dt
	if shot.title then
		if os.clock() >= (cut.titleEnds or 0) then advance() end
		return
	end
	local cur = (shot.lines or {})[cut.line]
	if cur then
		cut.typed = math.min(#cur[2], cut.typed + dt * 60)
		cut.speaker.Text = cur[1] ~= "" and cur[1] or ""
		cut.speaker.TextColor3 = Story.SPEAKERS[cur[1]] and c3(Story.SPEAKERS[cur[1]]) or Ui.GOLD
		cut.text.Text = string.sub(cur[2], 1, math.floor(cut.typed))
	elseif cut.t > (shot.len or 120) / 60 then
		advance()
	end
	for _, A2 in cut.actors do -- walking (`to`) and being pulled up (`rise`)
		local a = A2.a
		local f = cut.t * 60
		if a.to then
			local k = math.clamp(f / 180, 0, 1)
			A2.an.fx, A2.an.fy = (a.x + (a.to[1] - a.x) * k) / 640, (a.y + (a.to[2] - a.y) * k) / 360
		end
		if a.rise and f > a.rise then A2.an.fy = a.y / 360 - (f - a.rise) * 0.006 end
	end
end

--------------------------------------------------------------------------- around a battle
--- The banner as a story battle starts: its title and rules.
function StoryScreen.matchBanner(info)
	if not info then return end
	local o = Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 90), Size = UDim2.new(1, 0, 0, 60 + #(info.lines or {}) * 22), BackgroundColor3 = Color3.fromRGB(7, 6, 14),
		BackgroundTransparency = 0.25, BorderSizePixel = 0, ZIndex = 120, Parent = gui }, { Ui.stroke(info.color and c3(info.color) or Ui.GOLD, 2) })
	Ui.text({ Text = info.title or "", Font = Ui.PIXEL, TextSize = 30, TextColor3 = Ui.WHITE, Size = UDim2.new(1, 0, 0, 44), Position = UDim2.fromOffset(0, 6), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 121, Stroke = 3, Parent = o })
	Ui.text({ Text = table.concat(info.lines or {}, "\n"), Font = Ui.BOLD, TextSize = 16, TextColor3 = Color3.fromRGB(255, 224, 138), Size = UDim2.new(1, 0, 1, -50), Position = UDim2.fromOffset(0, 48),
		TextXAlignment = Enum.TextXAlignment.Center, TextYAlignment = Enum.TextYAlignment.Top, ZIndex = 121, Stroke = 2, Parent = o })
	task.delay(4, function()
		if not o.Parent then return end
		Ui.tween(o, 0.5, { BackgroundTransparency = 1 })
		for _, c in o:GetChildren() do
			if c:IsA("TextLabel") then Ui.tween(c, 0.5, { TextTransparency = 1 }) end
		end
		task.delay(0.6, function() o:Destroy() end)
	end)
end

--- The end of a story battle: FREED or DEFEATED over the match.
function StoryScreen.result(data)
	local won = data.won
	local o = Ui.text({ Text = won and (data.res and data.res.fighter and "FREED!" or "SPIRIT FREED!") or "DEFEATED...", Font = Ui.PIXEL, TextSize = 72, TextColor3 = won and Ui.GOLD or Ui.RED,
		AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.4), Size = UDim2.fromOffset(1000, 100), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 130, Stroke = 5, Parent = gui })
	if sfx then sfx(won and "win" or "lose") end
	task.delay(3.6, function() o:Destroy() end)
end

return StoryScreen
