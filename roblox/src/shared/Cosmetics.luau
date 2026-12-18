-- Operation REBIRTH (Roblox) - every cosmetic, the battle pass track and the challenges.
-- An item's `get` says how it's unlocked: "free", { coins = n }, { pass = tier, premium = bool }, or { vip = true }.

local Cosmetics = {}

Cosmetics.RARITY = {
	COMMON = Color3.fromRGB(150, 156, 170),
	RARE = Color3.fromRGB(70, 150, 255),
	EPIC = Color3.fromRGB(175, 90, 255),
	LEGENDARY = Color3.fromRGB(255, 190, 40),
	MIRACLE = Color3.fromRGB(255, 90, 200),
}
Cosmetics.RARITY_ORDER = { "COMMON", "RARE", "EPIC", "LEGENDARY", "MIRACLE" }

-- the playable fighters (ids match src/fighters/ in the web game)
Cosmetics.FIGHTERS = {
	{ id = "soul-summoner", name = "SOUL SUMMONER", blurb = "Zoner. Fireballs, curses, a soul army." },
	{ id = "mr-wake", name = "MR WAKE", blurb = "Trickster. Void orbs, drifting souls, a shadow pool." },
	{ id = "hero-knight", name = "LACY", blurb = "Swordfighter. A charged home-run swing, a spinning sword, a counter." },
	{ id = "nu", name = "NU", blurb = "Frontman. Walls of sound, a mic on a cord, an amp that drops from the sky." },
	{ id = "aero", name = "AERO", blurb = "Floaty. Bubbles that trap, a boomerang fish, a little computer helper." },
	{ id = "gnash", name = "GNASH", blurb = "Heavy. A giant axe he throws, a psycho scream, ground-shaking slams." },
	{ id = "lumen", name = "LUMEN", blurb = "Star caster. Plants stars, fires comets, blinks through the sky." },
	{ id = "vanta", name = "VANTA", blurb = "Neon samurai. A quick-draw cut, ghost dashes with echoes, a save state." },
	{ id = "kami", name = "KAMI", blurb = "Paper fighter. Homing cranes, a paper cut dash, a paper wall counter." },
	{ id = "vitrail", name = "VITRAIL", blurb = "Glass monk. Fire, ice, lightning and a void that pulls you in." },
	{ id = "null", name = "NULL", blurb = "Swordsman. Moon slashes, a counter cut, a blade he rides upward." },
	{ id = "melodie", name = "MELODIE", blurb = "Songblade. Resonance rings, a mirror step behind you, a stun guard." },
}

