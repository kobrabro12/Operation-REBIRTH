-- The match HUD (player plates with the big %, stock pips and the Limit bar; the clock; 3-2-1-GO; the Limit
-- cut-in; GAME!) and the lobby's top bar (coins, season tier) and side buttons.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Rebirth")
local Config = require(Shared.Config)
local Cosmetics = require(Shared.Cosmetics)
local FIGHTERS = require(Shared.Generated.Fighters)
local Ui = require(script.Parent.Ui)
local Sprites = require(script.Parent.Sprites)
local Renderer = require(script.Parent.Renderer)

local Hud = {}
local root, matchUi, lobbyUi
local plates = {}
local timerText, bigText, cutin
local coinsText, tierText, tierBar, xpText

--------------------------------------------------------------------------- setup
function Hud.init(gui, onButton)
	root = Ui.new("Frame", { Name = "Hud", Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, ZIndex = 20, Parent = gui })
	matchUi = Ui.new("Frame", { Name = "Match", Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, ZIndex = 20, Visible = false, Parent = root })
	lobbyUi = Ui.new("Frame", { Name = "Lobby", Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, ZIndex = 20, Visible = false, Parent = root })
	-- the clock
	timerText = Ui.text({ Text = "4:00", Font = Ui.PIXEL, TextSize = 34, AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 14), Size = UDim2.fromOffset(200, 40), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 21, Stroke = 3, Parent = matchUi })
	-- big centre lettering (3, 2, 1, GO!, GAME!)
	bigText = Ui.text({ Text = "", Font = Ui.PIXEL, TextSize = 110, AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.42), Size = UDim2.fromOffset(900, 160), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 30, Stroke = 6, Parent = root })
	-- Limit cut-in: a slanted gold band across the screen with the move's name and the fighter
	cutin = Ui.new("Frame", { Name = "Cutin", AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.45), Size = UDim2.new(1.4, 0, 0, 150), BackgroundColor3 = Ui.GOLD, BorderSizePixel = 0, Rotation = -6, Visible = false, ZIndex = 32, Parent = root }, {
		Ui.new("UIGradient", { Rotation = 90, Color = ColorSequence.new(Color3.fromRGB(255, 240, 170), Color3.fromRGB(255, 170, 40)) }),
	})
	Ui.new("Frame", { Name = "Dark", AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.new(1, 0, 0, 118), BackgroundColor3 = Color3.fromRGB(16, 10, 30), BorderSizePixel = 0, ZIndex = 33, Parent = cutin })
	Ui.text({ Name = "Title", Text = "", Font = Ui.PIXEL, TextSize = 56, TextColor3 = Ui.GOLD, AnchorPoint = Vector2.new(0, 0.5), Position = UDim2.new(0.42, 0, 0.5, 0), Size = UDim2.fromOffset(900, 80), ZIndex = 35, Stroke = 4, Parent = cutin })
	Ui.text({ Name = "Who", Text = "", Font = Ui.SEMI, TextSize = 20, TextColor3 = Ui.WHITE, AnchorPoint = Vector2.new(0, 0.5), Position = UDim2.new(0.42, 4, 0.5, -48), Size = UDim2.fromOffset(600, 24), ZIndex = 35, Stroke = 2, Parent = cutin })
	Hud.cutinImg = Sprites.newLabel(cutin, 34)

	-- lobby: coins and the season
	local coins = Ui.panel({ Position = UDim2.new(0.5, -260, 0, 10), Size = UDim2.fromOffset(170, 44), Color = Color3.fromRGB(18, 18, 24), Radius = 22, BackgroundTransparency = 0.15, ZIndex = 21, Parent = lobbyUi })
	Ui.new("Frame", { Size = UDim2.fromOffset(28, 28), Position = UDim2.fromOffset(10, 8), BackgroundColor3 = Color3.fromRGB(255, 200, 40), ZIndex = 22, Parent = coins }, {
		Ui.new("UICorner", { CornerRadius = UDim.new(0.5, 0) }), Ui.stroke(Color3.fromRGB(160, 110, 0), 3),
	})
	coinsText = Ui.text({ Text = "0", Font = Ui.BOLD, TextSize = 22, Position = UDim2.fromOffset(48, 0), Size = UDim2.new(1, -56, 1, 0), ZIndex = 22, Parent = coins })
	local season, _ = Ui.button({ Text = "", Color = Color3.fromRGB(18, 18, 24), Position = UDim2.new(0.5, -80, 0, 10), Size = UDim2.fromOffset(300, 44), Radius = 22, ZIndex = 21, Parent = lobbyUi }, function() onButton("pass") end)
	tierText = Ui.text({ Text = "SEASON 1", Font = Ui.BOLD, TextSize = 15, TextColor3 = Ui.GOLD, Position = UDim2.fromOffset(16, 0), Size = UDim2.fromOffset(120, 44), ZIndex = 23, Parent = season })
	local barBg = Ui.new("Frame", { Position = UDim2.fromOffset(140, 17), Size = UDim2.fromOffset(146, 12), BackgroundColor3 = Color3.fromRGB(60, 60, 70), ZIndex = 23, Parent = season }, { Ui.corner(6) })
	tierBar = Ui.new("Frame", { Size = UDim2.fromScale(0.3, 1), BackgroundColor3 = Ui.GOLD, ZIndex = 24, Parent = barBg }, { Ui.corner(6) })
	xpText = Ui.text({ Text = "TIER 0", Font = Ui.SEMI, TextSize = 11, AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 0, -1), Size = UDim2.fromOffset(146, 14), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 24, Parent = barBg })
	-- side buttons
	local list = {
		{ "LOCKER", Color3.fromRGB(120, 160, 255), "locker" },
		{ "PASS", Color3.fromRGB(255, 190, 40), "pass" },
		{ "CHALLENGES", Color3.fromRGB(120, 220, 140), "challenges" },
		{ "SHOP", Color3.fromRGB(255, 120, 80), "shop" },
		{ "PARTY", Color3.fromRGB(150, 220, 255), "party" },
	}
	Hud.dots = {}
	for i, b in list do
		local btn = Ui.button({ Text = b[1], Color = b[2], Position = UDim2.new(0, 14, 0.5, -180 + (i - 1) * 72), Size = UDim2.fromOffset(150, 60), TextSize = 18, ZIndex = 21, Parent = lobbyUi }, function() onButton(b[3]) end)
		local dot = Ui.new("Frame", { Size = UDim2.fromOffset(18, 18), Position = UDim2.new(1, -10, 0, -6), BackgroundColor3 = Ui.RED, Visible = false, ZIndex = 26, Parent = btn }, {
			Ui.new("UICorner", { CornerRadius = UDim.new(0.5, 0) }), Ui.stroke(Color3.new(1, 1, 1), 2),
		})
		Hud.dots[b[3]] = dot
	end
	Hud.hint = Ui.panel({ AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -14), Size = UDim2.fromOffset(760, 40), Color = Color3.fromRGB(18, 18, 24), Radius = 20, BackgroundTransparency = 0.2, ZIndex = 21, Parent = lobbyUi })
	Ui.text({ Text = "Explore the city - the ARENA GATES (east) start matches  -  A/D move, W/Space jump, 1 taunt, G emotes", Font = Ui.SEMI, TextSize = 15, Size = UDim2.fromScale(1, 1), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 22, Parent = Hud.hint })
