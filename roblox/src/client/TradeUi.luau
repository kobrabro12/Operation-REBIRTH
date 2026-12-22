-- The player's side of trading (NEON ALLEY's TRADING POST; the server half is server/Features/Trade.luau):
-- the TRADING POST panel (everyone in the server with a TRADE button), the request card (ACCEPT / DECLINE), and the
-- trade window - what you give (tap to take back), what you get, coins, your tradable things (tap to add), READY,
-- then CONFIRM once both are ready and the short wait is over.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Rebirth")
local Config = require(Shared.Config)
local Cosmetics = require(Shared.Cosmetics)
local Ui = require(script.Parent.Ui)
local Screens = require(script.Parent.Screens)

local TradeUi = {}

local gui, request, getProfile, sfx
local post = nil -- the TRADING POST panel while it's open
local win = nil -- the trade window while a trade is on
local view = nil -- the last trade view from the server
local cards = {} -- [userId] = request card

local CYAN = Color3.fromRGB(60, 255, 230)
local PINK = Color3.fromRGB(255, 74, 168)

--- Sets the module up (same pieces as Screens.init).
function TradeUi.init(screenGui, requestFn, profileFn, sfxFn)
	gui, request, getProfile, sfx = screenGui, requestFn, profileFn, sfxFn
end

--- Is the post panel or a trade window on screen? (the city's controls are off while it is)
function TradeUi.isOpen()
	return post ~= nil or win ~= nil
end

--- A small item tile: rarity border, the item's picture, its name. `onClick` may be nil.
local function tile(parent, it, order, onClick, dim)
	local col = Screens.RARITY[it.rarity] or Screens.RARITY.COMMON
	local b = Ui.new("TextButton", { Text = "", AutoButtonColor = false, Size = UDim2.fromOffset(92, 112), BackgroundColor3 = Color3.fromRGB(28, 26, 42), LayoutOrder = order or 0, ZIndex = 63, Parent = parent }, {
		Ui.corner(8), Ui.stroke(col, 3),
	})
	local art = Ui.new("Frame", { Position = UDim2.fromOffset(4, 4), Size = UDim2.new(1, -8, 1, -30), BackgroundColor3 = col, BackgroundTransparency = 0.8, ClipsDescendants = true, ZIndex = 63, Parent = b }, { Ui.corner(6) })
	Screens.itemArt(art, it, false)
	for _, c in art:GetDescendants() do
		if c:IsA("GuiObject") then c.ZIndex = math.max(c.ZIndex, 64) end
	end
	Ui.text({ Text = it.name, Font = Ui.BOLD, TextSize = 11, Position = UDim2.new(0, 2, 1, -24), Size = UDim2.new(1, -4, 0, 20), TextXAlignment = Enum.TextXAlignment.Center, TextTruncate = Enum.TextTruncate.AtEnd, ZIndex = 64, Parent = b })
	if dim then b.BackgroundTransparency = 0.5 end
	if onClick then b.Activated:Connect(onClick) end
	return b
end

--------------------------------------------------------------------------- the TRADING POST panel
--- Opens the TRADING POST: everyone else in the server, each with a TRADE button.
function TradeUi.openPost()
	if post then post:Destroy() end
	post = Ui.new("TextButton", { Name = "TradingPost", Text = "", AutoButtonColor = false, Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.new(0, 0, 0), BackgroundTransparency = 0.45, ZIndex = 60, Parent = gui })
	local p = Ui.panel({ AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(640, 540), Color = Color3.fromRGB(16, 12, 30), Trim = CYAN, ZIndex = 61, Parent = post })
	Ui.text({ Text = "TRADING POST", Font = Ui.PIXEL, TextSize = 30, TextColor3 = CYAN, Position = UDim2.fromOffset(24, 14), Size = UDim2.fromOffset(420, 40), ZIndex = 62, Stroke = 3, Parent = p })
	Ui.text({ Text = "SWAP COSTUMES, KO EFFECTS, PLATES, TRAILS, EMOTES AND COINS.  FREE, VIP AND EARNED THINGS STAY YOURS.  NOTHING SWAPS UNTIL YOU BOTH PRESS READY AND THEN CONFIRM.", Font = Ui.BOLD, TextSize = 12, TextColor3 = Ui.DIM, TextWrapped = true, Position = UDim2.fromOffset(26, 56), Size = UDim2.new(1, -110, 0, 46), ZIndex = 62, Parent = p })
	Ui.button({ Text = "X", Color = Ui.RED, AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -14, 0, 14), Size = UDim2.fromOffset(44, 44), ZIndex = 64, Parent = p }, function() TradeUi.closePost() end)
	local list = Ui.new("ScrollingFrame", { Position = UDim2.fromOffset(24, 112), Size = UDim2.new(1, -48, 1, -128), BackgroundTransparency = 1, BorderSizePixel = 0, ScrollBarThickness = 4,
		CanvasSize = UDim2.new(), AutomaticCanvasSize = Enum.AutomaticSize.Y, ZIndex = 62, Parent = p }, { Ui.new("UIListLayout", { Padding = UDim.new(0, 6) }) })
	task.spawn(function()
		local res = request("tradePlayers")
		if type(res) ~= "table" or not list.Parent then return end
		if not res.allowed then
			Ui.text({ Text = "TRADING ISN'T AVAILABLE FOR YOUR ACCOUNT.", Font = Ui.BOLD, TextSize = 14, TextColor3 = Ui.RED, Size = UDim2.new(1, 0, 0, 24), ZIndex = 63, Parent = list })
			return
		end
		if #res.players == 0 then
			Ui.text({ Text = "NOBODY ELSE IS HERE YET - BRING A FRIEND!", Font = Ui.BOLD, TextSize = 13, TextColor3 = Ui.DIM, Size = UDim2.new(1, 0, 0, 24), ZIndex = 63, Parent = list })
		end
		for _, o in res.players do
			local row = Ui.new("Frame", { Size = UDim2.new(1, -8, 0, 46), BackgroundColor3 = Color3.fromRGB(30, 26, 50), ZIndex = 63, Parent = list }, { Ui.corner(8) })
			Ui.text({ Text = o.name, Font = Ui.BOLD, TextSize = 15, Position = UDim2.fromOffset(12, 0), Size = UDim2.new(1, -170, 1, 0), TextTruncate = Enum.TextTruncate.AtEnd, ZIndex = 64, Parent = row })
			if o.busy then
				Ui.text({ Text = "BUSY", Font = Ui.PIXEL, TextSize = 12, TextColor3 = Ui.DIM, AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, -12, 0.5, 0), Size = UDim2.fromOffset(120, 18), TextXAlignment = Enum.TextXAlignment.Right, ZIndex = 64, Parent = row })
			else
				local btn, label
				btn, label = Ui.button({ Text = "TRADE", Color = CYAN, TextColor = Ui.INK, AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, -8, 0.5, 0), Size = UDim2.fromOffset(120, 36), TextSize = 14, ZIndex = 65, Parent = row }, function()
					local ok, err = request("tradeRequest", o.userId)
					label.Text = ok and "SENT!" or (err or "CAN'T")
					btn.Active = false
				end)
			end
		end
	end)
	if sfx then sfx("menu") end