-- kind: costume | ko | plate | trail
Cosmetics.ITEMS = {
	-- Soul Summoner
	{ id = "ss-default", kind = "costume", fighter = "soul-summoner", look = "default", name = "DEFAULT", rarity = "COMMON", get = "free" },
	{ id = "ss-storm", kind = "costume", fighter = "soul-summoner", look = "storm", name = "STORMCALLER", rarity = "RARE", get = { coins = 1200 } },
	{ id = "ss-aurora", kind = "costume", fighter = "soul-summoner", look = "aurora", name = "AURORA", rarity = "EPIC", get = { coins = 2500 } },
	{ id = "ss-celestial", kind = "costume", fighter = "soul-summoner", look = "celestial", name = "CELESTIAL", rarity = "EPIC", get = { pass = 10, premium = true } },
	{ id = "ss-eclipse", kind = "costume", fighter = "soul-summoner", look = "eclipse", name = "ECLIPSE", rarity = "MIRACLE", get = { pass = 30, premium = true } },
	-- Mr Wake
	{ id = "mw-default", kind = "costume", fighter = "mr-wake", look = "default", name = "DEFAULT", rarity = "COMMON", get = "free" },
	{ id = "mw-roses", kind = "costume", fighter = "mr-wake", look = "roses", name = "ROSEBUD", rarity = "RARE", get = { coins = 1200 } },
	{ id = "mw-sakura", kind = "costume", fighter = "mr-wake", look = "sakura", name = "SAKURA", rarity = "RARE", get = { pass = 12, premium = false } },
	{ id = "mw-vampire", kind = "costume", fighter = "mr-wake", look = "vampire", name = "VAMPIRE", rarity = "EPIC", get = { coins = 2500 } },
	{ id = "mw-pharaoh", kind = "costume", fighter = "mr-wake", look = "pharaoh", name = "SUN PHARAOH", rarity = "LEGENDARY", get = { pass = 22, premium = true } },
	-- hero-knight
	{ id = "hk-default", kind = "costume", fighter = "hero-knight", look = "default", name = "DEFAULT", rarity = "COMMON", get = "free" },
	{ id = "hk-samurai", kind = "costume", fighter = "hero-knight", look = "samurai", name = "SAMURAI", rarity = "RARE", get = { coins = 1500 } },
	{ id = "hk-cyber", kind = "costume", fighter = "hero-knight", look = "cyber", name = "CYBERBLADE", rarity = "EPIC", get = { pass = 13, premium = true } },
	-- nu
	{ id = "nu-default", kind = "costume", fighter = "nu", look = "default", name = "DEFAULT", rarity = "COMMON", get = "free" },
	{ id = "nu-inferno", kind = "costume", fighter = "nu", look = "inferno", name = "INFERNO", rarity = "RARE", get = { coins = 1200 } },
	{ id = "nu-street", kind = "costume", fighter = "nu", look = "street", name = "BLOCK BOSS", rarity = "RARE", get = { pass = 6, premium = false } },
	-- aero
	{ id = "aero-default", kind = "costume", fighter = "aero", look = "default", name = "DEFAULT", rarity = "COMMON", get = "free" },
	{ id = "aero-midnight", kind = "costume", fighter = "aero", look = "midnight", name = "MIDNIGHT", rarity = "RARE", get = { coins = 1500 } },
	{ id = "aero-sunset", kind = "costume", fighter = "aero", look = "sunset", name = "SUNSET", rarity = "EPIC", get = { pass = 17, premium = true } },
	-- gnash
	{ id = "gn-default", kind = "costume", fighter = "gnash", look = "default", name = "DEFAULT", rarity = "COMMON", get = "free" },
	{ id = "gn-arcade", kind = "costume", fighter = "gnash", look = "arcade", name = "HIGH SCORE", rarity = "EPIC", get = { coins = 2000 } },
	{ id = "gn-gravemoon", kind = "costume", fighter = "gnash", look = "gravemoon", name = "GRAVEMOON", rarity = "LEGENDARY", get = { pass = 25, premium = true } },
	-- lumen
	{ id = "lm-default", kind = "costume", fighter = "lumen", look = "default", name = "DEFAULT", rarity = "COMMON", get = "free" },
	{ id = "lm-nebula", kind = "costume", fighter = "lumen", look = "nebula", name = "NEBULA", rarity = "RARE", get = { coins = 1500 } },
	{ id = "lm-phoenix", kind = "costume", fighter = "lumen", look = "phoenix", name = "PHOENIX", rarity = "LEGENDARY", get = { pass = 29, premium = true } },
	-- vanta
	{ id = "vt-default", kind = "costume", fighter = "vanta", look = "default", name = "DEFAULT", rarity = "COMMON", get = "free" },
	{ id = "vt-redline", kind = "costume", fighter = "vanta", look = "redline", name = "REDLINE", rarity = "RARE", get = { coins = 1500 } },
	{ id = "vt-chrome", kind = "costume", fighter = "vanta", look = "chrome", name = "CHROME", rarity = "EPIC", get = { pass = 21, premium = true } },
	-- kami
	{ id = "km-default", kind = "costume", fighter = "kami", look = "default", name = "DEFAULT", rarity = "COMMON", get = "free" },
	{ id = "km-gold", kind = "costume", fighter = "kami", look = "gold", name = "GOLD LEAF", rarity = "RARE", get = { pass = 16, premium = false } },
	{ id = "km-kitsune", kind = "costume", fighter = "kami", look = "kitsune", name = "KITSUNE", rarity = "EPIC", get = { coins = 2500 } },
	-- vitrail
	{ id = "vr-default", kind = "costume", fighter = "vitrail", look = "default", name = "DEFAULT", rarity = "COMMON", get = "free" },
	{ id = "vr-ember", kind = "costume", fighter = "vitrail", look = "ember", name = "THE BURNING ROSE", rarity = "RARE", get = { coins = 1500 } },
	{ id = "vr-abyss", kind = "costume", fighter = "vitrail", look = "abyss", name = "THE DROWNED WINDOW", rarity = "EPIC", get = { pass = 23, premium = true } },
	-- null
	{ id = "nl-default", kind = "costume", fighter = "null", look = "default", name = "DEFAULT", rarity = "COMMON", get = "free" },
	{ id = "nl-crystal", kind = "costume", fighter = "null", look = "crystal", name = "CRYSTAL HERO", rarity = "RARE", get = { pass = 11, premium = false } },
	{ id = "nl-reaper", kind = "costume", fighter = "null", look = "reaper", name = "REAPER", rarity = "LEGENDARY", get = { pass = 27, premium = true } },
	-- melodie
	{ id = "ml-default", kind = "costume", fighter = "melodie", look = "default", name = "DEFAULT", rarity = "COMMON", get = "free" },
	{ id = "ml-astral", kind = "costume", fighter = "melodie", look = "astral", name = "ASTRAL", rarity = "EPIC", get = { coins = 3000 } },
	{ id = "ml-seraph", kind = "costume", fighter = "melodie", look = "seraph", name = "SERAPH", rarity = "EPIC", get = { pass = 19, premium = true } },
	-- KO effects (play where your opponent flies off the screen)
	{ id = "ko-burst", kind = "ko", name = "BURST", rarity = "COMMON", get = "free" },
	{ id = "ko-fireworks", kind = "ko", name = "FIREWORKS", rarity = "COMMON", get = { pass = 3, premium = false } },
	{ id = "ko-grave", kind = "ko", name = "GRAVESTONE", rarity = "RARE", get = { coins = 800 } },
	{ id = "ko-star", kind = "ko", name = "STAR KO", rarity = "RARE", get = { pass = 15, premium = false } },
	{ id = "ko-shatter", kind = "ko", name = "PIXEL SHATTER", rarity = "EPIC", get = { pass = 7, premium = true } },
	{ id = "ko-bluescreen", kind = "ko", name = "BLUE SCREEN", rarity = "LEGENDARY", get = { pass = 18, premium = true } },
	{ id = "ko-soulflame", kind = "ko", name = "SOUL FLAME", rarity = "MIRACLE", get = { vip = true } },
	-- name plates (your HUD plate in matches and your tag in the lobby)
	{ id = "plate-basic", kind = "plate", name = "STANDARD", rarity = "COMMON", get = "free", color = Color3.fromRGB(16, 14, 24), trim = nil },
	{ id = "plate-neon", kind = "plate", name = "NEON", rarity = "RARE", get = { coins = 800 }, color = Color3.fromRGB(10, 18, 30), trim = Color3.fromRGB(60, 255, 230) },
	{ id = "plate-gold", kind = "plate", name = "GOLD TRIM", rarity = "RARE", get = { pass = 9, premium = false }, color = Color3.fromRGB(30, 22, 8), trim = Color3.fromRGB(255, 205, 60) },
	{ id = "plate-royal", kind = "plate", name = "ROYAL", rarity = "EPIC", get = { pass = 14, premium = true }, color = Color3.fromRGB(36, 12, 50), trim = Color3.fromRGB(200, 120, 255) },
	{ id = "plate-void", kind = "plate", name = "VOID", rarity = "MIRACLE", get = { vip = true }, color = Color3.fromRGB(4, 2, 10), trim = Color3.fromRGB(255, 90, 200) },
	-- trails (behind you while you run and fly)
	{ id = "trail-none", kind = "trail", name = "NONE", rarity = "COMMON", get = "free" },
	{ id = "trail-sparks", kind = "trail", name = "SOUL SPARKS", rarity = "RARE", get = { pass = 5, premium = true }, colors = { Color3.fromRGB(120, 200, 255), Color3.fromRGB(230, 245, 255) } },
	{ id = "trail-petals", kind = "trail", name = "PETALS", rarity = "RARE", get = { coins = 1000 }, colors = { Color3.fromRGB(255, 150, 190), Color3.fromRGB(255, 220, 235) } },
	{ id = "trail-pixels", kind = "trail", name = "PIXELS", rarity = "EPIC", get = { pass = 20, premium = false }, colors = { Color3.fromRGB(255, 80, 120), Color3.fromRGB(60, 255, 220), Color3.fromRGB(255, 230, 90) } },
	{ id = "trail-flames", kind = "trail", name = "FLAMES", rarity = "LEGENDARY", get = { pass = 26, premium = true }, colors = { Color3.fromRGB(255, 120, 40), Color3.fromRGB(255, 220, 80) } },
}

