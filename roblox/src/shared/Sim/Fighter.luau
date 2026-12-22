-- A fighter: fixed-step physics, a state machine, attacks and which sprite frame shows.
-- A Luau port of the web game's src/fighters/Fighter.js and its topic files (defense, grab, ledge, specials,
-- limit), for the two fighters in the Roblox version. Position (x, y) is the point between the feet; +y is down.

local Config = require(script.Parent.Parent.Config)
local Entities = require(script.Parent.Entities)
local Kit = require(script.Parent.Kit)

local PHYS, BLAST, LIMIT_MAX = Config.PHYS, Config.BLAST, Config.LIMIT_MAX
local BUFFER = 7 -- frames an early button press is remembered

-- climbing up from a ledge with an attack: a low sweep in front
local LEDGE_ATTACK = { box = { -8, -30, 50, 26 }, dmg = 7, angle = 30, base = 3.0, growth = 3.4 }

local Fighter = {}
Fighter.__index = Fighter

-- opts: { slot, team, label, isCpu, stocks, look, userId, cosmetics }
function Fighter.new(match, def, ctrl, opts)
	local self = setmetatable({}, Fighter)
	self.m = match
	self.def = def
	self.ctrl = ctrl
	self.slot = opts.slot
	self.team = opts.team or opts.slot
	self.label = opts.label or ("P" .. opts.slot)
	self.isCpu = opts.isCpu == true
	self.userId = opts.userId
	self.cosmetics = opts.cosmetics or {}
	self.lookId = opts.look or "default"
	self.look = def.looks[1]
	for _, L in def.looks do
		if L.id == self.lookId then self.look = L end
	end

	self.x, self.y, self.vx, self.vy, self.lx, self.ly = 0, 0, 0, 0, 0, 0 -- l* = launch velocity from hits
	self.facing = 1
	self.grounded = false
	self.platform = nil
	self.dropTimer, self.dropFrom = 0, nil
	self.state, self.t = "idle", 0
	self.move, self.moveName, self.attackId = nil, nil, 0
	self.jumpsLeft, self.airdodged, self.usedUpB, self.fastFalling = 1, false, false, false
	self.percent = 0
	self.stocks = opts.stocks or 3
	self.kos, self.falls = 0, 0
	self.lastHitBy, self.lastHitTimer, self.lastHitSpecial = nil, 0, false
	self.limit, self.limitReadyShown = 0, false
	self.alive, self.eliminated, self.respawnTimer = true, false, 0
	self.invincible, self.hitstop, self.hitstun = 0, 0, 0
	self.shieldHp, self.shieldStun = 60, 0
	self.charge, self.summonCooldown = 0, 0
	self.souls = {}
	self.grabbed, self.grabbedBy = nil, nil
	self.flash, self.anim = 0, 0
	self.buffer = { attack = 0, special = 0, jump = 0, grab = 0, shield = 0, limit = 0, taunt = 0 }
	self.age, self.tapX, self.tapUp, self.tapDown = 0, -99, -99, -99
	self.slow = 0
	self.curse, self.swift, self.star = 0, 0, 0 -- items (Sim/Items): CURSED SKULL, SWIFT FEATHER, STAR CANDY (frames left)
	self.ledge, self.ledgeCooldown, self.ledgeGrabs = nil, 0, 0
	self.possessed, self.possessImmune, self.possessDir = 0, 0, 1
	self.landLag = 3
	self.runPhase = 0
	self.kit = Kit.forDef(def) -- the new fighters' specials / Limit (Sim/Specials); nil for Soul Summoner and Mr Wake
	self.kitActive = {}
	self.stats = { damageDealt = 0, damageTaken = 0, kos = 0, specialKos = 0, limits = 0, falls = 0 }
	return self
end

--------------------------------------------------------------------------- helpers
function Fighter:hurtbox()
	local b = self.def.body
	return { x1 = self.x - b.w / 2, x2 = self.x + b.w / 2, y1 = self.y - b.h, y2 = self.y }
end
function Fighter:center()
	return self.x, self.y - self.def.body.h / 2
end
function Fighter:setState(s)
	if self.state == "limit" and s ~= "limit" and self.m.boss then self.m.boss:superHit(self) end -- (a Limit hits the boss too)
	self.state = s
	self.t = 0
end
function Fighter:speedMult()
	return (self.slow > 0 and 0.5 or 1) * (self.curse > 0 and 0.6 or 1) * (self.swift > 0 and 1.3 or 1)
end
-- a direction pressed within the last few frames before attack = a smash attack
function Fighter:smashed(at)
	return self.age - at <= 6
end
function Fighter:attackOr(name, fallback)
	self:startAttack(self.def.moves[name] and name or fallback)
end
function Fighter:placeAt(x, y)
	self.x, self.y, self.vx, self.vy, self.lx, self.ly = x, y, 0, 0, 0, 0
	self.grounded = false
	self:setState("air")
end

--------------------------------------------------------------------------- per-frame logic
function Fighter:step()
	local c = self.ctrl
	if not self.alive then
		if not self.eliminated then
			self.respawnTimer -= 1
			if self.respawnTimer <= 0 then self:respawn() end
		end
		return
	end
	if self.possessImmune > 0 then self.possessImmune -= 1 end
	if self.ledgeCooldown > 0 then self.ledgeCooldown -= 1 end
	if self.possessed > 0 then c = self:possessedInput(c) end
	-- remember presses so they fire as soon as the fighter can act
	for b, v in self.buffer do
		if c:pressed(b) then self.buffer[b] = BUFFER elseif v > 0 then self.buffer[b] = v - 1 end
	end
	-- Void Orb: neutral special while an orb is out detonates it
	if self.voidOrb and self.buffer.special > 0 and math.abs(c.x) < 0.5 and not c:up() and not c:down()
		and self.state ~= "hitstun" and self.state ~= "grabbed" and self.state ~= "limit" then
		self.buffer.special = 0
		if self.voidOrb.alive and self.voidOrb.phase == "fly" then self.voidOrb:detonate() end
	end
	self.age += 1
	if c:tappedSide() then self.tapX = self.age end
	if c.y < -0.5 and c.py >= -0.5 then self.tapUp = self.age end
	if c:tappedDown() then self.tapDown = self.age end
	if self.hitstop > 0 then
		self.hitstop -= 1
		return
	end
	self.t += 1
	if self.slow > 0 then self.slow -= 1 end
	if self.curse > 0 then self.curse -= 1 end
	if self.swift > 0 then self.swift -= 1 end
	if self.star > 0 then self.star -= 1 end
	if self.invincible > 0 then self.invincible -= 1 end
	if self.summonCooldown > 0 then self.summonCooldown -= 1 end
	if self.flash > 0 then self.flash -= 1 end
	if self.lastHitTimer > 0 then
		self.lastHitTimer -= 1
		if self.lastHitTimer == 0 then self.lastHitBy = nil end
	end
	if self.state ~= "shield" and self.shieldHp < 60 then self.shieldHp = math.min(60, self.shieldHp + 0.12) end
	if self.limit >= LIMIT_MAX and not self.limitReadyShown then
		self.limitReadyShown = true
		self.m:event({ k = "text", slot = self.slot, s = "LIMIT READY!", c = 0xffe08a })
	end
	local handler = Fighter["st_" .. self.state]
	if handler then handler(self, c) end
	self:physics(c)
	self:checkBlast()
