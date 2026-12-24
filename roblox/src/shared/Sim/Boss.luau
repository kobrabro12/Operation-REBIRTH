-- BOSS FIGHTS: the shared machinery of a boss (port of src/stage/bossBase.js). A boss fight is a Match whose stage is
-- the boss's arena ("boss:<id>") and whose `boss` is one of these; the boss itself lives in Sim/Bosses/<Name>.luau.
-- The boss isn't a Fighter. It has health instead of a %, and:
--   - the players' attacks hit its hurt regions (`kind.hurt`): damage x the region's `mult` (weak points more, armour
--     less, 0 = can't be hurt: a clang), once per attack;
--   - it attacks with its own hitboxes, which can't be shielded (dodge them); how hard they hit scales with the
--     difficulty (TIERS);
--   - it picks its next attack from `kind.pattern(phase)` after a pause (shorter on higher difficulties), never the
--     same one twice in a row, and turns ENRAGED at half health (or `rageAt`);
--   - a player's Limit landing (any Limit) takes 10% of its health when the Limit ends;
--   - when its health runs out it dies (explosions, then it fades) and the fight is won.
-- Each boss module gives: init(B), core(B), hurt(B), pattern(B, phase), idle(B), start_<name>(B, a), atk_<name>(B, a)
-- (returns true when done), step(B) (every frame, after the attack), view(B, parts) (what the players' screens draw),
-- and optional onRage / onHurt / strikeExtra / rageLine / rageAt.

local Boss = {}
Boss.__index = Boss

-- The difficulties: your lives, the boss's health and damage (x its own), how fast it attacks, x the coins.
Boss.TIERS = {
	{ name = "NORMAL", color = 0x5ad86a, stocks = 3, hp = 1.0, dmg = 1.0, speed = 1.0, coins = 1 },
	{ name = "HARD", color = 0xffa83a, stocks = 2, hp = 1.35, dmg = 1.25, speed = 1.25, coins = 2.5 },
	{ name = "NIGHTMARE", color = 0xff3a5a, stocks = 1, hp = 1.75, dmg = 1.5, speed = 1.5, coins = 5 },
}
-- frames the boss flashes after a hit; frames between its attacks on NORMAL (divided by the tier's speed)
local FLASH, GAP = 6, { 70, 130 }
-- a hit on the boss: the attacker freezes this many frames; how long the death lasts
local HITSTOP, DEATH = 4, 150
-- the arenas write knockback growth small (1 = a heavy hit); this turns it into the fighters' scale
local GROWTH = 5.5
-- a Limit that ends near the boss: this much of its health
local SUPER = 0.1
-- more health per extra player (co-op): +60% each
local PER_PLAYER = 0.6

local KINDS = {}
-- boss id -> its module in Sim/Bosses
Boss.MODULES = { colossus = "Colossus", demon = "Karnax", knight = "Thornward", machine = "Machine", stareater = "Vesperion", hopple = "Hopple", kagari = "Kagari", wiperware = "Wiperware", vacancy = "Vacancy" }
--- The boss modules by id (filled lazily so the Bosses folder can require this one).
local function kindOf(id)
	if not KINDS[id] then
		local folder = script.Parent.Bosses
		local name = Boss.MODULES[id]
		KINDS[id] = require(folder[name])
	end
	return KINDS[id]
end

-- the bosses in the Roblox version, in BOSS FIGHTS order (I, III, IV, V, VIII, IX)
-- (HOPPLE is left out: his fight is analog horror with gore and a dark story - the game is made for ages 9+.
-- His module stays for later; put "hopple" back here (and in Extras.BOSSES) to bring him back.)
-- (no VESPERION either, for ages 9+: his fight beheads him and bursts his eye; his modules stay)
Boss.LIST = { "colossus", "demon", "knight", "machine", "kagari", "wiperware" }
-- each boss's number in the web game's BOSS FIGHTS
Boss.ROMAN = { colossus = "I", poly = "II", demon = "III", knight = "IV", machine = "V", smudge = "VI", maestro = "VII", stareater = "VIII", hopple = "IX", kagari = "X", wiperware = "XI", vacancy = "??" } -- (VACANCY: the secret boss behind THE FRONT DESK, not in BOSS FIGHTS)
--- A boss's module (its NAME, TITLE, COLOR, COINS, BLURB...).
function Boss.info(id)
	return kindOf(id)
end
Boss.module = Boss.info

--- A boss for a match: `id` (colossus / demon / knight), `tier` (1..3), `players` (how many are fighting it).
function Boss.new(match, id, tier, players)
	local K = kindOf(id)
	local T = Boss.TIERS[tier] or Boss.TIERS[1]
	local self = setmetatable({}, Boss)
	self.m, self.id, self.K, self.T, self.tier = match, id, K, T, tier
	self.max = math.round(K.HP * T.hp * (1 + PER_PLAYER * math.max(0, (players or 1) - 1)))
	self.hp, self.chip = self.max, self.max
	self.phase, self.t, self.time, self.wait = 1, 0, 0, 150
	self.atk, self.last, self.flash, self.dying, self.uid, self.rage = nil, nil, 0, 0, 0, 0
	self.seen = {}
	self.seenN = 0
	self.out = {}
	self.rng = match.rng
	K.init(self)
	return self
end

--- A random number 0..1 from the match's stream.
function Boss:rand()
	return self.rng:NextNumber()
end
--- Frames scaled by the difficulty's speed.
function Boss:sp(n)
	return math.max(1, math.round(n / self.T.speed / (self.fast or 1)))
end
--- Damage scaled by the difficulty.
function Boss:dmg(n)
	return math.round(n * self.T.dmg * (self.hitK or 1))
end
--- A fresh id for one strike (each target is hit once per id).
function Boss:sid(tag)
	self.uid += 1
	return "boss-" .. tag .. "-" .. self.uid
end
--- One boss hitbox (x1, y1, x2, y2), hitting like a hazard: `kb` = { angle, base, growth }; more = { dirX, radial }.
function Boss:bhit(id, x1, y1, x2, y2, dmg, kb, more)
	more = more or {}
	table.insert(self.out, { x1 = x1, y1 = y1, x2 = x2, y2 = y2, id = id,
		h = { dmg = self:dmg(dmg), angle = kb[1], base = kb[2] * (self.kbK or 1), growth = kb[3] * GROWTH * (self.kbK or 1), dirX = more.dirX, radial = more.radial, daze = more.daze } })
end
--- The nearest living player to x (or nil).
function Boss:nearest(x)
	x = x or 0
	local best, bd = nil, 1e9
	for _, f in self.m.fighters do
		if f.alive and f.state ~= "respawn" then
			local d = math.abs(f.x - x)
			if d < bd then best, bd = f, d end
		end
	end
	return best
end
--- Something for the players' screens: text over a point in the world.
function Boss:say(x, y, s, c)
	self.m:event({ k = "btext", x = x, y = y, s = s, c = c or 0xffffff })
end
function Boss:sfx(s)
	self.m:event({ k = "sfx", s = s })
end
function Boss:shake(a)
	self.m:event({ k = "shake", a = a })
end
function Boss:puff(x, y, c, n)
	self.m:event({ k = "puff", x = x, y = y, c = c, n = n or 4 })
end

--- One frame of the boss: its pause and attacks, the rage, the death; then its hitboxes hit the players.
function Boss:tick(playerHits)
	local K = self.K
	self.out = {}
	self.t += 1
	if self.flash > 0 then self.flash -= 1 end
	self.chip = self.chip > self.hp and math.max(self.hp, self.chip - self.max * 0.004) or self.hp
	if self.dying > 0 then
		self.dying += 1
		self:stepDeath()
		if K.step then K.step(self) end
		return
	end
	if self.m.over then return end
	if K.pre then K.pre(self) end -- (a boss that moves before it attacks: WIPERWARE)
	self.time += 1
	if self.phase == 1 and self.hp <= self.max * (K.rageAt or 0.5) then -- ENRAGED
		self.phase, self.rage, self.atk, self.wait = 2, 90, nil, 80
		if K.rageLine ~= false then self.m:event({ k = "bossRage", s = K.rageLine or "ENRAGED!" }) end
		self:sfx("roar")
		self:shake(10)
		if K.onRage then K.onRage(self) end
	end
	if self.rage > 0 then self.rage -= 1 end
	if not self.atk then
		if K.idle then K.idle(self) end
		self.wait -= 1
		if self.wait <= 0 and self:nearest() then
			local all = K.pattern(self, self.phase)
			local left = {}
			for _, n in all do
				if n ~= self.last then table.insert(left, n) end
			end
			local list = #left > 0 and left or all
			local name = list[math.floor(self:rand() * #list) + 1]
			self.atk = { name = name, t = 0, id = self.uid + 1 }
			self.uid += 1
			self.last = name
			if K["start_" .. name] then K["start_" .. name](self, self.atk) end
		end
	end
	if self.atk then
		self.atk.t += 1
		if K["atk_" .. self.atk.name](self, self.atk) then
			self.atk = nil
			self.wait = self:sp(GAP[1] + self:rand() * (GAP[2] - GAP[1])) * (self.phase == 2 and 0.7 or 1)
		end
	end
	if K.step then K.step(self) end
	self:hitPlayers()
	self:strike(playerHits or {})
end

local function overlap(a, b)
	return a.x1 < b.x2 and a.x2 > b.x1 and a.y1 < b.y2 and a.y2 > b.y1
end

--- The boss's hitboxes against the players (shields don't stop them; dodges do).
function Boss:hitPlayers()
	local m = self.m
	for _, hb in self.out do
		for _, f in m.fighters do
			if f.alive and not f:isIntangible() and f.state ~= "grabbed" and f.state ~= "seized" and f.state ~= "respawn" then
				local key = tostring(hb.id) .. ":" .. f.slot
				if not m.hits[key] and overlap(hb, f:hurtbox()) then
					m.hits[key] = true
					m.hitCount += 1
					m:applyHit(f, hb, (hb.x1 + hb.x2) / 2)
				end
			end
		end
	end
end

--- The players' attacks against the boss's hurt regions.
function Boss:strike(hbs)
	if self.dying > 0 or self.m.over then return end
	local K = self.K
	local regions = K.hurt(self)
	for _, hb in hbs do
		local o = hb.owner
		if not o or self.seen[hb.id] then continue end
		local r = nil
		for _, q in regions do
			if overlap(hb, q) then r = q break end
		end
		if not r then continue end
		self.seen[hb.id] = true
		self.seenN += 1
		local x = (math.max(hb.x1, r.x1) + math.min(hb.x2, r.x2)) / 2
		local y = (math.max(hb.y1, r.y1) + math.min(hb.y2, r.y2)) / 2
		if not r.mult or r.mult == 0 then -- armour: a clang, nothing more
			if not hb.projectile and o.hitstop < 2 then o.hitstop = 2 end
			self:puff(x, y, 0xd8e0e8, 4)
			self:sfx("shieldHit")
			if K.onArmor then K.onArmor(self, x, y) end
			continue
		end
		local d = math.max(1, (hb.h.dmg or 3) * (o.storyDmg or 1) * r.mult)
		self.hp = math.max(0, self.hp - d)
		self.flash = FLASH
		o.stats.damageDealt += d
		if not hb.projectile and not hb.soul and o.hitstop < HITSTOP then o.hitstop = HITSTOP end
		self.m:event({ k = "spark", x = x, y = y, s = math.clamp(0.6 + d / 12, 0.6, 1.8), dmg = math.round(d) })
		if r.mult > 1 then self.m:event({ k = "puff", x = x, y = y, c = 0xffd040, n = 6 }) end
		self:sfx(r.mult >= 1 and "hit" or "shieldHit")
		if K.onHurt then K.onHurt(self, r, d, o) end
		if hb.projectile and not hb.persist and hb.projectile.kill then hb.projectile:kill() end
		if self.hp <= 0 then
			self:startDeath()
			break
		end
	end
	if K.strikeExtra then K.strikeExtra(self, hbs) end
	if self.seenN > 3000 then
		self.seen, self.seenN = {}, 0
	end
end

--- A fighter's Limit ended: 10% of the boss's health, a flash and SUPER!
function Boss:superHit(f)
	if self.dying > 0 or self.m.over then return end
	local d = math.max(1, math.min(self.hp, math.round(self.max * SUPER)))
	local c = self.K.core(self)
	self.hp -= d
	self.flash = FLASH * 3
	f.stats.damageDealt += d
	self:say(c.x, c.y - 60, "SUPER! -" .. d, 0xffe060)
	self:sfx("bighit")
	self:shake(12)
	if self.hp <= 0 then self:startDeath() end
end

--- A boss's cutscene (`B.cut`, e.g. HOPPLE's HAUNTING): the match holds still (`m.frozen`) and only this runs.
function Boss:cutTick()
	self.out = {}
	self.t += 1
	if self.K.cutStep then self.K.cutStep(self) end
end

--- Health gone: the boss stops, the death plays, and the fight is won.
function Boss:startDeath()
	if self.K.preventDeath and self.K.preventDeath(self) then return end -- (WIPERWARE: DECAY MODE first)
	self.dying, self.atk = 1, nil
	self.out = {}
	self:sfx("ko")
	self:sfx("roar")
	self:shake(16)
	if self.K.onDeath then self.K.onDeath(self) end
end
--- How long its death lasts (frames).
function Boss:deathLen()
	if self.K.deathLen then return self.K.deathLen(self) end
	return self.K.DEATH or DEATH
end
--- How far into its death (0..1).
function Boss:deathK()
	return self.dying > 0 and math.min(1, self.dying / self:deathLen()) or 0
end
--- The death: explosions all over it.
function Boss:stepDeath()
	if self.K.stepDeath then return self.K.stepDeath(self) end
	if self.dying < self:deathLen() and self.dying % 7 == 0 then
		local c = self.K.core(self)
		local x = c.x + (self:rand() - 0.5) * (self.K.W or 160)
		local y = c.y + (self:rand() - 0.5) * (self.K.H or 140)
		self.m:event({ k = "spark", x = x, y = y, s = 1.6, dmg = 20 })
		self.m:event({ k = "puff", x = x, y = y, c = 0xffd040, n = 8 })
		self:sfx("bighit")
		self:shake(6)
	end
end

--- What the players' screens get every snapshot: { id, hp, max, chip, phase, flash, dying (0..1), tier, parts }.
function Boss:snap()
	local parts = {}
	self.K.view(self, parts)
	return { v = self.K.snapView and self.K.snapView(self) or nil, id = self.id, hp = math.ceil(self.hp), mx = self.max, ch = math.ceil(self.chip), ph = self.phase, fl = self.flash > 0 and 1 or 0,
		dy = math.round(self:deathK() * 100) / 100, tr = self.tier, fg = self.fog and 1 or nil, p = parts,
		cm = self.K.cam and self.K.cam(self) or nil, top = self.K.TOP }
end

-- parts for view(): pictures (BossArt parts), thick limbs, boxes and ovals, springs. L = 0 behind the arena's front, 1 in front of it.
local R = math.round
--- A picture: its anchor at (x, y), flipped, alpha 0..1, rotation (radians), scale.
function Boss.img(parts, name, x, y, L, flip, alpha, rot, scale)
	table.insert(parts, { "i", name, R(x), R(y), L or 1, flip and 1 or 0, alpha and math.round(alpha * 100) / 100 or 1, rot and math.round(rot * 100) / 100 or 0, scale and math.round(scale * 100) / 100 or 1 })
end
--- A thick line with a dark outline (w wide), c = its colour, hi = a highlight stripe colour (or 0).
function Boss.limb(parts, x1, y1, x2, y2, w, c, hi, L)
	table.insert(parts, { "l", R(x1), R(y1), R(x2), R(y2), R(w), c, hi or 0, L or 1 })
end
--- A box (x, y = top-left), or an oval (x, y = centre) when `oval`.
function Boss.box(parts, x, y, w, h, c, alpha, L, oval)
	table.insert(parts, { oval and "o" or "r", R(x), R(y), R(w), R(h), c, alpha and math.round(alpha * 100) / 100 or 1, L or 1 })
end
--- A coiled spring from (x1, y1) to (x2, y2).
function Boss.spring(parts, x1, y1, x2, y2, L)
	table.insert(parts, { "z", R(x1), R(y1), R(x2), R(y2), L or 1 })
end
--- Words in the world.
function Boss.text(parts, x, y, s, c)
	table.insert(parts, { "t", R(x), R(y), s, c })
end

return Boss
