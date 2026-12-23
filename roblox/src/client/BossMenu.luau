-- THE BREACH (BOSS FIGHTS) on the player's screen: the menu at the evil portal - pick a boss and a difficulty and
-- open a fight (a room others can join for a few seconds, up to 4), or join someone's; the line at the top while
-- you wait in a room; and the result after a fight. The server runs the rooms (Main.server: handlers.boss*).

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Rebirth")
local Boss = require(Shared.Sim.Boss)
local Extras = require(Shared.Extras)
local BossArt = require(Shared.BossArtAll)
local Sprites = require(script.Parent.Sprites)
local Ui = require(script.Parent.Ui)

local BossMenu = {}

local gui, request, sfx
local root = nil -- the menu while it's open
local banner = nil -- your room's line at the top
local pick = { boss = Boss.LIST[1], tier = 1 }
local info = { rooms = {}, beaten = {}, daily = nil }
local mineId = nil
local myUserId = game:GetService("Players").LocalPlayer.UserId
-- each boss's card picture (a captured pose) and how big it's drawn on its card
local CARD = { colossus = { "body", 0.42 }, demon = { "k_pose", 0.62 }, knight = { "t_pose", 0.72 }, machine = { "pose", 0.62 }, hopple = { "pose", 0.78 }, stareater = { "pose", 0.42 }, kagari = { "pose", 0.7 }, wiperware = { "b_ribs_0", 0.42 }, vacancy = { "pose", 0.5 } }
-- the boss cards: size, gap, how many in a row (the list scrolls when there are more rows than fit)
local CW, CH, CGAP, PER_ROW = 160, 232, 12, 4
local CRIMSON = Color3.fromRGB(255, 64, 84)

local function c3(hex)
	return Color3.fromRGB(bit32.rshift(hex, 16) % 256, bit32.rshift(hex, 8) % 256, hex % 256)
end

function BossMenu.init(screenGui, requestFn, sfxFn)
	gui, request, sfx = screenGui, requestFn, sfxFn
end
function BossMenu.isOpen() return root ~= nil end

--- A boss's captured picture inside `parent`, its anchor (the feet) at the bottom middle.
local function portrait(parent, id, z)
	local art = BossArt[id]
	local c = CARD[id]
	local pic = art and art.parts[c[1]]
	if not pic then return end
	local im = Sprites.newLabel(parent, z)
	im.Image = Sprites.image(pic.img) or ""
	im.ImageRectOffset = Vector2.new(pic.x, pic.y)
	im.ImageRectSize = Vector2.new(pic.w, pic.h)
	local k = c[2] * 0.72
	im.AnchorPoint = Vector2.new(0, 0)
	im.Size = UDim2.fromOffset(pic.w * k, pic.h * k)
	im.Position = UDim2.new(0.5, pic.ox * k, 1, pic.oy * k - 4)
end

--- The room you're in (from the last list), or nil.
local function myRoom()
	for _, r in info.rooms do
		if r.id == mineId then return r end
	end
	return nil
end

