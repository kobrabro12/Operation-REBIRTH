-- ITEMS (port of src/items/items.js): they drop from the sky every 10-16 seconds (at most 2 out); walk over one to use it.
--   SOUL HEART    heals 25%                                      helpful
--   LIMIT ORB     fills half of your Limit gauge                  helpful
--   CURSED SKULL  8 s curse: slower and 30% weaker attacks        harmful
--   SWIFT FEATHER 8 s: faster on foot and in the air, plus an extra mid-air jump
--   STAR CANDY    5 s of invincibility: hits pass straight through, and you glow every colour
--   MYSTERY BOX   one of the above at random - or TA-DA!, a burst of cards that launches everyone else near you
-- A match that has items makes one spawner (`Match.items`); Match steps it after the fighters and snapshots it as `it`.

local Shared = script.Parent.Parent
local Config = require(Shared.Config)

local Items = {}
Items.__index = Items

Items.TYPES = { "heart", "orb", "skull", "feather", "star", "box" }
-- how often each drops
local WEIGHTS = { heart = 3, orb = 2, skull = 2, feather = 2, star = 1, box = 2 }
Items.NAMES = { heart = "SOUL HEART", orb = "LIMIT ORB", skull = "CURSED SKULL", feather = "SWIFT FEATHER", star = "STAR CANDY", box = "MYSTERY BOX" }
-- the pop-up colour of each item's name (hex)
local NAME_COLORS = { skull = 0xb07ad0, heart = 0xff6b88, orb = 0x78a0c6, feather = 0x5ee07a, star = 0xf3c358 }
-- MYSTERY BOX: what opening it can do (weights - the other items' effects, or TA-DA!), and TA-DA!'s reach and hit
local MYSTERY = { odds = { { "heart", 2 }, { "orb", 2 }, { "feather", 2 }, { "star", 1 }, { "skull", 2 }, { "tada", 3 } }, reach = 90,
	hit = { dmg = 10, angle = 70, base = 4.6, growth = 4.4 } }
-- how long each effect lasts (frames)
Items.TIME = { curse = 480, swift = 480, star = 300 }
-- the first drop (frames), then one every `every` + up to `extra`; how long one lies there before vanishing
local TIMER = { first = 420, every = 600, extra = 360, life = 900 }
-- the 8 x 8 pixel pictures (the players' screens draw them; o = outline ... see COLORS)
Items.MAPS = {
	heart = { ".oo..oo.", "orrooRro", "orrrrRro", "orrrrrro", ".orrrro.", "..orro..", "...oo...", "........" },
	orb = { "..oooo..", ".obbwwo.", "obbbbwbo", "obbbbbbo", "oddbbbbo", "odddbbdo", ".odddbo.", "..oooo.." },
	skull = { ".oooooo.", "owwwwwwo", "owoowoow", "owoowoow", "owwwwwwo", ".owowow.", ".oooooo.", "........" },
	feather = { ".....oo.", "....ofgo", "...ofggo", "..ofggo.", ".ofggo..", ".oggo...", "oo.o....", "o......." },
	star = { "...oo...", "...yy...", "oooyyooo", "oyyYYyyo", ".oyYYyo.", ".oyyyyo.", "oyo..oyo", "oo....oo" },
	box = { "oooooooo", "oyyyyyyo", "oppwwppo", "opwppwpo", "oppwwppo", "opppwppo", "oyypwyyo", "oooooooo" },
}
Items.COLORS = { o = 0x1a1020, r = 0xff3b5c, R = 0xffb0c0, b = 0x78a0c6, w = 0xf0f2f3, d = 0x076cc2, f = 0xf0f2f3, g = 0x5ee07a, y = 0xf3c358, Y = 0xfff4b0, p = 0x8a40d0 }

--- A spawner for one match.
function Items.new(match)
	local self = setmetatable({}, Items)
	self.m = match
	self.list = {}
	self.timer = TIMER.first
	self.n = 0
	return self
end

--- Picks from { {key, weight}, ... } with the match's random numbers.
local function weighted(rng, pairs_)
	local total = 0
	for _, p in pairs_ do total += p[2] end
	local r = rng:NextNumber() * total
	for _, p in pairs_ do
		r -= p[2]
		if r < 0 then return p[1] end
	end
	return pairs_[#pairs_][1]
end

--- One frame: maybe drop a new item, then let each fall, wait, blink out or be picked up.
function Items:step()
	local m = self.m
	local alive = {}
	for _, it in self.list do
		if it.alive then table.insert(alive, it) end
	end
	self.list = alive
	self.timer -= 1
	if self.timer <= 0 then
		self.timer = TIMER.every + math.floor(m.rng:NextNumber() * TIMER.extra)
		if #self.list < 2 then
			local list = {}
			for _, k in Items.TYPES do table.insert(list, { k, WEIGHTS[k] }) end
			self.n += 1
			table.insert(self.list, { id = self.n, type = weighted(m.rng, list), x = math.round(-240 + m.rng:NextNumber() * 480), y = -320, vy = 0, t = 0, life = TIMER.life, grounded = false, alive = true })
		end
	end
	for _, it in self.list do
		if it.alive then self:stepOne(it) end
	end
end

--- One item's frame: fall onto a platform, time out, or be touched.
function Items:stepOne(it)
	local m = self.m
	it.t += 1
	if not it.grounded then
		it.vy = math.min(3, it.vy + 0.15)
		local py = it.y
		it.y += it.vy
		for _, p in m.stage.platforms do
			if it.x >= p.x1 and it.x <= p.x2 and py <= p.y and it.y >= p.y then
				it.y, it.grounded, it.vy = p.y, true, 0
			end
		end
		if it.y > 400 then it.alive = false end
	end
	it.life -= 1
	if it.life <= 0 then it.alive = false end
	for _, f in m.fighters do
		if not it.alive then break end
		if f.alive and f.state ~= "respawn" and math.abs(f.x - it.x) < 18 and it.y > f.y - f.def.body.h - 6 and it.y < f.y + 8 then
			self:apply(it, f)
		end
	end
end

--- Whoever touches it gets its effect (the MYSTERY BOX picks one first, or goes TA-DA!).
function Items:apply(it, f)
	local m = self.m
	local kind = it.type
	it.alive = false
	if kind == "box" then
		m:event({ k = "sfx", s = "ding" })
		m:event({ k = "puff", x = f.x, y = f.y - 30, c = 0x8a40d0, n = 14 })
		kind = weighted(m.rng, MYSTERY.odds)
		if kind == "tada" then -- a burst of playing cards launches everyone else close by
			m:event({ k = "sfx", s = "bighit" })
			m:event({ k = "shake", a = 6 })
			m:event({ k = "cards", x = f.x, y = f.y - 30 })
			for _, o in m.fighters do
				if o ~= f and o.alive and o.state ~= "respawn" and (o.team == nil or o.team ~= f.team) and math.sqrt((o.x - f.x) ^ 2 + (o.y - f.y) ^ 2) < MYSTERY.reach then
					local dir = math.sign(o.x - f.x)
					m:applyHit(o, { h = MYSTERY.hit, owner = f, facing = dir ~= 0 and dir or 1, id = "box" .. m.frame .. ":" .. o.slot }, f.x)
				end
			end
			m:event({ k = "text", slot = f.slot, s = "TA-DA!", c = 0xb070f0 })
			return
		end
	end
	if kind == "heart" then
		f.percent = math.max(0, f.percent - 25)
		m:event({ k = "sfx", s = "item" })
		m:event({ k = "puff", x = f.x, y = f.y - 30, c = 0xff3b5c, n = 10 })
	elseif kind == "orb" then
		f.limit = math.min(Config.LIMIT_MAX, f.limit + 50)
		m:event({ k = "sfx", s = "item" })
		m:event({ k = "puff", x = f.x, y = f.y - 30, c = 0x78a0c6, n = 10 })
	elseif kind == "feather" then
		f.swift = Items.TIME.swift
		f.jumpsLeft = math.max(f.jumpsLeft, 2)
		m:event({ k = "sfx", s = "djump" })
		m:event({ k = "puff", x = f.x, y = f.y - 30, c = 0x5ee07a, n = 12 })
	elseif kind == "star" then
		f.star = Items.TIME.star
		m:event({ k = "sfx", s = "limitready" })
		m:event({ k = "puff", x = f.x, y = f.y - 30, c = 0xf3c358, n = 16 })
	else
		f.curse = Items.TIME.curse
		m:event({ k = "sfx", s = "curse" })
		m:event({ k = "puff", x = f.x, y = f.y - 30, c = 0xb07ad0, n = 12 })
	end
	m:event({ k = "text", slot = f.slot, s = Items.NAMES[kind], c = NAME_COLORS[kind] })
end

--- What the screens draw: { id, type, x, y, blink } per item (y bobs once it has landed).
function Items:snap()
	local out = {}
	for _, it in self.list do
		if it.alive then
			local y = it.y - (it.grounded and math.abs(math.sin(it.t * 0.08)) * 3 or 0)
			table.insert(out, { it.id, it.type, math.round(it.x), math.round(y), (it.life < 150 and it.life % 10 < 5) and 1 or 0 })
		end
	end
	return out
end

return Items