end
function TradeUi.closePost()
	if post then post:Destroy() end
	post = nil
end

--------------------------------------------------------------------------- a request
--- Someone wants to trade: a card at the top with ACCEPT / DECLINE and a countdown.
function TradeUi.request(data)
	if not data or cards[data.userId] then return end
	local n = 0
	for _ in cards do n += 1 end
	local card = Ui.panel({ AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, -120), Size = UDim2.fromOffset(460, 96), Color = Color3.fromRGB(20, 16, 40), Trim = CYAN, ZIndex = 85, Parent = gui })
	cards[data.userId] = card
	Ui.text({ Text = data.name .. " WANTS TO TRADE", Font = Ui.BOLD, TextSize = 16, Position = UDim2.fromOffset(16, 10), Size = UDim2.new(1, -32, 0, 22), TextTruncate = Enum.TextTruncate.AtEnd, ZIndex = 86, Parent = card })
	local timer = Ui.text({ Text = "", Font = Ui.SEMI, TextSize = 12, TextColor3 = Ui.DIM, Position = UDim2.fromOffset(16, 34), Size = UDim2.new(1, -32, 0, 16), ZIndex = 86, Parent = card })
	local function close()
		cards[data.userId] = nil
		card:Destroy()
	end
	Ui.button({ Text = "ACCEPT", Color = Ui.GREEN, Position = UDim2.fromOffset(16, 54), Size = UDim2.fromOffset(200, 34), TextSize = 15, ZIndex = 87, Parent = card }, function()
		local ok, err = request("tradeAccept", data.userId)
		if not ok and err then Screens.toast({ kind = "error", text = err }) end
		close()
	end)
	Ui.button({ Text = "DECLINE", Color = Ui.PANEL2, AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -16, 0, 54), Size = UDim2.fromOffset(200, 34), TextSize = 15, ZIndex = 87, Parent = card }, function()
		task.spawn(request, "tradeDecline", data.userId)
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

