-- One match (or the lobby): fighters, projectiles, hits, KOs, the clock and the result.
-- The server runs it 60 times a second; snapshot() is what the players' screens draw.
-- A Luau port of the match logic in the web game's src/scenes/MatchScene.js.

local Config = require(script.Parent.Parent.Config)
local Fighter = require(script.Parent.Fighter)
local Stages = require(script.Parent.Parent.Stages)
local Items = require(script.Parent.Items)
local StageHz = require(script.Parent.StageHz)

local PHYS, LIMIT_MAX = Config.PHYS, Config.LIMIT_MAX

local Match = {}
Match.__index = Match

-- opts: { stage = id, lobby = bool, stocks, seconds, mode = "duel" | "ffa" | "cpu" | "lobby" }
function Match.new(opts)
	local self = setmetatable({}, Match)
	self.opts = opts
	self.lobby = opts.lobby == true
	self.mode = opts.mode or "ffa"
	self.stage = Stages.make(opts.boss and ("boss:" .. opts.boss.id) or opts.stage or "sky-sanctum")
	self.fighters = {}
	self.projectiles, self.pools, self.souls = {}, {}, {}
	self.hits = {}
	self.hitCount = 0
	self.frame = 0
	self.nextId = 1
	self.events = {}
	self.rng = Random.new()
	self.countdown = self.lobby and 0 or 180 -- 3, 2, 1, GO
	self.timeLeft = (opts.seconds or Config.MATCH.seconds) * 60
	self.over = false
	self.frozen = 0 -- frames the whole match holds still (a Limit's freeze)
	self.koLog = {}
	self.items = opts.items and Items.new(self) or nil -- items falling from the sky (Sim/Items)
	self.hazard = (not self.lobby and opts.hazards ~= false) and StageHz.make(self) or nil -- the stage's hazards (Sim/StageHz)
	return self
end

function Match:newId()
	self.nextId += 1
	return self.nextId
end
-- something the players' screens should show or play (sparks, sounds, texts); sent with the next snapshot
function Match:event(e)
	table.insert(self.events, e)
end
function Match:takeEvents()
	local e = self.events
	self.events = {}
	return e
end

-- adds a fighter; ctrl is a Controller (a player's or a CPU's)
function Match:addFighter(def, ctrl, opts)
	local f = Fighter.new(self, def, ctrl, opts)
	local sp = self.stage.spawns[((opts.slot - 1) % #self.stage.spawns) + 1]
	f.x, f.y = sp.x, sp.y
	if self.lobby then f.x = (self.rng:NextNumber() < 0.5 and -1 or 1) * (80 + self.rng:NextNumber() * 40) end -- (between the pads)
	f.facing = f.x > 0 and -1 or 1
	f.grounded = false
	f:setState("air")
	table.insert(self.fighters, f)
	return f
end
function Match:removeFighter(f)
	local i = table.find(self.fighters, f)
	if i then table.remove(self.fighters, i) end
	if f.grabbed then f.grabbed.grabbedBy = nil f.grabbed:setState("air") end
	if f.grabbedBy then f.grabbedBy.grabbed = nil f.grabbedBy:setState("idle") end
end
function Match:fighterBySlot(slot)
	for _, f in self.fighters do
		if f.slot == slot then return f end
	end
	return nil
end
function Match:addProjectile(p) table.insert(self.projectiles, p) end
function Match:addPool(p) table.insert(self.pools, p) end
function Match:addSoul(s) table.insert(self.souls, s) end

function Match:startLimit(f)
	self:event({ k = "limit", slot = f.slot, name = f.def.limit.name, t = f.def.limit.type })
	self.frozen = math.max(self.frozen, 40)
	self:event({ k = "sfx", s = "limit" })
end

--------------------------------------------------------------------------- one game step
function Match:tick()
	self.frame += 1
	for _, f in self.fighters do
		f.ctrl:beginFrame()
		if f.ctrl.applyNet and not f.isCpu then f.ctrl:applyNet() end
		if f.cpu then f.cpu:poll() end
	end
	if self.countdown > 0 then
		if self.boss and self.boss.cut and self.boss.cut.intro then -- (a boss's entrance plays before the countdown: WIPERWARE)
			self.boss:cutTick()
			return
		end
		self.countdown -= 1
		if self.countdown % 60 == 0 then self:event({ k = "count", n = self.countdown // 60 }) end
		return
	end
	if self.over then return end
	if self.frozen > 0 then -- a Limit's freeze: only the one doing it moves
		self.frozen -= 1
		for _, f in self.fighters do
			if f.state == "limit" then f:step() end
		end
		if self.boss and self.boss.cut then self.boss:cutTick() end -- (a boss's cutscene runs while everyone holds still)
		return
	end
	-- WIPERWARE's REVERSE.DLL: left and right swapped for `reversed` frames (only while the fighters step)
	for _, f in self.fighters do
		if (f.reversed or 0) > 0 then
			f.reversed -= 1
			f.ctrl.x, f.ctrl.px = -f.ctrl.x, -(f.ctrl.px or 0)
			f.flipped = true
		end
	end
	for _, f in self.fighters do
		f:step()
	end
	for _, f in self.fighters do
		if f.flipped then
			f.flipped = nil
			f.ctrl.x, f.ctrl.px = -f.ctrl.x, -(f.ctrl.px or 0)
		end
	end
	for _, list in { self.projectiles, self.pools, self.souls } do
		for _, p in list do
			if p.alive then p:step(self) end
		end
	end
	if self.items then self.items:step() end
	local hz = self.hazard and self.hazard:step() or nil
	self:resolveHits(hz)
	if self.boss then self.boss:tick(self.lastHbs) end
	self:prune()
	if self.story then self.story:tick() end
	if not self.lobby then
		self.timeLeft -= 1
		if self.timeLeft % 60 == 0 and self.timeLeft <= 600 and self.timeLeft > 0 then self:event({ k = "sfx", s = "tick" }) end
		self:checkEnd()
	end
end

function Match:prune()
	for _, name in { "projectiles", "pools", "souls" } do
		local keep = {}
		for _, p in self[name] do
			if p.alive then table.insert(keep, p) end
		end
		self[name] = keep
	end
end

local function overlap(a, b)
	return a.x1 < b.x2 and a.x2 > b.x1 and a.y1 < b.y2 and a.y2 > b.y1
end

-- (`hazard` = the stage's hitboxes this frame: they hit everyone, ignore shields and counters)
function Match:resolveHits(hazard)
	if self.lobby then return end
	local hbs = {}
	for _, f in self.fighters do
		if f.alive then f:activeHitboxes(hbs) end
	end
	for _, p in self.projectiles do
		if p.alive then
			local h = p:hitbox()
			if h then table.insert(hbs, h) end
		end
	end
	for _, s in self.souls do
		if s.alive then
			local h = s:hitbox()
			if h then table.insert(hbs, h) end
		end
	end
	if self.hazard then self.hazard:strike(hbs) end
	local fighterHbs = #hbs
	for _, hz in hazard or {} do
		table.insert(hbs, { x1 = hz.x1, x2 = hz.x2, y1 = hz.y1, y2 = hz.y2, h = hz, owner = nil, facing = 1, id = hz.id, hazard = true })
	end
	for _, hb in hbs do
		for _, t in self.fighters do
			if t.alive and t ~= hb.owner and not (hb.owner and t.team == hb.owner.team) then
				if t:isIntangible() then continue end
				if t.state == "grabbed" or t.state == "seized" then continue end
				local key = tostring(hb.id) .. ":" .. t.slot
				if self.hits[key] then continue end
				if not overlap(hb, t:hurtbox()) then continue end
				self.hits[key] = true
				self.hitCount += 1
				if hb.grab then
					if hb.owner.state == "attack" and t.grounded then hb.owner:onGrab(t) end
					continue
				end
				if not hb.hazard and t.countering and t:countering() and hb.owner ~= t then
					t:counterStrike(hb)
					continue
				end
				local blocked = t.state == "shield" and not hb.hazard
				if blocked then self:shieldHit(t, hb) else self:applyHit(t, hb, (hb.x1 + hb.x2) / 2) end
				if hb.projectile and (not hb.persist or (blocked and hb.projectile.kind ~= "zone")) then hb.projectile:kill() end
				if hb.soul then hb.soul:onBite(t) end
			end
		end
		-- fighters' attacks and fireballs can destroy enemy souls
		if not hb.soul then
			for _, s in self.souls do
				if s.alive and not s.spirit and not (hb.owner and s.team == hb.owner.team) and s.rise <= 0 then
					local key = tostring(hb.id) .. ":s" .. s.id
					if not self.hits[key] and overlap(hb, s:hurtbox()) then
						self.hits[key] = true
						s:damage(hb.h.dmg or 6, math.sign(s.x - (hb.x1 + hb.x2) / 2) ~= 0 and math.sign(s.x - (hb.x1 + hb.x2) / 2) or 1)
						if hb.projectile and not hb.persist then hb.projectile:kill() end
					end
				end
			end
		end
	end
	if fighterHbs < #hbs then hbs = table.move(hbs, 1, fighterHbs, 1, {}) end
	self.lastHbs = hbs -- (a boss is hit by the same attacks: Sim/Boss - not the stage's)
	if self.hitCount > 4000 then
		self.hits = {}
		self.hitCount = 0
	end
end

function Match:shieldHit(t, hb)
	local dmg = hb.h.dmg or 5
	t.shieldHp -= dmg * 1.3
	t.shieldStun = 4 + math.floor(dmg / 2)
	local dir = math.sign(t.x - (hb.owner and hb.owner.x or (hb.x1 + hb.x2) / 2))
	if dir == 0 then dir = 1 end
	t.lx = dir * (1 + dmg * 0.15)
	local stop = 3 + math.floor(dmg / 4)
	t.hitstop = stop
	if hb.owner and not hb.projectile and not hb.soul then hb.owner.hitstop = stop end
	self:event({ k = "sfx", s = "shieldHit" })
	self:event({ k = "puff", x = t.x, y = t.y - 26, c = 0xffffff, n = 5 })
	if t.shieldHp <= 0 then t:breakShield() end
end

function Match:applyHit(t, hb, srcX)
	local h, owner = hb.h, hb.owner
	local dmg = math.max(1, math.round((h.dmg or 0) * (owner and owner.storyDmg or 1) * (owner and (owner.curse or 0) > 0 and 0.7 or 1) * (t.storyTaken or 1)))
	t.percent = math.min(999, t.percent + dmg)
	if t.state ~= "limit" then t.limit = math.min(LIMIT_MAX, t.limit + dmg) end
	t.stats.damageTaken += dmg
	if owner then owner.stats.damageDealt += dmg end
	local kb = ((h.base or 0) + (h.growth or 0) * t.percent / 100) / (t.def.weight or 1) * (t.storyKb or 1)
	local dir = hb.facing or 1
	if not owner or h.radial then
		dir = (h.dirX and h.dirX ~= 0) and h.dirX or math.sign(t.x - srcX) -- (as the web game: dirX 0 = push outward)
		if dir == 0 then dir = 1 end
	end
	if dir == 0 then dir = 1 end
	local rad = math.rad(h.angle or 45)
	if t.grabbed then
		t.grabbed.grabbedBy = nil
		t.grabbed:setState("air")
		t.grabbed = nil
	end
	t.lx = math.cos(rad) * kb * dir
	t.ly = -math.sin(rad) * kb
	t.vx, t.vy, t.fastFalling = 0, 0, false
	if t.ly < -0.5 or kb > PHYS.tumbleKb then t.grounded, t.platform = false, nil end
	if t.grounded and t.ly > 0 then t.ly = -t.ly * 0.5 end -- spiked on the ground: pops up
	t.hitstun = h.stun or math.max(8, math.floor(kb * PHYS.hitstunPerKb))
	t.dazeAfter = h.daze or 0 -- KAGARI's HLB chops: STUNNED (dizzy) once the hitstun ends
	if t.state ~= "seized" then t:setState("hitstun") end
	t.jumpsLeft, t.usedUpB, t.airdodged = 1, false, false
	if owner then
		t.lastHitBy, t.lastHitTimer, t.lastHitSpecial = owner, 600, hb.special == true
	end
	if h.slow then t.slow = h.slow end
	if h.possess and t.alive and t:possess(h.possess) then
		self:event({ k = "text", slot = t.slot, s = "POSSESSED!  MASH TO BREAK FREE", c = 0xb07ad0 })
		self:event({ k = "sfx", s = "curse" })
	end
	local stop = math.min(14, 3 + math.floor(dmg / 2.5))
	t.hitstop, t.flash = stop, 5
	if owner and not hb.projectile and not hb.soul then owner.hitstop = stop end
	local cx, cy = t:center()
	self:event({ k = "spark", x = cx, y = cy, s = math.clamp(0.5 + kb / 8, 0.5, 2.2), dmg = dmg })
	if kb > 8 then
		self:event({ k = "sfx", s = "bighit" })
		self:event({ k = "shake", a = math.min(12, kb) })
	else
		self:event({ k = "sfx", s = "hit" })
	end
end

function Match:onKO(f)
	if not f.alive then return end
	if self.boss and self.boss.K.catchKO and self.boss.K.catchKO(self.boss, f) then return end -- (WIPERWARE's FINAL KILL: the KO waits for it)
	local killer = f.lastHitBy
	local bx = math.clamp(f.x, -330, 330)
	local by = math.clamp(f.y, -240, 160)
	self:event({ k = "ko", slot = f.slot, x = bx, y = by, killer = killer and killer.slot or 0,
		fx = killer and killer.cosmetics.ko or "ko-burst", victim = f.label })
	self:event({ k = "sfx", s = "ko" })
	self:event({ k = "shake", a = 10 })
	f:ko()
	if self.lobby then return end
	f.falls += 1
	f.stats.falls += 1
	f.stocks -= 1
	if killer and killer ~= f then
		killer.kos += 1
		killer.stats.kos += 1
		if f.lastHitSpecial then killer.stats.specialKos += 1 end
		table.insert(self.koLog, { killer = killer.slot, victim = f.slot })
	end
	if f.stocks <= 0 then
		f.eliminated = true
		f.placeOut = self.frame
		self:event({ k = "text", slot = f.slot, s = "ELIMINATED", c = 0xff5a5a, center = true })
	end
end

function Match:checkEnd()
	if self.boss then -- a boss fight: won once its death has played, lost when every player is out
		local B = self.boss
		local allOut = true
		for _, f in self.fighters do
			if not f.eliminated then allOut = false end
		end
		local won = B.dying >= B:deathLen()
		if won or (allOut and B.dying == 0) then
			self.over = true
			self.result = self:standings()
			self.bossWon = won
			if not won then
				local lines = B.K.TAUNTS or { "..." }
				self:event({ k = "bossTaunt", s = lines[math.floor(self.rng:NextNumber() * #lines) + 1] })
			end
			self:event({ k = "game", winner = won and (self.result[1] and self.result[1].slot or 1) or 0 })
			self:event({ k = "sfx", s = "game" })
		end
		return
	end
	if self.story then -- a story battle ends the story way (Sim/StoryRules)
		if self.story:checkEnd() then
			self.over = true
			self.result = self:standings()
			self.storyWon = self.story.won
			self:event({ k = "game", winner = self.story.won and self.story.you.slot or 0 })
			self:event({ k = "sfx", s = "game" })
		end
		return
	end
	local left, teams = 0, {}
	for _, f in self.fighters do
		if not f.eliminated then
			left += 1
			teams[f.team] = true
		end
	end
	local nTeams = 0
	for _ in teams do nTeams += 1 end
	if nTeams <= 1 or self.timeLeft <= 0 then
		self.over = true
		self.result = self:standings()
		self:event({ k = "game", winner = self.result[1] and self.result[1].slot or 0 })
		self:event({ k = "sfx", s = "game" })
	end
end

-- everyone in finishing order: still in > more stocks > less damage > eliminated later
function Match:standings()
	local list = table.clone(self.fighters)
	table.sort(list, function(a, b)
		if a.eliminated ~= b.eliminated then return not a.eliminated end
		if a.eliminated then return (a.placeOut or 0) > (b.placeOut or 0) end
		if a.stocks ~= b.stocks then return a.stocks > b.stocks end
		return a.percent < b.percent
	end)
	return list
end

--------------------------------------------------------------------------- what the players' screens draw
-- Fighters: slot, x, y, facing, sheet, frame, moves?, state flags, %, stocks, limit, shield, ...
function Match:snapshot()
	local fs = {}
	for _, f in self.fighters do
		local sheet, frame, moves = f:spriteFrame()
		local flags = 0
		if f.alive then flags += 1 end
		if f.state == "shield" then flags += 2 end
		if f:isIntangible() and f.alive then flags += 4 end
		if f.flash > 0 then flags += 8 end
		if f.state == "respawn" then flags += 16 end
		if f.state == "limit" then flags += 32 end
		if f.eliminated then flags += 64 end
		if f.possessed > 0 then flags += 128 end
		local holding = f.state == "kit" and f.kitSpec.hold and f.t == f.kitSpec.hold.at and f.kitHold > 0
		if f.state == "charge" or holding then flags += 256 end
		if f.state == "upb" and f.def.moves.upb.jet then flags += 512 end
		if f.state == "dizzy" then flags += 1024 end
		if f.state == "seized" then flags += 2048 end
		if f.state == "run" or (not f.grounded and f.alive) then flags += 4096 end
		if f.star > 0 then flags += 8192 end -- STAR CANDY (glows every colour)
		if f.curse > 0 then flags += 16384 end -- CURSED SKULL (purple)
		if f.swift > 0 then flags += 32768 end -- SWIFT FEATHER (green streaks)
		table.insert(fs, {
			f.slot, math.round(f.x * 10) / 10, math.round(f.y * 10) / 10, f.facing, sheet, frame, moves and 1 or 0, flags,
			f.percent, f.stocks, math.floor(f.limit), math.floor(f.shieldHp), f.state == "limit" and f.t or (f.state == "charge" and f.charge or (holding and math.round(f.kitHold / f.kitSpec.hold.max * 84) or 0)),
		})
	end
	local ps = {}
	for _, list in { self.pools, self.projectiles, self.souls } do
		for _, p in list do
			if p.alive then table.insert(ps, p:snap()) end
		end
	end
	return {
		f = self.frame, fs = fs, ps = ps, cd = self.countdown, tl = math.max(0, self.timeLeft), fz = self.frozen,
		ov = self.over and 1 or 0, st = self.story and self.story:snap() or nil, bs = self.boss and self.boss:snap() or nil,
		it = self.items and self.items:snap() or nil,
		hz = self.hazard and self.hazard:snap() or nil,
	}
end

return Match
