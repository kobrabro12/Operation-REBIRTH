-- THORNWARD, THE ROOTBOUND KNIGHT (boss IV) in THE ELDER GROVE - port of src/stage/knightBossStage.js (his fight;
-- THORNWARD IN BLOOM and the arena's hazards aren't in the Roblox version yet).
-- A hollow suit of mossy armour bound by roots, an antlered helm, a kite shield and a maul. HIS ARMOUR CAN'T BE HURT:
-- every few attacks his SOUL leaves through the visor to taunt you - that's the only time he can be hurt (x1.2).
-- From the second time on it plays THE SHELL GAME (two fakes circle you with it; hitting a fake bursts it into
-- thorns). Below 25% the visor tears open (the soul bared, x0.8 always) and he goes BERSERK.
-- Attacks: MAUL SLAM (thorns erupt in a line), ROOT GRASP (roots burst up under you), SHIELD CHARGE, THORN VOLLEY,
-- VERDANT FURY (BERSERK). Pictures: t_<pose> / tb_<pose> (berserk), t_kneel_out (soul out), soul, thorn, root.

local Boss = require(script.Parent.Parent.Boss)

local T = {}
T.NAME, T.SHORT, T.TITLE, T.COLOR, T.COINS = "THORNWARD, THE ROOTBOUND KNIGHT", "THORNWARD", "GUARDIAN OF THE ELDER GROVE", 0x6ae060, 340
T.BLURB = "A HOLLOW KNIGHT BOUND BY ROOTS. HIS ARMOUR CAN'T BE HURT - HIT HIS SOUL WHEN IT COMES OUT TO TAUNT YOU. BELOW 25% HE GOES BERSERK."
-- how long its death plays (frames)
T.DEATH = 300
T.TAUNTS = { "NYAH! TOO SLOW! TOO SLOW!", "THE ROOTS WILL KEEP YOU NOW.", "HEHEHE - BETTER LUCK NEXT SEASON!" }
T.HP = 480
T.rageLine = "THORNWARD GOES BERSERK!"
-- below this much health his soul is bared for good, and he goes BERSERK
T.rageAt = 0.25

