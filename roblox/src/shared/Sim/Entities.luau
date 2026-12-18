-- Projectiles, souls and puddles fighters put in the match (the web game's src/fighters/entities.js).
-- Each has step(match), hitbox() (nil when it can't hit right now), kill(), and snap() for the players' screens.

local Entities = {}

local function mainPlatform(m)
	return m.stage.platforms[1]
end

-- inside the solid island (projectiles fizzle against its sides)
local function inIsland(m, x, y)
	local P = mainPlatform(m)
	return x > P.x1 and x < P.x2 and y > P.y + 2 and y < P.bottom
end

--------------------------------------------------------------------------- Fireball (Soul Summoner, neutral special)
local Fireball = {}
Fireball.__index = Fireball
function Fireball.new(m, owner, k)
	local fb = owner.def.moves.fireball
	local self = setmetatable({ kind = "fireball", m = m, owner = owner, k = k, alive = true, t = 0 }, Fireball)
	self.x = owner.x + owner.facing * (owner.def.handOffset.x + 6)
	self.y = owner.y + owner.def.handOffset.y + 4
	self.dir = owner.facing
	self.vx = self.dir * (fb.speed + 1.6 * k)
	self.r = 5 + 8 * k
	self.dmg = math.round(fb.minDmg + (fb.maxDmg - fb.minDmg) * k)
	self.life = fb.life + math.round(30 * k)
	self.id = m:newId()
	return self
end
function Fireball:hitbox()
	return {
		x1 = self.x - self.r, x2 = self.x + self.r, y1 = self.y - self.r, y2 = self.y + self.r,
		h = { dmg = self.dmg, angle = 32, base = 2.2 + 2.6 * self.k, growth = 2.0 + 4.0 * self.k },
		owner = self.owner, id = self.id, facing = self.dir, projectile = self, special = true,
	}
end
function Fireball:step(m)
	self.t += 1
	self.x += self.vx
	self.y += math.sin(self.t * 0.25) * 0.4
	if inIsland(m, self.x, self.y) then self:kill() end
	self.life -= 1
	if self.life <= 0 then self:kill() end
end
function Fireball:kill()
	if not self.alive then return end
	self.alive = false
	self.m:event({ k = "puff", x = self.x, y = self.y, c = self.owner.def.pal.light, n = 8 })
end
function Fireball:snap()
	return { "fireball", self.x, self.y, self.r, self.owner.slot, self.t }
end
Entities.Fireball = Fireball

--------------------------------------------------------------------------- EnergyBolt (Mr Wake's Drifting Soul)
local EnergyBolt = {}
EnergyBolt.__index = EnergyBolt
function EnergyBolt.new(m, owner, spec)
	local self = setmetatable({ kind = "bolt", m = m, owner = owner, spec = spec, alive = true, t = 0 }, EnergyBolt)
	self.dir = owner.facing
	self.x = owner.x + owner.facing * (owner.def.handOffset.x + 4)
	self.y = owner.y + owner.def.handOffset.y
	self.vx = self.dir * spec.speed
	self.vy = 0
	self.life = spec.life
	self.id = m:newId()
	m:event({ k = "sfx", s = "zap" })
	return self
end
function EnergyBolt:hitbox()
	local w, h = self.spec.w, self.spec.h
	return { x1 = self.x - w / 2, x2 = self.x + w / 2, y1 = self.y - h / 2, y2 = self.y + h / 2, h = self.spec.hit, owner = self.owner, id = self.id, facing = self.dir, projectile = self, special = true }
end
function EnergyBolt:step(m)
	self.t += 1
	if self.spec.homing then
		-- curve toward the nearest opponent's height
		local best, bd = nil, 1e9
		for _, f in m.fighters do
			if f.alive and f.team ~= self.owner.team then
				local d = math.abs(f.x - self.x)
				if d < bd then bd, best = d, f end
			end
		end
		if best then
			self.vy = math.clamp(self.vy + math.sign(best.y - 28 - self.y) * self.spec.homing, -2.5, 2.5)
		end
	end
	self.x += self.vx
	self.y += self.vy
	if inIsland(m, self.x, self.y) then self:kill() end
	self.life -= 1
	if self.life <= 0 then self:kill() end
end
function EnergyBolt:kill()
	if not self.alive then return end
	self.alive = false
	self.m:event({ k = "puff", x = self.x, y = self.y, c = self.owner.def.fxColor, n = 8 })
end
function EnergyBolt:snap()
	return { "bolt", self.x, self.y, self.spec.w, self.owner.slot, self.t }
end
Entities.EnergyBolt = EnergyBolt

--------------------------------------------------------------------------- VoidOrb (Mr Wake, neutral special)
local VoidOrb = {}
VoidOrb.__index = VoidOrb
function VoidOrb.new(m, owner, spec)
	local self = setmetatable({ kind = "orb", m = m, owner = owner, spec = spec, alive = true, t = 0, pt = 0, persist = true }, VoidOrb)
	self.dir = owner.facing
	self.x = owner.x + owner.facing * (owner.def.handOffset.x + 6)
	self.y = owner.y + owner.def.handOffset.y
	self.vx = self.dir * spec.speed
	self.phase = "fly"
	self.r = spec.r0
	self.id = m:newId()
	m:event({ k = "sfx", s = "orb" })
	return self
end
function VoidOrb:hitbox()
	local S = self.spec
	local base = { owner = self.owner, facing = self.dir, projectile = self, persist = true, special = true }
	local function box(r, h, id, facing)
		local b = table.clone(base)
		b.x1, b.x2, b.y1, b.y2, b.h, b.id = self.x - r, self.x + r, self.y - r, self.y + r, h, id
		if facing then b.facing = facing end
		return b
	end
	if self.phase == "fly" then return box(self.r, S.touch, self.id .. "t") end
	if self.phase == "implode" and self.pt % S.pullEvery == 1 and self.pt < S.pullEvery * 2 then return box(S.pullR, S.pull, self.id .. "p" .. self.pt) end
	if self.phase == "explode" and self.pt <= 3 then return box(S.blastR, S.blast, self.id .. "b", 0) end
	return nil
end
function VoidOrb:detonate()
	if self.phase == "fly" then
		self.phase, self.pt, self.vx = "implode", 0, 0
		self.m:event({ k = "sfx", s = "curse" })
	end
end
function VoidOrb:kill()
	-- touching someone sets it off
	if self.phase == "fly" then self:detonate() elseif not self.owner.alive then self:remove() end
end
function VoidOrb:remove()
	if not self.alive then return end
	self.alive = false
	if self.owner.voidOrb == self then self.owner.voidOrb = nil end
end
function VoidOrb:step(m)
	local S = self.spec
	self.t += 1
	self.pt += 1
	if not self.owner.alive and self.phase == "fly" then self:remove() return end
	if self.phase == "fly" then
		self.vx *= 0.985
		self.x += self.vx
		self.y += math.sin(self.t * 0.15) * 0.4
		self.r = S.r0 + (S.r1 - S.r0) * math.min(1, self.t / S.life)
		if self.t >= S.life then self:detonate() end
	elseif self.phase == "implode" then
		for _, f in m.fighters do
			if f.alive and f.team ~= self.owner.team and not f:isIntangible() and f.state ~= "grabbed" then
				local dx, dy = self.x - f.x, self.y - (f.y - f.def.body.h / 2)
				if math.sqrt(dx * dx + dy * dy) <= S.pullR * 1.4 then
					f.x += dx * 0.14
					if not f.grounded then f.y += dy * 0.14 end
					f.lx *= 0.5
					f.ly *= 0.5
				end
			end
		end
		if self.pt >= S.implode then
			self.phase, self.pt = "explode", 0
			m:event({ k = "sfx", s = "boom" })
			m:event({ k = "shake", a = 7 })
			m:event({ k = "puff", x = self.x, y = self.y, c = 0xffffff, n = 12 })
		end
	elseif self.pt >= 16 then
		self:remove()
	end
end
function VoidOrb:snap()
	local p = self.phase == "fly" and 0 or self.phase == "implode" and 1 or 2
	return { "orb", self.x, self.y, self.r, self.owner.slot, self.pt, p, self.spec.pullR, self.spec.blastR }
end
Entities.VoidOrb = VoidOrb

--------------------------------------------------------------------------- ShadowPool (Mr Wake, down special)
local ShadowPool = {}
ShadowPool.__index = ShadowPool
function ShadowPool.new(m, owner, spec)
	local self = setmetatable({ kind = "pool", m = m, owner = owner, spec = spec, alive = true, t = 0 }, ShadowPool)
	self.x = owner.x
	self.life = spec.life
	-- settle on the platform under him
	local best = nil
	for _, p in m.stage.platforms do
		if self.x >= p.x1 and self.x <= p.x2 and p.y >= owner.y - 2 and (best == nil or p.y < best.y) then best = p end
	end
	if not best then self.alive = false return self end
	self.y = best.y
	self.x1 = math.max(best.x1, self.x - spec.width / 2)
	self.x2 = math.min(best.x2, self.x + spec.width / 2)
	m:event({ k = "sfx", s = "curse" })
	return self
end
function ShadowPool:hitbox() return nil end
function ShadowPool:step(m)
	self.t += 1
	for _, f in m.fighters do
		if f.alive and f.team ~= self.owner.team and f.x >= self.x1 and f.x <= self.x2 and math.abs(f.y - self.y) < 6 then
			f.slow = math.max(f.slow, self.spec.slow)
		end
	end
	if self.t >= self.life then self.alive = false end
end
function ShadowPool:kill() self.alive = false end
function ShadowPool:snap()
	return { "pool", self.x1, self.y, self.x2, self.owner.slot, self.t, self.life }
end
Entities.ShadowPool = ShadowPool

--------------------------------------------------------------------------- Soul (Soul Summoner's summon) and Spirit (his Limit)
local Soul = {}
Soul.__index = Soul
-- spirit = true: one of the Limit's fifteen spirits (faster, hits each rival once, dies on its own)
function Soul.new(m, owner, spirit, index)
	local self = setmetatable({ kind = spirit and "spirit" or "soul", m = m, owner = owner, team = owner.team, alive = true, t = 0 }, Soul)
	self.x = owner.x + owner.facing * 30
	self.y = owner.y
	self.rise = spirit and 18 or 24
	self.vx, self.vy = 0, 0
	self.hp = 18
	self.life = spirit and 165 or 660
	self.cool = spirit and 0 or 30
	self.spirit = spirit
	self.final = spirit and index == 15
	self.flash = 0
	self.id = m:newId()
	self.attackId = m:newId()
	if spirit then
		self.x = owner.x + (m.rng:NextNumber() - 0.5) * 120
		self.y = owner.y - 10
	end
	m:event({ k = "puff", x = self.x, y = self.y, c = 0x6b5b73, n = 8 })
	return self
end
function Soul:hurtbox()
	return { x1 = self.x - 12, x2 = self.x + 12, y1 = self.y - 14, y2 = self.y + 10 }
end
function Soul:target(m)
	local best, bd = nil, 1e9
	for _, f in m.fighters do
		if f.alive and f.team ~= self.team and f.state ~= "respawn" and not (self.spirit and self.hitSet and self.hitSet[f]) then
			local dx, dy = f.x - self.x, f.y - 26 - self.y
			local d = math.sqrt(dx * dx + dy * dy)
			if d < bd then bd, best = d, f end
		end
	end
	return best
end
function Soul:step(m)
	self.t += 1
	if self.flash > 0 then self.flash -= 1 end
	if self.rise > 0 then
		self.rise -= 1
		self.y -= self.spirit and 2.2 or 1.2
		return
	end
	if self.cool > 0 then self.cool -= 1 end
	local tgt = self:target(m)
	local tx, ty = self.owner.x - self.owner.facing * 30, self.owner.y - 50 -- idle: hover near the summoner
	if tgt then tx, ty = tgt.x, tgt.y - 26 end
	local dx, dy = tx - self.x, ty - self.y
	local d = math.max(1e-3, math.sqrt(dx * dx + dy * dy))
	local spd = self.spirit and 3.4 or (self.cool > 0 and 0.9 or 1.75)
	local k = self.spirit and 0.14 or 0.08
	self.vx += (dx / d * spd - self.vx) * k
	self.vy += (dy / d * spd - self.vy) * k + math.sin(self.t * 0.1) * 0.03
	self.x += self.vx
	self.y += self.vy
	self.life -= 1
	if self.life <= 0 or self.y > 400 then self:kill(false) end
end
function Soul:hitbox()
	if self.rise > 0 or self.cool > 0 then return nil end
	local h = self.spirit and (self.final and { dmg = 10, angle = 60, base = 5, growth = 6 } or { dmg = 4, angle = 70, base = 2.4, growth = 2.8 })
		or { dmg = 3, angle = 50, base = 2.6, growth = 2.2 }
	return {
		x1 = self.x - 11, x2 = self.x + 11, y1 = self.y - 12, y2 = self.y + 9, h = h,
		owner = self.owner, id = self.attackId, facing = math.sign(self.vx) ~= 0 and math.sign(self.vx) or 1, soul = self, special = true,
	}
end
function Soul:onBite(target)
	if self.spirit then
		self.hitSet = self.hitSet or {}
		if target then self.hitSet[target] = true end
		self.attackId = self.m:newId()
		if self.final or not self:target(self.m) then self:kill(true) end
		return
	end
	self.cool = 65
	self.attackId = self.m:newId()
	self.vx *= -1.5
	self.vy = -1.5
	self.m:event({ k = "sfx", s = "bite" })
end
function Soul:damage(dmg, dirX)
	if self.spirit then return end
	self.hp -= dmg
	self.flash = 6
	self.vx = dirX * 3
	self.vy = -2
	if self.hp <= 0 then self:kill(true) end
end
function Soul:kill(popped)
	if not self.alive then return end
	self.alive = false
	self.m:event({ k = "puff", x = self.x, y = self.y, c = popped and 0xf0f2f3 or self.owner.def.pal.light, n = popped and 12 or 6 })
end
function Soul:snap()
	local fade = (self.life < 120 and self.life % 10 < 5) and 1 or 0
	return { self.kind, self.x, self.y, self.vx, self.owner.slot, self.t, self.flash > 0 and 1 or 0, fade, self.rise > 0 and 1 or 0 }
end
Entities.Soul = Soul

--------------------------------------------------------------------------- Shot (the new fighters' projectiles: Sim/Specials)
-- spec: speed, vy, grav, decel, life, w / h or r, grow (size at full charge), hit, look, ret = { after, speed, hit },
-- home (turn rate toward the nearest foe), every (hits again every n frames), pierce (keeps going after a hit), dy, spin
local Shot = {}
Shot.__index = Shot
--- A projectile fired by `owner` from its hand; k = how charged it was (0..1), hit = the (scaled) hit.
function Shot.new(m, owner, spec, k, hit)
	local self = setmetatable({ kind = "shot", m = m, owner = owner, spec = spec, alive = true, t = 0, look = spec.look or "orb" }, Shot)
	self.dir = owner.facing
	self.x = owner.x + owner.facing * (owner.def.handOffset.x + 4)
	self.y = owner.y + owner.def.handOffset.y + (spec.dy or 0)
	local grow = 1 + (spec.grow and (spec.grow / math.max(1, spec.h or spec.r or 10)) * k or 0)
	self.w = (spec.w or (spec.r or 8) * 2) * (spec.h and 1 or grow)
	self.h = (spec.h or (spec.r or 8) * 2) * grow
	self.vx = self.dir * (spec.speed or 0) * (1 + 0.3 * k)
	self.vy = spec.vy or 0
	self.life = spec.life or 60
	self.hit = hit or spec.hit
	self.returning = false
	self.id = m:newId()
	return self
end
--- Where it can hit this frame.
function Shot:hitbox()
	local h = self.hit
	if self.returning and self.spec.ret and self.spec.ret.hit then h = self.spec.ret.hit end
	return { x1 = self.x - self.w / 2, x2 = self.x + self.w / 2, y1 = self.y - self.h / 2, y2 = self.y + self.h / 2, h = h, owner = self.owner, id = self.id,
		facing = self.returning and -self.dir or self.dir, projectile = self, special = true, persist = self.spec.pierce or self.spec.every ~= nil or self.spec.ret ~= nil }
end
--- One frame of flight: slow down, fall, home in, come back.
function Shot:step(m)
	local s = self.spec
	self.t += 1
	if s.every and self.t % s.every == 0 then self.id = m:newId() end
	local ret = s.ret
	if ret and not self.returning and self.t >= ret.after then
		self.returning = true
		self.id = m:newId()
	end
	if self.returning then
		local o = self.owner
		local tx, ty = o.x, o.y - o.def.body.h / 2
		local dx, dy = tx - self.x, ty - self.y
		local d = math.sqrt(dx * dx + dy * dy)
		local sp = ret.speed + self.t * 0.05
		if d < 16 or not o.alive then
			self.alive = false
			return
		end
		self.vx, self.vy = dx / d * sp, dy / d * sp
	else
		if s.decel and s.decel > 0 then
			local sp = math.max(0, math.abs(self.vx) - s.decel)
			self.vx = math.sign(self.vx) * sp
		end
		if s.grav then self.vy += s.grav end
		if s.home then
			local best, bd = nil, 260
			for _, f in m.fighters do
				if f ~= self.owner and f.alive and f.team ~= self.owner.team then
					local d = math.abs(f.x - self.x) + math.abs(f.y - self.y)
					if d < bd then best, bd = f, d end
				end
			end
			if best then
				local want = (best.y - best.def.body.h / 2) - self.y
				self.vy += math.clamp(want * s.home * 0.1, -0.4, 0.4)
				self.vy = math.clamp(self.vy, -3, 3)
			end
		end
		if not ret and inIsland(m, self.x, self.y) then self:kill() end
	end
	self.x += self.vx
	self.y += self.vy
	self.life -= 1
	if self.life <= 0 and not (ret and self.returning) then self:kill() end
	if self.t > 400 then self:kill() end
end
--- Ends it with a puff.
function Shot:kill()
	if not self.alive then return end
	self.alive = false
	self.m:event({ k = "puff", x = self.x, y = self.y, c = self.owner.def.fxColor or 0xffffff, n = 6 })
end
--- What the players' screens need: look, place, size, owner, age, heading.
function Shot:snap()
	return { "shot", math.round(self.x), math.round(self.y), math.round(self.w), self.owner.slot, self.t, self.look, math.round(self.h), self.vx >= 0 and 1 or -1 }
end
Entities.Shot = Shot

--------------------------------------------------------------------------- Zone (traps, stars, amps, void holes: Sim/Specials)
-- spec: dx, dy (from the fighter's feet), w / h or r, life, every, delay, hit, pull, pop, look, once,
-- drop = { from, g, hit } (falls from `from` pixels above first and crushes whoever it lands on)
local Zone = {}
Zone.__index = Zone
--- An area `owner` leaves in the world; k = charge (unused by most).
function Zone.new(m, owner, spec, k)
	local self = setmetatable({ kind = "zone", m = m, owner = owner, spec = spec, alive = true, t = 0, look = spec.look or "ring", k = k }, Zone)
	self.x = owner.x + owner.facing * (spec.dx or 0)
	self.y = owner.y + (spec.dy or 0)
	self.w = spec.w or (spec.r or 20) * 2
	self.h = spec.h or (spec.r or 20) * 2
	self.r = spec.r
	self.life = spec.life or 120
	self.id = m:newId()
	self.falling = false
	if spec.drop then
		self.falling = true
		self.y -= spec.drop.from
		self.vy = 0
	end
	return self
end
--- Hits while it's active: its own box (falling) or its reach (pulses).
function Zone:hitbox()
	local s = self.spec
	if self.falling then
		return { x1 = self.x - self.w / 2, x2 = self.x + self.w / 2, y1 = self.y - self.h / 2, y2 = self.y + self.h / 2, h = s.drop.hit, owner = self.owner, id = self.id, facing = self.owner.facing, projectile = self, persist = true, special = true }
	end
	if self.t < (s.delay or 0) or self.spent then return nil end
	local active = (not s.every) or (self.t % s.every) < 4
	if not active then return nil end
	local rw, rh = self.w / 2, self.h / 2
	if s.r and s.every and s.look ~= "void" and s.look ~= "star" then rw, rh = s.r, s.r * 0.6 end
	local h = table.clone(s.hit)
	h.radial = true
	return { x1 = self.x - rw, x2 = self.x + rw, y1 = self.y - rh, y2 = self.y + rh, h = h, owner = self.owner, id = self.id, facing = self.owner.facing, projectile = self, persist = not s.once, special = true }
end
--- One frame: fall, pull foes in, pulse, pop at the end.
function Zone:step(m)
	local s = self.spec
	self.t += 1
	if self.falling then
		self.vy = math.min(11, self.vy + s.drop.g)
		self.y += self.vy
		local P = m.stage.platforms[1]
		local ground = nil
		for _, pl in m.stage.platforms do
			if self.x > pl.x1 and self.x < pl.x2 and self.y + self.h / 2 >= pl.y and self.y + self.h / 2 - self.vy <= pl.y + 2 then ground = pl end
		end
		if ground then
			self.y = ground.y - self.h / 2
			self.falling = false
			self.t = 0
			self.id = m:newId()
			m:event({ k = "shake", a = 5 })
			m:event({ k = "puff", x = self.x, y = ground.y, c = 0xd0d0d0, n = 10 })
		elseif self.y > P.y + 400 then
			self:kill()
		end
		return
	end
	if s.every and self.t % s.every == 0 then
		self.id = m:newId()
		if self.t >= (s.delay or 0) then m:event({ k = "kfx", fx = "pulse", x = self.x, y = self.y, r = s.r or self.w / 2, slot = self.owner.slot }) end
	end
	if s.delay and self.t == s.delay and not s.every then m:event({ k = "kfx", fx = self.look, x = self.x, y = self.y, r = self.w / 2, slot = self.owner.slot }) end
	if s.pull then
		for _, f in m.fighters do
			if f ~= self.owner and f.alive and f.team ~= self.owner.team and f.state ~= "seized" then
				local dx, dy = self.x - f.x, self.y - (f.y - f.def.body.h / 2)
				local d = math.sqrt(dx * dx + dy * dy)
				if d < (s.r or 40) * 2.6 and d > 4 then
					f.x += dx / d * s.pull
					f.y += dy / d * s.pull * 0.5
				end
			end
		end
	end
	if self.t >= (s.delay or 0) then self.life -= 1 end -- (a delayed zone's life starts when it wakes)
	if self.life <= 0 then
		if s.pop then
			local r = (s.r or 30) + 10
			local h = table.clone(s.pop)
			h.radial = true
			for _, f in m.fighters do
				if f ~= self.owner and f.alive and f.team ~= self.owner.team and not f:isIntangible() and math.abs(f.x - self.x) < r and math.abs((f.y - f.def.body.h / 2) - self.y) < r then
					m:applyHit(f, { h = h, owner = self.owner, facing = self.owner.facing, id = m:newId(), special = true, projectile = self }, self.x)
				end
			end
			m:event({ k = "kfx", fx = "pop", x = self.x, y = self.y, r = r, slot = self.owner.slot })
		end
		self:kill()
	end
end
--- Spends a one-hit zone once it lands (`once`), then fades.
function Zone:onHit()
	if self.spec.once then self.spent = true self.life = math.min(self.life, 10) end
end
--- Ends it.
function Zone:kill()
	if not self.alive then return end
	self.alive = false
	self.m:event({ k = "puff", x = self.x, y = self.y, c = self.owner.def.fxColor or 0xffffff, n = 5 })
end
--- What the players' screens need.
function Zone:snap()
	return { "zone", math.round(self.x), math.round(self.y), math.round(self.w), self.owner.slot, self.t, self.look, math.round(self.h), self.falling and 1 or 0, self.life }
end
Entities.Zone = Zone

return Entities
