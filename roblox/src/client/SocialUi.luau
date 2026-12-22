-- The player's screen for playing together and coming back: the EMOTE WHEEL (G / L3 / the touch EMOTE button),
-- the PARTY panel (invite people in the server - friends first - and who's in your party), the invite card
-- (ACCEPT / DECLINE), and the LOGIN STREAK card that pops up when you arrive on a new day.
-- The server half is server/Features/Social.luau and Progress.luau; the numbers are in Shared/Extras.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Rebirth")
local Cosmetics = require(Shared.Cosmetics)
local Extras = require(Shared.Extras)
local Ui = require(script.Parent.Ui)

local SocialUi = {}

local gui, request, sfx, getProfile
local wheel = nil -- the emote wheel while it's open
local panel = nil -- the PARTY panel while it's open
local partyStrip = nil -- the party's names on the city screen
local party = {} -- members { userId, name, leader }
local inviteCards = {} -- [userId] = card
local touchBtn = nil

--- Sets the module up (same pieces as Screens.init).
function SocialUi.init(screenGui, requestFn, profileFn, sfxFn)
	gui, request, getProfile, sfx = screenGui, requestFn, profileFn, sfxFn
	-- the touch button for the wheel (top right, under the coins)
	touchBtn = Ui.button({ Text = "EMOTE", Color = Color3.fromRGB(255, 200, 60), TextColor = Ui.INK, AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -16, 0, 120), Size = UDim2.fromOffset(72, 60), Radius = 30, TextSize = 14, ZIndex = 45, Parent = gui }, function()
		SocialUi.toggleWheel()
	end)
	touchBtn.Visible = false
end

--- Shows the touch emote button (phones / tablets) when the controls are up.
function SocialUi.showTouch(on)
	if touchBtn then touchBtn.Visible = on end
end

--------------------------------------------------------------------------- the EMOTE WHEEL
--- Every emote you can use: the free ones and the ones you own.
local function myEmotes()
	local prof = getProfile and getProfile()
	local out = {}
	for _, it in Cosmetics.ITEMS do
		if it.kind == "emote" and (it.get == "free" or (prof and prof.owned and prof.owned[it.id])) then
			table.insert(out, it)
		end
	end
	return out
end

