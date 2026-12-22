-- HOPPLE, THE FRIEND WHO STAYED (boss IX) on HAPPY HILLS (LOST BUILD) - port of src/stage/hoppleBossStage.js and
-- hoppleLost.js. Video-game analog horror, all original: an unreleased 16-bit platformer's cheerful rabbit mascot, on a
-- worn VHS tape of the first level (scanlines, the tracking band, PLAY > and a timecode, a fake game HUD).
--   Attacks: BIG HOP, SAY HELLO, MISSING FRAMES, EXTRA LIVES, PLEASE STAND BY, BLEEDING COINS, HOPPLE'S FRIENDS.
--   At half health THE HAUNTING (a cutscene: everyone holds still) turns him into the LOST BUILD: blood rain, lightning
--   with the girl on the hills, the ? blocks bob; he adds EMERGENCY BROADCAST, DEBUG MODE, IT SEES YOU, RUN., CREDITS
--   ROLL, HIDE AND SEEK, SAVE FILE, PLAYER 2 HAS JOINED and CONTINUE?.
--   His death: GAME OVER (he falls apart into pixels, THANK YOU FOR PLAYING, the tape stops).
--   Arena hazards (in the fight too): STATIC and TRACKING ROLL.
-- The fight runs here (server); everything is drawn on the players' screens by HoppleDraw (the web game's drawing code
-- through client/Gfx) from what `snapView` sends. The island is captured (twice: the cartoon and the lost build).

local K = {}
K.NAME, K.SHORT, K.TITLE, K.COLOR, K.COINS = "HOPPLE, THE FRIEND WHO STAYED", "HOPPLE", "THE MASCOT OF A GAME NOBODY RELEASED", 0xff3a3a, 900
K.BLURB = "THE CHEERFUL RABBIT FROM A LOST 1994 CARTRIDGE, PLAYED BACK OFF AN OLD TAPE. HIS EYES ARE NOT ALWAYS CARTOON EYES."
K.TAUNTS = { "YOU CAN STAY HERE WITH ME. FOREVER.", "GAME OVER! LET'S PLAY AGAIN! AND AGAIN! AND AGAIN!", "NOBODY EVER LEAVES HAPPY HILLS." }
K.HP, K.W, K.H = 700, 70, 130
-- (no ENRAGED banner: THE HAUNTING plays instead)
K.rageLine = false

-- the island's floor ends and the ? block ledges (height, inner and outer x)
local FLOOR = { x1 = -262, x2 = 262 }
local LEDGE = { y = -112, x1 = 142, x2 = 222 }
-- how he moves between attacks (hop height, hop speed, how far he roams)
local BODY = { hop = 14, speed = 2.2, range = 205 }
-- all his hits: x damage, x base knockback, x knockback growth
local HIT = { dmg = 0.9, base = 1.0, growth = 0.95 }
local HOP = { crouch = 22, rise = 30, track = 44, lock = 14, fall = 17, n = { 1, 2 }, hit = { 14, { 80, 6.2, 0.9 } }, wave = { 7, { 60, 4.4, 0.45 } }, waveSpeed = 5.5 }
local BOX = { w = 230, h = 56, type = 60, warn = 34, fall = 15, hit = { 13, { 75, 6, 0.85 } }, speed = 4.2, turn = 0.045, life = 220, letter = { 5, { 45, 3.2, 0.35 } } }
local SKIP = { n = { 3, 4 }, gone = 12, wind = 16, grab = 7, hit = { 9, { 40, 5, 0.6 } }, behind = 46 }
local LIVES = { n = { 3, 5 }, speed = 2.7, turn = 0.07, life = 330, r = 11, hit = { 6, { 50, 3.6, 0.4 } } }
local STANDBY = { mark = 40, card = 54, spikeW = 44, spikeH = 76, spike = 26, hit = { 14, { 85, 6.4, 0.9 } } }
local COINS = { n = { 14, 22 }, over = 120, speed = 3.6, hit = { 5, { 80, 3, 0.3 } } }
local CAST = { alert = 70, crawls = { { "lo" }, { "hi" }, { "lo", "hi2" } }, gap = 60, speed = 6.5, hit = { 9, { 45, 5, 0.6 } } }
local DEBUG = { cell = 40, n = 5, warn = 36, every = 22, fall = 12, lie = 260, hit = { 10, { 80, 5.6, 0.7 } } }
local SEES = { dark = 30, rise = 120, scare = 12, top = -74, hit = { 18, { 80, 7.2, 1.0 } } }
local DIE = { freeze = 30, pixels = 80, thanks = 150, stop = 230, len = 290 }
local STATIC = { warn = 60, dur = 22, w = 46, hit = { 8, { 90, 5, 0.5 } } }
local TRACK = { warn = 50, speed = 4.4, h = 18, hit = { 6, { 60, 4.4, 0.4 } } }
-- what he says (in the RPG box)
local SAY = {
	hello = { "HI FRIEND! LET'S PLAY!", "YOU CAME BACK! YOU CAME BACK!", "HOPPLE LOVES NEW FRIENDS!" },
	lost = { "LET'S PLAY FOREVER.", "NOBODY ELSE CAME BACK.", "THE GAME NEVER ENDS.", "I CAN SEE YOU THROUGH THE SCREEN." },
}
-- THE HAUNTING (frames)
local HAUNT = { ask = 4, tear = 70, black = 100, strobe = 124, words = 150, scrawl = 260, red = 360, quiet = 420, scare = 452, back = 468, speak = 548, card = 640, n = 660 }
local FLASHES = { { 124, 130 }, { 146, 149 }, { 166, 175 }, { 188, 191 }, { 204, 214 }, { 226, 229 }, { 238, 252 } }
local MAX_WORDS = 64
-- THE LOST WORLD: frames between lightning (min, max), the girl's spots (how many), the ? blocks' bob (px, frames a cycle)
local WORLD = { bolt = { 300, 560 }, girls = 5, bob = 14, period = 260 }
local GORE = { drip = 5, stain = 420 }
local RUN = { n = { 2, 3 }, wind = 44, speed = 8.5, skid = 18, hit = { 12, { 40, 6.4, 0.8 } } }
local CREDITS = {
	lines = { "HOPPLE'S HAPPY HILLS", "PROGRAMMING ... R. HOLLOWAY", "GRAPHICS ... R. HOLLOWAY", "SOUND ... R. HOLLOWAY", "PLAYTESTING ... CASSIE", "SPECIAL THANKS ... YOU", "IN MEMORY OF CASSIE HOLLOWAY" },
	space = 76, speed = 1.75, gap = 86, hit = { 8, { 90, 5.2, 0.6 } },
}
local HIDE = { per = 24, eyes = 1.5, warn = 34, w = 64, hit = { 15, { 88, 7, 0.9 } } }
local PALS = { n = { 3, 4 }, speed = 1.25, r = 12, life = 560, hit = { 6, { 50, 4, 0.45 } } }
local SAVE = { xs = { -170, 0, 170 }, w = 120, show = 70, shuffle = 46, n = 2, warn = 34, erase = 20, hit = { 14, { 85, 6.5, 0.9 } } }
local P2 = { life = 480, follow = 0.16, hp = 3, hit = { 8, { 60, 5, 0.6 } }, every = 40 }
local CONT = { n = 3, track = 46, lock = 16, fall = 16, w = 84, hit = { 13, { 80, 6.4, 0.9 } }, wave = { 9, { 55, 5.4, 0.6 } } }
-- the arena's hazards in a boss fight: frames before the first, between them
local HZ = { first = 1400, gap = 1500 }
K.DEATH = DIE.len
-- shared with HoppleDraw
K.C = { FLOOR = FLOOR, LEDGE = LEDGE, BOX = BOX, STANDBY = STANDBY, DEBUG = DEBUG, STATIC = STATIC, TRACK = TRACK, CREDITS = CREDITS, SAVE = SAVE, CONT = CONT, DIE = DIE, HAUNT = HAUNT, FLASHES = FLASHES, MAX_WORDS = MAX_WORDS, PALS = PALS }

local function lerp(a, b, k) return a + (b - a) * k end
local function clamp(v, a, b) return math.max(a, math.min(b, v)) end
local function sign(v) return v > 0 and 1 or (v < 0 and -1 or 0) end

