-- The shared building blocks behind the new fighters' specials and Limits (the specs live in Sim/Specials).
-- Mixed into Fighter: install(Fighter) adds startKit / st_kit / kitHitboxes / counterStrike / stSuper.

local Entities = require(script.Parent.Entities)
local Specials = require(script.Parent.Specials)

local Kit = {}

local KIT_CACHE = {}

--- The kit for a def (built once per fighter def), or nil.
function Kit.forDef(def)
	local k = KIT_CACHE[def]
	if k == nil then
		k = Specials.build(def) or false
		KIT_CACHE[def] = k
	end
	return k or nil
end

-- a copy of a hit, made stronger by a charge k (0..1) and its boost
local function scaled(hit, k, boost)
	if not hit then return nil end
	if not k or k <= 0 or not boost then return hit end
	local c = table.clone(hit)
	c.dmg = (hit.dmg or 0) * (1 + boost * k)
	c.base = (hit.base or 0) * (1 + boost * 0.5 * k)
	c.growth = (hit.growth or 0) * (1 + boost * 0.5 * k)
	return c
end
Kit.scaled = scaled

local function stickDir(c, fallbackX, fallbackY)
	local x, y = c.x, c.y
	local m = math.sqrt(x * x + y * y)
	if m < 0.35 then return fallbackX, fallbackY end
	return x / m, y / m
end