end

function Hud.mode(name)
	matchUi.Visible = name == "match"
	lobbyUi.Visible = name == "lobby"
	if name ~= "match" then
		for _, p in plates do p.frame:Destroy() end
		plates = {}
	end
end

--------------------------------------------------------------------------- the lobby bar
function Hud.setProfile(p)
	if not p then return end
	coinsText.Text = Ui.num(p.coins)
	local per = Config.SEASON.xpPerTier
	local tier = p.tier
	tierText.Text = "SEASON 1"
	local into = (tier >= Config.SEASON.tiers) and 1 or ((p.xp % per) / per)
	tierBar.Size = UDim2.fromScale(math.clamp(into, 0.02, 1), 1)
	xpText.Text = "TIER " .. tier
	-- red dots: unclaimed pass rewards, finished-but-new challenges
	local unclaimed = false
	for t = 1, tier do
		if not p.claimed.free["t" .. t] or (p.premium and not p.claimed.premium["t" .. t]) then unclaimed = true end
	end
	Hud.dots.pass.Visible = unclaimed
end

--------------------------------------------------------------------------- match plates
local function plateFor(entry, index, count)
	local p = plates[entry.slot]
	if p then return p end
	local col = Config.SLOT_COLORS[((entry.slot - 1) % 4) + 1]
	local plate = Cosmetics.BY_ID[entry.plate or "plate-basic"] or Cosmetics.BY_ID["plate-basic"]
	local w = 230
	local f = Ui.panel({ AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, (index - (count + 1) / 2) * (w + 16), 1, -12), Size = UDim2.fromOffset(w, 86),
		Color = plate.color, Radius = 10, BackgroundTransparency = 0.12, ZIndex = 21, Parent = matchUi })
	Ui.stroke(plate.trim or col, plate.trim and 3 or 2).Parent = f
	Ui.new("Frame", { Size = UDim2.new(0, 6, 1, -16), Position = UDim2.fromOffset(8, 8), BackgroundColor3 = col, ZIndex = 22, Parent = f }, { Ui.corner(3) })
	-- the fighter's face (their idle sprite)
	local face = Sprites.newLabel(f, 22)
	local def = FIGHTERS[entry.fighter]
	if def then
		local look = def.looks[1]
		for _, L in def.looks do
			if L.id == entry.look then look = L end
		end
		local fr = Sprites.frame(look.sheets.idle, 0)
		Sprites.place(face, fr, 46, 92, 1.4, def.originX or 0.5, def.originY or 0.92, false)
	end
	local name = Ui.text({ Text = (entry.vip and "[VIP] " or "") .. entry.label, Font = Ui.BOLD, TextSize = 14, TextColor3 = col, Position = UDim2.fromOffset(20, 6), Size = UDim2.fromOffset(200, 18), TextTruncate = Enum.TextTruncate.AtEnd, ZIndex = 23, Stroke = 2, Parent = f })
	local pct = Ui.text({ Text = "0%", Font = Ui.PIXEL, TextSize = 34, TextXAlignment = Enum.TextXAlignment.Right, AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -10, 0, 22), Size = UDim2.fromOffset(150, 40), ZIndex = 23, Stroke = 3, Parent = f })
	local pips = Ui.new("Frame", { Position = UDim2.fromOffset(84, 66), Size = UDim2.fromOffset(80, 12), BackgroundTransparency = 1, ZIndex = 23, Parent = f })
	local limBg = Ui.new("Frame", { Position = UDim2.new(1, -96, 1, -16), Size = UDim2.fromOffset(86, 7), BackgroundColor3 = Color3.fromRGB(50, 40, 60), ZIndex = 23, Parent = f }, { Ui.corner(3) })
	local lim = Ui.new("Frame", { Size = UDim2.fromScale(0, 1), BackgroundColor3 = Ui.GOLD, ZIndex = 24, Parent = limBg }, { Ui.corner(3) })
	p = { frame = f, pct = pct, pips = pips, lim = lim, name = name, lastPct = -1, lastStocks = -1 }
	plates[entry.slot] = p
	return p
