-- THE CLOCKWORK COLOSSUS (boss I) in BRASS FOUNDRY - port of src/stage/steamBossStage.js (its fight; the BROKEN core,
-- NOW I'VE GOTCHA and the arena's hazards aren't in the Roblox version yet).
-- It stands behind the deck, waist up: weak point = the FURNACE HEART in its chest (x1, x1.6 OVERHEATED after a
-- STEAM VENT), its head x0.7, a fist resting on the deck x0.5.
-- Attacks: PISTON SLAM (a fist tracks you overhead and slams; ENRAGED: both), FLOOR SWEEP (jump it), COG SAWS,
-- STEAM VENT (then it overheats), RIVET RAIN (ENRAGED), CUCKOO! (a bird on a spring pecks across the arena).
-- Its body and parts are pictures captured from the web game (Generated/BossArt); its arms are drawn as limbs.

local Boss = require(script.Parent.Parent.Boss)

local C = {}
C.NAME, C.SHORT, C.TITLE, C.COLOR, C.COINS = "THE CLOCKWORK COLOSSUS", "THE COLOSSUS", "THE CLOCKWORK GUARDIAN OF THE FOUNDRY", 0xe0a040, 120
C.BLURB = "A STEAM-DRIVEN GIANT OF BRASS AND RIVETS, BUILT TO GUARD THE FOUNDRY. HIT ITS FURNACE HEART - HARDEST WHEN IT OVERHEATS."
-- how long its death plays (frames)
C.DEATH = 300
C.TAUNTS = { "TICK. TOCK. YOUR TIME IS UP.", "MAINTENANCE COMPLETE. PEST REMOVED.", "YOU WERE NEVER BUILT FOR THIS." }
C.HP, C.W, C.H = 300, 190, 170
C.rageLine = "PRESSURE CRITICAL!"

-- where it stands (chest), how far it slumps when it overheats, its shoulders and arm lengths, where fists rest
local COL = { coreY = -128, headY = -212, shoulderY = -182, shoulderX = 80, lean = 46, upper = 82, fore = 86, rest = { 150, -110 } }
-- PISTON SLAM: frames tracking overhead, the drop, how long the fist rests in the deck, its hit and the shockwave's
local SLAM = { track = 56, high = -236, drop = 9, rest = 50, hit = { 14, { 62, 6.5, 1.0 } }, wave = { 6, { 30, 4.5, 0.6 } }, waveW = 80 }
-- FLOOR SWEEP: wind-up at the side (frames), the sweep, its hit
local SWEEP = { wind = 50, cross = 42, edge = 330, hit = { 12, { 42, 6.2, 0.9 } } }
-- COG SAWS: how many (normal / enraged), frames between them, roll speed, size, hit
local COGS = { n = { 2, 3 }, every = 20, speed = 3.1, r = 15, hit = { 9, { 40, 5, 0.7 } } }
-- STEAM VENT: the grates (x), warning frames, blast frames, its hit; then OVERHEATED for `hot` frames
local VENT = { xs = { -180, 0, 180 }, warn = 54, blast = 56, hit = { 8, { 88, 6, 0.6 } }, hot = 170 }
-- RIVET RAIN (enraged): how many, frames between, warning per rivet, hit
local RIVETS = { n = 7, every = 9, warn = 46, hit = { 7, { 80, 4.5, 0.5 } } }
-- CUCKOO!: hat door opening, pecks (normal / enraged), aiming, the lunge, hold, pull-back, reach, the peck's hit
local CUCKOO = { open = 26, pecks = { 2, 4 }, aim = 38, lunge = 8, hold = 12, back = 14, reach = 380, r = 22, hit = { 9, { 45, 5.2, 0.75 } } }
-- palette (for the arms, drawn as limbs)
local BR = { 0x6a4210, 0x9a6a20, 0xc8962e, 0xf0c860, 0xfff0b0 }
local IR = { 0x1c1a20, 0x2e2c34, 0x45424c, 0x625e68, 0x8a8690 }
local CU = { 0x5a2410, 0x8a3a18, 0xc06030, 0xe89058 }

local function lerp(a, b, k) return a + (b - a) * k end
local function toward(f, x, y, k)
	f.x += (x - f.x) * k
	f.y += (y - f.y) * k
end

function C.init(B)
	B.fists = { { x = -COL.rest[1], y = COL.rest[2], s = -1 }, { x = COL.rest[1], y = COL.rest[2], s = 1 } }
	B.lean, B.hot, B.chest = 0, 0, 0
	B.cogs, B.rivets, B.steam = {}, {}, {}
	B.cuckoo = nil
end

--- Its chest (the furnace heart).
function C.core(B)
	return { x = 0, y = COL.coreY + B.lean * COL.lean }
end
--- The top of its top hat (where the cuckoo comes out).
local function hatTop(B)
	return { x = 0, y = COL.headY + B.lean * (COL.lean + 18) - 74 }
end

function C.hurt(B)
	local c, hy = C.core(B), COL.headY + B.lean * (COL.lean + 10)
	local out = {
		{ x1 = c.x - 30, y1 = c.y - 30, x2 = c.x + 30, y2 = c.y + 30, mult = B.hot > 0 and 1.6 or 1 },
		{ x1 = -26, y1 = hy - 24, x2 = 26, y2 = hy + 18, mult = 0.7 },
	}
	for _, f in B.fists do
		if f.resting then table.insert(out, { x1 = f.x - 28, y1 = f.y - 22, x2 = f.x + 28, y2 = f.y + 22, mult = 0.5 }) end
	end
	return out
end

function C.pattern(B, phase)
	if phase == 1 then return { "slam", "sweep", "cogs", "vent", "slam", "cuckoo" } end
	return { "slam", "sweep", "cogs", "vent", "rivets", "slam", "cuckoo" }
end

--- At rest: fists hover by its sides, bobbing.
function C.idle(B)
	for _, f in B.fists do
		toward(f, f.s * COL.rest[1] + math.sin(B.t * 0.04 + f.s) * 6, COL.rest[2] + math.sin(B.t * 0.05 + f.s * 2) * 8, 0.08)
	end
end

--------------------------------------------------------------------------- PISTON SLAM
function C.start_slam(B, a)
	local tg = B:nearest()
	a.fists = B.phase == 2 and { 1, 2 } or { (tg and tg.x > 0) and 2 or 1 }
	a.i, a.p, a.tx = 1, 0, tg and tg.x or 0
end
function C.atk_slam(B, a)
	local f = B.fists[a.fists[a.i]]
	local tg = B:nearest(f.x)
	local track = B:sp(SLAM.track) + (a.i > 1 and -12 or 0)
	local tt = a.t - a.p
	f.resting = false
	if tt < track then -- up high, following them
		if tg then a.tx += math.clamp(math.clamp(tg.x, -230, 230) - a.tx, -4.2, 4.2) end
		toward(f, a.tx, SLAM.high, 0.16)
		f.shadow = { x = a.tx, k = tt / track }
		if tt == 1 then B:sfx("whoosh") end
	elseif tt < track + SLAM.drop then -- the drop
		f.x = a.tx
		f.y = SLAM.high + (-30 - SLAM.high) * ((tt - track + 1) / SLAM.drop)
		f.shadow = { x = a.tx, k = 1 }
		B:bhit("slam" .. a.id .. a.i, f.x - 30, f.y - 24, f.x + 30, f.y + 24, SLAM.hit[1], SLAM.hit[2])
	elseif tt < track + SLAM.drop + B:sp(SLAM.rest) + 20 then -- rests in the deck
		local k = tt - track - SLAM.drop
		f.shadow, f.resting, f.y = nil, true, -30
		if k == 0 then
			B:sfx("bighit")
			B:shake(9)
			B:puff(f.x, -4, 0xf2ece4, 10)
		end
		if k < 8 then
			local w = SLAM.waveW * (1 + k / 4)
			B:bhit("wave" .. a.id .. a.i, f.x - w, -16, f.x - 30, 0, SLAM.wave[1], SLAM.wave[2], { dirX = -1 })
			B:bhit("wavr" .. a.id .. a.i, f.x + 30, -16, f.x + w, 0, SLAM.wave[1], SLAM.wave[2], { dirX = 1 })
		end
	else
		f.resting = false
		if a.i < #a.fists then
			a.i += 1
			a.p, a.tx = a.t, tg and tg.x or 0
			return false
		end
		toward(f, f.s * COL.rest[1], COL.rest[2], 0.12)
		if tt > track + SLAM.drop + B:sp(SLAM.rest) + 50 then return true end
	end
	return false
end

--------------------------------------------------------------------------- FLOOR SWEEP
function C.start_sweep(B, a)
	local tg = B:nearest()
	a.s = (tg and tg.x > 0) and -1 or 1
	if B:rand() < 0.3 then a.s = -a.s end
	a.f = B.fists[a.s < 0 and 1 or 2]
end
function C.atk_sweep(B, a)
	local f, wind, cross = a.f, B:sp(SWEEP.wind), B:sp(SWEEP.cross)
	if a.t < wind then
		toward(f, a.s * SWEEP.edge, -30, 0.1)
		if a.t == 1 then B:sfx("whoosh") end
		if a.t % 8 == 0 then B:puff(f.x - a.s * 10, -10, 0xf2ece4, 2) end
	elseif a.t < wind + cross then
		local k = (a.t - wind) / cross
		f.x = a.s * SWEEP.edge * (1 - 2 * k)
		f.y = -30
		B:bhit("sweep" .. a.id, f.x - 32, -48, f.x + 32, 0, SWEEP.hit[1], SWEEP.hit[2], { dirX = -a.s })
		if a.t == wind then B:sfx("whoosh") end
	else
		toward(f, f.s * COL.rest[1], COL.rest[2], 0.1)
		if a.t > wind + cross + 40 then return true end
	end
	return false
end

--------------------------------------------------------------------------- COG SAWS
local function stepCogs(B)
	local keep = {}
	for _, g in B.cogs do
		g.vy += 0.3
		g.x += g.vx
		g.y += g.vy
		g.a += g.vx * 0.12
		if g.y > -COGS.r and math.abs(g.x) < 260 and g.vy > 0 then
			g.y = -COGS.r
			g.vy = math.abs(g.vy) > 2 and -g.vy * 0.35 or 0
			g.vx = g.dir * COGS.speed
		end
		B:bhit(g.id, g.x - COGS.r, g.y - COGS.r, g.x + COGS.r, g.y + COGS.r, COGS.hit[1], COGS.hit[2], { dirX = g.dir })
		if g.y < 340 then table.insert(keep, g) end
	end
	B.cogs = keep
end
function C.atk_cogs(B, a)
	local n, open = COGS.n[B.phase], B:sp(36)
	B.chest = math.min(1, a.t / 20)
	if a.t >= open and a.t < open + n * COGS.every and (a.t - open) % COGS.every == 0 then
		local tg, c = B:nearest(), C.core(B)
		local dir = tg and (math.sign(tg.x - c.x) ~= 0 and math.sign(tg.x - c.x) or 1) or 1
		table.insert(B.cogs, { x = c.x, y = c.y, vx = dir * (1.4 + B:rand()), vy = -3.5, a = 0, id = B:sid("cog"), dir = dir })
		B:sfx("clang")
	end
	if a.t > open + n * COGS.every then B.chest = math.max(0, B.chest - 0.05) end
	return a.t > open + n * COGS.every and #B.cogs == 0
end

--------------------------------------------------------------------------- STEAM VENT
function C.atk_vent(B, a)
	local warn = B:sp(VENT.warn)
	local stop = warn + VENT.blast
	if a.t < warn then
		B.vent = { warn = true }
		if a.t == 1 then B:sfx("whoosh") end
	elseif a.t < stop then
		B.vent = { warn = false }
		if a.t == warn then
			B:sfx("bighit")
			B:shake(4)
		end
		for _, x in VENT.xs do
			B:bhit("vent" .. a.id .. x, x - 20, -170, x + 20, 0, VENT.hit[1], VENT.hit[2])
		end
	elseif a.t == stop then
		B.vent = nil
		B.hot = B:sp(VENT.hot) + 40
		B:say(0, -260, "OVERHEATED!", 0xffa020)
	elseif B.hot <= 0 then
		return true
	end
	return false
end

--------------------------------------------------------------------------- RIVET RAIN
function C.atk_rivets(B, a)
	local nR = RIVETS.n
	if a.t <= nR * RIVETS.every and a.t % RIVETS.every == 1 then
		local tg = B:nearest()
		local x = math.clamp((tg and B:rand() < 0.5) and tg.x or (B:rand() - 0.5) * 480, -250, 250)
		table.insert(B.rivets, { x = x, t = 0, id = B:sid("rivet") })
		B:sfx("clang")
	end
	local allDone = true
	for _, r in B.rivets do
		r.t += 1
		local w = B:sp(RIVETS.warn)
		if r.t > w then
			r.y = -330 + (r.t - w) * 16
			if r.y > -24 and not r.done then B:bhit(r.id, r.x - 10, r.y - 12, r.x + 10, r.y + 12, RIVETS.hit[1], RIVETS.hit[2]) end
		end
		if r.y and r.y >= -4 and not r.done then
			r.done = true
			B:puff(r.x, -3, 0xffa020, 4)
		end
		if not r.done then allDone = false end
	end
	if allDone and a.t > nR * RIVETS.every + 10 then
		B.rivets = {}
		return true
	end
	return false
end

--------------------------------------------------------------------------- CUCKOO!
function C.atk_cuckoo(B, a)
	local o = hatTop(B)
	local n, aim = CUCKOO.pecks[B.phase], B:sp(CUCKOO.aim)
	local cyc = aim + CUCKOO.lunge + CUCKOO.hold + CUCKOO.back
	if not B.cuckoo then B.cuckoo = { door = 0, x = o.x, y = o.y, dx = -1, dy = -0.3, up = 0 } end
	local K = B.cuckoo
	local rest = { x = o.x, y = o.y - 46 }
	if a.t <= CUCKOO.open then -- the lid flips, it springs up
		K.door = a.t / CUCKOO.open
		K.up = math.max(0, (a.t - 10) / (CUCKOO.open - 10))
		K.x, K.y = o.x, o.y - 46 * (1 - (1 - K.up) ^ 3)
		if a.t == 12 then
			B:sfx("ding")
			B:say(o.x, o.y - 20, "CUCKOO!", 0xffe08a)
		end
		return false
	end
	local k = a.t - CUCKOO.open
	local i, q = k // cyc, k % cyc
	if i >= n then -- back in the hat
		local r = math.min(1, (k - n * cyc) / 18)
		K.x += (o.x - K.x) * 0.3
		K.y = lerp(K.y, o.y, 0.3)
		K.door, K.up = 1 - r, 1 - r
		if r >= 1 then
			B.cuckoo = nil
			return true
		end
		return false
	end
	if q < aim then -- eyeing you, bobbing
		local tg = B:nearest(K.x)
		if tg then
			local dx, dy = tg.x - rest.x, tg.y - 24 - rest.y
			local d = math.max(1, math.sqrt(dx * dx + dy * dy))
			K.dx += (dx / d - K.dx) * 0.2
			K.dy += (dy / d - K.dy) * 0.2
			K.tx, K.ty = tg.x, tg.y - 24
		end
		K.x += (rest.x - K.dx * 10 - K.x) * 0.3
		K.y += (rest.y - K.dy * 10 + math.sin(q * 0.5) * 3 - K.y) * 0.3
		if q == 2 then
			B:sfx("ding")
			B:say(K.x, K.y + 30, "CUCKOO!", 0xffe08a)
		end
		if q == aim - 1 then -- locks on
			local dx, dy = (K.tx or 0) - rest.x, (K.ty or 0) - rest.y
			local d = math.max(1, math.sqrt(dx * dx + dy * dy))
			local L = math.min(CUCKOO.reach, d)
			K.lx, K.ly = rest.x + dx / d * L, math.min(-14, rest.y + dy / d * L)
			K.dx, K.dy = dx / d, dy / d
			B:sfx("whoosh")
		end
		return false
	end
	local e = q - aim
	if e < CUCKOO.lunge then
		local u = (e + 1) / CUCKOO.lunge
		K.x, K.y = lerp(rest.x, K.lx, u), lerp(rest.y, K.ly, u)
	elseif e < CUCKOO.lunge + CUCKOO.hold then
		if e == CUCKOO.lunge then
			B:sfx("clang")
			if K.ly > -30 then B:shake(4) end
		end
		K.x, K.y = K.lx + math.sin(e * 2) * 1.5, K.ly
	else
		local u = (e - CUCKOO.lunge - CUCKOO.hold + 1) / CUCKOO.back
		K.x, K.y = lerp(K.lx, rest.x, u), lerp(K.ly, rest.y, u)
	end
	if e < CUCKOO.lunge + 4 then
		B:bhit("cuckoo" .. a.id .. i, K.x - CUCKOO.r - 6, K.y - CUCKOO.r, K.x + CUCKOO.r + 6, K.y + CUCKOO.r, CUCKOO.hit[1], CUCKOO.hit[2], { dirX = K.dx >= 0 and 1 or -1 })
	end
	return false
end

--- Every frame: the overheat cools, it slumps while hot (and dying), loose cogs keep rolling.
function C.step(B)
	if B.hot > 0 then B.hot -= 1 end
	B.lean += (((B.hot > 0 or B.dying > 0) and 1 or 0) - B.lean) * 0.06
	if not B.atk or B.atk.name ~= "cogs" then
		B.chest = math.max(0, B.chest - 0.05)
	end
	if #B.cogs > 0 then stepCogs(B) end
	if B.dying > 0 then
		B.sink = math.min(260, (B.sink or 0) + (B.dying > 70 and 1.2 or 0))
	end
end

--------------------------------------------------------------------------- what the screens draw
--- One arm from its shoulder to the fist (as the web game's drawArm: elbows out and up, a piston, sleeve, gauntlet).
local function arm(B, parts, f)
	local sink = B.sink or 0
	local sx, sy = f.s * COL.shoulderX, COL.shoulderY + B.lean * COL.lean + 6 + sink
	local fx, fy = f.x, f.y + sink
	local dx, dy = fx - sx, fy - sy
	local d = math.max(1, math.sqrt(dx * dx + dy * dy))
	local A, Bn = COL.upper, COL.fore
	local reach = math.min(d, A + Bn - 1)
	local cosA = (A * A + reach * reach - Bn * Bn) / (2 * A * reach)
	local ang = math.atan2(dy, dx) - f.s * math.acos(math.clamp(cosA, -1, 1))
	local ex, ey = sx + math.cos(ang) * A, sy + math.sin(ang) * A
	local ul = math.max(1, math.sqrt((ex - sx) ^ 2 + (ey - sy) ^ 2))
	local nx, ny = -(ey - sy) / ul * f.s, (ex - sx) / ul * f.s
	local p1x, p1y, p2x, p2y = sx + nx * 16, sy + ny * 16, ex + nx * 14, ey + ny * 14
	local pmx, pmy = (p1x + p2x) / 2, (p1y + p2y) / 2
	Boss.limb(parts, p1x, p1y, pmx, pmy, 9, IR[3], IR[5])
	Boss.limb(parts, pmx, pmy, p2x, p2y, 4, 0xd8d8e0, 0xffffff)
	Boss.limb(parts, sx, sy, ex, ey, 24, BR[2], BR[4])
	Boss.limb(parts, ex, ey, fx, fy, 10, IR[3], IR[5])
	local mx, my = ex + (fx - ex) * 0.45, ey + (fy - ey) * 0.45
	Boss.limb(parts, ex, ey, mx, my, 21, CU[2], CU[4])
	local wx, wy = ex + (fx - ex) * 0.72, ey + (fy - ey) * 0.72
	Boss.limb(parts, wx, wy, fx, fy, 22, BR[3], BR[5])
	Boss.img(parts, "elbow", ex, ey, 1, false, 1, B.t * 0.05 * f.s)
	Boss.img(parts, f.s < 0 and "fist_l" or "fist_r", fx, fy, 1)
end

function C.view(B, parts)
	local sink, rage = B.sink or 0, B.phase == 2 and "_rage" or ""
	local fade = B.dying > 0 and math.max(0, 1 - math.max(0, sink - 60) / 200) or 1
	-- the body (behind the deck): overheated (slumped), chest open, or as it stands
	if B.hot > 0 or B.dying > 0 then
		Boss.img(parts, "body_hot" .. rage, 0, (B.lean - 1) * COL.lean + sink, 0, false, fade)
	elseif B.chest > 0.5 then
		Boss.img(parts, "body_chest" .. rage, 0, B.lean * COL.lean + sink, 0, false, fade)
	else
		Boss.img(parts, "body" .. rage, 0, B.lean * COL.lean + sink, 0, false, fade)
	end
	if fade <= 0 then return end
	-- shadows of a fist about to slam
	for _, f in B.fists do
		if f.shadow then Boss.box(parts, f.shadow.x, 0, 30 + 30 * f.shadow.k, 8, 0x000000, 0.25 + 0.3 * f.shadow.k, 1, true) end
	end
	for _, f in B.fists do arm(B, parts, f) end
	-- the steam vents: warning wisps, then columns of steam
	if B.vent then
		for _, x in VENT.xs do
			if B.vent.warn then
				Boss.box(parts, x, -6, 34, 10, 0xf2ece4, 0.35 + 0.25 * math.sin(B.t * 0.5), 1, true)
			else
				for k = 0, 5 do
					Boss.box(parts, x + math.sin(B.t * 0.6 + k) * 6, -20 - k * 28, 44 + k * 4, 40, 0xf2ece4, 0.7 - k * 0.08, 1, true)
				end
			end
		end
	end
	if B.hot > 0 and B.t % 6 < 3 then Boss.box(parts, (B.t * 37 % 120) - 60, C.core(B).y - 50, 22, 18, 0xf2ece4, 0.4, 1, true) end
	for _, r in B.rivets do
		if not r.done and r.t <= B:sp(RIVETS.warn) then Boss.box(parts, r.x, 0, 26, 7, 0xff3020, 0.3 + 0.3 * math.sin(B.t * 0.5), 1, true) end
		if r.y and not r.done then
			Boss.box(parts, r.x - 2, r.y - 26, 4, 22, 0xff5a10, 0.5, 1)
			Boss.box(parts, r.x, r.y, 12, 12, 0xffe070, 1, 1, true)
		end
	end
	for _, g in B.cogs do Boss.img(parts, "cog", g.x, g.y, 1, false, 1, g.a) end
	local K = B.cuckoo
	if K then
		local o = hatTop(B)
		local la = -K.door * 1.9
		Boss.limb(parts, o.x + 17, o.y + sink, o.x + 17 + math.cos(math.pi + la) * 34, o.y + sink + math.sin(math.pi + la) * 34, 4, IR[2], 0)
		if K.up > 0 then
			Boss.spring(parts, o.x, o.y + sink, K.x, K.y + sink, 1)
			local fx = K.dx >= 0 and 1 or -1
			local ang = math.atan2(K.dy, math.max(0.01, math.abs(K.dx))) * fx
			Boss.img(parts, "bird", K.x, K.y + sink, 1, fx < 0, 1, ang)
		end
	end
end

return C