function K.init(B)
	B.e = { x = 120, y = 0, vy = 0, dir = -1, sq = 0, arms = "idle", eyes = 0, grin = 0, tilt = 0, hide = false, ghost = 0, tear = 0, headDown = 0 }
	B.mt, B.lost, B.lostOn, B.gore = 0, 0, false, 0
	B.shots, B.waves, B.spikes, B.marks, B.blocks, B.crawls, B.coins = {}, {}, {}, {}, {}, {}, {}
	B.box, B.card, B.dark, B.face, B.scare, B.grid, B.alert, B.glitchK = nil, 0, 0, 0, 0, 0, 0, 0
	B.score, B.livesShown, B.osdLine, B.static, B.track, B.flash = 0, 3, nil, nil, nil, 0
	B.pinned, B.sinceSees, B.blinkT, B.atkId = false, nil, 0, nil
	B.drips, B.stains, B.bolt, B.nextBolt, B.girlI, B.boltX, B.hillOff = {}, {}, 0, WORLD.bolt[1], -1, 320, 0
	B.rows, B.seek, B.slots, B.p2, B.hand, B.bigLine, B.haunt, B.cut = nil, nil, nil, nil, nil, nil, nil, nil
	B.prevPct = {}
	B.hzNext, B.hzA, B.hzLast = HZ.first, nil, nil
	B.uidH = 0
end
--- A fresh id for one of his hits.
local function sid(B, tag)
	B.uidH += 1
	return "hop-" .. tag .. "-" .. B.uidH
end
--- One of his hits: scaled by HIT.
local function bhit(B, id, x1, y1, x2, y2, hit, more)
	local kb = hit[2]
	B:bhit(id, x1, y1, x2, y2, hit[1] * HIT.dmg, { kb[1], kb[2] * HIT.base, kb[3] * HIT.growth }, more)
end
--- The living fighters (not respawning).
local function living(B)
	local out = {}
	for _, f in B.m.fighters do
		if f.alive and f.state ~= "respawn" then table.insert(out, f) end
	end
	return out
end
local function platforms(B)
	return B.m.stage.platforms
end
--- Takes a ledge made by an attack away again (anyone on it falls).
local function dropPlat(B, p)
	local list = platforms(B)
	local i = table.find(list, p)
	if i then table.remove(list, i) end
	for _, f in B.m.fighters do
		if f.platform == p then
			f.grounded, f.platform = false, nil
			if f.state == "idle" or f.state == "run" or f.state == "land" then f:setState("air") end
		end
	end
end
--- Big words in the middle of the screen for a while (RUN., the counting).
local function bigText(B, s, frames, size)
	B.bigLine = { s = s, t = frames, size = size or 26 }
end

--- His head (the CPU's target and the camera's).
function K.core(B)
	return { x = B.e.x, y = B.e.y - 84 }
end
--- Where he can be hit: his head (big, weak), his body. Nothing while he's skipped out of the picture.
function K.hurt(B)
	local E = B.e
	if E.hide or B.cut then return {} end
	local x, y = E.x, E.y
	return { { x1 = x - 34, y1 = y - 124, x2 = x + 34, y2 = y - 62, mult = B.lostOn and 1.45 or 1.3 }, { x1 = x - 28, y1 = y - 64, x2 = x + 28, y2 = y, mult = 0.9 } }
end
--- His attacks (the lost build adds his own, and IT SEES YOU every fifth attack or so).
function K.pattern(B, phase)
	if phase == 1 or not B.lostOn then return { "hop", "textbox", "frames", "lives", "standby", "coins", "friends" } end
	if (B.sinceSees or 0) >= 4 then return { "sees" } end
	return { "hop", "textbox", "frames", "lives", "standby", "coins", "friends", "broadcast", "debug", "run", "credits", "hide", "save", "p2", "continue", "save", "p2", "continue" }
end

--- Between attacks he hops after the nearest fighter, little cartoon hops - and keeps to the island.
function K.idle(B)
	local E = B.e
	local f = B:nearest(E.x)
	if not f then return end
	local want = clamp(f.x + (f.x > E.x and -70 or 70), -BODY.range, BODY.range)
	if math.abs(want - E.x) > 14 then
		E.dir = want > E.x and 1 or -1
		E.x += E.dir * BODY.speed
		if E.y >= 0 then
			E.vy = -3.4
			B:sfx("jump")
		end
	else
		E.dir = f.x > E.x and 1 or -1
	end
	E.arms = "idle"
end
--- Gravity on his little hops (his attacks move him themselves when `pinned`).
local function physics(B)
	local E = B.e
	if B.pinned then return end
	if E.y < 0 or E.vy < 0 then
		E.vy += 0.42
		E.y += E.vy
		if E.y >= 0 then
			E.y, E.vy, E.sq = 0, 0, 0.5
		end
	end
	E.sq *= 0.82
end

--------------------------------------------------------------------------- his attacks
--- BIG HOP: crouch, up out of the picture; his shadow finds you, locks, and he lands on it - shockwaves both ways.
function K.start_hop(B, a)
	a.n, a.st, a.k = HOP.n[B.lostOn and 2 or 1], "crouch", 0
	B.pinned = true
end
function K.atk_hop(B, a)
	local E = B.e
	local f = B:nearest(E.x)
	a.k += 1
	if a.st == "crouch" then
		E.arms = "crouch"
		E.sq = math.min(1, a.k / B:sp(HOP.crouch))
		if a.k >= B:sp(HOP.crouch) then
			a.st, a.k, E.sq = "rise", 0, -0.6
			B:sfx("djump")
		end
	elseif a.st == "rise" then
		E.arms = "up"
		E.y -= 16
		if a.k >= HOP.rise then
			a.st, a.k, E.hide, a.x = "track", 0, true, E.x
		end
	elseif a.st == "track" or a.st == "lock" then
		if a.st == "track" and f then a.x = lerp(a.x, clamp(f.x, FLOOR.x1 + 30, FLOOR.x2 - 30), 0.12) end
		B.marks = { { k = "shadow", x = a.x, r = 16 + 24 * math.min(1, a.k / 30), lock = a.st == "lock" } }
		if a.st == "track" and a.k >= B:sp(HOP.track) then
			a.st, a.k = "lock", 0
			B:sfx("warn")
		end
		if a.st == "lock" and a.k >= B:sp(HOP.lock) then
			a.st, a.k, E.hide, E.x, E.y, E.arms = "fall", 0, false, a.x, -420, "fall"
			E.dir = (f and f.x < E.x) and -1 or 1
			a.id = sid(B, "hop")
		end
	elseif a.st == "fall" then
		E.y = math.min(0, E.y + HOP.fall)
		bhit(B, a.id, E.x - 34, E.y - 110, E.x + 34, E.y + 4, HOP.hit)
		if E.y >= 0 then
			B.marks, E.sq, a.st, a.k = {}, 1, "land", 0
			B:sfx("bighit")
			B:shake(12)
			for _, d in { -1, 1 } do table.insert(B.waves, { x = E.x + d * 30, d = d, life = 70, id = sid(B, "hw") }) end
			for _ = 1, 8 do table.insert(B.coins, { x = E.x, y = -10, vx = (B:rand() - 0.5) * 6, vy = -3 - B:rand() * 4, life = 60, deco = true, spin = 0 }) end
		end
	elseif a.st == "land" then
		E.arms = "crouch"
		if a.k >= B:sp(26) then
			a.n -= 1
			if a.n > 0 then
				a.st, a.k = "crouch", 0
			else
				B.pinned, E.arms = false, "idle"
				return true
			end
		end
	end
	return false
end