end

--------------------------------------------------------------------------- Soul Hex: the real controller only counts wiggles
function Fighter:possess(frames)
	if self.possessImmune > 0 or self.possessed > 0 then return false end
	self.possessed = frames
	self.walkedOff = false
	self.possessDir = self.x >= 0 and 1 or -1 -- toward the nearest edge
	for b in self.buffer do self.buffer[b] = 0 end
	return true
end
function Fighter:endPossession(broke)
	self.possessed = 0
	self.possessImmune = 240 -- can't be hexed again for 4 s
	if broke then self.m:event({ k = "text", slot = self.slot, s = "BROKE FREE!", c = 0xf3c358 }) end
end
function Fighter:possessedInput(real)
	local wiggles = 0
	for _, b in { "jump", "attack", "special", "shield", "grab", "limit" } do
		if real:pressed(b) then wiggles += 1 end
	end
	if real:tappedSide() or real:tappedDown() then wiggles += 1 end
	self.possessed -= 1 + wiggles * 10
	if self.possessed <= 0 then
		self:endPossession(wiggles > 0)
		return real
	end
	local P0 = self.m.stage.platforms[1]
	if not self.grounded and self.state ~= "hitstun" and self.walkedOff and (self.x < P0.x1 or self.x > P0.x2) then
		self.walkedOff = false
		self:endPossession(false)
		return real
	end
	if self.grounded then self.walkedOff = true end
	local f = self.forced
	if not f then
		f = require(script.Parent.Controller).new()
		self.forced = f
	end
	f:beginFrame()
	f:clear()
	if self.grounded and self.platform and not self.platform.solid then
		f.x, f.y = 0, (f.py > 0.5) and 0 or 1 -- drop through clouds
	else
		f.x, f.y = self.possessDir, 0
	end
	return f
end

--------------------------------------------------------------------------- states
function Fighter:st_idle(c) self:groundActions(c) end
function Fighter:st_run(c) self:groundActions(c) end
function Fighter:st_land(c)
	if self.t >= (self.landLag or 3) then
		self:setState("idle")
		self:groundActions(c)
	end
end
function Fighter:st_respawn(c)
	-- standing on the respawn platform: leave by moving, jumping, or after 3 seconds
	self.vx, self.vy = 0, 0
	if self.t > 180 or math.abs(c.x) > 0.5 or c.y > 0.5 or self.buffer.jump > 0 or self.buffer.attack > 0 or self.buffer.special > 0 then
		self.invincible = 120
		self:setState("air")
	end
end
function Fighter:groundActions(c)
	if self:tryCommon(c, true) then return end
	if self.buffer.taunt > 0 and self.def.taunt then
		self.buffer.taunt = 0
		self:setState("taunt")
		self.m:event({ k = "taunt", slot = self.slot })
		return
	end
	if self.buffer.jump > 0 then
		self.buffer.jump = 0
		self:setState("jumpsquat")
		return
	end
	if c:held("shield") and not self.m.lobby then
		self:setState("shield")
		self.m:event({ k = "sfx", s = "shield" })
		return
	end
	if self.platform and not self.platform.solid and c:tappedDown() then
		self:dropThrough()
		return
	end
	if math.abs(c.x) > 0.3 then
		if self.state ~= "run" then self:setState("run") end
		self.facing = math.sign(c.x)
	elseif self.state == "run" then
		self:setState("idle")
	end
end
function Fighter:st_taunt(c)
	local frames = self.def.taunt and self.def.taunt.frames or 60
	if self.t >= frames then self:setState("idle") end
end

-- attacks, specials, grab and Limit, shared by ground and air
function Fighter:tryCommon(c, ground)
	if self.m.lobby then -- the lobby: no fighting, just moving and taunting
		self.buffer.attack, self.buffer.special, self.buffer.grab, self.buffer.limit = 0, 0, 0, 0
		return false
	end
	if self.buffer.limit > 0 and self.limit >= LIMIT_MAX then
		self.buffer.limit = 0
		if self:startLimit() then return true end
	end
	local M = self.def.moves
	if self.buffer.special > 0 then
		self.buffer.special = 0
		local K = self.kit
		if K then
			if c:down() and K.downB then return self:startKit("downB", c) end
			if c:up() and K.upb then
				if self.usedUpB then return false end
				self.usedUpB = true
				return self:startKit("upb", c)
			end
			if math.abs(c.x) > 0.5 and not c:up() and not c:down() and K.sideB then return self:startKit("sideB", c) end
			if not c:up() and not c:down() and math.abs(c.x) <= 0.5 and K.neutralB then return self:startKit("neutralB", c) end
		end
		if c:down() then
			if M.summon then self:startSummon() elseif M.downB then self:startAttack("downB") end
			return true
		end
		if c:up() then
			if self.usedUpB then return false end
			self:startUpB(c)
			return true
		end
		if math.abs(c.x) > 0.5 and M.sideB then
			self.facing = math.sign(c.x)
			self:startAttack("sideB")
			return true
		end
		if M.fireball then self:startCharge() elseif M.neutralB then self:startAttack("neutralB") end
		return true
	end
	if self.buffer.grab > 0 and ground then
		self.buffer.grab = 0
		self:startAttack("grab")
		return true
	end
	if self.buffer.attack > 0 then
		self.buffer.attack = 0
		if ground then
			local function sm(at) return self:smashed(at) or c.smash end
			if self.state == "run" and M.dashAttack and math.abs(self.vx) > self.def.walkSpeed * 0.6 and math.abs(c.x) > 0.5 and not c:up() and not c:down() and not sm(self.tapX) then
				self.facing = math.sign(c.x)
				self:startAttack("dashAttack")
			elseif c:up() then
				self:startAttack((M.usmash and sm(self.tapUp)) and "usmash" or "utilt")
			elseif c:down() then
				self:startAttack((M.dsmash and sm(self.tapDown)) and "dsmash" or "dtilt")
			elseif math.abs(c.x) > 0.5 then
				self.facing = math.sign(c.x)
				self:startAttack((M.fsmash and sm(self.tapX)) and "fsmash" or "ftilt")
			else
				self:startAttack("jab")
			end
		else
			if c:up() then self:attackOr("uair", "nair")
			elseif c:down() then self:attackOr("dair", "nair")
			elseif math.abs(c.x) > 0.5 then self:attackOr(math.sign(c.x) == self.facing and "fair" or "bair", "nair")
			else self:startAttack("nair") end
		end
		return true
	end
	return false
