-- CLASSIC MODE on the player's screen (port of ClassicScene + ClassicEndingScene; data Generated/Classic):
--   the picker   - your fighter (any of the 12) and a difficulty, with each fighter's clears and gold trophy marks
--   the route    - the seven rounds as cards (cleared ticked, the next lit, the boss a "?"), FIGHT / GIVE UP / LEAVE;
--                  after a loss, CONTINUE? (the same round again, counted against the clear's coins) or GIVE UP
--   TROPHIES     - every fighter's CLASSIC TROPHY: a gold statue once earned, a dark one until then, with its plaque
--   the ENDING   - after the boss falls: eight shots of 7.5 s (the web game's backdrops, captured - pic in
--                  Classic.pics; "ruin" = the beaten boss's arena at dawn - the fighter standing / walking / far off /
--                  sitting, captions typed into the letterbox, fades), THE END, then the trophy turning on its pedestal.
-- The server runs the runs (server/Features/Classic). Main.client opens it on State "screen" name = "classic".

local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Rebirth")
local Classic = require(Shared.Generated.Classic)
local Cosmetics = require(Shared.Cosmetics)
local FIGHTERS = require(Shared.Generated.Fighters)
local Ui = require(script.Parent.Ui)
local Sprites = require(script.Parent.Sprites)
local Screens = require(script.Parent.Screens)

local ClassicScreen = {}

local gui, request, sfx
local root = nil -- the CLASSIC screen while it's open
local film = nil -- the ending while it plays
local state = { info = nil, fighter = "soul-summoner", tier = 1, view = "pick" }
local GOLD = Color3.fromRGB(255, 214, 90)
-- the ending's timings (frames at 60 a second, as the web game): a shot, its fades, caption typing, THE END card,
-- before a skip works
local SHOT, FADE, TYPE, END_LEN, SKIP_AFTER = 450, 30, 2, 240, 60
-- the letterbox (game pixels of the 640 x 360 view): its bars top and bottom
local BAR = { top = 28, bottom = 56 }

local function c3(hex)
	return Color3.fromRGB(bit32.rshift(hex, 16) % 256, bit32.rshift(hex, 8) % 256, hex % 256)
end
--- A fighter's short name for cards.
local function nameOf(fid)
	for _, F in Cosmetics.FIGHTERS do
		if F.id == fid then return F.name end
	end
	return string.upper(fid)
end

function ClassicScreen.init(screenGui, requestFn, sfxFn)
	gui, request, sfx = screenGui, requestFn, sfxFn
end
function ClassicScreen.isOpen() return root ~= nil or film ~= nil end

--- Closes the screen (not the ending).
function ClassicScreen.close()
	if root then root:Destroy() end
	root = nil
end

--------------------------------------------------------------------------- the panel
local build -- (forward: the views redraw through it)

--- The frame every view is drawn into: a dark full-screen backdrop and the gold-trimmed panel.
local function panel(title)
	if root then root:Destroy() end
	root = Ui.new("Frame", { Name = "Classic", Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.fromRGB(10, 8, 18), ZIndex = 40, Parent = gui }, {
		Ui.gradient(Color3.fromRGB(40, 28, 14), Color3.fromRGB(8, 6, 14), 90),
	})
	local p = Ui.panel({ AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(1100, 640), Color = Color3.fromRGB(22, 16, 30), Trim = GOLD, ZIndex = 41, Parent = root })
	Ui.text({ Text = title, Font = Ui.PIXEL, TextSize = 32, TextColor3 = GOLD, Position = UDim2.fromOffset(24, 12), Size = UDim2.fromOffset(800, 42), ZIndex = 42, Stroke = 3, Parent = p })
	Ui.button({ Text = "LEAVE", Color = Ui.RED, AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -14, 0, 14), Size = UDim2.fromOffset(110, 42), TextSize = 15, ZIndex = 44, Parent = p }, function()
		request("classicLeave")
		ClassicScreen.close()
	end)
	return p
end

--- A fighter's clears on a difficulty, from the last info.
local function clears(fid, tier)
	local c = state.info and state.info.clears and state.info.clears[fid]
	return c and c[tier] or 0