--- SAY HELLO: an RPG text box types his line over you, drops onto you, then every letter flies at you.
function K.start_textbox(B, a)
	local f = B:nearest(B.e.x)
	local list = B.lostOn and SAY.lost or SAY.hello
	a.text = list[math.floor(B:rand() * #list) + 1]
	a.st, a.k = "type", 0
	B.box = { x = f and clamp(f.x, FLOOR.x1 + BOX.w / 2, FLOOR.x2 - BOX.w / 2) or 0, y = -300, shown = 0, text = a.text, drop = false, fade = 0, shake = 0 }
	B.e.arms = "hold"
end
function K.atk_textbox(B, a)
	local X = B.box
	local f = B:nearest(B.e.x)
	a.k += 1
	if a.st == "type" then
		local per = B:sp(BOX.type) / #a.text
		local n = math.min(#a.text, math.floor(a.k / per))
		if n > X.shown then
			X.shown = n
			if string.sub(a.text, n, n) ~= " " then B:sfx("menu") end
		end
		if f then X.x = lerp(X.x, clamp(f.x, FLOOR.x1 + BOX.w / 2, FLOOR.x2 - BOX.w / 2), 0.05) end
		X.y = lerp(X.y, -230, 0.1)
		if a.k >= B:sp(BOX.type) + 20 then
			a.st, a.k = "warn", 0
			B:sfx("warn")
		end
	elseif a.st == "warn" then
		X.shake = 2
		if a.k >= B:sp(BOX.warn) then a.st, a.k, X.shake, a.id = "fall", 0, 0, sid(B, "box") end
	elseif a.st == "fall" then
		X.y = math.min(-BOX.h, X.y + BOX.fall)
		bhit(B, a.id, X.x - BOX.w / 2, X.y, X.x + BOX.w / 2, X.y + BOX.h, BOX.hit)
		if X.y >= -BOX.h then
			a.st, a.k = "burst", 0
			B:sfx("bighit")
			B:shake(8)
		end
	elseif a.st == "burst" then
		if a.k == 18 then -- the letters fly off the box at you
			local all = string.gsub(X.text, "[^A-Z!?]", "")
			local letters = {}
			for i = 1, math.min(#all, B.lostOn and 16 or 11) do letters[i] = string.sub(all, i, i) end
			for i, ch in letters do
				local x = X.x - BOX.w / 2 + 40 + ((i - 1) / math.max(1, #letters - 1)) * (BOX.w - 70)
				local y = X.y + 22
				local tg = B:nearest(x)
				local ang = tg and math.atan2(tg.y - 30 - y, tg.x - x) or -math.pi / 2
				table.insert(B.shots, { k = "letter", ch = ch, x = x, y = y, vx = math.cos(ang) * 1.2, vy = -2.5 - B:rand() * 1.5, sp = BOX.speed * (0.8 + B:rand() * 0.4), turn = BOX.turn,
					wait = 16 + (i - 1) * 3, life = BOX.life, r = 6, hit = BOX.letter, id = sid(B, "l"), pop = true })
			end
			B:sfx("glitch")
		end
		if a.k >= 18 then X.fade = math.min(1, X.fade + 0.06) end
		if a.k >= 40 then
			B.box, B.e.arms = nil, "idle"
			return true
		end
	end
	return false
end

--- The tape skipping: a glitch on screen and the PLAY readout stuttering.
local function skipFx(B)
	B.glitchK = 1
	B.osdLine = { text = "|| SKIP", t = 24 }
end
--- MISSING FRAMES: the tape skips - he's gone, then right behind you mid-grab. Three times (four, lost).
function K.start_frames(B, a)
	a.n, a.st, a.k = SKIP.n[B.lostOn and 2 or 1], "gone", 0
	B.pinned, B.e.hide = true, true
	skipFx(B)
end
function K.atk_frames(B, a)
	local E = B.e
	a.k += 1
	if a.st == "gone" then
		if a.k >= B:sp(SKIP.gone) then
			local f = B:nearest(E.x)
			local side = f and (f.facing > 0 and -1 or 1) or 1
			E.x = f and clamp(f.x + side * SKIP.behind, FLOOR.x1 + 20, FLOOR.x2 - 20) or 0
			E.y = (f and f.y < -40) and f.y + 10 or 0
			E.dir = (f and f.x < E.x) and -1 or 1
			E.hide, E.arms, E.sq, E.ghost = false, "grab", 0.4, 1
			a.st, a.k = "wind", 0
			B:sfx("glitch")
		end
	elseif a.st == "wind" then
		E.ghost = math.max(E.ghost, 0.5)
		if a.k >= B:sp(SKIP.wind) then
			a.st, a.k, a.id = "grab", 0, sid(B, "grab")
			B:sfx("swing")
		end
	elseif a.st == "grab" then
		local x = E.x + E.dir * 36
		bhit(B, a.id, math.min(E.x, x + E.dir * 30), E.y - 100, math.max(E.x, x + E.dir * 30), E.y - 10, SKIP.hit)
		if a.k >= SKIP.grab then
			a.n -= 1
			if a.n > 0 then
				a.st, a.k, E.hide = "gone", 0, true
				skipFx(B)
			else
				a.st, a.k = "back", 0
			end
		end
	elseif a.st == "back" then
		if E.y < 0 then E.y = math.min(0, E.y + 8) end
		if a.k >= 20 and E.y >= 0 then
			B.pinned, E.arms = false, "idle"
			return true
		end
	end
	return false
end

--- EXTRA LIVES: his life icons peel off the HUD and fly at you, chomping. One hit pops one.
function K.start_lives(B, a)
	local n = LIVES.n[B.lostOn and 2 or 1]
	for i = 0, n - 1 do -- (from the top-left of the arena, where the HUD is)
		table.insert(B.shots, { k = "head", x = -300 + i * 16, y = -260, vx = 1 + B:rand(), vy = 1, sp = LIVES.speed * (0.85 + B:rand() * 0.3), turn = LIVES.turn,
			wait = 20 + i * 14, life = LIVES.life, r = LIVES.r, hit = LIVES.hit, id = sid(B, "hd"), pop = true })
	end
	B.livesShown, a.k, B.e.arms = 0, 0, "point"
	B:sfx("laugh")
end
function K.atk_lives(B, a)
	a.k += 1
	if a.k > 60 then B.e.arms = "idle" end
	local heads = false
	for _, s in B.shots do
		if s.k == "head" then heads = true end
	end
	if a.k > 120 and not heads then
		B.livesShown = 3
		return true
	end
	return a.k > LIVES.life + 140
end

--- PLEASE STAND BY: red X's under you - then the picture cuts to a test card. Move! Spikes come up where the X's were.
function K.start_standby(B, a)
	a.st, a.k = "mark", 0
	B.marks = {}
	for _, f in living(B) do table.insert(B.marks, { k = "x", x = clamp(f.x, FLOOR.x1 + 20, FLOOR.x2 - 20) }) end
	if B.lostOn then table.insert(B.marks, { k = "x", x = (B:rand() - 0.5) * 400 }) end
	B.e.arms = "up"
	B:sfx("warn")
end
function K.atk_standby(B, a)
	a.k += 1
	if a.st == "mark" and a.k >= B:sp(STANDBY.mark) then
		a.st, a.k, B.card = "card", 0, 1
		B:sfx("buzz")
	elseif a.st == "card" then
		if a.k % 20 == 0 then B:sfx("buzz") end
		if a.k >= B:sp(STANDBY.card) then
			a.st, a.k, B.card, B.flash = "spike", 0, 0, 6
			for _, m in B.marks do table.insert(B.spikes, { x = m.x, t = 0, k = 0, id = sid(B, "sp") }) end
			B.marks = {}
			B:sfx("bighit")
			B:shake(10)
		end
	elseif a.st == "spike" then
		if a.k >= STANDBY.spike + 20 then
			B.e.arms = "idle"
			return true
		end
	end
	return false
end

--- BLEEDING COINS: red coins rain from the sky on shadows, dripping as they fall.
function K.start_coins(B, a)
	a.n, a.k, B.e.arms = COINS.n[B.lostOn and 2 or 1], 0, "wave"
	B:sfx("ding")
end
function K.atk_coins(B, a)
	a.k += 1
	local every = math.max(1, math.floor(B:sp(COINS.over) / a.n))
	if a.k % every == 0 and a.n > 0 then
		a.n -= 1
		local fs = B.m.fighters
		local f = fs[math.floor(B:rand() * #fs) + 1]
		local x = (B:rand() < 0.5 and f) and f.x + (B:rand() - 0.5) * 50 or FLOOR.x1 + 20 + B:rand() * (FLOOR.x2 - FLOOR.x1 - 40)
		table.insert(B.coins, { x = x, y = -380, vx = 0, vy = COINS.speed, life = 400, id = sid(B, "c"), spin = B:rand() * 6 })
		if a.n % 3 == 0 then B:sfx("ding") end
	end
	return a.n <= 0 and a.k > B:sp(COINS.over) + 40
end

--- HOPPLE'S FRIENDS: his little cartoon pals waddle in from both sides after you. One hit pops one.
function K.start_friends(B, a)
	local n = PALS.n[B.lostOn and 2 or 1]
	for i = 0, n - 1 do
		local side = (i % 2 == 1) and 1 or -1
		table.insert(B.shots, { k = "pal", type = i % 3, x = side * (FLOOR.x2 - 10 - i * 14), y = -PALS.r, vx = 0, vy = 0, r = PALS.r, life = PALS.life, wait = 10 + i * 18, hit = PALS.hit, id = sid(B, "pal"), pop = true, hop = 0 })
	end
	a.k, B.e.arms = 0, "wave"
	B:sfx("ding")
end
function K.atk_friends(B, a)
	a.k += 1
	if a.k > 50 then B.e.arms = "idle" end
	local pals = false
	for _, s in B.shots do
		if s.k == "pal" then pals = true end
	end
	return (a.k > 90 and not pals) or a.k > PALS.life + 40
end
--- A friend walking after the nearest fighter and hopping now and then.
local function stepPal(B, s)
	local f = B:nearest(s.x)
	s.vx = f and sign(f.x - s.x) * PALS.speed * (B.lostOn and 1.4 or 1) or 0
	s.x = clamp(s.x + s.vx, FLOOR.x1 + 8, FLOOR.x2 - 8)
	s.hop += 0.18
	s.y = -PALS.r - math.abs(math.sin(s.hop)) * 8
end

--- EMERGENCY BROADCAST (lost): an alert takes over the tape, then bars of crawling text sweep the arena.
function K.start_broadcast(B, a)
	a.st, a.k, a.i, B.alert, B.e.arms = "alert", 0, 1, 1, "up"
	B:sfx("airhorn")
end
function K.atk_broadcast(B, a)
	a.k += 1
	if a.st == "alert" then
		if a.k % 24 == 0 then B:sfx("buzz") end
		if a.k >= B:sp(CAST.alert) then a.st, a.k = "crawl", 0 end
		return false
	end
	if a.st == "crawl" and a.k == 1 then
		local d = B:rand() < 0.5 and 1 or -1
		for _, band in CAST.crawls[a.i] do
			table.insert(B.crawls, { band = band, d = d, x = d > 0 and FLOOR.x1 - 420 or FLOOR.x2 + 20, w = 400, id = sid(B, "cr") })
		end
		B:sfx("warn")
	end
	if a.st == "crawl" and a.k >= B:sp(CAST.gap) + 60 then
		a.i += 1
		a.k = 0
		if a.i > #CAST.crawls then a.st = "end" end
	end
	if a.st == "end" and #B.crawls == 0 then
		B.alert, B.e.arms = 0, "idle"
		return true
	end
	return false
end

--- DEBUG MODE (lost): a grid falls over everything, cells over you light up, and SOLID blocks drop - then lie there as ledges.
function K.start_debug(B, a)
	a.k, a.n, B.grid = 0, DEBUG.n, 1
	B.osdLine = { text = "DEBUG MODE", t = 90 }
	B:sfx("popup")
	B.e.arms = "point"
end
function K.atk_debug(B, a)
	a.k += 1
	if a.n > 0 and a.k > 30 and (a.k - 30) % B:sp(DEBUG.every) == 0 then
		a.n -= 1
		local fs = living(B)
		local f = #fs > 0 and fs[math.floor(B:rand() * #fs) + 1] or nil
		local C = DEBUG.cell
		local x = math.floor(((f and B:rand() < 0.75) and f.x or (B:rand() - 0.5) * 460) / C) * C + C / 2
		table.insert(B.blocks, { x = clamp(x, FLOOR.x1 + C / 2, FLOOR.x2 - C / 2), y = -360, st = "warn", t = 0, id = sid(B, "blk") })
		B:sfx("menu")
	end
	if a.n <= 0 and a.k > 30 + DEBUG.n * B:sp(DEBUG.every) + 60 then
		B.grid, B.e.arms = 0, "idle"
		return true
	end
	return false
end

--- IT SEES YOU (lost): the lights go, his face rises behind the hills, the ? blocks glow - then the jumpscare.
function K.start_sees(B, a)
	a.st, a.k, B.sinceSees, B.pinned = "dark", 0, 0, true
	B:sfx("rumble")
end
function K.atk_sees(B, a)
	local E = B.e
	a.k += 1
	if a.st == "dark" then
		B.dark = math.min(1, a.k / SEES.dark)
		if a.k >= SEES.dark then
			a.st, a.k, E.hide = "rise", 0, true
			B.scareLine = "DON'T LOOK AT IT.\nGET UP HIGH."
		end
	elseif a.st == "rise" then
		B.face = math.min(1, a.k / B:sp(SEES.rise))
		if a.k % 30 == 0 then B:sfx("rumble") end
		if a.k >= B:sp(SEES.rise) then
			a.st, a.k, B.scare, a.id = "scare", 0, 1, sid(B, "bite")
			B:sfx("scream")
			B:sfx("bighit")
			B:shake(20)
			B.scareLine = nil
		end
	elseif a.st == "scare" then
		if a.k <= 4 then bhit(B, a.id, FLOOR.x1 - 30, SEES.top, FLOOR.x2 + 30, 20, SEES.hit) end
		B.scare = math.max(0, 1 - a.k / SEES.scare)
		if a.k >= SEES.scare then
			a.st, a.k, B.face, E.hide, E.x, E.y, E.ghost = "back", 0, 0, false, 0, 0, 1
		end
	elseif a.st == "back" then
		B.dark = math.max(0, 1 - a.k / 30)
		if a.k >= 30 then
			B.pinned = false
			return true
		end
	end
	return false
end

--- RUN.: big red letters - then he drops to all fours at one end of the island and charges across it and back.
function K.start_run(B, a)
	local E = B.e
	local f = B:nearest(E.x)
	local side = (f and f.x > 0) and -1 or 1
	a.n, a.st, a.k, B.pinned = RUN.n[B.lostOn and 2 or 1], "wind", 0, true
	E.x, E.y, E.dir, E.ghost, B.glitchK = side * (FLOOR.x2 - 34), 0, -side, 1, 1
	bigText(B, "RUN.", 70)
	B:sfx("glitch")
	B:sfx("scream")
end
function K.atk_run(B, a)
	local E = B.e
	a.k += 1
	if a.st == "wind" then
		E.arms, E.sq, E.tilt = "grab", math.min(0.6, a.k / 30), E.dir * 0.2
		if a.k >= B:sp(RUN.wind) then a.st, a.k, a.id = "go", 0, sid(B, "run") end
	elseif a.st == "go" then
		E.tilt, E.arms, E.sq = E.dir * 0.75, "grab", -0.2
		E.x += E.dir * RUN.speed
		bhit(B, a.id, E.x - 36, -72, E.x + 36, 2, RUN.hit, { dirX = E.dir })
		if a.k % 7 == 0 then
			B:sfx("land")
			table.insert(B.stains, { x = E.x, r = 6, life = GORE.stain })
		end
		if math.abs(E.x) >= FLOOR.x2 - 34 then
			a.st, a.k = "skid", 0
			B:shake(4)
		end
	elseif a.st == "skid" then
		E.tilt = lerp(E.tilt, 0, 0.2)
		if a.k >= RUN.skid then
			a.n -= 1
			if a.n > 0 then
				E.dir, a.st, a.k, a.id = -E.dir, "go", 0, sid(B, "run")
				B:sfx("roar")
			else
				E.tilt, B.pinned, E.arms = 0, false, "idle"
				return true
			end
		end
	end
	return false
end

--- CREDITS ROLL: the screen goes dark like the end of the game, and its credits rise through the arena - each a bar with one gap.
function K.start_credits(B, a)
	a.k, B.dark, B.rows = 0, 0.45, {}
	local last = 0
	for i, text in CREDITS.lines do
		local function pick() return FLOOR.x1 + 40 + B:rand() * (FLOOR.x2 - FLOOR.x1 - 80 - CREDITS.gap) end
		local gx = pick()
		if i > 1 then
			local tries = 0
			while tries < 20 and math.abs(gx - last) < 90 do -- (not right above the last gap)
				gx = pick()
				tries += 1
			end
		end
		last = gx
		table.insert(B.rows, { text = text, y = 70 + (i - 1) * CREDITS.space, gx = gx, id = sid(B, "cr"), safe = i == #CREDITS.lines })
	end
	B.osdLine = { text = "THE END?", t = 120 }
	B:sfx("ding")
	B.e.arms = "idle"
end
function K.atk_credits(B, a)
	a.k += 1
	local done = true
	for _, r in B.rows do
		r.y -= CREDITS.speed
		if r.y >= -400 then done = false end
		if not (r.safe or r.y > 30 or r.y < -380) then
			bhit(B, r.id .. "a", FLOOR.x1 - 60, r.y - 6, r.gx, r.y + 4, CREDITS.hit)
			bhit(B, r.id .. "b", r.gx + CREDITS.gap, r.y - 6, FLOOR.x2 + 60, r.y + 4, CREDITS.hit)
		end
	end
	if done then
		B.rows, B.dark = nil, 0
		return true
	end
	return false
end

--- HIDE AND SEEK: dark, he sinks into the ground and counts to ten while his eyes creep toward you under the floor.
function K.start_hide(B, a)
	local E = B.e
	a.st, a.k, a.n, B.pinned, B.dark = "sink", 0, 0, true, 0
	B.seek = { x = E.x, on = false, glow = 0 }
	bigText(B, "LET'S PLAY HIDE AND SEEK", 80, 12)
	B:sfx("laugh")
end
function K.atk_hide(B, a)
	local E, S = B.e, B.seek
	a.k += 1
	if a.st == "sink" then
		B.dark = math.min(0.8, B.dark + 0.02)
		E.y = math.min(60, E.y + 1.6)
		E.sq = 0.3
		if E.y > 50 then E.hide, S.on, a.st, a.k = true, true, "count", 0 end
		return false
	end
	if a.st == "count" then
		local f = B:nearest(S.x)
		if f then S.x += sign(f.x - S.x) * math.min(HIDE.eyes, math.abs(f.x - S.x)) end
		S.x = clamp(S.x, FLOOR.x1 + 20, FLOOR.x2 - 20)
		if a.k % B:sp(HIDE.per) == 1 and a.n < 10 then
			a.n += 1
			bigText(B, a.n .. "...", HIDE.per, 22)
			B:sfx("ding")
		end
		if a.n >= 10 and a.k % B:sp(HIDE.per) == 0 then
			a.st, a.k = "warn", 0
			bigText(B, "READY OR NOT", HIDE.warn + 20, 18)
			B:sfx("warn")
		end
		return false
	end
	if a.st == "warn" then
		S.glow = 1
		B:shake(2)
		if a.k >= B:sp(HIDE.warn) then
			a.st, a.k, a.id = "burst", 0, sid(B, "seek")
			E.x, E.y, E.hide, E.sq, E.arms, S.on = S.x, 0, false, -0.8, "up", false
			B:sfx("scream")
			B:sfx("bighit")
			B:shake(14)
			for _ = 1, 18 do table.insert(B.drips, { x = S.x + (B:rand() - 0.5) * 40, y = -10 - B:rand() * 60, vy = -4 - B:rand() * 4 }) end
		end
		return false
	end
	if a.st == "burst" then
		if a.k <= 8 then bhit(B, a.id, E.x - HIDE.w / 2, -150, E.x + HIDE.w / 2, 4, HIDE.hit) end
		B.dark = math.max(0, B.dark - 0.03)
		if a.k >= 40 then
			B.seek, B.pinned, E.arms, B.dark = nil, false, "idle", 0
			return true
		end
	end
	return false
end

--- SAVE FILE: three save slots on the floor - EMPTY, CASSIE, YOU - shuffle; then every slot but the empty one is erased.
function K.start_save(B, a)
	local labels = { "EMPTY", "CASSIE", "YOU" }
	for i = #labels, 2, -1 do
		local j = math.floor(B:rand() * i) + 1
		labels[i], labels[j] = labels[j], labels[i]
	end
	B.slots = { labels = labels, glitch = 0, warn = false, erase = 0 }
	a.st, a.k, a.n, B.e.arms = "show", 0, SAVE.n, "point"
	bigText(B, "SELECT A FILE", 60, 16)
	B:sfx("menu")
end
function K.atk_save(B, a)
	local S = B.slots
	a.k += 1
	if a.st == "show" and a.k >= B:sp(SAVE.show) then a.st, a.k = a.n > 0 and "shuffle" or "warn", 0 end
	if a.st == "shuffle" then
		S.glitch = 1
		if a.k == 1 then
			B:sfx("glitch")
			local L = S.labels
			local i = math.floor(B:rand() * 3)
			local j = (i + 1 + math.floor(B:rand() * 2)) % 3
			L[i + 1], L[j + 1] = L[j + 1], L[i + 1]
		end
		if a.k >= B:sp(SAVE.shuffle) then
			S.glitch = 0
			a.n -= 1
			a.st, a.k = (a.n > 0 and B.lostOn) and "shuffle" or "warn", 0
			if a.st == "warn" then
				bigText(B, "DELETE ALL? YES", SAVE.warn + 10, 16)
				B:sfx("warn")
			end
		end
	end
	if a.st == "warn" then
		S.warn = true
		if a.k >= B:sp(SAVE.warn) then
			a.st, a.k, a.id = "erase", 0, sid(B, "save")
			B:sfx("buzz")
			B:sfx("bighit")
			B:shake(8)
		end
	end
	if a.st == "erase" then
		S.erase = a.k
		for i, x in SAVE.xs do
			if S.labels[i] ~= "EMPTY" then bhit(B, a.id .. i, x - SAVE.w / 2, -210, x + SAVE.w / 2, 4, SAVE.hit) end
		end
		if a.k >= SAVE.erase then
			B.slots, B.e.arms = nil, "idle"
			return true
		end
	end
	return false
end

--- PLAYER 2 HAS JOINED: a little black shadow of him mirrors the nearest fighter across the middle. Three hits delete it.
function K.start_p2(B, a)
	local f = B:nearest(0)
	B.p2 = { f = f, x = f and -f.x or 0, y = f and f.y or 0, hp = P2.hp, life = P2.life, hurt = 0, id = sid(B, "p2"), n = 0 }
	a.k = 0
	bigText(B, "PLAYER 2 HAS JOINED", 70, 14)
	B:sfx("ding")
	B:sfx("glitch")
	B.e.arms = "wave"
end
function K.atk_p2(B, a)
	local D = B.p2
	a.k += 1
	if not D then return true end
	if not D.f or not D.f.alive then D.f = B:nearest(D.x) end
	local f = D.f
	if f then
		D.x += (-f.x - D.x) * P2.follow
		D.y += (f.y - D.y) * P2.follow
	end
	D.y = math.min(0, D.y)
	D.life -= 1
	if D.hurt > 0 then D.hurt -= 1 end
	if a.k % P2.every == 0 then D.n += 1 end
	bhit(B, D.id .. "-" .. D.n, D.x - 12, D.y - 44, D.x + 12, D.y, P2.hit)
	if D.life <= 0 or D.hp <= 0 then
		if D.hp <= 0 then
			B:puff(D.x, D.y - 20, 0x000000, 10)
			B:puff(D.x, D.y - 20, 0xff2a2a, 8)
			bigText(B, "PLAYER 2 HAS LEFT", 50, 14)
			B:sfx("glass")
		end
		B.p2, B.e.arms = nil, "idle"
		return true
	end
	return false
end

--- CONTINUE?: a giant blood-soaked glove comes down on your shadow three times, counting down - then GAME OVER rolls along the floor.
function K.start_continue(B, a)
	local f = B:nearest(0)
	B.hand = { x = f and f.x or 0, y = -380, st = "track", k = 0 }
	a.n, a.k, B.e.arms = CONT.n, 0, "up"
	bigText(B, "CONTINUE?", 70, 22)
	B:sfx("menu")
end
function K.atk_continue(B, a)
	local H = B.hand
	if not H then return true end
	H.k += 1
	local f = B:nearest(H.x)
	if H.st == "track" then
		if f then H.x += (clamp(f.x, FLOOR.x1 + 40, FLOOR.x2 - 40) - H.x) * 0.12 end
		H.y += (-300 - H.y) * 0.1
		if H.k >= B:sp(CONT.track) then
			H.st, H.k = "lock", 0
			B:sfx("warn")
		end
	elseif H.st == "lock" then
		H.y -= 1.2
		if H.k >= B:sp(CONT.lock) then H.st, H.k, H.id = "fall", 0, sid(B, "glove") end
	elseif H.st == "fall" then
		H.y = math.min(0, H.y + CONT.fall)
		bhit(B, H.id, H.x - CONT.w / 2, H.y - 70, H.x + CONT.w / 2, H.y + 4, CONT.hit)
		if H.y >= 0 then
			H.st, H.k = "rest", 0
			a.n -= 1
			B:sfx("bighit")
			B:shake(12)
			bigText(B, tostring(a.n > 0 and a.n or 0), 40, 30)
			for _ = 1, 6 do table.insert(B.drips, { x = H.x + (B:rand() - 0.5) * 60, y = -20, vy = -3 - B:rand() * 3 }) end
		end
	elseif H.st == "rest" and H.k >= 22 then
		if a.n > 0 then
			H.st, H.k = "track", 0
		else
			bigText(B, "GAME OVER", 70, 22)
			B:sfx("roar")
			for _, d in { -1, 1 } do table.insert(B.waves, { x = H.x + d * 40, d = d, life = 80, id = sid(B, "go"), hit = CONT.wave }) end
			B.hand, B.e.arms = nil, "idle"
			return true
		end
	end
	return false
end

--------------------------------------------------------------------------- the switch: THE HAUNTING
--- Clears every attack effect (a cutscene, his death).
local function clearFx(B)
	B.slots, B.p2, B.hand, B.rows, B.seek, B.bigLine = nil, nil, nil, nil, nil, nil
	B.shots, B.waves, B.spikes, B.marks, B.crawls = {}, {}, {}, {}, {}
	B.box, B.card, B.dark, B.face, B.scare, B.grid, B.alert, B.scareLine = nil, 0, 0, 0, 0, 0, 0, nil
	local keep = {}
	for _, c in B.coins do
		if c.deco then table.insert(keep, c) end
	end
	B.coins = keep
	for _, b in B.blocks do
		if b.plat then dropPlat(B, b.plat) end
	end
	B.blocks = {}
end
--- The build is lost for good: the colours, his eyes and smile, the torn ear, the gore, the dying world.
local function goLost(B)
	B.lostOn, B.lost, B.gore = true, 1, 1
	B.e.eyes, B.e.grin, B.e.tear = 1, 1, 1
	B.livesShown = 0
end
--- Half health: THE HAUNTING - the match holds still while it plays (Boss:cutTick).
function K.onRage(B)
	B.pinned, B.e.hide, B.e.tilt = false, false, 0
	clearFx(B)
	B.atk = nil
	B.cut = { t = 0, once = {} }
	B.m.frozen = math.max(B.m.frozen, HAUNT.n + 2)
	B:sfx("glitch")
end
--- The cutscene's over: lost for good, and his second name card.
local function endCut(B)
	if not B.cut then return end
	B.cut, B.box, B.haunt, B.scare = nil, nil, nil, 0
	goLost(B)
	local E = B.e
	E.tilt, E.ghost, E.headDown, E.grin, E.y = 0, 0, 0, 1, 0
	B.m.frozen = 0
	B.wait = 60
	B.m:event({ k = "bossCard", name = "HOPPLE.LOST", title = "HE NEVER LET HER STOP PLAYING", tag = "-  LOST BUILD  -" })
end
local stepWorld, stepGore -- (below)
--- One frame of THE HAUNTING (see `HAUNT`).
function K.cutStep(B)
	local C = B.cut
	C.t += 1
	local t, E, H = C.t, B.e, HAUNT
	local function once(key, at, fn)
		if t >= at and not C.once[key] then
			C.once[key] = true
			fn()
		end
	end
	B.mt += 1
	if B.flash > 0 then B.flash -= 1 end
	B.glitchK *= 0.92
	if t < H.tear then E.arms, E.dir, E.y = "wave", 1, 0 end
	once("ask", H.ask, function() B.box = { x = E.x, y = -230, shown = 0, text = "YOU'RE STILL PLAYING?", fade = 0, cut = true, shake = 0 } end)
	if B.box and B.box.cut and t < H.tear then
		local n = math.min(#B.box.text, t // 2)
		if n > B.box.shown then
			B.box.shown = n
			B:sfx("menu")
		end
	end
	once("tear", H.tear, function()
		B.box, B.glitchK, B.flash = nil, 1, 6
		B:sfx("glitch")
		B:sfx("buzz")
		B:shake(10)
		B.osdLine = { text = "TRACKING", t = 40 }
		E.eyes = 1
	end)
	if t > H.tear and t < H.black then
		E.ghost = 0.6 + B:rand() * 0.4
		E.tilt = (B:rand() - 0.5) * 0.12
		E.grin = B:rand() < 0.3 and 1 or 0
		if t % 5 == 0 then B:sfx("glitch") end
	end
	-- the dark
	once("black", H.black, function()
		B.haunt = { poster = -1, scale = 1, shake = 0, words = 0, red = false, static = false }
		B:sfx("buzz")
		E.ghost, E.tilt = 0, 0
	end)
	local hn = B.haunt
	if hn and t < H.back then
		local fl = nil
		for _, F in FLASHES do
			if t >= F[1] and t < F[2] then fl = F end
		end
		hn.poster = t >= H.scrawl and ((t < H.red or t % 8 < 6) and 1 or 0) or (fl and 0 or -1)
		if fl and t == fl[1] then
			B:sfx("buzz")
			B:sfx("glitch")
		end
		local q = math.min(1, (t - H.scrawl) / (H.quiet - H.scrawl))
		hn.scale = t >= H.scrawl and lerp(1.0, 1.55, q) or 1.0
		hn.shake = t >= H.scrawl and lerp(1, 7, q) or (fl and 3 or 0)
		hn.words = t >= H.words and math.min(MAX_WORDS, math.floor((t - H.words) / (t > H.scrawl and 2.2 or 4.5))) or 0
		hn.red = t >= H.red
		hn.static = fl ~= nil or (t >= H.scrawl and B:rand() < 0.2)
		local every = math.round(lerp(46, 10, clamp((t - H.words) / (H.quiet - H.words), 0, 1)))
		if t >= H.words and t < H.quiet and t % every == 0 then
			B:sfx("bighit")
			B:shake(2)
		end
		once("scrawl", H.scrawl, function()
			B:sfx("scream")
			B:sfx("buzz")
		end)
		if t >= H.quiet then hn.poster, hn.words, hn.static, hn.shake = -1, 0, false, 0 end
		once("quiet", H.quiet, function()
			goLost(B)
			E.y, E.arms, E.headDown, E.grin = 0, "idle", 1, 0.2
		end)
		once("scare", H.scare, function()
			B.scare = 1
			B:sfx("scream")
			B:sfx("bighit")
			B:shake(18)
		end)
		if t >= H.scare then B.scare = t < H.back - 6 and 1 or math.max(0, (H.back - t) / 6) end
	end
	once("back", H.back, function()
		B.haunt, B.scare, B.flash, B.bolt, B.girlI = nil, 0, 4, 12, 0
		B:sfx("thunder")
	end)
	if t >= H.back then
		stepWorld(B)
		E.headDown = math.max(0, 1 - math.max(0, t - (H.speak - 30)) / 40)
		stepGore(B)
	end
	once("speak", H.speak, function()
		B.box = { x = E.x, y = -230, shown = 0, text = "THEN LET'S PLAY THE REAL GAME.", fade = 0, cut = true, red = true, shake = 0 }
		B:sfx("laugh")
	end)
	if t >= H.speak and B.box and B.box.cut then
		E.grin = math.min(1, (t - H.speak) / 50)
		local n = math.min(#B.box.text, (t - H.speak) // 2)
		if n > B.box.shown then
			B.box.shown = n
			B:sfx("menu")
		end
	end
	once("card", H.card, function()
		B.box, B.flash = nil, 10
		B:sfx("roar")
	end)
	if t >= H.n then endCut(B) end
end

--------------------------------------------------------------------------- the lost world
--- The lost world's frame: lightning and the girl on the hills, the bobbing ? blocks (carrying whoever stands on them).
stepWorld = function(B)
	if not B.lostOn then return end
	B.hillOff += 0.15
	if B.bolt > 0 then B.bolt -= 1 end
	B.nextBolt -= 1
	if B.nextBolt <= 0 and not B.cut then
		B.bolt = 12
		B.nextBolt = WORLD.bolt[1] + math.floor(B:rand() * (WORLD.bolt[2] - WORLD.bolt[1]))
		B.girlI = (B.girlI + 1) % (WORLD.girls + 1)
		B:sfx("thunder")
		B.boltX = 80 + B:rand() * 480
	end
	local P = platforms(B)
	for _, L in { { 2, 0 }, { 3, math.pi } } do
		local p = P[L[1]]
		if p then
			local ny = math.round(LEDGE.y + math.sin(B.mt * math.pi * 2 / WORLD.period + L[2]) * WORLD.bob)
			local dy = ny - p.y
			if dy ~= 0 then
				p.y = ny
				for _, f in B.m.fighters do
					if f.grounded and f.platform == p then f.y += dy end
				end
			end
		end
	end
end
--- His blood: drips off his mouth and hands, and the stains they leave on the grass.
stepGore = function(B)
	local E = B.e
	if B.gore > 0 and not E.hide and B.mt % GORE.drip == 0 then
		local d = E.dir
		local from = ({ { E.x + d * 10, E.y - 70 }, { E.x + d * 26, E.y - 46 }, { E.x - d * 22, E.y - 46 }, { E.x + d * 4, E.y - 36 } })[math.floor(B:rand() * 4) + 1]
		table.insert(B.drips, { x = from[1] + (B:rand() - 0.5) * 6, y = from[2], vy = 0.5 })
	end
	local keep = {}
	for _, p in B.drips do
		p.vy += 0.3
		p.y += p.vy
		if p.y >= -1 then
			if #B.stains < 60 then table.insert(B.stains, { x = p.x, r = 3 + B:rand() * 5, life = GORE.stain }) end
		else
			table.insert(keep, p)
		end
	end
	B.drips = keep
	local ks = {}
	for _, s in B.stains do
		s.life -= 1
		if s.life > 0 then table.insert(ks, s) end
	end
	B.stains = ks
end

--------------------------------------------------------------------------- every frame
--- Moves and hits with everything he's thrown: shockwaves, letters, heads and friends, spikes, coins, crawls, blocks.
local function stepFx(B)
	local kw = {}
	for _, w in B.waves do
		w.x += w.d * HOP.waveSpeed
		w.life -= 1
		bhit(B, w.id, w.x - 10, -18, w.x + 10, 2, w.hit or HOP.wave)
		if w.life > 0 and w.x > FLOOR.x1 - 20 and w.x < FLOOR.x2 + 20 then table.insert(kw, w) end
	end
	B.waves = kw
	local ks = {}
	for _, s in B.shots do
		s.life -= 1
		if s.wait > 0 then
			s.wait -= 1
			s.x += s.vx
			s.y += s.vy
			s.vy *= 0.9
			s.vx *= 0.9
		elseif s.k == "pal" then
			stepPal(B, s)
			bhit(B, s.id, s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r, s.hit)
		else
			local f = B:nearest(s.x)
			if f then
				local want, cur = math.atan2(f.y - 26 - s.y, f.x - s.x), math.atan2(s.vy, s.vx)
				local d = want - cur
				while d > math.pi do d -= math.pi * 2 end
				while d < -math.pi do d += math.pi * 2 end
				local a = cur + clamp(d, -s.turn, s.turn)
				s.vx, s.vy = math.cos(a) * s.sp, math.sin(a) * s.sp
			end
			s.x += s.vx
			s.y += s.vy
			bhit(B, s.id, s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r, s.hit, { dirX = sign(s.vx) ~= 0 and sign(s.vx) or 1 })
		end
		if s.life > 0 and not s.dead then table.insert(ks, s) end
	end
	B.shots = ks
	local kp = {}
	for _, sp in B.spikes do
		sp.t += 1
		sp.k = sp.t < 6 and sp.t / 6 or (sp.t > STANDBY.spike and math.max(0, 1 - (sp.t - STANDBY.spike) / 10) or 1)
		if sp.t < STANDBY.spike then bhit(B, sp.id, sp.x - STANDBY.spikeW / 2, -STANDBY.spikeH * sp.k, sp.x + STANDBY.spikeW / 2, 2, STANDBY.hit) end
		if sp.t < STANDBY.spike + 10 then table.insert(kp, sp) end
	end
	B.spikes = kp
	local kc = {}
	for _, c in B.coins do
		c.life -= 1
		c.spin = (c.spin or 0) + 0.25
		if c.deco then
			c.vy += 0.3
			c.x += c.vx
			c.y = math.min(-4, c.y + c.vy)
		else
			c.y += c.vy
			if c.y < -6 then bhit(B, c.id, c.x - 7, c.y - 8, c.x + 7, c.y + 8, COINS.hit) end
			if c.y >= -6 and not c.landed then
				c.landed, c.life = true, 50
				B:sfx("ding")
			end
		end
		if c.life > 0 then table.insert(kc, c) end
	end
	B.coins = kc
	local HB = { lo = { -30, 2 }, hi = { -138, -98 }, hi2 = { -150, -104 } }
	local kr = {}
	for _, c in B.crawls do
		c.x += c.d * CAST.speed
		local yy = HB[c.band]
		bhit(B, c.id, c.x, yy[1], c.x + c.w, yy[2], CAST.hit, { dirX = c.d })
		if (c.d > 0 and c.x < FLOOR.x2 + 60) or (c.d < 0 and c.x + c.w > FLOOR.x1 - 60) then table.insert(kr, c) end
	end
	B.crawls = kr
	local kb = {}
	for _, b in B.blocks do
		b.t += 1
		local C = DEBUG.cell
		local gone = false
		if b.st == "warn" then
			if b.t >= B:sp(DEBUG.warn) then b.st, b.t = "fall", 0 end
		elseif b.st == "fall" then
			b.y = math.min(-C, b.y + DEBUG.fall)
			bhit(B, b.id, b.x - C / 2, b.y, b.x + C / 2, b.y + C, DEBUG.hit)
			if b.y >= -C then
				b.st, b.t = "lie", 0
				B:sfx("bighit")
				B:shake(4)
				b.plat = { x1 = b.x - C / 2, x2 = b.x + C / 2, y = -C, solid = false, temp = true }
				table.insert(platforms(B), b.plat)
			end
		elseif b.st == "lie" and b.t >= DEBUG.lie then
			dropPlat(B, b.plat)
			gone = true
		end
		if not gone then table.insert(kb, b) end
	end
	B.blocks = kb
end
--- His score goes up when he hits you (the fake HUD).
local function watchHits(B)
	for _, f in B.m.fighters do
		local p = B.prevPct[f] or f.percent
		if f.percent > p then B.score += math.round((f.percent - p) * 100) end
		B.prevPct[f] = f.percent
	end
end
--- Players' hits: letters, life heads and friends pop; PLAYER 2 takes a hit.
function K.strikeExtra(B, hbs)
	for _, hb in hbs do
		if hb.owner then
			for _, s in B.shots do
				if s.pop and not s.dead and s.wait <= 0 and hb.x1 < s.x + s.r and hb.x2 > s.x - s.r and hb.y1 < s.y + s.r and hb.y2 > s.y - s.r then
					s.dead = true
					B:puff(s.x, s.y, 0xffffff, 6)
					B:puff(s.x, s.y, s.k == "head" and 0xf6ecd4 or 0xff4a6a, 5)
					B:sfx("popup")
				end
			end
		end
	end
	local D = B.p2
	if D and D.hurt <= 0 then
		for _, hb in hbs do
			if hb.owner and hb.x1 < D.x + 14 and hb.x2 > D.x - 14 and hb.y1 < D.y and hb.y2 > D.y - 46 then
				D.hp -= 1
				D.hurt = 20
				B:puff(D.x, D.y - 22, 0xffffff, 6)
				B:sfx("hit")
				break
			end
		end
	end
end

--- The arena's own hazards: STATIC (a column of static, then a shock) and TRACKING ROLL (a band of bad tape - jump it).
local function stepHazards(B)
	if not B.hzA then
		B.hzNext -= 1
		if B.hzNext > 0 then return end
		local kind = B.hzLast == "static" and "track" or (B.hzLast == "track" and "static" or (B:rand() < 0.5 and "static" or "track"))
		B.hzLast = kind
		B.hzA = { kind = kind, t = 0, id = sid(B, kind) }
		B:sfx("warn")
		if kind == "static" then
			B.m:event({ k = "bossRage", s = "STATIC!" })
			local fs = B.m.fighters
			local f = fs[math.floor(B:rand() * #fs) + 1]
			B.hzA.x = clamp(f and f.x or 0, FLOOR.x1 + 30, FLOOR.x2 - 30)
			B.static = B.hzA
		else
			B.m:event({ k = "bossRage", s = "TRACKING ROLL!\nJUMP IT" })
			B.hzA.d = B:rand() < 0.5 and 1 or -1
			B.hzA.x = B.hzA.d > 0 and FLOOR.x1 - 60 or FLOOR.x2 + 60
			B.track = B.hzA
		end
	end
	local h = B.hzA
	h.t += 1
	local done = false
	if h.kind == "static" then
		if h.t == STATIC.warn then
			B:sfx("buzz")
			B:shake(4)
		end
		if h.t >= STATIC.warn and h.t < STATIC.warn + STATIC.dur then bhit(B, h.id, h.x - STATIC.w / 2, -260, h.x + STATIC.w / 2, 4, STATIC.hit) end
		if h.t >= STATIC.warn + STATIC.dur + 10 then
			B.static = nil
			done = true
		end
	elseif h.t >= TRACK.warn then
		h.x += h.d * TRACK.speed
		bhit(B, h.id, h.x - 24, -TRACK.h, h.x + 24, 2, TRACK.hit, { dirX = h.d })
		if h.x < FLOOR.x1 - 80 or h.x > FLOOR.x2 + 80 then
			B.track = nil
			done = true
		end
	end
	if done then
		B.hzA = nil
		B.hzNext = HZ.gap
	end
end

--- His frame: hazards, physics, his effects, the lost world; the cartoon's eyes now and then.
function K.step(B)
	B.mt += 1
	if B.flash > 0 then B.flash -= 1 end
	B.glitchK *= 0.9
	local E = B.e
	if B.dying == 0 then
		stepHazards(B)
		if B.atk and B.atk.id ~= B.atkId then
			B.atkId = B.atk.id
			if B.lostOn then B.sinceSees = (B.sinceSees or 2) + 1 end
		end
		physics(B)
		stepFx(B)
		watchHits(B)
		if not B.lostOn and B:rand() < 0.004 then B.blinkT = 4 end -- the cartoon's eyes... for a frame
	end
	if B.blinkT > 0 then B.blinkT -= 1 end
	if B.lostOn then
		stepWorld(B)
		stepGore(B)
	end
	E.ghost *= 0.9
	if B.bigLine then
		B.bigLine.t -= 1
		if B.bigLine.t <= 0 then B.bigLine = nil end
	end
	if B.osdLine then
		B.osdLine.t -= 1
		if B.osdLine.t <= 0 then B.osdLine = nil end
	end
end

--------------------------------------------------------------------------- GAME OVER (his death)
function K.onDeath(B)
	B.hzA, B.static, B.track = nil, nil, nil
end
--- GAME OVER: he freezes, the picture tears, he falls apart into pixels, THANK YOU FOR PLAYING... and the tape stops.
function K.stepDeath(B)
	local t, E = B.dying, B.e
	if t == 1 then
		clearFx(B)
		B.pinned, E.y, E.hide = true, math.min(0, E.y), false
	end
	if t < DIE.freeze then
		E.ghost = 1
		E.tilt = (B:rand() - 0.5) * 0.2
		if t % 4 == 0 then B:sfx("glitch") end
	end
	if t == DIE.freeze then
		B.osdLine = { text = "|| PAUSE", t = 50 }
		B:sfx("buzz")
	end
	if t == DIE.pixels then -- he falls apart into pixels (the screens scatter them)
		E.hide = true
		B:sfx("glass")
		B:sfx("bighit")
		B:shake(12)
	end
	if t == DIE.thanks then B:sfx("ding") end
	if t == DIE.stop then
		B.osdLine, B.flash = { text = "STOP", t = 200 }, 6
		B:sfx("buzz")
	end
end

--------------------------------------------------------------------------- what the screens get
local R = math.round
local function r1(v) return R(v * 10) / 10 end
local function r2(v) return R(v * 100) / 100 end
function K.snapView(B)
	local E = B.e
	local P = platforms(B)
	local v = {
		t = B.mt, lost = B.lost, e = { R(E.x), R(E.y), E.dir, r2(E.sq), E.arms, E.eyes, r2(E.grin), r2(E.tilt), E.hide and 1 or 0, r2(E.ghost), E.tear, r2(E.headDown) },
		gore = B.gore, bk = B.blinkT, nx = R((B:nearest(E.x) or E).x), fl = B.flash, gk = r2(B.glitchK), sc = B.score, lv = B.livesShown, dy = B.dying,
		ly = { P[2] and P[2].y or LEDGE.y, P[3] and P[3].y or LEDGE.y },
	}
	if B.card > 0 then v.card = 1 end
	if B.dark > 0 then v.dark = r2(B.dark) end
	if B.face > 0 then v.face = r2(B.face) end
	if B.scare > 0 then v.scare = r2(B.scare) end
	if B.grid > 0 then v.grid = 1 end
	if B.alert > 0 then v.alert = 1 end
	if B.osdLine then v.osd = B.osdLine.text end
	if B.scareLine then v.sl = B.scareLine end
	if B.bigLine then v.big = { B.bigLine.s, B.bigLine.size } end
	if #B.marks > 0 then
		v.mk = {}
		for _, m in B.marks do table.insert(v.mk, { m.k, R(m.x), R(m.r or 0), m.lock and 1 or 0 }) end
	end
	if #B.waves > 0 then
		v.wv = {}
		for _, w in B.waves do table.insert(v.wv, { R(w.x), w.d }) end
	end
	if #B.spikes > 0 then
		v.sk = {}
		for _, s in B.spikes do table.insert(v.sk, { R(s.x), r2(s.k) }) end
	end
	if #B.shots > 0 then
		v.sh = {}
		for _, s in B.shots do table.insert(v.sh, { s.k, R(s.x), R(s.y), r1(s.vx), r1(s.vy), s.ch or s.type or 0 }) end
	end
	if #B.coins > 0 then
		v.co = {}
		for _, c in B.coins do table.insert(v.co, { R(c.x), R(c.y), r1(c.spin), c.deco and 1 or 0, c.landed and 1 or 0 }) end
	end
	if #B.crawls > 0 then
		v.cr = {}
		for _, c in B.crawls do table.insert(v.cr, { c.band, R(c.x), c.w }) end
	end
	if #B.blocks > 0 then
		v.bl = {}
		for _, b in B.blocks do table.insert(v.bl, { R(b.x), R(b.y), b.st }) end
	end
	if B.box then
		local X = B.box
		v.box = { R(X.x), R(X.y), X.shown, X.text, r2(X.fade or 0), X.shake or 0, X.red and 1 or 0, X.cut and 1 or 0 }
	end
	if B.static then v.st = { R(B.static.x), B.static.t } end
	if B.track then v.tk = { R(B.track.x), B.track.t } end
	if #B.drips > 0 then
		v.dr = {}
		for _, p in B.drips do table.insert(v.dr, { R(p.x), R(p.y) }) end
	end
	if #B.stains > 0 then
		v.sn = {}
		for _, s in B.stains do table.insert(v.sn, { R(s.x), r1(s.r), s.life }) end
	end
	if B.lostOn then v.w = { B.bolt, R(B.boltX), B.girlI, r1(B.hillOff) } end
	if B.rows then
		v.rw = {}
		for _, r in B.rows do table.insert(v.rw, { r.text, R(r.y), R(r.gx), r.safe and 1 or 0 }) end
	end
	if B.seek then v.sx = { R(B.seek.x), B.seek.on and 1 or 0, B.seek.glow } end
	if B.slots then v.sv = { B.slots.labels, B.slots.glitch, B.slots.warn and 1 or 0, B.slots.erase } end
	if B.p2 then v.p2 = { R(B.p2.x), R(B.p2.y), B.p2.hp, B.p2.hurt } end
	if B.hand then v.hd = { R(B.hand.x), R(B.hand.y), B.hand.st } end
	if B.haunt then
		local h = B.haunt
		v.hn = { h.poster, r2(h.scale), r1(h.shake), h.words, h.red and 1 or 0, h.static and 1 or 0, B.cut and B.cut.t or 0 }
	end
	if B.cut then v.cut = B.cut.t end
	return v
end
-- (the parts list the older bosses use: HOPPLE is drawn by HoppleDraw)
function K.view() end

-- his drawing (players' screens)
require(script.Parent.HoppleDraw).attach(K)

return K
