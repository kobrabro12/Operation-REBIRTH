-- Operation REBIRTH (Roblox) - rules and settings shared by the server and the players.
-- All speeds are game pixels per frame and all timings are frames, at a fixed 60 steps a second,
-- exactly like the web game (src/config.js), so the fighters' data carries straight over.

local Config = {}

-- the game's view in game pixels (the screen shows this much at zoom 1)
Config.VIEW_W = 640
Config.VIEW_H = 360
Config.STEP = 1 / 60

Config.PHYS = {
	gravity = 0.42,
	maxFall = 6.5,
	fastFall = 9.5,
	hitstunGravity = 0.35, -- fraction of gravity while flying from a hit
	launchDecay = 0.075, -- launch speed lost per frame
	hitstunPerKb = 4, -- hitstun frames per unit of knockback
	tumbleKb = 6, -- knockback above this sends the target tumbling
}

-- crossing these lines is a KO
Config.BLAST = { left = -600, right = 600, top = -380, bottom = 320 }

-- a fighter's Limit unlocks after taking this much damage
Config.LIMIT_MAX = 100

-- CPU players: how fast they react (frames), how often they attack / shield, how well they aim
Config.DIFFICULTY = {
	{ name = "EASY", react = 26, aggression = 0.35, shieldChance = 0.08, accuracy = 0.6, mash = 0.08 },
	{ name = "MEDIUM", react = 14, aggression = 0.6, shieldChance = 0.22, accuracy = 0.8, mash = 0.18 },
	{ name = "HARD", react = 6, aggression = 0.85, shieldChance = 0.4, accuracy = 0.95, mash = 0.32 },
}

-- one colour per player slot (HUD plates, name tags)
Config.SLOT_COLORS = {
	Color3.fromRGB(255, 90, 90),
	Color3.fromRGB(79, 168, 255),
	Color3.fromRGB(255, 211, 79),
	Color3.fromRGB(94, 224, 122),
}

