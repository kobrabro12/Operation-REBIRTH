-- Playing together (Shared/Extras PARTY): PARTIES (invite anyone in the server, up to 4; the leader's queue or boss
-- fight takes everyone along), the FRIENDS BONUS (+20% coins in a match with a party member or a Roblox friend),
-- and EMOTES (a bubble over your head that everyone in your match / the city sees).

local Players = game:GetService("Players")
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Rebirth")
local Cosmetics = require(Shared.Cosmetics)
local Extras = require(Shared.Extras)
local PlayerData = require(script.Parent.Parent.PlayerData)

local Social = {}
local ctx = nil
local P = Extras.PARTY

local partyOf = {} -- [player] = party { leader, members = { player } }
local invites = {} -- [target player] = { [from player] = expires (os.clock) }
local friendCache = {} -- [player] = { [userId] = bool }
local lastEmote = {} -- [player] = os.clock()

--- Is `other` a Roblox friend of `player`? (asked once per pair per server)
local function isFriend(player, other)
	friendCache[player] = friendCache[player] or {}
	local c = friendCache[player]
	if c[other.UserId] == nil then
		local ok, yes = pcall(function() return player:IsFriendsWith(other.UserId) end)
		c[other.UserId] = ok and yes == true
	end
	return c[other.UserId]
end
Social.isFriend = isFriend

--- Tells every member who's in their party (or that they're in none).
local function sendParty(party, extra)
	for _, p in party.members do
		local list = {}
		for _, q in party.members do
			table.insert(list, { userId = q.UserId, name = q.DisplayName, leader = q == party.leader })
		end
		ctx.state(p, "party", { members = list })
	end
	for _, p in extra or {} do
		ctx.state(p, "party", { members = {} })
	end
end

--- Takes a player out of their party (the next member leads if they led; a party of one ends).
local function leaveParty(player)
	local party = partyOf[player]
	if not party then return end
	partyOf[player] = nil
	table.remove(party.members, table.find(party.members, player))
	if party.leader == player then party.leader = party.members[1] end
	if #party.members <= 1 then
		for _, p in party.members do partyOf[p] = nil end
		sendParty(party, { player, party.members[1] })
		return
	end
	sendParty(party, { player })
end

--- The other members of a player's party.
function Social.mates(player)
	local party = partyOf[player]
	local out = {}
	if party then
		for _, p in party.members do
			if p ~= player then table.insert(out, p) end
		end
	end
	return out
end
--- Is this player leading a party?
function Social.leads(player)
	return partyOf[player] ~= nil and partyOf[player].leader == player
end

--- In this match, is there a party member or a Roblox friend with you? (the FRIENDS BONUS; partyWins)
function Social.friendIn(player, m)
	local party = partyOf[player]
	local mate, friend = false, false
	for _, p in ctx.playersIn(m) do
		if p ~= player then
			if party and table.find(party.members, p) then mate = true end
			if isFriend(player, p) then friend = true end
		end
	end
	return mate or friend, mate
end

--- The leader stepped into a queue: their party (those in the city) comes along onto the same gate.
function Social.onQueue(player, padId)
	if not Social.leads(player) then return end
	for _, p in Social.mates(player) do
		local s = ctx.session[p]
		if s and s.where == "lobby" and s.queue ~= padId then ctx.joinQueue(p, padId, true) end
	end
end
--- The leader opened a boss fight: their party joins it.
function Social.onBossHost(player, roomId)
	if not Social.leads(player) then return end
	for _, p in Social.mates(player) do
		local s = ctx.session[p]
		if s and s.where == "lobby" then ctx.joinBossRoom(p, roomId) end
	end
end

function Social.init(c)
	ctx = c
	local H = ctx.handlers
	-- everyone else in the server, for the PARTY menu
	H.partyPlayers = function(player)
		local out = {}
		for _, p in Players:GetPlayers() do
			if p ~= player then
				table.insert(out, { userId = p.UserId, name = p.DisplayName, friend = isFriend(player, p), inParty = partyOf[p] ~= nil and partyOf[p] == partyOf[player] })
			end
		end
		table.sort(out, function(a, b)
			if a.friend ~= b.friend then return a.friend end
			return a.name < b.name
		end)
		return out
	end
	H.partyInvite = function(player, userId)
		local target = Players:GetPlayerByUserId(tonumber(userId) or 0)
		if not target or target == player then return false, "NOT HERE" end
		local party = partyOf[player]
		if party and #party.members >= P.max then return false, "PARTY FULL" end
		if party and partyOf[target] == party then return false, "ALREADY IN" end
		invites[target] = invites[target] or {}
		invites[target][player] = os.clock() + P.inviteSeconds
		ctx.state(target, "partyInvite", { userId = player.UserId, name = player.DisplayName, seconds = P.inviteSeconds })
		return true
	end
	H.partyAccept = function(player, userId)
		local from = Players:GetPlayerByUserId(tonumber(userId) or 0)
		local inv = invites[player]
		if not from or not inv or not inv[from] or inv[from] < os.clock() then return false, "INVITE EXPIRED" end
		inv[from] = nil
		local party = partyOf[from]
		if not party then
			party = { leader = from, members = { from } }
			partyOf[from] = party
		end
		if #party.members >= P.max then return false, "PARTY FULL" end
		if partyOf[player] ~= party then
			leaveParty(player)
			table.insert(party.members, player)
			partyOf[player] = party
		end
		sendParty(party)
		ctx.toast(from, { kind = "unlock", text = player.DisplayName .. " JOINED YOUR PARTY" })
		return true
	end
	H.partyDecline = function(player, userId)
		local from = Players:GetPlayerByUserId(tonumber(userId) or 0)
		if from and invites[player] then invites[player][from] = nil end
		return true
	end
	H.partyLeave = function(player)
		leaveParty(player)
		return true
	end
	-- an emote: everyone in your match (or the city) sees it over your head
	H.emote = function(player, itemId)
		local d, s = PlayerData.get(player), ctx.session[player]
		local it = Cosmetics.BY_ID[itemId]
		if not d or not s or not s.fighter or not s.match or not it or it.kind ~= "emote" then return false end
		if not (it.get == "free" or d.owned[itemId]) then return false, "LOCKED" end
		if os.clock() - (lastEmote[player] or 0) < Extras.EMOTE_COOLDOWN then return false end
		lastEmote[player] = os.clock()
		s.match:event({ k = "emote", slot = s.fighter.slot, id = itemId })
		d.stats.emotes = (d.stats.emotes or 0) + 1
		return true
	end
end

--- A player left the server: out of their party, invites and caches dropped.
function Social.onLeave(player)
	leaveParty(player)
	invites[player] = nil
	for _, inv in invites do inv[player] = nil end
	friendCache[player] = nil
	lastEmote[player] = nil
end

return Social
