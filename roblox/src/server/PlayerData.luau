-- Players' saved progress: coins, battle pass XP, owned and equipped cosmetics, stats and challenges.
-- Saved with DataStoreService (in Studio this needs Game Settings > Security > "Enable Studio Access to API
-- Services"; without it progress still works for the session, it just isn't kept).

local DataStoreService = game:GetService("DataStoreService")
local RunService = game:GetService("RunService")

local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Rebirth")
local Cosmetics = require(Shared.Cosmetics)

local PlayerData = {}
local VERSION = 1
local store = nil
pcall(function()
	store = DataStoreService:GetDataStore("RebirthPlayers_v1")
end)

local profiles = {} -- [player] = data

local function defaults()
	local equip = table.clone(Cosmetics.DEFAULT_EQUIP)
	equip.costume = table.clone(Cosmetics.DEFAULT_EQUIP.costume) -- (its own copy: each player's is changed separately)
	return {
		v = VERSION,
		coins = 250,
		xp = 0,
		premium = false, -- owns this season's premium track (bought in Studio with coins, or the game pass)
		vipStudio = false, -- VIP bought with coins in Studio playtests (the real one is the game pass)
		owned = {},
		equip = equip,
		stats = { matches = 0, wins = 0, kos = 0, specialKos = 0, limits = 0, damage = 0, winsSS = 0, winsMW = 0, flawless = 0, pvpWins = 0, partyWins = 0, dailyBreaches = 0, emotes = 0 },
		claimed = { free = {}, premium = {} },
		ch = { day = 0, week = 0, prog = {}, done = {} },
		lastWinDay = 0,
		badges = {},
		-- (Shared/Extras) fighter mastery XP, gold looks switched on, the login streak, packs, the DAILY BREACH
		mastery = {},
		gold = {},
		streak = { last = 0, n = 0 },
		starter = false,
		xpBoostUntil = 0,
		dailyDone = 0,
		bosses = {},
		classic = {}, -- CLASSIC MODE clears: [fighter] = { normal, hard, nightmare }
		secrets = {}, -- secret places found: under = THE UNDERCITY
		trades = 0, -- trades finished at the TRADING POST
		br = { day = 0, water = 0, hops = 0 }, -- THE BACKROOMS: almond water drunk today (day = days since 1970), noclips
	}
end

-- fills in anything an older save is missing
local function upgrade(d)
	local base = defaults()
	for k, v in base do
		if d[k] == nil then d[k] = v end
	end
	for k, v in base.stats do
		if d.stats[k] == nil then d.stats[k] = v end
	end
	for k, v in base.equip do
		if d.equip[k] == nil then d.equip[k] = v end
	end
	d.equip.costume = d.equip.costume or {}
	for k, v in Cosmetics.DEFAULT_EQUIP.costume do
		if d.equip.costume[k] == nil then d.equip.costume[k] = v end
	end
	return d
end

function PlayerData.load(player)
	local data = nil
	if store then
		local ok, res = pcall(function()
			return store:GetAsync("u" .. player.UserId)
		end)
		if ok and type(res) == "table" then data = res end
		if not ok then warn("[REBIRTH] couldn't load data (saving may be off in Studio):", res) end
	end
	data = upgrade(data or defaults())
	profiles[player] = data
	PlayerData.refreshChallenges(player)
	return data
end

function PlayerData.get(player)
	return profiles[player]
end

function PlayerData.save(player)
	local data = profiles[player]
	if not data or not store then return end
	local ok, err = pcall(function()
		store:SetAsync("u" .. player.UserId, data)
	end)
	if not ok and not RunService:IsStudio() then warn("[REBIRTH] save failed:", err) end
end

function PlayerData.release(player)
	PlayerData.save(player)
	profiles[player] = nil
end

function PlayerData.all()
	return profiles
end

-- a new day / week: new challenges (progress on the old ones is dropped)
function PlayerData.refreshChallenges(player)
	local d = profiles[player]
	if not d then return end
	local day, week = Cosmetics.dayNumber(), Cosmetics.weekNumber()
	if d.ch.day ~= day then
		for _, c in Cosmetics.DAILY_POOL do
			d.ch.prog[c.id], d.ch.done[c.id] = nil, nil
		end
		d.ch.day = day
	end
	if d.ch.week ~= week then
		for _, c in Cosmetics.WEEKLY_POOL do
			d.ch.prog[c.id], d.ch.done[c.id] = nil, nil
		end
		d.ch.week = week
	end
end

-- the challenges active now for everyone
function PlayerData.activeChallenges()
	local daily = Cosmetics.pick(Cosmetics.DAILY_POOL, Cosmetics.DAILY_COUNT, Cosmetics.dayNumber())
	local weekly = Cosmetics.pick(Cosmetics.WEEKLY_POOL, Cosmetics.WEEKLY_COUNT, Cosmetics.weekNumber() + 7777)
	return daily, weekly
end

return PlayerData