end
local function hasTrophy(fid)
	return clears(fid, 1) + clears(fid, 2) + clears(fid, 3) > 0
end

--- THE PICKER: the 12 fighters, the three difficulties, START (or the run in progress), TROPHIES.
local function viewPick()
	local p = panel("CLASSIC")
	Ui.text({ Text = "SIX FIGHTS, EACH WITH A TWIST - THEN SOMETHING TERRIBLE WAITS AT THE END. BEAT IT FOR A GOLD TROPHY.", Font = Ui.BOLD, TextSize = 13, TextColor3 = Ui.DIM, Position = UDim2.fromOffset(26, 54), Size = UDim2.fromOffset(900, 18), ZIndex = 42, Parent = p })
	local grid = Ui.new("Frame", { Position = UDim2.fromOffset(24, 84), Size = UDim2.fromOffset(700, 470), BackgroundTransparency = 1, ZIndex = 42, Parent = p }, {
		Ui.new("UIGridLayout", { CellSize = UDim2.fromOffset(166, 150), CellPadding = UDim2.fromOffset(8, 8) }),
	})
	for i, F in Cosmetics.FIGHTERS do
		local sel = state.fighter == F.id
		local card = Ui.new("TextButton", { Text = "", AutoButtonColor = false, LayoutOrder = i, BackgroundColor3 = sel and Color3.fromRGB(70, 52, 20) or Color3.fromRGB(34, 28, 46), ClipsDescendants = true, ZIndex = 43, Parent = grid }, {
			Ui.corner(10), Ui.stroke(sel and GOLD or Color3.fromRGB(70, 60, 90), sel and 3 or 1),
		})
		Screens.idleSprite(card, F.id, "default", 0.5, 0.82, 1.3, 44)
		Ui.text({ Text = F.name, Font = Ui.PIXEL, TextSize = 11, TextXAlignment = Enum.TextXAlignment.Center, AnchorPoint = Vector2.new(0, 1), Position = UDim2.new(0, 0, 1, -4), Size = UDim2.new(1, 0, 0, 16), ZIndex = 45, Stroke = 2, Parent = card })
		if hasTrophy(F.id) then
			Ui.text({ Text = "★", Font = Ui.BOLD, TextSize = 20, TextColor3 = GOLD, AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -6, 0, 2), Size = UDim2.fromOffset(24, 24), ZIndex = 45, Stroke = 2, Parent = card })
		end
		card.Activated:Connect(function()
			state.fighter = F.id
			if sfx then sfx("menu") end
			build()
		end)
	end
	-- the side: difficulty, the clears, START / RESUME, TROPHIES
	local side = Ui.new("Frame", { Position = UDim2.fromOffset(744, 84), Size = UDim2.fromOffset(332, 530), BackgroundColor3 = Color3.fromRGB(30, 22, 40), ZIndex = 42, Parent = p }, { Ui.corner(12) })
	Ui.text({ Text = nameOf(state.fighter), Font = Ui.PIXEL, TextSize = 20, TextColor3 = Ui.WHITE, Position = UDim2.fromOffset(16, 12), Size = UDim2.new(1, -32, 0, 26), ZIndex = 43, Stroke = 2, Parent = side })
	for t, T in Classic.tiers do
		local on = state.tier == t
		Ui.button({ Text = T.name, Sub = "CLEARED x" .. clears(state.fighter, t) .. "   -   " .. T.coins .. " COINS", SubSize = 11, TextSize = 16, Color = on and c3(T.color) or Color3.fromRGB(56, 44, 66),
			TextColor = on and Ui.INK or Ui.WHITE, Position = UDim2.fromOffset(16, 50 + (t - 1) * 66), Size = UDim2.new(1, -32, 0, 58), ZIndex = 43, Parent = side }, function()
			state.tier = t
			if sfx then sfx("menu") end
			build()
		end)
	end
	local T = Classic.tiers[state.tier]
	Ui.text({ Text = string.format("%d %s A FIGHT", T.stocks, T.stocks == 1 and "LIFE" or "LIVES"), Font = Ui.BOLD, TextSize = 13, TextColor3 = Ui.DIM, Position = UDim2.fromOffset(16, 252), Size = UDim2.new(1, -32, 0, 18), ZIndex = 43, Parent = side })
	local run = state.info and state.info.run
	if run then
		Ui.button({ Text = "RESUME RUN", Sub = nameOf(run.fighter) .. "  -  " .. Classic.tiers[run.tier].name .. "  -  ROUND " .. run.round, SubSize = 11, TextSize = 18, Color = Ui.GREEN,
			Position = UDim2.fromOffset(16, 290), Size = UDim2.new(1, -32, 0, 62), ZIndex = 43, Parent = side }, function()
			state.view = "route"
			build()
		end)
	end
	Ui.button({ Text = run and "NEW RUN" or "START", TextSize = 22, Color = GOLD, TextColor = Ui.INK, Position = UDim2.fromOffset(16, run and 362 or 290), Size = UDim2.new(1, -32, 0, 62), ZIndex = 43, Parent = side }, function()
		local got = request("classicStart", state.fighter, state.tier)
		if type(got) == "table" then
			state.info = got
			state.view = "route"
			if sfx then sfx("go") end
			build()
		end
	end)
	Ui.button({ Text = "TROPHIES", TextSize = 16, Color = Color3.fromRGB(90, 70, 30), Position = UDim2.fromOffset(16, 456), Size = UDim2.new(1, -32, 0, 56), ZIndex = 43, Parent = side }, function()
		state.view = "trophies"
		build()
	end)