-- he's drawn (and his body is) this big round his feet
local SIZE = 0.76
T.W, T.H = 110 * SIZE, 170 * SIZE
local DM = { thigh = 40, shin = 40, torso = 64, neck = 14, head = 30, upper = 38, fore = 36, haft = 104, walk = 2.0, mad = 3.0, range = 235 }
local LEGS = { t1 = 0.3, s1 = -0.04, t2 = -0.26, s2 = -0.36 }
local POSES = {
	idle = { lean = 0.08, head = 0.08, u1 = 0.25, f1 = 0.75, u2 = 0.55, f2 = 1.25, sw = 2.3 },
	over = { lean = -0.2, head = -0.1, u1 = 3.3, f1 = 3.85, u2 = 0.6, f2 = 1.4, sw = -0.85 },
	down = { lean = 0.5, head = 0.25, u1 = 1.3, f1 = 1.6, u2 = 0.4, f2 = 0.9, sw = 2.7, t1 = 0.8, s1 = 0.2, t2 = -0.55, s2 = -0.85 },
	guard = { lean = 0.32, head = 0.1, u1 = 0.2, f1 = 0.6, u2 = 1.35, f2 = 1.6, sw = 2.6, t1 = 0.65, s1 = 0.1, t2 = -0.5, s2 = -0.65 },
	grasp = { lean = 0.6, head = 0.35, u1 = 0.3, f1 = 0.6, u2 = 0.9, f2 = 0.4, sw = 2.7, t1 = 1.2, s1 = -0.3, t2 = 0.4, s2 = -1.1 },
	kneel = { lean = 0.42, head = 0.3, u1 = 0.15, f1 = 0.35, u2 = 0.1, f2 = 0.25, sw = 2.95, t1 = 1.45, s1 = -0.15, t2 = 0.1, s2 = -1.5 },
	volley = { lean = 0.42, head = 0.3, u1 = 0.4, f1 = 0.8, u2 = 0.6, f2 = 1.1, sw = 2.5, t1 = 0.9, s1 = 0.05, t2 = -0.3, s2 = -0.9 },
	pose = { lean = 0.02, head = -0.08, u1 = 0.35, f1 = 2.5, u2 = 1.1, f2 = 1.6, sw = -0.55, t1 = 0.42, s1 = 0.0, t2 = -0.36, s2 = -0.5 },
}
-- MAUL SLAM: frames he'll stalk, how close; the slam's hit; the thorn line (spikes, spacing, delay, hit)
local SLAM = { stalk = 70, reach = 110, hit = { 14, { 62, 6.4, 1.0 } }, line = { n = 5, gap = 46, every = 6, hit = { 8, { 84, 5, 0.6 } } } }
-- ROOT GRASP: warning frames under each player, how long the roots stand, hit
local GRASP = { warn = 46, up = 24, hit = { 10, { 88, 5.6, 0.8 } } }
-- SHIELD CHARGE: wind-up, speed, hit
local CHARGE = { wind = 34, speed = 7.5, hit = { 12, { 30, 6.4, 0.9 } } }
-- THORN VOLLEY: thorns (normal / BERSERK), frames between, flight, gravity, hit
local VOLLEY = { n = { 4, 6 }, every = 9, flight = 44, grav = 0.3, hit = { 7, { 60, 4.6, 0.55 } } }
-- VERDANT FURY (BERSERK): spike spacing, delay, hit
local FURY = { gap = 40, every = 4, hit = { 10, { 86, 5.8, 0.7 } } }
-- THE SOUL: every `every` attacks it comes out for `out` frames; how it flies; what a hit does
local SOUL = { every = 4, out = 400, speed = 0.1, near = 44, high = 40, dart = 90, mult = 1.2, lines = { "NYAH!", "TOO SLOW!", "OVER HERE!", "HEHEHE!", "CAN'T CATCH ME!", "BLEH!" } }
-- THE SHELL GAME: fakes, circle size, turn speed, a shuffle every `every` frames lasting `spin`, a hit fake's fuse, its burst
local DECOY = { n = 2, r = 62, turn = 0.011, every = 130, spin = 48, fuse = 10, burst = 56, hit = { 9, { 60, 5.6, 0.6 } } }
-- a thorn spike: how long it stands, how tall
local SPIKE = { life = 26, h = 52 }

local function lerp(a, b, k) return a + (b - a) * k end
local function sign(v, d) local s = math.sign(v) return s ~= 0 and s or (d or 1) end

function T.init(B)
	B.kn = { x = 130, y = 0, dir = -1, p = {}, walk = 0, walking = 0 }
	for k, v in LEGS do B.kn.p[k] = v end
	for k, v in POSES.idle do B.kn.p[k] = v end
	B.pose = "idle"
	B.soul = { st = "home", x = 130, y = -150, t = 0, flash = 0, vx = 0, side = 1 }
	B.count, B.soulN = 0, 0
	B.spikes, B.marks, B.thorns = {}, {}, {}
	B.decoys = nil
end

local function bare(B) return B.hp <= B.max * T.rageAt end

--- His skeleton in world space (scaled by SIZE round his feet), the maul's head resting on the floor, not in it.
local function joints(B)
	local D, p = B.kn, B.kn.p
	local d = D.dir
	local function down(a, l) return math.sin(a) * d * l, math.cos(a) * l end
	local k1x, k1y = down(p.t1, DM.thigh)
	local f1x, f1y = down(p.s1, DM.shin)
	local k2x, k2y = down(p.t2, DM.thigh)
	local f2x, f2y = down(p.s2, DM.shin)
	local hip = { x = D.x, y = D.y - math.max(k1y + f1y, k2y + f2y) }
	local chest = { x = hip.x + math.sin(p.lean) * d * DM.torso, y = hip.y - math.cos(p.lean) * DM.torso }
	local head = { x = chest.x + math.sin(p.lean + p.head) * d * (DM.neck + DM.head), y = chest.y - math.cos(p.lean + p.head) * (DM.neck + DM.head) }
	local s1 = { x = chest.x + d * 15, y = chest.y + 8 }
	local s2 = { x = chest.x - d * 15, y = chest.y + 6 }
	local ux, uy = down(p.u1, DM.upper)
	local fx, fy = down(p.f1, DM.fore)
	local h1 = { x = s1.x + ux + fx, y = s1.y + uy + fy }
	local u2x, u2y = down(p.u2, DM.upper)
	local f2x2, f2y2 = down(p.f2, DM.fore)
	local h2 = { x = s2.x + u2x + f2x2, y = s2.y + u2y + f2y2 }
	local svx, svy = math.sin(p.sw) * d, -math.cos(p.sw)
	local L = DM.haft
	if svy > 0 and h1.y + svy * DM.haft > D.y - 33 then L = math.max(30, (D.y - 33 - h1.y) / svy) end
	local raw = { hip = hip, chest = chest, head = head, h1 = h1, h2 = h2,
		ft1 = { x = hip.x + k1x + f1x, y = hip.y + k1y + f1y }, ft2 = { x = hip.x + k2x + f2x, y = hip.y + k2y + f2y }, tip = { x = h1.x + svx * L, y = h1.y + svy * L } }
	local out = {}
	for k, v in raw do out[k] = { x = D.x + (v.x - D.x) * SIZE, y = D.y + (v.y - D.y) * SIZE } end
	return out