end

function Fighter:st_jumpsquat(c)
	-- pressing attack/special during the squat turns it into an up attack / up special
	if self.buffer.attack > 0 and c:up() and not self.m.lobby then
		self.buffer.attack = 0
		self:startAttack((self.def.moves.usmash and self:smashed(self.tapUp)) and "usmash" or "utilt")
		return
	end
	if self.buffer.special > 0 and c:up() and not self.usedUpB and not self.m.lobby then
		self.buffer.special = 0
		self:startUpB(c)
		return
	end
	if self.t >= 4 then
		local full = c:held("jump")
		self.vy = full and self.def.jumpV or self.def.shortHopV
		if math.abs(c.x) > 0.3 then self.vx = c.x * self.def.airSpeed end
		self.grounded, self.platform = false, nil
		self:setState("air")
		self.m:event({ k = "sfx", s = "jump" })
	end
end
function Fighter:st_air(c)
	if self:tryCommon(c, false) then return end
	if self.buffer.jump > 0 and self.jumpsLeft > 0 then
		self.buffer.jump = 0
		self.jumpsLeft -= 1
		self.fastFalling = false
		self.vy = self.def.doubleJumpV
		self.vx = c.x * self.def.airSpeed
		if math.abs(c.x) > 0.3 then self.facing = math.sign(c.x) end
		self.m:event({ k = "sfx", s = "djump" })
		self.m:event({ k = "puff", x = self.x, y = self.y, c = 0xf0f2f3, n = 6 })
	end
	if self.buffer.shield > 0 and not self.airdodged and not self.m.lobby then
		self.buffer.shield = 0
		self:startAirdodge(c)
		return
	end
	if c:tappedDown() and self.vy > -1.5 then self.fastFalling = true end
end
function Fighter:st_helpless() end

function Fighter:startAttack(name)
	self.move = self.def.moves[name]
	if not self.move then return end
	self.moveName = name
	self.attackId = self.m:newId()
	self:setState("attack")
	if self.move.lunge and self.grounded then self.vx = self.facing * self.move.lunge end
	self.m:event({ k = "sfx", s = (name == "jab") and "swingQuick" or "swing" })
end
-- which swoosh a move draws when it has no `fx` of its own (the web game's SWOOSH_BY_MOVE)
local SWOOSH_BY_MOVE = { dashAttack = "low", jab = "jab", ftilt = "arc", utilt = "up", dtilt = "low", fsmash = "arc", usmash = "up", dsmash = "low2",
	nair = "spin", fair = "arc", bair = "back", uair = "up", dair = "down", neutralB = "arc", sideB = "arc", downB = "low2", upb = "spin" }

--- Tells the players' screens to draw the swing of hit `h` (a crescent, ring, sweep or streak in the fighter's colours)
--- as its hit window opens. `name` = the move's name, `fx` = its own swoosh if it has one.
function Fighter:emitSwoosh(h, name, fx)
	fx = fx or SWOOSH_BY_MOVE[name] or "spin"
	if fx == "grab" or fx == "none" or fx == "hex" then return end
	local bx, by, bw, bh = h.box[1], h.box[2], h.box[3], h.box[4]
	local x1 = self.facing > 0 and (self.x + bx) or (self.x - bx - bw)
	self.m:event({ k = "swoosh", slot = self.slot, fx = fx, x = math.round(self.x), y = math.round(self.y), f = self.facing,
		b = { math.round(x1), math.round(self.y + by), math.round(x1 + bw), math.round(self.y + by + bh) }, d = (h.to or h.from) - h.from + 1 })
end

function Fighter:st_attack(c)
	local m = self.move
	local M = self.def.moves
	-- the swing's swoosh (LACY's own strips draw her sword swipes)
	if m.hits and not m.grab and not m.anim then
		for _, h in m.hits do
			if h.from == self.t then self:emitSwoosh(h, self.moveName, m.fx) end
		end
	end
	if m.hits and #m.hits > 1 then
		for _, h in m.hits do
			if h.from == self.t and self.t > 1 then self.attackId = self.m:newId() end -- each beat of a multi-hit hits again
		end
	end
	if m.orb and self.t == m.spawnAt then
		local orb = Entities.VoidOrb.new(self.m, self, m.orb)
		self.voidOrb = orb
		self.m:addProjectile(orb)
	end
	if m.projectile and self.t == m.spawnAt then
		self.m:addProjectile(Entities.EnergyBolt.new(self.m, self, m.projectile))
	end
	if m.pool and m.hits and self.t == m.hits[1].from then
		local pool = Entities.ShadowPool.new(self.m, self, m.pool)
		if pool.alive then self.m:addPool(pool) end
	end
	if m.slide and self.t >= m.slide.from and self.t <= m.slide.to then
		self.vx = self.facing * m.slide.vx * (1 - (self.t - m.slide.from) / (m.slide.to - m.slide.from + 4))
	end
	if self.t >= (m.frames or 20) then
		self:setState(self.grounded and "idle" or "air")
		return
	end
	-- aerials can still drift; fast fall works mid-attack
	if not self.grounded and c:tappedDown() and self.vy > -1.5 then self.fastFalling = true end
	local _ = M
end