end

--- THE ROUTE: the seven rounds, FIGHT; after a loss, CONTINUE? / GIVE UP.
local function viewRoute(lost)
	local run = state.info and state.info.run
	if not run then
		state.view = "pick"
		return viewPick()
	end
	local T = Classic.tiers[run.tier]
	local p = panel("CLASSIC  -  " .. nameOf(run.fighter) .. "  -  " .. T.name)
	local row = Ui.new("Frame", { Position = UDim2.fromOffset(24, 80), Size = UDim2.new(1, -48, 0, 330), BackgroundTransparency = 1, ZIndex = 42, Parent = p }, {
		Ui.new("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, Padding = UDim.new(0, 8) }),
	})
	for i, R in Classic.rounds do
		local done, now = i < run.round, i == run.round
		local card = Ui.new("Frame", { LayoutOrder = i, Size = UDim2.fromOffset(142, 330), BackgroundColor3 = now and Color3.fromRGB(70, 52, 20) or Color3.fromRGB(34, 28, 46), ClipsDescendants = true, ZIndex = 43, Parent = row }, {
			Ui.corner(10), Ui.stroke(now and GOLD or (done and Ui.GREEN or Color3.fromRGB(70, 60, 90)), now and 3 or 1),
		})
		Ui.text({ Text = R.boss and "FINAL" or ("ROUND " .. i), Font = Ui.PIXEL, TextSize = 12, TextColor3 = Ui.DIM, TextXAlignment = Enum.TextXAlignment.Center, Position = UDim2.fromOffset(0, 8), Size = UDim2.new(1, 0, 0, 16), ZIndex = 44, Parent = card })
		Ui.text({ Text = R.name, Font = Ui.PIXEL, TextSize = 13, TextColor3 = R.boss and Ui.RED or Ui.WHITE, TextWrapped = true, TextXAlignment = Enum.TextXAlignment.Center, Position = UDim2.fromOffset(6, 26), Size = UDim2.new(1, -12, 0, 34), ZIndex = 44, Stroke = 2, Parent = card })
		local pic = Ui.new("Frame", { Position = UDim2.fromOffset(6, 64), Size = UDim2.new(1, -12, 0, 170), BackgroundColor3 = Color3.fromRGB(16, 12, 24), ClipsDescendants = true, ZIndex = 44, Parent = card }, { Ui.corner(8) })
		if R.boss then
			Ui.text({ Text = "?", Font = Ui.PIXEL, TextSize = 90, TextColor3 = Ui.RED, TextXAlignment = Enum.TextXAlignment.Center, Size = UDim2.fromScale(1, 1), ZIndex = 45, Stroke = 3, Parent = pic })
		else
			local foes = run.plan[i] and run.plan[i].foes or {}
			for k, fid in foes do
				Screens.idleSprite(pic, fid, "default", (k - 0.5) / #foes, 0.92, #foes > 1 and 0.75 or 1.1, 45)
			end
		end
		Ui.text({ Text = R.twist, Font = Ui.BOLD, TextSize = 11, TextColor3 = Color3.fromRGB(255, 224, 138), TextWrapped = true, TextXAlignment = Enum.TextXAlignment.Center, TextYAlignment = Enum.TextYAlignment.Top,
			Position = UDim2.fromOffset(6, 242), Size = UDim2.new(1, -12, 0, 60), ZIndex = 44, Parent = card })
		if done then
			Ui.text({ Text = "✓", Font = Ui.BOLD, TextSize = 26, TextColor3 = Ui.GREEN, TextXAlignment = Enum.TextXAlignment.Center, AnchorPoint = Vector2.new(0, 1), Position = UDim2.new(0, 0, 1, -4), Size = UDim2.new(1, 0, 0, 28), ZIndex = 45, Stroke = 2, Parent = card })
		end
	end
	local bar = Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -20), Size = UDim2.fromOffset(760, 70), BackgroundTransparency = 1, ZIndex = 42, Parent = p }, {
		Ui.new("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, HorizontalAlignment = Enum.HorizontalAlignment.Center, Padding = UDim.new(0, 16) }),
	})
	if lost then
		Ui.text({ Text = "CONTINUE?", Font = Ui.PIXEL, TextSize = 40, TextColor3 = Ui.RED, TextXAlignment = Enum.TextXAlignment.Center, Position = UDim2.fromOffset(0, 430), Size = UDim2.new(1, 0, 0, 50), ZIndex = 43, Stroke = 3, Parent = p })
		Ui.text({ Text = "EACH CONTINUE TAKES A QUARTER OFF THE CLEAR'S COINS" .. (run.continues > 0 and ("  (" .. run.continues .. " SO FAR)") or ""), Font = Ui.BOLD, TextSize = 13, TextColor3 = Ui.DIM, TextXAlignment = Enum.TextXAlignment.Center, Position = UDim2.fromOffset(0, 482), Size = UDim2.new(1, 0, 0, 18), ZIndex = 43, Parent = p })
	end
	Ui.button({ Text = lost and "CONTINUE" or "FIGHT!", TextSize = 24, Color = lost and Ui.GREEN or GOLD, TextColor = Ui.INK, LayoutOrder = 1, Size = UDim2.fromOffset(300, 66), ZIndex = 43, Parent = bar }, function()
		if sfx then sfx("go") end
		local ok = request("classicFight", lost == true)
		if ok then ClassicScreen.close() end
	end)
	Ui.button({ Text = "GIVE UP", TextSize = 18, Color = Color3.fromRGB(90, 50, 60), LayoutOrder = 2, Size = UDim2.fromOffset(200, 66), ZIndex = 43, Parent = bar }, function()
		local got = request("classicGiveUp")
		if type(got) == "table" then state.info = got end
		state.view = "pick"
		build()
	end)
