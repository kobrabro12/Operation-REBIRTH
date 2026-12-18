-- KARNAX, THE MAD BLADE (boss III) in THE BURNING KEEP - port of src/stage/demonBossStage.js (his fight; THE TOWER,
-- the TAIL SWEEP, KARNAX UNCHAINED and the arena's hazards aren't in the Roblox version yet).
-- A horned, grinning demon three times your height with a jagged rune greatsword, fighting on the walk with you. He
-- moves on a skeleton (joints, POSES blended by aim) exactly as in the web game; the players' screens show the nearest
-- captured pose picture (Generated/BossArt: k_<pose>, km_<pose> when MAD, _ns without the sword, k_walk0..7).
--   Weak point: his HEAD (x1.3; x1.7 while he LAUGHS). Body x0.9, legs x0.75. At half health he goes MAD.
--   Attacks: BLADE COMBO, DEMON LEAP (fire waves both ways), SWORD THROW (a boomerang), BEHIND YOU (vanishes, then a
--   thrust from behind), BLADE STORM (ghost blades rain down, stick, then fly back to his hand), HOOF STOMP (if you
--   stand at his feet), HELLFIRE (MAD), and every few attacks he stops to LAUGH.

local Boss = require(script.Parent.Parent.Boss)

local K = {}
K.NAME, K.SHORT, K.TITLE, K.COLOR, K.COINS = "KARNAX, THE MAD BLADE", "KARNAX", "THE MAD BLADE", 0xff3a2a, 260
K.BLURB = "A HORNED DEMON WITH A GRIN TOO WIDE AND A SWORD TOO BIG. HIT HIS HEAD - HARDEST WHILE HE LAUGHS. AT HALF HEALTH HE GOES MAD."
-- how long its death plays (frames)
K.DEATH = 240
K.TAUNTS = { "HA! HA HA! IS THAT ALL?!", "COME BACK! I WAS JUST STARTING TO HAVE FUN!", "YOUR SCREAMS ARE MUSIC, LITTLE ONE." }
K.HP, K.W, K.H = 430, 120, 170
K.rageLine = "KARNAX HAS GONE MAD!"