-- matches
Config.MATCH = {
	stocks = 3, -- lives per player
	seconds = 240, -- time limit (most stocks, then least damage, wins)
	cpuLevel = 2, -- CPUs that fill empty slots (1 easy .. 3 hard)
	resultsSeconds = 14, -- the results screen, before everyone is back in the lobby
	items = true, -- items drop from the sky in arena matches (Sim/Items; the web game's default)
}

-- the lobby: THE SKY CITY (Generated/LobbyMap, drawn by tools/roblox/lobby_art.py). Its queue pads are the arena's
-- three gates (x, y in game pixels), and its menu spots open the locker, shop, pass, challenges and the hall.
Config.LOBBY_STAGE = "sky-city"
local LobbyMap = require(script.Parent.Generated.LobbyMap)
Config.PADS = {}
for _, p in LobbyMap.pads do
	table.insert(Config.PADS, { id = p.id, name = p.name, x = p.x, y = p.y, w = p.w, players = p.players, sub = p.sub, color = Color3.fromRGB(p.color[1], p.color[2], p.color[3]) })
end
Config.SPOTS = {}
for _, p in LobbyMap.spots do
	table.insert(Config.SPOTS, { id = p.id, name = p.name, x = p.x, y = p.y, w = p.w, color = Color3.fromRGB(p.color[1], p.color[2], p.color[3]) })
end
-- the parts of the city the camera keeps to (the city, THE UNDERCITY) and THE UNDERCITY's way in: kneel (hold down)
-- on NEON ALLEY's sewer grate this many frames
Config.ZONES = LobbyMap.zones
Config.SECRET = LobbyMap.secret
Config.SECRET_KNEEL = 150
-- THE BACKROOMS' way in (HUM's hints): stand perfectly still under the buzzing light on NEON ALLEY's sign roof
-- (`Config.SECRET.light`) this many frames - no stick, no buttons
Config.SECRET_STILL = 1200
-- music for the parts of the city (asset ids; 0 = not uploaded yet, plays nothing). The files: roblox/build/music/
-- (undercity.ogg from tools/audio/undercity_music.py, backrooms.ogg = the web game's Backrooms theme)
-- THE BACKROOMS' levels: backrooms = LEVEL 0 (backrooms.ogg), concrete = LEVEL 1 (concrete_halls.ogg), pool = LEVEL 2
-- (deep_end.ogg), party = LEVEL 3 (never_party.ogg), field = LEVEL 4 (far_field.ogg) - tools/audio/*_music.py
Config.MUSIC = { city = 0, under = 0, backrooms = 0, concrete = 0, pool = 0, party = 0, field = 0 }
-- which Config.MUSIC track each camera zone plays (zones not listed play the track named after them)
Config.ZONE_MUSIC = { br1 = "concrete", br2 = "pool", br3 = "party", br4 = "field", br5 = "backrooms", br6 = "backrooms", br9 = "backrooms", br11 = "backrooms", brrun = "backrooms" }
-- THE BACKROOMS' four levels (Generated/LobbyMap: rifts, almond water, mementos, the pool) and their rules
-- (server/Features/Backrooms.luau)
Config.BACKROOMS = LobbyMap.backrooms
Config.BR = {
	riftsPerLevel = 2, -- NOCLIP RIFTS open in each level at once
	riftSpeed = 2.4, -- how fast you must be moving (pixels a frame) to slip through one
	waterCoins = 15, -- coins for the first to grab a level's ALMOND WATER
	waterDaily = 40, -- bottles a day that pay coins (after that they're just water)
	darkFrom = 480, darkTo = 900, -- LEVEL 1's lights are out between these frames of each SHIFT
	swimFall = 1.4, -- fastest you sink in LEVEL 2's pool
	mementoCoins = 250, -- coins for each MEMENTO found (once)
	allCoins = 1000, -- coins for finding all four
}
-- the TRADING POST (server/Features/Trade)
Config.TRADE = {
	maxItems = 8, -- things each side can put in one trade
	maxCoins = 100000, -- coins each side can add
	requestSeconds = 30, -- a trade request waits this long for an answer
	cooldown = 4, -- seconds between requests from one player
	confirmSeconds = 3, -- once both are READY, CONFIRM unlocks after this (so nobody swaps something at the last second)
}
Config.PAD_JOIN_FRAMES = 45 -- standing on a pad this long joins its queue
Config.QUEUE_WAIT = 12 -- seconds a queue waits for more players before CPUs fill the rest
Config.VOTE_SECONDS = 10 -- the stage vote before every match (ends early once everyone has voted)
Config.VOTE_CHOICES = 3 -- stages on the ballot

-- Robux things. Make each one in the Creator Dashboard (Monetization), then put its ID here.
-- 0 = not set up yet: the buttons say so (and in Studio they work with coins, so everything can be tested).
Config.GAMEPASS = {
	VIP = 2129894691, -- gold name tag, 1.5x coins, the VOID name plate and SOUL FLAME KO effect
	PREMIUM_PASS = 2132078600, -- this season's premium battle pass track
	XP2X = 2130620650, -- double battle pass XP from matches and challenges
	COINS2X = 2129086714, -- double coins from matches (stacks with VIP)
}
Config.PRODUCTS = {
	COINS_500 = 0,
	COINS_1500 = 0,
	SKIP_TIER = 0,
	STARTER_PACK = 0, -- one time: 1000 coins, the EMOTE PACK and 24 h of 2x XP (Shared/Extras STARTER)
	EMOTE_PACK = 0, -- every EMOTE PACK emote (ON FIRE!, CLUTCH!, GOOD LUCK!, <3)
}
-- price shown on each button (set the same price in the dashboard)
Config.ROBUX_PRICE = { VIP = 299, PREMIUM_PASS = 399, XP2X = 199, COINS2X = 249, COINS_500 = 49, COINS_1500 = 129, SKIP_TIER = 75, STARTER_PACK = 99, EMOTE_PACK = 149 }
-- coins each developer product gives
Config.PRODUCT_COINS = { COINS_500 = 500, COINS_1500 = 1500 }

-- Badges: make each in the Creator Dashboard (Badges) and put its ID here (0 = skipped).
-- WIPERWARE's voice: Mason's clips (public/assets/audio/wiperware/<name>.ogg) once uploaded in the Creator Hub
-- (0 = silent: his talking face still mouths them)
Config.WIPER_VOICE = { death = 0, wipe = 0, mistake = 0, bored = 0, kill_1 = 0 }

Config.BADGES = {
	FIRST_BLOOD = 0, -- win your first online match
	FIRST_KO = 0,
	LIMIT_BREAK = 0, -- land a Limit
	CENTURION = 0, -- 100 KOs
	FLAWLESS = 0, -- win without losing a stock
	TIER_10 = 0, -- reach battle pass tier 10
	BOSS_COLOSSUS = 0, -- beat THE CLOCKWORK COLOSSUS
	BOSS_KARNAX = 0, -- beat KARNAX
	BOSS_THORNWARD = 0, -- beat THORNWARD
	BOSS_MACHINE = 0, -- beat BEIGE.EXE
	BOSS_HOPPLE = 0, -- beat HOPPLE
	BOSS_STAREATER = 0, -- beat VESPERION
	BOSS_KAGARI = 0, -- beat KAGARI
	BOSS_WIPERWARE = 0, -- beat WIPERWARE
	NIGHTMARE = 0, -- beat a boss on NIGHTMARE
	DAILY_BREACH = 0, -- clear a DAILY BREACH
	STORY_DONE = 0, -- finish STORY MODE
	STREAK_7 = 0, -- log in 7 days in a row
	MASTERY_10 = 0, -- reach mastery 10 with a fighter
	PARTY_WIN = 0, -- win a match with your party
	CLASSIC_CLEAR = 0, -- clear CLASSIC MODE (earn a CLASSIC TROPHY)
	SECRET_UNDERCITY = 0, -- find the way into THE UNDERCITY
	FIRST_TRADE = 0, -- finish a trade at the TRADING POST
	SECRET_BACKROOMS = 0, -- slip into THE BACKROOMS
	BACKROOMS_ALL = 0, -- find all four MEMENTOS in THE BACKROOMS
	BACKROOMS_RUN = 0, -- survive LEVEL ! and reach THE FRONT DESK
	BOSS_VACANCY = 0, -- beat the secret boss VACANCY
}

-- coins and battle pass XP from a match
Config.REWARDS = {
	coinsWin = 60,
	coinsPlay = 25,
	coinsKO = 15,
	dailyFirstWin = 50,
	vipMultiplier = 1.5,
	xpWin = 300,
	xpPlay = 120,
	xpKO = 40,
}

Config.SEASON = {
	name = "SEASON 1: THE LONG NIGHT",
	tiers = 30,
	xpPerTier = 1000,
	endsUtc = 1801526400, -- 2027-02-01: when the season ends (shown as a countdown)
	premiumCoinsInStudio = 3000, -- Studio test price while PREMIUM_PASS isn't set up
}

-- Studio playtests: also put a few CPU "players" in the lobby so it doesn't feel empty
Config.LOBBY_BOTS_IN_STUDIO = 4

return Config