--- Opens the wheel (or closes it if it's open): up to 12 bubbles in a ring; pick one to say it over your head.
function SocialUi.toggleWheel()
	if wheel then
		wheel:Destroy()
		wheel = nil
		return
	end
	local list = myEmotes()
	wheel = Ui.new("TextButton", { Name = "EmoteWheel", Text = "", AutoButtonColor = false, Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.new(0, 0, 0), BackgroundTransparency = 0.6, ZIndex = 60, Parent = gui })
	wheel.Activated:Connect(function() SocialUi.toggleWheel() end)
	Ui.text({ Text = "EMOTES", Font = Ui.PIXEL, TextSize = 22, TextColor3 = Ui.GOLD, AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(200, 30), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 61, Stroke = 3, Parent = wheel })
	local n = math.min(12, #list)
	local R = n > 8 and 210 or 170
	for i = 1, n do
		local it = list[i]
		local a = (i - 1) / n * math.pi * 2 - math.pi / 2
		local b = Ui.button({ Text = it.name, Font = Ui.PIXEL, TextSize = 14, Color = Color3.new(1, 1, 1), TextColor = it.color or Ui.INK, AnchorPoint = Vector2.new(0.5, 0.5),
			Position = UDim2.new(0.5, math.cos(a) * R, 0.5, math.sin(a) * R), Size = UDim2.fromOffset(130, 52), Radius = 16, Trim = it.color or Ui.GOLD, NoStroke = true, ZIndex = 62, Parent = wheel }, function()
			task.spawn(request, "emote", it.id)
			SocialUi.toggleWheel()
		end)
		b.LayoutOrder = i
	end
	Ui.text({ Text = "MORE EMOTES IN THE LOCKER AND SHOP  -  G OR L3 TO CLOSE", Font = Ui.SEMI, TextSize = 13, TextColor3 = Ui.DIM, AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -24), Size = UDim2.fromOffset(700, 20), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 61, Parent = wheel })
	if sfx then sfx("menu") end
end
function SocialUi.wheelOpen() return wheel ~= nil end

--------------------------------------------------------------------------- the PARTY
--- The party strip on the city screen: who's with you (the leader has a crown).
local function drawStrip()
	if partyStrip then partyStrip:Destroy() partyStrip = nil end
	if #party == 0 or not gui then return end
	partyStrip = Ui.panel({ AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -16, 0, 190), Size = UDim2.fromOffset(220, 34 + #party * 26), Color = Color3.fromRGB(18, 18, 30), BackgroundTransparency = 0.15, ZIndex = 21, Parent = gui })
	Ui.text({ Text = "PARTY  (" .. #party .. "/" .. Extras.PARTY.max .. ")", Font = Ui.PIXEL, TextSize = 13, TextColor3 = Color3.fromRGB(150, 220, 255), Position = UDim2.fromOffset(12, 6), Size = UDim2.new(1, -24, 0, 20), ZIndex = 22, Parent = partyStrip })
	for i, m in party do
		Ui.text({ Text = (m.leader and "★ " or "•  ") .. m.name, Font = Ui.BOLD, TextSize = 14, TextColor3 = m.userId == Players.LocalPlayer.UserId and Ui.GOLD or Ui.WHITE, Position = UDim2.fromOffset(12, 6 + i * 26), Size = UDim2.new(1, -24, 0, 22), TextTruncate = Enum.TextTruncate.AtEnd, ZIndex = 22, Parent = partyStrip })
	end
end

--- The server says who's in your party now.
function SocialUi.party(data)
	party = (data and data.members) or {}
	drawStrip()
	if panel then SocialUi.openParty() end
end
--- Hides / shows the strip (it's for the city only).
function SocialUi.setLobby(on)
	if partyStrip then partyStrip.Visible = on end
	if not on then
		if wheel then SocialUi.toggleWheel() end
		SocialUi.closeParty()
	end
end

--- Opens the PARTY panel: your party, then everyone in the server with an INVITE button (friends first).
function SocialUi.openParty()
	if panel then panel:Destroy() end
	panel = Ui.new("TextButton", { Name = "Party", Text = "", AutoButtonColor = false, Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.new(0, 0, 0), BackgroundTransparency = 0.45, ZIndex = 50, Parent = gui })
	local p = Ui.panel({ AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(620, 540), Color = Color3.fromRGB(20, 20, 34), Trim = Color3.fromRGB(150, 220, 255), ZIndex = 51, Parent = panel })
	Ui.text({ Text = "PARTY", Font = Ui.PIXEL, TextSize = 30, TextColor3 = Color3.fromRGB(150, 220, 255), Position = UDim2.fromOffset(24, 14), Size = UDim2.fromOffset(400, 40), ZIndex = 52, Stroke = 3, Parent = p })
	Ui.text({ Text = string.format("UP TO %d  -  THE LEADER'S GATES AND BOSS FIGHTS TAKE EVERYONE  -  +%d%% COINS WITH A FRIEND", Extras.PARTY.max, Extras.PARTY.friendBonus * 100), Font = Ui.BOLD, TextSize = 12, TextColor3 = Ui.DIM, TextWrapped = true, Position = UDim2.fromOffset(26, 54), Size = UDim2.new(1, -110, 0, 32), ZIndex = 52, Parent = p })
	Ui.button({ Text = "X", Color = Ui.RED, AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -14, 0, 14), Size = UDim2.fromOffset(44, 44), ZIndex = 54, Parent = p }, function() SocialUi.closeParty() end)
	-- your party
	local y = 96
	if #party > 0 then
		for _, m in party do
			Ui.text({ Text = (m.leader and "★  " or "•  ") .. m.name .. (m.leader and "  (LEADER)" or ""), Font = Ui.BOLD, TextSize = 16, TextColor3 = m.userId == Players.LocalPlayer.UserId and Ui.GOLD or Ui.WHITE, Position = UDim2.fromOffset(26, y), Size = UDim2.new(1, -200, 0, 24), ZIndex = 52, Parent = p })
			y += 28
		end
		Ui.button({ Text = "LEAVE PARTY", Color = Ui.RED, AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -24, 0, 96), Size = UDim2.fromOffset(150, 40), TextSize = 14, ZIndex = 53, Parent = p }, function()
			request("partyLeave")
			party = {}
			drawStrip()
			SocialUi.openParty()
		end)
	else
		Ui.text({ Text = "YOU'RE NOT IN A PARTY - INVITE SOMEONE BELOW.", Font = Ui.BOLD, TextSize = 14, TextColor3 = Ui.DIM, Position = UDim2.fromOffset(26, y), Size = UDim2.new(1, -52, 0, 24), ZIndex = 52, Parent = p })
		y += 28
	end
	y += 12
	Ui.text({ Text = "IN THIS SERVER", Font = Ui.PIXEL, TextSize = 15, TextColor3 = Ui.WHITE, Position = UDim2.fromOffset(26, y), Size = UDim2.fromOffset(300, 22), ZIndex = 52, Stroke = 2, Parent = p })
	local list = Ui.new("ScrollingFrame", { Position = UDim2.fromOffset(24, y + 28), Size = UDim2.new(1, -48, 1, -(y + 44)), BackgroundTransparency = 1, BorderSizePixel = 0, ScrollBarThickness = 4,
		CanvasSize = UDim2.new(), AutomaticCanvasSize = Enum.AutomaticSize.Y, ZIndex = 52, Parent = p }, { Ui.new("UIListLayout", { Padding = UDim.new(0, 6) }) })
	task.spawn(function()
		local others = request("partyPlayers")
		if type(others) ~= "table" or not list.Parent then return end
		if #others == 0 then
			Ui.text({ Text = "NOBODY ELSE IS HERE YET.", Font = Ui.BOLD, TextSize = 13, TextColor3 = Ui.DIM, Size = UDim2.new(1, 0, 0, 24), ZIndex = 53, Parent = list })
		end
		for _, o in others do
			local row = Ui.new("Frame", { Size = UDim2.new(1, -8, 0, 46), BackgroundColor3 = Color3.fromRGB(32, 32, 50), ZIndex = 53, Parent = list }, { Ui.corner(8) })
			Ui.text({ Text = o.name, Font = Ui.BOLD, TextSize = 15, Position = UDim2.fromOffset(12, 0), Size = UDim2.new(1, -170, 1, 0), TextTruncate = Enum.TextTruncate.AtEnd, ZIndex = 54, Parent = row })
			if o.friend then
				Ui.text({ Text = "FRIEND", Font = Ui.PIXEL, TextSize = 11, TextColor3 = Ui.GREEN, AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, -140, 0.5, 0), Size = UDim2.fromOffset(70, 16), TextXAlignment = Enum.TextXAlignment.Right, ZIndex = 54, Parent = row })
			end
			if o.inParty then
				Ui.text({ Text = "IN PARTY", Font = Ui.PIXEL, TextSize = 12, TextColor3 = Color3.fromRGB(150, 220, 255), AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, -12, 0.5, 0), Size = UDim2.fromOffset(120, 18), TextXAlignment = Enum.TextXAlignment.Right, ZIndex = 54, Parent = row })
			else
				local btn, label
				btn, label = Ui.button({ Text = "INVITE", Color = Ui.GOLD, TextColor = Ui.INK, AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, -8, 0.5, 0), Size = UDim2.fromOffset(120, 36), TextSize = 14, ZIndex = 55, Parent = row }, function()
					local ok, err = request("partyInvite", o.userId)
					label.Text = ok and "SENT!" or (err or "CAN'T")
					btn.Active = false
				end)
			end
		end
	end)
	if sfx then sfx("menu") end
end
function SocialUi.closeParty()
	if panel then panel:Destroy() end
	panel = nil
end
function SocialUi.partyOpen() return panel ~= nil end

--- Someone invited you: a card at the top with ACCEPT / DECLINE and a countdown.
function SocialUi.invite(data)
	if not data or inviteCards[data.userId] then return end
	local n = 0
	for _ in inviteCards do n += 1 end
	local card = Ui.panel({ AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, -120), Size = UDim2.fromOffset(460, 96), Color = Color3.fromRGB(24, 30, 50), Trim = Color3.fromRGB(150, 220, 255), ZIndex = 85, Parent = gui })
	inviteCards[data.userId] = card
	Ui.text({ Text = data.name .. " INVITED YOU TO THEIR PARTY", Font = Ui.BOLD, TextSize = 16, Position = UDim2.fromOffset(16, 10), Size = UDim2.new(1, -32, 0, 22), TextTruncate = Enum.TextTruncate.AtEnd, ZIndex = 86, Parent = card })
	local timer = Ui.text({ Text = "", Font = Ui.SEMI, TextSize = 12, TextColor3 = Ui.DIM, Position = UDim2.fromOffset(16, 34), Size = UDim2.new(1, -32, 0, 16), ZIndex = 86, Parent = card })
	local function close()
		inviteCards[data.userId] = nil
		card:Destroy()
	end
	Ui.button({ Text = "ACCEPT", Color = Ui.GREEN, Position = UDim2.fromOffset(16, 54), Size = UDim2.fromOffset(200, 34), TextSize = 15, ZIndex = 87, Parent = card }, function()
		local ok, err = request("partyAccept", data.userId)
		if not ok and err then require(script.Parent.Screens).toast({ kind = "error", text = err }) end
		close()
	end)
	Ui.button({ Text = "DECLINE", Color = Ui.PANEL2, AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -16, 0, 54), Size = UDim2.fromOffset(200, 34), TextSize = 15, ZIndex = 87, Parent = card }, function()
		task.spawn(request, "partyDecline", data.userId)
		close()
	end)
	Ui.tween(card, 0.3, { Position = UDim2.new(0.5, 0, 0, 70 + n * 106) }, Enum.EasingStyle.Back)
	if sfx then sfx("queue") end
	task.spawn(function()
		for left = data.seconds or 30, 1, -1 do
			if not card.Parent then return end
			timer.Text = "EXPIRES IN " .. left
			task.wait(1)
		end
		if card.Parent then close() end
	end)