--------------------------------------------------------------------------- the trade window
--- One side of the trade: a header (with READY / CONFIRMED), up to 8 item tiles, the coins.
local function sideBox(p, x, title, color, side, mine)
	local box = Ui.panel({ Position = UDim2.new(x, x == 0 and 20 or 6, 0, 56), Size = UDim2.new(0.5, -26, 0, 300), Color = Color3.fromRGB(26, 20, 46), Trim = (side.confirm and Ui.GOLD) or (side.ready and Ui.GREEN) or color, ZIndex = 62, Parent = p })
	Ui.text({ Text = title, Font = Ui.PIXEL, TextSize = 17, TextColor3 = color, Position = UDim2.fromOffset(14, 8), Size = UDim2.new(1, -150, 0, 24), TextTruncate = Enum.TextTruncate.AtEnd, ZIndex = 63, Stroke = 2, Parent = box })
	local state = side.confirm and "CONFIRMED ✓" or (side.ready and "READY ✓" or "")
	Ui.text({ Text = state, Font = Ui.PIXEL, TextSize = 13, TextColor3 = side.confirm and Ui.GOLD or Ui.GREEN, AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -14, 0, 10), Size = UDim2.fromOffset(140, 20), TextXAlignment = Enum.TextXAlignment.Right, ZIndex = 63, Parent = box })
	local grid = Ui.new("Frame", { Position = UDim2.fromOffset(12, 38), Size = UDim2.new(1, -24, 0, 232), BackgroundTransparency = 1, ZIndex = 63, Parent = box })
	Ui.new("UIGridLayout", { CellSize = UDim2.fromOffset(92, 112), CellPadding = UDim2.fromOffset(6, 6), Parent = grid })
	for i, id in side.items do
		local it = Cosmetics.BY_ID[id]
		if it then
			tile(grid, it, i, mine and function()
				task.spawn(request, "tradeItem", id, false)
			end or nil)
		end
	end
	if #side.items == 0 then
		Ui.text({ Text = mine and "TAP YOUR THINGS BELOW TO ADD THEM" or "NOTHING YET", Font = Ui.BOLD, TextSize = 13, TextColor3 = Ui.DIM, Size = UDim2.fromOffset(300, 24), ZIndex = 64, Parent = grid })
	end
	Ui.text({ Text = "+ " .. Ui.num(side.coins) .. " COINS", Font = Ui.PIXEL, TextSize = 15, TextColor3 = side.coins > 0 and Ui.GOLD or Ui.DIM, Position = UDim2.new(0, 14, 1, -28), Size = UDim2.fromOffset(220, 22), ZIndex = 63, Parent = box })
	if mine then
		local prof = getProfile()
		for i, d in { -1000, -100, 100, 1000 } do
			Ui.button({ Text = (d > 0 and "+" or "") .. d, Color = d > 0 and Ui.GOLD or Ui.PANEL2, TextColor = d > 0 and Ui.INK or Ui.WHITE, AnchorPoint = Vector2.new(1, 1), Position = UDim2.new(1, -12 - (4 - i) * 62, 1, -6), Size = UDim2.fromOffset(58, 28), TextSize = 12, ZIndex = 64, Parent = box }, function()
				local want = math.clamp(side.coins + d, 0, math.min(prof and prof.coins or 0, Config.TRADE.maxCoins))
				task.spawn(request, "tradeCoins", want)
			end)
		end
	end
end

