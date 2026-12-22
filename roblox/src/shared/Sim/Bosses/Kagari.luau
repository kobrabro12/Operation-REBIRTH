-- KAGARI, THE MASK HUNTER (boss X) on THE NEON ROOFTOP - port of src/stage/kagariBossStage.js, kagariBrick.js and
-- kagariNeon.js. An anime devil hunter (an original character) with a belt of demon masks: the one he wears decides
-- his moves - KITSUNE (foxfire, blink strikes), SAME (shark dive, tide cut), ONI (overhead cleave, crimson crescents),
-- TENGU (gale feathers, cyclone), KUMO (silk snare, spider drop), HOLLOW (grasping dark, the gaze), RAIJIN (call the
-- storm, chain arc), DOKU (miasma, venom pools), YAMI (event horizon, void cannon); every mask keeps DRAW CUT and
-- CROSS SLASH. Every few attacks he SWAPS masks (his bare face takes x1.8).
--   Cutscenes (the match holds still - `B.cut` + `m.frozen`): TAKE A HIT at 3/4 health (he puts on HLB - HIT LIKE A
--   BRICK: CONDEMNED, BRICK WALL, CAVE-IN; its chops leave you STUNNED - the hit's `daze`), THE FOURTH MASK at half
--   (the KAIJU: GROUND POUND, RAMPAGE, ROAR, CORE BEAM, CLAW COMBO, KAIJU FOXFIRE; the core is the weak point), CLASH
--   at 1/4 (then he's STAGGERED); against VANTA / GNASH the NEON cutscene, 30 s of NEON RESONANCE and the NEON mask
--   (RAY, LANCE, OVERDRIVE - anyone in its beam is KO'd); against NULL only the talk.
--   His death: DEMASKED. Arena hazards: NEON SIGN, STEAM VENT.
-- The Sprite Fusion effects of RAIJIN / DOKU / YAMI and the NEON beam are drawn by KagariDraw with Gfx (the hits here
-- are the web game's own).

local K = {}
K.NAME, K.SHORT, K.TITLE, K.COLOR, K.COINS = "KAGARI, THE MASK HUNTER", "KAGARI", "THE DEVIL HUNTER WITH ELEVEN FACES", 0xff2a4a, 960
K.BLURB = "A DEVIL HUNTER ON A ROOFTOP IN THE RAIN. TEN DEMON MASKS AND ONE BRICK - AND THE ONE HE WEARS DECIDES HOW HE FIGHTS."
K.TAUNTS = { "TOO SLOW. THE FOX SAW THAT COMING.", "ANOTHER DEVIL FOR THE BELT.", "GO HOME. IT'S RAINING." }
K.HP, K.W, K.H = 640, 90, 140
K.rageLine = false -- (THE FOURTH MASK plays instead)

local MASKS = {
	fox = { name = "KITSUNE", sub = "THE FOX MASK", col = 0xf6f2ea, acc = 0xd8203a, aura = 0x5ab8ff, moves = { "foxfire", "blink", "iai", "foxfire" } },
	shark = { name = "SAME", sub = "THE SHARK MASK", col = 0x3a8aa8, acc = 0xeaf6ff, aura = 0x3ae0ff, moves = { "dive", "tide", "cross", "dive" } },
	oni = { name = "ONI", sub = "THE DEMON MASK", col = 0xc8202a, acc = 0xf2c84a, aura = 0xff3a2a, moves = { "cleave", "crimson", "iai", "cross" } },
	tengu = { name = "TENGU", sub = "THE CROW MASK", col = 0xd02a2a, acc = 0x15121c, aura = 0x9ad8ff, moves = { "gale", "cyclone", "cross", "gale" } },
	kumo = { name = "KUMO", sub = "THE SPIDER MASK", col = 0x3a1e4a, acc = 0xff3aa8, aura = 0xc05aff, moves = { "web", "drop", "iai", "drop" } },
	hollow = { name = "HOLLOW", sub = "THE CURSED MASK", col = 0xe8e4f0, acc = 0x8a2aff, aura = 0x8a2aff, moves = { "curse", "gaze", "cross", "curse" } },
	raijin = { name = "RAIJIN", sub = "THE THUNDER MASK", col = 0x22285a, acc = 0xffe04a, aura = 0xffe04a, moves = { "thunder", "chain", "iai", "thunder" } },
	doku = { name = "DOKU", sub = "THE POISON MASK", col = 0x3a6a2a, acc = 0xc8ff4a, aura = 0x8aff4a, moves = { "miasma", "venom", "cross", "miasma" } },
	yami = { name = "YAMI", sub = "THE VOID MASK", col = 0x0e0a16, acc = 0xb06aff, aura = 0xa04aff, moves = { "void", "cannon", "iai", "void" } },
	neon = { name = "NEON", sub = "THE NEON DEVIL", col = 0x0a0a14, acc = 0x3af0ff, aura = 0xff3ab8, moves = { "ray", "lance", "ray", "iai" } },
	hlb = { name = "HLB", sub = "HIT LIKE A BRICK", col = 0xa8442a, acc = 0xffd8a8, aura = 0xff7a3a, moves = { "hammer", "wall", "rubble", "hammer" } },
}
local ORDER = { "fox", "shark", "oni", "tengu", "kumo", "hollow", "raijin", "doku", "yami" }
local BELT = { "fox", "shark", "oni", "tengu", "kumo", "hollow", "raijin", "doku", "yami", "hlb", "neon", "kaiju" }
-- his body: bone lengths, walk speed, how far he may roam
local DM = { thigh = 25, shin = 27, torso = 38, neck = 6, head = 12, upper = 21, fore = 21, blade = 76, walk = 2.6, range = 252 }
local LEGS = { t1 = 0.28, s1 = 0.02, t2 = -0.26, s2 = -0.34 }
local POSES = {
	idle = { lean = 0.08, head = 0.02, u1 = 0.35, f1 = 1.1, u2 = -0.15, f2 = 0.2, sw = 2.7 },
	stance = { lean = 0.22, head = -0.05, u1 = 1.0, f1 = 1.7, u2 = 0.6, f2 = 1.6, sw = 1.15, t1 = 0.55, s1 = -0.1, t2 = -0.5, s2 = -0.7 },
	draw = { lean = 0.5, head = -0.15, u1 = -0.35, f1 = 0.5, u2 = 0.3, f2 = 1.2, sw = 3.75, t1 = 0.85, s1 = -0.15, t2 = -0.75, s2 = -1.15 },
	cut = { lean = 0.35, head = -0.1, u1 = 1.85, f1 = 1.9, u2 = -0.6, f2 = -0.3, sw = 1.85, t1 = 0.95, s1 = 0.15, t2 = -0.8, s2 = -0.75 },
	up = { lean = -0.12, head = -0.25, u1 = 2.9, f1 = 3.1, u2 = 2.6, f2 = 2.9, sw = -0.3 },
	down = { lean = 0.55, head = 0.1, u1 = 1.25, f1 = 1.15, u2 = 1.1, f2 = 1.0, sw = 2.65, t1 = 0.9, s1 = 0.1, t2 = -0.7, s2 = -1.0 },
	s1 = { lean = 0.28, head = 0, u1 = 1.7, f1 = 1.5, u2 = -0.4, f2 = -0.1, sw = 2.1, t1 = 0.6, s1 = 0.0, t2 = -0.5, s2 = -0.6 },
	s2 = { lean = -0.08, head = -0.2, u1 = 2.5, f1 = 2.7, u2 = -0.5, f2 = -0.2, sw = 0.5 },
	mask = { lean = 0.05, head = 0.15, u1 = 0.3, f1 = 0.8, u2 = 2.5, f2 = 3.6, sw = 2.8 },
	throw = { lean = 0.4, head = 0, u1 = 2.0, f1 = 1.8, u2 = -0.7, f2 = -0.4, sw = 1.5, t1 = 0.7, s1 = 0.0, t2 = -0.6, s2 = -0.8 },
	crouch = { lean = 0.3, head = 0.1, u1 = 0.6, f1 = 1.3, u2 = 0.2, f2 = 0.6, sw = 2.4, t1 = 1.2, s1 = -0.3, t2 = -0.9, s2 = -1.6 },
	air = { lean = 0.1, head = 0, u1 = 1.2, f1 = 1.6, u2 = 0.4, f2 = 1.0, sw = 1.4, t1 = 0.9, s1 = -0.6, t2 = 0.2, s2 = -1.1 },
	kneel = { lean = 0.55, head = 0.45, u1 = 0.9, f1 = 0.9, u2 = 0.4, f2 = 0.6, sw = 2.9, t1 = 1.5, s1 = 0.0, t2 = -0.1, s2 = -1.65 },
	roar = { lean = -0.25, head = -0.55, u1 = 1.3, f1 = 0.6, u2 = 1.3, f2 = 0.6, sw = 2.6, t1 = 0.5, s1 = 0, t2 = -0.5, s2 = -0.6 },
	claw = { lean = 0.45, head = 0.05, u1 = 2.0, f1 = 1.6, u2 = 0.9, f2 = 1.3, sw = 1.9, t1 = 0.7, s1 = 0, t2 = -0.6, s2 = -0.8 },
	pound = { lean = 0.15, head = -0.2, u1 = 2.8, f1 = 3.0, u2 = 2.8, f2 = 3.0, sw = 0.2, t1 = 0.9, s1 = -0.9, t2 = -0.2, s2 = -1.2 },
}
local POSE_KEYS = { "lean", "head", "u1", "f1", "u2", "f2", "sw", "t1", "s1", "t2", "s2" }
local SWAP = { every = 3, off = 10, on = 24, len = 44, bare = 1.8 }
local IAI = { near = 190, wind = 36, dash = 270, fast = 7, hit = { 13, { 38, 6.2, 0.9 } }, late = { 5, { 60, 3.5, 0.3 } } }
local CROSS = { reach = 84, hits = { { 9, { 45, 5.4, 0.75 } }, { 10, { 78, 5.8, 0.85 } } } }
local FOX = { n = 5, gather = 40, every = 12, speed = 4.2, turn = 0.07, home = 46, life = 150, r = 10, hit = { 6, { 62, 4.2, 0.5 } } }
local BLINK = { n = 3, warn = 22, behind = 46, hit = { 9, { 42, 5.6, 0.8 } } }
local DIVE = { sink = 20, chase = 80, speed = 3.4, warn = 20, fin = { 4, { 70, 3.2, 0.2 } }, hit = { 14, { 86, 6.6, 0.95 } } }
local TIDE = { wind = 18, gap = 34, speed = 6, h = 30, life = 70, hit = { 8, { 60, 5.2, 0.6 } } }
local CLEAVE = { rise = 30, hang = 14, fall = 8, r = 66, hit = { 15, { 80, 6.8, 1.0 } }, wave = { speed = 7, life = 40, h = 26, hit = { 8, { 62, 5, 0.6 } } } }
local CRIMSON = { wind = 18, every = 22, speed = 7.5, ys = { -16, -62, -16 }, hit = { 9, { 40, 5.4, 0.7 } } }
local GALE = { rise = 22, volleys = 2, gap = 20, n = 5, spread = 0.5, speed = 6.5, hit = { 6, { 50, 4.4, 0.55 } } }
local CYCLONE = { wind = 24, life = 150, speed = 1.8, pull = 0.35, reach = 150, w = 26, h = 110, tick = 18, hit = { 3, { 80, 2.4, 0.2 } }, burst = { 9, { 85, 6.2, 0.8 } } }
local WEB = { n = 3, every = 16, speed = 7, w = 70, life = 300, slow = 6, hit = { 5, { 45, 3.6, 0.4 } } }
local DROP = { climb = 26, hang = 40, fall = 9, swing = 60, r = 40, hit = { 12, { 80, 6.2, 0.9 } }, swingHit = { 9, { 40, 5.4, 0.7 } } }
local CURSE = { marks = 3, warn = 44, up = 26, rounds = 2, w = 30, h = 90, hit = { 10, { 88, 6, 0.85 } } }
local GAZE = { open = 40, sweep = 64, w = 16, ys = { -14, -128 }, hit = { 9, { 40, 5, 0.6 } } }
local THUNDER = { n = 5, lead = 37, every = 12, r = 20, hit = { 14, { 80, 6.4, 0.9 } } }
local CHAIN = { wind = 30, hop = 90, hops = 3, hold = 22, w = 12, hit = { 12, { 40, 5.6, 0.8 } } }
local MIASMA = { n = 2, every = 26, land = 30, life = 230, r = 42, tick = 30, slow = 8, hit = { 4, { 80, 2, 0.1 } } }
local VENOM = { n = 3, grow = 34, life = 300, w = 40, tick = 30, slow = 8, hit = { 5, { 80, 2.5, 0.15 } } }
local VOIDH = { y = -110, open = 30, life = 190, pull = 0.42, reach = 260, r = 26, tick = 18, hit = { 6, { 90, 2.5, 0.2 } }, burst = { 14, { 80, 7, 1.0 } }, br = 60 }
local CANNON = { charge = 33, hold = 60, w = 12, hit = { 10, { 30, 5.8, 0.85 } } }
local AGGRO = { wait = 26, waitLow = 14, near = 120, chase = 1.3, follow = 0.45 }
local FOLLOW = { cross = "iai", iai = "cross", blink = "cross", cleave = "crimson", drop = "cross", gale = "iai", claw = "rush", rush = "claw", pound = "claw" }
local STUN = { chop = 110, wave = 70, wall = 80, cave = 80 }
local HAMMER = { near = 110, walk = 90, wind = 84, reach = 50, r = 80, hit = { 30, { 85, 4, 0.3 } }, wave = { speed = 3.4, life = 80, h = 40, hit = { 16, { 80, 3.6, 0.3 } } }, rest = 60 }
local WALL = { wind = 60, speed = 2.4, life = 240, h = 62, w = 20, hit = { 22, { 60, 4, 0.35 } } }
local CAVE = { wind = 56, n = 5, warn = 70, every = 14, s = 20, fall = 0.35, hit = { 24, { 80, 3.8, 0.3 } } }
local CINE = { brickAt = 0.75, clashAt = 0.25 }
local BRICKCUT = { n = 300, line1 = 12, line2 = 70, reach = 120, cutin = 150, on = 196, line3 = 226 }
local CLASH = { n = 230, run = 34, lock = 34, crack = 128, line1 = 60, line2 = 150, stag = 150, mult = 2.6 }
local KAIJU = { size = 1.5, walk = 2.2 }
local POUND = { rise = 26, mark = 46, fall = 10, r = 84, hit = { 18, { 78, 7.2, 1.05 } }, wave = { speed = 8, life = 46, h = 34, hit = { 10, { 60, 5.6, 0.7 } } } }
local RUSH = { wind = 30, speed = 9, hit = { 16, { 35, 7.0, 1.0 } } }
local ROAR = { wind = 24, len = 60, push = 0.9, rocks = 5, warn = 40, hit = { 9, { 80, 5, 0.6 } } }
local BEAM = { charge = 64, fire = 34, w = 22, hit = { 14, { 45, 6.2, 0.9 } } }
local CLAW = { reach = 120, hits = { { 10, { 40, 5.6, 0.8 } }, { 10, { 60, 5.8, 0.8 } }, { 13, { 70, 6.6, 1.0 } } } }
local CORE = { mult = 1.6, charge = 2.2, low = 2.0 }
local LOW = { at = 0.2, fast = 1.25 }
local FORM = { n = 240, kneel = 30, fly = 60, slam = 120, grow = { 122, 172 }, roar = 180 }
local DIE = { burst = 60, shrink = { 70, 150 }, line = 170, len = 330, lines = { { 96, "...HAH. THEY'RE ALL CRACKED." }, { 170, "...NOT BAD, HUNTER." }, { 250, "THE ROOF'S YOURS. FOR TONIGHT." } } }
local SIGN = { warn = 56, fall = 16, w = 60, hit = { 12, { 70, 6, 0.8 } } }
local VENT = { xs = { -118, 112 }, warn = 50, on = 56, hit = { 6, { 88, 5.2, 0.5 } } }
local NEON_COLS = { 0xff3aa8, 0x3af0ff, 0xffe04a, 0xa04aff }
-- the arena's hazards in the fight: frames before the first, between them
local HZ = { first = 1500, gap = 1300 }
-- THE NEON DEVIL (kagariNeon.js): the rivals who carry a piece of it, NEON RESONANCE, RAY, LANCE, OVERDRIVE, the cutscene's beats and lines
local RIVALS = { vanta = { name = "VANTA", cols = { 0x3af0ff, 0xff3ab8 } }, gnash = { name = "GNASH", cols = { 0xc8ff3a, 0xff2a9a } }, null = { name = "NULL", cols = { 0xa060ff, 0xd8b8ff }, talk = true } }
local RES = { len = 1800, superAt = 960, hurt = 1.35, at = 1 }
local RAY = { wind = 16, n = 3, every = 10, speed = 9, r = 9, hit = { 8, { 30, 5, 0.6 } } }
local LANCE = { aim = 30, sweep = 50, w = 10, reach = 440, hit = { 10, { 40, 5.4, 0.7 } } }
local ODRV = { charge = 150, wait = 60, fire = 40, top = -110, rest = 80, tired = 1.5 }
local NCUT = { n = 820, off = 600, cutin = 640, on = 672, last = 700 }
local LINES = {
	vanta = { { 20, "K", "...THAT BLADE. CYAN AND PINK." }, { 130, "R", "YOU'RE THE HUNTER. THE ONE WHO TOOK THE LIGHTS." },
		{ 250, "K", "ELEVEN MINUTES YOUR CITY WENT DARK. THAT WAS NO BLACKOUT - A DEVIL WAS EATING YOUR GRID." },
		{ 380, "K", "I CAUGHT MOST OF IT. THE REST HID IN YOUR SHARD." }, { 480, "R", "THEN IT'S MINE NOW." },
		{ 560, "K", "IT WANTS TO GO HOME. LET'S SEE WHO IT CHOOSES." } },
	gnash = { { 20, "K", "THE ARCADE KID. YOUR SIGNS STILL BUZZ AT NIGHT?" }, { 130, "R", "EVERY ONE OF 'EM LIT UP THE NIGHT THE STAR FELL. DEAD TUBES. NO POWER." },
		{ 250, "K", "THAT WAS THE NEON DEVIL, WAKING UP. I SEALED MOST OF IT IN A MASK." },
		{ 380, "K", "THE PIECE IT LEFT IN YOUR AXE... IT'S BEEN CALLING ALL NIGHT." }, { 480, "R", "THEN COME TAKE IT, MASK MAN." },
		{ 560, "K", "THIRTY SECONDS. THAT'S ALL IT LETS ME HOLD IT." } },
	null = { { 20, "K", "...LATE. YOU WERE ALWAYS LATE." }, { 130, "R", "YOU'RE STILL WEARING THE FOURTH ONE." },
		{ 240, "K", "SOMEBODY HAS TO. THE HOOK'S STILL EMPTY, KID. I NEVER HUNG ANYTHING ON IT." },
		{ 370, "R", "IF IT TAKES YOU AGAIN, I CUT YOU FREE AGAIN." }, { 470, "K", "THAT'S WHY I TAUGHT YOU THE CLICK." },
		{ 560, "K", "BOW, THEN. LET'S SEE IF YOU STILL REMEMBER IT." } },
}
K.DEATH = DIE.len
-- shared with KagariDraw
K.C = { MASKS = MASKS, BELT = BELT, DM = DM, SWAP = SWAP, FOX = FOX, CRIMSON = CRIMSON, CYCLONE = CYCLONE, WEB = WEB, CURSE = CURSE, GAZE = GAZE, THUNDER = THUNDER, CHAIN = CHAIN,
	MIASMA = MIASMA, VENOM = VENOM, VOIDH = VOIDH, CANNON = CANNON, WALL = WALL, BEAM = BEAM, SIGN = SIGN, VENT = VENT, KAIJU = KAIJU, RIVALS = RIVALS, LANCE = LANCE, RAY = RAY, ODRV = ODRV, RES = RES }

local function lerp(a, b, k) return a + (b - a) * k end
local function clamp(v, a, b) return math.max(a, math.min(b, v)) end
local function sign(v) return v > 0 and 1 or (v < 0 and -1 or 0) end
local function hypot(x, y) return math.sqrt(x * x + y * y) end
local function ease(k)
	k = clamp(k, 0, 1)
	return k * k * (3 - 2 * k)
end
local function filter(list, fn)
	local out = {}
	for _, q in list do
		if fn(q) then table.insert(out, q) end
	end
	return out
end

function K.init(B)
	local p = table.clone(LEGS)
	for k2, v2 in POSES.idle do p[k2] = v2 end
	B.k = { x = 120, y = 0, dir = -1, p = p, alpha = 1, size = 1, form = "man", mask = nil, walk = 0, sink = 0, hidden = false }
	B.mt, B.since, B.count = 0, 0, 0
	B.fires, B.slashes, B.waves, B.rocks, B.feathers, B.webs, B.patches, B.hands = {}, {}, {}, {}, {}, {}, {}, {}
	B.cyclone, B.gaze, B.silk, B.walls, B.stag, B.strikes, B.zones, B.hole, B.ray, B.arcs2 = nil, nil, nil, {}, 0, {}, {}, nil, nil, nil
	B.arcs, B.ghosts, B.lines, B.fin, B.beam, B.belt = {}, {}, {}, nil, nil, 1
	B.sign, B.vent, B.imp, B.mark, B.blinkMark, B.charge, B.gazeK = nil, nil, 0, nil, nil, 0, 0
	B.speedLines, B.cutin, B.wordT, B.flashW, B.sub, B.barK, B.barsOn, B.split, B.held, B.orbit = 0, nil, nil, 0, nil, 0, false, nil, nil, nil
	B.next, B.lastAtk, B.worn, B.hlbOn, B.hlbDue, B.clashed, B.low, B.fallen, B.demons, B.glint = nil, nil, {}, false, false, false, false, nil, {}, nil
	B.hzNext, B.hzA, B.hzLast = HZ.first, nil, nil
	B.cut = nil
	-- the NEON DEVIL: is a rival on the roof?
	B.rival = nil
	for _, f in B.m.fighters do
		if f.def and RIVALS[f.def.id] then B.rival = f.def.id end
	end
	B.res, B.neonDone, B.neonOn, B.odFired, B.nShots, B.lance, B.od, B.jp, B.tired, B.neonK = nil, false, false, false, {}, nil, nil, nil, 0, 0
	B.stunned = {}
	B.k.mask = "fox" -- (the intro ends with him putting on the fox mask)
end
--- One of his hits (his own numbers).
local function bhit(B, id, x1, y1, x2, y2, hit, more)
	B:bhit(id, x1, y1, x2, y2, hit[1], hit[2], more)
end
local function living(B)
	return filter(B.m.fighters, function(f) return f.alive and f.state ~= "respawn" end)
end
local function neonRival(B) return B.rival ~= nil and not RIVALS[B.rival].talk end
--- His wind-ups and pauses: the difficulty's speed, and quicker again once THE CORE IS EXPOSED.
local function sp(B, n)
	return math.max(1, math.round(B:sp(n) / (B.low and LOW.fast or 1)))
end

--------------------------------------------------------------------------- his skeleton
--- His skeleton in world space: hips (his lower foot on the floor), chest, head, shoulders / elbows / hands, knees / feet, the sword.
local function joints(B)
	local Kk = B.k
	local p, d, sc = Kk.p, Kk.dir, Kk.size
	local function down(a, l) return { x = math.sin(a) * d * l * sc, y = math.cos(a) * l * sc } end
	local k1, f1, k2, f2 = down(p.t1, DM.thigh), down(p.s1, DM.shin), down(p.t2, DM.thigh), down(p.s2, DM.shin)
	local drop = math.max(k1.y + f1.y, k2.y + f2.y)
	local hip = { x = Kk.x, y = Kk.y + Kk.sink - drop }
	local chest = { x = hip.x + math.sin(p.lean) * d * DM.torso * sc, y = hip.y - math.cos(p.lean) * DM.torso * sc }
	local nl = (DM.neck + DM.head) * sc
	local head = { x = chest.x + math.sin(p.lean + p.head) * d * nl, y = chest.y - math.cos(p.lean + p.head) * nl }
	local function add(a, v) return { x = a.x + v.x, y = a.y + v.y } end
	local s1, s2 = { x = chest.x + d * 7 * sc, y = chest.y + 4 * sc }, { x = chest.x - d * 7 * sc, y = chest.y + 3 * sc }
	local e1 = add(s1, down(p.u1, DM.upper))
	local h1 = add(e1, down(p.f1, DM.fore))
	local e2 = add(s2, down(p.u2, DM.upper))
	local h2 = add(e2, down(p.f2, DM.fore))
	local sv = { x = math.sin(p.sw) * d, y = -math.cos(p.sw) }
	local bl = DM.blade * (Kk.form == "kaiju" and 0.8 or 1) * sc
	local kn1 = add(hip, k1)
	local ft1 = add(kn1, f1)
	local kn2 = add(hip, k2)
	local ft2 = add(kn2, f2)
	return { hip = hip, chest = chest, head = head, s1 = s1, e1 = e1, h1 = h1, s2 = s2, e2 = e2, h2 = h2, kn1 = kn1, ft1 = ft1, kn2 = kn2, ft2 = ft2, sv = sv, tip = { x = h1.x + sv.x * bl, y = h1.y + sv.y * bl } }
end
K.joints = joints
--- Moves his pose part of the way (k) toward a named pose (plus his standing legs where it gives none).
local function aim(B, name, k)
	local P = POSES[name]
	local p = B.k.p
	for _, key in POSE_KEYS do
		local target = P[key]
		if target == nil then target = LEGS[key] end
		if target ~= nil then p[key] = lerp(p[key] or target, target, k) end
	end
end
local function speed(B)
	local Kk = B.k
	if Kk.form == "kaiju" then return KAIJU.walk * (B.low and 1.3 or 1) end
	return DM.walk * (B.phase == 2 and 1.2 or 1) * (Kk.mask == "hlb" and 0.7 or 1)
end
--- His walk: legs swinging, toward x at spd. Returns true once he's there.
local function walkTo(B, x, spd)
	local Kk = B.k
	local dx = clamp(x, -DM.range, DM.range) - Kk.x
	if math.abs(dx) < 6 then return true end
	Kk.dir = sign(dx)
	Kk.x += sign(dx) * math.min(math.abs(dx), spd)
	local prev = Kk.walk
	Kk.walk += spd * 0.08
	local w = math.sin(Kk.walk)
	aim(B, Kk.form == "kaiju" and "roar" or "idle", 0.15)
	local p = Kk.p
	p.lean = Kk.form == "kaiju" and 0.3 or 0.18
	p.t1 = 0.1 + w * 0.6
	p.s1 = p.t1 - 0.3 - math.max(0, -w) * 0.6
	p.t2 = 0.1 - w * 0.6
	p.s2 = p.t2 - 0.3 - math.max(0, w) * 0.6
	if Kk.form == "kaiju" and math.floor(Kk.walk / math.pi) ~= math.floor(prev / math.pi) then
		B:sfx("land")
		B:shake(2.5)
	end
	return false
end
local function faceTo(B, tg)
	if tg then
		local s = sign(tg.x - B.k.x)
		if s ~= 0 then B.k.dir = s end
	end
end
local function nudge(B, n) B.k.x = clamp(B.k.x + B.k.dir * n, -DM.range, DM.range) end
--- Hitboxes along his blade (hilt to tip) for one swing.
local function swordHits(B, id, hit, more)
	local j = joints(B)
	local r = 16 * B.k.size
	for i = 1, 4 do
		local q = i / 4
		local x, y = lerp(j.h1.x, j.tip.x, q), lerp(j.h1.y, j.tip.y, q)
		local m = { dirX = B.k.dir }
		for k2, v2 in more or {} do m[k2] = v2 end
		bhit(B, id .. i, x - r, y - r, x + r, y + r, hit, m)
	end
end
local function aura(B)
	if B.k.form == "kaiju" then return 0xff3a2a end
	return B.k.mask and MASKS[B.k.mask].aura or 0xd8e0ff
end
-- the joints an afterimage keeps (in this order: KagariDraw reads them back)
local GHOST_JOINTS = { "hip", "chest", "head", "s1", "e1", "h1", "s2", "e2", "h2", "kn1", "ft1", "kn2", "ft2", "tip" }
K.GHOST_JOINTS = GHOST_JOINTS
--- A slash arc left in the air, an afterimage, an IMPACT FRAME, a big sound word.
local function arc(B, x, y, r, a0, a1, col) table.insert(B.arcs, { x = x, y = y, r = r, a0 = a0, a1 = a1, col = col, life = 12 }) end
local function ghost(B, col)
	local j = joints(B)
	local flat = {}
	for _, n in GHOST_JOINTS do
		table.insert(flat, j[n].x)
		table.insert(flat, j[n].y)
	end
	table.insert(B.ghosts, { j = flat, life = 12, col = col or aura(B), size = B.k.size })
end
local function impact(B, x, y)
	B.imp = 3
	B.impAt = { x = x, y = y }
end
local function word(B, text, col) B.wordT = { text = text, col = col or 0xffffff, t = 0 } end
--- A line in the letterbox (who speaks, what they say).
local function say(B, text, who, life, col) B.sub = { text = text, who = who or "KAGARI", t = 0, life = life or 90, col = col or 0xff4a5a } end
--- Chunks of roof and sparks where something big lands.
local function debrisBurst(B, x, col)
	B:puff(x, -4, col, 10)
	B:puff(x, -4, 0x4a4a58, 8)
end
local function splash(B, x) B:puff(x, -2, 0x7af0ff, 14) end
local function puffFox(B)
	local j = joints(B)
	B:puff(j.chest.x, j.chest.y, 0x5ab8ff, 14)
end
--- The executioner's-chop flourish (HLB): a glint on the blade's tip.
local function hatchetGlint(B)
	local j = joints(B)
	B.glint = { x = j.tip.x, y = j.tip.y, t = 0 }
	B:sfx("shing")
	B:sfx("laser")
end
--- A chop lands (HLB): red-gold arcs, a flash, sparks, a burst of demon ghosts, a word, an impact frame.
local function hatchet(B, x, y, r, w)
	local j = joints(B)
	table.insert(B.arcs, { x = j.chest.x, y = j.chest.y, r = r, a0 = -2.2, a1 = 1.1, col = 0xff4a1a, life = 16 })
	table.insert(B.arcs, { x = j.chest.x, y = j.chest.y, r = r * 0.8, a0 = -2.0, a1 = 1.0, col = 0xffd060, life = 12 })
	impact(B, x, y)
	B.flashW = 8
	if w then word(B, w, 0xff7a3a) end
	B:puff(x, y, 0xffd040, 14)
	for i = 0, 15 do
		local q = i / 16 * math.pi * 2
		table.insert(B.demons, { x = x, y = y - 10, vx = math.cos(q) * 2.2, vy = math.sin(q) * 1.4 - 1.2, life = 40, max = 40, s = 6 + (i % 3), ph = i, f = math.cos(q) > 0 and 1 or -1 })
	end
end

--- His chest: what the camera, the death and the CPU aim at.
function K.core(B)
	local j = joints(B)
	return { x = j.chest.x, y = j.chest.y }
end
--- Where he can be hit (see the header); nothing while hidden or in a cutscene.
function K.hurt(B)
	local Kk = B.k
	if Kk.hidden or Kk.alpha < 0.5 or B.cut then return {} end
	local j = joints(B)
	local sc = Kk.size
	local hd = 13 * sc
	if Kk.form == "kaiju" then
		local cm = B.stag > 0 and CLASH.mult or ((B.beam and B.beam.st == "charge") and CORE.charge or (B.low and CORE.low or CORE.mult))
		return {
			{ x1 = j.chest.x - 14 * sc, y1 = j.chest.y - 4 * sc, x2 = j.chest.x + 14 * sc, y2 = j.chest.y + 22 * sc, mult = cm, core = true },
			{ x1 = j.head.x - hd, y1 = j.head.y - hd, x2 = j.head.x + hd, y2 = j.head.y + hd, mult = 1 },
			{ x1 = math.min(j.hip.x, j.chest.x) - 26 * sc, y1 = j.chest.y - 12 * sc, x2 = math.max(j.hip.x, j.chest.x) + 26 * sc, y2 = j.hip.y + 10, mult = 0.6 },
			{ x1 = math.min(j.ft1.x, j.ft2.x) - 12, y1 = j.hip.y, x2 = math.max(j.ft1.x, j.ft2.x) + 12, y2 = math.max(j.ft1.y, j.ft2.y), mult = 0.5 },
		}
	end
	local bare = B.atk and B.atk.name == "swap" and B.atk.t > SWAP.off and B.atk.t < SWAP.on + 8
	local m = (B.res and RES.hurt or 1) * (B.tired > 0 and ODRV.tired or 1)
	return {
		{ x1 = j.head.x - hd, y1 = j.head.y - hd - 4, x2 = j.head.x + hd, y2 = j.head.y + hd, mult = (bare and SWAP.bare or 1.3) * m, head = true },
		{ x1 = math.min(j.hip.x, j.chest.x) - 16, y1 = j.chest.y - 6, x2 = math.max(j.hip.x, j.chest.x) + 16, y2 = j.hip.y + 8, mult = 0.9 * m },
		{ x1 = math.min(j.ft1.x, j.ft2.x, j.hip.x) - 10, y1 = j.hip.y, x2 = math.max(j.ft1.x, j.ft2.x, j.hip.x) + 10, y2 = math.max(j.ft1.y, j.ft2.y), mult = 0.7 * m },
	}
end
--- What he'll do: a chained follow-up first, the NEON mask's own, the kaiju's list, a SWAP, or his mask's moves.
function K.pattern(B)
	if B.next then
		local n = B.next
		B.next = nil
		return { n }
	end
	local Kk = B.k
	if Kk.form == "man" then
		if B.res then
			if not B.odFired and B.res.t >= RES.superAt then return { "overdrive" } end
			return { "ray", "lance", "ray", "iai" }
		end
		if Kk.mask == "neon" and B.since < 3 then return B.odFired and { "ray", "lance", "iai" } or { "ray", "lance", "iai", "overdrive" } end
	end
	if Kk.form == "kaiju" then
		if B.low then return { "pound", "rush", "beam", "claw", "roar", "kfox", "beam" } end
		return { "pound", "rush", "roar", "beam", "claw", "kfox" }
	end
	if not Kk.mask or B.since >= SWAP.every then return { "swap" } end
	return MASKS[Kk.mask].moves
end
local function countUp(B, name)
	if name ~= "swap" then B.since += 1 end
	B.count += 1
end
for _, n in { "iai", "cross", "tide", "cleave", "crimson", "cyclone", "drop", "hammer", "wall", "rubble", "chain", "venom", "void", "cannon", "pound", "rush", "roar", "beam", "claw", "dive", "ray", "lance" } do
	K["start_" .. n] = function(B) countUp(B, n) end
end

--- At rest: he faces you, breathes in the rain, stalks in close if you keep away (or sways, STAGGERED).
function K.idle(B)
	local Kk = B.k
	local tg = B:nearest(Kk.x)
	if Kk.y < 0 then
		Kk.y = math.min(0, Kk.y + 8)
		return
	end
	if B.stag > 0 then
		aim(B, "crouch", 0.1)
		Kk.p.lean = 0.7 + math.sin(B.mt * 0.2) * 0.08
		Kk.p.head = 0.4
		return
	end
	if tg and math.abs(tg.x - Kk.x) > AGGRO.near + 30 then
		walkTo(B, tg.x - sign(tg.x - Kk.x) * AGGRO.near, speed(B) * AGGRO.chase)
	else
		faceTo(B, tg)
		if Kk.form == "kaiju" then
			aim(B, "roar", 0.06)
			Kk.p.lean = 0.3 + math.sin(B.mt * 0.05) * 0.05
			Kk.p.head = 0.1 + math.sin(B.mt * 0.04) * 0.1
		else
			aim(B, "stance", 0.1)
			Kk.p.lean = 0.2 + math.sin(B.mt * 0.06) * 0.03
		end
	end
end

--------------------------------------------------------------------------- the masks
--- Picks his next mask: one he hasn't worn since he last went round them all (never the one he has on).
function K.start_swap(B, a)
	if B.k.mask then B.worn[B.k.mask] = true end
	local all = table.clone(ORDER)
	if B.hlbOn then table.insert(all, "hlb") end
	if B.neonOn then table.insert(all, "neon") end
	local left = filter(all, function(m) return not B.worn[m] and m ~= B.k.mask end)
	if #left == 0 then
		B.worn = {}
		left = filter(all, function(m) return m ~= B.k.mask end)
	end
	if B.hlbDue then
		left = { "hlb" }
		B.hlbDue = false
	end
	a.to = left[math.floor(B:rand() * #left) + 1]
	B.since = 0
end
--- MASK SWAP: the old mask comes off (his bare face takes more), the next goes on - a manga CUT-IN with its name.
function K.atk_swap(B, a)
	local Kk, t = B.k, a.t
	aim(B, "mask", 0.18)
	if t == SWAP.off then
		Kk.mask = nil
		B:sfx("whoosh")
	end
	if t == SWAP.on then
		Kk.mask = a.to
		if a.to == "neon" then B.odFired = false end
		B:sfx("shing")
		B:sfx("roar")
		B:shake(4)
		B.cutin = { m = a.to, t = 0 }
		local j = joints(B)
		B:puff(j.head.x, j.head.y, MASKS[a.to].aura, 14)
	end
	return t >= SWAP.len
end

--------------------------------------------------------------------------- any mask
--- DRAW CUT: he walks in, crouches into his draw with a red line across the roof - then he's through you in a flash.
function K.atk_iai(B, a)
	local Kk = B.k
	local tg = B:nearest(Kk.x)
	if a.s == nil then
		if not tg or math.abs(tg.x - Kk.x) < IAI.near or a.t > 70 or walkTo(B, tg.x - sign(tg.x - Kk.x) * IAI.near, speed(B)) then
			a.s = a.t
			faceTo(B, tg)
			a.x0 = Kk.x
			a.x1 = clamp(Kk.x + Kk.dir * IAI.dash, -DM.range, DM.range)
		end
		return false
	end
	local t, w = a.t - a.s, sp(B, IAI.wind)
	if t < w then
		aim(B, "draw", 0.2)
		B.lines = { { x1 = a.x0, x2 = a.x1, y = -34, k = t / w, col = 0xff2a3a } }
		if t == math.round(w * 0.6) then B:sfx("shing") end
		return false
	end
	if t < w + IAI.fast then
		if t == w then
			B:sfx("slash")
			B:sfx("whoosh")
			B.lines = {}
		end
		local k = (t - w + 1) / IAI.fast
		ghost(B)
		Kk.x = lerp(a.x0, a.x1, k)
		aim(B, "cut", 0.6)
		local xa, xb = math.min(a.x0, Kk.x), math.max(a.x0, Kk.x)
		bhit(B, "iai" .. a.id, xa - 10, -70, xb + 10, -2, IAI.hit, { dirX = Kk.dir })
		B.speedLines = 10
		return false
	end
	aim(B, "cut", 0.15)
	if t == w + IAI.fast + 12 then -- the cut opens behind him: SHING
		B:sfx("shing")
		word(B, "SHING!", 0xff5a6a)
		local xa, xb = math.min(a.x0, a.x1), math.max(a.x0, a.x1)
		table.insert(B.arcs, { line = true, x1 = xa, x2 = xb, y = -34, col = 0xff2a3a, life = 14 })
		bhit(B, "iai2" .. a.id, xa, -60, xb, -10, IAI.late, { dirX = Kk.dir })
	end
	return t > w + IAI.fast + 46
end
--- CROSS SLASH: he closes in and cuts an X - a slash, then a rising cut.
function K.atk_cross(B, a)
	local Kk = B.k
	local tg = B:nearest(Kk.x)
	if a.s == nil then
		if not tg or math.abs(tg.x - Kk.x) < CROSS.reach or a.t > 80 or walkTo(B, tg.x - sign(tg.x - Kk.x) * 70, speed(B) * 1.2) then
			a.s = a.t
			faceTo(B, tg)
		end
		return false
	end
	local t, w = a.t - a.s, sp(B, 14)
	local j = joints(B)
	if t < w then
		aim(B, "up", 0.2)
		return false
	end
	if t < w + 6 then
		aim(B, "s1", 0.6)
		nudge(B, 3)
		if t == w then
			B:sfx("slash")
			arc(B, j.chest.x, j.chest.y, 52, -1.6, 0.8, aura(B))
		end
		swordHits(B, "x1" .. a.id, CROSS.hits[1])
		return false
	end
	if t < w + 14 then
		aim(B, "s1", 0.2)
		return false
	end
	if t < w + 20 then
		aim(B, "s2", 0.55)
		nudge(B, 2)
		if t == w + 14 then
			B:sfx("slash")
			arc(B, j.chest.x, j.chest.y, 56, 0.9, -1.2, 0xffffff)
		end
		swordHits(B, "x2" .. a.id, CROSS.hits[2])
		return false
	end
	aim(B, "stance", 0.1)
	return t > w + 50
end

--------------------------------------------------------------------------- KITSUNE
function K.start_foxfire(B, a)
	countUp(B, "foxfire")
	a.n = 0
end
--- FOXFIRE: blue wisps gather round him one by one, then fly at you in turn, homing a little; hit one to pop it.
function K.atk_foxfire(B, a)
	local Kk = B.k
	local j = joints(B)
	local g = sp(B, FOX.gather)
	aim(B, "stance", 0.1)
	if a.t <= g and a.t % math.max(1, g // FOX.n) == 0 and a.n < FOX.n then
		local q = a.n / FOX.n * math.pi * 2
		a.n += 1
		table.insert(B.fires, { st = "orbit", t = 0, x = Kk.x, y = Kk.y - 60, vx = 0, vy = 0, id = B:sid("fox"), q = q })
		B:sfx("flame")
	end
	local i = 0
	for _, f in B.fires do
		if f.st == "orbit" then
			if a.t > g + 10 + i * sp(B, FOX.every) then
				local tg = B:nearest(f.x)
				f.st, f.t = "fly", 0
				local dx, dy = (tg and tg.x or f.x + Kk.dir * 100) - f.x, (tg and tg.y - 26 or f.y) - f.y
				local d = hypot(dx, dy)
				if d == 0 then d = 1 end
				f.vx, f.vy = dx / d * FOX.speed, dy / d * FOX.speed
				B:sfx("whoosh")
			end
			i += 1
		end
	end
	for _, f in B.fires do
		if f.st == "orbit" then
			f.q += 0.06
			f.x, f.y = j.chest.x + math.cos(f.q) * 40, j.chest.y - 20 + math.sin(f.q) * 26
		end
	end
	return a.t > g + 20 + FOX.n * sp(B, FOX.every) + 30
end
local function stepFires(B)
	local keep = {}
	for _, f in B.fires do
		f.t += 1
		if f.st == "fly" then
			if f.t < FOX.home then
				local tg = B:nearest(f.x)
				if tg then
					local a0, a1 = math.atan2(f.vy, f.vx), math.atan2(tg.y - 26 - f.y, tg.x - f.x)
					local da = a1 - a0
					while da > math.pi do da -= math.pi * 2 end
					while da < -math.pi do da += math.pi * 2 end
					local an = a0 + clamp(da, -FOX.turn, FOX.turn)
					local s = hypot(f.vx, f.vy) * 1.01
					f.vx, f.vy = math.cos(an) * s, math.sin(an) * s
				end
			end
			f.x += f.vx
			f.y += f.vy
			local r = (f.big and 1.7 or 1) * FOX.r
			bhit(B, f.id, f.x - r, f.y - r, f.x + r, f.y + r, f.big and { 10, { 62, 5.2, 0.7 } } or FOX.hit, { dirX = sign(f.vx) ~= 0 and sign(f.vx) or 1 })
			if f.t > FOX.life or f.y > 4 or math.abs(f.x) > 600 then f.dead = true end
		end
		if f.st == "orbit" and not (B.atk and (B.atk.name == "foxfire" or B.atk.name == "kfox")) then f.st = "fly" end
		if not f.dead then table.insert(keep, f) end
	end
	B.fires = keep
end
function K.start_blink(B, a)
	countUp(B, "blink")
	a.n, a.ph, a.pt = 0, "out", 0
end
--- BLINK STRIKE: he bursts into blue fire, it flares behind you, and he steps out of it cutting - three times.
function K.atk_blink(B, a)
	local Kk = B.k
	a.pt += 1
	if a.ph == "out" then
		if a.pt == 1 then
			puffFox(B)
			B:sfx("flame")
		end
		Kk.alpha = math.max(0, 1 - a.pt / 6)
		Kk.hidden = a.pt > 6
		if a.pt > 8 then
			local tg = B:nearest(Kk.x)
			local fx = tg and (tg.facing or 1) or 1
			a.x = clamp((tg and tg.x or 0) - fx * BLINK.behind, -DM.range, DM.range)
			a.dir = sign((tg and tg.x or 0) - a.x)
			if a.dir == 0 then a.dir = 1 end
			a.ph, a.pt = "warn", 0
		end
		return false
	end
	if a.ph == "warn" then
		B.blinkMark = { x = a.x, k = a.pt / sp(B, BLINK.warn) }
		if a.pt >= sp(B, BLINK.warn) then
			a.ph, a.pt = "cut", 0
			Kk.x, Kk.dir, Kk.hidden, Kk.alpha, Kk.y = a.x, a.dir, false, 1, 0
			B.blinkMark = nil
			aim(B, "up", 1)
			puffFox(B)
			B:sfx("slash")
		end
		return false
	end
	if a.ph == "cut" then
		aim(B, "s1", 0.5)
		nudge(B, 2)
		if a.pt == 2 then
			local j = joints(B)
			arc(B, j.chest.x, j.chest.y, 50, -1.4, 1.0, 0x5ab8ff)
		end
		if a.pt < 8 then swordHits(B, "bk" .. a.id .. "-" .. a.n, BLINK.hit) end
		if a.pt > 22 then
			a.n += 1
			a.ph, a.pt = a.n >= BLINK.n and "end" or "out", 0
		end
		return false
	end
	aim(B, "stance", 0.1)
	return a.pt > 30
end

--------------------------------------------------------------------------- SAME (shark)
--- SHARK DIVE: he dives into the roof as if it were water; his fin hunts you; then the jaws burst up under you.
function K.atk_dive(B, a)
	local Kk, t = B.k, a.t
	local s = sp(B, DIVE.sink)
	if t <= s then
		aim(B, "air", 0.2)
		Kk.y = -math.sin(t / s * math.pi) * 60
		if t == s then
			Kk.hidden, Kk.y = true, 0
			splash(B, Kk.x)
			B.fin = { x = Kk.x, t = 0, st = "chase" }
			B:sfx("whoosh")
		end
		return false
	end
	local F = B.fin
	if not F then return true end
	F.t += 1
	if F.st == "chase" then
		local tg = B:nearest(F.x)
		if tg then F.x += clamp(tg.x - F.x, -DIVE.speed, DIVE.speed) end
		F.x = clamp(F.x, -DM.range, DM.range)
		bhit(B, "fin" .. a.id .. (F.t // 20), F.x - 10, -16, F.x + 10, 0, DIVE.fin)
		if F.t > sp(B, DIVE.chase) then
			F.st, F.t = "warn", 0
			B:sfx("rumble")
		end
		return false
	end
	if F.st == "warn" then
		if F.t > sp(B, DIVE.warn) then
			F.st, F.t = "jaws", 0
			Kk.x, Kk.hidden, Kk.y = F.x, false, 0
			splash(B, F.x)
			B:sfx("bighit")
			B:sfx("roar")
			B:shake(8)
			word(B, "CHOMP!", 0x7af0ff)
		end
		return false
	end
	if F.st == "jaws" then
		bhit(B, "jaw" .. a.id, F.x - 34, -150, F.x + 34, 0, DIVE.hit)
		Kk.y = -math.sin(math.min(1, F.t / 30) * math.pi) * 120
		aim(B, "up", 0.3)
		if F.t > 30 then
			B.fin, Kk.y = nil, 0
		end
		return false
	end
	return true
end
--- TIDE CUT: two cuts into the roof, each sends a wave of water along it both ways - jump them.
function K.atk_tide(B, a)
	local Kk, t = B.k, a.t
	local w, g = sp(B, TIDE.wind), sp(B, TIDE.gap)
	if t < w then
		aim(B, "up", 0.15)
		return false
	end
	for _, at in { w, w + g } do
		if t == at then
			B:sfx("slash")
			B:sfx("whoosh")
			splash(B, Kk.x + Kk.dir * 30)
			local j = joints(B)
			arc(B, j.chest.x, j.chest.y, 54, -1.2, 1.4, 0x3ae0ff)
			for _, d in { -1, 1 } do table.insert(B.waves, { x = Kk.x + d * 30, dir = d, sp = TIDE.speed, life = TIDE.life, h = TIDE.h, kind = "water", id = B:sid("tide"), hit = TIDE.hit }) end
		end
	end
	if (t >= w and t < w + 10) or (t >= w + g and t < w + g + 10) then aim(B, "down", 0.5) elseif t > w then aim(B, "up", 0.15) end
	return t > w + g + 40
end

--------------------------------------------------------------------------- ONI
--- OVERHEAD CLEAVE: he leaps high, hangs over you - then slams down: an impact frame, a burst, shockwaves both ways.
function K.atk_cleave(B, a)
	local Kk, t = B.k, a.t
	local r, h = sp(B, CLEAVE.rise), sp(B, CLEAVE.hang)
	if t == 1 then
		a.x0 = Kk.x
		local tg = B:nearest(Kk.x)
		a.x1 = clamp(tg and tg.x or Kk.x, -DM.range, DM.range)
		faceTo(B, tg)
		B:sfx("whoosh")
	end
	if t <= r then
		local k = t / r
		Kk.x = lerp(a.x0, a.x1, k)
		Kk.y = -math.sin(k * math.pi / 2) * 200
		aim(B, "up", 0.2)
		B.mark = { x = a.x1, k = k }
		return false
	end
	if t <= r + h then
		aim(B, "up", 0.3)
		local tg = B:nearest(Kk.x)
		if tg then
			a.x1 = clamp(lerp(a.x1, tg.x, 0.05), -DM.range, DM.range)
			Kk.x = a.x1
		end
		B.mark = { x = a.x1, k = 1 }
		return false
	end
	if t <= r + h + CLEAVE.fall then
		local k = (t - r - h) / CLEAVE.fall
		Kk.y = -200 * (1 - k)
		aim(B, "down", 0.6)
		ghost(B)
		swordHits(B, "cv" .. a.id, CLEAVE.hit)
		return false
	end
	if t == r + h + CLEAVE.fall + 1 then
		Kk.y, B.mark = 0, nil
		B:sfx("bighit")
		B:sfx("slash")
		B:shake(12)
		impact(B, Kk.x, 0)
		word(B, "KRAK!", 0xff5a3a)
		bhit(B, "cvb" .. a.id, Kk.x - CLEAVE.r, -CLEAVE.r, Kk.x + CLEAVE.r, 0, CLEAVE.hit, { radial = true })
		for _, d in { -1, 1 } do table.insert(B.waves, { x = Kk.x + d * 40, dir = d, sp = CLEAVE.wave.speed, life = CLEAVE.wave.life, h = CLEAVE.wave.h, kind = "oni", id = B:sid("cvw"), hit = CLEAVE.wave.hit }) end
		debrisBurst(B, Kk.x, 0xff3a2a)
	end
	aim(B, "down", 0.1)
	return t > r + h + CLEAVE.fall + 46
end
--- CRIMSON CRESCENTS: three red crescent slashes thrown along the roof - low, high, low.
function K.atk_crimson(B, a)
	local Kk, t = B.k, a.t
	local w, e = sp(B, CRIMSON.wind), sp(B, CRIMSON.every)
	local tg = B:nearest(Kk.x)
	if t < w then
		faceTo(B, tg)
		aim(B, "up", 0.15)
		return false
	end
	for i = 0, 2 do
		if t == w + i * e then
			B:sfx("slash")
			aim(B, "throw", 1)
			table.insert(B.slashes, { x = Kk.x + Kk.dir * 30, y = CRIMSON.ys[i + 1], dir = Kk.dir, id = B:sid("crim"), t = 0 })
			local j = joints(B)
			arc(B, j.chest.x, j.chest.y, 46, -1.2, 1.2, 0xff3a2a)
		end
	end
	if (t - w) % e > 8 then aim(B, "up", 0.2) end
	return t > w + 3 * e + 30
end
local function stepSlashes(B)
	local keep = {}
	for _, s in B.slashes do
		s.t += 1
		s.x += s.dir * CRIMSON.speed
		bhit(B, s.id, s.x - 16, s.y - 26, s.x + 16, s.y + 26, CRIMSON.hit, { dirX = s.dir })
		if math.abs(s.x) <= 620 then table.insert(keep, s) end
	end
	B.slashes = keep
end
--- The floor waves (water, the oni's shockwaves, HLB's, the kaiju's).
local function stepWaves(B)
	local keep = {}
	for _, w in B.waves do
		w.life -= 1
		w.x += w.dir * w.sp
		bhit(B, w.id, w.x - 14, -w.h, w.x + 14, 0, w.hit, { dirX = w.dir, daze = w.daze })
		if w.life > 0 and math.abs(w.x) <= 290 then table.insert(keep, w) end
	end
	B.waves = keep
end

--------------------------------------------------------------------------- TENGU (crow)
function K.start_gale(B, a)
	countUp(B, "gale")
	a.v = 0
end
--- GALE FEATHERS: he leaps, his coat beating like wings, and throws fans of black steel feathers down at you.
function K.atk_gale(B, a)
	local Kk, t = B.k, a.t
	local r, g = sp(B, GALE.rise), sp(B, GALE.gap)
	if t == 1 then
		faceTo(B, B:nearest(Kk.x))
		B:sfx("whoosh")
	end
	if t <= r then
		Kk.y = -math.sin(t / r * math.pi / 2) * 130
		aim(B, "air", 0.2)
		return false
	end
	if a.v < GALE.volleys and t == r + a.v * g + 4 then
		local tg = B:nearest(Kk.x)
		local j = joints(B)
		local base = math.atan2((tg and tg.y - 20 or 0) - j.chest.y, (tg and tg.x or Kk.x + Kk.dir * 120) - j.chest.x)
		for i = 0, GALE.n - 1 do
			local q = base + (i - (GALE.n - 1) / 2) * GALE.spread / (GALE.n - 1) * 2
			table.insert(B.feathers, { x = j.chest.x, y = j.chest.y, vx = math.cos(q) * GALE.speed, vy = math.sin(q) * GALE.speed, id = B:sid("fth"), t = 0 })
		end
		B:sfx("shuriken")
		aim(B, "throw", 1)
		arc(B, j.chest.x, j.chest.y, 44, -1.0, 1.2, 0x9ad8ff)
		a.v += 1
	end
	if t < r + GALE.volleys * g + 16 then
		aim(B, "air", 0.1)
		return false
	end
	Kk.y = math.min(0, Kk.y + 9)
	aim(B, "crouch", 0.15)
	if Kk.y == 0 and not a.land then
		a.land = t
		B:sfx("land")
	end
	return a.land ~= nil and t > a.land + 26
end
local function stepFeathers(B)
	local keep = {}
	for _, f in B.feathers do
		f.t += 1
		local dead = false
		if f.stuck then
			if f.t > 60 then dead = true end
		else
			f.x += f.vx
			f.y += f.vy
			bhit(B, f.id, f.x - 7, f.y - 7, f.x + 7, f.y + 7, GALE.hit, { dirX = sign(f.vx) ~= 0 and sign(f.vx) or 1 })
			if f.y >= -2 then f.y, f.stuck, f.t = -2, true, 0 end
			if math.abs(f.x) > 620 or f.y < -500 then dead = true end
		end
		if not dead then table.insert(keep, f) end
	end
	B.feathers = keep
end
--- CYCLONE: a sweep of his blade starts a whirlwind that creeps along the roof after you, dragging you in, then bursts.
function K.atk_cyclone(B, a)
	local Kk, t = B.k, a.t
	local w = sp(B, CYCLONE.wind)
	if t < w then
		faceTo(B, B:nearest(Kk.x))
		aim(B, "up", 0.15)
		return false
	end
	if t == w then
		aim(B, "cut", 1)
		B:sfx("whoosh")
		B:sfx("slash")
		local j = joints(B)
		arc(B, j.chest.x, j.chest.y, 60, -1.8, 1.6, 0x9ad8ff)
		B.cyclone = { x = Kk.x + Kk.dir * 50, t = 0, id = B:sid("cyc") }
	end
	aim(B, "stance", 0.08)
	return t > w + 40
end
local function stepCyclone(B)
	local Cy = B.cyclone
	if not Cy then return end
	Cy.t += 1
	local tg = B:nearest(Cy.x)
	if tg then Cy.x += clamp(tg.x - Cy.x, -CYCLONE.speed, CYCLONE.speed) end
	Cy.x = clamp(Cy.x, -270, 270)
	for _, f in living(B) do
		local dx = Cy.x - f.x
		if math.abs(dx) < CYCLONE.reach and f.y > -CYCLONE.h - 40 then f.vx += sign(dx) * CYCLONE.pull * (1 - math.abs(dx) / CYCLONE.reach) end
	end
	if Cy.t < CYCLONE.life then bhit(B, Cy.id .. "-" .. (Cy.t // CYCLONE.tick), Cy.x - CYCLONE.w, -CYCLONE.h, Cy.x + CYCLONE.w, 0, CYCLONE.hit) end
	if Cy.t % 12 == 0 then B:sfx("whoosh") end
	if Cy.t == CYCLONE.life then
		B:sfx("bighit")
		bhit(B, Cy.id .. "b", Cy.x - CYCLONE.w * 2, -CYCLONE.h, Cy.x + CYCLONE.w * 2, 0, CYCLONE.burst, { radial = true })
		B:puff(Cy.x, -50, 0xd8ecff, 16)
		B.cyclone = nil
	end
end

--------------------------------------------------------------------------- KUMO (spider)
function K.start_web(B, a)
	countUp(B, "web")
	a.n = 0
end
--- SILK SNARE: he spits web shots at your feet; each splats into a sticky patch that slows you down.
function K.atk_web(B, a)
	local Kk, t = B.k, a.t
	local e = sp(B, WEB.every)
	aim(B, "throw", 0.12)
	if t % e == 0 and a.n < WEB.n then
		local tg = B:nearest(Kk.x)
		faceTo(B, tg)
		a.n += 1
		local j = joints(B)
		local tx = clamp((tg and tg.x or Kk.x + Kk.dir * 100) + (a.n - 2) * 40, -260, 260)
		local dx = tx - j.head.x
		local T = math.max(14, math.abs(dx) / WEB.speed)
		table.insert(B.webs, { x = j.head.x, y = j.head.y, vx = dx / T, vy = (0 - j.head.y) / T - 0.25 * T / 2, id = B:sid("web") })
		B:sfx("whoosh")
	end
	return t > e * WEB.n + 30
end
local function stepWebs(B)
	local keep = {}
	for _, w in B.webs do
		w.vy += 0.25
		w.x += w.vx
		w.y += w.vy
		bhit(B, w.id, w.x - 8, w.y - 8, w.x + 8, w.y + 8, WEB.hit, { dirX = sign(w.vx) ~= 0 and sign(w.vx) or 1 })
		if w.y >= -2 then
			table.insert(B.patches, { x1 = w.x - WEB.w / 2, x2 = w.x + WEB.w / 2, life = WEB.life })
			B:sfx("land")
		else
			table.insert(keep, w)
		end
	end
	B.webs = keep
	local kp = {}
	for _, P in B.patches do
		P.life -= 1
		for _, f in B.m.fighters do
			if f.alive and f.grounded and f.y > -4 and f.x > P.x1 and f.x < P.x2 then f.slow = math.max(f.slow or 0, WEB.slow) end
		end
		if P.life > 0 then table.insert(kp, P) end
	end
	B.patches = kp
end
--- SPIDER DROP: he climbs a silk line out of sight, hangs above you, drops on you, then swings across the roof.
function K.atk_drop(B, a)
	local Kk, t = B.k, a.t
	local c, h = sp(B, DROP.climb), sp(B, DROP.hang)
	if t == 1 then
		a.ax = Kk.x
		B:sfx("whoosh")
	end
	if t <= c then
		Kk.y = -(t / c) * 420
		aim(B, "up", 0.2)
		B.silk = { x = Kk.x, y = Kk.y }
		return false
	end
	if t <= c + h then
		Kk.hidden = true
		local tg = B:nearest(a.mx or Kk.x)
		a.mx = clamp(lerp(a.mx or Kk.x, tg and tg.x or 0, 0.1), -240, 240)
		B.mark = { x = a.mx, k = (t - c) / h }
		B.silk = { x = a.mx, y = -300 }
		return false
	end
	if t <= c + h + DROP.fall then
		Kk.hidden = false
		Kk.x = a.mx
		local k = (t - c - h) / DROP.fall
		Kk.y = -420 * (1 - k) - 30 * k
		aim(B, "down", 0.5)
		B.silk = { x = Kk.x, y = Kk.y }
		ghost(B, 0xc05aff)
		bhit(B, "dp" .. a.id, Kk.x - DROP.r, Kk.y - 60, Kk.x + DROP.r, Kk.y + 10, DROP.hit)
		return false
	end
	if t == c + h + DROP.fall + 1 then
		B.mark = nil
		B:sfx("bighit")
		B:shake(8)
		impact(B, Kk.x, 0)
		word(B, "SNAP!", 0xff5ac8)
		a.px = Kk.x
		a.dir = Kk.x > 0 and -1 or 1
		Kk.dir = a.dir
	end
	local st, sw = t - (c + h + DROP.fall + 1), sp(B, DROP.swing)
	if st < sw then -- the swing: a pendulum from the anchor above
		local k = st / sw
		local ang = (-0.9 + 1.8 * ease(k)) * a.dir
		local L = 180
		local ax = a.px + a.dir * L * 0.9
		Kk.x = clamp(ax + math.sin(ang) * L, -DM.range, DM.range)
		Kk.y = math.min(0, -L * (1 - math.cos(ang)) * 0.9 - 6)
		B.silk = { x = Kk.x, y = Kk.y, ax = ax, ay = -L - 10 }
		aim(B, "s1", 0.3)
		if st % 3 == 0 then ghost(B, 0xc05aff) end
		bhit(B, "dps" .. a.id, Kk.x - 30, Kk.y - 70, Kk.x + 30, Kk.y + 4, DROP.swingHit, { dirX = a.dir })
		return false
	end
	B.silk, Kk.y = nil, 0
	aim(B, "crouch", 0.15)
	return st > sw + 24
end

--------------------------------------------------------------------------- HOLLOW (the cursed mask)
function K.start_curse(B, a)
	countUp(B, "curse")
	a.round = 0
end
--- GRASPING DARK: purple marks spread under every player (and between); black hands burst up from them - twice.
function K.atk_curse(B, a)
	local Kk, t = B.k, a.t
	local w = sp(B, CURSE.warn)
	local len = w + CURSE.up + 10
	aim(B, "mask", 0.08)
	Kk.p.u1 = lerp(Kk.p.u1, 2.4, 0.1)
	local rt = t - a.round * len
	if rt == 1 then
		if a.round == 0 then
			B:sfx("laugh")
			word(B, "...", 0xc09aff)
		end
		local xs = {}
		for _, f in living(B) do table.insert(xs, f.x) end
		while #xs < CURSE.marks do table.insert(xs, (B:rand() - 0.5) * 480) end
		B.hands = {}
		for i = 1, math.min(#xs, CURSE.marks + 1) do table.insert(B.hands, { x = clamp(xs[i] + (a.round > 0 and (B:rand() - 0.5) * 60 or 0), -260, 260), t = 0, k = 0, id = B:sid("hand") }) end
		B:sfx("rumble")
	end
	for _, H in B.hands do
		H.t, H.k = rt, math.min(1, rt / w)
		if rt >= w and rt < w + CURSE.up then bhit(B, H.id, H.x - CURSE.w / 2, -CURSE.h, H.x + CURSE.w / 2, 0, CURSE.hit) end
	end
	if rt == w then
		B:sfx("scream")
		B:sfx("bighit")
	end
	if rt >= len then
		a.round += 1
		B.hands = {}
		if a.round >= CURSE.rounds then return true end
	end
	return false
end
function K.start_gaze(B, a)
	countUp(B, "gaze")
	a.i = 0
end
--- THE GAZE: the slit eye in his mask opens wide and a beam sweeps the roof end to end - low, then at ledge height.
function K.atk_gaze(B, a)
	local Kk, t = B.k, a.t
	local o, sw = sp(B, GAZE.open), sp(B, GAZE.sweep)
	local len = o + sw + 16
	local rt = t - a.i * len
	local j = joints(B)
	if rt == 1 then
		faceTo(B, B:nearest(Kk.x))
		B:sfx("buzz")
		B.gaze = { y = GAZE.ys[a.i + 1], x0 = j.head.x, y0 = j.head.y, k = 0, on = false, from = -Kk.dir, x = 0 }
	end
	local G = B.gaze
	if not G then return true end
	aim(B, "roar", 0.06)
	Kk.p.lean = 0.05
	if rt < o then
		B.gazeK, G.k, G.x0, G.y0 = rt / o, rt / o, j.head.x, j.head.y
		return false
	end
	if rt < o + sw then
		if rt == o then
			B:sfx("laser")
			B:shake(5)
			G.on = true
		end
		local k = (rt - o) / sw
		local x = lerp(G.from * 280, -G.from * 280, k)
		G.x = x
		bhit(B, "gz" .. a.id .. a.i, x - GAZE.w, G.y - GAZE.w, x + GAZE.w, G.y + GAZE.w, GAZE.hit, { dirX = -G.from })
		return false
	end
	G.on = false
	B.gazeK = math.max(0, 1 - (rt - o - sw) / 16)
	if rt >= len then
		a.i += 1
		B.gaze = nil
		if a.i >= #GAZE.ys then
			B.gazeK = 0
			return true
		end
	end
	return false
end

--------------------------------------------------------------------------- HLB - HIT LIKE A BRICK
--- CONDEMNED: he trudges in, a long shaking wind-up with a red mark - then one slam that ends stocks; stuck after it.
function K.atk_hammer(B, a)
	local Kk = B.k
	local tg = B:nearest(Kk.x)
	if a.s == nil then
		if not tg or math.abs(tg.x - Kk.x) < HAMMER.near or a.t > HAMMER.walk or walkTo(B, tg.x - sign(tg.x - Kk.x) * (HAMMER.near - 10), speed(B)) then
			a.s = a.t
			faceTo(B, tg)
			word(B, "!!", 0xff7a3a)
			B:sfx("rumble")
		end
		return false
	end
	local t, w = a.t - a.s, sp(B, HAMMER.wind)
	local hx = Kk.x + Kk.dir * HAMMER.reach
	if t < w then
		aim(B, "up", 0.08)
		Kk.x += math.sin(t * 1.7) * 0.5 * (t / w)
		B.charge = t / w
		B.mark = { x = hx, k = t / w, big = true, col = 0xff5a2a }
		if t % 12 == 0 then
			B:sfx("rumble")
			B:shake(1 + 3 * t / w)
		end
		if t == w - 12 then hatchetGlint(B) end -- the glint before the chop
		return false
	end
	if t == w then
		B.charge, B.mark = 0, nil
		aim(B, "down", 1)
		B:sfx("bighit")
		B:shake(22)
		hatchet(B, hx, -4, 70, "BRICK!!")
		bhit(B, "hm" .. a.id, hx - HAMMER.r, -HAMMER.r * 1.3, hx + HAMMER.r, 0, HAMMER.hit, { radial = true, daze = STUN.chop })
		for _, d in { -1, 1 } do table.insert(B.waves, { x = hx + d * 40, dir = d, sp = HAMMER.wave.speed, life = HAMMER.wave.life, h = HAMMER.wave.h, kind = "brick", id = B:sid("hmw"), hit = HAMMER.wave.hit, daze = STUN.wave }) end
		debrisBurst(B, hx, 0xc8582a)
		debrisBurst(B, hx, 0xffd8a8)
		return false
	end
	if t < w + 3 then
		bhit(B, "hm" .. a.id, hx - HAMMER.r, -HAMMER.r * 1.3, hx + HAMMER.r, 0, HAMMER.hit, { radial = true, daze = STUN.chop })
		return false
	end
	aim(B, "down", 0.05) -- stuck in the roof: hit him now
	Kk.p.lean = 0.7
	return t > w + sp(B, HAMMER.rest)
end
--- BRICK WALL: a long wind-up, he punches the roof and a wall of bricks grinds along it at you - jump it.
function K.atk_wall(B, a)
	local Kk, t = B.k, a.t
	local w = sp(B, WALL.wind)
	if t < w then
		faceTo(B, B:nearest(Kk.x))
		aim(B, "up", 0.08)
		B.charge = t / w
		if t % 15 == 0 then B:sfx("rumble") end
		if t == w - 10 then hatchetGlint(B) end
		return false
	end
	if t == w then
		B.charge = 0
		aim(B, "down", 1)
		B:sfx("bighit")
		B:shake(12)
		hatchet(B, Kk.x + Kk.dir * 40, -4, 60, "KRAK!")
		debrisBurst(B, Kk.x + Kk.dir * 40, 0xc8582a)
		table.insert(B.walls, { x = Kk.x + Kk.dir * 44, dir = Kk.dir, t = 0, id = B:sid("wall") })
	end
	aim(B, "stance", 0.05)
	return t > w + 40
end
local function stepWalls(B)
	local keep = {}
	for _, W in B.walls do
		W.t += 1
		local h = WALL.h * math.min(1, W.t / 12)
		if W.t > 12 then W.x += W.dir * WALL.speed end
		bhit(B, W.id, W.x - WALL.w, -h, W.x + WALL.w, 0, WALL.hit, { dirX = W.dir, daze = STUN.wall })
		if W.t % 8 == 0 then B:sfx("rumble") end
		if W.t > WALL.life or math.abs(W.x) > 285 then
			debrisBurst(B, W.x, 0xc8582a)
			B:sfx("bighit")
		else
			table.insert(keep, W)
		end
	end
	B.walls = keep
end
--- CAVE-IN: he stamps the roof so hard it splits; huge bricks drop slowly onto shadows - one under every player, then more.
function K.atk_rubble(B, a)
	local Kk, t = B.k, a.t
	local w = sp(B, CAVE.wind)
	if t < w then
		aim(B, "up", 0.08)
		B.charge = t / w
		if t % 14 == 0 then B:sfx("rumble") end
		if t == w - 10 then hatchetGlint(B) end
		return false
	end
	if t == w then
		B.charge = 0
		aim(B, "down", 1)
		B:sfx("bighit")
		B:shake(16)
		hatchet(B, Kk.x + Kk.dir * 44, -4, 64, "CAVE-IN!")
		debrisBurst(B, Kk.x, 0xc8582a)
		local tgs = {}
		for _, f in living(B) do table.insert(tgs, f.x) end
		for i = 0, CAVE.n - 1 do
			local x = clamp(i < #tgs and tgs[i + 1] or (B:rand() - 0.5) * 500, -262, 262)
			table.insert(B.rocks, { x = x, y = -440, vy = 0, t = 0, warn = sp(B, CAVE.warn) + i * CAVE.every, id = B:sid("cave"), s = CAVE.s, hit = CAVE.hit, fall = CAVE.fall, brick = true, daze = STUN.cave })
		end
	end
	aim(B, "stance", 0.05)
	return t > w + 50
end

--------------------------------------------------------------------------- RAIJIN / DOKU / YAMI
function K.start_thunder(B, a)
	countUp(B, "thunder")
	a.n = 0
end
--- CALL THE STORM: blade to the sky - lightning crashes down on marks, one on every player first, then more.
function K.atk_thunder(B, a)
	local Kk, t = B.k, a.t
	aim(B, "up", 0.12)
	Kk.p.sw = lerp(Kk.p.sw, -0.1, 0.2)
	if t == 1 then
		B:sfx("thunder")
		word(B, "RAIJIN!", 0xffe04a)
	end
	if t > 10 and (t - 10) % sp(B, THUNDER.every) == 0 and a.n < THUNDER.n then
		local tgs = living(B)
		local x = clamp(a.n < #tgs and tgs[a.n + 1].x or (B:rand() - 0.5) * 500, -262, 262)
		a.n += 1
		table.insert(B.strikes, { x = x, t = 0, id = B:sid("bolt") })
	end
	return t > 10 + THUNDER.n * sp(B, THUNDER.every) + THUNDER.lead + 20
end
--- CHAIN ARC: he points the blade and a lightning arc hops from its tip to you, then on along the roof.
function K.atk_chain(B, a)
	local Kk, t = B.k, a.t
	local w = sp(B, CHAIN.wind)
	local j = joints(B)
	if t == 1 then
		local tg = B:nearest(Kk.x)
		faceTo(B, tg)
		B:sfx("buzz")
		a.tx = clamp(tg and tg.x or Kk.x + Kk.dir * 120, -262, 262)
		a.ty = tg and tg.y - 20 or -20
	end
	aim(B, t < w and "stance" or "cut", 0.15)
	if t < w then
		B.lines = { { x1 = math.min(j.tip.x, a.tx), x2 = math.max(j.tip.x, a.tx), y = a.ty, k = t / w, col = 0xffe04a } }
		return false
	end
	if t == w then
		B.lines = {}
		B:sfx("thunder")
		B:sfx("laser")
		word(B, "CRACKLE!", 0xffe04a)
		local pts = { { j.tip.x, j.tip.y }, { a.tx, a.ty } }
		local x = a.tx
		for i = 1, CHAIN.hops - 1 do
			x = clamp(x + Kk.dir * CHAIN.hop, -262, 262)
			table.insert(pts, { x, -20 - (i % 2) * 40 })
		end
		B.arcs2 = { pts = pts, t = 0, id = B:sid("arc") }
	end
	local A = B.arcs2
	if A and t > w + 4 and t < w + 4 + CHAIN.hold then
		for i = 1, #A.pts - 1 do
			local p0, p1 = A.pts[i], A.pts[i + 1]
			for k = 0, 4 do
				local x, y = lerp(p0[1], p1[1], k / 4), lerp(p0[2], p1[2], k / 4)
				bhit(B, A.id .. i, x - CHAIN.w, y - CHAIN.w, x + CHAIN.w, y + CHAIN.w, CHAIN.hit, { dirX = sign(p1[1] - p0[1]) ~= 0 and sign(p1[1] - p0[1]) or 1 })
			end
		end
	end
	if t > w + 4 + CHAIN.hold then B.arcs2 = nil end
	return t > w + CHAIN.hold + 30
end
function K.start_miasma(B, a)
	countUp(B, "miasma")
	a.n = 0
end
--- MIASMA: he hurls flasks of poison; each bursts into a poison cloud that hangs on the roof (ticks of damage, slow).
function K.atk_miasma(B, a)
	local Kk, t = B.k, a.t
	local e = sp(B, MIASMA.every)
	aim(B, t % e < 8 and "throw" or "stance", 0.2)
	if t % e == 6 and a.n < MIASMA.n then
		local tg = B:nearest(Kk.x)
		faceTo(B, tg)
		local x = clamp((tg and tg.x or Kk.x + Kk.dir * 120) + (a.n > 0 and Kk.dir * 60 or 0), -250, 250)
		a.n += 1
		B:sfx("whoosh")
		local j = joints(B)
		table.insert(B.zones, { kind = "cloud", x = x, y = -40, r = MIASMA.r, t = -MIASMA.land, life = MIASMA.life, tick = MIASMA.tick, slow = MIASMA.slow, hit = MIASMA.hit, id = B:sid("mia"), fx = j.h1.x, fy = j.h1.y })
	end
	return t > e * MIASMA.n + 20
end
--- VENOM POOLS: he drives the blade into the roof and poison bubbles up into pools under you and either side.
function K.atk_venom(B, a)
	local Kk, t = B.k, a.t
	aim(B, t < 20 and "up" or "down", 0.15)
	if t == 20 then
		B:sfx("geyser")
		B:shake(5)
		local tg = B:nearest(Kk.x)
		local x0 = clamp(tg and tg.x or Kk.x, -240, 240)
		for i = 0, VENOM.n - 1 do
			table.insert(B.zones, { kind = "pool", x = clamp(x0 + (i - 1) * 95, -255, 255), y = -6, w = VENOM.w, t = -VENOM.grow, life = VENOM.life, tick = VENOM.tick, slow = VENOM.slow, hit = VENOM.hit, id = B:sid("ven") })
		end
	end
	return t > 60
end
--- EVENT HORIZON: his palm opens a black hole over the roof - it drags everyone in, its middle hurts, then it collapses.
function K.atk_void(B, a)
	local Kk, t = B.k, a.t
	aim(B, "mask", 0.1)
	Kk.p.u1 = lerp(Kk.p.u1, 2.6, 0.1)
	if t == 10 then
		local tg = B:nearest(Kk.x)
		local x = clamp(((tg and tg.x or 0) + Kk.x) / 2, -200, 200)
		B:sfx("rumble")
		B:sfx("laser")
		word(B, "YAMI.", 0xc89aff)
		B.hole = { x = x, y = VOIDH.y, t = -VOIDH.open, id = B:sid("void") }
	end
	return t > 40
end
--- VOID CANNON: a violet beam charges in his hand, then fires along the line to where you stood.
function K.atk_cannon(B, a)
	local Kk, t = B.k, a.t
	local c = sp(B, CANNON.charge)
	if t == 1 then
		local tg = B:nearest(Kk.x)
		faceTo(B, tg)
		aim(B, "throw", 1)
		local j2 = joints(B)
		local hx2, hy2 = j2.h1.x, j2.h1.y
		local tx, ty = tg and tg.x or hx2 + Kk.dir * 200, tg and tg.y - 20 or hy2
		local dx, dy = tx - hx2, ty - hy2
		local L = hypot(dx, dy)
		if L == 0 then L = 1 end
		B.ray = { x0 = hx2, y0 = hy2, ux = dx / L, uy = dy / L, on = false, id = B:sid("can"), k = 0 }
		B:sfx("laser")
	end
	aim(B, "throw", 0.1)
	local R = B.ray
	if not R then return true end
	if t < c then
		B.charge = t / c
		R.k = t / c
		return false
	end
	if t == c then
		B:sfx("laser")
		B:shake(8)
		R.on, B.charge = true, 0
	end
	if t < c + CANNON.hold then
		for i = 1, 14 do
			local x, y = R.x0 + R.ux * i * 40, R.y0 + R.uy * i * 40
			if y > 10 then break end
			bhit(B, R.id, x - CANNON.w, y - CANNON.w, x + CANNON.w, y + CANNON.w, CANNON.hit, { dirX = sign(R.ux) ~= 0 and sign(R.ux) or 1 })
		end
		return false
	end
	B.ray = nil
	return t > c + CANNON.hold + 24
end
--- The storm masks' hazards: lightning marks, poison clouds and pools, the black hole.
local function stepStorm(B)
	local ks = {}
	for _, S in B.strikes do
		S.t += 1
		if S.t == THUNDER.lead then
			B:sfx("thunder")
			B:shake(6)
			impact(B, S.x, -20)
		end
		if S.t >= THUNDER.lead and S.t < THUNDER.lead + 6 then bhit(B, S.id, S.x - THUNDER.r, -260, S.x + THUNDER.r, 0, THUNDER.hit) end
		if S.t <= THUNDER.lead + 30 then table.insert(ks, S) end
	end
	B.strikes = ks
	local kz = {}
	for _, Z in B.zones do
		Z.t += 1
		if Z.t >= 0 then
			local b1, b2, b3, b4
			if Z.kind == "cloud" then
				b1, b2, b3, b4 = Z.x - Z.r, Z.y - Z.r, Z.x + Z.r, Z.y + Z.r
			else
				b1, b2, b3, b4 = Z.x - Z.w, -26, Z.x + Z.w, 0
			end
			if Z.t % Z.tick == 0 then bhit(B, Z.id .. "-" .. (Z.t // Z.tick), b1, b2, b3, b4, Z.hit) end
			for _, f in B.m.fighters do
				if f.alive and f.x > b1 and f.x < b3 and f.y > b2 and f.y - 30 < b4 then f.slow = math.max(f.slow or 0, Z.slow) end
			end
		end
		if Z.t <= Z.life then table.insert(kz, Z) end
	end
	B.zones = kz
	local H = B.hole
	if H then
		H.t += 1
		if H.t >= 0 and H.t < VOIDH.life then
			for _, f in living(B) do
				local dx, dy = H.x - f.x, H.y - (f.y - 20)
				local d = hypot(dx, dy)
				if d < VOIDH.reach and d > 4 then
					local k = VOIDH.pull * (1 - d / VOIDH.reach)
					f.vx += dx / d * k
					if not f.grounded then f.vy += dy / d * k * 0.6 end
				end
			end
			if H.t % VOIDH.tick == 0 then bhit(B, H.id .. "-" .. (H.t // VOIDH.tick), H.x - VOIDH.r, H.y - VOIDH.r, H.x + VOIDH.r, H.y + VOIDH.r, VOIDH.hit, { radial = true }) end
			if H.t % 30 == 0 then B:sfx("rumble") end
		end
		if H.t == VOIDH.life then
			B:sfx("bighit")
			B:shake(12)
			impact(B, H.x, H.y)
			word(B, "COLLAPSE!", 0xc89aff)
			bhit(B, H.id .. "b", H.x - VOIDH.br, H.y - VOIDH.br, H.x + VOIDH.br, H.y + VOIDH.br, VOIDH.burst, { radial = true })
		end
		if H.t > VOIDH.life + 4 then B.hole = nil end
	end
end

--------------------------------------------------------------------------- THE NEON MASK (rivals: kagariNeon.js)
--- He's in the NEON mask and NEON RESONANCE begins (30 s).
local function neonNow(B, loud)
	B.k.mask = "neon"
	B.since, B.odFired, B.res = 0, false, { t = 0 }
	if loud ~= false then
		B:sfx("bighit")
		B:sfx("laser")
		B:shake(10)
		word(B, "NEON RESONANCE!", 0x3af0ff)
	end
	local j = joints(B)
	local R = RIVALS[B.rival] or RIVALS.vanta
	B:puff(j.head.x, j.head.y, R.cols[1], 14)
	B:puff(j.head.x, j.head.y, R.cols[2], 14)
end
--- Ends the resonance: NEON joins his swap pool. `quiet` = no line (the kaiju change cut it short).
local function endRes(B, quiet)
	B.res, B.neonOn, B.since = nil, true, 3
	if not quiet then
		say(B, "...IT'S QUIET AGAIN. FOR NOW.", "KAGARI", 90)
		B:sfx("buzz")
		word(B, "OVERLOAD!", 0xff3ab8)
		B:shake(6)
	end
end
local function stepRes(B)
	B.neonK = lerp(B.neonK, B.res and 1 or (neonRival(B) and 0.35 or 0), 0.04)
	if B.tired > 0 then B.tired -= 1 end
	local Q = B.res
	if not Q then return end
	if B.k.form ~= "man" or B.dying > 0 then
		endRes(B, true)
		return
	end
	Q.t += 1
	if Q.t % 90 == 0 then B:sfx("buzz") end
	if Q.t >= RES.len and not (B.atk and B.atk.name == "overdrive") then endRes(B) end
end
--- RAY: he points the blade and fires neon bolts off its tip at you, three in a row.
function K.atk_ray(B, a)
	local Kk, t = B.k, a.t
	local w = sp(B, RAY.wind)
	local R = RIVALS[B.rival] or RIVALS.vanta
	if t == 1 then
		faceTo(B, B:nearest(Kk.x))
		B:sfx("buzz")
		a.n = 0
	end
	aim(B, "throw", 0.2)
	Kk.p.sw = lerp(Kk.p.sw, math.pi / 2 - 0.2, 0.3)
	if t < w then return false end
	if (t - w) % sp(B, RAY.every) == 0 and a.n < RAY.n then
		local tg = B:nearest(Kk.x)
		local j = joints(B)
		faceTo(B, tg)
		local dx, dy = (tg and tg.x or j.tip.x + Kk.dir * 200) - j.tip.x, (tg and tg.y - 26 or j.tip.y) - j.tip.y
		local L = hypot(dx, dy)
		if L == 0 then L = 1 end
		table.insert(B.nShots, { x = j.tip.x, y = j.tip.y, vx = dx / L * RAY.speed, vy = dy / L * RAY.speed, life = 90, id = B:sid("ray"), c = R.cols[(a.n % 2) + 1] })
		a.n += 1
		B:sfx("laser")
		nudge(B, -2)
	end
	return t > w + RAY.n * sp(B, RAY.every) + 18
end
--- Points along the LANCE beam from his blade tip (stopping at the roof).
local function lancePts(B)
	local j = joints(B)
	local pts = {}
	local i = 0
	while i * 26 < LANCE.reach do
		local p = { x = j.tip.x + j.sv.x * i * 26, y = j.tip.y + j.sv.y * i * 26 }
		if p.y > 0 then
			table.insert(pts, { x = p.x, y = 0 })
			break
		end
		table.insert(pts, p)
		i += 1
	end
	return pts
end
K.lancePts = lancePts
--- LANCE: he raises the blade high, a thin aim line runs off its tip - then a neon beam pours out and he sweeps it down the roof.
function K.atk_lance(B, a)
	local Kk, t = B.k, a.t
	local w = sp(B, LANCE.aim)
	if t == 1 then
		faceTo(B, B:nearest(Kk.x))
		B:sfx("buzz")
	end
	local a0, a1 = math.pi / 2 - 0.9, math.pi / 2 + 0.55
	aim(B, "throw", 0.2)
	if t < w then
		Kk.p.sw = lerp(Kk.p.sw, a0, 0.25)
		B.lance = { on = false, k = t / w }
		return false
	end
	if t == w then
		B:sfx("laser")
		B:shake(5)
	end
	local k = (t - w) / LANCE.sweep
	if k <= 1 then
		Kk.p.sw = lerp(a0, a1, k * k * (3 - 2 * k))
		B.lance = { on = true, k = 1 }
		for _, p in lancePts(B) do bhit(B, "lance" .. a.id, p.x - LANCE.w, p.y - LANCE.w, p.x + LANCE.w, p.y + LANCE.w, LANCE.hit, { dirX = Kk.dir }) end
		return false
	end
	B.lance = nil
	aim(B, "stance", 0.1)
	return t > w + LANCE.sweep + 24
end
function K.start_overdrive(B)
	countUp(B, "overdrive")
	B.odFired = true
end
--- True if fighter f is inside the OVERDRIVE beam: in front of him, on the roof (feet below `ODRV.top`).
local function inBeam(B, f)
	local O = B.od
	if not O or not f.alive or f.state == "respawn" or f.invincible > 0 then return false end
	return (f.x - O.x0) * O.dir > -6 and f.y > ODRV.top and math.abs(f.x) < 700
end
--- OVERDRIVE (his super): he charges a giant beam, speaks, a second of silence - then anyone in front of him on the roof is KO'd.
function K.atk_overdrive(B, a)
	local Kk, t = B.k, a.t
	local c = sp(B, ODRV.charge)
	if t == 1 then
		faceTo(B, B:nearest(Kk.x))
		B.barsOn = true
		B:sfx("roar")
		B:sfx("laser")
		B.od = { st = "charge", k = 0, x0 = Kk.x, dir = Kk.dir }
		B.jp = { text = "ネオンの悪魔よ…", t = 0, life = c - 10 }
		say(B, "NEON NO AKUMA YO... - DEVIL OF THE NEON...", "KAGARI", c - 10)
	end
	local O = B.od
	if not O then return true end
	if t < c then
		O.k = t / c
		aim(B, "draw", 0.08)
		Kk.p.sw = lerp(Kk.p.sw, 4.6, 0.08)
		if t % 20 == 0 then B:sfx("buzz") end
		if t % 4 == 0 then B:shake(1 + O.k * 3) end
		return false
	end
	if t == c then
		O.st = "wait"
		B.jp = { text = "光になれ。", t = 0, life = ODRV.wait + ODRV.fire }
		say(B, "HIKARI NI NARE. - BECOME LIGHT.", "KAGARI", ODRV.wait + ODRV.fire)
	end
	if t < c + ODRV.wait then
		aim(B, "draw", 0.2)
		Kk.p.sw = 4.6
		return false
	end
	if t < c + ODRV.wait + ODRV.fire then
		if t == c + ODRV.wait then
			O.st = "fire"
			aim(B, "cut", 1)
			Kk.p.sw = math.pi / 2
			B:sfx("bighit")
			B:sfx("laser")
			B:sfx("thunder")
			B:shake(18)
			B.flashW = 12
			impact(B, Kk.x + Kk.dir * 120, -50)
			word(B, "HIKARI!!", 0xffffff)
		end
		for _, f in B.m.fighters do
			if inBeam(B, f) then -- the beam takes them: an instant KO
				local R = RIVALS[B.rival] or RIVALS.vanta
				B:puff(f.x, f.y - 24, R.cols[1], 14)
				B:say(f.x, f.y - 70, "BECOME LIGHT.", 0xffffff)
				B.m:onKO(f)
			end
		end
		return false
	end
	if t == c + ODRV.wait + ODRV.fire then
		B.od, B.jp, B.barsOn, B.tired = nil, nil, false, ODRV.rest
		word(B, "...HAH.", 0xc8c8d8)
	end
	aim(B, "crouch", 0.1)
	Kk.p.sw = lerp(Kk.p.sw, 3.4, 0.1)
	return t > c + ODRV.wait + ODRV.fire + sp(B, ODRV.rest)
end
local function stepNeon(B)
	local keep = {}
	for _, s in B.nShots do
		s.x += s.vx
		s.y += s.vy
		s.life -= 1
		if s.y > 0 or s.life <= 0 or math.abs(s.x) > 620 then
			B:puff(s.x, math.min(s.y, 0), s.c, 4)
		else
			bhit(B, s.id, s.x - RAY.r, s.y - RAY.r, s.x + RAY.r, s.y + RAY.r, RAY.hit, { dirX = sign(s.vx) ~= 0 and sign(s.vx) or 1 })
			table.insert(keep, s)
		end
	end
	B.nShots = keep
end

--------------------------------------------------------------------------- the cutscenes
--- Clears his effects in flight (before a cutscene or the change).
local function clearFx(B)
	B.strikes, B.zones, B.hole, B.ray, B.arcs2, B.walls, B.charge, B.sign, B.vent = {}, {}, nil, nil, nil, {}, 0, nil, nil
	B.feathers, B.webs, B.patches, B.hands, B.cyclone, B.gaze, B.gazeK, B.silk, B.fires, B.slashes, B.waves = {}, {}, {}, {}, nil, nil, 0, nil, {}, {}, {}
	B.fin, B.beam, B.lines, B.mark, B.blinkMark, B.rocks = nil, nil, {}, nil, nil, {}
	B.nShots, B.lance, B.od, B.jp, B.tired = {}, nil, nil, nil, 0
	B.barsOn = B.cut ~= nil
	B.hzA = nil
	local Kk = B.k
	Kk.hidden, Kk.alpha, Kk.y, Kk.sink = false, 1, 0, 0
end
--- Starts a mid-fight cutscene: everything in flight clears, the letterbox closes in, the match holds still.
local function startCut(B, kind, n, extra)
	B.atk, B.next, B.lastAtk = nil, nil, nil
	B.out = {}
	B.cut = { kind = kind, t = 0, n = n, once = {} }
	for k2, v2 in extra or {} do B.cut[k2] = v2 end
	clearFx(B)
	B.barsOn = true
	B.m.frozen = math.max(B.m.frozen, n + 2)
end
local function endCut(B)
	B.cut, B.barsOn, B.sub, B.split, B.held = nil, false, nil, nil, nil
	B.m.frozen = 0
end
local function once(C, key, at)
	if C.t >= at and not C.once[key] then
		C.once[key] = true
		return true
	end
	return false
end
--- Ages the short-lived effects (slash arcs, afterimages, speed lines, the cut-in, words, flashes, impact frames, demons).
local function tickFx(B)
	B.arcs = filter(B.arcs, function(a)
		a.life -= 1
		return a.life > 0
	end)
	B.ghosts = filter(B.ghosts, function(g)
		g.life -= 1
		return g.life > 0
	end)
	if B.speedLines > 0 then B.speedLines -= 1 end
	if B.cutin then
		B.cutin.t += 1
		if B.cutin.t > 56 then B.cutin = nil end
	end
	if B.wordT then
		B.wordT.t += 1
		if B.wordT.t > 40 then B.wordT = nil end
	end
	if B.flashW > 0 then B.flashW -= 1 end
	if B.imp > 0 then B.imp -= 1 end
	B.barK = lerp(B.barK, B.barsOn and 1 or 0, 0.12)
	if B.sub then
		B.sub.t += 1
		if B.sub.t > B.sub.life then B.sub = nil end
	end
	if B.jp then
		B.jp.t += 1
		if B.jp.t > B.jp.life then B.jp = nil end
	end
	if B.glint then
		B.glint.t += 1
		if B.glint.t > 14 then B.glint = nil end
	end
	-- the demon ghosts pouring off his blade in HLB (more while he winds up)
	local Kk = B.k
	if Kk.form == "man" and Kk.mask == "hlb" and not Kk.hidden then
		local every = (B.charge or 0) > 0 and 2 or 6
		if B.mt % every == 0 then
			local j = joints(B)
			local q = B:rand()
			table.insert(B.demons, { x = lerp(j.h1.x, j.tip.x, q), y = lerp(j.h1.y, j.tip.y, q), vx = (B:rand() - 0.5) * 0.6, vy = -0.7 - B:rand() * 0.4, life = 60, max = 60, s = 7 + B:rand() * 4, ph = B:rand() * 6, f = B:rand() < 0.5 and -1 or 1 })
		end
	end
	B.demons = filter(B.demons, function(D)
		D.life -= 1
		D.x += D.vx
		D.y += D.vy
		return D.life > 0
	end)
end
--- He's the KAIJU: his look, his size, his new list.
local function kaijuNow(B)
	local Kk = B.k
	Kk.form, Kk.size, Kk.mask = "kaiju", KAIJU.size, nil
	B.belt, B.wait = 0, 50
	B.m:event({ k = "bossRage", s = "THE FOURTH MASK!" })
	B:sfx("roar")
	B:shake(10)
end
local function endKaiju(B)
	endCut(B)
	B.orbit = nil
	kaijuNow(B)
	B.m:event({ k = "bossCard", name = "KAGARI - KAIJU", title = "THE FOURTH MASK", tag = "-  FINAL FORM  -" })
end
--- STAGGERED: the core cracked open - no attacks for `CLASH.stag` frames and the core takes x`CLASH.mult`.
local function staggerNow(B)
	B.stag = CLASH.stag
	B.lowCracked = true
	local Kk = B.k
	Kk.y, Kk.hidden, Kk.alpha = 0, false, 1
	B.atk = nil
	B.m:event({ k = "bossRage", s = "STAGGERED! HIT THE CORE!" })
	B:sfx("roar")
	B:shake(6)
end
local function endBrick(B)
	B.k.mask, B.k.y = "hlb", 0
	B.hlbOn, B.since = true, 0
	endCut(B)
	B.wait = 30
end
local function endClash(B)
	endCut(B)
	staggerNow(B)
end
local function endNeonCut(B)
	B.held = nil
	if not B.res and not RIVALS[B.rival].talk then neonNow(B) end
	endCut(B)
	B.wait = 30
end
--- TAKE A HIT (at 3/4 health): ...HAH. YOU'RE NOT LIKE THE OTHERS. - off with the mask, a brick-red one from his coat, the HLB cut-in, THUD.
local function brickStep(B)
	local C2 = B.cut
	C2.t += 1
	local t, Kk, Bc = C2.t, B.k, BRICKCUT
	local j = joints(B)
	B.mt += 1
	tickFx(B)
	Kk.y = 0
	if t < Bc.line2 then
		aim(B, t < 30 and "crouch" or "mask", 0.08)
	elseif t < Bc.reach then
		aim(B, "stance", 0.06)
	elseif t < Bc.on then
		aim(B, "mask", 0.1)
		Kk.p.u2 = lerp(Kk.p.u2, 1.4, 0.1)
		Kk.p.f2 = lerp(Kk.p.f2, 2.2, 0.1)
	else
		aim(B, "stance", 0.08)
	end
	if once(C2, "stag", 2) then
		B:sfx("hit")
		B:shake(4)
	end
	if once(C2, "l1", Bc.line1) then say(B, "...HAH. YOU'RE NOT LIKE THE OTHERS.") end
	if once(C2, "off", 40) then
		Kk.mask = nil
		B:sfx("whoosh")
	end
	if once(C2, "l2", Bc.line2) then say(B, "THE MASKS ARE FOR DEVILS. FOR YOU... I NEED SOMETHING HEAVIER.", "KAGARI", 110) end
	if once(C2, "reach", Bc.reach) then
		B.held = "hlb"
		B:sfx("clang")
	end
	if once(C2, "cutin", Bc.cutin) then
		B.cutin = { m = "hlb", t = 0 }
		B:sfx("shing")
		B:sfx("bighit")
	end
	if once(C2, "on", Bc.on) then
		B.held, Kk.mask, B.hlbOn, B.since = nil, "hlb", true, 0
		B:sfx("bighit")
		B:sfx("rumble")
		B:shake(18)
		impact(B, j.head.x, j.head.y)
		word(B, "THUD.", 0xffd8a8)
		debrisBurst(B, Kk.x - 30, 0xc8582a)
		debrisBurst(B, Kk.x + 30, 0x8a8a96)
	end
	if once(C2, "l3", Bc.line3) then say(B, "LET'S SEE IF YOU CAN TAKE A HIT.") end
	if t >= C2.n then endBrick(B) end
end
--- CLASH (at 1/4, the kaiju): he lunges and your weapons LOCK - two manga panels - then his core CRACKS; he's STAGGERED.
local function clashStep(B)
	local C2 = B.cut
	C2.t += 1
	local t, Kk, tg, Cc = C2.t, B.k, C2.tg, CLASH
	local j = joints(B)
	B.mt += 1
	tickFx(B)
	Kk.y = 0
	local fx = tg and tg.x or Kk.x + Kk.dir * 120
	local mid = (Kk.x + fx) / 2
	if t < Cc.run then
		faceTo(B, tg)
		aim(B, "claw", 0.2)
		Kk.x = lerp(Kk.x, fx - Kk.dir * 70, 0.12)
		ghost(B, 0xff3a2a)
		B.speedLines = 6
	elseif t < Cc.crack then
		aim(B, "claw", 0.1)
		Kk.x += math.sin(t * 2.1) * 0.6
	else
		aim(B, "crouch", 0.12)
		Kk.x = clamp(Kk.x - Kk.dir * math.max(0, 6 - (t - Cc.crack) * 0.2), -DM.range, DM.range)
	end
	if once(C2, "roar", 2) then B:sfx("roar") end
	if once(C2, "lock", Cc.lock) then
		B:sfx("clang")
		B:sfx("bighit")
		B:shake(14)
		impact(B, mid, j.chest.y)
		B.flashW = 8
		word(B, "CLASH!!", 0xffffff)
		B.split = { t = 0, col = (tg and tg.def and tg.def.fxColor) or 0x5ab8ff }
		B:puff(mid, j.chest.y, 0xffe060, 16)
	end
	if B.split then B.split.t += 1 end
	if t > Cc.lock and t < Cc.crack and t % 10 == 0 then B:sfx("clang") end
	if once(C2, "l1", Cc.line1) then say(B, "GRRR... YOU'RE STILL... STANDING?!", "KAGARI", 60) end
	if once(C2, "crack", Cc.crack) then
		B.split = nil
		B:sfx("glass")
		B:sfx("bighit")
		B:shake(18)
		impact(B, j.chest.x, j.chest.y)
		B.flashW = 10
		word(B, "CRACK!", 0xffa030)
		B:puff(j.chest.x, j.chest.y + 8, 0xffa030, 18)
	end
	if once(C2, "l2", Cc.line2) then say(B, "...THE CORE... NO. NOT YET!!", "KAGARI", 70) end
	if t >= C2.n then endClash(B) end
end
--- THE FOURTH MASK: ...FINE. - he kneels - the masks tear off his belt and circle him, cracking; they slam into him; he
--- swells into the kaiju and roars - then the card.
local function kaijuStep(B)
	local C2 = B.cut
	C2.t += 1
	local t, Kk = C2.t, B.k
	local j = joints(B)
	B.mt += 1
	tickFx(B)
	if t < FORM.fly then
		aim(B, "kneel", 0.08)
	elseif t < FORM.slam then
		aim(B, "kneel", 0.05)
	elseif t < FORM.roar then
		aim(B, "roar", 0.06)
	else
		aim(B, "roar", 0.12)
		Kk.p.head = -0.55 + math.sin(t * 0.9) * 0.05
	end
	if once(C2, "fall", 2) then
		B:sfx("bighit")
		B:shake(4)
		say(B, "...FINE.", "KAGARI", 40)
	end
	if once(C2, "l2", FORM.kneel + 12) then say(B, "YOU WANTED TO SEE ALL MY FACES?", "KAGARI", 50) end
	if once(C2, "l3", FORM.slam - 30) then say(B, "THEN LOOK.", "KAGARI", 30) end
	if t > FORM.kneel and t < FORM.fly and t % 12 == 0 then B:sfx("clang") end -- the masks rattle on the belt
	if once(C2, "fly", FORM.fly) then
		B.belt, B.orbit = 0, 0
		B:sfx("glass")
		B:sfx("whoosh")
	end
	if t >= FORM.fly and t < FORM.slam then
		B.orbit = (t - FORM.fly) / (FORM.slam - FORM.fly)
		if t % 20 == 0 then
			B:sfx("bighit")
			B:shake(3)
		end
	end
	if once(C2, "slam", FORM.slam) then
		B.orbit = nil
		B:sfx("bighit")
		B:sfx("glass")
		B:shake(16)
		impact(B, j.head.x, j.head.y)
		B.flashW = 10
	end
	local g = clamp((t - FORM.grow[1]) / (FORM.grow[2] - FORM.grow[1]), 0, 1)
	if t >= FORM.grow[1] then
		Kk.form, Kk.size, Kk.mask = "kaiju", lerp(1, KAIJU.size, ease(g)), nil
		if t % 14 == 0 then
			B:sfx("rumble")
			B:shake(4)
		end
	end
	if once(C2, "roar", FORM.roar) then
		B:sfx("roar")
		B:sfx("thunder")
		B:shake(18)
		word(B, "GRAAAAAH!!", 0xff3a2a)
		B:puff(j.chest.x, j.chest.y, 0xff3a2a, 20)
	end
	if t >= C2.n then endKaiju(B) end
end
--- The rival cutscene (VANTA / GNASH / NULL): they talk about the night the star fell; the NEON mask flies to his face - KOI.
local function neonStep(B)
	local C2 = B.cut
	C2.t += 1
	local t, Kk = C2.t, B.k
	local R = RIVALS[B.rival]
	local rf = C2.rf
	local j = joints(B)
	B.mt += 1
	tickFx(B)
	Kk.y = 0
	if rf then faceTo(B, rf) end
	for _, L in LINES[B.rival] do
		if once(C2, "l" .. L[1], L[1]) then
			C2.who = L[2]
			say(B, L[3], L[2] == "K" and "KAGARI" or R.name, 105, L[2] == "K" and 0xff4a5a or R.cols[1])
		end
	end
	if t < NCUT.off then
		aim(B, C2.who == "K" and "stance" or "idle", 0.06)
	elseif t < NCUT.on then
		aim(B, "mask", 0.1)
	else
		aim(B, "stance", 0.08)
	end
	if R.talk then
		if t >= NCUT.off then endNeonCut(B) end
		return
	end
	if once(C2, "off", NCUT.off) then
		Kk.mask, B.belt = nil, 1
		B:sfx("glass")
		B:sfx("buzz")
		word(B, "BZZZT!", R.cols[1])
	end
	if t > NCUT.off and t < NCUT.on then B.held = "neon" end
	if once(C2, "cutin", NCUT.cutin) then
		B.cutin = { m = "neon", t = 0 }
		B:sfx("shing")
		B:sfx("laser")
	end
	if once(C2, "on", NCUT.on) then
		B.held = nil
		neonNow(B, true)
		impact(B, j.head.x, j.head.y)
	end
	if once(C2, "koi", NCUT.last) then
		B.jp = { text = "来い。", t = 0, life = 90 }
		say(B, "KOI. - COME.", "KAGARI", 90)
	end
	if t >= C2.n then endNeonCut(B) end
end
function K.cutStep(B)
	local k = B.cut.kind
	if k == "brick" then
		brickStep(B)
	elseif k == "clash" then
		clashStep(B)
	elseif k == "neon" then
		neonStep(B)
	else
		kaijuStep(B)
	end
end
--- Between attacks: the rival cutscene, TAKE A HIT at 3/4 health, CLASH at 1/4 (the kaiju).
local function cineCheck(B)
	if B.dying > 0 or B.atk or B.cut or B.m.over then return end
	if B.rival and not B.neonDone and not B.res and B.t >= RES.at and B.k.form == "man" then
		B.neonDone = true
		local rf = nil
		for _, f in B.m.fighters do
			if f.def.id == B.rival then rf = f end
		end
		startCut(B, "neon", NCUT.n, { rf = rf })
		return
	end
	local k = B.hp / B.max
	if not B.hlbOn and not B.res and k <= CINE.brickAt then
		if B.k.form ~= "man" or B.phase == 2 then
			B.hlbOn = true
			return
		end
		startCut(B, "brick", BRICKCUT.n)
		return
	end
	if not B.clashed and B.k.form == "kaiju" and k <= CINE.clashAt then
		B.clashed = true
		local tg = B:nearest(B.k.x)
		if tg then
			startCut(B, "clash", CLASH.n, { tg = tg })
			return
		end
		staggerNow(B)
	end
end
--- After each attack: maybe chain a follow-up at once (`FOLLOW`), and never rest long (`AGGRO`); STAGGERED: no attacks.
local function aggro(B)
	if B.dying > 0 or B.cut then return end
	if B.stag > 0 then
		B.stag -= 1
		B.atk = nil
		B.wait = math.max(B.wait, 2)
		if B.stag == 0 then
			B:sfx("roar")
			word(B, "GRAAH!!", 0xff3a2a)
		end
		return
	end
	if B.atk then
		B.lastAtk = B.atk.name
		return
	end
	if B.lastAtk then
		local f = FOLLOW[B.lastAtk]
		B.lastAtk = nil
		local isK = f == "claw" or f == "rush" or f == "pound"
		local ok = f ~= nil and (B.k.form == "kaiju") == isK and B.k.mask ~= "hlb"
		if ok and B:rand() < AGGRO.follow * (B.phase == 2 and 1.3 or 1) then
			B.next = f
			B.wait = math.min(B.wait, 4)
			return
		end
	end
	B.wait = math.min(B.wait, sp(B, (B.phase == 2 or B.low) and AGGRO.waitLow or AGGRO.wait))
end
--- Half health: THE FOURTH MASK (a cutscene).
function K.onRage(B)
	B.atk, B.wait = nil, 60
	if B.res then endRes(B, true) end
	clearFx(B)
	B.next, B.lastAtk = nil, nil
	startCut(B, "kaiju", FORM.n)
end

--------------------------------------------------------------------------- THE KAIJU
--- GROUND POUND: he leaps out of sight, a red mark hunts you, then he drops on it - shockwaves both ways.
function K.atk_pound(B, a)
	local Kk, t = B.k, a.t
	local r, m = sp(B, POUND.rise), sp(B, POUND.mark)
	if t <= r then
		aim(B, "pound", 0.15)
		Kk.y = -(t / r) * 480
		if t == 1 then
			B:sfx("roar")
			B:shake(6)
			debrisBurst(B, Kk.x, 0xffa030)
		end
		return false
	end
	if t <= r + m then
		Kk.hidden = true
		local tg = B:nearest(a.mx or Kk.x)
		a.mx = clamp(lerp(a.mx or Kk.x, tg and tg.x or 0, 0.12), -DM.range + 20, DM.range - 20)
		B.mark = { x = a.mx, k = (t - r) / m, big = true }
		return false
	end
	if t <= r + m + POUND.fall then
		Kk.hidden, Kk.x = false, a.mx
		faceTo(B, B:nearest(Kk.x))
		Kk.y = -480 * (1 - (t - r - m) / POUND.fall)
		aim(B, "pound", 0.5)
		ghost(B, 0xff3a2a)
		return false
	end
	if t == r + m + POUND.fall + 1 then
		Kk.y, B.mark = 0, nil
		B:sfx("bighit")
		B:sfx("rumble")
		B:shake(18)
		impact(B, Kk.x, 0)
		word(B, "DOOM!", 0xffa030)
		bhit(B, "pd" .. a.id, Kk.x - POUND.r, -POUND.r * 1.2, Kk.x + POUND.r, 0, POUND.hit, { radial = true })
		for _, d in { -1, 1 } do table.insert(B.waves, { x = Kk.x + d * 50, dir = d, sp = POUND.wave.speed, life = POUND.wave.life, h = POUND.wave.h, kind = "kaiju", id = B:sid("pdw"), hit = POUND.wave.hit }) end
		debrisBurst(B, Kk.x, 0xffa030)
	end
	aim(B, "crouch", 0.1)
	return t > r + m + POUND.fall + 50
end
--- RAMPAGE: he paws the roof, then charges the length of it shoulder first, skids at the far end and turns.
function K.atk_rush(B, a)
	local Kk, t = B.k, a.t
	local w = sp(B, RUSH.wind)
	if t == 1 then
		faceTo(B, B:nearest(Kk.x))
		a.dir = Kk.dir
		B:sfx("roar")
	end
	if t < w then
		aim(B, "crouch", 0.15)
		if t % 8 == 0 then
			debrisBurst(B, Kk.x - Kk.dir * 20, 0xffa030)
			B:sfx("land")
		end
		return false
	end
	if not a.done then
		Kk.dir = a.dir
		walkTo(B, Kk.x + a.dir * 40, RUSH.speed)
		Kk.p.lean = 0.6
		ghost(B, 0xff3a2a)
		B.speedLines = 6
		local j = joints(B)
		local sc = Kk.size
		bhit(B, "ru" .. a.id .. (t // 14), j.chest.x - 30 * sc, j.chest.y - 30 * sc, j.chest.x + 30 * sc, 0, RUSH.hit, { dirX = a.dir })
		if math.abs(Kk.x) >= DM.range - 2 or t > w + 120 then
			a.done = t
			B:sfx("land")
			B:shake(6)
			debrisBurst(B, Kk.x, 0xffa030)
		end
		return false
	end
	aim(B, "roar", 0.08)
	if t - a.done == 10 then Kk.dir = -a.dir end
	return t - a.done > 34
end
--- ROAR: a blast that shoves everyone away from him; chunks of the building rain on marks.
function K.atk_roar(B, a)
	local Kk, t = B.k, a.t
	local w = sp(B, ROAR.wind)
	if t < w then
		aim(B, "crouch", 0.12)
		return false
	end
	if t == w then
		B:sfx("roar")
		B:shake(14)
		word(B, "GRAAAAH!!", 0xff3a2a)
		local tgs = living(B)
		for i = 0, ROAR.rocks - 1 do
			local f = tgs[(i % math.max(1, #tgs)) + 1]
			local x = clamp((f and f.x or 0) + (i - 2) * 60 + (B:rand() - 0.5) * 30, -270, 270)
			table.insert(B.rocks, { x = x, y = -420 - i * 30, vy = 0, t = 0, warn = sp(B, ROAR.warn) + i * 8, id = B:sid("rock"), s = 10 + (i % 3) * 4 })
		end
	end
	if t >= w and t < w + ROAR.len then
		aim(B, "roar", 0.3)
		Kk.p.head = -0.6 + math.sin(t * 1.3) * 0.06
		for _, f in living(B) do
			local d = sign(f.x - Kk.x)
			if d == 0 then d = 1 end
			f.vx += d * ROAR.push * (f.grounded and 1 or 0.6)
		end
		return false
	end
	aim(B, "roar", 0.08)
	return t > w + ROAR.len + 30
end
local function stepRocks(B)
	local keep = {}
	for _, r in B.rocks do
		r.t += 1
		local dead = false
		if r.t >= r.warn then
			r.vy += r.fall or 0.6
			r.y += r.vy
			bhit(B, r.id, r.x - r.s, r.y - r.s, r.x + r.s, r.y + r.s, r.hit or ROAR.hit, { radial = true, daze = r.daze })
			if r.y >= -r.s then
				dead = true
				B:sfx("bighit")
				B:shake(4)
				B:puff(r.x, -4, 0x4a4a58, 8)
			end
		end
		if not dead then table.insert(keep, r) end
	end
	B.rocks = keep
end
--- CORE BEAM: the core in his chest charges (hit it now) while a line locks onto you - then it fires.
function K.atk_beam(B, a)
	local Kk, t = B.k, a.t
	local c = sp(B, BEAM.charge)
	local j = joints(B)
	if t == 1 then
		B.beam = { st = "charge", k = 0 }
		B:sfx("laser")
	end
	local Bm = B.beam
	if not Bm then return true end
	if t < c then
		aim(B, "roar", 0.08)
		Kk.p.lean = -0.1
		Bm.k = t / c
		local tg = B:nearest(Kk.x)
		if tg then
			faceTo(B, tg)
			Bm.tx = lerp(Bm.tx or tg.x, tg.x, 0.1)
			Bm.ty = lerp(Bm.ty or tg.y - 20, tg.y - 20, 0.1)
		end
		Bm.x0, Bm.y0 = j.chest.x, j.chest.y + 6
		if t % 10 == 0 then B:sfx("buzz") end
		return false
	end
	if t < c + BEAM.fire then
		if t == c then
			Bm.st = "fire"
			B:sfx("laser")
			B:sfx("bighit")
			B:shake(8)
			word(B, "CORE BLAST!", 0xffa030)
			local dx, dy = (Bm.tx or Bm.x0 + Kk.dir * 100) - Bm.x0, (Bm.ty or Bm.y0) - Bm.y0
			local d = hypot(dx, dy)
			if d == 0 then d = 1 end
			Bm.ux, Bm.uy = dx / d, dy / d
		end
		for i = 1, 14 do
			local x, y = Bm.x0 + Bm.ux * i * 40, Bm.y0 + Bm.uy * i * 40
			if y > 10 then break end
			bhit(B, "bm" .. a.id, x - BEAM.w, y - BEAM.w, x + BEAM.w, y + BEAM.w, BEAM.hit, { dirX = sign(Bm.ux) ~= 0 and sign(Bm.ux) or 1 })
		end
		return false
	end
	B.beam = nil
	aim(B, "crouch", 0.1)
	return t > c + BEAM.fire + 30
end
--- CLAW COMBO: he closes in and rakes three times, the last with the bone blade.
function K.atk_claw(B, a)
	local Kk = B.k
	local tg = B:nearest(Kk.x)
	if a.s == nil then
		if not tg or math.abs(tg.x - Kk.x) < CLAW.reach or a.t > 90 or walkTo(B, tg.x - sign(tg.x - Kk.x) * 90, speed(B) * 1.4) then
			a.s = a.t
			faceTo(B, tg)
		end
		return false
	end
	local t, w = a.t - a.s, sp(B, 16)
	local j = joints(B)
	local sc = Kk.size
	for i = 0, 2 do
		local at = w + i * sp(B, 16)
		if t == at then
			B:sfx("slash")
			arc(B, j.chest.x + Kk.dir * 20, j.chest.y, 50 * sc, i % 2 == 1 and 1.0 or -1.4, i % 2 == 1 and -1.4 or 1.0, i == 2 and 0xffffff or 0xff3a2a)
		end
		if t >= at and t < at + 6 then
			aim(B, i % 2 == 1 and "s2" or "claw", 0.6)
			nudge(B, 3)
			local x = j.chest.x + Kk.dir * 50 * sc
			bhit(B, "cl" .. a.id .. i, x - 40 * sc, j.chest.y - 40 * sc, x + 40 * sc, j.chest.y + 50 * sc, CLAW.hits[i + 1], { dirX = Kk.dir })
		end
	end
	if t < w then aim(B, "crouch", 0.2) end
	return t > w + 3 * sp(B, 16) + 30
end
function K.start_kfox(B, a)
	countUp(B, "kfox")
	a.n = 0
end
--- KAIJU FOXFIRE: the fox's fire, grown huge - three big wisps that hunt you.
function K.atk_kfox(B, a)
	local j = joints(B)
	aim(B, "roar", 0.08)
	if a.t % 14 == 1 and a.n < 3 then
		a.n += 1
		table.insert(B.fires, { st = "orbit", t = 0, x = j.chest.x, y = j.chest.y, vx = 0, vy = 0, id = B:sid("kfox"), q = a.n * 2.1, big = true })
		B:sfx("flame")
	end
	local i = 0
	local orbiting = false
	for _, f in B.fires do
		if f.st == "orbit" then
			f.q += 0.05
			f.x, f.y = j.chest.x + math.cos(f.q) * 70, j.chest.y - 30 + math.sin(f.q) * 40
			if a.t > 50 + i * 16 then
				local tg = B:nearest(f.x)
				local dx, dy = (tg and tg.x or 0) - f.x, (tg and tg.y - 26 or 0) - f.y
				local d = hypot(dx, dy)
				if d == 0 then d = 1 end
				f.st, f.t, f.vx, f.vy = "fly", 0, dx / d * FOX.speed * 0.9, dy / d * FOX.speed * 0.9
			else
				orbiting = true
			end
			i += 1
		end
	end
	return a.t > 50 + 3 * 16 + 30 and not orbiting
end

--------------------------------------------------------------------------- being hit
--- Players' attacks: the foxfire pops when hit.
function K.strikeExtra(B, hbs)
	for _, hb in hbs do
		if hb.owner then
			for _, f in B.fires do
				local r = (f.big and 1.7 or 1) * FOX.r
				if not f.dead and hb.x1 < f.x + r and hb.x2 > f.x - r and hb.y1 < f.y + r and hb.y2 > f.y - r then
					f.dead = true
					B:sfx("hit")
					B:puff(f.x, f.y, 0x5ab8ff, 6)
					B:say(f.x, f.y - 10, "POP!", 0x9ad8ff)
				end
			end
		end
	end
	B.fires = filter(B.fires, function(f) return not f.dead end)
end
--- A hit on his bare face in a swap - OPENING!; on the core - it flares; THE CORE IS EXPOSED below LOW.at.
function K.onHurt(B, r)
	if r.head and r.mult >= SWAP.bare then
		local c = K.core(B)
		B:say(c.x, c.y - 70, "OPENING!", 0xffe060)
	end
	if r.core then
		local j = joints(B)
		B:puff(j.chest.x, j.chest.y + 8, 0xffa030, 6)
	end
	if not B.low and B.k.form == "kaiju" and B.hp <= B.max * LOW.at then
		B.low = true
		B.m:event({ k = "bossRage", s = "THE CORE IS EXPOSED!" })
		B:sfx("roar")
	end
end

--------------------------------------------------------------------------- the arena's hazards (in the fight too)
local function stepHazards(B)
	if not B.hzA then
		B.hzNext -= 1
		if B.hzNext > 0 then return end
		local kind = B.hzLast == "sign" and "vent" or (B.hzLast == "vent" and "sign" or (B:rand() < 0.5 and "sign" or "vent"))
		B.hzLast = kind
		B.hzA = { kind = kind, t = 0, id = B:sid(kind) }
		B:sfx("warn")
		if kind == "sign" then
			B.m:event({ k = "bossRage", s = "NEON SIGN!" })
			local tg = B:nearest()
			B.hzA.x = clamp(tg and tg.x or 0, -240, 240)
			B.sign = { x = B.hzA.x, y = -420, k = 0, col = NEON_COLS[math.floor(B:rand() * 4) + 1] }
		else
			B.m:event({ k = "bossRage", s = "STEAM VENT!" })
			B.hzA.x = VENT.xs[math.floor(B:rand() * 2) + 1]
			B.vent = { x = B.hzA.x, k = 0, on = false }
		end
	end
	local h = B.hzA
	h.t += 1
	local done = false
	if h.kind == "sign" then
		local S = B.sign
		if not S then
			done = true
		elseif h.t < SIGN.warn then
			S.k = h.t / SIGN.warn
		elseif h.t < SIGN.warn + SIGN.fall then
			S.y = lerp(-420, -30, (h.t - SIGN.warn) / SIGN.fall)
			bhit(B, "sg" .. h.id, S.x - SIGN.w / 2, S.y - 20, S.x + SIGN.w / 2, S.y + 30, SIGN.hit)
		else
			B:sfx("glass")
			B:shake(6)
			B:puff(S.x, -10, S.col, 14)
			B.sign = nil
			done = true
		end
	else
		local V = B.vent
		if not V then
			done = true
		elseif h.t < VENT.warn then
			V.k = h.t / VENT.warn
			if h.t % 10 == 0 then B:sfx("buzz") end
		elseif h.t < VENT.warn + VENT.on then
			V.on = true
			if h.t == VENT.warn then B:sfx("geyser") end
			bhit(B, "vt" .. h.id .. (h.t // 18), V.x - 18, -200, V.x + 18, -20, VENT.hit)
		else
			B.vent = nil
			done = true
		end
	end
	if done then
		B.hzA = nil
		B.hzNext = HZ.gap
	end
end

--------------------------------------------------------------------------- every frame
--- Who's STUNNED (an HLB hit's daze): a popup when it starts.
local function watchStun(B)
	for _, f in B.m.fighters do
		local on = f.alive and f.state == "dizzy"
		if on and not B.stunned[f] then
			B.stunned[f] = true
			B:say(f.x, f.y - 70, "STUNNED!", 0xff7a3a)
			B:sfx("ding")
		end
		if not on then B.stunned[f] = nil end
	end
end
function K.step(B)
	B.mt += 1
	if B.dying == 0 then
		cineCheck(B)
		if B.cut then
			tickFx(B)
			return
		end
		aggro(B)
		stepRes(B)
		watchStun(B)
		stepHazards(B)
		stepFires(B)
		stepSlashes(B)
		stepWaves(B)
		stepRocks(B)
		stepFeathers(B)
		stepCyclone(B)
		stepWebs(B)
		stepWalls(B)
		stepStorm(B)
		stepNeon(B)
		local an = B.atk and B.atk.name
		if an and an ~= "blink" and an ~= "dive" and an ~= "pound" and an ~= "drop" then B.k.hidden = false end
		if an ~= "drop" then B.silk = nil end
		if not an then
			B.k.hidden, B.k.alpha, B.blinkMark, B.mark = false, 1, nil, nil
		end
	end
	tickFx(B)
end

--------------------------------------------------------------------------- his death: DEMASKED
function K.onDeath(B)
	clearFx(B)
	B.cut, B.orbit, B.stag, B.next = nil, nil, 0, nil
	B.m.frozen = 0
	B.barsOn = true
end
--- DEMASKED: the kaiju staggers, the core BURSTS - the masks are thrown off and clatter onto the roof, broken; he shrinks
--- back into the man, kneeling on his planted sword in the rain.
function K.stepDeath(B)
	local t, Kk = B.dying, B.k
	local j = joints(B)
	Kk.y, Kk.hidden, Kk.alpha = 0, false, 1
	if t < DIE.burst then
		aim(B, "roar", 0.06)
		Kk.x += math.sin(t * 0.9) * 0.8
		if t % 10 == 0 then
			B:sfx("bighit")
			B:shake(4)
			B:puff(j.chest.x, j.chest.y + 6, 0xffa030, 3)
		end
	end
	if t == DIE.burst then
		B:sfx("glass")
		B:sfx("bighit")
		B:shake(18)
		impact(B, j.chest.x, j.chest.y)
		B.flashW = 12
		word(B, "CRACK!", 0xffa030)
		local BL = filter(BELT, function(m) return m ~= "neon" or neonRival(B) end)
		B.fallen = {}
		for i, m in BL do table.insert(B.fallen, { m = m, x = j.chest.x, y = j.chest.y, vx = ((i - 1) - #BL / 2) * 1.2, vy = -5 - ((i - 1) % 4), a = 0, va = ((i - 1) - 5) * 0.12, rest = false }) end
		B:puff(j.chest.x, j.chest.y, 0xffa030, 20)
	end
	if t > DIE.burst then
		local g = clamp((t - DIE.shrink[1]) / (DIE.shrink[2] - DIE.shrink[1]), 0, 1)
		Kk.size = lerp(KAIJU.size, 1, ease(g))
		if g >= 0.5 and Kk.form == "kaiju" then
			Kk.form, Kk.mask = "man", nil
			B:sfx("whoosh")
		end
		aim(B, "kneel", 0.06)
		Kk.p.sw = lerp(Kk.p.sw, 3.14, 0.1)
	end
	for _, m in B.fallen or {} do
		if not m.rest then
			m.vy += 0.3
			m.x = clamp(m.x + m.vx, -262, 262)
			m.y += m.vy
			m.a += m.va
			if m.y >= -4 then
				m.y, m.rest = -4, true
				m.a = math.round(m.a / math.pi) * math.pi + 0.3
				B:sfx("clang")
			end
		end
	end
	for _, L in DIE.lines do
		if t == L[1] then say(B, L[2], "KAGARI", 70) end
	end
end

--------------------------------------------------------------------------- what the screens get
local R = math.round
local function r2(x) return R(x * 100) / 100 end
function K.snapView(B)
	local Kk = B.k
	local p = Kk.p
	local v = {
		t = B.mt, k = { R(Kk.x), R(Kk.y), Kk.dir, r2(Kk.alpha), r2(Kk.size), Kk.form, Kk.mask or "", Kk.hidden and 1 or 0, r2(Kk.sink) },
		p = { r2(p.lean), r2(p.head), r2(p.u1), r2(p.f1), r2(p.u2), r2(p.f2), r2(p.sw), r2(p.t1), r2(p.s1), r2(p.t2), r2(p.s2) },
		belt = B.belt, imp = B.imp, fw = B.flashW, sl = B.speedLines, bk = r2(B.barK), ch = r2(B.charge or 0), gk = r2(B.gazeK or 0), dy = B.dying, stag = B.stag, low = B.low and 1 or 0,
		hlbOn = B.hlbOn and 1 or 0, nk = r2(B.neonK), rv = B.rival, held = B.held, orb = B.orbit and r2(B.orbit) or nil,
	}
	if B.impAt then v.ia = { R(B.impAt.x), R(B.impAt.y) } end
	if B.cutin then v.ci = { B.cutin.m, B.cutin.t } end
	if B.wordT then v.wd = { B.wordT.text, B.wordT.col, B.wordT.t } end
	if B.sub then v.sb = { B.sub.text, B.sub.who, B.sub.col, B.sub.t, B.sub.life } end
	if B.jp then v.jp = { B.jp.text, B.jp.t, B.jp.life } end
	if B.atk then v.an = B.atk.name end
	if B.res and B.rival then
		for _, f in B.m.fighters do
			if f.alive and f.def.id == B.rival then v.rfp = { R(f.x), R(f.y) } end
		end
	end
	if B.split then v.spl = { B.split.t, B.split.col } end
	if B.cut then v.cut = { B.cut.kind, B.cut.t } end
	if B.res then v.res = B.res.t end
	if #B.arcs > 0 then
		v.ar = {}
		for _, a in B.arcs do
			if a.line then
				table.insert(v.ar, { "l", R(a.x1), R(a.x2), a.y, a.col, a.life })
			else
				table.insert(v.ar, { "a", R(a.x), R(a.y), R(a.r), r2(a.a0), r2(a.a1), a.col, a.life })
			end
		end
	end
	if #B.ghosts > 0 then
		v.gh = {}
		for _, g in B.ghosts do
			local jj = {}
			for i, q in g.j do jj[i] = R(q) end
			table.insert(v.gh, { jj, g.life, g.col, r2(g.size) })
		end
	end
	if #B.lines > 0 then
		v.ln = {}
		for _, L in B.lines do table.insert(v.ln, { R(L.x1), R(L.x2), R(L.y), r2(L.k), L.col }) end
	end
	if B.mark then v.mk = { R(B.mark.x), r2(B.mark.k), B.mark.big and 1 or 0, B.mark.col } end
	if B.blinkMark then v.bm = { R(B.blinkMark.x), r2(B.blinkMark.k) } end
	if #B.fires > 0 then
		v.fi = {}
		for _, f in B.fires do table.insert(v.fi, { R(f.x), R(f.y), f.big and 1 or 0, f.t }) end
	end
	if #B.slashes > 0 then
		v.cs = {}
		for _, s in B.slashes do table.insert(v.cs, { R(s.x), s.y, s.dir }) end
	end
	if #B.waves > 0 then
		v.wv = {}
		for _, w in B.waves do table.insert(v.wv, { R(w.x), w.dir, w.h, w.kind, w.life }) end
	end
	if #B.rocks > 0 then
		v.rk = {}
		for _, r in B.rocks do table.insert(v.rk, { R(r.x), R(r.y), r.s, r.t, r.warn, r.brick and 1 or 0 }) end
	end
	if #B.feathers > 0 then
		v.fe = {}
		for _, f in B.feathers do table.insert(v.fe, { R(f.x), R(f.y), r2(math.atan2(f.vy, f.vx)), f.stuck and 1 or 0, f.t }) end
	end
	if B.cyclone then v.cy = { R(B.cyclone.x), B.cyclone.t } end
	if #B.webs > 0 then
		v.wb = {}
		for _, w in B.webs do table.insert(v.wb, { R(w.x), R(w.y) }) end
	end
	if #B.patches > 0 then
		v.pt = {}
		for _, P in B.patches do table.insert(v.pt, { R(P.x1), R(P.x2), P.life }) end
	end
	if B.silk then v.sk = { R(B.silk.x), R(B.silk.y), B.silk.ax and R(B.silk.ax) or nil, B.silk.ay and R(B.silk.ay) or nil } end
	if #B.hands > 0 then
		v.hn = {}
		for _, H in B.hands do table.insert(v.hn, { R(H.x), H.t, r2(H.k) }) end
		v.cw = sp(B, CURSE.warn)
	end
	if B.gaze then v.gz = { R(B.gaze.x or 0), B.gaze.y, R(B.gaze.x0), R(B.gaze.y0), r2(B.gaze.k), B.gaze.on and 1 or 0 } end
	if #B.walls > 0 then
		v.wl = {}
		for _, W in B.walls do table.insert(v.wl, { R(W.x), W.t, W.dir }) end
	end
	if #B.strikes > 0 then
		v.st = {}
		for _, S in B.strikes do table.insert(v.st, { R(S.x), S.t }) end
	end
	if #B.zones > 0 then
		v.zn = {}
		for _, Z in B.zones do table.insert(v.zn, { Z.kind, R(Z.x), R(Z.y), Z.t, Z.life }) end
	end
	if B.hole then v.ho = { R(B.hole.x), R(B.hole.y), B.hole.t } end
	if B.ray then v.ry = { R(B.ray.x0), R(B.ray.y0), r2(B.ray.ux), r2(B.ray.uy), B.ray.on and 1 or 0, r2(B.ray.k or 0) } end
	if B.arcs2 then
		local pts = {}
		for _, q in B.arcs2.pts do table.insert(pts, { R(q[1]), R(q[2]) }) end
		v.a2 = pts
	end
	if B.fin then v.fn = { R(B.fin.x), B.fin.st, B.fin.st == "warn" and r2(B.fin.t / sp(B, DIVE.warn)) or 0 } end
	if B.beam then v.be = { B.beam.st, r2(B.beam.k), B.beam.x0 and R(B.beam.x0) or nil, B.beam.y0 and R(B.beam.y0) or nil, B.beam.tx and R(B.beam.tx) or nil, B.beam.ty and R(B.beam.ty) or nil, B.beam.ux and r2(B.beam.ux) or nil, B.beam.uy and r2(B.beam.uy) or nil } end
	if B.sign then v.sg = { R(B.sign.x), R(B.sign.y), r2(B.sign.k), B.sign.col } end
	if B.vent then v.vt = { B.vent.x, r2(B.vent.k), B.vent.on and 1 or 0 } end
	if #B.nShots > 0 then
		v.ns = {}
		for _, s in B.nShots do table.insert(v.ns, { R(s.x), R(s.y), r2(s.vx), r2(s.vy), s.c }) end
	end
	if B.lance then v.la = { B.lance.on and 1 or 0, r2(B.lance.k) } end
	if B.od then v.od = { B.od.st, r2(B.od.k), R(B.od.x0), B.od.dir } end
	if #B.demons > 0 then
		v.dm = {}
		for _, D in B.demons do table.insert(v.dm, { R(D.x), R(D.y), R(D.s), D.f, D.life, D.max, r2(D.ph) }) end
	end
	if B.glint then v.gl = { R(B.glint.x), R(B.glint.y), B.glint.t } end
	if B.fallen then
		v.fa = {}
		for _, m in B.fallen do table.insert(v.fa, { m.m, R(m.x), R(m.y), r2(m.a) }) end
	end
	local stunned = {}
	for f in B.stunned do table.insert(stunned, { R(f.x), R(f.y) }) end
	if #stunned > 0 then v.su = stunned end
	return v
end
function K.view() end

require(script.Parent.KagariDraw).attach(K)

return K
