-- Every new fighter's four specials and Limit, as data for Sim/Kit (the shared building blocks).
-- The web game gives each of these fighters thousands of lines of their own code (fighterGnash.js, fighterVitrail.js...);
-- the Roblox version plays the same moves through a small set of blocks, with the numbers taken from the web defs
-- where they fit. Soul Summoner and Mr Wake keep their full ports in Fighter / Entities and aren't listed here.
--
-- A special: { frames, landLag, anim (moveAnims key; default = the move's name), strip (LACY: her strip), helpless (up specials),
--   hits (melee boxes, as in the defs), airStall (fall no faster than this while in it), hold = { at, max, boost } (hold
--   special to charge: time stops at `at` until let go or `max`; boost scales damage), ev = a list of things that happen:
--   { at = f, shot = {...} }                 a projectile (Entities.Shot): speed, vy, grav, decel, life, w, h / r, hit, look,
--                                             ret = { after, speed } (comes back), home (turn rate), every (hits again), dy
--   { at = f, zone = {...} }                 an area left in the world (Entities.Zone): dx, dy, w, h / r, life, every, hit,
--                                             pull, delay, look, drop = { from, g } (falls from above first), pop (a hit when it ends), max
--   { at = f, burst = { r, dx, dy, hit } }   one hit all around a point (radial knockback)
--   { at = f, box = { box = {x,y,w,h}, hit, grow } }  one hit in a box in front (grow = extra reach at full charge)
--   { from = a, to = b, vx = n, vy = n }      move (vx forward)
--   { at = f, rise = vy, drift = n }          launch upward, steerable
--   { from = a, to = b, travel = speed }     fly in the stick's direction (default up)
--   { at = f, blink = dist, up = bool }      teleport forward (or up / toward the stick)
--   { at = f, blinkFoe = { range, behind } } teleport behind the nearest foe in range
--   { from = a, to = b, counter = hit }      a counter: get hit in the window and strike back instead
--   { at = f, heal = n }                     heal n %
-- A Limit: { frames, catchAt, range = { x, y }, front (only in front), ticks, every, tick, finalAt, final, fx, dark, lunge }

local Specials = {}

local function H(dmg, angle, base, growth, stun)
	return { dmg = dmg, angle = angle, base = base, growth = growth, stun = stun }
end

------------------------------------------------------------------------- LACY
Specials["hero-knight"] = function(M)
	local sw = M.sideB.sword
	local ct = M.counter
	return {
		neutralB = { frames = 34, strip = "attack2", hits = M.neutralB.hits, hold = { at = 11, max = 180, boost = 1.0 }, landLag = 8 },
		sideB = { frames = 30, strip = "attack1", landLag = 10, ev = {
			{ at = sw.throwAt, shot = { speed = sw.speed, decel = sw.decel, life = 150, w = 34, h = 12, hit = sw.out, every = sw.spinEvery,
				ret = { after = 60, speed = sw.returnSpeed }, look = "sword", spin = 24 } },
		} },
		downB = { frames = ct.frames, strip = "guard", ev = { { from = ct.start, to = ct["end"], counter = { dmg = ct.minDmg + 4, angle = ct.strike.angle, base = ct.strike.base, growth = ct.strike.growth }, mult = ct.mult } } },
		limit = { frames = 150, catchAt = 44, range = { x = 280, y = 160 }, front = true, ticks = 7, every = 8, tick = H(3, 80, 1, 0, 40),
			finalAt = 112, final = H(20, 40, 7.6, 7.2), fx = "slash", dark = true },
		stripFor = { upb = "attack1", hitstun = "hit", grabbed = "hit", shield = "guard", holding = "grab", limit = "attack2", charge = "attack2", taunt = "idle", ledge = "fall" },
	}
end

------------------------------------------------------------------------- NU
Specials["nu"] = function(M)
	local w, mic, amp = M.neutralB.wave, M.sideB.mic, M.downB.amp
	return {
		neutralB = { frames = 30, hold = { at = 10, max = 50, boost = 1.2 }, ev = {
			{ at = 12, shot = { speed = w.speed, life = w.life, w = 14, h = w.h0, grow = 20, hit = w.hit, look = "wave", pierce = true } },
		} },
		sideB = { frames = 52, landLag = 8, airStall = mic.airStall, ev = {
			{ at = 10, shot = { speed = mic.speed, decel = mic.decel, life = 90, r = 8, hit = mic.out, ret = { after = mic.outTime, speed = mic.returnSpeed, hit = mic.back }, look = "mic" } },
		} },
		downB = { frames = 30, ev = {
			{ at = 10, zone = { dx = amp.ahead, dy = -26, w = 30, h = 52, life = 480, every = 40, delay = 12, look = "amp", max = 1,
				drop = { from = amp.dropFrom, g = amp.gravity, hit = amp.drop }, r = 90, hit = { dmg = 3, angle = 45, base = 4.0, growth = 1.6, radial = true } } },
		} },
		limit = { frames = 150, catchAt = 40, range = { x = 270, y = 140 }, front = true, ticks = 4, every = 18, tick = H(8, 90, 1, 0, 40),
			finalAt = 116, final = { dmg = 18, angle = 38, base = 7.6, growth = 6.2 }, fx = "sound", dark = true },
	}
end

------------------------------------------------------------------------- AERO
Specials["aero"] = function(M)
	local b, fish = M.neutralB.bubble, M.sideB.fish
	return {
		neutralB = { frames = 30, ev = { { at = 12, shot = { speed = b.speed, vy = -0.15, life = b.life, r = b.r, hit = b.hit, look = "bubble" } } } },
		sideB = { frames = 30, ev = {
			{ at = 9, shot = { speed = fish.speed, decel = fish.decel, life = 90, r = 9, hit = fish.out, ret = { after = fish.outTime, speed = fish.returnSpeed, hit = fish.back }, look = "fish" } },
		} },
		downB = { frames = 30, ev = {
			{ at = 12, zone = { dx = 30, dy = -18, w = 26, h = 22, life = 420, every = 50, delay = 20, r = 70, look = "pc", max = 2,
				hit = { dmg = 3, angle = 70, base = 3.2, growth = 1.2, radial = true } } },
		} },
		limit = { frames = 120, catchAt = 40, range = { x = 300, y = 180 }, ticks = 4, every = 12, tick = H(5, 90, 0, 0, 60),
			finalAt = 100, final = { dmg = 18, angle = 80, base = 5.2, growth = 5.8 }, fx = "bubbles" },
	}
end

------------------------------------------------------------------------- GNASH
Specials["gnash"] = function(M)
	local axe = M.sideB.axe
	return {
		neutralB = { frames = 24, hold = { at = 6, max = 90, boost = 1.6 }, ev = {
			{ at = 8, burst = { r = 62, dy = -28, hit = { dmg = 6, angle = 50, base = 3.6, growth = 2.6 } } },
		} },
		sideB = { frames = 46, landLag = 10, ev = {
			{ at = 12, shot = { speed = axe.speed, grav = axe.grav, vy = -3.2, life = 70, r = 16, hit = axe.hit, look = "axe", spin = 30 } },
		} },
		downB = { frames = 30, hits = M.downB.hits, ev = {
			{ at = 14, burst = { r = 70, dy = -6, hit = { dmg = 7, angle = 70, base = 3.8, growth = 3.2 }, groundOnly = true } },
			{ at = 16, vy = M.downB.bounceV, airOnly = true },
		} },
		limit = { frames = 150, catchAt = 40, range = { x = 200, y = 160 }, front = true, ticks = 2, every = 20, tick = H(6, 90, 1, 0, 60),
			finalAt = 100, final = { dmg = 32, angle = 70, base = 9.5, growth = 7.0 }, fx = "axe", dark = true },
	}
end

------------------------------------------------------------------------- LUMEN
Specials["lumen"] = function(M)
	local c, b, l = M.sideB.comet, M.upb.blink, M.downB.link
	return {
		neutralB = { frames = 30, landLag = 6, ev = {
			{ at = 12, zone = { dx = 22, dy = -46, r = 16, life = 360, every = 30, look = "star", max = 3, hit = { dmg = 4, angle = 70, base = 2.6, growth = 2.0, radial = true } } },
		} },
		sideB = { frames = 32, landLag = 8, ev = { { at = 11, shot = { speed = c.speed, life = c.life, r = 9, hit = c.hit, look = "comet" } } } },
		upb = { frames = 42, helpless = true, ev = {
			{ at = 6, blink = b.range, toStick = true, up = true },
			{ at = 8, burst = { r = b.r, dy = -24, hit = b.burst } },
		} },
		downB = { frames = 40, landLag = 10, ev = {
			{ at = 12, burst = { r = l.r, dy = -26, hit = l.beam } },
			{ at = 30, burst = { r = l.r + 20, dy = -26, hit = l.burst } },
		} },
		limit = { frames = 150, catchAt = 52, range = { x = 320, y = 240 }, ticks = 10, every = 6, tick = H(4, 60, 1.2, 0, 18),
			finalAt = 124, final = { dmg = 16, angle = 86, base = 6.8, growth = 6.4 }, fx = "stars", dark = true },
	}
end

------------------------------------------------------------------------- VANTA
Specials["vanta"] = function(M)
	local n, s, u = M.neutralB, M.sideB, M.upb
	return {
		neutralB = { frames = 24, landLag = 6, hold = { at = 6, max = 60, boost = 1.0 }, ev = {
			{ at = 8, box = { box = { 0, -52, n.reach, 44 }, grow = n.perfectReach - n.reach, hit = n.cut } },
		} },
		sideB = { frames = 30, landLag = 10, hits = { { from = 3, to = 10, box = { -4, -48, 40, 44 }, dmg = 5, angle = 50, base = 2.4, growth = 2.8 } }, ev = {
			{ from = s.dashAt, to = s.dashAt + s.dashFor, vx = s.dist / s.dashFor },
			{ at = s.dashAt, zone = { dx = s.dist / 2, dy = -26, w = s.dist + 20, h = 40, life = 6, delay = s.echo.delay, look = "echo", hit = s.echo.last } },
		} },
		upb = { frames = 36, helpless = true, ev = {
			{ from = u.fireAt, to = u.fireAt + 12, travel = u.speed * 0.7, hit = u.zipHit },
		} },
		downB = { frames = 30, landLag = 6, ev = {
			{ at = 14, zone = { dx = 0, dy = -26, w = 24, h = 50, life = 300, look = "ghost", hit = M.downB.save.trail, once = true, max = 1 } },
			{ at = 14, heal = 4 },
		} },
		limit = { frames = 150, catchAt = 40, range = { x = 300, y = 200 }, ticks = 9, every = 8, tick = H(3, 80, 1, 0, 60),
			finalAt = 120, final = { dmg = 22, angle = 42, base = 7.4, growth = 7.0 }, fx = "neon", dark = true },
	}
end

------------------------------------------------------------------------- KAMI
Specials["kami"] = function(M)
	local cr, s = M.neutralB.crane, M.sideB
	return {
		neutralB = { frames = 28, landLag = 8, ev = { { at = 11, shot = { speed = cr.speed, home = cr.turn, life = cr.life, r = 9, hit = cr.hit, look = "crane" } } } },
		sideB = { frames = 34, landLag = 10, ev = {
			{ from = s.dashAt, to = s.dashAt + s.dashFor, vx = s.dist / s.dashFor },
			{ at = s.cutAt, box = { box = { -10, -54, 70, 50 }, hit = s.slash } },
		} },
		upb = { frames = 30, helpless = true, hits = M.upb.hits, ev = { { from = M.upb.riseFrom, to = M.upb.riseTo, travel = -M.upb.riseV } } },
		downB = { frames = 36, ev = { { from = 4, to = 20, counter = { dmg = 10, angle = 45, base = 4.4, growth = 5.2 }, mult = 1.1 } } },
		limit = { frames = 150, catchAt = 62, range = { x = 380, y = 180 }, front = true, ticks = 4, every = 11, tick = H(6, 60, 1, 0, 40),
			finalAt = 120, final = { dmg = 18, angle = 48, base = 7.2, growth = 6.4 }, fx = "paper", dark = true },
	}
end

------------------------------------------------------------------------- VITRAIL
Specials["vitrail"] = function(M)
	local n, s, d, u = M.neutralB, M.sideB, M.downB, M.upb
	return {
		neutralB = { frames = 32, landLag = 8, ev = {
			{ at = n.at, zone = { dx = n.ahead, dy = n.y, r = n.r, life = n.life, every = n.every, pull = n.pull, hit = n.tick, pop = n.pop, look = "void" } },
		} },
		sideB = { frames = 28, landLag = 8, hits = { { from = 6, to = 11, box = s.box, dmg = s.hit.dmg, angle = s.hit.angle, base = s.hit.base, growth = s.hit.growth } }, ev = {
			{ from = s.at, to = s.at + 6, vx = s.lunge },
			{ at = s.at, fx = "fire" },
		} },
		downB = { frames = 30, landLag = 8, ev = { { at = d.at, burst = { r = d.r, dy = -26, hit = d.hit, fx = "ice" } } } },
		upb = { frames = 36, helpless = true, ev = { { from = u.at, to = u.at + math.floor(u.dist / u.travel), travel = u.travel, hit = u.hit, fx = "lightning" } } },
		limit = { frames = 150, catchAt = 30, range = { x = 300, y = 220 }, ticks = 7, every = 12, tick = H(3, 90, 1, 0, 40),
			finalAt = 124, final = { dmg = 18, angle = 86, base = 7.2, growth = 6.6 }, fx = "glass", dark = true },
	}
end

------------------------------------------------------------------------- NULL
Specials["null"] = function(M)
	local n, s, u, d = M.neutralB, M.sideB, M.upb, M.downB
	local strike = M.utsusemi.hits[1]
	return {
		neutralB = { frames = 34, landLag = 8, hold = { at = 10, max = n.maxCharge, boost = 0.9 }, ev = {
			{ at = 13, shot = { speed = n.moon.speed, life = n.moon.life, r = n.moon.r, grow = n.big.r - n.moon.r, hit = { dmg = n.moon.dmg, angle = n.moon.angle, base = n.moon.base, growth = n.moon.growth }, look = "moon", pierce = true } },
		} },
		sideB = { frames = 40, landLag = 10, hits = s.hits, ev = {
			{ from = s.counterWin[1], to = s.counterWin[2], counter = { dmg = strike.dmg, angle = strike.angle, base = strike.base, growth = strike.growth }, mult = 1.0 },
			{ from = 4, to = 24, vx = s.glide },
		} },
		upb = { frames = 46, helpless = true, hits = u.hits, ev = {
			{ at = u.throwAt, shot = { speed = 0, vy = u.blade.vy, decel = 0, grav = u.blade.drag * 0.5, life = 30, r = u.blade.r, hit = { dmg = u.blade.dmg, angle = u.blade.angle, base = u.blade.base, growth = u.blade.growth }, look = "sword", spin = 30 } },
			{ at = u.zipAt, rise = -12, drift = 3 },
		} },
		downB = { frames = 36, landLag = 6, ev = { { at = d.clickAt, burst = { r = d.empty.r + 10, dy = -26, hit = { dmg = 8, angle = 45, base = 5.4, growth = 5.6 }, fx = "void" } } } },
		limit = { frames = 170, catchAt = 48, range = { x = 300, y = 220 }, ticks = 10, every = 6, tick = H(2, 80, 0.6, 0, 90),
			finalAt = 128, final = { dmg = 22, angle = 42, base = 7.8, growth = 7.4 }, fx = "void", dark = true },
	}
end

------------------------------------------------------------------------- MELODIE
Specials["melodie"] = function(M)
	local n, s, u, d = M.neutralB, M.sideB, M.upb, M.downB
	return {
		neutralB = { frames = 30, landLag = 8, hold = { at = n.chargeAt, max = n.maxCharge, boost = 1.0 }, ev = {
			{ at = n.strikeAt, burst = { r = n.r[1], grow = n.r[2] - n.r[1], dy = -30, hit = n.ring, fx = "ring" } },
		} },
		sideB = { frames = 34, landLag = 10, ev = {
			{ at = s.openAt, blinkFoe = { range = s.range, behind = s.behind, ahead = s.ahead } },
			{ at = s.openAt + 1, burst = { r = s.arrive.r + 8, dy = -26, hit = s.arrive } },
		} },
		upb = { frames = 44, helpless = true, ev = {
			{ at = u.outAt, blink = 130, toStick = true, up = true },
			{ at = u.outAt + 1, burst = { r = 38, dy = -26, hit = { dmg = 7, angle = u.burst.angle, base = u.burst.base, growth = u.burst.growth } } },
		} },
		downB = { frames = 36, landLag = 8, ev = { { from = d.counterWin[1], to = d.counterWin[2], counter = { dmg = 6, angle = 40, base = d.push, growth = 3, stun = 40 }, mult = 1.0 } } },
		limit = { frames = 180, catchAt = 36, range = { x = 320, y = 240 }, ticks = 12, every = 9, tick = H(1, 85, 0.5, 0, 80),
			finalAt = 150, final = { dmg = 22, angle = 50, base = 7.6, growth = 7.2 }, fx = "notes", dark = true },
	}
end

--- Builds the kit for a fighter def (nil for fighters with their own code: Soul Summoner and Mr Wake).
function Specials.build(def)
	local f = Specials[def.id]
	if type(f) ~= "function" then return nil end
	return f(def.moves)
end

return Specials
