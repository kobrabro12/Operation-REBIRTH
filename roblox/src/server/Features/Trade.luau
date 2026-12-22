-- The TRADING POST (NEON ALLEY): two players in the city swap cosmetics and coins.
-- How a trade goes: one sends a request (from the TRADING POST), the other accepts, and both get the trade window.
-- Each side adds things it owns (Cosmetics.tradable: coin and battle pass items) and coins. Any change takes both
-- players off READY. When both are READY, CONFIRM unlocks after Config.TRADE.confirmSeconds; when both confirm, the
-- server checks everything again and swaps it in one go (nothing in between can yield), then saves both.
-- Players whose Roblox policy doesn't allow trading paid items (PolicyService IsPaidItemTradingAllowed) can't trade.
-- The player's screen for it is client/TradeUi.luau.

local Players = game:GetService("Players")
local PolicyService = game:GetService("PolicyService")
local RunService = game:GetService("RunService")
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Rebirth")
local Config = require(Shared.Config)
local Cosmetics = require(Shared.Cosmetics)
local PlayerData = require(script.Parent.Parent.PlayerData)

local Trade = {}
local ctx = nil
local T = Config.TRADE

local requests = {} -- [target player] = { [from player] = expires (os.clock) }
local tradeOf = {} -- [player] = the trade they're in
local lastRequest = {} -- [player] = os.clock() of their last request
local policyCache = {} -- [player] = may trade (bool)
local tradeN = 0