Cosmetics.BY_ID = {}
for _, it in Cosmetics.ITEMS do
	Cosmetics.BY_ID[it.id] = it
end

-- what everyone starts with equipped
Cosmetics.DEFAULT_EQUIP = {
	fighter = "soul-summoner",
	costume = { ["soul-summoner"] = "ss-default", ["mr-wake"] = "mw-default",
		["hero-knight"] = "hk-default", ["nu"] = "nu-default", ["aero"] = "aero-default", ["gnash"] = "gn-default", ["lumen"] = "lm-default", ["vanta"] = "vt-default", ["kami"] = "km-default", ["vitrail"] = "vr-default", ["null"] = "nl-default", ["melodie"] = "ml-default" },
	ko = "ko-burst",
	plate = "plate-basic",
	trail = "trail-none",
}

-- The battle pass: a free and a premium reward on every tier. Items listed with get.pass above are placed by it;
-- the other tiers pay coins.
Cosmetics.PASS = {}
do
	local tiers = 30
	for t = 1, tiers do
		Cosmetics.PASS[t] = { free = { coins = (t % 5 == 0) and 300 or 150 }, premium = { coins = (t % 5 == 0) and 600 or 250 } }
	end
	for _, it in Cosmetics.ITEMS do
		if type(it.get) == "table" and it.get.pass then
			local slot = it.get.premium and "premium" or "free"
			Cosmetics.PASS[it.get.pass][slot] = { item = it.id }
		end
	end