end

--------------------------------------------------------------------------- the LOGIN STREAK
--- The 7-day card: today's reward lit up, the days before ticked, the big ones ahead (shown on a new day).
function SocialUi.daily(data)
	if not data or not gui then return end
	local root = Ui.new("TextButton", { Name = "Daily", Text = "", AutoButtonColor = false, Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.new(0, 0, 0), BackgroundTransparency = 0.4, ZIndex = 90, Parent = gui })
	local p = Ui.panel({ AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(880, 380), Color = Color3.fromRGB(24, 18, 40), Trim = Ui.GOLD, ZIndex = 91, Parent = root })
	local scale = Ui.new("UIScale", { Scale = 0.6, Parent = p })
	Ui.tween(scale, 0.35, { Scale = 1 }, Enum.EasingStyle.Back)
	Ui.text({ Text = "DAY " .. data.streak .. " STREAK!", Font = Ui.PIXEL, TextSize = 34, TextColor3 = Ui.GOLD, Position = UDim2.fromOffset(0, 18), Size = UDim2.new(1, 0, 0, 44), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 92, Stroke = 3, Parent = p })
	Ui.text({ Text = "COME BACK TOMORROW TO KEEP IT GOING - DAY 7 GIVES THE KING EMOTE AND THE LOYAL TITLE", Font = Ui.BOLD, TextSize = 13, TextColor3 = Ui.DIM, Position = UDim2.fromOffset(0, 64), Size = UDim2.new(1, 0, 0, 20), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 92, Parent = p })
	for i, R in Extras.DAILY do
		local today, past = i == data.day, i < data.day
		local box = Ui.new("Frame", { Position = UDim2.fromOffset(24 + (i - 1) * 120, 100), Size = UDim2.fromOffset(110, 170), BackgroundColor3 = today and Color3.fromRGB(90, 66, 20) or Color3.fromRGB(36, 30, 56), ZIndex = 92, Parent = p }, {
			Ui.corner(12), Ui.stroke(today and Ui.GOLD or (past and Ui.GREEN or Color3.fromRGB(70, 60, 100)), today and 4 or 2),
		})
		Ui.text({ Text = "DAY " .. i, Font = Ui.PIXEL, TextSize = 14, TextColor3 = today and Ui.GOLD or Ui.WHITE, Position = UDim2.fromOffset(0, 10), Size = UDim2.new(1, 0, 0, 20), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 93, Parent = box })
		local what = {}
		if R.coins then table.insert(what, R.coins .. " COINS") end
		if R.xp then table.insert(what, R.xp .. " XP") end
		if R.item and Cosmetics.BY_ID[R.item] then table.insert(what, "EMOTE " .. Cosmetics.BY_ID[R.item].name) end
		if R.title and Cosmetics.BY_ID[R.title] then table.insert(what, "TITLE " .. Cosmetics.BY_ID[R.title].name) end
		Ui.text({ Text = table.concat(what, "\n"), Font = Ui.BOLD, TextSize = 12, TextWrapped = true, TextColor3 = Ui.WHITE, Position = UDim2.fromOffset(6, 40), Size = UDim2.new(1, -12, 0, 90), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 93, Parent = box })
		if past or today then
			Ui.text({ Text = today and "TODAY" or "✓", Font = Ui.PIXEL, TextSize = 14, TextColor3 = today and Ui.GOLD or Ui.GREEN, AnchorPoint = Vector2.new(0, 1), Position = UDim2.new(0, 0, 1, -10), Size = UDim2.new(1, 0, 0, 20), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 93, Parent = box })
		end
	end
	Ui.text({ Text = "YOU GOT:  " .. table.concat(data.got or {}, "  +  "), Font = Ui.BOLD, TextSize = 15, TextColor3 = Ui.GOLD, Position = UDim2.fromOffset(20, 282), Size = UDim2.new(1, -40, 0, 22), TextXAlignment = Enum.TextXAlignment.Center, TextTruncate = Enum.TextTruncate.AtEnd, ZIndex = 92, Parent = p })
	Ui.button({ Text = "NICE!", Color = Ui.GOLD, TextColor = Ui.INK, AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -14), Size = UDim2.fromOffset(220, 48), TextSize = 20, ZIndex = 93, Parent = p }, function()
		root:Destroy()
	end)
	if sfx then sfx("badge") end
end

return SocialUi
