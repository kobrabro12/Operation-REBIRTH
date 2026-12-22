-- VESPERION, THE STAR-EATER (boss VIII) in THE LAST OBSERVATORY - port of src/stage/starBossStage.js, starHeart.js
-- and starKing.js. A titan the size of the sky behind the observatory floor: an eclipse for a head, a black hole for a
-- heart, two giant gauntlet hands floating free.
--   1. THE EVENT HORIZON: nothing touches him (mult 0). HIT THE FALLEN STARS: they fly home into his heart, hurt him
--      and crack the shell; enough cracks SHATTER it and he slumps forward, open. DEVOUR: he eats loose stars (heals).
--      STARFALL, GALACTIC SLAM, PALM SWEEP, CONSTELLATION, GRAVITY WELL, PLANET TOSS, CRESCENT BLADES; TOTAL ECLIPSE
--      adds SUPERNOVA and COMET.
--   2. Half health: THE BEHEADING (cutscene) - his head lies on the floor, maw open: JUMP INTO HIS MOUTH (cutscene) and
--      fight THE CORRUPTED HEART inside him (VOID BOLTS, VEIN LASH, HEARTBEAT, THE GAZE, SHADOW GRASP, HEART SLAM, VOID
--      STORM, FLATLINE). At a quarter its eye SHATTERS (cutscene) and you're carried out on the sludge.
--   3. THE CROWNING (cutscene) - THE STAR KING: POWER UP, CROWN BEAM, CROWN THROW, HEAD SPIN, plus his slams, sweeps,
--      planet and moons, while THE CHAOS breaks the observatory apart (props snap, ledges and floor crumble, rubble,
--      shooting stars). His death: his head explodes, he melts into a pool, the stars come home.
--   Arena hazards (outside, in the first half): METEOR SHOWER and SOLAR FLARE.
-- The fight runs here; the screens draw it with VesperionDraw from `snapView`. The cutscenes hold the match still
-- (`B.cut` + `m.frozen`, Boss:cutTick).

local K = {}
K.NAME, K.SHORT, K.TITLE, K.COLOR, K.COINS = "VESPERION, THE STAR-EATER", "VESPERION", "HE SWALLOWS THE SKY", 0xb48aff, 860
K.BLURB = "A TITAN WHO HAS EATEN EVERY STAR BUT YOURS. NOTHING TOUCHES HIM - BUT HIT HIS FALLEN STARS AND THEY FLY HOME TO HIS HEART."
K.TAUNTS = { "ANOTHER LIGHT GOES OUT.", "I HAVE EATEN SUNS. YOU WERE A CANDLE.", "THE SKY IS MINE. NOW, SO ARE YOU." }
K.HP, K.W, K.H = 760, 240, 260
K.rageLine = false -- (THE BEHEADING plays instead)

-- where his heart and head sit (standing / slumped), the robe's shoulders and hem, how far his body sinks once beheaded
local BODY = { heart = -150, head = -255, slumpHeart = 62, slumpHead = 80, shoulder = 118, hem = 205, headR = 44, sink = 104 }
local HAND = { rest = { { -178, -196 }, { 178, -196 } }, palm = 24, ease = 0.12 }
local STAR = { r = 13, life = 900, max = 3, speed = { 5, 13 }, dmg = 12, need = 3, drift = 300, float = -34 }
local BREAK = { time = 340, heart = 1.4, head = 0.7, hands = 0.35 }
local LOW = { at = 0.25, need = 2, drift = 200 }
local FALL = { n = { 3, 5 }, warn = 56, fall = 30, hit = { 11, { 80, 5.4, 0.7 } }, burn = { 6, { 70, 4, 0.4 } } }
local SLAM = { hunt = 46, drop = 15, hit = { 14, { 70, 6.2, 0.9 } }, wave = { speed = 5.2, life = 44, hit = { 8, { 60, 4.6, 0.5 } } } }
local SWEEP = { wind = 40, speed = { 7.5, 10 }, hit = { 12, { 40, 6, 0.8 } } }
local CONST = { n = { 5, 6 }, every = 8, warn = 44, fire = 22, hit = { 9, { 75, 5, 0.6 } } }
local WELL = { form = 30, pull = 110, str = 1.15, r = 66, hit = { 12, { 90, 6, 0.8 } }, core = { 3, { 80, 2, 0.1 } } }
local DEVOUR = { time = 130, star = 0.06, pull = 0.7, heal = 18 }
local NOVA = { charge = 84, rings = 2, apart = 26, speed = 4.4, gap = 0.34, hit = { 11, { 70, 6, 0.75 } } }
local COMET = { n = 3, every = 16, flight = 46, grav = 0.32, r = 40, hit = { 10, { 70, 5.2, 0.6 } } }
local PLANET = { wind = 42, r = 26, flight = 24, grav = 0.5, roll = { 5.5, 7.5 }, bounces = { 1, 2 }, hit = { 12, { 45, 6.2, 0.85 } } }
local MOONS = { wind = 36, fly = 80, r = 40, lanes = { -26, -122 }, passes = { 1, 2 }, hit = { 10, { 60, 5.6, 0.7 } } }
local SHOWER = { n = 4 }
local FLARE = { warn = 80, speed = 13, h = 22, hit = { 9, { 30, 5.4, 0.55 } } }
local DIE = { crack = 20, implode = 130, flash = 205, len = 400 }
local HIT = { dmg = 1.3, base = 1.2, growth = 1.7 }
local QUICK = 1.2
-- the arena's own hazards in the fight (frames before the first, between them)
local HZ = { first = 1500, gap = 1500 }
-- THE BEHEADING and the way in (starHeart.js)
local DECAP = { crack = 24, snap = 96, sink = { 160, 250 }, n = 320, grav = 0.34, bounce = 0.42, roll = 2.8 }
local ROLL = { fric = 0.982, maxX = 120 }
local NECK = { dy = -62 }
local MAW = { w = 30, up = 40, down = 26, wait = 600 }
local DIVE_IN = { pull = 46, black = 70, open = 110, n = 140 }
local HEART = { x = 0, y = -122, r = 58, drift = 120, bob = 12, ease = 0.04, rest = 2.1, eye = 2, body = 1.5, ["end"] = 0.25, frenzy = 0.34,
	eyes = { { -40, -34, 8 }, { 38, -38, 8 }, { -54, 2, 7 }, { 52, 8, 7 }, { -24, 40, 6 }, { 24, 42, 6 }, { 0, -60, 6 }, { -12, 62, 4 }, { 62, -16, 5 }, { -62, -22, 5 } } }
local BOLT = { warm = 34, n = { 3, 5 }, every = 7, speed = 4.4, r = 9, life = 190, home = 0.05, hit = { 6, { 60, 3.8, 0.4 } } }
local LASH = { warn = 56, speed = 12, h = 16, ys = { -18, -116 }, hit = { 9, { 35, 5, 0.5 } } }
local PULSE = { squeeze = 48, speed = 4, gap = 0.34, beats = { 1, 2 }, apart = 34, hit = { 9, { 70, 5, 0.55 } } }
local GAZE = { aim = 66, lock = 18, fire = 32, w = 14, tick = 8, hit = { 3, { 70, 3, 0.25 } } }
local GRASP = { warn = 50, up = 22, w = 44, h = 96, hit = { 10, { 85, 5.4, 0.65 } } }
local HSLAM = { rise = 36, fall = 12, rest = 110, back = 40, stun = 1.5, hit = { 12, { 70, 5.6, 0.75 } }, wave = { speed = 5, life = 46, hit = { 7, { 60, 4, 0.45 } } } }
local STORM = { turns = 3, arms = 7, every = 12 }
local FLAT = { rise = 40, start = 50, speed = { 4.2, 7.5 }, beats = 5, base = -12, spike = 104, w = 12, burn = 18, clear = 56, zap = 14, stop = 150, open = 1.6,
	hit = { 9, { 80, 5, 0.5 } }, shock = { 10, { 85, 5.2, 0.6 } } }
local BURST = { crack = 40, gush = 52, rise = { 70, 165 }, out = 172, land = 236, n = 246 }
local MOODS = {
	watch = { top = 1, bot = 1, brow = 0.2, pupil = 1, glow = 0.4, shake = 0 },
	angry = { top = 0.6, bot = 0.85, brow = 1, pupil = 0.55, glow = 0.9, shake = 0.4 },
	charge = { top = 1.3, bot = 1.25, brow = 0.6, pupil = 0.22, glow = 1.4, shake = 1.2 },
	pain = { top = 0.12, bot = 0.18, brow = -0.6, pupil = 1, glow = 0.2, shake = 2.2, tear = 1 },
	dizzy = { top = 0.5, bot = 0.7, brow = -0.5, pupil = 1.2, glow = 0.1, shake = 0, spiral = 1 },
	laugh = { top = 0.9, bot = 0.3, brow = 0.5, pupil = 0.8, glow = 0.7, shake = 1.2, smile = 1 },
	fear = { top = 1.35, bot = 1.3, brow = -1, pupil = 0.3, glow = 0.3, shake = 2.6, tear = 1 },
	mad = { top = 1.15, bot = 0.7, brow = 1.2, pupil = 0.35, glow = 1.1, shake = 1.6 },
}
-- THE STAR KING (starKing.js)
local HEAD = { r = 44, y = -255, slump = 80 }
local CROWN = { rise = 60, reach = 66, grab = 100, up = 250, evil = { 150, 220 }, land = 276, spawn = 296, chaos = 330, n = 392 }
local KING = { slump = 0.6, chest = 1.6, head = 1.8, hands = 0.6, bare = 2.4, charge = 2.6 }
local POWER = { charge = 80, time = 480, dmg = 1.2, fast = 1.2 }
local CBEAM = { aim = 56, lock = 14, fire = 40, w = 16, tick = 8, sweep = 300, hit = { 5, { 70, 4, 0.35 } } }
local CTHROW = { wind = 30, fly = 104, r = 34, reach = 250, low = -28, swing = 72, hit = { 11, { 50, 5.4, 0.65 } } }
local MOLT = { boom = 80, melt = { 96, 380 }, stars = 396, len = 560 }
local CROWN_SZ = 1.35
local CHAOS = { breakEvery = 280, props = { "p2", "ringB", "colL0", "colR1", "p0", "ringA", "colR0", "colL1", "p1" }, every = 170,
	rock = { warn = 54, fall = 15, w = 24, hit = { 7, { 80, 4.6, 0.45 } } }, shoot = { warn = 40, fly = 18, r = 16, hit = { 6, { 45, 4.2, 0.4 } } } }
local QUAKE = { steps = { { 540, "ledgeL" }, { 1080, "ledgeR" }, { 1620, 215 }, { 2400, 180 } }, warn = 110 }
local PROPS = { tele = { -300, -170, { 0xb8801e, 0xe8b440, 0x7a4a10 } }, colL0 = { -300, -230, { 0xe8e4f0, 0xb8b4c8, 0xffffff } }, colL1 = { -360, -150, { 0xe8e4f0, 0xb8b4c8, 0xffffff } },
	colR0 = { 300, -230, { 0xe8e4f0, 0xb8b4c8, 0xffffff } }, colR1 = { 360, -150, { 0xe8e4f0, 0xb8b4c8, 0xffffff } }, ringA = { -250, -140, { 0xb8801e, 0xe8b440 } }, ringB = { 230, -200, { 0xb8801e, 0xe8b440 } },
	p0 = { -318, -196, { 0xd86a4a, 0xffb08a } }, p1 = { 292, -128, { 0x6ac8e8, 0xb8f0ff } }, p2 = { -140, -236, { 0xe8d08a, 0xfff0c0 } } }
local HROLL = { lift = 40, time = 900, accel = 0.15, max = 5.6, hop = 140, hopV = -8, r = 44, edge = 221, rehit = 30, fetch = 30, back = 40, hit = { 8, { 45, 5.2, 0.55 } } }
local LAST = 0.1
-- shared with VesperionDraw
K.C = { BODY = BODY, HAND = HAND, STAR = STAR, HEART = HEART, NOVA = NOVA, PULSE = PULSE, MOONS = MOONS, PLANET = PLANET, FLAT = FLAT, LASH = LASH, GRASP = GRASP, GAZE = GAZE,
	CBEAM = CBEAM, CTHROW = CTHROW, HEAD = HEAD, CROWN_SZ = CROWN_SZ, CHAOS = CHAOS, QUAKE = QUAKE, DIE = DIE, MOLT = MOLT, NECK = NECK, FLARE = FLARE, FALL = FALL, WELL = WELL,
	DIVE_IN = DIVE_IN, BURST = BURST, DECAP = DECAP, CROWN = CROWN, BOLT = BOLT, SLAM = SLAM, HSLAM = HSLAM, COMET = COMET }

local function lerp(a, b, k) return a + (b - a) * k end
local function clamp(v, a, b) return math.max(a, math.min(b, v)) end
local function sign(v) return v > 0 and 1 or (v < 0 and -1 or 0) end
local function hypot(x, y) return math.sqrt(x * x + y * y) end
local function ease(k)
	k = clamp(k, 0, 1)
	return k * k * (3 - 2 * k)
end
local function span(k, a, b) return clamp((k - a) / (b - a), 0, 1) end
--- An angle wrapped into -pi..pi.
local function wrap(a)
	while a > math.pi do a -= math.pi * 2 end
	while a < -math.pi do a += math.pi * 2 end
	return a
end
--- A little seeded random (the same every time).
local function seeded(seed)
	return function()
		seed = (seed * 1664525 + 1013904223) % 4294967296
		return seed / 4294967296
	end
end
local function first(list, fn)
	for _, q in list do
		if fn(q) then return q end
	end
	return nil
end
local function filter(list, fn)
	local out = {}
	for _, q in list do
		if fn(q) then table.insert(out, q) end
	end
	return out
end

function K.init(B)
	B.mt = 0
	B.v = { x = 0, slump = 0, mouth = 0, eye = 1, corona = 1, vis = 1, shell = 1, scale = 1, shake = 0, sink = 0, evil = 0 }
	B.melt, B.pool, B.lava, B.crownK, B.headSpin = 0, 0, 0, 0, 0
	B.hands = {}
	for i, r in HAND.rest do
		local side = i == 1 and -1 or 1
		B.hands[i] = { x = r[1], y = r[2], tx = r[1], ty = r[2], a = side * 0.25, ta = side * 0.25, fist = 0, tf = 0, glow = 0, side = side, fast = 0 }
	end
	B.stars, B.meteors, B.waves, B.rings, B.comets = {}, {}, {}, {}, {}
	B.flare, B.well, B.cons, B.nova, B.ball, B.moons = nil, nil, nil, nil, nil, nil
	B.cracks, B.brk, B.ecl, B.count, B.sinceStar, B.lastStar, B.hinted, B.noFx = 0, 0, 0, 0, 0, 0, 0, -999
	B.freed, B.links, B.devouring, B.low, B.whiteT = {}, nil, false, false, 0
	B.headless, B.inside, B.crowned, B.headFall, B.headGone = nil, false, false, nil, false
	B.bolts, B.lashes, B.vrings, B.grasps, B.hwaves, B.gaze = {}, {}, {}, {}, {}, nil
	B.heartS, B.flatS, B.mawBig, B.neckT, B.neckCrack = nil, nil, 0, 0, 0
	B.ruin, B.debris, B.fcracks, B.crumble, B.cstreaks, B.chaosHz, B.chaos, B.chaosT = {}, {}, {}, nil, {}, {}, 0, 0
	B.powered, B.charging, B.crownGlow, B.crownOff, B.flyCrown, B.cbeam, B.kingN, B.kWas, B.kingLast, B.rolling = 0, false, 0, false, nil, nil, 0, false, false, false
	B.boomFx, B.newStar, B.spinV = nil, nil, 0
	B.hzNext, B.hzA, B.hzLast = HZ.first, nil, nil
	B.cut = nil
	B.firstStar = false
end

--- His hits: harder than the base (HIT; harder still while THE STAR KING is powered up).
local function kingDmg(B) return B.powered > 0 and POWER.dmg or 1 end
local function kingSpeed(B) return B.powered > 0 and POWER.fast or 1 end
local function bhit(B, id, x1, y1, x2, y2, hit, more)
	local kb = hit[2]
	B:bhit(id, x1, y1, x2, y2, hit[1] * HIT.dmg * (B.crowned and kingDmg(B) or 1), { kb[1], kb[2] * HIT.base, kb[3] * HIT.growth }, more)