-- the hitboxes this fighter's attack has out this frame
function Fighter:activeHitboxes(out)
	local first = #out + 1
	self:collectHitboxes(out)
	local k = self.scale or 1
	if k ~= 1 then -- a giant / tiny story foe: its attacks grow / shrink around its feet
		for i = first, #out do
			local b = out[i]
			b.x1, b.x2 = self.x + (b.x1 - self.x) * k, self.x + (b.x2 - self.x) * k
			b.y1, b.y2 = self.y + (b.y1 - self.y) * k, self.y + (b.y2 - self.y) * k
		end
	end
end
--- Adds this fighter's live hitboxes (normals, kit specials, ledge attack, up special) to `out`, unscaled.
function Fighter:collectHitboxes(out)
	local function add(h, special, grab)
		local bx, by, bw, bh = h.box[1], h.box[2], h.box[3], h.box[4]
		local x1 = self.facing > 0 and (self.x + bx) or (self.x - bx - bw)
		table.insert(out, { x1 = x1, x2 = x1 + bw, y1 = self.y + by, y2 = self.y + by + bh, h = h, owner = self, id = self.attackId, facing = self.facing, grab = grab, special = special })
	end
	local s = self.state
	if s == "attack" and self.move.hits then
		local special = self.moveName == "sideB" or self.moveName == "neutralB" or self.moveName == "downB"
		for _, h in self.move.hits do
			if self.t >= h.from and self.t <= h.to then add(h, special, self.move.grab == true) end
		end
	elseif s == "kit" then
		self:kitHitboxes(out, add)
	elseif s == "ledgeattack" and self.t >= 14 and self.t <= 18 then
		add(LEDGE_ATTACK, false, false)
	elseif s == "upb" then
		for _, h in self.def.moves.upb.hits or {} do
			if self.t >= h.from and self.t <= h.to then add(h, true, false) end
		end
	end
end

--------------------------------------------------------------------------- physics and collision
function Fighter:physics(c)
	local d = self.def
	local s = self.state
	if s == "grabbed" or s == "seized" or s == "respawn" then return end
	if string.sub(s, 1, 5) == "ledge" then return end
	if self.dropTimer > 0 then self.dropTimer -= 1 end
	local canSteerAir = (s == "air" or s == "helpless" or s == "attack" or s == "charge" or s == "summon" or (s == "kit" and not self.kitNoSteer)) and not self.grounded
	if self.grounded then
		if s == "run" then
			local target = c.x * d.walkSpeed * self:speedMult()
			self.vx += math.sign(target - self.vx) * math.min(math.abs(target - self.vx), d.runAccel)
		elseif s ~= "roll" then
			self.vx -= math.sign(self.vx) * math.min(math.abs(self.vx), d.groundFriction)
		end
		self.vy = 0
	else
		if canSteerAir then
			local max = d.airSpeed * self:speedMult() * (s == "helpless" and 0.9 or 1)
			if math.abs(c.x) > 0.2 then
				local target = c.x * max
				self.vx += math.sign(target - self.vx) * math.min(math.abs(target - self.vx), d.airAccel)
			else
				self.vx -= math.sign(self.vx) * math.min(math.abs(self.vx), d.airFriction)
			end
		end
		local upb = d.moves.upb
		local noGravity = (s == "upb" and self.t <= (upb.riseAt or 0)) or (s == "airdodge" and self.adDirected) or s == "limit" or s == "holding" or (s == "kit" and self.kitFloat)
		if not noGravity then
			local g = ((s == "hitstun") and PHYS.gravity * PHYS.hitstunGravity or PHYS.gravity) * (self.gravK or 1)
			local cap = self.fastFalling and PHYS.fastFall or PHYS.maxFall
			if self.fastFalling and s ~= "hitstun" and self.vy >= -1 then
				self.vy = cap
			else
				self.vy = math.min(cap, self.vy + g)
			end
		end
	end
	-- launch velocity decays in a straight line
	local lm = math.sqrt(self.lx * self.lx + self.ly * self.ly)
	if lm > 0 then
		local nm = math.max(0, lm - PHYS.launchDecay * (self.grounded and 6 or 1))
		self.lx *= nm / lm
		self.ly *= nm / lm
	end
	local px, py = self.x, self.y
	self.x += self.vx + self.lx
	self.y += self.vy + self.ly
	self:collide(px, py, c)
	self:tryLedgeGrab(c)
end

function Fighter:collide(px, py, c)
	local b = self.def.body
	local goingDown = self.y >= py
	local landed = nil
	for _, p in self.m.stage.platforms do
		if p.solid then -- side walls and ceiling of the solid island
			local inX = self.x + b.w / 2 > p.x1 and self.x - b.w / 2 < p.x2
			local inY = self.y > p.y + 2 and self.y - b.h < p.bottom
			if inX and inY then
				if py - b.h >= p.bottom - 1 then
					self.y = p.bottom + b.h
					self.vy = math.max(0, self.vy)
					self.ly = math.abs(self.ly) * 0.5
				elseif px <= p.x1 - b.w / 2 + 1 then
					self.x = p.x1 - b.w / 2
					self.vx = math.min(0, self.vx)
					self.lx = -math.abs(self.lx) * 0.5
				elseif px >= p.x2 + b.w / 2 - 1 then
					self.x = p.x2 + b.w / 2
					self.vx = math.max(0, self.vx)
					self.lx = math.abs(self.lx) * 0.5
				end
			end
		end
		if goingDown and self.x >= p.x1 and self.x <= p.x2 and py <= p.y + 0.01 and self.y >= p.y then
			local skip = false
			if not p.solid and self.dropTimer > 0 and self.dropFrom == p then skip = true end
			if not p.solid and self.state ~= "hitstun" and c:down() and not self.grounded and self.fastFalling then skip = true end
			if not skip then landed = p end
		end
	end
	if self.grounded and self.platform and (self.x < self.platform.x1 or self.x > self.platform.x2) then
		self.grounded, self.platform = false, nil -- walked off an edge
		local s = self.state
		if s == "idle" or s == "run" or s == "land" or s == "taunt" then self:setState("air") end
	end
	if landed and not self.grounded then
		-- a strong hit into the floor bounces instead of landing
		if self.state == "hitstun" and self.ly > 4 then
			self.ly = -self.ly * 0.6
			self.y = landed.y
			self.m:event({ k = "puff", x = self.x, y = self.y, c = 0xd99350, n = 6 })
			return
		end
		self.y, self.vy, self.ly = landed.y, 0, 0
		self.grounded, self.platform = true, landed
		self.jumpsLeft, self.airdodged, self.usedUpB, self.fastFalling, self.ledgeGrabs = (self.swift > 0 and 2 or 1), false, false, false, 0
		self:onLand()
	elseif landed and self.grounded then
		self.y, self.platform = landed.y, landed
	end