end

function Hud.update(s, roster, you)
	if not matchUi.Visible or not s then return end
	local n = #roster
	local order = {}
	for i, e in roster do order[e.slot] = i end
	for _, fe in s.fs do
		local entry = Renderer.rosterEntry(fe[1])
		if entry then
			local p = plateFor(entry, order[fe[1]] or 1, n)
			local pct, stocks, limit = fe[9], fe[10], fe[11]
			if pct ~= p.lastPct then
				p.pct.Text = pct .. "%"
				local k = math.clamp(pct / 150, 0, 1)
				p.pct.TextColor3 = Color3.new(1, 1 - k * 0.75, 1 - k)
				if pct > p.lastPct and p.lastPct >= 0 then
					-- shake the number when they get hit
					p.pct.Position = UDim2.new(1, -10 + math.random(-6, 6), 0, 22 + math.random(-4, 4))
					Ui.tween(p.pct, 0.25, { Position = UDim2.new(1, -10, 0, 22) }, Enum.EasingStyle.Elastic)
				end
				p.lastPct = pct
			end
			if stocks ~= p.lastStocks then
				p.pips:ClearAllChildren()
				for k = 1, math.clamp(stocks, 0, 6) do
					Ui.new("Frame", { Size = UDim2.fromOffset(10, 10), Position = UDim2.fromOffset((k - 1) * 15, 1), Rotation = 45, BackgroundColor3 = Config.SLOT_COLORS[((fe[1] - 1) % 4) + 1], BorderSizePixel = 0, ZIndex = 24, Parent = p.pips })
				end
				p.lastStocks = stocks
				if stocks <= 0 then p.frame.BackgroundTransparency = 0.6 end
			end
			p.lim.Size = UDim2.fromScale(math.clamp(limit / Config.LIMIT_MAX, 0, 1), 1)
			p.lim.BackgroundColor3 = limit >= Config.LIMIT_MAX and Color3.new(1, 1, 1):Lerp(Ui.GOLD, 0.5 + 0.5 * math.sin(os.clock() * 10)) or Ui.GOLD
		end
	end
	timerText.Visible = s.bs == nil and s.st == nil -- (boss fights and story battles have no clock)
	local secs = math.ceil(s.tl / 60)
	timerText.Text = string.format("%d:%02d", secs // 60, secs % 60)
	timerText.TextColor3 = secs <= 10 and Ui.RED or Ui.WHITE
	local _ = you
end

--------------------------------------------------------------------------- big moments
--- A big word in the middle of the screen (GO!, GAME!, ...): pops in, holds `hold` seconds, fades. `size` = its
--- text size (120 if not given; smaller for long lines).
function Hud.big(text, color, hold, size)
	bigText.Text = text
	bigText.TextColor3 = color or Ui.WHITE
	bigText.TextTransparency = 0
	local stroke = bigText:FindFirstChildOfClass("UIStroke")
	if stroke then stroke.Transparency = 0 end
	bigText.TextSize = 40
	Ui.tween(bigText, 0.22, { TextSize = size or 120 }, Enum.EasingStyle.Back)
	local token = {}
	Hud.bigToken = token
	task.delay(hold or 0.7, function()
		if Hud.bigToken == token then
			Ui.tween(bigText, 0.25, { TextTransparency = 1 })
			if stroke then Ui.tween(stroke, 0.25, { Transparency = 1 }) end
		end
	end)
end

function Hud.limitCutin(entry, name)
	if not entry then return end
	cutin.Visible = true
	cutin.Title.Text = name or "LIMIT"
	cutin.Who.Text = entry.label .. "'S LIMIT"
	local def = FIGHTERS[entry.fighter]
	if def then
		local look = def.looks[1]
		for _, L in def.looks do
			if L.id == entry.look then look = L end
		end
		local fr = Sprites.frame(look.sheets.idle, 0)
		Sprites.place(Hud.cutinImg, fr, 0, 0, 1, 0, 0, false)
		local sw = cutin.AbsoluteSize.X
		Sprites.place(Hud.cutinImg, fr, sw * 0.34, 190, 3, def.originX or 0.5, def.originY or 0.92, false)
	end
	cutin.Position = UDim2.new(-0.6, 0, 0.45, 0)
	Ui.tween(cutin, 0.18, { Position = UDim2.fromScale(0.5, 0.45) }, Enum.EasingStyle.Quart)
	task.delay(0.62, function()
		Ui.tween(cutin, 0.16, { Position = UDim2.new(1.6, 0, 0.45, 0) }, Enum.EasingStyle.Quart, Enum.EasingDirection.In)
		task.delay(0.2, function() cutin.Visible = false end)
	end)
end

return Hud
