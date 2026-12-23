-- Operation REBIRTH (Roblox) - the server: the lobby, the queues, the matches, rewards, the battle pass,
-- the locker, purchases and badges. Every fight runs here (60 steps a second); the players' screens only draw.

local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local HttpService = game:GetService("HttpService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local MarketplaceService = game:GetService("MarketplaceService")
local BadgeService = game:GetService("BadgeService")

local Shared = ReplicatedStorage:WaitForChild("Rebirth")
local Config = require(Shared.Config)
local Cosmetics = require(Shared.Cosmetics)
local FIGHTERS = require(Shared.Generated.Fighters)
local Match = require(Shared.Sim.Match)
local Controller = require(Shared.Sim.Controller)
local Cpu = require(Shared.Sim.Cpu)
local Stages = require(Shared.Stages)
local StoryLogic = require(Shared.StoryLogic)
local StoryRules = require(Shared.Sim.StoryRules)
local Story = StoryLogic.data
local Boss = require(Shared.Sim.Boss)
local Extras = require(Shared.Extras)
local PlayerData = require(script.Parent.PlayerData)
-- what keeps players coming back (login streak, mastery, titles, packs) and playing together (parties, emotes)
local Progress = require(script.Parent.Features.Progress)
local Social = require(script.Parent.Features.Social)
local ClassicMode = require(script.Parent.Features.Classic)
local Trade = require(script.Parent.Features.Trade)
local Backrooms = require(script.Parent.Features.Backrooms)

Players.CharacterAutoLoads = false -- the game is 2D: nobody needs a 3D avatar

---------------------------------------------------------------------------- network
local Net = Instance.new("Folder")
Net.Name = "Net"
local function remote(class, name)
	local r = Instance.new(class)
	r.Name = name
	r.Parent = Net
	return r
end
local InputRemote = remote("UnreliableRemoteEvent", "Input") -- player -> server: stick + buttons, every frame
local SnapRemote = remote("UnreliableRemoteEvent", "Snap") -- server -> player: what to draw
local SnapBigRemote = remote("RemoteEvent", "SnapBig") -- (the same, when a picture is too big for an unreliable message: ~900 bytes)
local EventRemote = remote("RemoteEvent", "Events") -- server -> player: hits, KOs, sounds (never dropped)
local StateRemote = remote("RemoteEvent", "State") -- server -> player: screens, profile, results, toasts
local RequestRemote = remote("RemoteFunction", "Request") -- player -> server: equip, buy, claim, ...
Net.Parent = Shared

---------------------------------------------------------------------------- helpers
local session = {} -- [player] = { where = "lobby" | "match" | "results", fighter, ctrl, match, padId, padT, queue }
local lobby = Match.new({ lobby = true, stage = Config.LOBBY_STAGE, mode = "lobby" })
local matches = {} -- running matches
local queues = {} -- [padId] = { players = {}, since = os.clock() }
for _, pad in Config.PADS do
	queues[pad.id] = { players = {}, since = 0 }
end
local lobbyBots = {}

local function hasPass(player, key)
	local id = Config.GAMEPASS[key]
	local d = PlayerData.get(player)
	if key == "VIP" and d and d.vipStudio then return true end
	if key == "PREMIUM_PASS" and d and d.premium then return true end
	if d and d.studioPasses and d.studioPasses[key] then return true end
	if id == 0 then return false end
	local ok, owns = pcall(function()
		return MarketplaceService:UserOwnsGamePassAsync(player.UserId, id)
	end)
	return ok and owns
end
local vipCache = {}
local function isVip(player)
	if vipCache[player] == nil then vipCache[player] = hasPass(player, "VIP") end
	return vipCache[player]
end
-- the boosters (2x coins, 2x XP): asked once per player per server, set when bought
local boostCache = {}
--- Does this player own the booster pass `key` ("COINS2X" / "XP2X")? Cached per server.
local function hasBoost(player, key)
	local d = PlayerData.get(player)
	if key == "XP2X" and d and (d.xpBoostUntil or 0) > os.time() then return true end -- (a day of it in the STARTER PACK)
	boostCache[player] = boostCache[player] or {}
	if boostCache[player][key] == nil then boostCache[player][key] = hasPass(player, key) end
	return boostCache[player][key]
end

local function tierOf(xp)
	return math.min(Config.SEASON.tiers, math.floor(xp / Config.SEASON.xpPerTier))
end

-- can this player use this item?
local function owns(player, itemId)
	local it = Cosmetics.BY_ID[itemId]
	local d = PlayerData.get(player)
	if not it or not d then return false end
	if it.get == "free" then return true end
	if it.get.vip then return isVip(player) end
	return d.owned[itemId] == true
end

local function awardBadge(player, key)
	local d = PlayerData.get(player)
	if not key or not d or d.badges[key] then return end
	d.badges[key] = true
	StateRemote:FireClient(player, "toast", { kind = "badge", key = key })
	local id = Config.BADGES[key]
	if id and id ~= 0 then
		pcall(function()
			BadgeService:AwardBadge(player.UserId, id)
		end)
	end
end

-- what the player's screen needs about them (sent after every change)
local function profileFor(player)
	local d = PlayerData.get(player)
	if not d then return nil end
	PlayerData.refreshChallenges(player)
	local daily, weekly = PlayerData.activeChallenges()
	local function chList(list)
		local out = {}
		for _, c in list do
			table.insert(out, { id = c.id, text = c.text, goal = c.goal, xp = c.xp, prog = math.min(c.goal, d.ch.prog[c.id] or 0), done = d.ch.done[c.id] == true })
		end
		return out
	end
	local ownedList = {}
	for _, it in Cosmetics.ITEMS do
		if owns(player, it.id) then ownedList[it.id] = true end
	end
	return {
		coins = d.coins,
		xp = d.xp,
		tier = tierOf(d.xp),
		premium = hasPass(player, "PREMIUM_PASS"),
		vip = isVip(player),
		coins2x = hasBoost(player, "COINS2X"),
		xp2x = hasBoost(player, "XP2X"),
		owned = ownedList,
		secrets = table.clone(d.secrets or {}),
		equip = d.equip,
		stats = d.stats,
		claimed = d.claimed,
		daily = chList(daily),
		weekly = chList(weekly),
		dayEnds = (Cosmetics.dayNumber() + 1) * 86400,
		weekEnds = (Cosmetics.weekNumber() + 1) * 7 * 86400 - 3 * 86400,
		passIds = Config.GAMEPASS,
		productIds = Config.PRODUCTS,
		studio = RunService:IsStudio(),
		extras = Progress.profile(player),
	}
end
local function sendProfile(player)
	local p = profileFor(player)
	if p then StateRemote:FireClient(player, "profile", p) end
end

local function cosmeticsOf(player)
	local d = PlayerData.get(player)
	local e = d and d.equip or Cosmetics.DEFAULT_EQUIP
	local title = Cosmetics.BY_ID[e.title or ""]
	return { ko = e.ko, plate = e.plate, trail = e.trail, vip = player and isVip(player) or false,
		title = (title and title.id ~= "title-none") and { title.name, title.color or Color3.fromRGB(200, 200, 220) } or nil,
		gold = d and d.gold and d.gold[e.fighter] == true or nil }
end
local function lookFor(fighterId, costumeItemId)
	local it = Cosmetics.BY_ID[costumeItemId]
	return it and it.look or "default"
end

-- who's in a match, for the players' screens: names, fighters, costumes, colours, cosmetics
local function rosterOf(m)
	local list = {}
	for _, f in m.fighters do
		table.insert(list, {
			slot = f.slot, label = f.label, fighter = f.def.id, look = f.lookId, cpu = f.isCpu,
			plate = f.cosmetics.plate, trail = f.cosmetics.trail, ko = f.cosmetics.ko, vip = f.cosmetics.vip, userId = f.userId,
			scale = f.scale, tint = f.tint, invisible = f.invisible, ally = f.storyAlly,
			title = f.cosmetics.title, gold = f.cosmetics.gold,
		})
	end
	return list
end
local function playersIn(m)
	local out = {}
	for p, s in session do
		if s.match == m then table.insert(out, p) end
	end
	return out
end
local function broadcastRoster(m)
	local r = rosterOf(m)
	for _, p in playersIn(m) do
		StateRemote:FireClient(p, "roster", { roster = r, you = session[p].fighter and session[p].fighter.slot or 0, lobby = m.lobby, mode = m.mode, stage = m.stage.id })
	end
end

local function freeSlot(m)
	local used = {}
	for _, f in m.fighters do used[f.slot] = true end
	local s = 1
	while used[s] do s += 1 end
	return s
end

---------------------------------------------------------------------------- the HALL OF CHAMPIONS (most wins, all servers)
local hallStore = nil
pcall(function() hallStore = game:GetService("DataStoreService"):GetOrderedDataStore("RebirthWins_v1") end)
local hallCache, hallAt = {}, -1e9
--- The top 10 by wins from the ordered store (cached for a minute; empty where data stores aren't allowed, like Studio without API access).
local function hallTop()
	if os.clock() - hallAt < 60 or not hallStore then return hallCache end
	hallAt = os.clock()
	local ok, pages = pcall(function() return hallStore:GetSortedAsync(false, 10) end)
	if ok and pages then
		local list = {}
		for _, e in pages:GetCurrentPage() do
			local id = tonumber(e.key)
			local name = "Player"
			pcall(function() name = Players:GetNameFromUserIdAsync(id) end)
			table.insert(list, { id = id, name = name, wins = e.value })
		end
		hallCache = list
	end
	return hallCache
end
--- Records a player's total wins for the hall.
local function saveHallWins(player, wins)
	if not hallStore then return end
	pcall(function() hallStore:SetAsync(tostring(player.UserId), wins) end)
end

---------------------------------------------------------------------------- the lobby
local function enterLobby(player)
	local s = session[player]
	local d = PlayerData.get(player)
	if not s or not d then return end
	if s.fighter and s.match then s.match:removeFighter(s.fighter) end
	local fid = d.equip.fighter
	local def = FIGHTERS[fid] or FIGHTERS["soul-summoner"]
	local ctrl = Controller.new()
	local f = lobby:addFighter(def, ctrl, {
		slot = freeSlot(lobby), label = string.sub(player.DisplayName, 1, 14), stocks = 99,
		look = lookFor(fid, d.equip.costume[fid]), userId = player.UserId, cosmetics = cosmeticsOf(player),
	})
	s.where, s.fighter, s.ctrl, s.match, s.padId, s.padT = "lobby", f, ctrl, lobby, nil, 0
	StateRemote:FireClient(player, "screen", { name = "lobby" })
	broadcastRoster(lobby)
	sendProfile(player)
end

local function leaveQueue(player)
	for _, q in queues do
		local i = table.find(q.players, player)
		if i then table.remove(q.players, i) end
	end
	local s = session[player]
	if s then s.queue = nil end
end

local function queueInfo()
	local info = {}
	for id, q in queues do
		local wait = (#q.players > 0) and math.max(0, Config.QUEUE_WAIT - (os.clock() - q.since)) or 0
		info[id] = { n = #q.players, wait = math.ceil(wait) }
	end
	return info
end

---------------------------------------------------------------------------- matches
local function startMatch(padId, humans, stageId)
	local pad
	for _, p in Config.PADS do
		if p.id == padId then pad = p end
	end
	local m = Match.new({ stage = stageId or "sky-sanctum", mode = padId, stocks = Config.MATCH.stocks, seconds = Config.MATCH.seconds, items = Config.MATCH.items })
	local slot = 0
	for _, player in humans do
		local s, d = session[player], PlayerData.get(player)
		if s and d then
			slot += 1
			if s.fighter and s.match then s.match:removeFighter(s.fighter) end
			local fid = d.equip.fighter
			local def = FIGHTERS[fid] or FIGHTERS["soul-summoner"]
			local ctrl = Controller.new()
			local f = m:addFighter(def, ctrl, {
				slot = slot, label = string.sub(player.DisplayName, 1, 14), stocks = Config.MATCH.stocks,
				look = lookFor(fid, d.equip.costume[fid]), userId = player.UserId, cosmetics = cosmeticsOf(player),
			})
			s.where, s.fighter, s.ctrl, s.match, s.queue = "match", f, ctrl, m, nil
		end
	end
	if slot == 0 then return end
	-- CPUs fill the empty slots
	local want = pad and pad.players or 2
	if padId == "cpu" then want = 2 end
	local fighterIds = {}
	for id in FIGHTERS do table.insert(fighterIds, id) end
	table.sort(fighterIds)
	while slot < want do
		slot += 1
		local fid = fighterIds[m.rng:NextInteger(1, #fighterIds)]
		local def = FIGHTERS[fid]
		local ctrl = Controller.new()
		local looks = def.looks
		local f = m:addFighter(def, ctrl, {
			slot = slot, label = "CPU", isCpu = true, stocks = Config.MATCH.stocks,
			look = looks[m.rng:NextInteger(1, #looks)].id, cosmetics = { ko = "ko-burst", plate = "plate-basic", trail = "trail-none" },
		})
		local cpu = Cpu.new(m, ctrl, Config.MATCH.cpuLevel)
		cpu.fighter = f
		f.cpu = cpu
	end
	table.insert(matches, m)
	for _, p in playersIn(m) do
		StateRemote:FireClient(p, "screen", { name = "match", mode = padId })
	end
	broadcastRoster(m)
	broadcastRoster(lobby)
end

---------------------------------------------------------------------------- the stage vote before every match
local handlers = {} -- the menus' requests (more of them further down)
local votes = {} -- open ballots: { pad, players, options, picks = { [player] = stageId }, ends }

--- How many votes each stage on a ballot has, for the players' screens.
local function tally(v)
	local counts = {}
	for _, id in v.options do counts[id] = 0 end
	for _, id in v.picks do counts[id] = (counts[id] or 0) + 1 end
	return counts
end

--- Opens a stage vote for a group about to play on `padId`: three random stages, Config.VOTE_SECONDS to pick.
local function beginVote(padId, group)
	local pool = table.clone(Stages.MATCH)
	local options = {}
	for _ = 1, math.min(Config.VOTE_CHOICES, #pool) do
		table.insert(options, table.remove(pool, math.random(1, #pool)))
	end
	local v = { pad = padId, players = group, options = options, picks = {}, ends = os.clock() + Config.VOTE_SECONDS }
	table.insert(votes, v)
	local list = {}
	for _, id in options do table.insert(list, { id = id, name = Stages.LIST[id].name }) end
	for _, p in group do
		local s = session[p]
		if s then
			s.where, s.vote = "voting", v
			StateRemote:FireClient(p, "vote", { options = list, seconds = Config.VOTE_SECONDS, mode = padId })
		end
	end
end

--- Closes ballots that are done (time's up, or everyone voted) and starts their matches on the winning stage.
local function updateVotes()
	for i = #votes, 1, -1 do
		local v = votes[i]
		local here = {}
		for _, p in v.players do
			local s = session[p]
			if s and s.where == "voting" and s.vote == v then table.insert(here, p) end
		end
		local voted = 0
		for p in v.picks do
			if table.find(here, p) then voted += 1 end
		end
		if #here == 0 then
			table.remove(votes, i)
		elseif os.clock() >= v.ends or voted >= #here then
			table.remove(votes, i)
			local counts = tally(v)
			local best, top = -1, {}
			for _, id in v.options do
				if counts[id] > best then best, top = counts[id], { id } elseif counts[id] == best then table.insert(top, id) end
			end
			local stageId = top[math.random(1, #top)] -- (a tie, or nobody voted: one of the leaders at random)
			for _, p in here do
				session[p].vote = nil
				StateRemote:FireClient(p, "voteResult", { id = stageId, name = Stages.LIST[stageId].name })
			end
			task.delay(1.6, function()
				local still = {}
				for _, p in here do
					local s = session[p]
					if s and s.where == "voting" then table.insert(still, p) end
				end
				if #still > 0 then startMatch(v.pad, still, stageId) end
			end)
		end
	end
end

-- a vote for a stage on your ballot
handlers.vote = function(player, stageId)
	local s = session[player]
	local v = s and s.vote
	if not v or not table.find(v.options, stageId) then return false end
	v.picks[player] = stageId
	local counts = tally(v)
	for _, p in v.players do
		if session[p] and session[p].vote == v then StateRemote:FireClient(p, "voteTally", { counts = counts }) end
	end
	return true
end

local function updateQueues()
	for _, pad in Config.PADS do
		local q = queues[pad.id]
		-- players who left the lobby drop out of the queue
		for i = #q.players, 1, -1 do
			local s = session[q.players[i]]
			if not s or s.where ~= "lobby" or s.padId ~= pad.id then table.remove(q.players, i) end
		end
		if #q.players == 0 then q.since = 0 end
		local ready = #q.players >= pad.players or (#q.players > 0 and pad.id == "cpu")
		local waited = #q.players > 0 and (os.clock() - q.since) >= Config.QUEUE_WAIT
		if ready or waited then
			local group = {}
			for i = 1, math.min(pad.players, #q.players) do
				table.insert(group, q.players[i])
			end
			for _, p in group do
				leaveQueue(p)
			end
			beginVote(pad.id, group)
		end
	end
end

--- Puts a player in a gate's queue (`carry` = moved there by their party leader: stood on the gate too).
local function joinQueue(player, padId, carry)
	local s, q = session[player], queues[padId]
	if not s or not q or table.find(q.players, player) then return end
	leaveQueue(player)
	if #q.players == 0 then q.since = os.clock() end
	table.insert(q.players, player)
	s.queue = padId
	if carry and s.fighter then
		for _, pad in Config.PADS do
			if pad.id == padId then
				s.fighter:placeAt(pad.x + (math.random() - 0.5) * math.min(40, pad.w * 0.5), (pad.y or 0) - 30)
				s.fighter.invincible = 30
			end
		end
		s.padId, s.padT, s.carry = padId, Config.PAD_JOIN_FRAMES, 45 -- (a moment to land on it)
	end
	StateRemote:FireClient(player, "toast", { kind = "queue", pad = padId })
end

--- Drops a player through the grate into THE UNDERCITY. The first time: the UNDERDWELLER title, a badge, and
--- $@L'S STALL opens for them (its things can only be bought by someone who has been down there).
local function enterUndercity(player)
	local s, d = session[player], PlayerData.get(player)
	if not s or not d or not s.fighter then return end
	local A = Config.SECRET.arrive
	s.fighter:placeAt(A.x, A.y - 60)
	s.fighter.invincible = 60
	local first = not d.secrets.under
	d.secrets.under = true
	if first then
		Progress.give(player, "title-underdweller")
		awardBadge(player, "SECRET_UNDERCITY")
		PlayerData.save(player)
		sendProfile(player)
	end
	StateRemote:FireClient(player, "secret", { phase = "in", first = first })
end

--- Slips a player out of the world into THE BACKROOMS (LEVEL 0). The first time: the NOCLIPPED title and a badge.
local function enterBackrooms(player)
	local s, d = session[player], PlayerData.get(player)
	if not s or not d or not s.fighter then return end
	local A = Config.SECRET.backrooms
	s.fighter:placeAt(A.x, A.y - 60)
	s.fighter.invincible = 60
	local first = not d.secrets.backrooms
	d.secrets.backrooms = true
	if first then
		Progress.give(player, "title-noclipped")
		awardBadge(player, "SECRET_BACKROOMS")
		PlayerData.save(player)
		sendProfile(player)
	end
	StateRemote:FireClient(player, "secret", { phase = "noclip", first = first })
end

-- standing on a pad in the lobby joins its queue
local function updatePads()
	for player, s in session do
		if s.where == "lobby" and s.fighter and s.fighter.alive then
			local f = s.fighter
			local on = nil
			if f.grounded then
				for _, pad in Config.PADS do
					if math.abs(f.x - pad.x) <= pad.w / 2 and math.abs(f.y - (pad.y or 0)) < 3 then on = pad.id end
				end
			end
			if s.carry and s.carry > 0 then -- just carried onto a gate by the party leader: landing
				s.carry -= 1
				if on == s.padId then s.carry = 0 end
			elseif on ~= s.padId then
				leaveQueue(player)
				s.padId, s.padT = on, 0
			elseif on then
				s.padT += 1
				if s.padT == Config.PAD_JOIN_FRAMES then
					joinQueue(player, on)
					Social.onQueue(player, on) -- (a party leader brings the party)
				end
			end
			-- THE UNDERCITY's way in: kneel (hold down) on NEON ALLEY's sewer grate
			local G = Config.SECRET.grate
			if f.grounded and s.ctrl and s.ctrl.y > 0.6 and math.abs(f.x - G.x) <= G.w / 2 and math.abs(f.y - G.y) < 3 then
				s.kneel = (s.kneel or 0) + 1
				if s.kneel == 50 then StateRemote:FireClient(player, "secret", { phase = "rumble" }) end
				if s.kneel >= Config.SECRET_KNEEL then
					s.kneel = 0
					enterUndercity(player)
				end
			else
				s.kneel = 0
			end
			-- THE BACKROOMS' way in: stand perfectly still under the buzzing light on the sign roof
			local L = Config.SECRET.light
			local c = s.ctrl
			if f.grounded and c and math.abs(c.x) < 0.2 and math.abs(c.y) < 0.2 and c.heldMask == 0 and math.abs(f.y - L.y) < 3 and f.x >= L.x1 and f.x <= L.x2 then
				s.still = (s.still or 0) + 1
				if s.still == 600 then StateRemote:FireClient(player, "secret", { phase = "hum" }) end
				if s.still >= Config.SECRET_STILL then
					s.still = 0
					enterBackrooms(player)
				end
			else
				s.still = 0
			end
		end
	end
end

---------------------------------------------------------------------------- rewards when a match ends
local function progressChallenges(player, add)
	local d = PlayerData.get(player)
	local daily, weekly = PlayerData.activeChallenges()
	local gained, finished = 0, {}
	for _, list in { daily, weekly } do
		for _, c in list do
			if not d.ch.done[c.id] and add[c.stat] and add[c.stat] > 0 then
				d.ch.prog[c.id] = (d.ch.prog[c.id] or 0) + add[c.stat]
				if d.ch.prog[c.id] >= c.goal then
					d.ch.done[c.id] = true
					gained += c.xp
					table.insert(finished, c.text)
				end
			end
		end
	end
	return gained, finished
end

---------------------------------------------------------------------------- STORY MODE (THE LONG NIGHT, solo)
-- The map lives on the player's screen; the server keeps the save (`d.story`, Shared/StoryLogic), checks every
-- request against it and plays the battles as matches with Sim/StoryRules.

--- A player's story save (made / upgraded on first use).
local function storyOf(player)
	local d = PlayerData.get(player)
	if not d then return nil end
	d.story = StoryLogic.upgrade(d.story)
	return d.story
end

--- Puts a player on the STORY map screen (out of the lobby).
local function enterStory(player, extra)
	local s = session[player]
	local st = storyOf(player)
	if not s or not st then return false end
	leaveQueue(player)
	if s.fighter and s.match then s.match:removeFighter(s.fighter) end
	if s.match == lobby then broadcastRoster(lobby) end
	s.where, s.fighter, s.ctrl, s.match, s.padId = "story", nil, nil, nil, nil
	st.started = true
	StateRemote:FireClient(player, "screen", { name = "story", save = st, after = extra })
	return true
end

--- A CPU on a story match: its fighter, costume (by the web costume's name, else the default), level and side.
local function addStoryCpu(m, slot, fid, costume, level, label, ally)
	local def = FIGHTERS[fid] or FIGHTERS.lumen
	local look = "default"
	for _, L in def.looks do
		if costume and string.upper(L.name or "") == string.upper(costume) then look = L.id end
	end
	local ctrl = Controller.new()
	local f = m:addFighter(def, ctrl, { slot = slot, label = label, isCpu = true, stocks = 1, look = look,
		cosmetics = { ko = "ko-burst", plate = "plate-basic", trail = "trail-none" } })
	f.storyAlly = ally == true
	local cpu = Cpu.new(m, ctrl, level)
	cpu.fighter = f
	f.cpu = cpu
	return f
end

--- Starts the battle for a story node (the player fights as `fid`, one of their freed fighters).
local function startStoryMatch(player, n, fid)
	local s, d, st = session[player], PlayerData.get(player), storyOf(player)
	local B = StoryLogic.battle(n)
	if not B then return false end
	local m = Match.new({ stage = B.stage, mode = "story", stocks = Story.STORY.yourStocks, seconds = 600 })
	m.storyPlayer, m.storyNode = player, n.id
	local def = FIGHTERS[fid] or FIGHTERS.lumen
	local ctrl = Controller.new()
	local you = m:addFighter(def, ctrl, { slot = 1, label = string.sub(player.DisplayName, 1, 14), stocks = B.yourStocks or Story.STORY.yourStocks,
		look = lookFor(fid, d.equip.costume[fid]), userId = player.UserId, cosmetics = cosmeticsOf(player) })
	local level = math.clamp((B.cpu or 1) + 1, 1, 3)
	local slot = 1
	for _, foe in B.foes do
		slot += 1
		local id = foe[1] == "$you" and fid or foe[1]
		addStoryCpu(m, slot, id, foe[2], level, B.label or "ECHO", false)
	end
	if B.rules.ally then
		slot += 1
		addStoryCpu(m, slot, B.rules.ally, nil, level, "ALLY", true)
	end
	local sup = StoryLogic.support(st)
	m.story = StoryRules.new(m, { rules = B.rules, power = B.power, yourPower = StoryLogic.power(st), perk = sup and sup.perk, perkTier = sup and sup.tier,
		label = B.kind == "spirit" and "ECHO" or B.label })
	m.story:apply(you)
	s.where, s.fighter, s.ctrl, s.match = "match", you, ctrl, m
	table.insert(matches, m)
	StateRemote:FireClient(player, "screen", { name = "match", mode = "story", story = { title = B.title, lines = B.ruleText or {}, color = B.color } })
	broadcastRoster(m)
	return true
end

--- A story battle ended: win = free what the node held and pay out; then back to the map.
local function finishStory(m)
	local player = m.storyPlayer
	if not player then return end
	local s, d = session[player], PlayerData.get(player)
	if not s or not d or s.match ~= m then return end
	local st = storyOf(player)
	local won = m.storyWon == true
	local out = { won = won, node = m.storyNode }
	if won then
		local res = StoryLogic.win(st, m.storyNode)
		local coins = res.coins
		if hasBoost(player, "COINS2X") then coins *= 2 end
		d.coins += coins
		local xp = (res.first and 150 or 40) * (hasBoost(player, "XP2X") and 2 or 1)
		d.xp += xp
		res.coins, res.xp = coins, xp
		out.res = res
		Progress.mastery(player, m.story and m.story.you and m.story.you.def.id, Extras.MASTERY_XP.story)
		if st.done then awardBadge(player, "STORY_DONE") end
		Progress.checkEarned(player)
		if res.first then
			local n = StoryLogic.byId[m.storyNode]
			out.cuts = {}
			if n.kind == "fighter" then table.insert(out.cuts, "join:" .. n.ref) end
			if n.after then table.insert(out.cuts, n.after) end
		end
	end
	d.stats.matches += 1
	s.where = "storyResults"
	StateRemote:FireClient(player, "storyResult", out)
	sendProfile(player)
	PlayerData.save(player)
	task.delay(4, function()
		local s2 = session[player]
		if s2 and s2.where == "storyResults" and s2.match == m then enterStory(player, out) end
	end)
end

handlers.storyOpen = function(player)
	local s = session[player]
	if not s or (s.where ~= "lobby" and s.where ~= "storyResults" and s.where ~= "story") then return false end
	return enterStory(player)
end
handlers.storyLeave = function(player)
	local s = session[player]
	if not s or (s.where ~= "story" and s.where ~= "storyResults") then return false end
	enterLobby(player)
	return true
end
handlers.storySeen = function(player, cutId)
	local st = storyOf(player)
	if st and type(cutId) == "string" and Story.CUTS[cutId] then st.seen[cutId] = true end
	return true
end
handlers.storySupport = function(player, spiritId)
	local st = storyOf(player)
	if not st then return false end
	if spiritId == nil or (type(spiritId) == "string" and st.spirits[spiritId]) then st.support = spiritId end
	return st
end
-- fight a node (or open a STAR CACHE): returns false + why if it can't be done
handlers.storyFight = function(player, nodeId, fid)
	local s, d, st = session[player], PlayerData.get(player), storyOf(player)
	if not s or s.where ~= "story" or not st or type(nodeId) ~= "string" then return false, "NOT ON THE MAP" end
	local n = StoryLogic.byId[nodeId]
	if not n then return false, "NO SUCH PLACE" end
	local state = StoryLogic.state(st, nodeId)
	if state ~= "open" and not (state == "cleared" and n.kind ~= "chest" and n.kind ~= "start") then return false, "LOCKED" end
	if n.kind == "chest" then
		local res = StoryLogic.win(st, nodeId)
		local coins = res.coins * (hasBoost(player, "COINS2X") and 2 or 1)
		d.coins += coins
		res.coins = coins
		PlayerData.save(player)
		return st, res
	end
	if type(fid) ~= "string" or not st.freed[fid] or not FIGHTERS[fid] then fid = Story.STORY.start end
	return startStoryMatch(player, n, fid)
end

---------------------------------------------------------------------------- BOSS FIGHTS (solo or up to 4 together)
-- A player picks a boss and a difficulty at THE BREACH (the evil portal, spot `boss`): that opens a ROOM with a short
-- countdown that anyone else in the city can join (up to 4); the host can start at once. The fight is a Match with a
-- `boss` (Sim/Boss); winning pays coins (x the difficulty, full the first time on that difficulty, then 40%).
local BOSS_ROOM = { wait = 20, max = 4, repeatPay = 0.4, firstBonus = 1.0, xp = 300 }
local bossRooms = {} -- [room id] = { id, boss, tier, host, members = { player }, startAt }
local bossRoomN = 0

--- What the lobby sees of the rooms: { { id, boss, tier, host name, members, seconds left } }.
local function bossRoomList()
	local out = {}
	for _, r in bossRooms do
		local names = {}
		for _, p in r.members do table.insert(names, p.DisplayName) end
		table.insert(out, { id = r.id, boss = r.boss, tier = r.tier, host = r.host.DisplayName, hostId = r.host.UserId, members = names, left = math.max(0, math.ceil(r.startAt - os.clock())), daily = r.daily, mod = r.mod })
	end
	return out
end
local function sendBossRooms()
	local list = bossRoomList()
	for p, s in session do
		if s.where == "lobby" then StateRemote:FireClient(p, "bossRooms", list) end
	end
end
--- The room a player is in, if any.
local function bossRoomOf(player)
	for _, r in bossRooms do
		if table.find(r.members, player) then return r end
	end
	return nil
end
local function leaveBossRoom(player)
	local r = bossRoomOf(player)
	if not r then return end
	table.remove(r.members, table.find(r.members, player))
	if #r.members == 0 then
		bossRooms[r.id] = nil
	elseif r.host == player then
		r.host = r.members[1]
	end
end

--- The fight starts: every member in the boss's arena with their equipped fighter and look.
-- (`r.solo` = CLASSIC's last round: one player, from the CLASSIC screen, as `r.fighter` in `r.look`)
local function startBossMatch(r)
	bossRooms[r.id] = nil
	local T = Boss.TIERS[r.tier]
	local players = {}
	for _, p in r.members do
		if session[p] and (session[p].where == "lobby" or r.solo) then table.insert(players, p) end
	end
	if #players == 0 then return end
	local mod = r.mod and Extras.modById(r.mod) or nil
	local stocks = mod and mod.stocks or T.stocks
	local m = Match.new({ boss = { id = r.boss, tier = r.tier, players = #players }, mode = "boss", stocks = stocks, seconds = 99 * 60 })
	m.bossFight = { id = r.boss, tier = r.tier, daily = r.daily, mod = r.mod }
	for i, player in players do
		local s, d = session[player], PlayerData.get(player)
		leaveQueue(player)
		if s.fighter and s.match then s.match:removeFighter(s.fighter) end
		local fid = r.fighter or d.equip.fighter
		local def = FIGHTERS[fid] or FIGHTERS["soul-summoner"]
		local ctrl = Controller.new()
		local f = m:addFighter(def, ctrl, { slot = i, label = string.sub(player.DisplayName, 1, 14), stocks = stocks,
			look = r.look or lookFor(fid, d.equip.costume[fid]), userId = player.UserId, cosmetics = cosmeticsOf(player) })
		f.team = 1
		if mod then -- the DAILY BREACH's twist on the players
			f.gravK, f.storyKb, f.storyDmg = mod.grav, mod.kb, mod.dmg
		end
		s.where, s.fighter, s.ctrl, s.match, s.queue = "match", f, ctrl, m, nil
	end
	m.boss = Boss.new(m, r.boss, r.tier, #players)
	if mod then -- ... and on the boss
		local B = m.boss
		B.max = math.round(B.max * (mod.hp or 1))
		B.hp, B.chip, B.fast, B.hitK, B.fog = B.max, B.max, mod.fast, mod.hit, mod.fog
	end
	broadcastRoster(lobby)
	table.insert(matches, m)
	for _, p in playersIn(m) do
		StateRemote:FireClient(p, "screen", { name = "match", mode = "boss", boss = { id = r.boss, tier = r.tier, mod = r.mod } })
	end
	broadcastRoster(m)
	sendBossRooms()
	return m
end

--- Every half second: rooms whose countdown ran out (or that are full) start.
local function updateBossRooms()
	for _, r in bossRooms do
		for i = #r.members, 1, -1 do
			local p = r.members[i]
			if not session[p] or session[p].where ~= "lobby" then table.remove(r.members, i) end
		end
		if #r.members == 0 then
			bossRooms[r.id] = nil
		elseif os.clock() >= r.startAt or #r.members >= BOSS_ROOM.max then
			startBossMatch(r)
		end
	end
end

handlers.bossInfo = function(player)
	local d = PlayerData.get(player)
	local ex = Progress.profile(player)
	return { rooms = bossRoomList(), beaten = d and d.bosses or {}, mine = bossRoomOf(player) and bossRoomOf(player).id or nil, daily = ex and ex.daily }
end
-- open a room for a boss on a difficulty (you're its host)
-- (`daily` = today's DAILY BREACH: today's boss, HARD, today's twist - Shared/Extras)
handlers.bossHost = function(player, id, tier, daily)
	local s = session[player]
	local mod = nil
	if daily == true then
		local DB = Extras.dailyBreach()
		id, tier, mod = DB.boss, Extras.DAILY_BREACH.tier, DB.mod.id
	end
	if not s or s.where ~= "lobby" or not table.find(Boss.LIST, id) or type(tier) ~= "number" or not Boss.TIERS[tier] then return false end
	leaveQueue(player)
	leaveBossRoom(player)
	bossRoomN += 1
	local r = { id = "r" .. bossRoomN, boss = id, tier = tier, host = player, members = { player }, startAt = os.clock() + BOSS_ROOM.wait, daily = daily == true, mod = mod }
	bossRooms[r.id] = r
	Social.onBossHost(player, r.id) -- (a party leader brings the party)
	sendBossRooms()
	return r.id
end
--- Puts a player into a boss room (if there's space).
local function joinBossRoom(player, roomId)
	local s, r = session[player], bossRooms[roomId]
	if not s or s.where ~= "lobby" or not r or #r.members >= BOSS_ROOM.max or table.find(r.members, player) then return false end
	leaveQueue(player)
	leaveBossRoom(player)
	table.insert(r.members, player)
	sendBossRooms()
	return true
end
handlers.bossJoin = function(player, roomId)
	return joinBossRoom(player, roomId)
end
handlers.bossGo = function(player)
	local r = bossRoomOf(player)
	if not r or r.host ~= player then return false end
	startBossMatch(r)
	return true
end
handlers.bossLeave = function(player)
	leaveBossRoom(player)
	sendBossRooms()
	return true
end

--- A boss fight ended: everyone who was in it gets the result (and coins if it fell), then back to the city.
local function finishBoss(m)
	local F, B = m.bossFight, Boss.info(m.bossFight.id)
	local T = Boss.TIERS[F.tier]
	for _, p in playersIn(m) do
		local s, d = session[p], PlayerData.get(p)
		if s and d then
			d.bosses = type(d.bosses) == "table" and d.bosses or {}
			local out = { won = m.bossWon == true, id = F.id, tier = F.tier, seconds = math.floor(m.boss.time / 60) }
			if m.bossWon then
				local first = (d.bosses[F.id] or 0) < F.tier
				local coins = math.round(B.COINS * T.coins * (first and (1 + BOSS_ROOM.firstBonus) or BOSS_ROOM.repeatPay))
				if hasBoost(p, "COINS2X") then coins *= 2 end
				local xp = BOSS_ROOM.xp * (hasBoost(p, "XP2X") and 2 or 1)
				d.coins += coins
				d.xp += xp
				if first then d.bosses[F.id] = F.tier end
				out.coins, out.xp, out.first = coins, xp, first
				local mr = Progress.mastery(p, s.fighter and s.fighter.def.id, Extras.MASTERY_XP.boss)
				out.mastery = mr and mr.up
				local daily = Progress.dailyBreach(p, F)
				if daily then
					local c = daily.coins * (hasBoost(p, "COINS2X") and 2 or 1)
					out.daily = { coins = c, xp = daily.xp }
				end
				awardBadge(p, ({ colossus = "BOSS_COLOSSUS", demon = "BOSS_KARNAX", knight = "BOSS_THORNWARD", machine = "BOSS_MACHINE", hopple = "BOSS_HOPPLE", stareater = "BOSS_STAREATER", kagari = "BOSS_KAGARI", wiperware = "BOSS_WIPERWARE", vacancy = "BOSS_VACANCY" })[F.id])
				if F.tier >= 3 then awardBadge(p, "NIGHTMARE") end
				if F.id == "vacancy" then -- the secret boss's own rewards
					Progress.give(p, "title-checkedout")
					if F.tier >= 3 then Progress.give(p, "plate-novacancy") end
				end
				Progress.checkEarned(p)
			end
			d.stats.matches += 1
			s.where = "bossResults"
			StateRemote:FireClient(p, "bossResult", out)
			sendProfile(p)
			PlayerData.save(p)
			task.delay(Config.MATCH.resultsSeconds, function()
				local s2 = session[p]
				if s2 and s2.where == "bossResults" and s2.match == m then enterLobby(p) end
			end)
		end
	end
end

local function finishMatch(m)
	if m.classic then ClassicMode.finish(m) return end
	if m.storyNode then finishStory(m) return end
	if m.bossFight then finishBoss(m) return end
	local standings = m.result or m:standings()
	local humans = {}
	for _, f in m.fighters do
		if not f.isCpu then humans[f] = true end
	end
	local nHumans = 0
	for _ in humans do nHumans += 1 end
	local places = {}
	for i, f in standings do
		table.insert(places, { slot = f.slot, label = f.label, fighter = f.def.id, look = f.lookId, kos = f.kos, falls = f.falls, dmg = f.stats.damageDealt, cpu = f.isCpu })
	end
	for _, player in playersIn(m) do
		local s, d = session[player], PlayerData.get(player)
		if not s or not d then continue end
		local f = s.fighter
		local place = table.find(standings, f) or #standings
		local won = place == 1 and #standings > 1
		local R = Config.REWARDS
		local vip = isVip(player)
		local lines = {}
		local coins = R.coinsPlay + f.kos * R.coinsKO
		table.insert(lines, { "Played", R.coinsPlay })
		if f.kos > 0 then table.insert(lines, { f.kos .. " KO" .. (f.kos > 1 and "s" or ""), f.kos * R.coinsKO }) end
		if won then
			coins += R.coinsWin
			table.insert(lines, { "Win", R.coinsWin })
			local today = Cosmetics.dayNumber()
			if d.lastWinDay ~= today then
				d.lastWinDay = today
				coins += R.dailyFirstWin
				table.insert(lines, { "Daily first win", R.dailyFirstWin })
			end
		end
		local withFriend, withParty = Social.friendIn(player, m)
		if withFriend then
			local extra = math.floor(coins * Extras.PARTY.friendBonus)
			coins += extra
			table.insert(lines, { "Friends bonus", extra })
		end
		if vip then
			local extra = math.floor(coins * (R.vipMultiplier - 1))
			coins += extra
			table.insert(lines, { "VIP bonus", extra })
		end
		if hasBoost(player, "COINS2X") then
			table.insert(lines, { "2x COINS", coins })
			coins *= 2
		end
		local xp = (won and R.xpWin or R.xpPlay) + f.kos * R.xpKO
		local xpMult = hasBoost(player, "XP2X") and 2 or 1
		-- stats and challenges
		local add = {
			matches = 1, wins = won and 1 or 0, kos = f.kos, specialKos = f.stats.specialKos, limits = f.stats.limits,
			damage = f.stats.damageDealt, winsSS = (won and f.def.id == "soul-summoner") and 1 or 0, winsMW = (won and f.def.id == "mr-wake") and 1 or 0,
			flawless = (won and f.falls == 0) and 1 or 0, pvpWins = (won and nHumans > 1) and 1 or 0,
			partyWins = (won and withParty) and 1 or 0,
		}
		for k, v in add do
			d.stats[k] = (d.stats[k] or 0) + v
		end
		local chXp, finished = progressChallenges(player, add)
		local tierBefore = tierOf(d.xp)
		d.xp += (xp + chXp) * xpMult
		d.coins += coins
		local tierAfter = tierOf(d.xp)
		local ls = player:FindFirstChild("leaderstats")
		if ls then
			ls.Wins.Value = d.stats.wins
			task.spawn(saveHallWins, player, d.stats.wins)
			ls.KOs.Value = d.stats.kos
		end
		-- badges
		if won then awardBadge(player, "FIRST_BLOOD") end
		if f.kos > 0 then awardBadge(player, "FIRST_KO") end
		if f.stats.limits > 0 then awardBadge(player, "LIMIT_BREAK") end
		if d.stats.kos >= 100 then awardBadge(player, "CENTURION") end
		if won and f.falls == 0 then awardBadge(player, "FLAWLESS") end
		if tierAfter >= 10 then awardBadge(player, "TIER_10") end
		if won and withParty then awardBadge(player, "PARTY_WIN") end
		local mastery = Progress.afterMatch(player, { fighter = f.def.id, won = won, kos = f.kos })
		s.where = "results"
		StateRemote:FireClient(player, "results", {
			places = places, you = f.slot, won = won, place = place, coins = coins, lines = lines, xp = xp, chXp = chXp,
			finished = finished, tierBefore = tierBefore, tierAfter = tierAfter, xpNow = d.xp, seconds = Config.MATCH.resultsSeconds,
			mastery = mastery and { fighter = f.def.id, xp = mastery.xp, level = mastery.level, up = mastery.up } or nil,
		})
		sendProfile(player)
		PlayerData.save(player)
		task.delay(Config.MATCH.resultsSeconds, function()
			local s2 = session[player]
			if s2 and s2.where == "results" and s2.match == m then enterLobby(player) end
		end)
	end
end

---------------------------------------------------------------------------- players joining and leaving
local function onPlayerAdded(player)
	local d = PlayerData.load(player)
	local ls = Instance.new("Folder")
	ls.Name = "leaderstats"
	local w = Instance.new("IntValue")
	w.Name = "Wins"
	w.Value = d.stats.wins
	w.Parent = ls
	local k = Instance.new("IntValue")
	k.Name = "KOs"
	k.Value = d.stats.kos
	k.Parent = ls
	ls.Parent = player
	session[player] = { where = "lobby" }
	enterLobby(player)
	if Progress.ready then Progress.onJoin(player) end
	if Progress.ready then Progress.checkEarned(player) end
end

local function onPlayerRemoving(player)
	local s = session[player]
	leaveQueue(player)
	leaveBossRoom(player)
	Social.onLeave(player)
	Trade.onLeave(player)
	Backrooms.onLeave(player)
	if s and s.fighter and s.match then
		if s.match.lobby then
			s.match:removeFighter(s.fighter)
		elseif s.match.storyNode or s.match.classic then
			s.match.over, s.match.storyPlayer, s.match.classic = true, nil, nil -- a story / CLASSIC battle just stops
		elseif not s.match.over then
			-- mid-match: a CPU takes over so the others can finish
			local f = s.fighter
			f.isCpu = true
			f.label = f.label .. " (CPU)"
			local cpu = Cpu.new(s.match, f.ctrl, Config.MATCH.cpuLevel)
			cpu.fighter = f
			f.cpu = cpu
		end
	end
	session[player] = nil
	vipCache[player] = nil
	boostCache[player] = nil
	PlayerData.release(player)
	broadcastRoster(lobby)
end

Players.PlayerAdded:Connect(onPlayerAdded)
Players.PlayerRemoving:Connect(onPlayerRemoving)
for _, p in Players:GetPlayers() do
	task.spawn(onPlayerAdded, p)
end
game:BindToClose(function()
	for p in PlayerData.all() do
		PlayerData.save(p)
	end
end)
task.spawn(function()
	while true do
		task.wait(120)
		for p in PlayerData.all() do
			task.spawn(PlayerData.save, p)
		end
	end
end)

-- Studio playtests: a couple of CPU strollers so the lobby doesn't feel empty
if RunService:IsStudio() then
	local names = { "pixelpanda", "moonbeam", "xNOVA", "jayjay77" }
	for i = 1, Config.LOBBY_BOTS_IN_STUDIO do
		local ids = {}
		for id in FIGHTERS do table.insert(ids, id) end
		table.sort(ids)
		local def = FIGHTERS[ids[((i * 5) % #ids) + 1]]
		local ctrl = Controller.new()
		local f = lobby:addFighter(def, ctrl, {
			slot = freeSlot(lobby), label = names[i], isCpu = true, stocks = 99, look = def.looks[(i % #def.looks) + 1].id,
			cosmetics = { ko = "ko-burst", plate = "plate-basic", trail = "trail-none" },
		})
		local cpu = Cpu.new(lobby, ctrl, 2)
		cpu.fighter = f
		f.cpu = cpu
		table.insert(lobbyBots, f)
	end
end

---------------------------------------------------------------------------- input
InputRemote.OnServerEvent:Connect(function(player, x, y, held, presses)
	local s = session[player]
	if not s or not s.ctrl then return end
	if typeof(x) ~= "number" or typeof(y) ~= "number" or typeof(held) ~= "number" or typeof(presses) ~= "number" then return end
	if x ~= x or y ~= y then return end -- NaN
	s.ctrl:setFromNet(x, y, math.floor(held) % 128, math.floor(presses) % 128)
end)

---------------------------------------------------------------------------- requests from the menus
local function grantItem(player, itemId)
	local d = PlayerData.get(player)
	if d and Cosmetics.BY_ID[itemId] then d.owned[itemId] = true end
end

handlers.profile = function(player)
	return profileFor(player)
end
-- pick the fighter you play as
handlers.fighter = function(player, fid)
	local d = PlayerData.get(player)
	if not FIGHTERS[fid] then return false end
	d.equip.fighter = fid
	local s = session[player]
	if s and s.where == "lobby" then enterLobby(player) end
	return true
end
-- equip a cosmetic you own
handlers.equip = function(player, itemId)
	local d = PlayerData.get(player)
	local it = Cosmetics.BY_ID[itemId]
	if not it or not owns(player, itemId) then return false, "LOCKED" end
	if it.kind == "costume" then
		d.equip.costume[it.fighter] = itemId
		d.equip.fighter = it.fighter
	else
		d.equip[it.kind] = itemId
	end
	local s = session[player]
	if s and s.where == "lobby" then enterLobby(player) end
	return true
end
-- buy a cosmetic with coins
handlers.buy = function(player, itemId)
	local d = PlayerData.get(player)
	local it = Cosmetics.BY_ID[itemId]
	if not it or type(it.get) ~= "table" or not it.get.coins then return false, "NOT FOR SALE" end
	if it.secret and not d.secrets.under then return false, "NOT FOR SALE" end -- ($@L only sells to those who found him)
	if owns(player, itemId) then return false, "OWNED" end
	if d.coins < it.get.coins then return false, "NOT ENOUGH COINS" end
	d.coins -= it.get.coins
	grantItem(player, itemId)
	PlayerData.save(player)
	return true
end
-- claim a battle pass reward
handlers.claim = function(player, tier, track)
	local d = PlayerData.get(player)
	if typeof(tier) ~= "number" or (track ~= "free" and track ~= "premium") then return false end
	tier = math.floor(tier)
	local reward = Cosmetics.PASS[tier]
	if not reward then return false end
	if tierOf(d.xp) < tier then return false, "REACH THIS TIER FIRST" end
	if track == "premium" and not hasPass(player, "PREMIUM_PASS") then return false, "PREMIUM ONLY" end
	local key = "t" .. tier
	if d.claimed[track][key] then return false, "CLAIMED" end
	d.claimed[track][key] = true
	local r = reward[track]
	if r.coins then d.coins += r.coins end
	if r.item then grantItem(player, r.item) end
	PlayerData.save(player)
	return true, r
end
-- claim everything you've reached at once
handlers.claimAll = function(player)
	local d = PlayerData.get(player)
	local n = 0
	for t = 1, tierOf(d.xp) do
		for _, track in { "free", "premium" } do
			if (track == "free" or hasPass(player, "PREMIUM_PASS")) and not d.claimed[track]["t" .. t] then
				local ok = handlers.claim(player, t, track)
				if ok then n += 1 end
			end
		end
	end
	return n > 0, n
end
-- Robux: the client prompts the purchase itself when the ID is set; in Studio without one, coins stand in
handlers.studioBuy = function(player, key)
	local d = PlayerData.get(player)
	if not RunService:IsStudio() then return false, "NOT SET UP" end
	if key == "PREMIUM_PASS" then
		if d.premium then return false, "OWNED" end
		local price = Config.SEASON.premiumCoinsInStudio
		if d.coins < price then return false, "NOT ENOUGH COINS" end
		d.coins -= price
		d.premium = true
	elseif key == "VIP" then
		if d.vipStudio then return false, "OWNED" end
		if d.coins < 2000 then return false, "NOT ENOUGH COINS" end
		d.coins -= 2000
		d.vipStudio = true
		vipCache[player] = true
	elseif key == "COINS2X" or key == "XP2X" then
		d.studioPasses = d.studioPasses or {}
		if d.studioPasses[key] then return false, "OWNED" end
		d.studioPasses[key] = true
		boostCache[player] = nil
	elseif key == "COINS_500" or key == "COINS_1500" then
		d.coins += Config.PRODUCT_COINS[key]
	elseif key == "SKIP_TIER" then
		d.xp = (tierOf(d.xp) + 1) * Config.SEASON.xpPerTier
	elseif key == "STARTER_PACK" then
		return Progress.grantStarter(player)
	elseif key == "EMOTE_PACK" then
		if d.coins < Extras.EMOTE_PACK_STUDIO_COINS then return false, "NOT ENOUGH COINS" end
		d.coins -= Extras.EMOTE_PACK_STUDIO_COINS
		Progress.grantPack(player)
	else
		return false
	end
	return true
end
-- Studio testing only: fill your Limit gauge (P)
handlers.testLimit = function(player)
	local s = session[player]
	if not RunService:IsStudio() or not s or not s.fighter then return false end
	s.fighter.limit = Config.LIMIT_MAX
	return true
end
-- the city's TRAINING yard: a warp to the VS CPU gate (standing there starts a practice match)
handlers.train = function(player)
	local s = session[player]
	if not s or s.where ~= "lobby" or not s.fighter then return false end
	for _, pad in Config.PADS do
		if pad.id == "cpu" then
			s.fighter:placeAt(pad.x, (pad.y or 0) - 40)
			s.fighter.invincible = 30
		end
	end
	return true
end
-- THE UNDERCITY's ladder: back up through the grate into NEON ALLEY
handlers.surface = function(player)
	local s = session[player]
	if not s or s.where ~= "lobby" or not s.fighter then return false end
	local G = Config.SECRET.grate
	s.fighter:placeAt(G.x + 50, -40)
	s.fighter.invincible = 30
	return true
end
-- THE BACKROOMS' EXIT door: you wake up in NEON ALLEY
handlers.reddoor = function(player) -- LIGHTS OUT's red door: into LEVEL ! (and the chase)
	return Backrooms.redDoor(player)
end

handlers.frontdesk = function(player, tier) -- THE FRONT DESK: ring the bell and VACANCY comes (solo, a tier 1..3)
	if not Backrooms.canRing(player) then return false, "NOBODY ANSWERS..." end
	tier = math.clamp(math.floor(tonumber(tier) or 1), 1, 3)
	local d = PlayerData.get(player)
	bossRoomN += 1
	startBossMatch({ id = "v" .. bossRoomN, boss = "vacancy", tier = tier, members = { player }, solo = true, fighter = d.equip.fighter })
	return true
end

handlers.wanderer = function(player) -- THE WANDERER (LEVEL 4) gives GHOST PIXELS
	return Backrooms.wanderer(player)
end

handlers.wakeup = function(player)
	local s = session[player]
	if not s or s.where ~= "lobby" or not s.fighter then return false end
	s.fighter:placeAt(-1600, -40)
	s.fighter.invincible = 30
	return true
end
-- the HALL OF CHAMPIONS: the most wins (every server: an ordered data store; this server's players too)
handlers.hall = function(player)
	local list, seen = {}, {}
	for _, e in hallTop() do
		table.insert(list, e)
		seen[e.id] = true
	end
	for _, p in Players:GetPlayers() do
		local d = PlayerData.get(p)
		if d and not seen[p.UserId] then table.insert(list, { id = p.UserId, name = p.DisplayName, wins = d.stats.wins or 0 }) end
	end
	table.sort(list, function(a, b) return a.wins > b.wins end)
	local top = {}
	for i = 1, math.min(10, #list) do top[i] = list[i] end
	return top
end
-- back to the lobby from the results screen (or play the same mode again)
handlers.lobby = function(player)
	local s = session[player]
	if s and s.where == "results" then enterLobby(player) end
	return true
end
handlers.again = function(player)
	local s = session[player]
	if not s or s.where ~= "results" then return false end
	local mode = s.match and s.match.mode or "cpu"
	enterLobby(player)
	local q = queues[mode]
	if q then
		if #q.players == 0 then q.since = os.clock() end
		table.insert(q.players, player)
		s.queue, s.padId = mode, mode
		-- stand them on the pad so the queue keeps them
		for _, pad in Config.PADS do
			if pad.id == mode and s.fighter then
				s.fighter.x, s.fighter.y = pad.x, -40
			end
		end
		s.padT = Config.PAD_JOIN_FRAMES
	end
	return true
end

---------------------------------------------------------------------------- the feature modules (server/Features)
local ctx = {
	handlers = handlers, session = session, enterLobby = enterLobby, playersIn = playersIn, awardBadge = awardBadge,
	joinQueue = joinQueue, joinBossRoom = joinBossRoom, sendProfile = sendProfile, isStudio = function() return RunService:IsStudio() end,
	state = function(p, kind, data) StateRemote:FireClient(p, kind, data) end,
	toast = function(p, t) StateRemote:FireClient(p, "toast", t) end,
}
ctx.leaveQueue, ctx.broadcastRoster, ctx.lookFor, ctx.cosmeticsOf, ctx.hasBoost, ctx.mastery = leaveQueue, broadcastRoster, lookFor, cosmeticsOf, hasBoost, nil
ctx.addMatch = function(m) table.insert(matches, m) end
-- CLASSIC's last round: a solo boss fight (no room) as the run's fighter
ctx.startSoloBoss = function(player, bossId, tier, fid, look)
	bossRoomN += 1
	return startBossMatch({ id = "c" .. bossRoomN, boss = bossId, tier = tier, members = { player }, solo = true, fighter = fid, look = look })
end
Progress.init(ctx)
ctx.mastery = Progress.mastery
Social.init(ctx)
ClassicMode.init(ctx)
Trade.init(ctx)
Backrooms.init(ctx)
for _, p in Players:GetPlayers() do
	if session[p] then task.spawn(Progress.onJoin, p) end
end

RequestRemote.OnServerInvoke = function(player, action, ...)
	local h = handlers[action]
	if not h or not PlayerData.get(player) then return false end
	local res = table.pack(pcall(h, player, ...))
	if not res[1] then
		warn("[REBIRTH] request failed:", action, res[2])
		return false, "ERROR"
	end
	if action ~= "profile" then sendProfile(player) end
	return table.unpack(res, 2, res.n)
end

---------------------------------------------------------------------------- purchases (Robux)
MarketplaceService.ProcessReceipt = function(info)
	local player = Players:GetPlayerByUserId(info.PlayerId)
	local d = player and PlayerData.get(player)
	if not d then return Enum.ProductPurchaseDecision.NotProcessedYet end
	local P = Config.PRODUCTS
	if info.ProductId == P.COINS_500 and P.COINS_500 ~= 0 then
		d.coins += Config.PRODUCT_COINS.COINS_500
	elseif info.ProductId == P.COINS_1500 and P.COINS_1500 ~= 0 then
		d.coins += Config.PRODUCT_COINS.COINS_1500
	elseif info.ProductId == P.SKIP_TIER and P.SKIP_TIER ~= 0 then
		d.xp = (tierOf(d.xp) + 1) * Config.SEASON.xpPerTier
	elseif info.ProductId == P.STARTER_PACK and P.STARTER_PACK ~= 0 then
		Progress.grantStarter(player)
	elseif info.ProductId == P.EMOTE_PACK and P.EMOTE_PACK ~= 0 then
		Progress.grantPack(player)
	else
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end
	PlayerData.save(player)
	sendProfile(player)
	return Enum.ProductPurchaseDecision.PurchaseGranted
end
MarketplaceService.PromptGamePassPurchaseFinished:Connect(function(player, passId, bought)
	if not bought then return end
	if passId == Config.GAMEPASS.VIP then vipCache[player] = true end
	local d = PlayerData.get(player)
	if d and passId == Config.GAMEPASS.PREMIUM_PASS then d.premium = true end
	boostCache[player] = nil
	sendProfile(player)
	local names = { [Config.GAMEPASS.VIP] = "VIP", [Config.GAMEPASS.PREMIUM_PASS] = "PREMIUM PASS", [Config.GAMEPASS.XP2X] = "2x XP", [Config.GAMEPASS.COINS2X] = "2x COINS" }
	StateRemote:FireClient(player, "toast", { kind = "bought", key = names[passId] or "PASS" })
end)

---------------------------------------------------------------------------- the main loop: 60 steps a second
local acc = 0
local tickN = 0
local function sendFrame(m)
	local snap = m:snapshot()
	local events = m:takeEvents()
	-- unreliable messages over ~900 bytes are dropped by Roblox: send big pictures the reliable way
	local big = #HttpService:JSONEncode(snap) > 700
	for _, p in playersIn(m) do
		if big then SnapBigRemote:FireClient(p, snap) else SnapRemote:FireClient(p, snap) end
		if #events > 0 then EventRemote:FireClient(p, events) end
	end
end

RunService.Heartbeat:Connect(function(dt)
	acc = math.min(acc + dt, 0.25)
	local steps = 0
	while acc >= Config.STEP and steps < 4 do
		acc -= Config.STEP
		steps += 1
		tickN += 1
		lobby:tick()
		updatePads()
		if tickN % 30 == 0 then Trade.step() end
		Backrooms.step()
		for _, m in matches do
			m:tick()
		end
		if tickN % 2 == 0 then -- 30 pictures a second
			sendFrame(lobby)
			for _, m in matches do
				sendFrame(m)
			end
		end
		if tickN % 15 == 0 then updateVotes() end
		if tickN % 30 == 0 then
			local before = next(bossRooms) ~= nil
			updateBossRooms()
			if before then sendBossRooms() end
		end
		if tickN % 30 == 0 then
			updateQueues()
			local qi = queueInfo()
			for p, s in session do
				if s.where == "lobby" then StateRemote:FireClient(p, "queues", { q = qi, mine = s.queue, pad = s.padId, padT = s.padT }) end
			end
		end
	end
	-- matches that ended: rewards, then drop them a little later
	for i = #matches, 1, -1 do
		local m = matches[i]
		if m.bossFight and not m.over and #playersIn(m) == 0 then m.over = true end -- (everyone left a boss fight)
		if m.over and not m.finished then
			m.finished = true
			m.overAt = os.clock()
			sendFrame(m)
			finishMatch(m)
		end
		if m.finished and os.clock() - m.overAt > Config.MATCH.resultsSeconds + 2 then
			table.remove(matches, i)
		end
	end
end)

print("[REBIRTH] server ready")