end
--- His wind-ups and pauses: quicker than the base (QUICK; quicker still while powered up).
local function sp(B, n)
	return B:sp(n / QUICK / (B.crowned and kingSpeed(B) or 1))
end
local function living(B)
	return filter(B.m.fighters, function(f) return f.alive and f.state ~= "respawn" end)
end
local function platforms(B) return B.m.stage.platforms end
--- Where his body is: the heart, the head, the shoulders - lower and forward as he slumps.
local function joints(B)
	local v = B.v
	local k = v.slump
	local bob = math.sin(B.mt * 0.03) * 5 * (1 - k)
	local sh = 0 -- (the shake is drawn by the screens; the sim keeps him steady)
	local heart = { x = v.x + sh, y = BODY.heart + BODY.slumpHeart * k + bob + (v.sink or 0) * BODY.sink }
	local head = B.headFall and { x = B.headFall.x, y = B.headFall.y } or { x = v.x, y = BODY.head + BODY.slumpHead * k + bob * 1.2 + math.sin(B.mt * 0.03 + 0.6) * 2 }
	return { heart = heart, head = head, shL = { x = heart.x - BODY.shoulder, y = heart.y - 46 + k * 18 }, shR = { x = heart.x + BODY.shoulder, y = heart.y - 46 + k * 18 }, mouth = { x = head.x, y = head.y + 20 } }
end
K.joints = joints
local function need(B) return B.low and LOW.need or STAR.need end

--- What the camera, the explosions and the CPU go for: his heart (or, inside him, THE CORRUPTED HEART).
function K.core(B)
	if B.inside and B.heartS then return { x = B.heartS.x, y = B.heartS.y } end
	return joints(B).heart
end

--------------------------------------------------------------------------- hands
local function stepHands(B)
	for _, h in B.hands do
		local e = (h.fast and h.fast > 0) and h.fast or HAND.ease
		h.x += (h.tx - h.x) * e
		h.y += (h.ty - h.y) * e
		h.a += (h.ta - h.a) * 0.15
		h.fist += (h.tf - h.fist) * 0.2
		h.glow *= 0.94
	end
end
local function restHands(B, bob)
	if bob == nil then bob = true end
	for i, h in B.hands do
		h.tx = HAND.rest[i][1] + (bob and math.sin(B.mt * 0.025 + (i - 1) * 2) * 8 or 0)
		h.ty = HAND.rest[i][2] + (bob and math.sin(B.mt * 0.035 + (i - 1)) * 10 or 0)
		h.ta, h.tf, h.fast = h.side * 0.25, 0.2, 0
	end
end
--- His hands drop lifeless to the floor either side (at once, or eased).
local function limpHands(B, now)
	for _, h in B.hands do
		h.tx, h.ty, h.ta, h.tf, h.fast, h.glow = h.side * 238, -18, h.side * 1.5, 0.55, 0.06, 0
		if now then h.x, h.y, h.a, h.fist = h.tx, h.ty, h.ta, h.tf end
	end
end

--------------------------------------------------------------------------- where he can be hurt
local heartHurt, kingHurt -- (below)
function K.hurt(B)
	if B.cut then return {} end
	if B.crowned then return kingHurt(B) end
	if B.headless then return heartHurt(B) end
	local j = joints(B)
	local o = B.brk > 0
	local out = {
		{ x1 = j.heart.x - 40, y1 = j.heart.y - 40, x2 = j.heart.x + 40, y2 = j.heart.y + 40, mult = o and BREAK.heart or 0, heart = true },
		{ x1 = j.head.x - 42, y1 = j.head.y - 42, x2 = j.head.x + 42, y2 = j.head.y + 40, mult = o and BREAK.head or 0 },
	}
	for _, h in B.hands do table.insert(out, { x1 = h.x - 28, y1 = h.y - 30, x2 = h.x + 28, y2 = h.y + 28, mult = o and BREAK.hands or 0 }) end
	return out
end
--- A hit on him through THE EVENT HORIZON: it vanishes into the void - and now and then a reminder of what to do.
function K.onArmor(B, x, y)
	if B.mt - B.noFx < 80 then return end
	B.noFx = B.mt
	local tip = B.hinted % 3 == 0
	B.hinted += 1
	B:say(x, y + 50, tip and "HIT THE STARS INTO HIS HEART!" or "THE VOID DRINKS IT", tip and 0xffe070 or 0xb8a8e8)
	B:puff(x, y, 0x9a7aff, 8)
end
local heartHurtFx, kingHurtFx -- (below)
--- A real hit: he flinches.
function K.onHurt(B, r)
	B.v.shake = 4
	if B.inside then heartHurtFx(B, r) end
	if B.crowned then kingHurtFx(B, r) end
end

--------------------------------------------------------------------------- his pattern
local heartPattern, kingPattern -- (below)
function K.pattern(B, phase)
	if B.inside then return heartPattern(B) end
	if B.crowned then return kingPattern(B) end
	local loose = #filter(B.stars, function(s) return s.st == "free" end)
	if loose == 0 and B.sinceStar >= 2 then return { "starfall" } end
	if loose > 0 and B.count % 3 == 2 then return { "devour" } end
	if phase == 1 then return { "starfall", "slam", "sweep", "constellation", "well", "planet", "moons" } end
	return { "starfall", "slam", "sweep", "constellation", "well", "planet", "moons", "supernova", "comet", "slam" }
end
--- Counts his attacks (for DEVOUR) and how long since he last gave the sky a star.
local function tally(B, gives)
	B.count += 1
	B.sinceStar = gives and 0 or B.sinceStar + 1
end
for name, gives in { starfall = true, slam = false, sweep = false, constellation = true, well = false, planet = false, moons = false, devour = false, supernova = false, comet = true } do
	K["start_" .. name] = function(B) tally(B, gives) end
end

--- At rest: he hovers, his hands drift.
function K.idle(B)
	if B.brk > 0 or B.headless then return end
	if not B.crowned or not B.rolling then restHands(B) end
	B.v.mouth *= 0.9
end

--------------------------------------------------------------------------- the stars (his weakness)
--- A loose star at (x, y): it drifts to its floating height and waits to be hit. fall = it streaks down from the sky first.
local function addStar(B, x, y, fall)
	if B.headless or B.crowned then return end
	if #filter(B.stars, function(s) return s.st ~= "shot" end) >= STAR.max then return end
	B.uidV = (B.uidV or 0) + 1
	local s = { x = clamp(x, -245, 245), y = y, st = fall and "fall" or "free", t = 0, life = STAR.life, vx = 0, vy = 0, trail = {}, id = B.uidV }
	table.insert(B.stars, s)
	B.lastStar = B.mt
	if not B.firstStar then
		B.firstStar = true
		B:say(s.x, math.min(-20, s.y) + 40, "A STAR! HIT IT!", 0xffe070)
	end
end
--- A player's hit sends a loose star flying home into his heart.
local function strikeStar(B, s, o)
	local h = joints(B).heart
	local d = hypot(h.x - s.x, h.y - s.y)
	if d == 0 then d = 1 end
	s.st, s.t, s.owner = "shot", 0, o
	s.vx = (h.x - s.x) / d * STAR.speed[1] + (B:rand() - 0.5) * 3
	s.vy = (h.y - s.y) / d * STAR.speed[1] - 3
	if o.hitstop < 4 then o.hitstop = 4 end
	B:sfx("ding")
	B:puff(s.x, s.y, 0xfff0b0, 8)
end
--- THE EVENT HORIZON SHATTERS: he roars and slumps forward over the floor, wide open.
local function shatter(B)
	local h = joints(B).heart
	B.brk, B.cracks, B.atk, B.wait = BREAK.time, 0, nil, BREAK.time + 30
	B.rings, B.cons, B.well, B.nova, B.comets = {}, nil, nil, nil, {}
	if B.ball then B.ball.st = "home" end
	B.moons = nil
	B.m:event({ k = "bossRage", s = "THE EVENT HORIZON SHATTERS!" })
	B:sfx("glass")
	B:sfx("roar")
	B:sfx("bighit")
	B:shake(16)
	B:puff(h.x, h.y, 0x9a7aff, 20)
	B:puff(h.x, h.y, 0xe0d4ff, 16)
end
--- A star reaches his heart: it hurts him (double while broken) and cracks THE EVENT HORIZON; enough cracks shatter it.
local function starHome(B, s)
	if B.dying > 0 then return end
	local o = s.owner
	local open = B.brk > 0
	local d = math.round(STAR.dmg * (o and (o.storyDmg or 1) or 1) * (open and 2 or 1))
	local h = joints(B).heart
	B.hp = math.max(0, B.hp - d)
	B.flash, B.v.shake = 8, 6
	if o then o.stats.damageDealt += d end
	B:sfx("bighit")
	B:sfx("glass")
	B:shake(8)
	B:puff(h.x, h.y, 0xfff0b0, 12)
	B:puff(h.x, h.y, 0xffd040, 10)
	B.m:event({ k = "spark", x = h.x, y = h.y, s = 1.4, dmg = d })
	if not open then
		B.cracks += 1
		B:say(h.x, h.y + 20, B.cracks >= need(B) and "SHATTER!" or ("CRACK! " .. B.cracks .. " / " .. need(B)), 0xffe070)
		if B.cracks >= need(B) and B.hp > 0 then shatter(B) end
	else
		B:say(h.x, h.y + 20, "DIRECT HIT!", 0xffe070)
	end
	if B.hp <= 0 then B:startDeath() end
end
--- He swallows a star: it heals him and mends a crack.
local function eatStar(B, s)
	s.dead = true
	B.hp = math.min(B.max, B.hp + DEVOUR.heal)
	B.cracks = math.max(0, B.cracks - 1)
	B:sfx("laugh")
	B:say(s.x, s.y + 50, ({ "DELICIOUS.", "MINE.", "ANOTHER LIGHT GOES OUT." })[math.floor(B:rand() * 3) + 1], 0xc8a8ff)