end

local function aim(B, name, k)
	local P = POSES[name]
	local p = B.kn.p
	for key, v in LEGS do p[key] = lerp(p[key], P[key] or v, k) end
	for key, v in P do p[key] = lerp(p[key], v, k) end
	B.pose = name
	B.kn.walking = 0
end

local function walkTo(B, x, sp)
	local D = B.kn
	local dx = math.clamp(x, -DM.range, DM.range) - D.x
	if math.abs(dx) < 6 then return true end
	D.dir = sign(dx)
	D.x += sign(dx) * math.min(math.abs(dx), sp)
	local before = D.walk
	D.walk += sp * 0.065
	aim(B, "idle", 0.2)
	local w = math.sin(D.walk)
	local p = D.p
	p.t1 = 0.1 + w * 0.45
	p.s1 = p.t1 - 0.2 - math.max(0, -w) * 0.45
	p.t2 = 0.1 - w * 0.45
	p.s2 = p.t2 - 0.2 - math.max(0, w) * 0.45
	D.walking = 6
	if math.floor(D.walk / math.pi) ~= math.floor(before / math.pi) then B:shake(2) end
	return false
end
local function speed(B) return B.phase == 2 and DM.mad or DM.walk end

local function maulHits(B, id, hit)
	local j = joints(B)
	for _, q in { 0.5, 0.8 } do
		local x, y = lerp(j.h1.x, j.tip.x, q), lerp(j.h1.y, j.tip.y, q)
		B:bhit(id .. q, x - 16, y - 16, x + 16, y + 16, hit[1], hit[2], { dirX = B.kn.dir })
	end
	B:bhit(id .. "h", j.tip.x - 30 * SIZE, j.tip.y - 30 * SIZE, j.tip.x + 30 * SIZE, j.tip.y + 30 * SIZE, hit[1], hit[2], { dirX = B.kn.dir })
end
--- A thorn spike erupting from the floor at x after `delay` frames.
local function spike(B, x, delay, hit, tag)
	if math.abs(x) < 262 then table.insert(B.spikes, { x = x, t = -delay, hit = hit, id = B:sid(tag) }) end
end

function T.core(B)
	if B.soul.st ~= "home" then return { x = B.soul.x, y = B.soul.y } end
	local j = joints(B)
	return { x = j.head.x, y = j.head.y }
end

function T.hurt(B)
	local j, S, z = joints(B), B.soul, SIZE
	local out = {}
	if S.st == "out" or S.st == "back" then table.insert(out, { x1 = S.x - 20, y1 = S.y - 20, x2 = S.x + 20, y2 = S.y + 20, mult = SOUL.mult, soul = true }) end
	table.insert(out, { x1 = j.head.x - 30 * z, y1 = j.head.y - 34 * z, x2 = j.head.x + 30 * z, y2 = j.head.y + 26 * z, mult = bare(B) and 0.8 or 0 })
	table.insert(out, { x1 = math.min(j.hip.x, j.chest.x) - 40 * z, y1 = j.chest.y - 12 * z, x2 = math.max(j.hip.x, j.chest.x) + 40 * z, y2 = j.hip.y + 24 * z, mult = 0 })
	table.insert(out, { x1 = math.min(j.ft1.x, j.ft2.x) - 16 * z, y1 = j.hip.y, x2 = math.max(j.ft1.x, j.ft2.x) + 16 * z, y2 = math.max(j.ft1.y, j.ft2.y), mult = 0 })
	return out