end

function Fighter:onLand()
	local s = self.state
	if s == "attack" and self.move.landLag then
		self:setState("land")
		self.landLag = self.move.landLag
	elseif s == "air" or s == "helpless" or s == "airdodge" then
		self:setState("land")
		self.landLag = (s == "helpless") and 14 or 3
		self.m:event({ k = "sfx", s = "land" })
	elseif s == "hitstun" and self.t >= self.hitstun - 2 then
		if (self.dazeAfter or 0) > 0 then -- (KAGARI's HLB chops: STUNNED on landing)
			self:setState("dizzy")
			self.t = math.max(0, 150 - self.dazeAfter)
			self.dazeAfter = 0
		else
			self:setState("idle")
		end
	elseif s == "kit" and self.kitSpec.helpless and self.t > 12 then
		self:setState("land")
		self.landLag = 10
	elseif s == "kit" and self.kitSpec.landLag and self.t < self.kitSpec.frames - 4 and not self.kitSpec.hold then
		self:setState("land")
		self.landLag = self.kitSpec.landLag
	elseif s == "upb" and self.t > 12 then
		self:setState("land")
		self.landLag = 10
	end
end

function Fighter:dropThrough()
	self.dropFrom, self.dropTimer = self.platform, 14
	self.grounded, self.platform = false, nil
	self.y += 1
	self.vy = 1.5
	self:setState("air")
end

function Fighter:checkBlast()
	local B = self.m.stage.blast or BLAST
	if self.x < B.left or self.x > B.right or self.y > B.bottom or (self.y < B.top and self.state == "hitstun") then
		self.m:onKO(self)
	end
end

function Fighter:ko()
	self.alive = false
	self.possessed = 0
	self.ledge = nil
	if self.voidOrb then self.voidOrb:remove() end
	if self.grabbed then
		self.grabbed.grabbedBy = nil
		self.grabbed:setState("air")
		self.grabbed = nil
	end
	if self.grabbedBy then
		self.grabbedBy.grabbed = nil
		self.grabbedBy:setState("idle")
		self.grabbedBy = nil
	end
	self.respawnTimer = 70
end

function Fighter:respawn()
	self.alive = true
	self.percent, self.slow, self.possessed, self.possessImmune = 0, 0, 0, 0
	self.curse, self.swift, self.star = 0, 0, 0
	self.x, self.y, self.vx, self.vy, self.lx, self.ly = 0, -230, 0, 0, 0, 0
	if self.m.lobby then self.x, self.y = (self.m.rng:NextNumber() < 0.5 and -1 or 1) * (80 + self.m.rng:NextNumber() * 40), -120 end -- (between the pads)
	self.grounded, self.facing, self.jumpsLeft, self.usedUpB, self.airdodged = false, 1, 1, false, false
	self:setState(self.m.lobby and "air" or "respawn")
	self.invincible = 0
end

--------------------------------------------------------------------------- defence (fighterDefense.js)
function Fighter:st_shield(c)
	if self.shieldStun > 0 then
		self.shieldStun -= 1
		return
	end
	self.shieldHp -= 0.14
	if self.shieldHp <= 0 then self:breakShield() return end
	if not c:held("shield") then
		self:setState("land")
		self.landLag = 6
		return
	end
	if self.buffer.jump > 0 then
		self.buffer.jump = 0
		self:setState("jumpsquat")
		return
	end
	if self.buffer.grab > 0 or (self.buffer.attack > 0 and c:held("shield")) then
		self.buffer.grab, self.buffer.attack = 0, 0
		self:startAttack("grab")
		return
	end
	if c:tappedSide() then self:startRoll(math.sign(c.x)) return end
	if c:tappedDown() then
		self:setState("spotdodge")
		self.m:event({ k = "sfx", s = "dodge" })
	end
end
function Fighter:breakShield()
	self.shieldHp = 30
	self:setState("dizzy")
	self.vy = -6
	self.grounded = false
	self.m:event({ k = "sfx", s = "bighit" })
	self.m:event({ k = "text", slot = self.slot, s = "SHIELD BREAK!", c = 0xff5a5a })
end
function Fighter:st_dizzy()
	if self.t > 150 and self.grounded then self:setState("idle") end
end
function Fighter:startRoll(dir)
	self:setState("roll")
	self.rollDir = dir
	self.m:event({ k = "sfx", s = "dodge" })
end
function Fighter:st_roll()
	self.vx = self.t < 18 and self.rollDir * 3.6 or 0
	if self.t == 24 then
		self.facing = -self.rollDir
		self:setState("idle")
	end
end
function Fighter:st_spotdodge()
	self.vx = 0
	if self.t >= 22 then self:setState("idle") end
end
function Fighter:startAirdodge(c)
	self.airdodged = true
	self:setState("airdodge")
	self.m:event({ k = "sfx", s = "dodge" })
	local mag = math.sqrt(c.x * c.x + c.y * c.y)
	if mag > 0.3 then
		self.vx, self.vy = c.x / mag * 5.5, c.y / mag * 5.5
		self.adDirected = true
	else
		self.adDirected = false
	end
	self.fastFalling = false
end
function Fighter:st_airdodge()
	if self.adDirected then
		self.vx *= 0.88
		self.vy *= 0.88
	end
	if self.t >= 28 then self:setState("air") end
end
function Fighter:isIntangible()
	local s, t = self.state, self.t
	if self.invincible > 0 or self.star > 0 or s == "respawn" then return true end
	if s == "roll" then return t >= 4 and t <= 16 end
	if s == "spotdodge" then return t >= 3 and t <= 16 end
	if s == "airdodge" then return t >= 3 and t <= 20 end
	if s == "limit" then return true end
	if s == "ledgeclimb" then return t <= 12 end
	if s == "ledgeroll" then return t <= 22 end
	if s == "ledgeattack" then return t <= 10 end
	return false
end
--- Reeling from a hit until the hitstun runs out (or you slide to a stop). A hit with `daze` (KAGARI's HLB chops)
--- leaves you STUNNED after it: 'dizzy' for `daze` frames once you're on the ground (it waits up to 40 frames to land).
function Fighter:st_hitstun()
	if self.t >= self.hitstun or (self.grounded and self.t > 4 and math.abs(self.lx) + math.abs(self.ly) < 0.5) then
		local daze = self.dazeAfter or 0
		if daze > 0 and not self.grounded and self.t < self.hitstun + 40 then return end
		self.dazeAfter = 0
		if daze > 0 and self.grounded then
			self:setState("dizzy")
			self.t = math.max(0, 150 - daze)
			return
		end
		self:setState(self.grounded and "idle" or "air")
	end
end

--------------------------------------------------------------------------- grabs and throws (fighterGrab.js)
function Fighter:onGrab(target)
	self.grabbed = target
	target.grabbedBy = self
	target:setState("grabbed")
	target.vx, target.vy, target.lx, target.ly = 0, 0, 0, 0
	self:setState("holding")
	self.m:event({ k = "sfx", s = "grab" })
end
function Fighter:st_holding(c)
	local t = self.grabbed
	if not t or not t.alive then
		self.grabbed = nil
		self:setState("idle")
		return
	end
	t.x, t.y = self.x + self.facing * 26, self.y
	if (self.pummelCd or 0) > 0 then self.pummelCd -= 1 end
	local dir = nil
	if self.t > 6 then
		if c:up() then dir = "up"
		elseif c:down() then dir = "down"
		elseif math.abs(c.x) > 0.5 then dir = (math.sign(c.x) == self.facing) and "forward" or "back"
		elseif self.buffer.grab > 0 then dir = "forward"
		elseif self.buffer.attack > 0 and (self.pummelCd or 0) <= 0 then
			self.buffer.attack = 0
			self:pummel(t)
		end
	end
	if self.t > 50 then dir = "forward" end
	if dir then
		local th = self.def.moves.throws[dir]
		t.grabbedBy, self.grabbed = nil, nil
		local facing = (dir == "back") and self.facing or self.facing
		self.m:applyHit(t, { h = th, owner = self, facing = facing, id = self.m:newId() }, self.x)
		self:setState("attack")
		self.move = { frames = 18 }
		self.moveName = "throw"
		self.throwDir = dir
		self.attackId = self.m:newId()
		self.m:event({ k = "sfx", s = "throw" })
	end
end
function Fighter:st_grabbed(c)
	-- mash to break free sooner; the higher your damage, the longer it takes
	local mash = 0
	for _, b in { "jump", "attack", "special", "shield", "grab" } do
		if c:pressed(b) then mash += 1 end
	end
	if c:tappedSide() or c:tappedDown() then mash += 1 end
	if mash > 0 then self.t += mash * math.max(2, 5 - math.floor(self.percent / 60)) end
	if not self.grabbedBy or self.t > 60 then
		local h = self.grabbedBy
		if h and h.grabbed == self then
			h.grabbed = nil
			h:setState("idle")
			h.lx = -h.facing * 2.2
			self.lx = h.facing * 2.6
			self.m:event({ k = "text", slot = self.slot, s = "ESCAPED!", c = 0x9ad8f0 })
		end
		self.grabbedBy = nil
		self:setState("idle")
	end
end
-- a pummel while holding someone: 2%, no knockback
function Fighter:pummel(t)
	local dmg = 2
	t.percent = math.min(999, t.percent + dmg)
	if t.state ~= "limit" then t.limit = math.min(LIMIT_MAX, t.limit + dmg) end
	t.stats.damageTaken += dmg
	self.stats.damageDealt += dmg
	t.flash, t.hitstop, self.hitstop, self.pummelCd = 3, 4, 4, 12
	self.m:event({ k = "spark", x = t.x - self.facing * 6, y = t.y - 30, s = 0.6 })
	self.m:event({ k = "sfx", s = "hitLight" })
end

--------------------------------------------------------------------------- ledges (fighterLedge.js)
function Fighter:hangPos(L)
	return L.x + L.side * (self.def.body.w / 2 + 1), L.y + self.def.body.h - 14
end
function Fighter:tryLedgeGrab(c)
	local s = self.state
	if self.grounded or self.ledgeCooldown > 0 or self.possessed > 0 then return end
	if not (s == "air" or s == "helpless" or s == "upb" or s == "airdodge") then return end
	if s == "upb" and self.t < (self.def.moves.upb.riseAt or 0) + 2 then return end
	if c.y > 0.5 then return end -- holding down: don't grab
	for _, p in self.m.stage.platforms do
		if p.solid then
			for _, side in { -1, 1 } do
				local L = { p = p, side = side, x = side < 0 and p.x1 or p.x2, y = p.y }
				local hx = self:hangPos(L)
				local outside = (side < 0) and self.x <= p.x1 or (side > 0 and self.x >= p.x2)
				if outside then
					local rec = s == "upb" or s == "helpless"
					local top = self.y - self.def.body.h - L.y
					local ok = math.abs(self.x - hx) <= (rec and 32 or 20) and top >= (rec and -46 or -34) and top <= (rec and 34 or 22)
					if ok and (s == "upb" or self.vy >= -1.5) then
						local taken = false
						for _, f in self.m.fighters do
							if f ~= self and f.alive and f.ledge and f.ledge.p == p and f.ledge.side == side and string.sub(f.state, 1, 5) == "ledge" then taken = true end
						end
						if not taken then
							self:grabLedge(L)
							return
						end
					end
				end
			end
		end
	end
end
function Fighter:grabLedge(L)
	local hx, hy = self:hangPos(L)
	self.ledge = L
	self:setState("ledge")
	self.x, self.y, self.vx, self.vy, self.lx, self.ly = hx, hy, 0, 0, 0, 0
	self.facing = -L.side
	self.fastFalling = false
	self.jumpsLeft, self.usedUpB, self.airdodged = 1, false, false -- a fresh recovery
	if self.ledgeGrabs == 0 then self.invincible = math.max(self.invincible, 36) end -- safe on the first grab only
	self.ledgeGrabs += 1
	self.m:event({ k = "sfx", s = "land" })
end
function Fighter:letGoLedge(cooldown)
	self.ledgeCooldown = cooldown or 30
	self:setState("air")
	self.vy = 1
	self.ledge = nil
end
function Fighter:st_ledge(c)
	local L = self.ledge
	local toward = -L.side
	if self.t < 8 then return end
	if self.t > 300 then self:letGoLedge(60) return end
	if self.buffer.jump > 0 then
		self.buffer.jump = 0
		self.ledge = nil
		self:setState("air")
		self.y = L.y - 6
		self.vy = self.def.jumpV
		self.vx = toward * 1.2
		self.ledgeCooldown = 20
		self.m:event({ k = "sfx", s = "jump" })
		return
	end
	if self.buffer.attack > 0 and not self.m.lobby then self.buffer.attack = 0 self:setState("ledgeattack") return end
	if self.buffer.shield > 0 then self.buffer.shield = 0 self:setState("ledgeroll") return end
	if c.x * toward > 0.5 or c.y < -0.5 then self:setState("ledgeclimb") return end
	if c.x * toward < -0.5 or c.y > 0.5 then self:letGoLedge() return end
end
-- moves from the hang position onto the stage over `frames`, ending `dist` px in from the edge
function Fighter:climbTo(frames, dist)
	local L = self.ledge
	if not L then return true end
	local hx, hy = self:hangPos(L)
	local k = math.min(1, self.t / frames)
	local up, over = math.min(1, k * 2), math.max(0, k * 2 - 1)
	self.x = hx + (-L.side) * (self.def.body.w / 2 + 1 + dist) * over
	self.y = hy + (L.y - hy) * up
	if self.t >= frames then
		self.x, self.y = L.x - L.side * dist, L.y
		self.grounded, self.platform, self.ledge = true, L.p, nil
		return true
	end
	return false
end
function Fighter:st_ledgeclimb() if self:climbTo(18, 18) then self:setState("idle") end end
function Fighter:st_ledgeroll() if self:climbTo(28, 72) then self:setState("idle") end end
function Fighter:st_ledgeattack()
	if self.t < 14 then self:climbTo(14, 14) return end
	if self.ledge then self:climbTo(14, 14) end
	if self.t == 14 then
		self.attackId = self.m:newId()
		self.m:event({ k = "sfx", s = "swing" })
	end
	if self.t >= 30 then self:setState("idle") end
end

--------------------------------------------------------------------------- specials (fighterSpecials.js)
function Fighter:startCharge()
	self:setState("charge")
	self.charge = 0
	self.m:event({ k = "sfx", s = "charge" })
end
function Fighter:st_charge(c)
	local fb = self.def.moves.fireball
	self.charge = math.min(fb.chargeMax, self.charge + 1)
	if not self.grounded then self.vy = math.min(self.vy, 1.5) end -- hover a little while charging in the air
	local release = not c:held("special") and self.t > 3
	if release or (self.isCpu and self.t >= (self.cpuChargeTarget or 20)) then
		self:releaseFireball()
	elseif self.buffer.shield > 0 and self.grounded then
		self.buffer.shield = 0
		self:setState("shield")
	end
end
function Fighter:releaseFireball()
	local fb = self.def.moves.fireball
	local k = self.charge / fb.chargeMax
	self.m:addProjectile(Entities.Fireball.new(self.m, self, k))
	self.m:event({ k = "sfx", s = "fireball" })
	self:setState("attack")
	self.move = { frames = 16 }
	self.moveName = "fireball"
	self.attackId = self.m:newId()
end
function Fighter:startSummon() self:setState("summon") end
function Fighter:st_summon()
	local m = self.def.moves.summon
	if self.t == m.spawnAt then
		local alive = {}
		for _, s in self.souls do
			if s.alive then table.insert(alive, s) end
		end
		self.souls = alive
		if #self.souls < m.maxSouls and self.summonCooldown <= 0 then
			local soul = Entities.Soul.new(self.m, self, false)
			table.insert(self.souls, soul)
			self.m:addSoul(soul)
			self.summonCooldown = m.cooldown
			self.m:event({ k = "sfx", s = "summon" })
		else
			self.m:event({ k = "puff", x = self.x + self.facing * 24, y = self.y - 4, c = 0x6b5b73, n = 6 })
		end
	end
	if self.t >= m.frames then self:setState(self.grounded and "idle" or "air") end
end
function Fighter:startUpB(c)
	self.usedUpB = true
	self:setState("upb")
	self.attackId = self.m:newId()
	if math.abs(c.x) > 0.3 then self.facing = math.sign(c.x) end
	self.vx, self.vy, self.lx, self.ly = 0, 0, 0, 0
	self.m:event({ k = "sfx", s = "upb" })
end
function Fighter:st_upb(c)
	local u = self.def.moves.upb
	if u.hits and not (self.kit and self.kit.stripFor) then
		for _, h in u.hits do
			if h.from == self.t and not (u.jet and (h.angle or 0) < 0) then self:emitSwoosh(h, "upb", u.fx) end
		end
	end
	if u.hits and #u.hits > 1 and self.t > (u.riseAt or 0) then
		for _, h in u.hits do
			if h.from == self.t then self.attackId = self.m:newId() end -- multi-hit: each window hits again
		end
	end
	if u.jet then
		-- Soulfire Jet: steady thrust from flames under the feet
		local j = u.jet
		if self.t < u.riseAt then
			self.vy = 0
			self.vx *= 0.8
			return
		end
		if self.t == u.riseAt then
			self.vy = u.kick
			self.grounded, self.platform = false, nil
		end
		if self.t <= j.to then self.vy = math.max(j.maxRise, self.vy - j.thrust) end
		self.vx = c.x * u.drift
		if math.abs(c.x) > 0.3 then self.facing = math.sign(c.x) end
		if self.t >= u.frames then self:setState("helpless") end
		return
	end
	if self.t < u.riseAt then
		self.vy = 0
		return
	end
	if self.t == u.riseAt then
		self.vy = u.riseV
		self.grounded, self.platform = false, nil
	end
	self.vx = c.x * u.drift + (u.pushX or 0) * self.facing * math.max(0, 1 - (self.t - u.riseAt) / 12)
	if self.t >= u.frames then self:setState("helpless") end
end

--------------------------------------------------------------------------- Limits
function Fighter:startLimit()
	local L = self.def.limit
	if L.groundOnly and not self.grounded then
		self.m:event({ k = "text", slot = self.slot, s = "GROUND ONLY", c = 0xffd34f })
		return false
	end
	self.limit, self.limitReadyShown = 0, false
	self.stats.limits += 1
	self:setState("limit")
	self.vx, self.vy, self.lx, self.ly = 0, 0, 0, 0
	self.limitVictims = {}
	self.m:startLimit(self)
	return true
end
function Fighter:st_limit()
	if self.kit and self.kit.limit then return self:stSuper() end
	local L = self.def.limit
	if L.type == "spirits" then
		-- MARCH OF THE FALLEN: fifteen spirits rise and swoop at rivals
		local elapsed = self.t - L.summonAt
		if elapsed >= 0 and elapsed % L.spawnEvery == 0 and elapsed / L.spawnEvery < L.count then
			local index = elapsed / L.spawnEvery + 1
			self.m:addSoul(Entities.Soul.new(self.m, self, true, index))
			self.m:event({ k = "sfx", s = "summon" })
		end
		if self.t >= L.frames then
			self.invincible = 20
			self:setState(self.grounded and "idle" or "air")
		end
		return
	end
	if L.type == "undertow" then
		-- THE UNDERTOW: he melts, the flood spreads over the floor, the deep eats anyone standing in it
		local catchAt = L.melt + L.flood
		if self.t == catchAt then
			local P = self.platform or self.m.stage.platforms[1]
			for _, f in self.m.fighters do
				if f ~= self and f.alive and f.team ~= self.team and f.grounded and f.platform == P and math.abs(f.x - self.x) <= L.spread
					and not f:isIntangible() then
					table.insert(self.limitVictims, f)
					f:setState("seized")
					f.vx, f.vy, f.lx, f.ly = 0, 0, 0, 0
				end
			end
			self.m:event({ k = "undertow", slot = self.slot, phase = #self.limitVictims > 0 and "caught" or "miss" })
		end
		if #self.limitVictims > 0 then
			local after = self.t - catchAt - L.eyesFor
			if after >= 0 and after % L.chompEvery == 0 and after / L.chompEvery < L.chomps then
				for _, v in self.limitVictims do
					if v.alive then
						self.m:applyHit(v, { h = L.chomp, owner = self, facing = self.facing, id = self.m:newId(), special = true }, self.x)
						v:setState("seized")
						v.lx, v.ly = 0, 0
					end
				end
				self.m:event({ k = "shake", a = 5 })
			end
			local finalAt = catchAt + L.eyesFor + L.chomps * L.chompEvery + L.spitAfter
			if self.t == finalAt then
				for _, v in self.limitVictims do
					if v.alive then
						v:setState("air")
						self.m:applyHit(v, { h = L.final, owner = self, facing = math.sign(v.x - self.x) ~= 0 and math.sign(v.x - self.x) or 1, id = self.m:newId(), special = true }, self.x)
					end
				end
				self.limitVictims = {}
				self.m:event({ k = "shake", a = 10 })
			end
			if self.t >= finalAt + 4 then
				self.invincible = 30
				self:setState(self.grounded and "idle" or "air")
			end
		elseif self.t >= catchAt + L.recede then
			self.invincible = 30
			self:setState(self.grounded and "idle" or "air")
		end
		return
	end
	if self.t >= 60 then self:setState(self.grounded and "idle" or "air") end
end
function Fighter:st_seized()
	-- held under by a Limit: nothing to do until it lets go
	if self.t > 400 then self:setState("air") end
end

--------------------------------------------------------------------------- which sprite frame shows (fighterRender.js)
-- returns the sheet key, the frame index (0-based) and the sheet's origin (0..1), plus flip
function Fighter:spriteFrame()
	local d = self.def
	local look = self.look
	local s = self.state
	self.anim += 2 -- (asked every other game frame, when a picture goes out)
	local FC = d.frameCounts
	local sheet, frame = look.sheets.idle, math.floor(self.anim / 6) % (FC and FC.idle or 32)
	local A = d.moveAnims
	-- the drawn animation for this state, if there is one
	local key = nil
	if s == "attack" then
		key = (self.moveName == "throw") and ("throw_" .. (self.throwDir or "forward")) or self.moveName
	elseif s == "dizzy" or s == "seized" then
		key = (s == "seized") and "grabbed" or "hitstun"
	elseif s == "kit" then
		key = self.kitSpec.anim or self.kitName
	elseif s == "charge" or s == "summon" or s == "upb" or s == "limit" or s == "hitstun" or s == "shield" or s == "grabbed" or s == "ledge" or s == "holding" then
		key = s
	elseif s == "taunt" then
		key = "taunt"
	end
	if s ~= "run" then self.runPhase = 0 end
	if s == "run" then
		self.runPhase += (0.11 + math.abs(self.vx) * 0.035) * 2
		local rc = d.runCycle or (FC and { 0, FC.run }) or { 3, 5 }
		sheet, frame = look.sheets.run, rc[1] + math.floor(self.runPhase) % rc[2]
	elseif s == "air" or s == "helpless" or s == "airdodge" then
		sheet, frame = (self.vy < 0) and look.sheets.jump or look.sheets.fall, math.floor(self.anim / 5) % (FC and FC.jump or 4)
	elseif s == "ledgeclimb" or s == "ledgeroll" or s == "ledgeattack" then
		key = (s == "ledgeattack" and self.t >= 14) and "dtilt" or "ledge"
	end
	-- Soul Summoner's own drawn taunt strip (his default look)
	if s == "taunt" and d.tauntSheet and self.lookId == "default" and d.taunt and d.taunt.anim then
		return d.tauntSheet, math.min(d.taunt.anim[1] - 1, math.floor(self.t / d.taunt.anim[2])), false
	end
	-- LACY: her own strips (attack1 / attack2 / guard / counter / grab / hit) for what her moves sheet doesn't draw
	local K = self.kit
	if K and K.stripFor and not (key and A[key]) then
		local strip, total, loop = nil, 30, false
		if s == "attack" and self.move and self.move.anim then
			strip, total = self.move.anim, self.move.frames or 30
		elseif s == "kit" then
			strip, total = self.kitSpec.strip, self.kitSpec.frames
		elseif key or K.stripFor[s] then
			strip = K.stripFor[key or s] or K.stripFor[s]
			loop = true
		end
		local sk = strip and look.sheets[strip]
		if sk then
			local count = (d.frameCounts and d.frameCounts[strip]) or 4
			local f = loop and (math.floor(self.anim / 6) % count) or math.min(count - 1, math.floor(self.t * count / math.max(1, total)))
			return sk, f, false
		end
	end
	if key and A[key] then
		local a = A[key]
		local tt = self.t
		if s == "ledgeattack" then tt = math.max(0, self.t - 14) end
		local i = math.floor(tt / a[3])
		frame = a[1] + (a[4] and (i % a[2]) or math.min(a[2] - 1, i))
		return look.sheets.moves, frame, true
	end
	return sheet, frame, false
end

Kit.install(Fighter)

return Fighter