end
--- The loose stars bob and fade; struck ones home in on his heart; DEVOUR pulls loose ones to his maw.
local function stepStars(B)
	local j = joints(B)
	for _, s in B.stars do
		s.t += 1
		if s.st == "fall" then
			s.vy = math.min(7, s.vy + 0.25)
			s.y += s.vy
			s.x += math.sin(s.t * 0.05) * 0.6
			table.insert(s.trail, { s.x, s.y })
			if s.y >= STAR.float then
				s.y, s.st, s.t = STAR.float, "free", 0
				B:sfx("ding")
			end
		elseif s.st == "free" then
			s.life -= 1
			if B.devouring then
				local dx, dy = j.mouth.x - s.x, j.mouth.y - s.y
				local d = hypot(dx, dy)
				if d == 0 then d = 1 end
				s.vx = (s.vx + dx / d * DEVOUR.star) * 0.97
				s.vy = (s.vy + dy / d * DEVOUR.star) * 0.97
				s.x += s.vx
				s.y += s.vy
				table.insert(s.trail, { s.x, s.y })
				if d < 22 then eatStar(B, s) end
			else
				s.vx, s.vy = 0, 0
				s.y += (STAR.float + math.sin(s.t * 0.06 + s.id) * 5 - s.y) * 0.1
				if #s.trail > 0 then table.remove(s.trail, 1) end
			end
			if s.life <= 0 then
				s.dead = true
				B:puff(s.x, s.y, 0xffe070, 6)
			end
		elseif s.st == "shot" then
			local dx, dy = j.heart.x - s.x, j.heart.y - s.y
			local d = hypot(dx, dy)
			if d == 0 then d = 1 end
			local spd = math.min(STAR.speed[2], STAR.speed[1] + s.t * 0.35)
			s.vx = lerp(s.vx, dx / d * spd, 0.16)
			s.vy = lerp(s.vy, dy / d * spd, 0.16)
			s.x += s.vx
			s.y += s.vy
			table.insert(s.trail, { s.x, s.y })
			if d < 26 then
				s.dead = true
				starHome(B, s)
			end
		end
		if #s.trail > 12 then table.remove(s.trail, 1) end
	end
	B.stars = filter(B.stars, function(s) return not s.dead end)
	-- a FALLING STAR when the sky is out of them (so there's always a way to hurt him)
	if B.dying == 0 and not B.m.over and B.brk == 0 and not B.headless and #B.stars == 0 and B.mt - B.lastStar > (B.low and LOW.drift or STAR.drift) then
		local tg = B:nearest(0)
		addStar(B, clamp((tg and tg.x or 0) + (B:rand() - 0.5) * 260, -230, 230), -420, true)
		B:sfx("summon")
	end
end

--------------------------------------------------------------------------- his attacks
--- A meteor onto x: a mark glows for FALL.warn frames (after `delay`), then it streaks down. star = it leaves a star.
local function meteor(B, x, delay, star)
	table.insert(B.meteors, { tx = clamp(x, -250, 250), t = -delay, star = star, id = B:sid("vm"), side = B:rand() < 0.5 and -1 or 1, x = 0, y = -440 })
end
local function stepMeteors(B)
	local warn = sp(B, FALL.warn)
	local keep = {}
	for _, m in B.meteors do
		m.t += 1
		local f = m.t - warn
		if f >= 0 and f < FALL.fall then
			local k = f / FALL.fall
			m.x, m.y = m.tx + m.side * 150 * (1 - k), -440 * (1 - k)
			bhit(B, m.id .. "f", m.x - 14, m.y - 14, m.x + 14, m.y + 14, FALL.burn)
			if f == 0 then B:sfx("whoosh") end
		end
		if f == FALL.fall then
			B:sfx("bighit")
			B:shake(6)
			B:puff(m.tx, -4, 0xffb040, 12)
			if m.star then addStar(B, m.tx, -10) end
		end
		if f >= FALL.fall and f < FALL.fall + 6 then bhit(B, m.id, m.tx - 30, -56, m.tx + 30, 0, FALL.hit, { radial = true }) end
		if f <= FALL.fall + 14 then table.insert(keep, m) end
	end
	B.meteors = keep
end
--- STARFALL: marks glow on the floor, then meteors crash onto them; one of them leaves a star behind.
function K.atk_starfall(B, a)
	if a.t == 1 then
		local n = FALL.n[B.phase] + (B.low and 1 or 0)
		local xs = {}
		for _, f in living(B) do table.insert(xs, f.x) end
		while #xs < n do table.insert(xs, (B:rand() * 2 - 1) * 240) end
		local star = math.floor(B:rand() * n)
		for i = 1, n do meteor(B, xs[i], (i - 1) * 9, i - 1 == star) end
		for _, h in B.hands do h.ty, h.ta, h.tf, h.glow = -230, h.side * 0.6, 0, 1 end
		B:sfx("rumble")
		B.v.mouth = 0.3
	end
	return a.t > 20 and #B.meteors == 0
end
--- GALACTIC SLAM: a fist hunts you from above, then drops; shockwaves run both ways along the floor (TOTAL ECLIPSE: both fists).
function K.atk_slam(B, a)
	if a.t == 1 then
		local tg = B:nearest(0)
		a.n, a.k, a.s, a.hi = B.phase == 2 and 2 or 1, 0, 0, (tg and tg.x > 0) and 1 or 0
	end
	local tg = B:nearest(0)
	local h = B.hands[((a.hi + a.k) % 2) + 1]
	local hunt, t = sp(B, SLAM.hunt), a.t - a.s
	for _, o in B.hands do
		if o ~= h then o.tx, o.ty, o.tf, o.ta = o.side * 170, -170, 0.3, o.side * 0.3 end
	end
	if t < hunt then
		h.tx, h.ty, h.tf, h.ta, h.glow, h.fast = clamp(tg and tg.x or 0, -235, 235), -235, 1, math.pi, t / hunt, 0.14
		return false
	end
	if not a.hit then
		h.fast, h.tx = 0, h.x
		h.y = math.min(-30, h.y + SLAM.drop)
		h.ty = h.y
		bhit(B, "vs" .. a.id .. a.k, h.x - 34, h.y - 34, h.x + 34, h.y + 30, SLAM.hit, { radial = true })
		if h.y > -31 then
			a.hit = a.t
			B:sfx("bighit")
			B:shake(10)
			for _, d in { -1, 1 } do table.insert(B.waves, { x = h.x + d * 30, dir = d, t = 0, id = B:sid("wave") }) end
			B:puff(h.x, -2, 0xd2d6ea, 12)
		end
		return false
	end
	if a.t - a.hit > 26 then
		a.k += 1
		if a.k < a.n then
			a.hit, a.s = nil, a.t
			return false
		end
		return true
	end
	return false
end
local function stepWaves(B, list, W)
	local keep = {}
	for _, w in list do
		w.t += 1
		w.x += w.dir * W.speed
		bhit(B, w.id, w.x - 12, -20, w.x + 12, 0, W.hit, { dirX = w.dir })
		if w.t < W.life and math.abs(w.x) < 270 then table.insert(keep, w) end
	end
	return keep
end
--- PALM SWEEP: a hand goes low at one end of the floor, palm out, then sweeps right across it - jump it.
function K.atk_sweep(B, a)
	local wind = sp(B, SWEEP.wind)
	if a.t == 1 then
		local tg = B:nearest(0)
		a.s = (tg and tg.x > 0) and -1 or 1
		a.h = B.hands[a.s > 0 and 2 or 1]
	end
	local h = a.h
	for _, o in B.hands do
		if o ~= h then o.tx, o.ty, o.tf = o.side * 120, -200, 0.5 end
	end
	if a.t < wind then
		h.tx, h.ty, h.ta, h.tf, h.glow, h.fast = a.s * 300, -28, -a.s * math.pi / 2 * h.side, 0, a.t / wind, 0.16
		if a.t == wind - 10 then B:sfx("whoosh") end
		return false
	end
	h.fast = 0
	h.x -= a.s * SWEEP.speed[B.phase]
	h.tx, h.ty = h.x, -28
	bhit(B, "sw" .. a.id, h.x - 34, -66, h.x + 34, 0, SWEEP.hit, { dirX = -a.s })
	return math.abs(h.x) > 300 and sign(h.x) == -a.s
end
--- CONSTELLATION: stars light up across the arena one by one, gold lines join them - then the lines become beams.
function K.atk_constellation(B, a)
	local n, warn = CONST.n[B.phase], sp(B, CONST.warn)
	local W = n * CONST.every + warn
	if a.t == 1 then
		local tg = B:nearest(0)
		local pts = {}
		for i = 0, n - 1 do table.insert(pts, { x = lerp(-235, 235, (i + 0.5) / n) + (B:rand() - 0.5) * 50, y = -40 - B:rand() * 160 }) end
		if tg then pts[math.floor(B:rand() * n) + 1] = { x = clamp(tg.x, -235, 235), y = math.max(-200, tg.y - 30) } end
		for i = #pts, 2, -1 do
			local j = math.floor(B:rand() * i) + 1
			pts[i], pts[j] = pts[j], pts[i]
		end
		B.cons = { pts = pts, t = 0, n = n }
		for _, h in B.hands do h.ty, h.tf, h.ta, h.glow = -260, 0, h.side * 0.9, 1 end
	end
	local C2 = B.cons
	if not C2 then return true end
	C2.t, C2.W = a.t, W
	if a.t <= n * CONST.every and a.t % CONST.every == 0 then B:sfx("ding") end
	if a.t == W then
		B:sfx("laser")
		B:shake(4)
	end
	if a.t >= W and a.t < W + CONST.fire then
		for i = 1, #C2.pts - 1 do
			local p, q = C2.pts[i], C2.pts[i + 1]
			local L = hypot(q.x - p.x, q.y - p.y)
			local steps = math.ceil(L / 16)
			for k = 0, steps do
				local x, y = lerp(p.x, q.x, k / steps), lerp(p.y, q.y, k / steps)
				bhit(B, "cn" .. a.id .. "-" .. i, x - 9, y - 9, x + 9, y + 9, CONST.hit, { radial = true })
			end
		end
	end
	if a.t == W + CONST.fire then
		local last = C2.pts[#C2.pts]
		addStar(B, last.x, last.y)
	end
	if a.t > W + CONST.fire + 12 then
		B.cons = nil
		return true
	end
	return false
end
--- GRAVITY WELL: his hand opens a little black hole near you; it pulls everyone in, nibbling at the core, then bursts.
function K.atk_well(B, a)
	local form = sp(B, WELL.form)
	if a.t == 1 then
		local tg = B:nearest(0)
		B.well = { x = clamp((tg and tg.x or 0) + (B:rand() - 0.5) * 120, -220, 220), y = -46, k = 0 }
		a.h = B.hands[B.well.x > 0 and 2 or 1]
		B:sfx("summon")
	end
	local W = B.well
	if not W then return true end
	a.h.tx, a.h.ty, a.h.ta, a.h.tf, a.h.glow = W.x, -190, math.pi, 0, 1
	W.k = math.min(1, a.t / form)
	if a.t > form and a.t < form + WELL.pull then
		for _, f in living(B) do
			local dx, dy = W.x - f.x, W.y - (f.y - 20)
			local d = hypot(dx, dy)
			if d < 300 and d > 6 then
				f.x += dx / d * WELL.str * (1 - d / 360)
				if not f.grounded then f.y += dy / d * WELL.str * 0.5 end
			end
		end
		if a.t % 20 == 0 then bhit(B, "wc" .. a.id .. a.t, W.x - 16, W.y - 16, W.x + 16, W.y + 16, WELL.core) end
		if a.t % 30 == 0 then B:sfx("rumble") end
	end
	if a.t == form + WELL.pull then
		B:sfx("bighit")
		B:sfx("glass")
		B:shake(8)
		B:puff(W.x, W.y, 0xe0d4ff, 12)
	end
	if a.t >= form + WELL.pull and a.t < form + WELL.pull + 6 then bhit(B, "wb" .. a.id, W.x - WELL.r, W.y - WELL.r, W.x + WELL.r, W.y + WELL.r, WELL.hit, { radial = true }) end
	if a.t > form + WELL.pull + 20 then
		B.well = nil
		return true
	end
	return false
end
--- DEVOUR: his maw opens and he breathes in - loose stars drift toward it (hit them first!), you're pulled toward him.
function K.atk_devour(B, a)
	for _, h in B.hands do h.tx, h.ty, h.ta, h.tf = h.side * 90, -280, h.side * 0.5, 0 end
	if a.t == 1 then
		B:sfx("roar")
		B:say(0, -230, "HE HUNGERS...", 0xc8a8ff)
	end
	B.v.mouth = math.min(1, a.t / 20)
	B.devouring = a.t > 20 and a.t < DEVOUR.time
	if B.devouring then
		for _, f in living(B) do
			if math.abs(f.x) > 8 then f.x -= sign(f.x) * DEVOUR.pull end
		end
		if a.t % 24 == 0 then B:sfx("whoosh") end
	end
	if a.t >= DEVOUR.time then
		B.devouring = false
		B.v.mouth = math.max(0, 1 - (a.t - DEVOUR.time) / 16)
	end
	if a.t > 30 and not first(B.stars, function(s) return s.st == "free" end) then
		B.devouring = false
		return true
	end
	return a.t > DEVOUR.time + 16
end
--- SUPERNOVA (TOTAL ECLIPSE): a sun swells between his hands, then bursts into rings of fire with gaps in them.
function K.atk_supernova(B, a)
	local charge = sp(B, NOVA.charge)
	local j = joints(B)
	local c = { x = j.heart.x, y = j.heart.y - 10 }
	if a.t == 1 then
		B.nova = { x = c.x, y = c.y, k = 0 }
		B:sfx("flame")
		B:say(c.x, c.y - 40, "SUPERNOVA", 0xffb040)
	end
	for _, h in B.hands do h.tx, h.ty, h.ta, h.tf, h.glow = c.x + h.side * 54, c.y, -h.side * math.pi / 2, 0, 1 end
	if B.nova then B.nova.k = math.min(1, a.t / charge) end
	if a.t < charge and a.t % 20 == 0 then B:sfx("rumble") end
	for i = 0, NOVA.rings - 1 do
		if a.t == charge + i * NOVA.apart then
			local gaps = { math.atan2(160, (B:rand() * 2 - 1) * 240), math.atan2(160, (B:rand() * 2 - 1) * 240) } -- (each gap points down at a spot on the floor)
			table.insert(B.rings, { x = c.x, y = c.y, r = 20, gaps = gaps, id = B:sid("nova") })
			B:sfx("bighit")
			B:shake(10)
		end
	end
	if a.t == charge then B.nova = nil end
	return a.t > charge + NOVA.apart * NOVA.rings + 10
end
--- Rings growing outward (SUPERNOVA's fire, HEARTBEAT's dark force): hitting everywhere on the ring but its gaps.
local function stepRingList(B, list, speed, gap, hit)
	for _, R in list do
		R.r += speed
		local n = math.ceil(R.r * math.pi * 2 / 18)
		for i = 0, n - 1 do
			local q = i / n * math.pi * 2
			local x, y = R.x + math.cos(q) * R.r, R.y + math.sin(q) * R.r
			local inGap = false
			for _, g in R.gaps do
				if math.abs(wrap(q - g)) < gap then inGap = true end
			end
			if not (y > 6 or y < -380 or math.abs(x) > 300 or inGap) then bhit(B, R.id, x - 10, y - 10, x + 10, y + 10, hit, { radial = true }) end
		end
	end
	return filter(list, function(R) return R.r < 560 end)
end
--- COMET (TOTAL ECLIPSE): his maw spits comets that arc onto you and burst; the last one leaves a star.
function K.atk_comet(B, a)
	local every = sp(B, COMET.every)
	B.v.mouth = a.t < COMET.n * every + 10 and math.min(1, a.t / 12) or B.v.mouth * 0.85
	if a.t >= 14 and (a.t - 14) % every == 0 and (a.t - 14) / every < COMET.n then
		local j = joints(B)
		local tg = B:nearest(0)
		local T = COMET.flight
		local tx = clamp((tg and tg.x or 0) + (B:rand() - 0.5) * 90, -250, 250)
		local x0, y0 = j.mouth.x, j.mouth.y
		table.insert(B.comets, { x = x0, y = y0, vx = (tx - x0) / T, vy = (0 - y0 - 0.5 * COMET.grav * T * T) / T, id = B:sid("comet"), star = (a.t - 14) / every == COMET.n - 1, trail = {} })
		B:sfx("flame")
	end
	return a.t > 14 + COMET.n * every + 30 and #B.comets == 0
end
local function stepComets(B)
	local keep = {}
	for _, c in B.comets do
		c.vy += COMET.grav
		c.x += c.vx
		c.y += c.vy
		table.insert(c.trail, { c.x, c.y })
		if #c.trail > 10 then table.remove(c.trail, 1) end
		bhit(B, c.id, c.x - 12, c.y - 12, c.x + 12, c.y + 12, COMET.hit, { dirX = sign(c.vx) ~= 0 and sign(c.vx) or 1 })
		local dead = false
		if c.y >= -4 then
			dead = true
			B:sfx("bighit")
			B:shake(5)
			bhit(B, c.id .. "b", c.x - COMET.r, -COMET.r * 1.2, c.x + COMET.r, 0, COMET.hit, { radial = true })
			B:puff(c.x, -4, 0xff7a20, 10)
			if c.star then addStar(B, c.x, -10) end
		end
		if not dead and c.y < 400 then table.insert(keep, c) end
	end
	B.comets = keep
end
--- PLANET TOSS: he plucks the ringed planet out of his orbit, it swells in his palm, he hurls it - it rolls across the floor.
function K.atk_planet(B, a)
	local j = joints(B)
	local wind = sp(B, PLANET.wind)
	if a.t == 1 then
		local tg = B:nearest(0)
		a.h = B.hands[(tg and tg.x > 0) and 2 or 1]
		B.planetOut = true
		B.ball = { x = j.head.x + a.h.side * 80, y = j.head.y - 10, r = 9, vx = 0, vy = 0, st = "hold", spin = 0, bounce = 0, id = B:sid("planet"), dir = 1 }
		B:sfx("summon")
	end
	local b, h = B.ball, a.h
	if b and b.st == "hold" then
		local k = math.min(1, a.t / wind)
		h.tx, h.ty, h.ta, h.tf, h.glow = j.head.x + h.side * (90 + 20 * k), j.head.y - 30 + 50 * k, h.side * (0.6 + k * 1.2), 0.55, k
		b.x, b.y, b.r = lerp(b.x, h.x, 0.25), lerp(b.y, h.y - 26, 0.25), lerp(9, PLANET.r, k)
		b.spin += 0.05
		if a.t % 12 == 0 then B:sfx("rumble") end
		if a.t >= wind then -- the throw: an arc down onto your spot
			local tg = B:nearest(0)
			local tx, T = clamp(tg and tg.x or 0, -225, 225), PLANET.flight
			b.st = "fly"
			b.vx = (tx - b.x) / T
			b.vy = (-b.r - b.y - 0.5 * PLANET.grav * T * T) / T
			b.dir = sign(tx - b.x)
			if b.dir == 0 then b.dir = B:rand() < 0.5 and -1 or 1 end
			h.tx, h.ty, h.tf = h.x + b.dir * 60, h.y + 70, 0
			B:sfx("whoosh")
		end
	end
	return a.t > 10 and not B.ball
end
local function stepBall(B)
	local b = B.ball
	if not b then return end
	local j = joints(B)
	local ph = B.phase == 2 and 2 or 1
	local roll = PLANET.roll[ph]
	if b.st == "fly" then
		b.vy += PLANET.grav
		b.x += b.vx
		b.y += b.vy
		b.spin += b.vx * 0.05
		if b.y >= -b.r then
			b.y, b.st = -b.r, "roll"
			B:sfx("bighit")
			B:shake(9)
			B:puff(b.x, -3, 0xd2d6ea, 10)
		end
	elseif b.st == "roll" then
		b.x += b.dir * roll
		b.spin += b.dir * roll / b.r
		if B.mt % 18 == 0 then B:sfx("rumble") end
		if math.abs(b.x) > math.min(262, platforms(B)[1].x2 - 3) - b.r and sign(b.x) == b.dir then
			if b.bounce < PLANET.bounces[ph] then
				b.bounce += 1
				b.dir = -b.dir
				b.id = B:sid("planet")
				B:sfx("clang")
				B:shake(6)
			else
				b.st = "home"
				B:sfx("summon")
			end
		end
	elseif b.st == "home" then -- back up into his orbit, shrinking
		b.x, b.y, b.r = lerp(b.x, j.head.x + 80, 0.06), lerp(b.y, j.head.y - 10, 0.06), lerp(b.r, 9, 0.06)
		b.spin += 0.05
		if hypot(b.x - j.head.x - 80, b.y - j.head.y + 10) < 8 then
			B.ball, B.planetOut = nil, false
			return
		end
	end
	if b.st == "fly" or b.st == "roll" then
		local dx = b.st == "roll" and b.dir or (sign(b.vx) ~= 0 and sign(b.vx) or 1)
		bhit(B, b.id, b.x - b.r, b.y - b.r, b.x + b.r, b.y + b.r, PLANET.hit, { dirX = dx })
	end
end
--- CRESCENT BLADES: he tears the crescent moons off his shoulders and throws them like boomerangs - floor and ledge height.
function K.atk_moons(B, a)
	local wind = sp(B, MOONS.wind)
	if a.t == 1 then
		a.pass, a.next = 0, wind
		B:sfx("rumble")
	end
	if not B.moons and a.t < a.next then
		B.v.shake = 2 + 3 * (a.t / wind)
		for _, h in B.hands do h.tx, h.ty, h.tf, h.ta = h.side * 150, -150, 0.8, -h.side * 0.4 end
	end
	if not B.moons and a.t >= a.next then
		if a.pass >= MOONS.passes[B.phase] then return true end
		local j = joints(B)
		local swap = a.pass % 2 == 1
		B.moons = {}
		for _, side in { -1, 1 } do
			local sh = side < 0 and j.shL or j.shR
			table.insert(B.moons, { side = side, x = sh.x, y = sh.y, a = 0, t = 0, lane = MOONS.lanes[((side < 0) ~= swap) and 1 or 2], id = B:sid("moon"), trail = {} })
		end
		a.pass += 1
		a.next = a.t + MOONS.fly + 24
		B:sfx("slash")
		B:sfx("whoosh")
		B:shake(5)
		for _, h in B.hands do h.tx, h.ty, h.tf = h.side * -60, -120, 0 end
	end
	return false
end
local function stepMoons(B)
	if not B.moons then return end
	local j = joints(B)
	local all = true
	for _, m in B.moons do
		m.t += 1
		local u = m.t / MOONS.fly
		local sh = m.side < 0 and j.shL or j.shR
		m.x = lerp(sh.x, -m.side * 285, math.sin(math.pi * math.min(1, u)))
		m.y = u < 0.18 and lerp(sh.y, m.lane, u / 0.18) or (u > 0.82 and lerp(m.lane, sh.y, (u - 0.82) / 0.18) or m.lane)
		m.a += 0.32 * -m.side
		table.insert(m.trail, { m.x, m.y })
		if #m.trail > 8 then table.remove(m.trail, 1) end
		if u > 0.08 and u < 0.92 then
			local dx = sign(math.cos(math.pi * u)) * -m.side
			bhit(B, m.id, m.x - 28, m.y - 16, m.x + 28, m.y + 16, MOONS.hit, { dirX = dx ~= 0 and dx or 1 })
		end
		if m.t % 14 == 0 then B:sfx("whoosh") end
		if u >= 1 then m.dead = true end
		if not m.dead then all = false end
	end
	if all then
		B.moons = nil
		B:sfx("clang")
		B:shake(4)
	end
end

--------------------------------------------------------------------------- the arena's hazards (outside, first half)
--- METEOR SHOWER (meteors on marks) and SOLAR FLARE (a beam sweeps across at a marked height).
local function stepHazards(B)
	if B.headless or B.crowned or B.inside then return end
	if not B.hzA then
		B.hzNext -= 1
		if B.hzNext > 0 then return end
		local kind = B.hzLast == "meteor" and "flare" or (B.hzLast == "flare" and "meteor" or (B:rand() < 0.5 and "meteor" or "flare"))
		B.hzLast = kind
		B.hzA = { kind = kind, t = 0, id = B:sid("hz") }
		B:sfx("warn")
		if kind == "meteor" then
			B.m:event({ k = "bossRage", s = "METEOR SHOWER!" })
			for i = 0, SHOWER.n - 1 do meteor(B, (B:rand() * 2 - 1) * 245, 30 + i * 14, i == 0) end
		else
			B.m:event({ k = "bossRage", s = "SOLAR FLARE!" })
			B.flare = { s = B:rand() < 0.5 and -1 or 1, y = B:rand() < 0.5 and -24 or -122, x = 0, t = 0, id = "fl" .. B.hzA.id }
		end
	end
	local h = B.hzA
	h.t += 1
	local done = false
	if h.kind == "meteor" then
		done = h.t > 40 and #B.meteors == 0
	else
		local F = B.flare
		if not F then
			done = true
		else
			F.t = h.t
			if h.t >= FLARE.warn then
				if h.t == FLARE.warn then
					B:sfx("laser")
					B:sfx("flame")
				end
				F.x = -F.s * 300 + F.s * (h.t - FLARE.warn) * FLARE.speed
				local x1, x2 = math.min(-F.s * 300, F.x), math.max(-F.s * 300, F.x)
				bhit(B, F.id, x1, F.y - FLARE.h, x2, F.y + FLARE.h, FLARE.hit, { dirX = F.s })
				if math.abs(F.x) > 320 then
					B.flare = nil
					done = true
				end
			end
		end
	end
	if done then
		B.hzA = nil
		B.hzNext = HZ.gap
	end
end

--------------------------------------------------------------------------- THE BEHEADING (starHeart.js)
--- Starts a mid-fight cutscene: the match holds still while `cutStep` plays it.
local function startCut(B, kind, n, extra)
	B.cut = { kind = kind, t = 0, n = n, once = {} }
	for k2, v2 in extra or {} do B.cut[k2] = v2 end
	B.m.frozen = math.max(B.m.frozen, n + 2)
end
local function endCut(B)
	B.cut = nil
	B.m.frozen = 0
end
local function once(C, key, at)
	if C.t >= at and not C.once[key] then
		C.once[key] = true
		return true
	end
	return false
end
--- Where the torn neck is on his body / where the fallen head's open mouth is (the way in).
local function neckAt(B)
	local h = joints(B).heart
	return { x = h.x, y = h.y + NECK.dy }
end
local function mawAt(B)
	local F = B.headFall or { x = 0, y = -BODY.headR }
	return { x = F.x, y = F.y + 20 }
end
--- The beheading's end state: the head lying on the floor with its maw wide open, the body sunk, waiting for you.
local function decapNow(B)
	local F = B.headFall
	if not F.rest then
		F.x = math.min(ROLL.maxX, math.max(90, F.x))
		F.y, F.vx, F.vy, F.rest = -BODY.headR, 0, 0, true
	end
	local v = B.v
	v.sink, v.slump, v.eye, v.mouth, B.mawBig, B.headSpin = 1, 1, 0.3, 1, 1, 0
	limpHands(B, true)
	endCut(B)
	B.headless, B.neckT = "maw", 0
	B.wait = 9999
end
--- Half health: everything he was doing stops and his head comes off (THE BEHEADING).
function K.onRage(B)
	B.ball, B.planetOut, B.moons, B.waves, B.rings, B.comets, B.cons, B.well, B.nova = nil, false, nil, {}, {}, {}, nil, nil, nil
	B.devouring, B.brk, B.cracks, B.stars, B.meteors, B.flare, B.hzA = false, 0, 0, {}, {}, nil, nil
	B.headless, B.v.shell, B.atk, B.wait = "cut", 0, nil, 9999
	B.bolts, B.lashes, B.vrings, B.grasps, B.hwaves, B.gaze = {}, {}, {}, {}, {}, nil
	local j = joints(B)
	B.headFall = { x = j.head.x, y = j.head.y, vx = 0, vy = 0, rest = false }
	B:sfx("thunder")
	B:shake(12)
	startCut(B, "decap", DECAP.n)
end
local function decapStep(B)
	local C = B.cut
	C.t += 1
	local t, v, F = C.t, B.v, B.headFall
	local j = joints(B)
	v.slump = lerp(v.slump, 0, 0.1)
	if t < DECAP.snap then
		v.shake = 1 + t * 0.05
		v.mouth = 0.5 + math.sin(t * 0.4) * 0.2
		for _, h in B.hands do h.tx, h.ty, h.ta, h.tf, h.fast = j.head.x + h.side * 70, j.head.y + 40, -h.side * 0.9, 0.2, 0.1 end -- clawing at his own neck
		F.x, F.y = j.head.x, j.head.y
		if once(C, "say", 8) then
			B:say(j.head.x, j.head.y - 70, "WHAT... IS... THIS...", 0xe0d4ff)
			B:sfx("rumble")
		end
		if t > DECAP.crack and t % 10 == 0 then
			B:sfx("glass")
			B:shake(2 + t * 0.03)
		end
		B.neckCrack = math.max(0, (t - DECAP.crack) / (DECAP.snap - DECAP.crack))
	else
		if once(C, "snap", DECAP.snap) then
			B.neckCrack, v.eye, v.mouth = 0, 0.3, 1
			F.vx, F.vy = DECAP.roll * 0.5, -4
			B:sfx("bighit")
			B:sfx("glass")
			B:sfx("roar")
			B:shake(16)
			B.whiteT = 14
			limpHands(B, false)
			B:puff(j.heart.x, j.heart.y + NECK.dy, 0x8a5aff, 20)
			B:puff(j.heart.x, j.heart.y + NECK.dy, 0xe8b440, 12)
		end
		if not F.rest then -- the head falls, bounces, rolls across the floor and comes to rest
			F.vy += DECAP.grav
			F.x += F.vx
			F.y += F.vy
			if F.y + BODY.headR >= 0 and F.vy > 0 then
				F.y = -BODY.headR
				if F.vy > 2 then
					B:sfx("bighit")
					B:shake(8)
					B:puff(F.x, -2, 0xb4b8d0, 10)
					F.vx = math.max(F.vx, DECAP.roll)
				end
				F.vy = F.vy > 2 and -F.vy * DECAP.bounce or 0
				v.eye = math.max(0.3, v.eye - 0.1)
			end
			if F.y >= -BODY.headR - 0.5 and F.vy == 0 then F.vx *= ROLL.fric end
			B.headSpin += F.vx / BODY.headR -- (it rolls)
			if F.x > ROLL.maxX then F.x, F.vx = ROLL.maxX, 0 end
			if math.abs(F.vx) < 0.12 and F.vy == 0 then
				F.rest, F.vx = true, 0
				B:sfx("clang")
			end
		else -- (settles face-up, the jaw falls open)
			B.headSpin = lerp(B.headSpin, math.round(B.headSpin / (math.pi * 2)) * math.pi * 2, 0.1)
			v.mouth = math.min(1, v.mouth + 0.02)
			B.mawBig = math.min(1, B.mawBig + 0.02)
		end
		if once(C, "sink", DECAP.sink[1]) then
			B:sfx("rumble")
			B:sfx("roar")
		end
		v.sink = ease((t - DECAP.sink[1]) / (DECAP.sink[2] - DECAP.sink[1]))
		v.slump = math.max(v.slump, v.sink)
		if t > DECAP.sink[1] and t < DECAP.sink[2] and t % 12 == 0 then B:shake(5) end
		if once(C, "pour", DECAP.sink[2] + 10) then B:sfx("summon") end
	end
	if t >= C.n then decapNow(B) end
end

--------------------------------------------------------------------------- inside him: THE CORRUPTED HEART
--- The swap: inside him now. Everyone stands on the floor again (the cavern's floor is the observatory's).
local function goInside(B)
	B.inside, B.headless, B.headGone = true, "inside", true
	local blink, lid = {}, {}
	for i = 1, #HEART.eyes do
		blink[i] = 40 + (i - 1) * 23
		lid[i] = 1
	end
	B.heartS = { x = HEART.x, y = HEART.y - 60, tx = HEART.x, ty = HEART.y, beat = 0, squeeze = 0, open = 0, tgtOpen = 1, look = { x = 0, y = 0 }, blink = blink, lid = lid, popped = {},
		s = 1, tears = {}, n = 0, flat = 0, flood = 0, flinch = 0, eyeShut = 0, bump = 0, dart = 0, hold = false, fast = 0, stunned = false, dead = false, gloat = false, wasAtk = false }
	local sp2 = B.m.stage.spawns
	for i, f in B.m.fighters do
		if f.alive and f.state ~= "respawn" then
			local at = sp2[((i - 1) % #sp2) + 1]
			f:placeAt(at.x, at.y - 1)
			f:setState("idle")
			f.grounded, f.platform = true, platforms(B)[1]
		end
	end
	B.atk, B.wait = nil, 70
end
--- Someone jumps into his mouth (or the wait runs out): the fall inside (a cutscene).
local function startDiveIn(B)
	B.headless = "dive"
	local from = {}
	for _, f in B.m.fighters do table.insert(from, { f = f, x = f.x, y = f.y }) end
	B:sfx("summon")
	B:sfx("whoosh")
	startCut(B, "dive", DIVE_IN.n, { from = from })
end
local stepHeartBody -- (below)
local function diveInStep(B)
	local C = B.cut
	C.t += 1
	local t = C.t
	local n = mawAt(B)
	if t <= DIVE_IN.pull then
		local k = ease(t / DIVE_IN.pull)
		for _, o in C.from do
			if o.f.alive and o.f.state ~= "respawn" then
				o.f.x, o.f.y = lerp(o.x, n.x, k), lerp(o.y, n.y + 10, k)
				o.f.vx, o.f.vy = 0, 0
			end
		end
	end
	if once(C, "in", DIVE_IN.pull) then
		B:sfx("bighit")
		B:sfx("whoosh")
	end
	if t > DIVE_IN.pull and t < DIVE_IN.black + 20 and (t - DIVE_IN.pull) % 22 == 0 then B:sfx("bighit") end -- his heartbeat, louder
	if once(C, "swap", DIVE_IN.black) then goInside(B) end
	stepHeartBody(B)
	if t >= C.n then
		endCut(B)
		B.m:event({ k = "bossCard", name = "THE CORRUPTED HEART", title = "WHAT THE STARS WERE FED TO", tag = "-  BOSS VIII : HIS CORE  -" })
		B:sfx("bighit")
	end
end
--- How hard the heart beats right now (0..1): a double thump, like a real one.
local function beatK(S)
	local q = (S.beat % (math.pi * 2)) / (math.pi * 2)
	return math.max(0, 1 - math.abs(q - 0.08) * 14) + 0.6 * math.max(0, 1 - math.abs(q - 0.24) * 14)
end
K.beatK = beatK
--- The heart floats toward where it wants to be, beats (faster as it weakens), blinks its eyes and watches the nearest player.
stepHeartBody = function(B)
	local S = B.heartS
	if not S then return end
	local k = 1 - B.hp / (B.max * 0.5)
	local stopped = S.flat > 0 or S.dead
	B.hMad = B.hp < B.max * HEART.frenzy
	local rate = stopped and 0 or 0.05 + math.max(0, k) * 0.05 + (B.hMad and 0.03 or 0)
	-- the great eye's mood, and its lids / brow / pupil easing toward it
	local atk = B.atk and B.atk.name
	local mood = S.dead and "fear" or (S.flinch > 0 and "pain" or (S.stunned and "dizzy" or (S.gloat and "laugh" or ((atk == "hgaze" or (atk == "hflat" and S.flat == 0)) and "charge" or (atk and (B.hMad and "mad" or "angry") or (B.hMad and "fear" or "watch"))))))
	local M = MOODS[mood]
	S.ep = S.ep or table.clone(MOODS.watch)
	for _, key in { "top", "bot", "brow", "pupil", "glow", "shake" } do S.ep[key] = lerp(S.ep[key], M[key], 0.18) end
	for _, key in { "tear", "smile", "spiral" } do S.ep[key] = lerp(S.ep[key] or 0, M[key] or 0, 0.12) end
	if S.ep.tear > 0.5 and B.mt % 14 == 0 then table.insert(S.tears, { x = (B:rand() - 0.5) * 30, y = 10, v = 0.5 }) end
	for _, d in S.tears do
		d.y += d.v
		d.v += 0.08
	end
	S.tears = filter(S.tears, function(d) return d.y < 140 end)
	if not S.hold then
		S.tx = HEART.x + math.sin(B.mt * 0.011) * HEART.drift
		S.ty = HEART.y + math.sin(B.mt * 0.023) * HEART.bob
	end
	local e = (S.fast and S.fast > 0) and S.fast or HEART.ease
	S.x += (S.tx - S.x) * e
	S.y += (S.ty - S.y) * e
	S.beat += rate
	S.open += (S.tgtOpen - S.open) * 0.15
	if S.dart > 0 then
		S.dart -= 1
	elseif B.hMad or S.ep.shake > 1.5 then
		S.dart = 10 + math.floor(B:rand() * 20)
		S.dartTo = { x = B:rand() * 2 - 1, y = B:rand() * 2 - 1 }
	end
	local tg = B:nearest(S.x)
	if S.dartTo and (B.hMad or S.ep.shake > 1.5) and S.dart % 30 > 18 then -- (panicking: darting about)
		S.look.x, S.look.y = lerp(S.look.x, S.dartTo.x, 0.4), lerp(S.look.y, S.dartTo.y, 0.4)
	elseif tg then
		local dx, dy = tg.x - S.x, tg.y - 30 - S.y
		local d = hypot(dx, dy)
		if d == 0 then d = 1 end
		S.look.x, S.look.y = lerp(S.look.x, dx / d, 0.1), lerp(S.look.y, dy / d, 0.1)
	end
	for i = 1, #S.blink do
		S.blink[i] -= 1
		if S.blink[i] <= 0 then S.blink[i] = 90 + (((i - 1) * 37 + B.mt) % 120) end
		S.lid[i] = table.find(S.popped, i) and 0 or (S.blink[i] < 8 and 0.1 or math.min(1, S.lid[i] + 0.2))
	end
end
--- Where the heart can be hurt: the great eye (more while it lies stunned / stopped) and its body.
heartHurt = function(B)
	local S = B.heartS
	if not S or B.headless ~= "inside" then return {} end
	local st = S.flat > 0 and FLAT.open or (S.stunned and HSLAM.stun or 1)
	local out = {}
	if S.open > 0.4 then table.insert(out, { x1 = S.x - 24, y1 = S.y - 16, x2 = S.x + 24, y2 = S.y + 16, mult = HEART.eye * st, eye = true }) end
	table.insert(out, { x1 = S.x - HEART.r - 12, y1 = S.y - HEART.r - 8, x2 = S.x + HEART.r + 12, y2 = S.y + HEART.r + 18, mult = HEART.body * st })
	return out
end
--- What it does next: FLATLINE every fourth attack, else its others (VOID STORM added when it panics).
heartPattern = function(B)
	local S = B.heartS
	if S and S.n % 4 == 2 then return { "hflat" } end
	local list = { "hbolts", "hlash", "hpulse", "hgaze", "hgrasp", "hslam", "hslam" }
	if B.hMad then
		table.insert(list, "hstorm")
		table.insert(list, "hbolts")
		table.insert(list, "hslam")
	end
	return list
end
--- The heart was hit: it flinches, and its eye squeezes shut for a moment.
heartHurtFx = function(B, r)
	local S = B.heartS
	if not S then return end
	S.flinch = 8
	if r and r.eye then S.tgtOpen, S.eyeShut = 0.2, 16 end
end
--- VOID BOLTS: its little eyes glow, then fire dark orbs at you one after another.
function K.atk_hbolts(B, a)
	local S = B.heartS
	local n, warm = BOLT.n[B.hMad and 2 or 1], sp(B, BOLT.warm)
	S.hold = false
	S.charge = math.min(1, a.t / warm)
	if a.t == 1 then
		B:sfx("summon")
		a.order = {}
		for i = 1, #HEART.eyes do
			if not table.find(S.popped, i) then table.insert(a.order, i) end
		end
	end
	if a.t >= warm and (a.t - warm) % BOLT.every == 0 then
		local i = (a.t - warm) // BOLT.every
		if i >= n then
			S.charge = 0
			return a.t > warm + n * BOLT.every + 20
		end
		local e = HEART.eyes[a.order[(i % math.max(1, #a.order)) + 1] or 1] or { 0, 0 }
		local x, y = S.x + e[1], S.y + e[2]
		local tg = B:nearest(x)
		local tx, ty = tg and tg.x or 0, tg and tg.y - 24 or 0
		local d = hypot(tx - x, ty - y)
		if d == 0 then d = 1 end
		local spd = BOLT.speed * (B.hMad and 1.15 or 1)
		table.insert(B.bolts, { x = x, y = y, vx = (tx - x) / d * spd, vy = (ty - y) / d * spd, t = 0, id = B:sid("bolt"), home = B.hMad, trail = {} })
		B:sfx("laser")
	end
	return a.t > warm + n * BOLT.every + 20
end
--- VEIN LASH: a vein glows across the cavern at floor or ledge height (where you are), then whips through from one side.
function K.atk_hlash(B, a)
	if a.t == 1 then
		local tg = B:nearest(0)
		local y = (tg and tg.y < -60) and LASH.ys[2] or LASH.ys[1]
		table.insert(B.lashes, { s = B:rand() < 0.5 and -1 or 1, y = y, t = 0, x = 0, id = B:sid("lash") })
		B:sfx("curse")
		B.heartS.squeeze = 0.6
		if B.hMad then table.insert(B.lashes, { s = -B.lashes[#B.lashes].s, y = y == LASH.ys[1] and LASH.ys[2] or LASH.ys[1], t = -40, x = 0, id = B:sid("lash") }) end
	end
	return a.t > sp(B, LASH.warn) + 80 and #B.lashes == 0
end
--- HEARTBEAT: it squeezes tight, then BEATS - a ring of dark force bursts out of it with a gap or two to slip through.
function K.atk_hpulse(B, a)
	local S = B.heartS
	local sq, beats = sp(B, PULSE.squeeze), PULSE.beats[B.hMad and 2 or 1]
	S.squeeze = a.t < sq and a.t / sq or math.max(0, S.squeeze - 0.15)
	if a.t < sq and a.t % 12 == 0 then B:sfx("rumble") end
	for i = 0, beats - 1 do
		if a.t == sq + i * PULSE.apart then
			local gaps = { math.atan2(S.y > -40 and -1 or 150, (B:rand() * 2 - 1) * 240), math.atan2(S.y > -40 and -1 or 150, (B:rand() * 2 - 1) * 240) }
			table.insert(B.vrings, { x = S.x, y = S.y, r = HEART.r, gaps = gaps, id = B:sid("pulse") })
			B:sfx("bighit")
			B:shake(10)
			S.squeeze, S.bump = 0, 1
		end
	end
	return a.t > sq + PULSE.apart * beats + 30
end
--- THE GAZE: the great eye opens wide and a thin red line tracks you; it locks, then a beam of red light burns along it.
function K.atk_hgaze(B, a)
	local S = B.heartS
	local aim = sp(B, GAZE.aim)
	local lock, fire = aim + GAZE.lock, aim + GAZE.lock + GAZE.fire
	S.tgtOpen, S.hold, S.tx, S.ty = 1.3, true, S.x, S.y
	local tg = B:nearest(S.x)
	if a.t == 1 then
		B:sfx("warn")
		a.px, a.py = tg and tg.x or 0, tg and tg.y - 20 or 0
	end
	if a.t < aim and tg then a.px, a.py = lerp(a.px, tg.x, 0.09), lerp(a.py, tg.y - 20, 0.09) end
	local dx, dy = a.px - S.x, a.py - S.y
	local d = hypot(dx, dy)
	if d == 0 then d = 1 end
	local ux, uy = dx / d, dy / d
	B.gaze = { x = S.x, y = S.y, ux = ux, uy = uy, st = a.t < aim and "aim" or (a.t < lock and "lock" or (a.t < fire and "fire" or "off")) }
	if a.t == lock then B:sfx("ding") end
	if a.t == lock + 1 then
		B:sfx("laser")
		B:sfx("flame")
		B:shake(8)
	end
	if a.t > lock and a.t < fire then
		local id = "gz" .. a.id .. "-" .. (a.t // GAZE.tick)
		for s = 30, 699, 22 do
			local x, y = S.x + ux * s, S.y + uy * s
			if y > 8 then break end
			bhit(B, id, x - GAZE.w, y - GAZE.w, x + GAZE.w, y + GAZE.w, GAZE.hit, { dirX = sign(ux) ~= 0 and sign(ux) or 1 })
		end
	end
	if a.t >= fire then
		B.gaze, S.hold, S.tgtOpen = nil, false, 1
		return true
	end
	return false
end
--- SHADOW GRASP: dark marks spread on the floor under you, then claws of shadow burst up out of them.
function K.atk_hgrasp(B, a)
	if a.t == 1 then
		local xs = {}
		for _, f in living(B) do table.insert(xs, f.x) end
		for _ = 1, B.hMad and 3 or 1 do table.insert(xs, (B:rand() * 2 - 1) * 230) end
		for _, x in xs do table.insert(B.grasps, { x = clamp(x, -250, 250), t = 0, id = B:sid("grasp"), y = 0 }) end
		B:sfx("curse")
	end
	return a.t > sp(B, GRASP.warn) + GRASP.up + 20
end
--- HEART SLAM: it rises over you, drops onto the floor with a crash, then lies there stunned - hit it!
function K.atk_hslam(B, a)
	local S = B.heartS
	local rise = sp(B, HSLAM.rise)
	if a.t == 1 then
		S.hold = true
		B:sfx("whoosh")
	end
	local tg = B:nearest(S.x)
	if a.t < rise then
		S.tx, S.ty, S.fast = clamp(tg and tg.x or 0, -220, 220), -250, 0.12
		return false
	end
	if not a.down then
		S.fast, S.tx = 0, S.x
		S.y = math.min(-HEART.r - 2, S.y + 220 / HSLAM.fall)
		S.ty = S.y
		bhit(B, "hs" .. a.id, S.x - HEART.r, S.y - HEART.r, S.x + HEART.r, S.y + HEART.r + 6, HSLAM.hit, { radial = true })
		if S.y >= -HEART.r - 2 then
			a.down = a.t
			S.stunned, S.tgtOpen = true, 0.5
			B:sfx("bighit")
			B:sfx("rumble")
			B:shake(14)
			for _, d in { -1, 1 } do table.insert(B.hwaves, { x = S.x + d * 40, dir = d, t = 0, id = B:sid("hwave") }) end
			B:puff(S.x, -2, 0xd83a8a, 14)
			B:say(S.x, S.y - 70, "IT'S STUNNED!", 0xffe070)
		end
		return false
	end
	local f = a.t - a.down
	if f < HSLAM.rest then
		S.ty = -HEART.r - 2 + math.sin(f * 0.3) * 2
		return false
	end
	S.stunned, S.tgtOpen, S.fast, S.hold = false, 1, 0, false
	return f > HSLAM.rest + HSLAM.back
end
--- VOID STORM (it panics): it spins, and every eye fires bolts outward in a turning spiral.
function K.atk_hstorm(B, a)
	local S = B.heartS
	local every = sp(B, STORM.every)
	if a.t == 1 then
		B:sfx("summon")
		B:say(S.x, S.y - 80, "VOID STORM", 0xc8a8ff)
	end
	if a.t % every == 0 and a.t / every <= STORM.turns * 3 then
		local base = a.t * 0.11
		for i = 0, STORM.arms - 1 do
			local q = base + i / STORM.arms * math.pi * 2
			table.insert(B.bolts, { x = S.x + math.cos(q) * 30, y = S.y + math.sin(q) * 30, vx = math.cos(q) * BOLT.speed * 0.8, vy = math.sin(q) * BOLT.speed * 0.8, t = 0, id = B:sid("bolt"), trail = {} })
		end
		B:sfx("laser")
	end
	return a.t > every * STORM.turns * 3 + 30
end
--- FLATLINE: a heart monitor's trace runs along the floor drawing spikes (jump them); then CLEAR! - the floor is shocked -
--- and the heart lies stopped and open until it jolts back to life.
function K.atk_hflat(B, a)
	local S = B.heartS
	if a.t == 1 then
		S.hold, S.tx, S.ty, S.fast = true, 0, -236, 0.06
		B.flatS = { x = -300, beats = {}, phase = "trace", ft = 0, t = 0 }
		B:sfx("warn")
		B:say(0, -300, "FLATLINE", 0x5aff8a)
	end
	local L = B.flatS
	if not L then return true end
	L.t = a.t
	if a.t < sp(B, FLAT.start) then return false end
	for _, b in L.beats do
		b.t += 1
		if b.t < FLAT.burn then bhit(B, "fl" .. a.id .. "-" .. b.i, b.x - FLAT.w, FLAT.base - FLAT.spike, b.x + FLAT.w, 0, FLAT.hit) end
	end
	if L.phase == "trace" then
		L.x += lerp(FLAT.speed[1], FLAT.speed[2], (L.x + 300) / 600)
		local bx = -300 + (#L.beats + 0.5) * 600 / FLAT.beats
		if #L.beats < FLAT.beats and L.x >= bx then
			table.insert(L.beats, { x = bx, t = 0, i = #L.beats })
			B:sfx("ding")
			S.bump = 1
		end
		if L.x >= 300 then
			L.phase = "flat"
			B:sfx("buzz")
			B:say(0, -60, "CLEAR!", 0x5aff8a)
		end
		return false
	end
	L.ft += 1
	if L.ft == FLAT.clear then
		B:sfx("thunder")
		B:sfx("laser")
		B:shake(14)
		B.whiteT = 6
	end
	if L.ft >= FLAT.clear and L.ft < FLAT.clear + FLAT.zap then bhit(B, "flz" .. a.id, -275, -30, 275, 4, FLAT.shock) end
	if L.ft >= FLAT.clear + FLAT.zap then
		S.flat, S.stunned, S.hold, S.tx, S.ty, S.fast = FLAT.stop, true, true, S.x, -104, 0.06
		B.flatS = nil
		B:say(S.x, -200, "ITS HEART STOPPED - HIT IT!", 0xffe070)
		B:sfx("buzz")
		return true
	end
	return false
end
--- The height of FLATLINE's trace at x: the baseline, plus each beat's P-QRS-T shape.
function K.ecgY(x, beats)
	local y = FLAT.base
	for _, b in beats do
		local d = x - b[1]
		if d > -22 and d < -10 then
			y -= math.sin((d + 22) / 12 * math.pi) * 7
		elseif d >= -4 and d < -1 then
			y += 6
		elseif d >= -1 and d < 3 then
			y -= FLAT.spike * (1 - math.abs(d - 1) / 2)
		elseif d >= 3 and d < 8 then
			y += 12
		elseif d >= 14 and d < 28 then
			y -= math.sin((d - 14) / 14 * math.pi) * 11
		end
	end
	return y
end
--- Moves the heart's bolts, lashes, rings, claws and waves.
local function stepHeartFx(B)
	local keep = {}
	for _, b in B.bolts do
		b.t += 1
		if b.home and b.t < 70 then
			local f = B:nearest(b.x)
			if f then
				local dx, dy = f.x - b.x, f.y - 24 - b.y
				local d = hypot(dx, dy)
				if d == 0 then d = 1 end
				local spd = hypot(b.vx, b.vy)
				b.vx, b.vy = lerp(b.vx, dx / d * spd, BOLT.home), lerp(b.vy, dy / d * spd, BOLT.home)
			end
		end
		b.x += b.vx
		b.y += b.vy
		table.insert(b.trail, { b.x, b.y })
		if #b.trail > 8 then table.remove(b.trail, 1) end
		bhit(B, b.id, b.x - BOLT.r, b.y - BOLT.r, b.x + BOLT.r, b.y + BOLT.r, BOLT.hit, { dirX = sign(b.vx) ~= 0 and sign(b.vx) or 1 })
		if b.y > 0 and b.y < 60 and math.abs(b.x) < 265 then
			b.dead = true
			B:puff(b.x, -2, 0x8a5aff, 6)
		end
		if b.t > BOLT.life or math.abs(b.x) > 420 or b.y < -460 then b.dead = true end
		if not b.dead then table.insert(keep, b) end
	end
	B.bolts = keep
	local warn = sp(B, LASH.warn)
	local kl = {}
	for _, L in B.lashes do
		L.t += 1
		if L.t >= 0 then
			if L.t == warn then
				B:sfx("slash")
				B:sfx("whoosh")
			end
			if L.t >= warn then
				L.x = -L.s * 300 + L.s * (L.t - warn) * LASH.speed
				local x1, x2 = math.min(-L.s * 300, L.x), math.max(-L.s * 300, L.x)
				bhit(B, L.id, math.max(x1, L.x - 80), L.y - LASH.h, math.min(x2, L.x + 80), L.y + LASH.h, LASH.hit, { dirX = L.s })
				if math.abs(L.x) > 320 then L.dead = true end
			end
		end
		if not L.dead then table.insert(kl, L) end
	end
	B.lashes = kl
	B.vrings = stepRingList(B, B.vrings, PULSE.speed, PULSE.gap, PULSE.hit)
	local gw = sp(B, GRASP.warn)
	local kg = {}
	for _, G in B.grasps do
		G.t += 1
		if G.t == gw then
			B:sfx("slash")
			B:shake(4)
		end
		if G.t >= gw and G.t < gw + GRASP.up then bhit(B, G.id, G.x - GRASP.w / 2, G.y - GRASP.h, G.x + GRASP.w / 2, G.y, GRASP.hit) end
		if G.t <= gw + GRASP.up + 14 then table.insert(kg, G) end
	end
	B.grasps = kg
	B.hwaves = stepWaves(B, B.hwaves, HSLAM.wave)
	local S = B.heartS
	if S then
		if S.flinch > 0 then S.flinch -= 1 end
		if S.eyeShut > 0 then
			S.eyeShut -= 1
			if S.eyeShut == 0 and not B.gaze then S.tgtOpen = 1 end
		end
		if S.bump > 0 then S.bump *= 0.85 end
	end
end
--- The fight's over / a phase ends: all of the heart's attacks vanish.
local function heartClear(B)
	B.bolts, B.lashes, B.vrings, B.grasps, B.hwaves, B.gaze, B.flatS = {}, {}, {}, {}, {}, nil, nil
	if B.heartS then B.heartS.stunned, B.heartS.hold = false, true end
end
--- Back outside: everyone is put at his torn neck (now = at once at the spawn points; else they flow out on the sludge).
local function popOut(B, now)
	B.inside, B.headGone, B.headless = false, false, "out"
	B.v.mouth, B.mawBig = 1, 1
	local sp2 = B.m.stage.spawns
	local m = neckAt(B)
	local land = {}
	for i, f in B.m.fighters do
		if f.alive and f.state ~= "respawn" then
			local at = sp2[((i - 1) % #sp2) + 1]
			if now then
				f:placeAt(at.x, at.y - 1)
				f:setState("idle")
				f.grounded, f.platform = true, platforms(B)[1]
			else
				f.x, f.y = m.x, m.y
				table.insert(land, { f = f, x = at.x, y = at.y })
			end
		end
	end
	if B.cut then B.cut.landing = land end
end
local startCrowning -- (below)
--- At a quarter of his health THE EYE SHATTERS (a cutscene): the flood carries you out, and his crowning begins.
local function startBurst(B)
	local S = B.heartS
	B.hp = math.max(B.hp, math.round(B.max * HEART["end"]))
	B.atk, B.wait = nil, 9999
	heartClear(B)
	S.hold, S.tx, S.ty, S.fast = true, 0, -150, 0.05
	B.headless = "burst"
	local from = {}
	for _, f in B.m.fighters do table.insert(from, { f = f, x = f.x, y = f.y }) end
	startCut(B, "burst", BURST.n, { from = from })
end
local function burstStep(B)
	local C = B.cut
	C.t += 1
	local t, S = C.t, B.heartS
	if t < BURST.out then
		S.dead = true
		S.shake = 2 + t * 0.03
		S.beat += 0.2
		stepHeartBody(B)
		S.eyeCrack = math.min(1, t / BURST.crack)
		if t % 9 == 0 and t < BURST.crack then
			B:sfx("glass")
			B:shake(3)
		end
		if once(C, "shatter", BURST.crack) then
			S.eyeGone, S.eyeCrack, B.whiteT = true, 0, 10
			B:sfx("glass")
			B:sfx("roar")
			B:sfx("bighit")
			B:shake(16)
			B:puff(S.x, S.y, 0xffffff, 16)
			B:puff(S.x, S.y, 0xe8203a, 14)
			B:say(S.x, S.y - 90, "MY... EYE...!", 0xff7a8a)
		end
		if t >= BURST.gush and t % 4 == 0 then B:sfx("rumble") end
		S.flood = math.max(0, (t - BURST.rise[1]) / (BURST.rise[2] - BURST.rise[1])) * 420 -- how high the sludge has risen
		for _, o in C.from do -- floating up on it
			if o.f.alive and o.f.state ~= "respawn" then
				local top = -S.flood - 8
				o.f.vx, o.f.vy = 0, 0
				if o.f.y > top then
					o.f.y = lerp(o.f.y, top + math.sin(t * 0.1 + o.x) * 4, 0.3)
					o.f.x += math.sin(t * 0.05 + o.x) * 0.6
				end
			end
		end
	end
	if once(C, "out", BURST.out) then
		popOut(B, false)
		B:sfx("bighit")
		B:sfx("whoosh")
		B:sfx("rumble")
		B:shake(12)
		B.geyser = 90
	end
	if t > BURST.out then
		local m = neckAt(B)
		local k = math.min(1, (t - BURST.out) / (BURST.land - BURST.out)) -- (out of his NECK, riding the sludge)
		for _, o in C.landing or {} do
			o.f.x = lerp(m.x, o.x, k)
			o.f.y = lerp(m.y, o.y, k) - math.sin(k * math.pi) * 170
			o.f.vx, o.f.vy = 0, 0
		end
		if once(C, "land", BURST.land) then
			B:sfx("land")
			for _, o in C.landing or {} do
				o.f:placeAt(o.x, o.y - 1)
				o.f:setState("idle")
				o.f.grounded, o.f.platform = true, platforms(B)[1]
			end
		end
	end
	if t >= C.n then
		B.cut = nil
		startCrowning(B)
	end
end
--- Every frame while he's headless: the maw (jump in, or the void pulls you in); inside, the heart.
local function stepHeadless(B)
	local v = B.v
	v.slump, v.shell = 1, 0
	v.mouth *= 0.95
	if B.headless == "maw" then
		B.atk, B.wait = nil, 9999
		B.neckT += 1
		local n = mawAt(B)
		if B.neckT % 120 == 1 then B.m:event({ k = "bossRage", s = "JUMP INTO HIS MOUTH!" }) end
		if B.neckT % 50 == 0 then B:sfx("summon") end
		local who = first(B.m.fighters, function(f)
			return f.alive and f.state ~= "respawn" and not f.grounded and math.abs(f.x - n.x) < MAW.w and f.y > n.y - MAW.up and f.y < n.y + MAW.down
		end)
		if who or B.neckT > MAW.wait then
			if not who then B:say(n.x, n.y - 30, "THE VOID PULLS YOU IN", 0xc8a8ff) end
			startDiveIn(B)
		end
		return
	end
	if B.headless == "inside" then
		local S = B.heartS
		if S.wasAtk and not B.atk then B.wait = math.round(B.wait * HEART.rest) end -- (a longer breather after each attack)
		if not S.wasAtk and B.atk then S.n += 1 end
		S.wasAtk = B.atk ~= nil
		if S.flat > 0 then
			S.flat -= 1
			if S.flat == 0 then
				S.stunned, S.bump = false, 1
				B:sfx("bighit")
				B:say(S.x, S.y - 80, "IT'S BEATING AGAIN!", 0xff7a8a)
			end
		end
		stepHeartBody(B)
		if B.hp <= B.max * HEART["end"] then startBurst(B) end
	end
end

--------------------------------------------------------------------------- THE STAR KING (starKing.js)
--- Where his head sits on his neck right now.
local function headHome(B) return { x = B.v.x, y = HEAD.y + HEAD.slump * B.v.slump } end
--- Where the crown's great gem is (the beam comes out of it).
local function gemAt(B)
	local H = joints(B).head
	return { x = H.x, y = H.y - HEAD.r + 6 - 30 * CROWN_SZ }
end
K.gemAt = gemAt
--- Snaps one of the observatory's props: the screens draw it broken and its pieces fly.
local function breakProp(B, id)
	if B.ruin[id] then return end
	B.ruin[id] = true
	local P = PROPS[id]
	for i = 1, 16 do
		local q, s = B:rand() * math.pi * 2, 2 + B:rand() * 5
		table.insert(B.debris, { x = P[1] + (B:rand() - 0.5) * 40, y = P[2] + (B:rand() - 0.5) * 40, vx = math.cos(q) * s, vy = math.sin(q) * s - 3, a = B:rand() * 6, va = (B:rand() - 0.5) * 0.4, s = 4 + B:rand() * 9, c = P[3][((i - 1) % #P[3]) + 1] })
	end
	B:sfx((id == "tele" or string.sub(id, 1, 4) == "ring") and "clang" or "glass")
	B:sfx("rumble")
	B:shake(10)
	if id == "tele" then B:say(P[1] + 60, P[2] - 40, "CRASH!", 0xffe070) end
end
--- THE STAGE BREAKS: a ledge crumbles and falls away, or both ends of the floor break off in to that half-width.
local function crumbleNow(B, what)
	B.crumble = nil
	local M = { 0xe8e4f0, 0xb8b4c8, 0x8a5aff, 0xe8b440, 0x3a2a5a }
	local function chunk(x, y, w, h, n)
		for i = 1, n do
			table.insert(B.debris, { x = x + B:rand() * w, y = y + B:rand() * h, vx = (B:rand() - 0.5) * 3, vy = -1 - B:rand() * 3, a = B:rand() * 6, va = (B:rand() - 0.5) * 0.3, s = 9 + B:rand() * 16, c = M[((i - 1) % #M) + 1] })
		end
	end
	local list = platforms(B)
	if type(what) == "string" then
		local p = nil
		for i, q in list do
			if i > 1 and not q.temp and ((what == "ledgeL" and q.x1 < 0) or (what == "ledgeR" and q.x1 > 0)) then p = q end
		end
		if not p then return end
		chunk(p.x1, p.y - 4, p.x2 - p.x1, 50, 30)
		local i = table.find(list, p)
		if i then table.remove(list, i) end
		for _, f in B.m.fighters do -- (whoever stood on it falls)
			if f.platform == p then
				f.grounded, f.platform = false, nil
				if f.state == "idle" or f.state == "run" or f.state == "land" then f:setState("air") end
			end
		end
		B.ruin[what] = true
	else
		local P = list[1]
		if P.x2 > what then
			chunk(what, -4, P.x2 - what, 140, 26)
			chunk(-P.x2, -4, P.x2 - what, 140, 26)
			P.x1, P.x2 = -what, what
		end
	end
	local x0 = (B:rand() - 0.5) * 300
	local pts = { { x0, 0 } }
	for _ = 1, 6 do
		local l = pts[#pts]
		table.insert(pts, { l[1] + (B:rand() - 0.5) * 40, l[2] + 8 })
	end
	table.insert(B.fcracks, pts)
	B:sfx("bighit")
	B:sfx("rumble")
	B:sfx("glass")
	B:shake(16)
	B:say(0, -300, "CRASH!", 0xff9a6a)
end
--- THE CHAOS, every frame as THE STAR KING: the observatory snaps apart, the stage breaks, rubble and shooting stars.
local function stepChaos(B, hits)
	if B.chaos <= 0 then return end
	B.chaos = math.min(1, B.chaos + 0.01)
	B.chaosT += 1
	for _, d in B.debris do
		d.vy += 0.3
		d.x += d.vx
		d.y += d.vy
		d.a += d.va
	end
	B.debris = filter(B.debris, function(d) return d.y < 420 end)
	if B.dying > 0 or B.cut or not hits then return end
	for _, q in QUAKE.steps do -- THE STAGE BREAKS: cracks glow, then it goes
		local at, what = q[1], q[2]
		if B.chaosT == at - QUAKE.warn then
			B.crumble = { what = what, t = 0 }
			B:sfx("rumble")
			B:say(0, -300, type(what) == "number" and "THE FLOOR IS BREAKING!" or "THE LEDGE IS CRUMBLING!", 0xffb070)
		end
		if B.chaosT == at then crumbleNow(B, what) end
	end
	if B.crumble then
		B.crumble.t += 1
		if B.chaosT % 8 == 0 then B:shake(2 + B.crumble.t / 30) end
	end
	if B.chaosT % CHAOS.breakEvery == 0 then
		local nxt = first(CHAOS.props, function(id) return not B.ruin[id] end)
		if nxt then breakProp(B, nxt) end
	end
	if B.chaosT % 70 == 0 then B:shake(2) end
	if B.chaosT % CHAOS.every == 0 then
		local tg = B:nearest(0)
		local tx = tg and tg.x + (B:rand() - 0.5) * 120 or (B:rand() * 2 - 1) * 220
		if (B.chaosT // CHAOS.every) % 2 == 1 then
			table.insert(B.chaosHz, { k = "rock", x = clamp(tx, -240, 240), t = 0, y = -440, c = B:rand() < 0.5 and 0xe8e4f0 or 0xb8801e })
		else
			local sd = B:rand() < 0.5 and -1 or 1
			local y0 = -320 + B:rand() * 60
			local y1 = tg and tg.y - 20 or -20
			table.insert(B.chaosHz, { k = "shoot", x0 = sd * 360, y0 = y0, x1 = -sd * 360, y1 = y1 + (y1 - y0) * 0.6, t = 0, id = B:sid("shoot") })
		end
	end
	local keep = {}
	for _, z in B.chaosHz do
		z.t += 1
		if z.k == "rock" then
			if z.t == CHAOS.rock.warn then
				B:sfx("whoosh")
				z.id = B:sid("rock")
			end
			if z.t > CHAOS.rock.warn then
				z.y += CHAOS.rock.fall
				bhit(B, z.id, z.x - CHAOS.rock.w, z.y - CHAOS.rock.w, z.x + CHAOS.rock.w, z.y + CHAOS.rock.w, CHAOS.rock.hit)
				if z.y >= -CHAOS.rock.w then
					z.dead = true
					B:sfx("bighit")
					B:shake(5)
					B:puff(z.x, -6, z.c, 10)
				end
			end
		else
			if z.t == CHAOS.shoot.warn then B:sfx("laser") end
			if z.t > CHAOS.shoot.warn then
				local k = (z.t - CHAOS.shoot.warn) / CHAOS.shoot.fly
				local x, y = lerp(z.x0, z.x1, k), lerp(z.y0, z.y1, k)
				z.hx, z.hy = x, y
				bhit(B, z.id, x - CHAOS.shoot.r, y - CHAOS.shoot.r, x + CHAOS.shoot.r, y + CHAOS.shoot.r, CHAOS.shoot.hit, { dirX = sign(z.x1 - z.x0) })
				if k >= 1 then z.dead = true end
			end
		end
		if not z.dead then table.insert(keep, z) end
	end
	B.chaosHz = keep
end
--- The crowning's end state: THE STAR KING, whole, crowned and ready.
local function crownNow(B)
	local v = B.v
	B.crowned, B.headless, B.headFall, B.headSpin, B.spinV, B.crownK, B.crownGlow, B.mawBig, B.headGone, B.kingN, B.powered, B.rolling = true, nil, nil, 0, 0, 1, 0, 0, false, 0, 0, false
	B.inside, B.heartS = false, nil
	if B.chaos <= 0 then -- (the chaos starts with the telescope snapping)
		B.chaos = 0.01
		breakProp(B, "tele")
	end
	v.evil, v.sink, v.slump, v.eye, v.corona, v.mouth, v.vis, v.shell = 1, 0, KING.slump, 1, 1, 0, 1, 0
	restHands(B)
	B.atk, B.wait = nil, 70
end
startCrowning = function(B)
	B.headless = "crowning"
	startCut(B, "crown", CROWN.n)
end
--- THE CROWNING: his body heaves itself back up, his hand picks his head up and spins it up on a fingertip (his face
--- turning evil), sets it on his neck - BOOM - and the gem CROWN appears. NOW... I AM WHOLE. The chaos begins.
local function crownStep(B)
	local C = B.cut
	C.t += 1
	local t, v, F = C.t, B.v, B.headFall
	local h, o = B.hands[2], B.hands[1]
	v.sink = 1 - ease(t / CROWN.rise)
	v.slump = lerp(1, KING.slump, ease(t / CROWN.rise))
	v.mouth *= 0.95
	B.mawBig *= 0.95
	if t < CROWN.land then v.eye = 0 end
	if once(C, "rise", 1) then
		B:sfx("rumble")
		B:sfx("roar")
	end
	if t < CROWN.rise and t % 10 == 0 then B:shake(4) end
	o.tx, o.ty, o.ta, o.tf, o.fast = -170, -190, -0.3, 0.3, 0.08
	local home = headHome(B)
	if t < CROWN.reach then
		h.tx, h.ty, h.ta, h.tf = 170, -190, 0.3, 0.2
	elseif t < CROWN.grab then
		h.tx, h.ty, h.ta, h.tf, h.fast = F.x, F.y + 46, 0, 0.6, 0.1
	elseif t < CROWN.up then -- spinning it slowly up on his fingertip
		if once(C, "grab", CROWN.grab) then
			B:sfx("clang")
			C.from = { x = F.x, y = F.y }
		end
		local k = ease((t - CROWN.grab) / (CROWN.up - CROWN.grab))
		F.x, F.y = lerp(C.from.x, home.x, k), lerp(C.from.y, home.y - 80, k)
		h.tx, h.ty, h.ta, h.tf, h.fast = F.x, F.y + 52, 0, 0.7, 0.25
		B.spinV = lerp(0.03, 0.2, math.sin(k * math.pi))
		B.headSpin += B.spinV
		if t % 18 == 0 then B:sfx("whoosh") end
		v.evil = ease((t - CROWN.evil[1]) / (CROWN.evil[2] - CROWN.evil[1]))
		if once(C, "e1", CROWN.evil[1]) then
			B.whiteT = 6
			B:sfx("bighit")
		end
		if once(C, "e2", CROWN.evil[1] + 30) then
			B.whiteT = 6
			B:sfx("bighit")
			B:sfx("laugh")
		end
	elseif t < CROWN.land then -- setting it down on his neck
		local k = ease((t - CROWN.up) / (CROWN.land - CROWN.up))
		F.x, F.y = home.x, lerp(home.y - 80, home.y, k)
		B.headSpin = lerp(B.headSpin, math.round(B.headSpin / (math.pi * 2)) * math.pi * 2, 0.15)
		h.tx, h.ty, h.tf = home.x + 70, F.y + 40, 0.3
	else
		if once(C, "land", CROWN.land) then
			B.headFall, B.headSpin, B.spinV, v.evil, v.eye, v.corona, v.mouth, B.mawBig, B.whiteT = nil, 0, 0, 1, 1, 1, 0, 0, 10
			B:sfx("bighit")
			B:sfx("roar")
			B:shake(16)
		end
		local G = gemAt(B)
		if once(C, "spawn", CROWN.spawn) then -- THE CROWN appears
			B.crownK, B.crownGlow, B.whiteT = 1, 2, 14
			B:sfx("shing")
			B:sfx("thunder")
			B:sfx("bighit")
			B:shake(14)
			B:puff(G.x, G.y, 0x8a5aff, 16)
			B:puff(G.x, G.y, 0x5ae8ff, 16)
		end
		if t > CROWN.spawn then B.crownGlow = math.max(0.4, B.crownGlow * 0.97) end
		if once(C, "say", CROWN.spawn + 18) then
			B:say(0, home.y - 150, "NOW... I AM WHOLE.", 0xffb090)
			B:sfx("laugh")
		end
		if once(C, "chaos", CROWN.chaos) then
			B.chaos = 0.01
			breakProp(B, "tele")
			B:sfx("roar")
			B:shake(20)
		end
		if t > CROWN.chaos then stepChaos(B, nil) end
		local spr = ease((t - CROWN.spawn - 10) / 30)
		for _, q in B.hands do q.tx, q.ty, q.ta, q.tf, q.glow = q.side * lerp(190, 240, spr), lerp(-190, -250, spr), q.side * 0.7 * spr, 0, spr end
	end
	if t >= C.n then
		endCut(B)
		crownNow(B)
		B.m:event({ k = "bossCard", name = "THE STAR KING", title = "CROWNED IN STOLEN LIGHT", tag = "-  BOSS VIII : FINAL FORM  -" })
	end
end
--- Where he can be hurt as THE STAR KING: the open wound in his chest (more while he powers up), his head, his hands.
kingHurt = function(B)
	local j = joints(B)
	local out = {
		{ x1 = j.heart.x - 54, y1 = j.heart.y - 50, x2 = j.heart.x + 54, y2 = j.heart.y + 66, mult = B.charging and KING.charge or KING.chest, heart = true },
		{ x1 = j.head.x - 44, y1 = j.head.y - 44, x2 = j.head.x + 44, y2 = j.head.y + 42, mult = B.crownOff and KING.bare or KING.head, head = true },
	}
	for _, h in B.hands do table.insert(out, { x1 = h.x - 28, y1 = h.y - 30, x2 = h.x + 28, y2 = h.y + 28, mult = KING.hands }) end
	return out
end
kingPattern = function(B)
	if not (B.powered > 0) and B.kingN % 5 == 1 then return { "power" } end
	if B.kingN % 6 == 3 then return { "hroll" } end -- (HEAD SPIN, every sixth or so)
	return { "slam", "sweep", "cbeam", "cthrow", "planet", "moons", "cbeam", "cthrow", "slam" }
end
--- A hit on him as THE STAR KING: knocks his rolling head back the other way (HEAD SPIN).
kingHurtFx = function(B, r)
	local F = B.headFall
	if F and r and r.head and B.rolling then
		F.vx = -F.vx * 0.8 - sign(F.vx ~= 0 and F.vx or 1) * 1.5
		F.vy = math.min(F.vy, -2.5)
	end
end
local function stepKing(B)
	stepChaos(B, true)
	if not B.kWas and B.atk then B.kingN += 1 end
	B.kWas = B.atk ~= nil
	if B.powered > 0 then B.powered -= 1 end
	if not B.charging and not (B.atk and B.atk.name == "cbeam") then B.crownGlow = math.max(B.powered > 0 and 0.6 or 0, B.crownGlow * 0.95) end
	if not B.kingLast and B.hp <= B.max * LAST then
		B.kingLast, B.powered = true, 1e9
		B:say(0, -330, "THE LAST LIGHT - HE BURNS!", 0xff9a6a)
		B:sfx("roar")
	end
end
--- POWER UP: he lays both hands on his crown; light pours in (his chest takes more now); then it BLAZES.
function K.atk_power(B, a)
	local charge = sp(B, POWER.charge)
	local H = joints(B).head
	if a.t == 1 then
		B.charging = true
		B:say(H.x, H.y - 140, "POWER UP", 0xffd040)
		B:sfx("summon")
	end
	for _, h in B.hands do h.tx, h.ty, h.ta, h.tf, h.glow, h.fast = H.x + h.side * 64, H.y - 34, -h.side * 0.6, 0.2, 1, 0.1 end
	B.crownGlow = math.min(1.5, a.t / charge * 1.5)
	if a.t < charge and a.t % 12 == 0 then B:sfx("rumble") end
	if a.t == charge then
		B.charging, B.powered, B.whiteT = false, math.max(B.powered, POWER.time), 8
		B:sfx("bighit")
		B:sfx("roar")
		B:sfx("flame")
		B:shake(14)
		local G = gemAt(B)
		B:puff(G.x, G.y, 0xff7a1a, 20)
		B:say(H.x, H.y - 150, "THE CROWN BURNS!", 0xff7a3a)
	end
	if a.t > charge + 30 then
		B.charging = false
		return true
	end
	return false
end
--- CROWN BEAM: the crown's great gem aims, locks and fires a prism beam (powered: it sweeps along the floor).
function K.atk_cbeam(B, a)
	local aim = sp(B, CBEAM.aim)
	local lock, fire = aim + CBEAM.lock, aim + CBEAM.lock + CBEAM.fire
	local G = gemAt(B)
	local tg = B:nearest(G.x)
	if a.t == 1 then
		a.px, a.py = tg and tg.x or 0, tg and tg.y - 20 or 0
		a.dir = a.px > G.x and -1 or 1
		B:sfx("warn")
	end
	if a.t < aim and tg then a.px, a.py = lerp(a.px, tg.x, 0.1), lerp(a.py, tg.y - 20, 0.1) end
	if a.t > lock and a.t < fire and B.powered > 0 then
		a.px += a.dir * CBEAM.sweep / CBEAM.fire
		a.py = lerp(a.py, -10, 0.2)
	end
	B.crownGlow = a.t < lock and 0.5 + a.t / lock or 1.5
	local dx, dy = a.px - G.x, a.py - G.y
	local d = hypot(dx, dy)
	if d == 0 then d = 1 end
	local ux, uy = dx / d, dy / d
	B.cbeam = { x = G.x, y = G.y, ux = ux, uy = uy, st = a.t < aim and "aim" or (a.t < lock and "lock" or (a.t < fire and "fire" or "off")) }
	if a.t == lock then B:sfx("ding") end
	if a.t == lock + 1 then
		B:sfx("laser")
		B:sfx("shing")
		B:shake(8)
	end
	if a.t > lock and a.t < fire then
		local id = "cb" .. a.id .. "-" .. (a.t // CBEAM.tick)
		for s = 20, 759, 22 do
			local x, y = G.x + ux * s, G.y + uy * s
			if y > 8 then break end
			bhit(B, id, x - CBEAM.w, y - CBEAM.w, x + CBEAM.w, y + CBEAM.w, CBEAM.hit, { dirX = sign(ux) ~= 0 and sign(ux) or 1 })
		end
	end
	if a.t >= fire then
		B.cbeam = nil
		return true
	end
	return false
end
--- CROWN THROW: he hurls his crown like a buzzsaw - out low along the floor, back high at ledge height; his bare head takes more.
function K.atk_cthrow(B, a)
	local wind = sp(B, CTHROW.wind)
	local H = joints(B).head
	local h = B.hands[2]
	if a.t == 1 then
		local tg = B:nearest(H.x)
		a.dir = (tg and tg.x < H.x) and -1 or 1
		a.loops = B.powered > 0 and 2 or 1
		B:sfx("clang")
	end
	if a.t < wind then
		h.tx, h.ty, h.ta, h.tf, h.fast = H.x + 30, H.y - 60, -0.6, 0.6, 0.15
		return false
	end
	if a.t == wind then
		B.crownOff = true
		B.flyCrown = { x = H.x, y = H.y - HEAD.r, a = 0 }
		B:sfx("shing")
		B:sfx("whoosh")
		h.tx, h.ty, h.tf = H.x + a.dir * 200, -150, 0
	end
	local u = (a.t - wind) / CTHROW.fly
	local loop = math.floor(u)
	local f = u - loop
	local d = (loop % 2 == 1) and -a.dir or a.dir
	local C = B.flyCrown
	if loop >= a.loops then
		B.crownOff, B.flyCrown = false, nil
		B:sfx("clang")
		B:shake(6)
		return true
	end
	C.x = H.x + d * CTHROW.reach * math.sin(math.pi * f)
	C.y = lerp(H.y - HEAD.r, CTHROW.low, math.sin(math.pi * f)) + CTHROW.swing * math.sin(math.pi * 2 * f)
	C.a += 0.5
	bhit(B, "ct" .. a.id .. "-" .. loop, C.x - CTHROW.r, C.y - CTHROW.r * 0.7, C.x + CTHROW.r, C.y + CTHROW.r * 0.7, CTHROW.hit, { dirX = d })
	if a.t % 10 == 0 then B:sfx("whoosh") end
	return false
end
--- HEAD SPIN: HEADS UP! - he hurls his head down; for 15 s it rolls after you (hit it and it's knocked back), then he fetches it.
function K.atk_hroll(B, a)
	local home = headHome(B)
	local R, fin, h = HROLL.r, HROLL.lift + HROLL.time, B.hands[2]
	if a.t == 1 then
		B:say(home.x, home.y - 120, "HEADS UP!", 0xff9a6a)
		B:sfx("laugh")
	end
	if a.t < HROLL.lift then
		for _, q in B.hands do q.tx, q.ty, q.ta, q.tf, q.fast = home.x + q.side * 56, home.y, -q.side * 0.9, 0.6, 0.15 end
		return false
	end
	if a.t == HROLL.lift then
		local tg = B:nearest(home.x)
		local d = (tg and tg.x < home.x) and -1 or 1
		B.headFall = { x = home.x, y = home.y, vx = d * 3, vy = -3, rest = false }
		B.rolling = true
		B:sfx("whoosh")
		B:sfx("bighit")
		for _, q in B.hands do q.tx, q.ty, q.tf = q.side * 200, -160, 0.2 end
	end
	local F = B.headFall
	if a.t < fin then
		F.vy += 0.42
		F.x += F.vx
		F.y += F.vy
		if F.y >= -R then
			if F.vy > 3 then
				B:sfx("bighit")
				B:shake(5)
			end
			F.y = -R
			F.vy = F.vy > 3 and -F.vy * 0.35 or 0
			local tg = B:nearest(F.x)
			local mx = HROLL.max * (B.powered > 0 and 1.2 or 1)
			if tg then F.vx = clamp(F.vx + sign(tg.x - F.x) * HROLL.accel, -mx, mx) end
			if tg and tg.y < -60 and (a.t - HROLL.lift) % HROLL.hop == 0 then
				F.vy = HROLL.hopV
				B:sfx("whoosh")
			end
		end
		local edge = math.min(HROLL.edge, platforms(B)[1].x2 - HROLL.r)
		if math.abs(F.x) > edge then
			F.x = sign(F.x) * edge
			F.vx = -F.vx * 0.6
			B:sfx("clang")
			B:shake(6)
		end
		B.headSpin += F.vx / R
		if a.t % 24 == 0 then B:sfx("rumble") end
		bhit(B, "hr" .. a.id .. "-" .. (a.t // HROLL.rehit), F.x - R, F.y - R, F.x + R, F.y + R, HROLL.hit, { dirX = sign(F.vx) ~= 0 and sign(F.vx) or 1 })
		for _, q in B.hands do q.tx, q.ty, q.tf, q.fast = q.side * 200 + math.sin(B.mt * 0.05 + q.side) * 20, -150, 0.4, 0.06 end
		return false
	end
	B.rolling = false -- fetching it back
	local f = a.t - fin
	F.vx *= 0.88
	F.vy += 0.42
	F.x += F.vx
	F.y = math.min(-R, F.y + F.vy)
	if F.y >= -R then F.vy = 0 end
	B.headSpin += F.vx / R
	if f < HROLL.fetch then
		h.tx, h.ty, h.ta, h.tf, h.fast = F.x, F.y + 46, 0, 0.6, 0.15
		return false
	end
	if f == HROLL.fetch then
		B:sfx("clang")
		a.from = { x = F.x, y = F.y }
	end
	local k = ease((f - HROLL.fetch) / HROLL.back)
	F.x = lerp(a.from.x, home.x, k)
	F.y = lerp(a.from.y, home.y, k) - math.sin(k * math.pi) * 60
	h.tx, h.ty = F.x, F.y + 50
	B.headSpin = lerp(B.headSpin, math.round(B.headSpin / (math.pi * 2)) * math.pi * 2, 0.2)
	if k >= 1 then
		B.headFall, B.headSpin = nil, 0
		B:sfx("bighit")
		B:shake(10)
		restHands(B)
		return true
	end
	return false
end

--------------------------------------------------------------------------- the cutscenes
function K.cutStep(B)
	B.mt += 1
	if B.whiteT > 0 then B.whiteT -= 1 end
	if B.geyser and B.geyser > 0 then B.geyser -= 1 end
	local k = B.cut.kind
	if k == "decap" then
		decapStep(B)
	elseif k == "dive" then
		diveInStep(B)
	elseif k == "burst" then
		burstStep(B)
	else
		crownStep(B)
	end
	stepHands(B)
	B.v.shake *= 0.85
end

--------------------------------------------------------------------------- players' hits on things
function K.strikeExtra(B, hbs)
	if B.dying > 0 or B.m.over then return end
	local function over(hb, x, y, r) return hb.owner and hb.x1 < x + r and hb.x2 > x - r and hb.y1 < y + r and hb.y2 > y - r end
	if B.inside then -- (the heart's bolts pop)
		for _, b in B.bolts do
			for _, hb in hbs do
				if over(hb, b.x, b.y, BOLT.r + 4) then
					b.dead = true
					B:puff(b.x, b.y, 0xd8c0ff, 8)
					B:sfx("glass")
					break
				end
			end
		end
		B.bolts = filter(B.bolts, function(b) return not b.dead end)
	end
	for _, s in B.stars do
		if s.st == "free" or s.st == "fall" then
			for _, hb in hbs do
				if over(hb, s.x, s.y, STAR.r + 4) then
					strikeStar(B, s, hb.owner)
					break
				end
			end
		end
	end
end

--------------------------------------------------------------------------- every frame
function K.step(B)
	B.mt += 1
	if B.whiteT > 0 then B.whiteT -= 1 end
	if B.geyser and B.geyser > 0 then B.geyser -= 1 end
	if B.dying == 0 then
		stepHazards(B)
		if B.headless then
			stepHeadless(B)
		elseif B.brk > 0 then -- THE EVENT HORIZON is shattered: he hangs there, open
			B.brk -= 1
			B.atk, B.wait, B.devouring = nil, math.max(B.wait, B.brk + 20), false
			B.v.mouth *= 0.9
			B.v.slump = lerp(B.v.slump, 1, 0.08)
			B.v.shell = math.max(0, B.v.shell - 0.1)
			for _, h in B.hands do h.tx, h.ty, h.ta, h.tf, h.fast = h.side * 205, -26, h.side * 1.4, 0.1, 0.08 end
			if B.brk % 40 == 0 then B:sfx("rumble") end
			if B.brk == 90 then B:say(0, -150, "THE VOID IS CLOSING!", 0xc8a8ff) end
			if B.brk == 0 then
				B:sfx("summon")
				B:sfx("roar")
				B:shake(8)
				B.wait = 50
			end
		elseif B.crowned then
			B.v.slump = lerp(B.v.slump, KING.slump, 0.06)
			B.v.shell = 0
			stepKing(B)
		else
			B.v.slump = lerp(B.v.slump, 0, 0.06)
			B.v.shell = math.min(1, B.v.shell + 0.04)
		end
		if not B.low and not B.headless and not B.crowned and B.hp <= B.max * LOW.at then
			B.low = true
			B:say(0, -240, "THE LAST LIGHT", 0xff9a6a)
			B:sfx("roar")
		end
		if B.atk == nil and B.brk == 0 then B.v.mouth *= 0.9 end
		if B.headless then stepHeartFx(B) end
		stepStars(B)
		B.waves = stepWaves(B, B.waves, SLAM.wave)
		B.rings = stepRingList(B, B.rings, NOVA.speed, NOVA.gap, NOVA.hit)
		stepComets(B)
		stepBall(B)
		stepMoons(B)
	else
		B.stars = filter(B.stars, function(s) return s.st == "shot" end)
		if B.crowned then stepChaos(B, nil) end
	end
	stepMeteors(B)
	stepHands(B)
	B.v.shake *= 0.85
	if B.v.shake < 0.2 then B.v.shake = 0 end
	B.ecl = lerp(B.ecl, (B.phase == 2 and B.dying == 0) and 1 or 0, 0.02)
end

--------------------------------------------------------------------------- his death
function K.deathLen(B) return B.crowned and MOLT.len or DIE.len end
function K.onDeath(B)
	if B.headless or B.crowned then heartClear(B) end
	B.cbeam, B.flyCrown, B.crownOff, B.ball, B.planetOut, B.moons = nil, nil, false, nil, false, nil
	B.meteors, B.waves, B.rings, B.comets, B.cons, B.well, B.nova, B.devouring, B.brk, B.flare, B.hzA = {}, {}, {}, {}, nil, nil, nil, false, 0, nil, nil
	B.stars = filter(B.stars, function(s) return s.st == "shot" end)
	B.chaosHz = {}
end
--- The freed stars: they burst out and slow down; at a moment they're joined into constellations.
local function freeStars(B, origin, up)
	local R = seeded(9)
	for i = 1, 120 do
		local q, s
		if up then
			q, s = -math.pi / 2 + (R() - 0.5) * 2.4, 3 + R() * 12
		else
			q, s = R() * math.pi * 2, 4 + R() * 14
		end
		table.insert(B.freed, { x = origin.x + (up and (R() - 0.5) * 200 or 0), y = origin.y, vx = math.cos(q) * s, vy = math.sin(q) * s * (up and 1 or 0.8) - (up and 0 or 1), p = R() * 6, s = R() < 0.2 and 2 or 1,
			c = ({ 0xffffff, 0xffe070, 0xa8c8ff, 0xffb0e0 })[((i - 1) % 4) + 1] })
	end
end
local function linkStars(B)
	B.links = {}
	local n = 0
	for i, a in B.freed do
		for j2 = i + 1, math.min(#B.freed, i + 8) do
			local b = B.freed[j2]
			if hypot(a.x - b.x, a.y - b.y) < 70 then
				n += 1
				if n % 2 == 1 then table.insert(B.links, { i, j2 }) end
				break
			end
		end
	end
end
--- THE STAR KING's molten death: his head explodes, the lava melts him into a pool, the stars rise home.
local function kingDeath(B)
	local d, v = B.dying, B.v
	local H = joints(B).head
	B.cbeam, B.flyCrown, B.crownOff, B.charging, B.chaosHz = nil, nil, false, false, {}
	if B.headFall then B.headFall, B.headSpin, B.rolling = nil, 0, false end -- (killed mid HEAD SPIN: it snaps home)
	if d < MOLT.boom then
		v.shake = 2 + d * 0.06
		B.lava = d / MOLT.boom
		B.crownGlow = 1 + math.sin(d * 0.6)
		for _, h in B.hands do h.tx, h.ty, h.ta, h.tf, h.fast = H.x + h.side * 58, H.y + 10, -h.side * 0.9, 0.6, 0.12 end
		if d == 10 then B:say(H.x, H.y - 120, "NO... MY CROWN... MY STARS...", 0xffb090) end
		if d % 12 == 0 then
			B:sfx("rumble")
			B:shake(4)
		end
	elseif d == MOLT.boom then
		B.headGone, B.lava = true, 0
		B.boomFx = { x = H.x, y = H.y, t = 0 }
		B.whiteT = 30
		B:sfx("bighit")
		B:sfx("thunder")
		B:sfx("flame")
		B:sfx("glass")
		B:shake(24)
		B:puff(H.x, H.y, 0xff8a1a, 24)
		B:puff(H.x, H.y, 0xffd060, 20)
	end
	if B.boomFx then B.boomFx.t += 1 end
	if d > MOLT.boom then
		local k = clamp((d - MOLT.melt[1]) / (MOLT.melt[2] - MOLT.melt[1]), 0, 1)
		B.melt, B.pool, v.shake = ease(k), k, 1.5 * (1 - k)
		for _, h in B.hands do h.tx, h.ty, h.ta, h.tf, h.fast = h.side * (190 + k * 40), lerp(-150, 60, k), h.side * 1.6, 0.5, 0.04 end
		v.vis = 1 - math.max(0, (d - (MOLT.melt[2] - 70)) / 70)
		if d % 24 == 0 and k < 1 then B:sfx("flame") end
	end
	if d == MOLT.stars then
		B:sfx("ding")
		B:sfx("summon")
		B.newStar = { x = 0, y = -150 }
		freeStars(B, { x = 0, y = -10 }, true)
	end
	for _, s in B.freed do
		s.vx *= 0.955
		s.vy *= 0.955
		s.x += s.vx
		s.y += s.vy
	end
	if d == MOLT.stars + 60 then linkStars(B) end
	if d == MOLT.stars + 50 then
		B:sfx("ding")
		B:say(0, -170, "SOMEWHERE IN THE STARS...", 0xffe070)
	end
end
--- THE STARS COME HOME: he convulses, light cracks out of his heart; he implodes into it - a white flash - and every star
--- he ever swallowed bursts back out into the sky, joining into constellations.
function K.stepDeath(B)
	if B.crowned then return kingDeath(B) end
	local d, v = B.dying, B.v
	local j = joints(B)
	v.shell = math.max(0, v.shell - 0.05)
	if d < DIE.implode then
		v.shake = 3 + d * 0.05
		v.slump = lerp(v.slump, 0.3, 0.05)
		v.mouth = 0.6 + math.sin(d * 0.3) * 0.3
		for i, h in B.hands do h.tx, h.ty, h.tf, h.ta = h.side * (190 + math.sin(d * 0.2 + i) * 20), -280 + math.cos(d * 0.17 + i) * 30, 0.7 + math.sin(d * 0.4) * 0.3, h.side * 0.4 end
		if d % 14 == 0 then
			B:sfx("rumble")
			B:shake(5)
		end
		if d == 30 then B:say(j.head.x, j.head.y - 10, "NO... THE LIGHT... IT BURNS...", 0xe0d4ff) end
	elseif d < DIE.flash then
		local k = (d - DIE.implode) / (DIE.flash - DIE.implode)
		v.scale = math.max(0.01, 1 - k * k)
		v.shake = 8 * (1 - k)
		if d == DIE.implode then
			B:sfx("summon")
			B:sfx("roar")
		end
	else
		v.scale, v.vis = 0, 0
		if d == DIE.flash then
			B:sfx("bighit")
			B:sfx("thunder")
			B:sfx("ding")
			B:shake(18)
			B.whiteT = 40
			freeStars(B, { x = j.heart.x, y = j.heart.y }, false)
			B:say(j.heart.x, j.heart.y - 20, "...SO... BRIGHT...", 0xfff0b0)
		end
		for _, s in B.freed do
			s.vx *= 0.955
			s.vy *= 0.955
			s.x += s.vx
			s.y += s.vy
		end
		if d == DIE.flash + 60 then linkStars(B) end
		if d == DIE.flash + 70 then
			B:sfx("ding")
			B:say(j.heart.x, j.heart.y - 10, "THE STARS COME HOME", 0xffe070)
		end
	end
end

--------------------------------------------------------------------------- what the screens get
local R = math.round
local function r2(x) return R(x * 100) / 100 end
function K.snapView(B)
	local v = B.v
	local j = joints(B)
	local out = {
		t = B.mt, vx = r2(v.x), sl = r2(v.slump), mo = r2(v.mouth), ey = r2(v.eye), co = r2(v.corona), vi = r2(v.vis), sh = r2(v.shell), scl = r2(v.scale), shk = r2(v.shake), sk = r2(v.sink), ev = r2(v.evil),
		ecl = r2(B.ecl), ph = B.phase, lo = B.low and 1 or 0, cr = B.cracks, nd = need(B), brk = B.brk, wt = B.whiteT, dy = B.dying, dv = B.devouring and 1 or 0,
		hd = j.head, hs = r2(B.headSpin), mb = r2(B.mawBig), nc = r2(B.neckCrack), hl = B.headless, hg = B.headGone and 1 or 0, cw = B.crowned and 1 or 0,
		-- (Renderer: 1 = the cavern inside him instead of the observatory, 2 = no captured arena - the screens draw it, broken)
		lost = B.inside and 1 or ((B.crowned or B.cut and B.cut.kind == "crown") and 2 or 0),
	}
	out.h = {}
	for i, h in B.hands do out.h[i] = { R(h.x), R(h.y), r2(h.a), r2(h.fist), r2(h.glow) } end
	if #B.stars > 0 then
		out.s = {}
		for _, s in B.stars do
			local tr = {}
			for k2 = 1, #s.trail, 2 do table.insert(tr, { R(s.trail[k2][1]), R(s.trail[k2][2]) }) end
			table.insert(out.s, { R(s.x), R(s.y), s.st, s.life, tr, s.id })
		end
	end
	if #B.meteors > 0 then
		out.me = {}
		for _, m in B.meteors do table.insert(out.me, { R(m.tx), m.t, R(m.x), R(m.y), m.side }) end
		out.mw = sp(B, FALL.warn)
	end
	if #B.waves > 0 then
		out.wv = {}
		for _, w in B.waves do table.insert(out.wv, { R(w.x), w.dir, w.t }) end
	end
	if #B.rings > 0 then
		out.rg = {}
		for _, r in B.rings do table.insert(out.rg, { R(r.x), R(r.y), R(r.r), r2(r.gaps[1]), r2(r.gaps[2]) }) end
	end
	if #B.comets > 0 then
		out.cm = {}
		for _, c in B.comets do table.insert(out.cm, { R(c.x), R(c.y), r2(c.vx), r2(c.vy) }) end
	end
	if B.flare then out.fl = { B.flare.s, B.flare.y, R(B.flare.x), B.flare.t } end
	if B.well then out.wl = { R(B.well.x), R(B.well.y), r2(B.well.k) } end
	if B.cons then
		local pts = {}
		for _, p in B.cons.pts do table.insert(pts, { R(p.x), R(p.y) }) end
		out.cn = { pts, B.cons.t, B.cons.W or 0 }
	end
	if B.nova then out.nv = { R(B.nova.x), R(B.nova.y), r2(B.nova.k) } end
	if B.ball then out.bl = { R(B.ball.x), R(B.ball.y), r2(B.ball.r), r2(B.ball.spin), B.ball.st } end
	if B.planetOut then out.po = 1 end
	if B.moons then
		out.mn = {}
		for _, m in B.moons do
			local tr = {}
			for _, q in m.trail do table.insert(tr, { R(q[1]), R(q[2]) }) end
			table.insert(out.mn, { R(m.x), R(m.y), r2(m.a), m.side, tr })
		end
	end
	if B.headFall then out.hf = { R(B.headFall.x), R(B.headFall.y) } end
	if B.cut then out.cut = { B.cut.kind, B.cut.t } end
	if #B.freed > 0 then
		out.fr = {}
		for _, s in B.freed do table.insert(out.fr, { R(s.x), R(s.y), s.s, s.c }) end
		out.lk = B.links
	end
	-- inside him
	local S = B.heartS
	if S then
		local ep = S.ep or MOODS.watch
		out.hs2 = { R(S.x), R(S.y), r2(beatK(S)), r2(S.squeeze), r2(S.open), r2(S.look.x), r2(S.look.y), S.lid, S.popped, r2(S.bump), S.stunned and 1 or 0, S.flat, r2(S.flood), S.eyeGone and 1 or 0, r2(S.eyeCrack or 0), r2(S.charge or 0),
			{ r2(ep.top), r2(ep.bot), r2(ep.brow), r2(ep.pupil), r2(ep.glow), r2(ep.shake), r2(ep.tear or 0), r2(ep.smile or 0), r2(ep.spiral or 0) }, S.dead and 1 or 0 }
		if #S.tears > 0 then
			out.ht = {}
			for _, d in S.tears do table.insert(out.ht, { R(d.x), R(d.y) }) end
		end
		out.mad = B.hMad and 1 or 0
	end
	if #B.bolts > 0 then
		out.bo = {}
		for _, b in B.bolts do
			local tr = {}
			for k2 = 1, #b.trail, 2 do table.insert(tr, { R(b.trail[k2][1]), R(b.trail[k2][2]) }) end
			table.insert(out.bo, { R(b.x), R(b.y), tr })
		end
	end
	if #B.lashes > 0 then
		out.la = {}
		for _, L in B.lashes do table.insert(out.la, { L.s, L.y, L.t, R(L.x) }) end
		out.lw = sp(B, LASH.warn)
	end
	if #B.vrings > 0 then
		out.vr = {}
		for _, r in B.vrings do table.insert(out.vr, { R(r.x), R(r.y), R(r.r), r2(r.gaps[1]), r2(r.gaps[2]) }) end
	end
	if #B.grasps > 0 then
		out.gr = {}
		for _, G in B.grasps do table.insert(out.gr, { R(G.x), G.t }) end
		out.gw = sp(B, GRASP.warn)
	end
	if #B.hwaves > 0 then
		out.hw = {}
		for _, w in B.hwaves do table.insert(out.hw, { R(w.x), w.dir, w.t }) end
	end
	if B.gaze then out.gz = { R(B.gaze.x), R(B.gaze.y), r2(B.gaze.ux), r2(B.gaze.uy), B.gaze.st } end
	if B.flatS then
		local bs = {}
		for _, b in B.flatS.beats do table.insert(bs, { R(b.x), b.t }) end
		out.ft = { R(B.flatS.x), B.flatS.phase, B.flatS.ft, bs, B.flatS.t }
	end
	-- THE STAR KING
	if B.crowned or B.crownK > 0 then out.kg = { r2(B.crownK), r2(B.crownGlow), B.powered > 0 and 1 or 0, B.charging and 1 or 0, B.crownOff and 1 or 0, r2(B.melt), r2(B.pool), r2(B.lava), B.kingLast and 1 or 0 } end
	if B.flyCrown then out.fc = { R(B.flyCrown.x), R(B.flyCrown.y), r2(B.flyCrown.a) } end
	if B.cbeam then out.cb = { R(B.cbeam.x), R(B.cbeam.y), r2(B.cbeam.ux), r2(B.cbeam.uy), B.cbeam.st } end
	if B.boomFx then out.bf = { R(B.boomFx.x), R(B.boomFx.y), B.boomFx.t } end
	if B.newStar then out.ns = 1 end
	if B.chaos > 0 then
		out.ch = r2(B.chaos)
		local ruin = {}
		for id in B.ruin do table.insert(ruin, id) end
		out.ru = ruin
		local P = platforms(B)[1]
		out.fw = R(P.x2)
		if #B.debris > 0 then
			out.db = {}
			for _, d in B.debris do table.insert(out.db, { R(d.x), R(d.y), r2(d.a), R(d.s), d.c }) end
		end
		if #B.fcracks > 0 then out.fk = B.fcracks end
		if B.crumble then out.cu = { B.crumble.what, B.crumble.t } end
		if #B.chaosHz > 0 then
			out.cz = {}
			for _, z in B.chaosHz do
				if z.k == "rock" then
					table.insert(out.cz, { "rock", R(z.x), R(z.y), z.t, z.c })
				else
					table.insert(out.cz, { "shoot", R(z.x0), R(z.y0), R(z.x1), R(z.y1), z.t, z.hx and R(z.hx) or nil, z.hy and R(z.hy) or nil })
				end
			end
		end
	end
	if B.geyser and B.geyser > 0 then out.gy = B.geyser end
	return out
end
function K.view() end

require(script.Parent.VesperionDraw).attach(K)

return K