end
--- Hitting armour: now and then NO EFFECT, so it's clear where to hit.
function T.onArmor(B, x, y)
	if B.t - (B.noFx or -999) > 90 then
		B.noFx = B.t
		B:say(x, y - 30, "NO EFFECT", 0xb8c8c0)
	end
end
function T.onHurt(B, r)
	if r.soul then
		B.soul.flash = 8
		B.soul.vx = (B:rand() < 0.5 and -1 or 1) * 6
		if B:rand() < 0.5 then
			local l = { "OW!", "HEY!", "OOF!", "YIPE!" }
			B:say(B.soul.x, B.soul.y - 30, l[math.floor(B:rand() * 4) + 1], 0x9affd0)
		end
	end
end

function T.pattern(B, phase)
	if not bare(B) and B.count % SOUL.every == SOUL.every - 1 then return { "soul" } end
	if phase == 1 then return { "slam", "grasp", "charge", "volley" } end
	return { "slam", "grasp", "charge", "volley", "fury", "slam" }
end
for _, n in { "slam", "grasp", "charge", "volley", "fury", "soul" } do
	T["start_" .. n] = function(B) B.count += 1 end
end
function T.onRage(B)
	B.decoys = nil
	B.soul.st = "home"
	local j = joints(B)
	B:puff(j.head.x, j.head.y, 0x5affb8, 14)
end

function T.idle(B)
	local D = B.kn
	local tg = B:nearest(D.x)
	if tg and math.abs(tg.x - D.x) > 180 then
		walkTo(B, tg.x - sign(tg.x - D.x) * 160, speed(B) * 0.55)
	else
		if tg then D.dir = sign(tg.x - D.x, D.dir) end
		aim(B, "idle", 0.1)
		D.p.lean = 0.08 + math.sin(B.t * 0.05) * 0.03
	end
end

--------------------------------------------------------------------------- MAUL SLAM
function T.atk_slam(B, a)
	local D = B.kn
	local tg = B:nearest(D.x)
	if a.s == nil then
		if not tg or math.abs(tg.x - D.x) < SLAM.reach or a.t > SLAM.stalk or walkTo(B, tg.x - sign(tg.x - D.x) * 95, speed(B)) then
			a.s = a.t
			if tg then D.dir = sign(tg.x - D.x, D.dir) end
		end
		return false
	end
	local t, up = a.t - a.s, B:sp(24)
	if t < up then
		aim(B, "over", 0.2)
		return false
	end
	if t < up + 7 then
		aim(B, "down", 0.55)
		maulHits(B, "sl" .. a.id, SLAM.hit)
		return false
	end
	if t == up + 7 then
		local j = joints(B)
		B:sfx("bighit")
		B:shake(10)
		B:puff(j.tip.x, -4, 0x48902e, 10)
		local L = SLAM.line
		for k = 1, L.n * (B.phase == 2 and 2 or 1) do spike(B, j.tip.x + D.dir * k * L.gap, k * L.every, L.hit, "sline") end
	end
	aim(B, "down", 0.15)
	return t > up + 50
end

--------------------------------------------------------------------------- ROOT GRASP
function T.atk_grasp(B, a)
	local warn = B:sp(GRASP.warn)
	aim(B, "grasp", 0.15)
	if a.t == 16 then
		B:sfx("bighit")
		B:shake(4)
		for _, f in B.m.fighters do
			if f.alive then table.insert(B.marks, { x = math.clamp(f.x, -255, 255), t = 0, id = B:sid("grasp") }) end
		end
		if B.phase == 2 then table.insert(B.marks, { x = (B:rand() - 0.5) * 460, t = 0, id = B:sid("grasp") }) end
	end
	local keep = {}
	for _, m in B.marks do
		m.t += 1
		if m.t == warn then B:puff(m.x, -4, 0x5a3c20, 6) end
		if m.t < warn + GRASP.up then table.insert(keep, m) end
	end
	B.marks = keep
	return a.t > 16 and #B.marks == 0
end