--- Rebuilds the menu.
local function build()
	if not root then return end
	for _, c in root:GetChildren() do c:Destroy() end
	local p = Ui.panel({ AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(1060, 620), Color = Color3.fromRGB(18, 8, 16), Trim = CRIMSON, ZIndex = 41, Parent = root })
	Ui.text({ Text = "THE BREACH  -  BOSS FIGHTS", Font = Ui.PIXEL, TextSize = 30, TextColor3 = CRIMSON, Position = UDim2.fromOffset(24, 14), Size = UDim2.fromOffset(700, 40), ZIndex = 42, Stroke = 3, Parent = p })
	Ui.text({ Text = "SOLO OR UP TO 4 - OPEN A FIGHT AND OTHERS CAN JOIN BEFORE IT STARTS", Font = Ui.BOLD, TextSize = 13, TextColor3 = Ui.DIM, Position = UDim2.fromOffset(26, 52), Size = UDim2.fromOffset(800, 18), ZIndex = 42, Parent = p })
	Ui.button({ Text = "X", Color = Ui.RED, AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -14, 0, 14), Size = UDim2.fromOffset(44, 44), ZIndex = 44, Parent = p }, function() BossMenu.close() end)
	-- the boss cards (a scrolling grid)
	local rows = math.ceil(#Boss.LIST / PER_ROW)
	local grid = Ui.new("ScrollingFrame", { Position = UDim2.fromOffset(24, 82), Size = UDim2.fromOffset(PER_ROW * (CW + CGAP) + 8, 300), CanvasSize = UDim2.fromOffset(0, rows * (CH + CGAP)),
		BackgroundTransparency = 1, BorderSizePixel = 0, ScrollBarThickness = 6, ScrollBarImageColor3 = CRIMSON, ScrollingDirection = Enum.ScrollingDirection.Y, ZIndex = 42, Parent = p })
	for i, id in Boss.LIST do
		local B = Boss.info(id)
		local sel = pick.boss == id
		local col, row = (i - 1) % PER_ROW, (i - 1) // PER_ROW
		local card = Ui.new("TextButton", { Text = "", AutoButtonColor = false, Position = UDim2.fromOffset(col * (CW + CGAP), row * (CH + CGAP)), Size = UDim2.fromOffset(CW, CH), BackgroundColor3 = Color3.fromRGB(30, 14, 26), ZIndex = 42, Parent = grid }, {
			Ui.corner(12), Ui.stroke(sel and Ui.GOLD or c3(B.COLOR), sel and 4 or 2), Ui.gradient(Color3.fromRGB(48, 18, 34), Color3.fromRGB(14, 6, 12), 90),
		})
		local picBox = Ui.new("Frame", { Position = UDim2.fromOffset(6, 26), Size = UDim2.new(1, -12, 0, 142), BackgroundTransparency = 1, ClipsDescendants = true, ZIndex = 43, Parent = card })
		portrait(picBox, id, 44)
		Ui.text({ Text = "BOSS " .. (Boss.ROMAN[id] or ""), Font = Ui.PIXEL, TextSize = 12, TextColor3 = Ui.DIM, Position = UDim2.fromOffset(10, 6), Size = UDim2.fromOffset(90, 16), ZIndex = 45, Parent = card })
		Ui.text({ Text = B.SHORT, Font = Ui.PIXEL, TextSize = 15, TextColor3 = c3(B.COLOR), TextXAlignment = Enum.TextXAlignment.Center, TextScaled = true, Position = UDim2.fromOffset(6, 172), Size = UDim2.new(1, -12, 0, 20), ZIndex = 45, Stroke = 2, Parent = card })
		Ui.text({ Text = B.TITLE, Font = Ui.BOLD, TextSize = 9, TextColor3 = Ui.DIM, TextWrapped = true, TextXAlignment = Enum.TextXAlignment.Center, Position = UDim2.fromOffset(6, 194), Size = UDim2.new(1, -12, 0, 32), ZIndex = 45, Parent = card })
		local beat = info.beaten[id] or 0
		if beat > 0 then
			local T = Boss.TIERS[beat]
			Ui.text({ Text = "✓ " .. T.name, Font = Ui.BOLD, TextSize = 11, TextColor3 = c3(T.color), AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -8, 0, 6), Size = UDim2.fromOffset(90, 16), TextXAlignment = Enum.TextXAlignment.Right, ZIndex = 45, Parent = card })
		end
		card.Activated:Connect(function()
			pick.boss = id
			if sfx then sfx("menu") end
			build()
		end)
	end
	-- the picked boss: its blurb, the difficulty, the reward, and FIGHT
	local B = Boss.info(pick.boss)
	local side = Ui.new("Frame", { Position = UDim2.fromOffset(714, 82), Size = UDim2.fromOffset(322, 300), BackgroundColor3 = Color3.fromRGB(26, 12, 22), ZIndex = 42, Parent = p }, { Ui.corner(12) })
	Ui.text({ Text = B.NAME, Font = Ui.PIXEL, TextSize = 16, TextColor3 = c3(B.COLOR), TextWrapped = true, Position = UDim2.fromOffset(14, 10), Size = UDim2.new(1, -28, 0, 40), ZIndex = 43, Parent = side })
	Ui.text({ Text = B.BLURB, Font = Ui.BODY, TextSize = 13, TextColor3 = Ui.WHITE, TextWrapped = true, TextYAlignment = Enum.TextYAlignment.Top, Position = UDim2.fromOffset(14, 54), Size = UDim2.new(1, -28, 0, 96), ZIndex = 43, Parent = side })
	for t, T in Boss.TIERS do
		local on = pick.tier == t
		Ui.button({ Text = T.name, TextSize = 12, Color = on and c3(T.color) or Color3.fromRGB(56, 40, 56), TextColor = on and Ui.INK or Ui.WHITE, Position = UDim2.fromOffset(14 + (t - 1) * 100, 156), Size = UDim2.fromOffset(94, 38), ZIndex = 43, Parent = side }, function()
			pick.tier = t
			if sfx then sfx("menu") end
			build()
		end)
	end
	local T = Boss.TIERS[pick.tier]
	local first = (info.beaten[pick.boss] or 0) < pick.tier
	local coins = math.round(B.COINS * T.coins * (first and 2 or 0.4))
	Ui.text({ Text = string.format("%d %s   -   BOSS x%.2g HEALTH, x%.2g DAMAGE\nWIN: %d COINS%s", T.stocks, T.stocks == 1 and "LIFE" or "LIVES", T.hp, T.dmg, coins, first and "  (FIRST WIN BONUS!)" or ""),
		Font = Ui.BOLD, TextSize = 12, TextColor3 = Ui.GOLD, TextWrapped = true, Position = UDim2.fromOffset(14, 202), Size = UDim2.new(1, -28, 0, 36), ZIndex = 43, Parent = side })
	local mine = myRoom()
	if mine then
		Ui.button({ Text = mine.hostId == myUserId and "START NOW!" or "WAITING...", TextSize = 18, Color = mine.hostId == myUserId and CRIMSON or Color3.fromRGB(70, 50, 70),
			Position = UDim2.fromOffset(14, 244), Size = UDim2.new(0.6, -18, 0, 44), ZIndex = 43, Parent = side }, function()
			if mine.hostId == myUserId then
				request("bossGo")
				BossMenu.close()
			end
		end)
		Ui.button({ Text = "LEAVE", TextSize = 14, Color = Color3.fromRGB(70, 50, 70), AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -14, 0, 244), Size = UDim2.new(0.4, -4, 0, 44), ZIndex = 43, Parent = side }, function()
			request("bossLeave")
			mineId = nil
			build()
		end)
	else
		Ui.button({ Text = "OPEN THE BREACH", TextSize = 18, Color = CRIMSON, Position = UDim2.fromOffset(14, 244), Size = UDim2.new(1, -28, 0, 44), ZIndex = 43, Parent = side }, function()
			if sfx then sfx("go") end
			local id = request("bossHost", pick.boss, pick.tier)
			if id then mineId = id end
			BossMenu.refresh()
		end)
	end
	-- the DAILY BREACH: today's boss on HARD with today's twist, a big reward once a day
	local D = info.daily
	if D then
		local DB, mod = Boss.info(D.boss), Extras.modById(D.mod)
		local strip = Ui.new("Frame", { Position = UDim2.fromOffset(24, 392), Size = UDim2.new(1, -48, 0, 58), BackgroundColor3 = Color3.fromRGB(60, 10, 30), ZIndex = 42, Parent = p }, {
			Ui.corner(10), Ui.stroke(D.done and Color3.fromRGB(90, 70, 90) or Ui.GOLD, 3), Ui.gradient(Color3.fromRGB(110, 20, 50), Color3.fromRGB(40, 8, 24), 0),
		})
		Ui.text({ Text = "DAILY BREACH:  " .. DB.SHORT .. "  +  " .. (mod and mod.name or ""), Font = Ui.PIXEL, TextSize = 17, TextColor3 = Ui.GOLD, Position = UDim2.fromOffset(14, 6), Size = UDim2.new(1, -220, 0, 24), ZIndex = 43, Stroke = 2, Parent = strip })
		Ui.text({ Text = (mod and mod.text or "") .. string.format("   -   HARD   -   %d COINS + %d XP, ONCE A DAY", Extras.DAILY_BREACH.coins, Extras.DAILY_BREACH.xp), Font = Ui.BOLD, TextSize = 12, TextColor3 = Ui.WHITE, Position = UDim2.fromOffset(14, 32), Size = UDim2.new(1, -220, 0, 18), TextTruncate = Enum.TextTruncate.AtEnd, ZIndex = 43, Parent = strip })
		if D.done then
			Ui.text({ Text = "✓ DONE TODAY", Font = Ui.PIXEL, TextSize = 15, TextColor3 = Ui.GREEN, AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, -16, 0.5, 0), Size = UDim2.fromOffset(190, 22), TextXAlignment = Enum.TextXAlignment.Right, ZIndex = 43, Parent = strip })
		elseif not myRoom() then
			Ui.button({ Text = "TAKE IT ON", TextSize = 16, Color = Ui.GOLD, TextColor = Ui.INK, AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, -10, 0.5, 0), Size = UDim2.fromOffset(180, 42), ZIndex = 44, Parent = strip }, function()
				if sfx then sfx("go") end
				local id = request("bossHost", D.boss, 2, true)
				if id then mineId = id end
				BossMenu.refresh()
			end)
		end
	end
	-- open fights others started (join one)
	Ui.text({ Text = "OPEN FIGHTS", Font = Ui.PIXEL, TextSize = 16, TextColor3 = Ui.WHITE, Position = UDim2.fromOffset(24, 458), Size = UDim2.fromOffset(400, 22), ZIndex = 42, Stroke = 2, Parent = p })
	local list = Ui.new("ScrollingFrame", { Position = UDim2.fromOffset(24, 484), Size = UDim2.new(1, -48, 0, 122), BackgroundTransparency = 1, BorderSizePixel = 0, ScrollBarThickness = 4,
		CanvasSize = UDim2.new(), AutomaticCanvasSize = Enum.AutomaticSize.Y, ZIndex = 42, Parent = p }, { Ui.new("UIListLayout", { Padding = UDim.new(0, 6) }) })
	if #info.rooms == 0 then
		Ui.text({ Text = "NOBODY'S FIGHTING YET - OPEN THE BREACH AND OTHERS CAN JOIN YOU.", Font = Ui.BOLD, TextSize = 13, TextColor3 = Ui.DIM, Size = UDim2.new(1, 0, 0, 24), ZIndex = 43, Parent = list })
	end
	for _, r in info.rooms do
		local Bi, Ti = Boss.info(r.boss), Boss.TIERS[r.tier]
		local row = Ui.new("Frame", { Size = UDim2.new(1, -8, 0, 46), BackgroundColor3 = Color3.fromRGB(34, 16, 30), ZIndex = 43, Parent = list }, { Ui.corner(8) })
		local twist = r.mod and Extras.modById(r.mod)
		Ui.text({ Text = string.format("%s  vs  %s  -  %s%s", r.host, Bi.SHORT, Ti.name, twist and ("  -  DAILY: " .. twist.name) or ""), Font = Ui.BOLD, TextSize = 14, TextColor3 = c3(Bi.COLOR), Position = UDim2.fromOffset(12, 4), Size = UDim2.new(1, -200, 0, 20), ZIndex = 44, Parent = row })
		Ui.text({ Text = string.format("%d / 4 PLAYERS  -  STARTS IN %d", #r.members, r.left), Font = Ui.SEMI, TextSize = 12, TextColor3 = Ui.DIM, Position = UDim2.fromOffset(12, 24), Size = UDim2.new(1, -200, 0, 18), ZIndex = 44, Parent = row })
		if r.id ~= mineId and #r.members < 4 then
			Ui.button({ Text = "JOIN", TextSize = 14, Color = Ui.GOLD, TextColor = Ui.INK, AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, -8, 0.5, 0), Size = UDim2.fromOffset(110, 36), ZIndex = 45, Parent = row }, function()
				if request("bossJoin", r.id) then mineId = r.id end
				BossMenu.refresh()
			end)
		elseif r.id == mineId then
			Ui.text({ Text = "YOU'RE IN", Font = Ui.PIXEL, TextSize = 14, TextColor3 = Ui.GREEN, AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, -12, 0.5, 0), Size = UDim2.fromOffset(150, 20), TextXAlignment = Enum.TextXAlignment.Right, ZIndex = 45, Parent = row })
		end
	end
end

--- Opens the menu at THE BREACH.
function BossMenu.open()
	if root then return end
	root = Ui.new("TextButton", { Name = "Bosses", Text = "", AutoButtonColor = false, Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.new(0, 0, 0), BackgroundTransparency = 0.4, ZIndex = 40, Parent = gui })
	BossMenu.refresh()
end
function BossMenu.close()
	if root then root:Destroy() end
	root = nil
end
--- Asks the server for the rooms and your wins, then redraws.
function BossMenu.refresh()
	local got = request("bossInfo")
	if type(got) == "table" then
		info.rooms, info.beaten, info.daily = got.rooms or {}, got.beaten or {}, got.daily
		mineId = got.mine
	end
	build()
	BossMenu.updateBanner()
end
--- The server's room list changed (sent to everyone in the city).
function BossMenu.rooms(list)
	info.rooms = list or {}
	local still = false
	for _, r in info.rooms do
		if r.id == mineId then still = true end
	end
	if not still then mineId = nil end
	if root then build() end
	BossMenu.updateBanner()
end
--- The line at the top while you wait in a room: the boss, how many are in, the countdown.
function BossMenu.updateBanner()
	local r = myRoom()
	if not r then
		if banner then banner:Destroy() banner = nil end
		return
	end
	if not banner then
		banner = Ui.text({ Name = "BossRoom", Text = "", Font = Ui.PIXEL, TextSize = 18, TextColor3 = CRIMSON, AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 96), Size = UDim2.fromOffset(900, 26),
			TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 30, Stroke = 3, Parent = gui })
	end
	banner.Text = string.format("THE BREACH OPENS IN %d  -  %s (%s)  -  %d / 4", r.left, Boss.info(r.boss).SHORT, Boss.TIERS[r.tier].name, #r.members)
end
--- Leaving the city (into a match): the menu and the banner go.
function BossMenu.hide()
	BossMenu.close()
	if banner then banner:Destroy() banner = nil end
	mineId = nil
end

--- After a boss fight: VICTORY (coins, XP, the time) or DEFEATED.
function BossMenu.result(out)
	local B = Boss.info(out.id)
	local T = Boss.TIERS[out.tier] or Boss.TIERS[1]
	local p = Ui.panel({ AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.52), Size = UDim2.fromOffset(620, 260), Color = Color3.fromRGB(16, 8, 14), Trim = out.won and Ui.GOLD or CRIMSON, ZIndex = 120, Parent = gui })
	Ui.text({ Text = out.won and "VICTORY!" or "DEFEATED...", Font = Ui.PIXEL, TextSize = 54, TextColor3 = out.won and Ui.GOLD or CRIMSON, TextXAlignment = Enum.TextXAlignment.Center, Position = UDim2.fromOffset(0, 18), Size = UDim2.new(1, 0, 0, 64), ZIndex = 121, Stroke = 4, Parent = p })
	Ui.text({ Text = B.NAME .. "  -  " .. T.name, Font = Ui.PIXEL, TextSize = 16, TextColor3 = c3(B.COLOR), TextXAlignment = Enum.TextXAlignment.Center, Position = UDim2.fromOffset(0, 92), Size = UDim2.new(1, 0, 0, 22), ZIndex = 121, Parent = p })
	local lines = { string.format("TIME  %d:%02d", out.seconds // 60, out.seconds % 60) }
	if out.won then
		table.insert(lines, "+" .. (out.coins or 0) .. " COINS" .. (out.first and "  (FIRST WIN ON " .. T.name .. "!)" or ""))
		table.insert(lines, "+" .. (out.xp or 0) .. " BATTLE PASS XP")
	else
		table.insert(lines, "IT'S STILL OUT THERE. THE BREACH IS WAITING.")
	end
	Ui.text({ Text = table.concat(lines, "\n"), Font = Ui.BOLD, TextSize = 18, TextColor3 = Ui.WHITE, TextXAlignment = Enum.TextXAlignment.Center, Position = UDim2.fromOffset(0, 128), Size = UDim2.new(1, 0, 0, 100), ZIndex = 121, Parent = p })
	if sfx then sfx(out.won and "win" or "lose") end
	task.delay(5.5, function() p:Destroy() end)
end

return BossMenu