-- his body (px), walking speed (normal / MAD), how far he roams
local DM = { thigh = 42, shin = 46, torso = 70, neck = 16, head = 30, upper = 40, fore = 38, blade = 126, grip = 22, walk = 2.4, mad = 3.3, range = 240 }
-- his poses (radians, as the web game's)
local LEGS = { t1 = 0.32, s1 = -0.04, t2 = -0.28, s2 = -0.38 }
local POSES = {
	idle = { lean = 0.12, head = 0.22, u1 = 0.35, f1 = 0.95, u2 = -0.25, f2 = 0.35, sw = 2.25 },
	back = { lean = -0.12, head = 0.1, u1 = -1.0, f1 = -0.4, u2 = 0.7, f2 = 1.3, sw = -1.55, t1 = 0.45, s1 = 0.05, t2 = -0.4, s2 = -0.55 },
	slash = { lean = 0.38, head = 0.12, u1 = 1.65, f1 = 1.75, u2 = -0.6, f2 = -0.2, sw = 1.7, t1 = 0.65, s1 = 0.1, t2 = -0.5, s2 = -0.65 },
	up = { lean = -0.15, head = -0.25, u1 = 2.9, f1 = 3.15, u2 = -0.4, f2 = 0.25, sw = 0.15 },
	over = { lean = -0.22, head = -0.12, u1 = 3.3, f1 = 3.95, u2 = 0.4, f2 = 1.25, sw = -0.95 },
	down = { lean = 0.55, head = 0.3, u1 = 1.3, f1 = 1.6, u2 = 0.2, f2 = 0.65, sw = 2.65, t1 = 0.8, s1 = 0.2, t2 = -0.55, s2 = -0.85 },
	thrust = { lean = 0.42, head = 0.05, u1 = 1.5, f1 = 1.55, u2 = -0.7, f2 = -0.3, sw = 1.57, t1 = 0.75, s1 = 0.15, t2 = -0.6, s2 = -0.7 },
	laugh = { lean = -0.32, head = -0.65, u1 = 0.45, f1 = 0.75, u2 = 1.4, f2 = 2.3, sw = 2.6 },
	crouch = { lean = 0.45, head = 0.25, u1 = 0.45, f1 = 0.85, u2 = 0.2, f2 = 0.5, sw = 2.3, t1 = 1.2, s1 = -0.3, t2 = 0.4, s2 = -1.1 },
	air = { lean = 0.05, head = -0.1, u1 = 3.05, f1 = 3.45, u2 = 0.6, f2 = 1.6, sw = -0.55, t1 = 0.95, s1 = 0.1, t2 = 0.25, s2 = -0.9 },
	throw = { lean = 0.32, head = 0.1, u1 = 1.75, f1 = 1.6, u2 = -0.5, f2 = 0.1, sw = 1.6 },
	pose = { lean = 0.02, head = 0.05, u1 = 0.8, f1 = 2.55, u2 = 1.25, f2 = 2.1, sw = -0.7, t1 = 0.48, s1 = 0.0, t2 = -0.38, s2 = -0.52 },
	stomp = { lean = -0.1, head = 0.1, u1 = 0.9, f1 = 1.6, u2 = -0.6, f2 = 0.2, sw = 2.1, t1 = 1.5, s1 = 0.5, t2 = -0.15, s2 = -0.3 },
	kneel = { lean = 0.65, head = 0.6, u1 = 0.25, f1 = 0.45, u2 = 0.1, f2 = 0.3, sw = 2.95, t1 = 1.45, s1 = -0.15, t2 = 0.1, s2 = -1.5 },
}
-- the poses captured without the sword (for while it's thrown / in the storm)
local NO_SWORD = { idle = true, throw = true, laugh = true, up = true, crouch = true, thrust = true }
-- BLADE COMBO: frames he'll stalk before swinging anyway, how close he gets; each swing's hit
local COMBO = { stalk = 80, reach = 105, hits = { { 11, { 38, 5.6, 0.85 } }, { 10, { 82, 5.4, 0.8 } }, { 15, { 58, 6.6, 1.0 } } } }
-- DEMON LEAP: crouch, flight frames, how high; the landing's hit; the fire shockwave (speed, life, hit)
local LEAP = { crouch = 22, flight = 40, high = 210, hit = { 13, { 70, 6, 0.9 } }, wave = { speed = 7, life = 38, hit = { 8, { 62, 5, 0.6 } } } }
-- SWORD THROW: wind-up, throw speed, its spinning hit
local THROW = { wind = 22, speed = 9.5, r = 46, hit = { 10, { 40, 5.6, 0.8 } } }
-- BEHIND YOU: fade, the warning (frames his eyes glint behind you), the lunge, its hit
local BEHIND = { fade = 12, warn = 36, lunge = 9, hit = { 13, { 35, 6.4, 0.9 } } }
-- HELLFIRE (MAD): pillars each side, spacing, delay between, warning, burning frames, hit
local HELL = { n = 5, gap = 62, every = 8, warn = 20, burn = 26, hit = { 9, { 86, 5.2, 0.6 } } }
-- HE LAUGHS every `every` attacks, for `dur` frames (head x1.7)
local LAUGH = { every = 4, dur = 110 }
-- BLADE STORM: wind-up, the throw up, blades (normal / MAD), frames between, the marks' warning, fall speed, stuck, recall
local STORM = { wind = 22, up = 26, n = { 5, 7 }, every = 7, warn = 30, fall = 18, stuck = 46, recall = 20, hit = { 10, { 80, 5.4, 0.7 } }, back = { 9, { 40, 5.6, 0.75 } } }
-- HOOF STOMP: wind-up, reach round his hooves, hit
local STOMP = { wind = 16, r = 74, hit = { 10, { 72, 5.6, 0.75 } } }
-- who counts as "at his feet": closer than x, lower than `below`; frames standing there before he reacts
local FEET = { x = 82, below = -70, react = 40 }

local function lerp(a, b, k) return a + (b - a) * k end
local function sign(v, d) local s = math.sign(v) return s ~= 0 and s or (d or 1) end

function K.init(B)
	B.dm = { x = 140, y = 0, dir = -1, p = {}, alpha = 1, held = true, walk = 0, walking = 0 }
	for k, v in LEGS do B.dm.p[k] = v end
	for k, v in POSES.idle do B.dm.p[k] = v end
	B.pose = "idle"
	B.count, B.close = 0, 0
	B.waves, B.pillars = {}, {}
	B.blade, B.storm, B.glint, B.toss = nil, nil, nil, nil
	B.laughing = false
end

--- His skeleton in world space: hips, chest, head, sword hand (h1), feet, and the sword's tip.
local function joints(B)
	local D, p = B.dm, B.dm.p
	local d = D.dir
	local function down(a, l) return math.sin(a) * d * l, math.cos(a) * l end
	local k1x, k1y = down(p.t1, DM.thigh)
	local f1x, f1y = down(p.s1, DM.shin)
	local k2x, k2y = down(p.t2, DM.thigh)
	local f2x, f2y = down(p.s2, DM.shin)
	local drop = math.max(k1y + f1y, k2y + f2y)
	local hip = { x = D.x, y = D.y - drop }
	local chest = { x = hip.x + math.sin(p.lean) * d * DM.torso, y = hip.y - math.cos(p.lean) * DM.torso }
	local head = { x = chest.x + math.sin(p.lean + p.head) * d * (DM.neck + DM.head), y = chest.y - math.cos(p.lean + p.head) * (DM.neck + DM.head) }
	local s1 = { x = chest.x + d * 14, y = chest.y + 8 }
	local ux, uy = down(p.u1, DM.upper)
	local e1 = { x = s1.x + ux, y = s1.y + uy }
	local fx, fy = down(p.f1, DM.fore)
	local h1 = { x = e1.x + fx, y = e1.y + fy }
	local svx, svy = math.sin(p.sw) * d, -math.cos(p.sw)
	local ft1 = { x = hip.x + k1x + f1x, y = hip.y + k1y + f1y }
	local ft2 = { x = hip.x + k2x + f2x, y = hip.y + k2y + f2y }
	return { hip = hip, chest = chest, head = head, h1 = h1, ft1 = ft1, ft2 = ft2, tip = { x = h1.x + svx * DM.blade, y = h1.y + svy * DM.blade } }
end
K.joints = joints

--- Moves his pose part of the way (k) toward a named pose; the screens show that pose.
local function aim(B, name, k)
	local P = POSES[name]
	local p = B.dm.p
	for key, v in LEGS do p[key] = lerp(p[key], P[key] or v, k) end
	for key, v in P do p[key] = lerp(p[key], v, k) end
	B.pose = name
	B.dm.walking = 0
end

--- His walk toward x. Returns true once he's there.
local function walkTo(B, x, sp)
	local D = B.dm
	local dx = math.clamp(x, -DM.range, DM.range) - D.x
	if math.abs(dx) < 6 then return true end
	D.dir = sign(dx)
	D.x += sign(dx) * math.min(math.abs(dx), sp)
	local before = D.walk
	D.walk += sp * 0.07
	aim(B, "idle", 0.2)
	local w = math.sin(D.walk)
	local p = D.p
	p.t1 = 0.1 + w * 0.5
	p.s1 = p.t1 - 0.25 - math.max(0, -w) * 0.5
	p.t2 = 0.1 - w * 0.5
	p.s2 = p.t2 - 0.25 - math.max(0, w) * 0.5
	D.walking = 6
	if math.floor(D.walk / math.pi) ~= math.floor(before / math.pi) then B:shake(1.5) end
	return false
end
local function speed(B) return B.phase == 2 and DM.mad or DM.walk end

--- Hitboxes along his blade for one swing.
local function swordHits(B, id, hit)
	local j = joints(B)
	for i = 1, 4 do
		local q = i / 4
		local x, y = lerp(j.h1.x, j.tip.x, q), lerp(j.h1.y, j.tip.y, q)
		B:bhit(id .. i, x - 18, y - 18, x + 18, y + 18, hit[1], hit[2], { dirX = B.dm.dir })
	end
end

function K.core(B)
	local j = joints(B)
	return { x = j.head.x, y = j.head.y }
end

function K.hurt(B)
	if B.dm.alpha < 0.5 then return {} end
	local j = joints(B)
	return {
		{ x1 = j.head.x - 30, y1 = j.head.y - 34, x2 = j.head.x + 30, y2 = j.head.y + 28, mult = B.laughing and 1.7 or 1.3 },
		{ x1 = math.min(j.hip.x, j.chest.x) - 38, y1 = j.chest.y - 10, x2 = math.max(j.hip.x, j.chest.x) + 38, y2 = j.hip.y + 30, mult = 0.9 },
		{ x1 = math.min(j.ft1.x, j.ft2.x, j.hip.x) - 14, y1 = j.hip.y, x2 = math.max(j.ft1.x, j.ft2.x, j.hip.x) + 14, y2 = math.max(j.ft1.y, j.ft2.y), mult = 0.75 },
	}
end

--- Anyone standing at his feet (close, low) - where the sword can't reach.
local function atFeet(B)
	local D = B.dm
	if D.y ~= 0 then return false end
	for _, f in B.m.fighters do
		if f.alive and math.abs(f.x - D.x) < FEET.x and f.y > FEET.below then return true end
	end
	return false
end

function K.pattern(B, phase)
	if atFeet(B) then return { "stomp" } end
	if B.count % LAUGH.every == LAUGH.every - 1 then return { "laugh" } end
	if phase == 1 then return { "combo", "leap", "throw", "behind", "combo", "storm" } end
	return { "combo", "leap", "throw", "behind", "hellfire", "combo", "storm" }
end
for _, n in { "combo", "leap", "throw", "behind", "hellfire", "laugh", "storm" } do
	K["start_" .. n] = function(B) B.count += 1 end
end
function K.start_stomp(B) B.close = 0 end

function K.onRage(B)
	local j = joints(B)
	B:puff(j.chest.x, j.chest.y, 0xff9a20, 14)
	B:sfx("laugh")
end

--- A HA! floating up from his mouth.
local function ha(B)
	local j = joints(B)
	local lines = { "HA!", "HA HA!", "HAHAHA!", "HEH HEH!" }
	B:say(j.head.x + B.dm.dir * 10, j.head.y - 20, lines[math.floor(B:rand() * 4) + 1], 0xff7a5a)
	B:sfx("laugh")
end

function K.idle(B)
	local D = B.dm
	local tg = B:nearest(D.x)
	B.close = atFeet(B) and B.close + 1 or 0
	if B.close > FEET.react then B.wait = math.min(B.wait, 2) end
	B.laughing = false
	if tg and math.abs(tg.x - D.x) > 170 then
		walkTo(B, tg.x - sign(tg.x - D.x) * 150, speed(B) * 0.6)
	else
		if tg then D.dir = sign(tg.x - D.x, D.dir) end
		aim(B, "idle", 0.12)
		D.p.lean = 0.12 + math.sin(B.t * 0.06) * 0.04
		D.p.head = 0.22 + math.sin(B.t * 0.045) * 0.12
	end
end

--------------------------------------------------------------------------- BLADE COMBO
function K.atk_combo(B, a)
	local D = B.dm
	local tg = B:nearest(D.x)
	if a.s == nil then
		if not tg or math.abs(tg.x - D.x) < COMBO.reach or a.t > COMBO.stalk or walkTo(B, tg.x - sign(tg.x - D.x) * 90, speed(B)) then
			a.s = a.t
			if tg then D.dir = sign(tg.x - D.x, D.dir) end
			B:sfx("laugh")
		end
		return false
	end
	local t, w, H = a.t - a.s, B:sp(16), COMBO.hits
	local function step(n) D.x = math.clamp(D.x + D.dir * n, -DM.range, DM.range) end
	local o = B:sp(14)
	if t < w then aim(B, "back", 0.25)
	elseif t < w + 6 then
		aim(B, "slash", 0.55)
		step(3)
		if t == w then B:sfx("whoosh") end
		swordHits(B, "c1" .. a.id, H[1])
	elseif t < w + 14 then aim(B, "slash", 0.2)
	elseif t < w + 20 then
		aim(B, "up", 0.5)
		step(2)
		if t == w + 14 then B:sfx("whoosh") end
		swordHits(B, "c2" .. a.id, H[2])
	elseif t < w + 20 + o then aim(B, "over", 0.3)
	elseif t < w + 26 + o then
		aim(B, "down", 0.6)
		step(4)
		swordHits(B, "c3" .. a.id, H[3])
		if t == w + 24 + o then
			local j = joints(B)
			B:sfx("bighit")
			B:shake(9)
			B:puff(j.tip.x, -4, 0xff9a20, 8)
		end
	else
		aim(B, "idle", 0.1)
		if t > w + 60 + o then return true end
	end
	return false
end

--------------------------------------------------------------------------- DEMON LEAP
function K.atk_leap(B, a)
	local D, cr = B.dm, B:sp(LEAP.crouch)
	if a.t == 1 then
		local tg = B:nearest(D.x)
		a.x0, a.tx = D.x, math.clamp(tg and tg.x or 0, -DM.range, DM.range)
		D.dir = sign(a.tx - D.x, D.dir)
	end
	if a.t < cr then
		aim(B, "crouch", 0.25)
		return false
	end
	local ft = a.t - cr
	if ft == 0 then B:sfx("whoosh") end
	if ft < LEAP.flight then
		local k = ft / LEAP.flight
		D.x = lerp(a.x0, a.tx, k)
		D.y = -math.sin(k * math.pi) * LEAP.high
		aim(B, k < 0.7 and "air" or "down", k < 0.7 and 0.2 or 0.4)
		if k > 0.6 then B:bhit("lp" .. a.id, D.x - 40, D.y - 140, D.x + 40, D.y, LEAP.hit[1], LEAP.hit[2], { radial = true }) end
		B.leapShadow = true
		return false
	end
	if ft == LEAP.flight then
		D.y = 0
		B.leapShadow = false
		B:sfx("bighit")
		B:shake(12)
		for _, s in { -1, 1 } do table.insert(B.waves, { x = D.x + s * 30, dir = s, t = 0, id = B:sid("wave") }) end
	end
	aim(B, "down", 0.3)
	return ft > LEAP.flight + 36
end
local function stepWaves(B)
	local W, keep = LEAP.wave, {}
	for _, w in B.waves do
		w.t += 1
		w.x += w.dir * W.speed
		B:bhit(w.id, w.x - 14, -30, w.x + 14, 0, W.hit[1], W.hit[2], { dirX = w.dir })
		if w.t <= W.life and math.abs(w.x) <= 275 then table.insert(keep, w) end
	end
	B.waves = keep
end

--------------------------------------------------------------------------- SWORD THROW
function K.atk_throw(B, a)
	local D, wind = B.dm, B:sp(THROW.wind)
	if a.t == 1 then
		local tg = B:nearest(D.x)
		if tg then D.dir = sign(tg.x - D.x, D.dir) end
	end
	if a.t < wind then
		aim(B, "over", 0.25)
		return false
	end
	if a.t == wind then
		local j = joints(B)
		B.blade = { x = j.h1.x, y = math.min(j.h1.y, -40), vx = D.dir * THROW.speed, a = 0, id = B:sid("blade"), back = false }
		D.held = false
		B:sfx("whoosh")
	end
	local Bl = B.blade
	aim(B, a.t < wind + 20 and "throw" or "laugh", 0.2)
	B.laughing = a.t > wind + 20 and not a.caught
	if a.t % 20 == 0 and B.laughing then ha(B) end
	if Bl then
		Bl.a += 0.55
		Bl.vx -= D.dir * 0.22
		Bl.x += Bl.vx
		if not Bl.back and sign(Bl.vx) ~= D.dir then
			Bl.back, Bl.id = true, B:sid("blade")
		end
		local j = joints(B)
		if Bl.back then Bl.y += (j.h1.y - Bl.y) * 0.08 end
		B:bhit(Bl.id, Bl.x - THROW.r, Bl.y - THROW.r * 0.5, Bl.x + THROW.r, Bl.y + THROW.r * 0.5, THROW.hit[1], THROW.hit[2], { dirX = sign(Bl.vx) })
		if (Bl.back and math.abs(Bl.x - j.h1.x) < 26) or math.abs(Bl.x) > 800 then
			B.blade, D.held, a.caught = nil, true, a.t
			B:sfx("clang")
		end
	end
	return a.caught ~= nil and a.t > a.caught + 16
end

--------------------------------------------------------------------------- BLADE STORM
function K.atk_storm(B, a)
	local D = B.dm
	local wind, every, warn = B:sp(STORM.wind), B:sp(STORM.every), B:sp(STORM.warn)
	local up = wind + STORM.up
	local n = STORM.n[B.phase]
	if a.t == 1 then
		local tg = B:nearest(D.x)
		if tg then D.dir = sign(tg.x - D.x, D.dir) end
	end
	if a.t < wind then
		aim(B, "crouch", 0.2)
		return false
	end
	if a.t == wind then
		local j = joints(B)
		B.toss = { x = j.h1.x, y = j.h1.y }
		D.held = false
		B:sfx("whoosh")
	end
	if a.t < up then
		aim(B, "up", 0.3)
		B.toss.y -= 22
		return false
	end
	if a.t == up then -- it splits into the storm
		B.toss = nil
		B:sfx("laugh")
		B:shake(3)
		local xs = {}
		for _, f in B.m.fighters do
			if f.alive then table.insert(xs, math.clamp(f.x, -250, 250)) end
		end
		while #xs < n do table.insert(xs, (B:rand() - 0.5) * 500) end
		for i = #xs, 2, -1 do
			local j = math.floor(B:rand() * i) + 1
			xs[i], xs[j] = xs[j], xs[i]
		end
		B.storm = {}
		for i = 1, n do
			table.insert(B.storm, { x = xs[i], y = -520, t = -(i - 1) * every, st = "mark", id = B:sid("storm"), tilt = (B:rand() - 0.5) * 0.25 })
		end
	end
	local S = B.storm or {}
	aim(B, a.recall and "thrust" or "laugh", 0.15)
	B.laughing = not a.recall
	if not a.recall and a.t % 24 == 0 then ha(B) end
	local allStuck, minT = #S > 0, 1e9
	for _, b in S do
		b.t += 1
		if b.st == "mark" and b.t >= warn then b.st = "fall" end
		if b.st == "fall" then
			b.y += STORM.fall
			B:bhit(b.id, b.x - 14, b.y - 60, b.x + 14, b.y, STORM.hit[1], STORM.hit[2])
			if b.y >= 6 then
				b.y, b.st, b.t = 6, "stuck", 0
				B:sfx("clang")
				B:shake(3)
			end
		end
		if b.st ~= "stuck" then allStuck = false else minT = math.min(minT, b.t) end
	end
	if not a.recall and allStuck and minT >= B:sp(STORM.stuck) then
		a.recall = a.t
		B.laughing = false
		B:sfx("whoosh")
		B:say(D.x, -230, "COME BACK!", 0xff7a5a)
		for _, b in S do
			b.st, b.x0, b.y0, b.id = "back", b.x, b.y, B:sid("stormb")
		end
	end
	if a.recall then
		local j = joints(B)
		local u = math.min(1, (a.t - a.recall) / STORM.recall)
		local e = u * u
		for _, b in S do
			b.x = b.x0 + (j.h1.x - b.x0) * e
			b.y = b.y0 + (j.h1.y + 60 - b.y0) * e
			B:bhit(b.id, b.x - 20, b.y - 70, b.x + 20, b.y, STORM.back[1], STORM.back[2], { dirX = sign(j.h1.x - b.x0) })
		end
		if u >= 1 then
			if B.storm then
				B.storm = nil
				D.held = true
				B:sfx("clang")
				B:shake(6)
			end
			return a.t > a.recall + STORM.recall + 20
		end
	end
	return false
end

--------------------------------------------------------------------------- HOOF STOMP
function K.atk_stomp(B, a)
	local D, w = B.dm, B:sp(STOMP.wind)
	if a.t == 1 then
		local tg = B:nearest(D.x)
		if tg then D.dir = sign(tg.x - D.x, D.dir) end
		B:sfx("laugh")
	end
	if a.t < w then
		aim(B, "stomp", 0.3)
		return false
	end
	if a.t < w + 5 then
		aim(B, "idle", 0.6)
		return false
	end
	if a.t < w + 9 then
		B:bhit("stomp" .. a.id, D.x - STOMP.r, -46, D.x + STOMP.r, 2, STOMP.hit[1], STOMP.hit[2], { radial = true })
		if a.t == w + 5 then
			B:sfx("bighit")
			B:shake(10)
			for _, sd in { -1, 1 } do table.insert(B.waves, { x = D.x + sd * 40, dir = sd, t = 18, id = B:sid("swave") }) end
		end
		return false
	end
	aim(B, "idle", 0.1)
	return a.t > w + 30
end

--------------------------------------------------------------------------- BEHIND YOU
function K.atk_behind(B, a)
	local D, fade, warn = B.dm, BEHIND.fade, B:sp(BEHIND.warn)
	if a.t <= fade then
		D.alpha = 1 - a.t / fade
		if a.t == 1 then B:sfx("whoosh") end
		if a.t % 3 == 0 then B:puff(D.x, -80, 0x3a1a20, 5) end
		return false
	end
	if a.t == fade + 1 then
		local tg = B:nearest(D.x)
		local face = tg and (tg.facing or 1) or 1
		D.x = math.clamp((tg and tg.x or 0) - face * 95, -DM.range, DM.range)
		D.dir = tg and sign(tg.x - D.x) or 1
		D.y = 0
		aim(B, "back", 1)
		B.glint = { t = 0 }
		B:sfx("laugh")
	end
	if a.t <= fade + warn then
		B.glint.t += 1
		return false
	end
	if a.t == fade + warn + 1 then
		B.glint, D.alpha = nil, 1
		B:sfx("whoosh")
		B:puff(D.x, -80, 0x3a1a20, 6)
	end
	local k = a.t - fade - warn
	if k <= BEHIND.lunge then
		aim(B, "thrust", 0.6)
		D.x = math.clamp(D.x + D.dir * 7, -DM.range, DM.range)
		swordHits(B, "bh" .. a.id, BEHIND.hit)
		return false
	end
	aim(B, "idle", 0.1)
	return k > BEHIND.lunge + 30
end

--------------------------------------------------------------------------- HELLFIRE (MAD)
function K.atk_hellfire(B, a)
	local w = B:sp(20)
	if a.t < w then
		aim(B, "over", 0.3)
		return false
	end
	if a.t < w + 8 then
		aim(B, "down", 0.5)
		return false
	end
	if a.t == w + 8 then
		local j = joints(B)
		B:sfx("bighit")
		B:shake(10)
		for k = 1, HELL.n do
			for _, s in { -1, 1 } do
				local x = j.tip.x + s * k * HELL.gap
				if math.abs(x) < 265 then table.insert(B.pillars, { x = x, t = -k * HELL.every, id = B:sid("pil") }) end
			end
		end
	end
	aim(B, "down", 0.2)
	return a.t > w + 8 and #B.pillars == 0
end
local function stepPillars(B)
	local keep = {}
	for _, p in B.pillars do
		p.t += 1
		if p.t > HELL.warn and p.t < HELL.warn + HELL.burn then B:bhit(p.id, p.x - 20, -150, p.x + 20, 0, HELL.hit[1], HELL.hit[2]) end
		if p.t < HELL.warn + HELL.burn then table.insert(keep, p) end
	end
	B.pillars = keep
end

--------------------------------------------------------------------------- HE LAUGHS
function K.atk_laugh(B, a)
	B.laughing = true
	aim(B, "laugh", 0.2)
	B.dm.p.head += math.sin(a.t * 0.9) * 0.08
	if a.t % 18 == 1 then ha(B) end
	if a.t >= LAUGH.dur then
		B.laughing = false
		return true
	end
	return false
end

function K.step(B)
	stepWaves(B)
	stepPillars(B)
	if B.dm.walking > 0 then B.dm.walking -= 1 end
	if B.dying > 0 then
		aim(B, "kneel", 0.05)
		B.dm.alpha = math.max(0, 1 - math.max(0, B.dying - 100) / 120)
	end
end
function K.onDeath(B)
	B.waves, B.pillars, B.storm, B.blade, B.glint, B.toss = {}, {}, nil, nil, nil, nil
	B.dm.y, B.dm.held, B.laughing = 0, true, false
end

--------------------------------------------------------------------------- what the screens draw
function K.view(B, parts)
	local D = B.dm
	local pre = B.phase == 2 and "km_" or "k_"
	local name
	if D.walking > 0 then
		local i = math.floor((D.walk % (2 * math.pi)) / (2 * math.pi) * 8) % 8
		name = pre .. "walk" .. i
	else
		name = pre .. B.pose
		if not D.held then name ..= NO_SWORD[B.pose] and "_ns" or "" end
		if not D.held and not NO_SWORD[B.pose] then name = pre .. "laugh_ns" end
	end
	if B.leapShadow then Boss.box(parts, D.x, 0, 70, 10, 0x000000, 0.35, 1, true) end
	if D.alpha > 0.02 then Boss.img(parts, name, D.x, D.y, 0, D.dir < 0, D.alpha) end
	local burn = B.phase == 2
	local sw = burn and "sword_burn" or "sword"
	if B.blade then
		local b = B.blade
		Boss.img(parts, sw, b.x - math.cos(b.a) * 70, b.y - math.sin(b.a) * 70, 1, false, 1, b.a)
		Boss.box(parts, b.x, b.y, THROW.r * 2.4, THROW.r * 0.9, 0xffffff, 0.15, 1, true)
	end
	if B.toss then Boss.img(parts, sw, B.toss.x, B.toss.y + DM.blade, 1, false, 1, -math.pi / 2) end
	if B.storm then
		local j = joints(B)
		for _, b in B.storm do
			if b.st == "mark" then
				if b.t > 0 then
					local k = b.t / B:sp(STORM.warn)
					Boss.box(parts, b.x, 0, 24 + 16 * k, 7, 0xff2a10, 0.25 + 0.35 * k, 1, true)
				end
			elseif b.st == "back" then
				local dx, dy = j.h1.x - b.x, j.h1.y - b.y
				local d = math.max(1, math.sqrt(dx * dx + dy * dy))
				local ang = math.atan2(-dy, -dx)
				Boss.img(parts, "sword_burn", b.x + dx / d * DM.blade * 0.6, b.y + dy / d * DM.blade * 0.6, 1, false, 0.85, ang)
			else
				local hx, hy = b.x + b.tilt * DM.blade, b.y - DM.blade
				Boss.box(parts, b.x, b.y - DM.blade / 2, 30, DM.blade + 20, 0xff3a1a, b.st == "stuck" and 0.25 or 0.12, 1, true)
				Boss.img(parts, sw, hx, hy, 1, false, 0.85, math.atan2(b.y - hy, b.x - hx))
			end
		end
	end
	if B.glint then
		local k = math.min(1, B.glint.t / 10)
		local gx, gy = D.x + D.dir * 10, -160
		Boss.box(parts, gx, gy, 52, 52, 0xff2a10, 0.25 * k, 1, true)
		for _, s in { -1, 1 } do Boss.box(parts, gx + s * 9, gy - 2, 10, 5, 0xff3a1a, k, 1, true) end
	end
	local fi = (B.t // 5) % 4
	for _, w in B.waves do Boss.img(parts, "flame" .. fi, w.x, 0, 1) end
	for _, p in B.pillars do
		if p.t > 0 then
			if p.t <= HELL.warn then
				Boss.box(parts, p.x - 18, -3, 36, 4, 0xff2a10, (p.t % 6 < 3) and 0.8 or 0.4, 1)
			else
				Boss.img(parts, "pillar" .. fi, p.x, 2, 1, false, 1, 0, 1)
			end
		end
	end
end

return K