end

--- THE TROPHIES: every fighter's statue (gold once earned) and its plaque.
local function viewTrophies()
	local p = panel("CLASSIC  -  TROPHIES")
	local grid = Ui.new("ScrollingFrame", { Position = UDim2.fromOffset(24, 70), Size = UDim2.new(1, -48, 1, -150), BackgroundTransparency = 1, BorderSizePixel = 0, ScrollBarThickness = 6,
		CanvasSize = UDim2.new(), AutomaticCanvasSize = Enum.AutomaticSize.Y, ZIndex = 42, Parent = p }, {
		Ui.new("UIGridLayout", { CellSize = UDim2.fromOffset(250, 230), CellPadding = UDim2.fromOffset(10, 10) }),
	})
	for i, F in Cosmetics.FIGHTERS do
		local got = hasTrophy(F.id)
		local info = Classic.trophies[F.id] or { name = F.name, line = "" }
		local card = Ui.new("Frame", { LayoutOrder = i, BackgroundColor3 = Color3.fromRGB(20, 16, 28), ClipsDescendants = true, ZIndex = 43, Parent = grid }, {
			Ui.corner(10), Ui.stroke(got and GOLD or Color3.fromRGB(60, 50, 80), got and 2 or 1),
		})
		local box = Ui.new("Frame", { Size = UDim2.new(1, 0, 0, 130), BackgroundTransparency = 1, ZIndex = 44, Parent = card })
		Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 0, 132), Size = UDim2.fromOffset(110, 14), BackgroundColor3 = got and Color3.fromRGB(184, 134, 42) or Color3.fromRGB(40, 36, 50), ZIndex = 44, Parent = card })
		local im = Screens.idleSprite(box, F.id, "default", 0.5, 0.98, 1.2, 45)
		if im then im.ImageColor3 = got and Color3.fromRGB(255, 205, 90) or Color3.fromRGB(20, 18, 28) end
		Ui.text({ Text = got and info.name or "???", Font = Ui.PIXEL, TextSize = 14, TextColor3 = got and GOLD or Ui.DIM, TextXAlignment = Enum.TextXAlignment.Center, Position = UDim2.fromOffset(6, 138), Size = UDim2.new(1, -12, 0, 18), ZIndex = 44, Stroke = 2, Parent = card })
		Ui.text({ Text = got and info.line or "CLEAR CLASSIC AS " .. F.name .. " TO EARN THIS TROPHY.", Font = Ui.BODY, TextSize = 10, TextColor3 = Ui.DIM, TextWrapped = true, TextXAlignment = Enum.TextXAlignment.Center, TextYAlignment = Enum.TextYAlignment.Top,
			Position = UDim2.fromOffset(8, 158), Size = UDim2.new(1, -16, 0, 68), ZIndex = 44, Parent = card })
	end
	Ui.button({ Text = "BACK", TextSize = 18, Color = Ui.PANEL2, AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -16), Size = UDim2.fromOffset(220, 56), ZIndex = 43, Parent = p }, function()
		state.view = "pick"
		build()
	end)