--- Adds the kit methods to Fighter.
function Kit.install(Fighter)
	--- Starts special `name` from the fighter's kit (c = the controller, for aiming).
	function Fighter:startKit(name, c)
		local spec = self.kit[name]
		self.kitName, self.kitSpec = name, spec
		self.kitHold, self.kitK = 0, 0
		self.kitActive = {}
		self.counterFrom, self.counterUntil = nil, nil
		self.kitDrift = nil
		self.attackId = self.m:newId()
		if c and math.abs(c.x) > 0.5 and name ~= "downB" then self.facing = math.sign(c.x) end
		self:setState("kit")
		self.m:event({ k = "sfx", s = name == "upb" and "upb" or "swing" })
		return true
	end

	--- One frame of a kit special: charge, then the spec's events at their frames.
	function Fighter:st_kit(c)
		local spec, t, m = self.kitSpec, self.t, self.m
		self.kitFloat = false
		self.kitNoSteer = false
		-- hold special to charge
		local hold = spec.hold
		if hold and t == hold.at and c:held("special") and self.kitHold < hold.max then
			self.kitHold += 1
			self.t -= 1
			if not self.grounded then self.vy = math.min(self.vy, 1.2) end
			if self.kitHold % 12 == 0 then m:event({ k = "puff", x = self.x + self.facing * 14, y = self.y - 36, c = self.def.fxColor or 0xffffff, n = 3 }) end
			return
		end
		local k = hold and (self.kitHold / hold.max) or 0
		self.kitK = k
		local boost = hold and hold.boost or 0
		-- multi-hit melee: each window hits again
		if spec.hits then
			for _, h in spec.hits do
				if h.from == t and t > 1 then self.attackId = m:newId() end
				if h.from == t and not spec.strip then self:emitSwoosh(h, self.kitName, nil) end
			end
		end
		-- transient boxes from bursts last 2 frames
		local keep = {}
		for _, b in self.kitActive do
			b.left -= 1
			if b.left > 0 then table.insert(keep, b) end
		end
		self.kitActive = keep
		for _, ev in spec.ev or {} do
			local now = ev.at == t
			local during = ev.from and t >= ev.from and t <= ev.to
			if now or during then self:kitEvent(ev, c, k, boost, now) end
		end
		if self.kitDrift and not self.grounded then
			self.vx = c.x * self.kitDrift
			self.kitNoSteer = true
		end
		if spec.airStall and not self.grounded then self.vy = math.min(self.vy, spec.airStall) end
		if t >= spec.frames then
			if spec.helpless and not self.grounded then
				self:setState("helpless")
			else
				self:setState(self.grounded and "idle" or "air")
			end
		end
	end

	--- One event of a kit special (see the list at the top of Sim/Specials).
	function Fighter:kitEvent(ev, c, k, boost, now)
		local m = self.m
		if ev.shot and now then
			local s = ev.shot
			m:addProjectile(Entities.Shot.new(m, self, s, k, scaled(s.hit, k, boost)))
			m:event({ k = "sfx", s = "zap" })
		elseif ev.zone and now then
			local z = ev.zone
			if z.max then
				-- only so many out at once: the oldest goes
				local mine = {}
				for _, p in m.projectiles do
					if p.alive and p.kind == "zone" and p.owner == self and p.look == z.look then table.insert(mine, p) end
				end
				if #mine >= z.max then mine[1]:kill() end
			end
			m:addProjectile(Entities.Zone.new(m, self, z, k))
		elseif ev.burst and now then
			local b = ev.burst
			if (b.groundOnly and not self.grounded) then return end
			local r = b.r + (b.grow or 0) * k
			local cx, cy = self.x + self.facing * (b.dx or 0), self.y + (b.dy or 0)
			local hit = table.clone(scaled(b.hit, k, boost))
			hit.radial = true
			table.insert(self.kitActive, { x1 = cx - r, x2 = cx + r, y1 = cy - r, y2 = cy + r, h = hit, id = m:newId(), left = 2 })
			m:event({ k = "kfx", fx = b.fx or "burst", x = cx, y = cy, r = r, slot = self.slot })
			m:event({ k = "sfx", s = "bighit" })
		elseif ev.box and now then
			local b = ev.box
			local bx, by, bw, bh = b.box[1], b.box[2], b.box[3] + (b.grow or 0) * k, b.box[4]
			local x1 = self.facing > 0 and (self.x + bx) or (self.x - bx - bw)
			table.insert(self.kitActive, { x1 = x1, x2 = x1 + bw, y1 = self.y + by, y2 = self.y + by + bh, h = scaled(b.hit, k, boost), id = m:newId(), left = 2 })
			m:event({ k = "kfx", fx = "slash", x = x1 + bw / 2, y = self.y + by + bh / 2, r = bw / 2, slot = self.slot, f = self.facing })
		elseif ev.vx or (ev.vy and now) then
			if ev.airOnly and self.grounded then return end
			if ev.vx then
				self.vx = self.facing * ev.vx
				self.kitNoSteer = true
			end
			if ev.vy then
				self.vy = ev.vy
				self.grounded, self.platform = false, nil
			end
		elseif ev.rise and now then
			self.vy = ev.rise
			self.grounded, self.platform = false, nil
			self.kitDrift = ev.drift
		elseif ev.travel then
			local dx, dy = stickDir(c, 0, -1)
			if dy > 0.5 and self.grounded then dx, dy = 0, -1 end
			self.vx, self.vy = dx * ev.travel, dy * ev.travel
			if dy < 0 then self.grounded, self.platform = false, nil end
			if math.abs(dx) > 0.3 then self.facing = math.sign(dx) end
			self.kitFloat, self.kitNoSteer = true, true
			if ev.hit and (self.t - ev.from) % 6 == 0 then
				table.insert(self.kitActive, { x1 = self.x - 22, x2 = self.x + 22, y1 = self.y - 56, y2 = self.y + 4, h = ev.hit, id = m:newId(), left = 6 })
			end
			if (self.t % 2) == 0 then m:event({ k = "kfx", fx = ev.fx or "dash", x = self.x, y = self.y - 26, r = 14, slot = self.slot }) end
		elseif ev.blink and now then
			local dx, dy = self.facing, 0
			if ev.toStick then dx, dy = stickDir(c, ev.up and 0 or self.facing, ev.up and -1 or 0) end
			if ev.up and dy > -0.3 and self.grounded then dx, dy = 0, -1 end
			m:event({ k = "kfx", fx = "blink", x = self.x, y = self.y - 26, r = 20, slot = self.slot })
			self:kitMoveTo(self.x + dx * ev.blink, self.y + dy * ev.blink)
			m:event({ k = "kfx", fx = "blink", x = self.x, y = self.y - 26, r = 24, slot = self.slot })
		elseif ev.blinkFoe and now then
			local b = ev.blinkFoe
			local best, bd = nil, b.range
			for _, f in m.fighters do
				if f ~= self and f.alive and f.team ~= self.team then
					local d = math.abs(f.x - self.x) + math.abs(f.y - self.y) * 0.5
					if d < bd then best, bd = f, d end
				end
			end
			m:event({ k = "kfx", fx = "blink", x = self.x, y = self.y - 26, r = 20, slot = self.slot })
			if best then
				local side = math.sign(best.x - self.x)
				if side == 0 then side = self.facing end
				self:kitMoveTo(best.x + side * b.behind, best.y)
				self.facing = -side
			else
				self:kitMoveTo(self.x + self.facing * (b.ahead or 70), self.y)
			end
			m:event({ k = "kfx", fx = "blink", x = self.x, y = self.y - 26, r = 24, slot = self.slot })
		elseif ev.counter then
			if ev.from == self.t then
				self.counterFrom, self.counterUntil, self.counterHit, self.counterMult = ev.from, ev.to, ev.counter, ev.mult or 1
			end
		elseif ev.heal and now then
			self.percent = math.max(0, self.percent - ev.heal)
			m:event({ k = "text", slot = self.slot, s = "-" .. ev.heal .. "%", c = 0x9bffb0 })
		elseif ev.fx and now then
			m:event({ k = "kfx", fx = ev.fx, x = self.x + self.facing * 24, y = self.y - 28, r = 26, slot = self.slot, f = self.facing })
		end
	end

	--- Moves the fighter to (x, y) without ending up inside the solid island.
	function Fighter:kitMoveTo(x, y)
		local P = self.m.stage.platforms[1]
		if x > P.x1 and x < P.x2 and y > P.y and y < (P.bottom or P.y + 60) then y = P.y end
		self.x, self.y = x, y
		self.vx, self.vy, self.lx, self.ly = 0, 0, 0, 0
		if y < P.y - 1 or x < P.x1 or x > P.x2 then self.grounded, self.platform = false, nil end
	end

	--- The kit special's hitboxes this frame (melee boxes + bursts).
	function Fighter:kitHitboxes(out, add)
		local spec = self.kitSpec
		if spec.hits then
			for _, h in spec.hits do
				if self.t >= h.from and self.t <= h.to then add(scaled(h, self.kitK, spec.hold and spec.hold.boost), true, false) end
			end
		end
		for _, b in self.kitActive or {} do
			table.insert(out, { x1 = b.x1, x2 = b.x2, y1 = b.y1, y2 = b.y2, h = b.h, owner = self, id = b.id, facing = self.facing, special = true })
		end
	end

	--- In a counter's window right now?
	function Fighter:countering()
		return self.state == "kit" and self.counterUntil ~= nil and self.t >= self.counterFrom and self.t <= self.counterUntil
	end

	--- A hit landed during the counter window: block it and strike back at whoever threw it.
	function Fighter:counterStrike(hb)
		local m = self.m
		self.counterUntil = nil
		self.invincible = math.max(self.invincible, 24)
		local foe = hb.owner
		if hb.projectile then hb.projectile:kill() end
		m:event({ k = "text", slot = self.slot, s = "COUNTER!", c = 0xffe08a })
		m:event({ k = "kfx", fx = "counter", x = self.x, y = self.y - 28, r = 30, slot = self.slot })
		m:event({ k = "sfx", s = "bighit" })
		if foe and foe.alive and math.abs(foe.x - self.x) < 140 and math.abs(foe.y - self.y) < 100 then
			local h = table.clone(self.counterHit)
			h.dmg = math.max(h.dmg, (hb.h.dmg or 0) * (self.counterMult or 1))
			self.facing = math.sign(foe.x - self.x) ~= 0 and math.sign(foe.x - self.x) or self.facing
			m:applyHit(foe, { h = h, owner = self, facing = self.facing, id = m:newId(), special = true }, self.x)
		end
	end

	--- A kit Limit: catch everyone in range, hit them again and again, then launch them.
	function Fighter:stSuper()
		local L, m, t = self.kit.limit, self.m, self.t
		if t == 1 then m:event({ k = "super", slot = self.slot, fx = L.fx, dark = L.dark, phase = "start", x = self.x, y = self.y }) end
		if t == L.catchAt then
			self.limitVictims = {}
			for _, f in m.fighters do
				if f ~= self and f.alive and f.team ~= self.team and not f:isIntangible() then
					local dx, dy = f.x - self.x, f.y - self.y
					local inFront = not L.front or math.sign(dx) == self.facing or math.abs(dx) < 24
					if math.abs(dx) <= L.range.x and math.abs(dy) <= L.range.y and inFront then
						table.insert(self.limitVictims, f)
						f:setState("seized")
						f.vx, f.vy, f.lx, f.ly = 0, 0, 0, 0
					end
				end
			end
			m:event({ k = "super", slot = self.slot, fx = L.fx, phase = #self.limitVictims > 0 and "catch" or "miss", x = self.x, y = self.y })
			if #self.limitVictims == 0 then self.superMissAt = t end
		end
		if self.superMissAt then
			if t >= self.superMissAt + 24 then
				self.superMissAt = nil
				self.invincible = 30
				self:setState(self.grounded and "idle" or "air")
			end
			return
		end
		if t > L.catchAt and self.limitVictims then
			local i = (t - L.catchAt - 8)
			if i >= 0 and i % L.every == 0 and i / L.every < L.ticks then
				for _, v in self.limitVictims do
					if v.alive then
						m:applyHit(v, { h = L.tick, owner = self, facing = self.facing, id = m:newId(), special = true }, self.x)
						v:setState("seized")
						v.lx, v.ly = 0, 0
						local cx, cy = v:center()
						m:event({ k = "kfx", fx = L.fx, x = cx, y = cy, r = 30, slot = self.slot, n = i / L.every })
					end
				end
				m:event({ k = "shake", a = 4 })
			end
			if t == L.finalAt then
				for _, v in self.limitVictims do
					if v.alive then
						v:setState("air")
						local dir = math.sign(v.x - self.x)
						if dir == 0 then dir = self.facing end
						m:applyHit(v, { h = L.final, owner = self, facing = dir, id = m:newId(), special = true }, self.x)
					end
				end
				self.limitVictims = {}
				m:event({ k = "super", slot = self.slot, fx = L.fx, phase = "final", x = self.x, y = self.y })
				m:event({ k = "shake", a = 12 })
			end
		end
		if t >= L.frames then
			self.invincible = 30
			self:setState(self.grounded and "idle" or "air")
		end
	end
end

return Kit