--- May this player trade? (Roblox's policy for their account and country; asked once, Studio always yes)
local function allowed(player)
	if policyCache[player] == nil then
		if RunService:IsStudio() then
			policyCache[player] = true
		else
			local ok, info = pcall(function() return PolicyService:GetPolicyInfoForPlayerAsync(player) end)
			policyCache[player] = ok and type(info) == "table" and info.IsPaidItemTradingAllowed == true
		end
	end
	return policyCache[player]
end

--- Is the player free to trade: in the city (not a match or menu screen) and not already trading?
local function free(player)
	local s = ctx.session[player]
	return s ~= nil and s.where == "lobby" and tradeOf[player] == nil and PlayerData.get(player) ~= nil
end

--- The other player in a trade.
local function other(t, player)
	return t.a == player and t.b or t.a
end

--- What one player's window shows: their side, the other side, who's ready, how long until CONFIRM unlocks.
local function viewFor(t, player)
	local them = other(t, player)
	local function side(p)
		local o = t.offer[p]
		return { items = table.clone(o.items), coins = o.coins, ready = t.ready[p] == true, confirm = t.confirm[p] == true }
	end
	local wait = nil
	if t.readyAt then wait = math.max(0, T.confirmSeconds - (os.clock() - t.readyAt)) end
	return { id = t.id, me = side(player), them = side(them), name = them.DisplayName, userId = them.UserId, wait = wait, changed = t.changedBy == them and t.changedT and os.clock() - t.changedT < 4 }
end

--- Sends both players their view of the trade.
local function push(t)
	ctx.state(t.a, "trade", viewFor(t, t.a))
	ctx.state(t.b, "trade", viewFor(t, t.b))
end

--- Ends a trade without swapping anything; both windows close with `reason`.
local function cancel(t, reason)
	if t.over then return end
	t.over = true
	for _, p in { t.a, t.b } do
		if tradeOf[p] == t then tradeOf[p] = nil end
		if p.Parent then ctx.state(p, "tradeClosed", { reason = reason or "TRADE CANCELLED" }) end
	end
end

--- Somebody changed their offer: nobody is ready any more (so a swap can't sneak past a READY).
local function changed(t, by)
	t.ready, t.confirm, t.readyAt = {}, {}, nil
	t.changedBy, t.changedT = by, os.clock()
end

--- Takes an item off whatever the player has equipped (back to the default) - they're giving it away.
local function unequip(d, it)
	if it.kind == "costume" then
		if d.equip.costume[it.fighter] == it.id then d.equip.costume[it.fighter] = Cosmetics.DEFAULT_EQUIP.costume[it.fighter] end
	elseif d.equip[it.kind] == it.id then
		d.equip[it.kind] = Cosmetics.DEFAULT_EQUIP[it.kind]
	end
end

--- Checks one side can still give what it offered and the other can take it. Returns nil or the reason it can't.
local function problem(t, giver, taker)
	local dg, dt = PlayerData.get(giver), PlayerData.get(taker)
	if not dg or not dt then return "SOMEONE LEFT" end
	local o = t.offer[giver]
	if o.coins < 0 or o.coins > dg.coins or o.coins > T.maxCoins then return giver.DisplayName .. " DOESN'T HAVE THOSE COINS" end
	for _, id in o.items do
		local it = Cosmetics.BY_ID[id]
		if not it or not Cosmetics.tradable(it) or dg.owned[id] ~= true then return giver.DisplayName .. " NO LONGER HAS " .. (it and it.name or "THAT") end
		if dt.owned[id] == true then return taker.DisplayName .. " ALREADY HAS " .. it.name end
	end
	return nil
end

--- Both confirmed: check everything once more, then swap items and coins both ways at once and save both players.
local function execute(t)
	for _, p in { t.a, t.b } do
		local s = ctx.session[p]
		if not s or s.where ~= "lobby" then return cancel(t, "SOMEONE LEFT THE CITY") end
	end
	local why = problem(t, t.a, t.b) or problem(t, t.b, t.a)
	if why then return cancel(t, why) end
	local da, db = PlayerData.get(t.a), PlayerData.get(t.b)
	local oa, ob = t.offer[t.a], t.offer[t.b]
	-- (no yields from here to the end of the swap)
	for _, pair in { { da, db, oa }, { db, da, ob } } do
		local from, to, o = pair[1], pair[2], pair[3]
		for _, id in o.items do
			from.owned[id] = nil
			unequip(from, Cosmetics.BY_ID[id])
			to.owned[id] = true
		end
		from.coins -= o.coins
		to.coins += o.coins
	end
	da.trades = (da.trades or 0) + 1
	db.trades = (db.trades or 0) + 1
	t.over = true
	tradeOf[t.a], tradeOf[t.b] = nil, nil
	-- tell them, refresh their looks in the city, save
	for _, p in { t.a, t.b } do
		local got, gave = t.offer[other(t, p)], t.offer[p]
		ctx.state(p, "tradeDone", { name = other(t, p).DisplayName, got = got.items, gotCoins = got.coins, gave = gave.items, gaveCoins = gave.coins })
		ctx.awardBadge(p, "FIRST_TRADE")
		-- (re-enter the city so a costume given away comes off - standing where they stood)
		local s = ctx.session[p]
		local x, y = s.fighter and s.fighter.x, s.fighter and s.fighter.y
		ctx.enterLobby(p)
		if x and s.fighter then s.fighter:placeAt(x, y) end
	end
	print(string.format("[REBIRTH] trade %s: %s (%d) gave %d items + %d coins, %s (%d) gave %d items + %d coins", t.id, t.a.Name, t.a.UserId, #oa.items, oa.coins, t.b.Name, t.b.UserId, #ob.items, ob.coins))
	task.spawn(PlayerData.save, t.a)
	task.spawn(PlayerData.save, t.b)
end

function Trade.init(c)
	ctx = c
	local H = ctx.handlers
	-- everyone else in the server, for the TRADING POST's list (who's busy, who can't trade)
	H.tradePlayers = function(player)
		local out = {}
		for _, p in Players:GetPlayers() do
			if p ~= player then
				local s = ctx.session[p]
				table.insert(out, { userId = p.UserId, name = p.DisplayName, busy = tradeOf[p] ~= nil or not s or s.where ~= "lobby" })
			end
		end
		table.sort(out, function(a, b) return a.name < b.name end)
		return { players = out, allowed = allowed(player) }
	end
	H.tradeRequest = function(player, userId)
		local target = Players:GetPlayerByUserId(tonumber(userId) or 0)
		if not target or target == player then return false, "NOT HERE" end
		if not allowed(player) then return false, "TRADING ISN'T AVAILABLE FOR YOUR ACCOUNT" end
		if os.clock() - (lastRequest[player] or 0) < T.cooldown then return false, "WAIT A MOMENT" end
		if not free(player) then return false, "FINISH YOUR TRADE FIRST" end
		if not free(target) then return false, "THEY'RE BUSY" end
		if not allowed(target) then return false, "THEY CAN'T TRADE" end
		lastRequest[player] = os.clock()
		requests[target] = requests[target] or {}
		requests[target][player] = os.clock() + T.requestSeconds
		ctx.state(target, "tradeRequest", { userId = player.UserId, name = player.DisplayName, seconds = T.requestSeconds })
		return true
	end
	H.tradeAccept = function(player, userId)
		local from = Players:GetPlayerByUserId(tonumber(userId) or 0)
		local inv = requests[player]
		if not from or not inv or not inv[from] or inv[from] < os.clock() then return false, "REQUEST EXPIRED" end
		inv[from] = nil
		if not free(player) or not free(from) then return false, "SOMEONE'S BUSY" end
		if not allowed(player) then return false, "TRADING ISN'T AVAILABLE FOR YOUR ACCOUNT" end
		tradeN += 1
		local t = { id = "t" .. tradeN, a = from, b = player, offer = {}, ready = {}, confirm = {} }
		t.offer[from] = { items = {}, coins = 0 }
		t.offer[player] = { items = {}, coins = 0 }
		tradeOf[from], tradeOf[player] = t, t
		push(t)
		return true
	end
	H.tradeDecline = function(player, userId)
		local from = Players:GetPlayerByUserId(tonumber(userId) or 0)
		if from and requests[player] then
			requests[player][from] = nil
			ctx.toast(from, { kind = "error", text = player.DisplayName .. " SAID NO THANKS" })
		end
		return true
	end
	-- add (on = true) or take back an item
	H.tradeItem = function(player, itemId, on)
		local t = tradeOf[player]
		local d = PlayerData.get(player)
		local it = Cosmetics.BY_ID[itemId]
		if not t or t.over or not d or not it then return false end
		local o = t.offer[player]
		local i = table.find(o.items, itemId)
		if on then
			if i then return true end
			if not Cosmetics.tradable(it) then return false, "CAN'T BE TRADED" end
			if d.owned[itemId] ~= true then return false, "YOU DON'T OWN THAT" end
			if #o.items >= T.maxItems then return false, "THAT'S THE MOST ITEMS" end
			local dt = PlayerData.get(other(t, player))
			if dt and dt.owned[itemId] == true then return false, "THEY ALREADY HAVE IT" end
			table.insert(o.items, itemId)
		elseif i then
			table.remove(o.items, i)
		else
			return true
		end
		changed(t, player)
		push(t)
		return true
	end
	H.tradeCoins = function(player, n)
		local t = tradeOf[player]
		local d = PlayerData.get(player)
		if not t or t.over or not d or type(n) ~= "number" or n ~= n then return false end
		n = math.clamp(math.floor(n), 0, math.min(d.coins, T.maxCoins))
		if t.offer[player].coins == n then return true end
		t.offer[player].coins = n
		changed(t, player)
		push(t)
		return true, n
	end
	H.tradeReady = function(player, on)
		local t = tradeOf[player]
		if not t or t.over then return false end
		t.ready[player] = on == true
		t.confirm = {}
		if t.ready[t.a] and t.ready[t.b] then
			t.readyAt = os.clock()
			-- CONFIRM unlocks after the wait: tell both screens when it does
			local at = t.readyAt
			task.delay(T.confirmSeconds + 0.05, function()
				if not t.over and t.readyAt == at then push(t) end
			end)
		else
			t.readyAt = nil
		end
		push(t)
		return true
	end
	H.tradeConfirm = function(player)
		local t = tradeOf[player]
		if not t or t.over then return false end
		if not (t.ready[t.a] and t.ready[t.b]) or not t.readyAt then return false, "BOTH OF YOU NEED TO BE READY" end
		if os.clock() - t.readyAt < T.confirmSeconds then return false, "WAIT A SECOND" end
		t.confirm[player] = true
		if t.confirm[t.a] and t.confirm[t.b] then
			execute(t)
		else
			push(t)
		end
		return true
	end
	H.tradeCancel = function(player)
		local t = tradeOf[player]
		if t then cancel(t, player.DisplayName .. " CANCELLED THE TRADE") end
		return true
	end
end

--- Every half second: trades whose players went into a match (or a menu screen) are called off, old requests dropped.
function Trade.step()
	local seen = {}
	for p, t in tradeOf do
		if not seen[t] then
			seen[t] = true
			for _, q in { t.a, t.b } do
				local s = ctx.session[q]
				if not s or s.where ~= "lobby" or not q.Parent then
					cancel(t, q.DisplayName .. " LEFT THE CITY")
					break
				end
			end
		end
		local _ = p
	end
	local now = os.clock()
	for target, inv in requests do
		for from, exp in inv do
			if exp < now then inv[from] = nil end
		end
		if next(inv) == nil then requests[target] = nil end
	end
end

--- A player left the server: their trade is called off, their requests dropped.
function Trade.onLeave(player)
	local t = tradeOf[player]
	if t then cancel(t, player.DisplayName .. " LEFT") end
	requests[player] = nil
	for _, inv in requests do inv[player] = nil end
	lastRequest[player], policyCache[player] = nil, nil
end

return Trade