--------------------------------------------------------------------------- SHIELD CHARGE
function T.atk_charge(B, a)
	local D, wind = B.kn, B:sp(CHARGE.wind)
	if a.t == 1 then
		local tg = B:nearest(D.x)
		if tg then D.dir = sign(tg.x - D.x, D.dir) end
		a.to = D.dir * DM.range
	end
	if a.t < wind then
		aim(B, "guard", 0.2)
		if a.t == wind - 8 then B:shake(3) end
		return false
	end
	local done = walkTo(B, a.to, CHARGE.speed * (B.phase == 2 and 1.3 or 1))
	aim(B, "guard", 0.6)
	B.kn.walking = 6
	local j = joints(B)
	B:bhit("ch" .. a.id, j.h2.x - 26 + D.dir * 10, j.h2.y - 50, j.h2.x + 26 + D.dir * 10, j.h2.y + 40, CHARGE.hit[1], CHARGE.hit[2], { dirX = D.dir })
	if a.t % 6 == 0 then B:puff(D.x - D.dir * 20, -4, 0x727c68, 2) end
	return done or a.t > wind + 120
end

--------------------------------------------------------------------------- THORN VOLLEY
function T.atk_volley(B, a)
	local n, every = VOLLEY.n[B.phase], B:sp(VOLLEY.every)
	aim(B, "volley", 0.15)
	if a.t >= 20 and (a.t - 20) % every == 0 and (a.t - 20) / every < n then
		local j = joints(B)
		local tg = B:nearest(j.chest.x)
		local Tf = VOLLEY.flight
		local tx = math.clamp((tg and tg.x or 0) + (B:rand() - 0.5) * 100, -255, 255)
		local x0, y0 = j.chest.x - B.kn.dir * 14, j.chest.y - 10
		table.insert(B.thorns, { x = x0, y = y0, vx = (tx - x0) / Tf, vy = (0 - y0 - 0.5 * VOLLEY.grav * Tf * Tf) / Tf, id = B:sid("thorn") })
		B:sfx("whoosh")
	end
	return a.t > 20 + n * every + 24
end

--------------------------------------------------------------------------- VERDANT FURY (BERSERK)
function T.atk_fury(B, a)
	aim(B, "grasp", 0.2)
	if a.t == 20 then
		local s = B:rand() < 0.5 and -1 or 1
		B:sfx("roar")
		B:shake(6)
		for k = 0, 13 do spike(B, -s * 260 + s * k * FURY.gap, k * FURY.every, FURY.hit, "fury") end
	end
	return a.t > 30 and #B.spikes == 0
end