end

build = function(extra)
	if state.view == "route" then viewRoute(extra and extra.lost)
	elseif state.view == "trophies" then viewTrophies()
	else viewPick() end
end

--- The server put us on the CLASSIC screen: `data` = { clears, run, after = { lost } }.
function ClassicScreen.open(data)
	state.info = data
	if data and data.run then
		state.view = "route"
		state.fighter, state.tier = data.run.fighter, data.run.tier
	elseif state.view == "route" then
		state.view = "pick"
	end
	build(data and data.after)
end

--- A CLASSIC fight's result: a quick card (the route comes back from the server), or - after the boss - the ending.
function ClassicScreen.result(r)
	if r.ending then
		task.delay(2, ClassicScreen.ending, r.ending)
		return
	end
	local o = Ui.text({ Text = r.won and "ROUND CLEAR!" or "DEFEATED...", Font = Ui.PIXEL, TextSize = 54, TextColor3 = r.won and GOLD or Ui.RED, AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.4), Size = UDim2.fromOffset(900, 70), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 130, Stroke = 4, Parent = gui })
	task.delay(3, function() o:Destroy() end)
end

--------------------------------------------------------------------------- THE ENDING
--- Plays a fighter's ending, then THE END and the trophy; any key / click at the end goes back to CLASSIC.
--- `e` = { fighter, look, tier, boss (its short name), bossId, coins, first }.
function ClassicScreen.ending(e)
	if film then film:Destroy() end
	ClassicScreen.close()
	local E = Classic.endings[e.fighter]
	if not E then
		request("classicOpen")
		return
	end
	local def, look = Screens.lookOf(e.fighter, e.look)
	film = Ui.new("Frame", { Name = "ClassicEnding", Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.new(0, 0, 0), ClipsDescendants = true, ZIndex = 150, Parent = gui })
	-- the 640 x 360 view, letterboxed into the screen
	local view = Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), BackgroundTransparency = 1, ClipsDescendants = true, ZIndex = 151, Parent = film }, {
		Ui.new("UIAspectRatioConstraint", { AspectRatio = 640 / 360 }),
	})
	view.Size = UDim2.fromScale(1, 1)
	local pic = Instance.new("ImageLabel")
	pic.BackgroundTransparency, pic.BorderSizePixel, pic.ZIndex, pic.AnchorPoint, pic.ScaleType = 1, 0, 152, Vector2.new(0.5, 0.5), Enum.ScaleType.Stretch
	pic.Parent = view
	local hero = Sprites.newLabel(view, 154)
	local tintCol = c3(E.tint)
	local barTop = Ui.new("Frame", { BorderSizePixel = 0, BackgroundColor3 = Color3.new(0, 0, 0), Size = UDim2.fromScale(1, BAR.top / 360), ZIndex = 158, Parent = view })
	local barBot = Ui.new("Frame", { BorderSizePixel = 0, BackgroundColor3 = Color3.new(0, 0, 0), AnchorPoint = Vector2.new(0, 1), Position = UDim2.fromScale(0, 1), Size = UDim2.fromScale(1, BAR.bottom / 360), ZIndex = 158, Parent = view })
	Ui.new("Frame", { BorderSizePixel = 0, BackgroundColor3 = tintCol, BackgroundTransparency = 0.4, Size = UDim2.new(1, 0, 0, 1), ZIndex = 159, Parent = barBot })
	local fade = Ui.new("Frame", { BorderSizePixel = 0, BackgroundColor3 = Color3.new(0, 0, 0), Size = UDim2.fromScale(1, 1), ZIndex = 157, Parent = view })
	local cap1 = Ui.text({ Text = "", Font = Ui.PIXEL, TextScaled = true, TextXAlignment = Enum.TextXAlignment.Center, Position = UDim2.fromScale(0, (360 - 46) / 360), Size = UDim2.fromScale(1, 14 / 360), ZIndex = 160, Stroke = 2, Parent = view })
	local cap2 = Ui.text({ Text = "", Font = Ui.PIXEL, TextScaled = true, TextXAlignment = Enum.TextXAlignment.Center, Position = UDim2.fromScale(0, (360 - 28) / 360), Size = UDim2.fromScale(1, 14 / 360), ZIndex = 160, Stroke = 2, Parent = view })
	local big = Ui.text({ Text = "", Font = Ui.PIXEL, TextScaled = true, TextXAlignment = Enum.TextXAlignment.Center, Position = UDim2.fromScale(0, 130 / 360), Size = UDim2.fromScale(1, 36 / 360), ZIndex = 160, Stroke = 3, Parent = view })
	local sub = Ui.text({ Text = "", Font = Ui.PIXEL, TextScaled = true, TextColor3 = Color3.fromRGB(255, 224, 138), TextXAlignment = Enum.TextXAlignment.Center, Position = UDim2.fromScale(0, 178 / 360), Size = UDim2.fromScale(1, 14 / 360), ZIndex = 160, Stroke = 2, Parent = view })
	local line = Ui.text({ Text = "", Font = Ui.BOLD, TextScaled = true, TextWrapped = true, TextColor3 = Color3.fromRGB(232, 228, 255), TextXAlignment = Enum.TextXAlignment.Center,
		Position = UDim2.fromScale(0.14, 270 / 360), Size = UDim2.fromScale(0.72, 60 / 360), ZIndex = 160, Stroke = 2, Parent = view })
	local rays = Ui.new("Frame", { BackgroundTransparency = 1, Size = UDim2.fromScale(1, 1), Visible = false, ZIndex = 153, Parent = view })
	for i = 0, 13 do
		Ui.new("Frame", { BorderSizePixel = 0, AnchorPoint = Vector2.new(0, 0.5), Position = UDim2.fromScale(0.5, 150 / 360), Size = UDim2.fromScale(0.9, 0.02), Rotation = i / 14 * 360,
			BackgroundColor3 = tintCol, BackgroundTransparency = 0.88, ZIndex = 153, Parent = rays })
	end
	local pedestal = Ui.new("Frame", { BorderSizePixel = 0, AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.fromScale(0.5, 220 / 360), Size = UDim2.fromScale(152 / 640, 44 / 360), BackgroundColor3 = Color3.fromRGB(42, 28, 12), Visible = false, ZIndex = 154, Parent = view }, {
		Ui.new("Frame", { BorderSizePixel = 0, Size = UDim2.new(1, 0, 0, 4), BackgroundColor3 = Color3.fromRGB(184, 134, 42), ZIndex = 155 }),
		Ui.new("Frame", { BorderSizePixel = 0, AnchorPoint = Vector2.new(0, 1), Position = UDim2.fromScale(0, 1), Size = UDim2.new(1, 0, 0, 4), BackgroundColor3 = Color3.fromRGB(184, 134, 42), ZIndex = 155 }),
	})

	local t, phase, et, tt, shotNow = 0, "film", 0, 0, -1
	local total = #E.shots * SHOT
	local acc = 0
	local conn, keyConn
	--- Ends the film and goes back to CLASSIC.
	local function leave()
		if conn then conn:Disconnect() end
		if keyConn then keyConn:Disconnect() end
		if film then film:Destroy() end
		film = nil
		request("classicOpen")
	end
	local function clearFilm()
		pic.Visible, hero.Visible = false, false
		cap1.Text, cap2.Text = "", ""
		fade.BackgroundTransparency = 1
	end
	local function startTrophy()
		phase, tt = "trophy", 0
		clearFilm()
		barTop.Visible, barBot.Visible = false, false
		big.Text, sub.Text = "", ""
		if sfx then sfx("badge") end
	end
	local function press()
		if t <= SKIP_AFTER then return end
		if phase == "trophy" then
			if tt > 60 then leave() end
		else
			startTrophy()
		end
	end
	keyConn = UserInputService.InputBegan:Connect(function(io)
		local k = io.KeyCode
		if k == Enum.KeyCode.J or k == Enum.KeyCode.Return or k == Enum.KeyCode.Space or k == Enum.KeyCode.ButtonA or k == Enum.KeyCode.ButtonStart
			or io.UserInputType == Enum.UserInputType.MouseButton1 or io.UserInputType == Enum.UserInputType.Touch then press() end
	end)
	local frame = 0
	--- The fighter in the frame: its idle loop at (x, y) in view pixels (640 x 360), `k` its size, flipped or not.
	local function placeHero(x, y, k, flip, color)
		local W = view.AbsoluteSize.X
		local u = W / 640
		frame = frame + 1
		local fr = Sprites.frame(look.sheets.idle, math.floor(t / 7) % math.max(1, math.min(32, Sprites.count(look.sheets.idle))))
		Sprites.place(hero, fr, x * u, y * u, k * u, def.originX or 0.5, def.originY or 0.92, flip)
		hero.ImageColor3 = color or Color3.new(1, 1, 1)
	end

	--- One 60th of a second of the film, THE END, or the trophy.
	local function step()
		t += 1
		if phase == "film" then
			if t >= total then
				phase, et = "end", 0
				clearFilm()
				if sfx then sfx("bighit") end
			else
				local i = math.min(#E.shots, t // SHOT + 1)
				local f = t % SHOT
				local k = f / SHOT
				local S = E.shots[i]
				if i ~= shotNow then
					shotNow = i
					local key = S.pic == "ruin" and ("ruin_" .. tostring(e.bossId)) or S.pic
					local P = Classic.pics[key]
					pic.Image = P and (Sprites.image(P.img) or "") or ""
					if P then
						pic.ImageRectOffset = Vector2.new(P.x, P.y)
						pic.ImageRectSize = Vector2.new(P.w, P.h)
					end
				end
				-- the backdrop drifts in a little through the shot
				pic.Visible = true
				pic.Position = UDim2.fromScale(0.5 - 0.01 * k, 0.5)
				pic.Size = UDim2.fromScale(1.04 + 0.03 * k, 1.04 + 0.03 * k)
				-- the fighter, by the shot's act
				local base = 2.4 * 0.95
				local ground = 360 - BAR.bottom - 18
				local col = S.camp and c3(0xffb880) or (S.night and c3(0x9aa0d8) or nil)
				if S.act == "none" then
					hero.Visible = false
				elseif S.act == "walk" then
					placeHero(120 + (480 - 120) * k, ground - math.abs(math.sin(f * 0.18)) * 3, base, def.facesLeft == true, col)
				elseif S.act == "far" then
					placeHero(470, ground - 30, base * 0.45, not def.facesLeft, col or Color3.fromRGB(200, 200, 216))
				elseif S.act == "sit" then
					placeHero(400, ground + 6, base * 0.95, not def.facesLeft, col or c3(0xffc890))
				else
					placeHero(392 + 12 * k, ground, base * (1 + k * 0.06), not def.facesLeft, col)
				end
				-- the captions, typed in
				local l1 = string.gsub(S.text[1], "%%B", e.boss or "THE EVIL")
				local l2 = string.gsub(S.text[2], "%%B", e.boss or "THE EVIL")
				local shown = math.max(0, (f - 20) // TYPE)
				cap1.Text = string.sub(l1, 1, shown)
				cap2.Text = shown > #l1 + 12 and string.sub(l2, 1, shown - #l1 - 12) or ""
				-- the fade at each end of the shot
				local fd = f < FADE and 1 - f / FADE or (f > SHOT - FADE and (f - (SHOT - FADE)) / FADE or 0)
				fade.BackgroundTransparency = 1 - fd
			end
		end
		if phase == "end" then
			et += 1
			local k = math.min(1, et / 40)
			local out = math.max(0, (et - END_LEN + 40) / 40)
			big.Text = "THE END"
			big.TextTransparency = 1 - k * (1 - out)
			sub.Text = nameOf(e.fighter) .. "  -  CLASSIC CLEAR  -  " .. Classic.tiers[e.tier].name
			sub.TextTransparency = big.TextTransparency
			if et >= END_LEN then startTrophy() end
		end
		if phase == "trophy" then
			tt += 1
			local k = math.min(1, tt / 50)
			rays.Visible, pedestal.Visible = true, true
			rays.Rotation = tt * 0.23
			local turn = math.cos(tt * 0.025)
			local s = 2.4 * 1.25 * (0.6 + 0.4 * k)
			local W = view.AbsoluteSize.X
			local u = W / 640
			local fr = Sprites.frame(look.sheets.idle, 0)
			Sprites.place(hero, fr, 320 * u, 222 * u, s * u, def.originX or 0.5, def.originY or 0.92, turn < 0)
			hero.Size = UDim2.fromOffset(hero.Size.X.Offset * math.max(0.15, math.abs(turn)), hero.Size.Y.Offset)
			hero.Position = UDim2.fromOffset(320 * u - hero.Size.X.Offset / 2, hero.Position.Y.Offset)
			hero.ImageColor3 = Color3.fromRGB(255, 205, 90):Lerp(Color3.fromRGB(255, 240, 180), 0.3 + 0.3 * math.sin(tt * 0.05))
			hero.ImageTransparency = 1 - k
			local info = Classic.trophies[e.fighter] or { name = nameOf(e.fighter), line = "" }
			big.Text = e.first and "CLASSIC TROPHY UNLOCKED!" or "CLASSIC CLEARED AGAIN!"
			big.Position, big.Size = UDim2.fromScale(0, 26 / 360), UDim2.fromScale(1, 24 / 360)
			big.TextColor3, big.TextTransparency = Color3.fromRGB(255, 224, 138), 1 - k
			sub.Text = info.name .. "   +" .. tostring(e.coins or 0) .. " COINS"
			sub.Position = UDim2.fromScale(0, 56 / 360)
			sub.TextColor3, sub.TextTransparency = Color3.new(1, 1, 1), 1 - k
			line.Text = info.line .. (tt > 60 and "\n\nPRESS J / ENTER / A - OR CLICK" or "")
			line.TextTransparency = 1 - k
		end
	end
	conn = RunService.RenderStepped:Connect(function(dt)
		acc += math.min(dt, 0.25)
		while acc >= 1 / 60 do
			acc -= 1 / 60
			if film then step() end
		end
	end)
	if sfx then sfx("go") end
end

return ClassicScreen