end

-- Challenges. stat = what counts (see Rewards on the server); a new set each day / week.
Cosmetics.DAILY_POOL = {
	{ id = "d-win2", text = "Win 2 matches", stat = "wins", goal = 2, xp = 300 },
	{ id = "d-play3", text = "Play 3 matches", stat = "matches", goal = 3, xp = 250 },
	{ id = "d-ko5", text = "KO 5 players", stat = "kos", goal = 5, xp = 250 },
	{ id = "d-spko3", text = "KO 3 players with a special", stat = "specialKos", goal = 3, xp = 300 },
	{ id = "d-limit2", text = "Use your Limit 2 times", stat = "limits", goal = 2, xp = 200 },
	{ id = "d-dmg300", text = "Deal 300% damage", stat = "damage", goal = 300, xp = 250 },
	{ id = "d-ss2", text = "Win 2 matches as Soul Summoner", stat = "winsSS", goal = 2, xp = 350 },
	{ id = "d-mw2", text = "Win 2 matches as Mr Wake", stat = "winsMW", goal = 2, xp = 350 },
}
Cosmetics.WEEKLY_POOL = {
	{ id = "w-win10", text = "Win 10 matches", stat = "wins", goal = 10, xp = 1200 },
	{ id = "w-ko40", text = "KO 40 players", stat = "kos", goal = 40, xp = 1000 },
	{ id = "w-flawless", text = "Win a match without losing a stock", stat = "flawless", goal = 1, xp = 800 },
	{ id = "w-limit10", text = "Use your Limit 10 times", stat = "limits", goal = 10, xp = 900 },
	{ id = "w-online5", text = "Win 5 matches against real players", stat = "pvpWins", goal = 5, xp = 1500 },
	{ id = "w-dmg2000", text = "Deal 2000% damage", stat = "damage", goal = 2000, xp = 1000 },
}
Cosmetics.DAILY_COUNT = 3
Cosmetics.WEEKLY_COUNT = 3

-- picks `count` challenges from a pool the same way for everyone, from a day / week number
function Cosmetics.pick(pool: { any }, count: number, seed: number): { any }
	local rng = Random.new(seed)
	local idx = {}
	for i = 1, #pool do
		idx[i] = i
	end
	for i = #idx, 2, -1 do
		local j = rng:NextInteger(1, i)
		idx[i], idx[j] = idx[j], idx[i]
	end
	local out = {}
	for i = 1, math.min(count, #idx) do
		out[i] = pool[idx[i]]
	end
	return out
end

-- today's and this week's numbers (UTC), used as the challenge seeds
function Cosmetics.dayNumber(): number
	return math.floor(os.time() / 86400)
end
function Cosmetics.weekNumber(): number
	return math.floor((os.time() / 86400 + 3) / 7) -- weeks start on Monday
end

return Cosmetics