--------------------------------------------------------------------------- HIS SOUL COMES OUT
function T.atk_soul(B, a)
	local S, out = B.soul, B:sp(SOUL.out)
	local j = joints(B)
	aim(B, "kneel", 0.08)
	if a.t == 30 then
		S.st, S.x, S.y, S.t = "out", j.head.x, j.head.y, 0
		S.side = B:rand() < 0.5 and -1 or 1
		B:sfx("laugh")
		B.soulN += 1
		if B.soulN >= 2 then -- THE SHELL GAME
			B.decoys = {}
			for _ = 1, DECOY.n do table.insert(B.decoys, { x = S.x, y = S.y, id = B:sid("decoy"), seen = {} }) end
			B.ring = { a = B:rand() * 6, slot = math.floor(B:rand() * (DECOY.n + 1)) }
			B:say(S.x, S.y - 40, "WHICH ONE IS ME?", 0x9affd0)
		end
	end
	if S.st == "out" and B.decoys then
		S.t += 1
		local tg = B:nearest(S.x) or { x = 0, y = 0 }
		local R, all = B.ring, DECOY.n + 1
		local cx, cy = math.clamp(tg.x, -230, 230), math.max(-200, tg.y - SOUL.high)
		local spin = S.t % DECOY.every > DECOY.every - DECOY.spin
		R.a += spin and 0.14 or DECOY.turn
		local function at(k)
			local q = R.a + k / all * math.pi * 2
			return cx + math.cos(q) * DECOY.r, cy + math.sin(q) * DECOY.r * 0.6
		end
		local px, py = at(R.slot)
		S.vx *= 0.85
		S.x += (px - S.x) * 0.12 + S.vx
		S.y += (py - S.y) * 0.12
		local k = 0
		for _, d in B.decoys do
			if k == R.slot then k += 1 end
			local dx, dy = at(k)
			k += 1
			if d.fuse == nil then
				d.x += (dx - d.x) * 0.12
				d.y += (dy - d.y) * 0.12
			end
		end
		if S.t % 55 == 20 then B:say(S.x, S.y - 40, SOUL.lines[math.floor(B:rand() * #SOUL.lines) + 1], 0x9affd0) end
		if S.t >= out then
			S.st = "back"
			for _, d in B.decoys do B:puff(d.x, d.y, 0x5affb8, 5) end
			B.decoys = nil
		end
	elseif S.st == "out" then
		S.t += 1
		local tg = B:nearest(S.x) or { x = 0, y = 0 }
		if S.t % 110 == 109 then S.side = -S.side end
		if math.abs(tg.x - S.x) < 26 and S.t % 30 == 0 then S.side = -S.side end
		local near = S.t % SOUL.dart < 24
		local tx = math.clamp(tg.x + S.side * (near and 18 or SOUL.near), -280, 280)
		local ty = math.max(-260, tg.y - SOUL.high + math.sin(S.t * 0.12) * 10)
		S.vx *= 0.85
		S.x += (tx - S.x) * (near and 0.2 or SOUL.speed) + S.vx
		S.y += (ty - S.y) * SOUL.speed
		if S.t % 55 == 20 then B:say(S.x, S.y - 40, SOUL.lines[math.floor(B:rand() * #SOUL.lines) + 1], 0x9affd0) end
		if S.t >= out then S.st = "back" end
	elseif S.st == "back" then
		S.x += (j.head.x - S.x) * 0.12
		S.y += (j.head.y - S.y) * 0.12
		if math.abs(j.head.x - S.x) + math.abs(j.head.y - S.y) < 10 then
			S.st, a.home = "home", a.t
			B:sfx("clang")
		end
	end
	if a.home then
		aim(B, "idle", 0.12)
		return a.t > a.home + 30
	end
	return false
end

--- The players' hits on THE SHELL GAME's fakes: FAKE! - it swells and bursts into thorns.
function T.strikeExtra(B, hbs)
	if not B.decoys then return end
	for _, d in B.decoys do
		for _, hb in hbs do
			if hb.owner and d.fuse == nil and not d.seen[hb.id] and hb.x1 < d.x + 20 and hb.x2 > d.x - 20 and hb.y1 < d.y + 20 and hb.y2 > d.y - 20 then
				d.seen[hb.id] = true
				d.fuse = 0
				B:say(d.x, d.y - 40, "FAKE!", 0xff9a9a)
				B:sfx("laugh")
			end
		end
	end
end

--- Every frame: spikes, grasping roots, flying thorns, the fakes' fuses, the soul's flash, his death.
function T.step(B)
	local keep = {}
	for _, s in B.spikes do
		s.t += 1
		if s.t > 8 and s.t < 8 + SPIKE.life * 0.6 then B:bhit(s.id, s.x - 15, -SPIKE.h, s.x + 15, 0, s.hit[1], s.hit[2]) end
		if s.t < 8 + SPIKE.life then table.insert(keep, s) end
	end
	B.spikes = keep
	for _, m in B.marks do
		if m.t >= B:sp(GRASP.warn) then B:bhit(m.id, m.x - 22, -110, m.x + 22, 0, GRASP.hit[1], GRASP.hit[2]) end
	end
	keep = {}
	for _, t in B.thorns do
		t.vy += VOLLEY.grav
		t.x += t.vx
		t.y += t.vy
		B:bhit(t.id, t.x - 9, t.y - 9, t.x + 9, t.y + 9, VOLLEY.hit[1], VOLLEY.hit[2], { dirX = sign(t.vx) })
		if t.y < -2 then table.insert(keep, t) else B:puff(t.x, -3, 0x7a5430, 3) end
	end
	B.thorns = keep
	if B.decoys then
		keep = {}
		for _, d in B.decoys do
			if d.fuse ~= nil then
				d.fuse += 1
				if d.fuse == DECOY.fuse then
					B:sfx("bighit")
					B:shake(4)
				end
				if d.fuse >= DECOY.fuse and d.fuse < DECOY.fuse + 6 then
					B:bhit(d.id .. "x", d.x - DECOY.burst, d.y - DECOY.burst, d.x + DECOY.burst, d.y + DECOY.burst, DECOY.hit[1], DECOY.hit[2], { radial = true })
				end
			end
			if d.fuse == nil or d.fuse <= DECOY.fuse + 6 then table.insert(keep, d) end
		end
		B.decoys = keep
	end
	if B.soul.flash > 0 then B.soul.flash -= 1 end
	if B.kn.walking > 0 then B.kn.walking -= 1 end
	if B.dying > 0 then
		aim(B, "kneel", 0.05)
		local j = joints(B)
		local S = B.soul
		if B.dying > 50 then
			S.st = "out"
			S.x += (j.head.x - S.x) * 0.1
			S.y = math.min(S.y, j.head.y) - 0.8
		end
	end
end
function T.onDeath(B)
	B.spikes, B.marks, B.thorns, B.decoys = {}, {}, {}, nil
	B.soul.st, B.soul.x, B.soul.y = "home", B.soul.x, B.soul.y
end

--------------------------------------------------------------------------- what the screens draw
function T.view(B, parts)
	local D, S = B.kn, B.soul
	local pre = (B.phase == 2 or bare(B)) and "tb_" or "t_"
	local name
	if D.walking > 0 and B.pose == "idle" then
		name = pre .. "walk" .. (math.floor((D.walk % (2 * math.pi)) / (2 * math.pi) * 8) % 8)
	elseif S.st ~= "home" and pre == "t_" then
		name = B.pose == "kneel" and "t_kneel_out" or "t_idle_out"
	else
		name = pre .. B.pose
	end
	local fade = B.dying > 0 and math.max(0, 1 - math.max(0, B.dying - 150) / 150) or 1
	Boss.img(parts, name, D.x, D.y, 1, D.dir < 0, fade)
	-- the soul (and its fakes)
	if S.st == "out" or S.st == "back" then
		local back = S.vx ~= 0 and -math.sign(S.vx) or S.side
		local pic = S.flash > 0 and "soul_f" or ((B.t % 40 < 20) and "soul_t" or "soul")
		Boss.img(parts, pic, S.x, S.y, 1, back > 0)
	end
	if B.decoys then
		for _, d in B.decoys do
			if d.fuse ~= nil then
				local k = d.fuse / DECOY.fuse
				Boss.box(parts, d.x, d.y, 40 + 60 * k, 40 + 60 * k, 0xff5a5a, 0.3 * k, 1, true)
				Boss.img(parts, (B.t % 4 < 2) and "soul_f" or "soul_fake", d.x, d.y, 1, false, 1, 0, 1 + 0.4 * k)
			else
				Boss.img(parts, (B.t % 40 < 20) and "soul_t" or "soul_fake", d.x, d.y, 1)
			end
		end
	end
	local warn = B:sp(GRASP.warn)
	for _, m in B.marks do
		if m.t < warn then
			local q = m.t / warn
			Boss.box(parts, m.x, -1, 40 + 10 * q, 7, 0x6ab840, 0.3 + 0.4 * q, 1, true)
		else
			local h = math.min(1, (m.t - warn) / 5)
			for i = 0, 2 do Boss.img(parts, "root", m.x - 12 + i * 12, 0, 1, i == 2, 1, (i - 1) * 0.2, h * (0.8 + (i % 2) * 0.2)) end
		end
	end
	for _, s in B.spikes do
		if s.t > 0 then
			if s.t <= 8 then
				Boss.box(parts, s.x - 10, -2, 20, 3, 0x3e2814, 1, 1)
			else
				local k = s.t < 12 and (s.t - 8) / 4 or (s.t > SPIKE.life and math.max(0, (8 + SPIKE.life - s.t) / 8) or 1)
				if k > 0.05 then Boss.img(parts, "thorn", s.x, 0, 1, false, 1, 0, k) end
			end
		end
	end
	for _, t in B.thorns do Boss.limb(parts, t.x - t.vx * 2, t.y - t.vy * 2, t.x + t.vx * 1.5, t.y + t.vy * 1.5, 6, 0x7a5430, 0x5a3c20) end
end

return T
