-- A CPU player: it "presses buttons" on a Controller exactly like a human, so the fighter code is shared.
-- Difficulty changes reaction time, aggression, shielding and accuracy. (The web game's src/ai/cpu.js.)

local Config = require(script.Parent.Parent.Config)

local Cpu = {}
Cpu.__index = Cpu

function Cpu.new(match, ctrl, level)
	local self = setmetatable({}, Cpu)
	self.m = match
	self.c = ctrl
	self.lv = Config.DIFFICULTY[math.clamp(level or 2, 1, 3)]
	self.fighter = nil
	self.wait = 0
	self.plan = nil
	self.shieldFor = 0
	self.seenAttack = 0
	self.holdSpecial = false
	self.hopAttack = 0
	self.rng = Random.new()
	return self
end

function Cpu:r()
	return self.rng:NextNumber()
end
-- press on one frame, release the next
function Cpu:tap(b)
	self.c.cur[b] = not self.c.prev[b]
end

function Cpu:poll()
	local c = self.c
	for b in c.cur do
		if b ~= "special" or not self.holdSpecial then c.cur[b] = false end
	end
	c.x, c.y, c.smash = 0, 0, false
	local me = self.fighter
	if not me or not me.alive or self.m.countdown > 0 then return end
	if self.m.frozen > 0 then return end
	if me.state == "grabbed" then
		if self:r() < self.lv.mash * 1.5 then self:tap(({ "attack", "jump", "shield" })[self.rng:NextInteger(1, 3)]) end
		return
	end
	if me.state == "holding" then return self:throwPlan(me) end
	if me.state == "respawn" then
		if self:r() < 0.03 then c.x = self:r() < 0.5 and -1 or 1 end
		return
	end
	if me.state == "charge" then
		c.cur.special = true
		return
	end
	self.holdSpecial = false
	if me.possessed > 0 then
		if self:r() < self.lv.mash then self:tap(({ "attack", "jump", "special", "shield" })[self.rng:NextInteger(1, 4)]) end
		return
	end
	if me.state == "ledge" then return self:ledgeAction(me) end
	local P = self.m.stage.platforms[1]
	local offstage = not me.grounded and (me.x < P.x1 - 4 or me.x > P.x2 + 4 or me.y > P.y + 4)
	if offstage then return self:recover(me, P) end
	if self.m.lobby then return self:wander(me) end
	if self.shieldFor > 0 then
		self.shieldFor -= 1
		c.cur.shield = true
		return
	end
	local tgt = self:pickTarget(me)
	if not tgt then
		if me.grounded and me.state == "idle" and self:r() < 0.02 then self:tap("taunt") end
		return
	end
	local dx, dy = tgt.x - me.x, tgt.y - me.y
	local adx = math.abs(dx)
	local L = self.lv
	local M = me.def.moves
	-- Void Orb out: set it off when an opponent drifts close to it
	local orb = me.voidOrb
	if orb and orb.alive and orb.phase == "fly" then
		for _, f in self.m.fighters do
			if f.alive and f.team ~= me.team and math.abs(f.x - orb.x) < 48 and math.abs(f.y - 26 - orb.y) < 48 and self:r() < 0.5 + L.accuracy * 0.5 then
				self:tap("special")
				return
			end
		end
	end
	-- react to an incoming attack by shielding (after a human-like delay)
	if tgt.state == "attack" and tgt.attackId ~= self.seenAttack and adx < 70 and math.abs(dy) < 60 and me.grounded then
		self.seenAttack = tgt.attackId
		if self:r() < L.shieldChance then
			self.shieldFor = 14 + self.rng:NextInteger(0, 10)
			self.wait = math.max(self.wait, 4)
			return
		end
	end
	if self.hopAttack > 0 and not me.grounded then -- mid short hop: drift in and swing
		c.x = math.sign(dx)
		self.hopAttack -= 1
		if self.hopAttack == 0 or adx < 40 then
			self.hopAttack = 0
			c.x = adx > 8 and math.sign(dx) or 0
			if dy > 26 then
				c.x, c.y = 0, 1
			end
			self:tap("attack")
		end
		return
	end
	if self.wait > 0 then
		self.wait -= 1
		self:continuePlan(me, tgt, dx, dy, false)
		return
	end
	self.wait = L.react + self.rng:NextInteger(0, L.react)
	-- Limit when someone is in reach
	if me.limit >= Config.LIMIT_MAX and (not me.def.limit.groundOnly or me.grounded) and adx < ((me.kit and me.kit.limit and me.kit.limit.range.x * 0.8) or me.def.limit.reach or 300) and math.abs(dy) < 70 then
		self:tap("limit")
		return
	end
	-- Soul Summoner: summon souls from a distance
	if M.summon and #me.souls < 2 and me.summonCooldown <= 0 and adx > 90 and me.grounded and self:r() < 0.18 * L.aggression then
		c.y = 1
		self:tap("special")
		return
	end
	-- Soul Hex: close range, on someone not already hexed
	if M.sideB and M.sideB.hits and M.sideB.hits[1].possess and adx < 56 and math.abs(dy) < 36 and tgt.possessImmune <= 0 and tgt.possessed <= 0 and self:r() < 0.3 * L.aggression then
		c.x = math.sign(dx)
		self:tap("special")
		return
	end
	-- Mr Wake: a Shadow Pool when someone is close
	if M.downB and M.downB.pool and adx < 60 and math.abs(dy) < 30 and me.grounded and self:r() < 0.12 * L.aggression then
		c.y = 1
		self:tap("special")
		return
	end
	-- the new fighters' specials (Sim/Specials): shots from range, the rest up close
	local K = me.kit
	if K then
		local function has(spec, what)
			for _, ev in (spec and spec.ev) or {} do
				if ev[what] then return true end
			end
			return false
		end
		if adx > 120 and math.abs(dy) < 60 and self:r() < 0.3 then
			if has(K.neutralB, "shot") or has(K.neutralB, "zone") then
				if me.facing ~= math.sign(dx) then c.x = math.sign(dx) return end
				self:tap("special")
				return
			elseif has(K.sideB, "shot") or has(K.sideB, "blinkFoe") then
				c.x = math.sign(dx)
				self:tap("special")
				return
			end
		end
		if adx < 80 and math.abs(dy) < 50 and self:r() < 0.14 * L.aggression then
			local pick = self:r()
			if pick < 0.34 and K.downB and me.grounded then
				c.y = 1
			elseif pick < 0.67 and K.sideB then
				c.x = math.sign(dx)
			elseif me.facing ~= math.sign(dx) then
				c.x = math.sign(dx)
				return
			end
			self:tap("special")
			return
		end
	end
	-- ranged zoning
	if adx > 130 and math.abs(dy) < 50 and self:r() < 0.35 then
		if M.fireball then
			if me.facing ~= math.sign(dx) then c.x = math.sign(dx) return end -- turn first: side+special is the Soul Hex
			self:tap("special")
			self.holdSpecial = true
			me.cpuChargeTarget = 10 + self.rng:NextInteger(0, adx > 260 and 74 or 30)
		elseif M.sideB and M.sideB.projectile and (self:r() < 0.35 or me.facing ~= math.sign(dx)) then
			c.x = math.sign(dx)
			self:tap("special") -- Drifting Soul
		elseif M.neutralB and M.neutralB.orb and not me.voidOrb then
			if me.facing ~= math.sign(dx) then c.x = math.sign(dx) return end
			self:tap("special") -- Void Orb
		end
		return
	end
	-- close the gap with a short hop and an aerial now and then
	if me.grounded and adx > 50 and adx < 110 and math.abs(dy) < 40 and self:r() < 0.18 * L.aggression then
		if me.facing ~= math.sign(dx) then c.x = math.sign(dx) end
		self:tap("jump")
		self.hopAttack = 10 + self.rng:NextInteger(0, 6)
		return
	end
	self.plan = (adx < 52 and math.abs(dy) < 56) and "attack" or "approach"
	self:continuePlan(me, tgt, dx, dy, true)
end

function Cpu:continuePlan(me, tgt, dx, dy, fresh)
	local c = self.c
	local adx = math.abs(dx)
	local L = self.lv
	local P = self.m.stage.platforms[1]
	if self.plan == "approach" or not fresh then
		if adx > 34 then c.x = math.sign(dx) end
		-- don't walk off the island on purpose
		if me.grounded and ((me.x < P.x1 + 16 and c.x < 0) or (me.x > P.x2 - 16 and c.x > 0)) then c.x = 0 end
		if dy < -50 and me.grounded and self:r() < 0.06 then self:tap("jump") end
		if dy > 40 and me.grounded and me.platform and not me.platform.solid and self:r() < 0.08 then
			c.y = 1
			c.py = 0
		end
		if not me.grounded and dy > 30 and me.vy > 0 then c.y = me.vy > 1 and 1 or 0 end
	end
	if fresh and self.plan == "attack" and self:r() < 0.4 + 0.6 * L.aggression then
		if self:r() > L.accuracy then self:tap("attack") return end -- whiff sometimes
		if math.sign(dx) ~= me.facing and me.grounded then c.x = math.sign(dx) return end
		if tgt.state == "shield" and me.grounded then self:tap("grab") return end
		if dy < -34 then
			c.y = -1
			self:tap("attack")
			return
		end
		if me.grounded then
			local r = self:r()
			local M = me.def.moves
			-- finish them: a smash attack once they're damaged enough to fly
			local killPct = tgt.percent > 85 and self:r() < math.min(0.75, (tgt.percent - 70) / 100 + L.aggression * 0.3)
			if killPct and (M.fsmash or M.usmash or M.dsmash) then
				c.smash = true
				if dy < -30 and M.usmash then
					c.y = -1
					self:tap("attack")
					return
				end
				if M.fsmash and self:r() < 0.6 then
					c.x = math.sign(dx)
					self:tap("attack")
					return
				end
				if M.dsmash then
					c.y = 1
					self:tap("attack")
					return
				end
			end
			if r < 0.4 then
				c.x = math.sign(dx)
				self:tap("attack")
			elseif r < 0.62 then
				self:tap("attack")
			elseif r < 0.78 then
				c.y = 1
				self:tap("attack")
			elseif r < 0.88 and tgt.percent > 40 then
				c.y = -1
				self:tap("attack")
			else
				self:tap("grab")
			end
		else
			if dy > 20 then c.y = 1 elseif math.sign(dx) ~= me.facing then c.x = math.sign(dx) end
			self:tap("attack")
		end
	end
end

-- holding someone: a pummel or two, then a throw - toward the nearest edge, or up once they're high
function Cpu:throwPlan(me)
	local c = self.c
	local t = me.grabbed
	if not t then return end
	if me.t < 8 then return end
	if me.t < 30 and self:r() < 0.12 + self.lv.aggression * 0.1 then self:tap("attack") return end
	if me.t < 22 then return end
	local P = self.m.stage.platforms[1]
	local edge = me.x > (P.x1 + P.x2) / 2 and 1 or -1
	if t.percent > 110 and self:r() < 0.5 then c.y = -1 return end
	if math.abs(me.x - (edge > 0 and P.x2 or P.x1)) < 160 then c.x = edge return end
	c.x = self:r() < 0.5 and 1 or -1
end

function Cpu:ledgeAction(me)
	local c = self.c
	if me.t == 1 then
		self.ledgeWait = 10 + self.rng:NextInteger(0, 30)
		self.ledgePick = self:r()
	end
	if me.t < (self.ledgeWait or 10) then return end
	local toward = -me.ledge.side
	local r = self.ledgePick or 0
	if r < 0.4 then c.x = toward
	elseif r < 0.6 then self:tap("jump")
	elseif r < 0.8 then self:tap("shield")
	else self:tap("attack") end
end

function Cpu:recover(me, P)
	local c = self.c
	local toward = me.x < 0 and 1 or -1
	c.x = toward
	local below = me.y > P.y - 10
	if me.state == "helpless" or me.state == "hitstun" then return end
	if below or me.vy > 1 then
		if me.jumpsLeft > 0 and me.vy > -1 then self:tap("jump") return end
		if not me.usedUpB and me.y > -20 and me.vy > 0 and not self.m.lobby then
			c.y = -1
			self:tap("special")
		end
	end
end

-- the lobby: stroll about, hop on the clouds, taunt now and then
function Cpu:wander(me)
	local c = self.c
	self.wanderT = (self.wanderT or 0) - 1
	if self.wanderT <= 0 then
		self.wanderT = 40 + self.rng:NextInteger(0, 120)
		self.wanderDir = ({ -1, 0, 1 })[self.rng:NextInteger(1, 3)]
		if self:r() < 0.25 and me.grounded then self:tap("jump") end
		if self:r() < 0.12 and me.grounded then self:tap("taunt") end
	end
	local P = self.m.stage.roam or self.m.stage.platforms[1]
	if (me.x < P.x1 + 40 and self.wanderDir < 0) or (me.x > P.x2 - 40 and self.wanderDir > 0) then self.wanderDir = -self.wanderDir end
	c.x = self.wanderDir or 0
end

function Cpu:pickTarget(me)
	local best, bd = nil, 1e9
	for _, f in self.m.fighters do
		if f ~= me and f.alive and f.team ~= me.team and f.state ~= "respawn" then
			local d = math.abs(f.x - me.x) + math.abs(f.y - me.y) * 1.5
			if d < bd then bd, best = d, f end
		end
	end
	return best
end

return Cpu