--- The server sent the trade's state: (re)draws the whole window.
function TradeUi.update(v)
	view = v
	TradeUi.closePost()
	for id, c in cards do
		c:Destroy()
		cards[id] = nil
	end
	if win then win:Destroy() end
	win = Ui.new("TextButton", { Name = "Trade", Text = "", AutoButtonColor = false, Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.new(0, 0, 0), BackgroundTransparency = 0.4, ZIndex = 60, Parent = gui })
	local p = Ui.panel({ AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(980, 620), Color = Color3.fromRGB(14, 10, 28), Trim = CYAN, ZIndex = 61, Parent = win })
	Ui.new("UISizeConstraint", { MaxSize = Vector2.new(980, 620), Parent = p })
	Ui.text({ Text = "TRADING WITH " .. v.name, Font = Ui.PIXEL, TextSize = 24, TextColor3 = CYAN, Position = UDim2.fromOffset(22, 14), Size = UDim2.new(1, -60, 0, 34), TextTruncate = Enum.TextTruncate.AtEnd, ZIndex = 62, Stroke = 3, Parent = p })
	sideBox(p, 0, "YOU GIVE", PINK, v.me, true)
	sideBox(p, 0.5, "YOU GET", CYAN, v.them, false)
	-- your tradable things (not already offered)
	local prof = getProfile()
	Ui.text({ Text = "YOUR THINGS  (FREE, VIP AND EARNED ONES CAN'T BE TRADED)", Font = Ui.BOLD, TextSize = 12, TextColor3 = Ui.DIM, Position = UDim2.fromOffset(22, 362), Size = UDim2.new(1, -44, 0, 18), ZIndex = 62, Parent = p })
	local strip = Ui.new("ScrollingFrame", { Position = UDim2.fromOffset(20, 382), Size = UDim2.new(1, -40, 0, 128), BackgroundTransparency = 1, BorderSizePixel = 0, ScrollBarThickness = 5, ScrollingDirection = Enum.ScrollingDirection.X,
		CanvasSize = UDim2.new(), AutomaticCanvasSize = Enum.AutomaticSize.X, ZIndex = 62, Parent = p }, { Ui.new("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, Padding = UDim.new(0, 6) }) })
	local n = 0
	for _, it in Cosmetics.ITEMS do
		if prof and prof.owned[it.id] and Cosmetics.tradable(it) and not table.find(v.me.items, it.id) then
			n += 1
			tile(strip, it, n, function()
				local ok, err = request("tradeItem", it.id, true)
				if not ok and err then Screens.toast({ kind = "error", text = err }) end
			end)
		end
	end
	if n == 0 then
		Ui.text({ Text = "NOTHING TRADABLE YET - BUY THINGS WITH COINS OR WIN THEM ON THE BATTLE PASS", Font = Ui.BOLD, TextSize = 13, TextColor3 = Ui.DIM, Size = UDim2.fromOffset(700, 40), ZIndex = 63, Parent = strip })
	end
	-- the status line and the buttons
	local status, scol = "ADD WHAT YOU WANT TO GIVE, THEN PRESS READY.", Ui.DIM
	local both = v.me.ready and v.them.ready
	if v.changed then
		status, scol = "THEY CHANGED THEIR OFFER - CHECK IT BEFORE YOU'RE READY!", Ui.RED
	elseif both and v.wait and v.wait > 0 then
		status, scol = "BOTH READY - CHECK EVERYTHING ONE LAST TIME...", Ui.GOLD
	elseif both then
		status, scol = v.me.confirm and "WAITING FOR THEM TO CONFIRM..." or "PRESS CONFIRM TO SWAP.", Ui.GREEN
	elseif v.me.ready then
		status = "WAITING FOR THEM TO BE READY..."
	end
	Ui.text({ Text = status, Font = Ui.BOLD, TextSize = 15, TextColor3 = scol, Position = UDim2.fromOffset(22, 524), Size = UDim2.new(1, -560, 0, 22), TextWrapped = true, ZIndex = 62, Parent = p })
	Ui.button({ Text = "CANCEL", Color = Ui.RED, AnchorPoint = Vector2.new(1, 1), Position = UDim2.new(1, -20, 1, -18), Size = UDim2.fromOffset(150, 50), TextSize = 16, ZIndex = 63, Parent = p }, function()
		task.spawn(request, "tradeCancel")
	end)
	local canConfirm = both and (v.wait or 0) <= 0 and not v.me.confirm
	Ui.button({ Text = v.me.confirm and "CONFIRMED" or "CONFIRM", Color = canConfirm and Ui.GOLD or Ui.PANEL2, TextColor = canConfirm and Ui.INK or Ui.DIM, AnchorPoint = Vector2.new(1, 1), Position = UDim2.new(1, -182, 1, -18), Size = UDim2.fromOffset(160, 50), TextSize = 16, ZIndex = 63, Parent = p }, function()
		if not canConfirm then return end
		local ok, err = request("tradeConfirm")
		if not ok and err then Screens.toast({ kind = "error", text = err }) end
	end)
	Ui.button({ Text = v.me.ready and "NOT READY" or "READY", Color = v.me.ready and Ui.PANEL2 or Ui.GREEN, AnchorPoint = Vector2.new(1, 1), Position = UDim2.new(1, -354, 1, -18), Size = UDim2.fromOffset(160, 50), TextSize = 16, ZIndex = 63, Parent = p }, function()
		task.spawn(request, "tradeReady", not v.me.ready)
	end)
	if v.changed and sfx then sfx("warn") end
end

--- The trade went through: close the window, say what changed hands.
function TradeUi.done(data)
	if win then win:Destroy() end
	win, view = nil, nil
	local got = #(data.got or {})
	local txt = "DEAL WITH " .. data.name .. "!  GOT " .. got .. (got == 1 and " THING" or " THINGS")
	if (data.gotCoins or 0) > 0 then txt ..= " + " .. Ui.num(data.gotCoins) .. " COINS" end
	Screens.toast({ kind = "unlock", text = txt })
	if sfx then sfx("buy") end
end

--- The trade was called off (cancelled, someone left, something no longer owned).
function TradeUi.closed(data)
	if win then win:Destroy() end
	win, view = nil, nil
	Screens.toast({ kind = "error", text = (data and data.reason) or "TRADE CANCELLED" })
end

--- Leaving the city (a match starts): the post panel closes (the server calls the trade off itself).
function TradeUi.setLobby(on)
	if not on then TradeUi.closePost() end
end

return TradeUi
