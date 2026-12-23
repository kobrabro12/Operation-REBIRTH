-- The things that keep players coming back, shared by the server (which decides) and the screens (which show):
--   MASTERY  each fighter levels up as you play them (1..10), with coins, titles and finally a GOLD look;
--   DAILY    a 7-day login streak (miss a day and it starts again);
--   BREACH   the DAILY BREACH: today's boss with today's twist, once a day for a big reward;
--   PARTY    play with friends: a party queues together, and friends in the same match get bonus coins;
--   TITLES   which earned titles a save has (`titlesEarned`);
--   STARTER  what the one-time STARTER PACK holds.

local Extras = {}

---------------------------------------------------------------------------- MASTERY
-- mastery XP from a match: playing, winning, each KO; a boss win; a story win
Extras.MASTERY_XP = { play = 100, win = 60, ko = 20, boss = 300, story = 120, daily = 300 }
-- total mastery XP to reach each level (level 1 at 0)
Extras.MASTERY_LEVELS = { 0, 300, 700, 1200, 1800, 2600, 3600, 4800, 6200, 8000 }
-- what each level gives: coins, a title (by the fighter's name), GOLD (the gold look you can switch on in the locker)
Extras.MASTERY_REWARDS = {
	[2] = { coins = 150 },
	[3] = { coins = 250 },
	[4] = { coins = 300 },
	[5] = { title = "ADEPT" },
	[6] = { coins = 500 },
	[7] = { coins = 600 },
	[8] = { title = "MASTER" },
	[9] = { coins = 800 },
	[10] = { gold = true, coins = 1000 },
}
Extras.MAX_MASTERY = #Extras.MASTERY_LEVELS

--- The mastery level for an amount of mastery XP, and how far into the next level (0..1).
function Extras.masteryLevel(xp)
	xp = xp or 0
	local L = Extras.MASTERY_LEVELS
	local lv = 1
	for i = 1, #L do
		if xp >= L[i] then lv = i end
	end
	if lv >= #L then return lv, 1 end
	return lv, (xp - L[lv]) / (L[lv + 1] - L[lv])
end

---------------------------------------------------------------------------- DAILY LOGIN STREAK
-- the 7 days (then it loops): coins, battle pass XP, an item (coinsIfOwned instead if you already have it), a title
Extras.DAILY = {
	{ coins = 150 },
	{ coins = 250 },
	{ item = "e-zzz", coinsIfOwned = 300 },
	{ coins = 400 },
	{ xp = 500 },
	{ coins = 600 },
	{ item = "e-king", title = "title-loyal", coins = 1000 },
}

---------------------------------------------------------------------------- THE DAILY BREACH
-- today's twist on today's boss. Each: boss health / damage, attack speed, the players' gravity, how far they fly,
-- their damage, lives, darkness.
Extras.MODS = {
	{ id = "frenzy", name = "FRENZY", text = "THE BOSS ATTACKS 40% FASTER", fast = 1.4 },
	{ id = "glass", name = "GLASS CANNON", text = "THE BOSS HAS 40% LESS HEALTH BUT HITS 60% HARDER", hp = 0.6, hit = 1.6 },
	{ id = "ironclad", name = "IRONCLAD", text = "THE BOSS HAS 60% MORE HEALTH", hp = 1.6 },
	{ id = "moon", name = "LOW GRAVITY", text = "YOU FALL SLOWLY AND JUMP HIGH", grav = 0.55 },
	{ id = "feather", name = "FEATHERWEIGHT", text = "YOU FLY 35% FURTHER WHEN HIT", kb = 1.35 },
	{ id = "blackout", name = "BLACKOUT", text = "THE LIGHTS ARE OUT - YOU ONLY SEE WHAT'S NEAR YOU", fog = true },
	{ id = "heavy", name = "HEAVY HITTERS", text = "EVERYONE HITS 50% HARDER", dmg = 1.5, hit = 1.3 },
	{ id = "last", name = "LAST STAND", text = "ONE LIFE EACH - THE BOSS HAS 30% LESS HEALTH", stocks = 1, hp = 0.7 },
}
-- the DAILY BREACH's difficulty (HARD) and reward
Extras.DAILY_BREACH = { tier = 2, coins = 500, xp = 500 }
-- (the same as Boss.LIST: keep in step)
local BOSSES = { "colossus", "demon", "knight", "machine", "stareater", "kagari", "wiperware" } -- (no HOPPLE: see Boss.LIST)

--- Today's DAILY BREACH (the same for everyone): { day, boss, mod }.
function Extras.dailyBreach(day)
	day = day or math.floor(os.time() / 86400)
	return { day = day, boss = BOSSES[(day % #BOSSES) + 1], mod = Extras.MODS[((day * 5 + 3) % #Extras.MODS) + 1] }
end
function Extras.modById(id)
	for _, m in Extras.MODS do
		if m.id == id then return m end
	end
	return nil
end

---------------------------------------------------------------------------- PARTY
Extras.PARTY = {
	max = 4, -- players in a party
	inviteSeconds = 30, -- how long an invite stays open
	friendBonus = 0.2, -- +20% coins in a match with a party member or a Roblox friend
}

---------------------------------------------------------------------------- TITLES
-- the earned titles: each a test on the save (d) + extra facts (vip)
Extras.TITLE_RULES = {
	["title-brawler"] = function(d) return (d.stats.wins or 0) >= 25 end,
	["title-champ"] = function(d) return (d.stats.wins or 0) >= 250 end,
	["title-colossus"] = function(d) return (d.bosses and d.bosses.colossus or 0) > 0 end,
	["title-demon"] = function(d) return (d.bosses and d.bosses.demon or 0) > 0 end,
	["title-knight"] = function(d) return (d.bosses and d.bosses.knight or 0) > 0 end,
	["title-nightmare"] = function(d)
		for _, t in d.bosses or {} do
			if t >= 3 then return true end
		end
		return false
	end,
	["title-dawn"] = function(d) return d.story ~= nil and d.story.done == true end,
	["title-party"] = function(d) return (d.stats.partyWins or 0) >= 10 end,
	["title-daily"] = function(d) return (d.stats.dailyBreaches or 0) >= 5 end,
	["title-master"] = function(d)
		local n = 0
		for _, xp in d.mastery or {} do
			if Extras.masteryLevel(xp) >= Extras.MAX_MASTERY then n += 1 end
		end
		return n >= 3
	end,
}
-- earned emotes
Extras.EMOTE_RULES = {
	["e-bossdown"] = function(d)
		for _, t in d.bosses or {} do
			if t > 0 then return true end
		end
		return false
	end,
	["e-mastered"] = function(d)
		for _, xp in d.mastery or {} do
			if Extras.masteryLevel(xp) >= Extras.MAX_MASTERY then return true end
		end
		return false
	end,
}

---------------------------------------------------------------------------- STARTER PACK / EMOTE PACK
Extras.STARTER = { coins = 1000, xpHours = 24 } -- + every EMOTE PACK emote
Extras.EMOTE_PACK_STUDIO_COINS = 1500 -- the EMOTE PACK's coin price in Studio playtests (no product id yet)

-- how often you may emote (seconds)
Extras.EMOTE_COOLDOWN = 1.5

return Extras
