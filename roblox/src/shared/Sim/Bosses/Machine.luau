-- BEIGE.EXE, THE OLD MACHINE (boss V) on THE DESKTOP - port of src/stage/machineBossStage.js. A snobby vintage 90s
-- computer (no real brand, logo, program or OS name): a fat beige CRT floating over a desk in a bedroom, its tower
-- beside it, and its giant MOUSE CURSOR for a hand. It attacks with its PROGRAMS, each window zooming out of its screen.
--   Weak point: its SCREEN (x1; x1.5 while NOT RESPONDING - every few attacks it freezes). Casing x0.5, cursor x0.3.
--   Programs: PAINT, MINESWEEPER, CALCULATOR, NOTEPAD, SOLITAIRE, DOUBLE CLICK, ERROR CASCADE (dialogs land as ledges),
--   SLUDGE (puddles slow you); enraged (FATAL EXCEPTION) adds MEDIA PLAYER, RECYCLE BIN, PIPES, SYSTEM CRASH; below 35%
--   the CD tray slides out (CDs); below 20% it dials up and goes ONLINE: SPAM, BANNERS, SNAKE.
--   Its death: SHUT DOWN (IT IS NOW SAFE TO TURN OFF YOUR COMPUTER). Arena hazards: POP-UP, DIAL-UP.
-- Drawn on the players' screens by `draw` / `drawFront` (the web game's drawing, ported through client/Gfx) from the
-- state `snapView` sends; the arena (the bedroom, the shelves, the desk) is captured (Generated/BossArt).

local Boss = require(script.Parent.Parent.Boss)

local K = {}
K.NAME, K.SHORT, K.TITLE, K.COLOR, K.COINS = "BEIGE.EXE, THE OLD MACHINE", "BEIGE.EXE", "THE COMPUTER THAT WILL NOT SHUT DOWN", 0x30c8b0, 420
K.BLURB = "A SNOBBY 90S COMPUTER THAT NEVER SHUT DOWN. NEAR THE END IT DIALS UP AND GOES ONLINE. HIT ITS SCREEN WHEN IT FREEZES."
K.TAUNTS = { "PLAYER HAS PERFORMED AN ILLEGAL OPERATION AND WILL BE SHUT DOWN.", "ARE YOU SURE YOU WANT TO QUIT?  ...TOO LATE.", "PRESS ANY KEY TO CONTINUE LOSING." }
K.HP, K.W, K.H = 640, 200, 160
K.rageLine = "FATAL EXCEPTION!"
K.ROMAN = "V"

-- 90s desktop greys, title-bar blue, beige plastic, its screen, sludge, cards, pipes
local C = { out = 0x101010, grey = { 0x404040, 0x808080, 0xc0c0c0, 0xdfdfdf, 0xffffff }, navy = 0x000080, blue = 0x1084d0,
	beige = { 0x8a8070, 0xb8ae98, 0xd8d0b8, 0xece6d4 }, screen = { 0x0a2a1a, 0x103a24, 0x30ff80, 0xb0ffd0 }, bsod = 0x0000aa,
	sludge = { 0x2a1a3a, 0x5a2a6a, 0x8a4a9a, 0xc08ad0 }, card = { 0xffffff, 0xd02020, 0x101010, 0x2050c0 }, pipe = { 0xc02020, 0x20a040, 0x2060d0, 0xe0c020 } }
-- the monitor: where its screen's centre floats, its size, the casing round it
local MON = { x = 0, y = -150, sw = 170, sh = 124, bez = 22 }
local CLICK = { track = 54, drop = 7, hold = 8, hit = { 12, { 70, 6.2, 0.9 } } }
local PAINT = { stroke = 54, warn = 34, cols = { 0xff3040, 0x30a0ff, 0xffd020, 0x40d060, 0xc040ff, 0xff8020 }, hit = { 10, { 45, 5.8, 0.75 } }, fill = { 12, { 85, 6, 0.75 } } }
local MINES = { w = 45, n = { 4, 6 }, reveal = 60, chain = 7, hit = { 11, { 80, 6, 0.8 } } }
local CALC = { n = { 5, 7 }, every = 13, flight = 42, grav = 0.3, hit = { 8, { 55, 5.2, 0.6 } } }
local NOTES = { words = { "GET OUT", "GO AWAY", "BYE BYE" }, every = 9, speed = 6.5, hit = { 7, { 30, 5.2, 0.6 } } }
local SLUDGE = { n = { 2, 3 }, every = 40, pour = 26, life = 420, w = 84, slow = 12, hit = { 5, { 80, 4.4, 0.35 } } }
local CDS = { at = 0.35, n = { 4, 6 }, every = 11, speed = 8, r = 13, spread = 60, hit = { 7, { 40, 5.4, 0.65 } } }
local SNOB = { every = 420, lines = { "HOW QUAINT.", "UGH. A PEASANT.", "YOU CALL THAT A COMBO?", "I HAVE 640K. YOU HAVE NOTHING.", "DO NOT TOUCH MY KEYBOARD.", "PATHETIC. TRULY.", "I WAS TOP OF THE LINE, YOU KNOW." },
	hurt = { "HOW DARE YOU.", "MY SCREEN!", "FINGERPRINTS?! DISGUSTING.", "YOU WILL PAY FOR THAT." } }
local MUSIC = { w = 45, beat = 24, beats = 9, tall = 130, hit = { 9, { 85, 5.6, 0.6 } } }
local BIN = { suck = 80, pull = 1.25, n = 6, hit = { 8, { 50, 5.4, 0.65 } } }
-- NOTEPAD's pixel letters (5x7, one bit per pixel per row)
local GLYPHS = { G = { 14, 17, 16, 23, 17, 17, 15 }, E = { 31, 16, 16, 30, 16, 16, 31 }, T = { 31, 4, 4, 4, 4, 4, 4 }, O = { 14, 17, 17, 17, 17, 17, 14 }, U = { 17, 17, 17, 17, 17, 17, 14 },
	A = { 14, 17, 17, 31, 17, 17, 17 }, W = { 17, 17, 17, 21, 21, 21, 10 }, Y = { 17, 17, 10, 4, 4, 4, 4 }, B = { 30, 17, 17, 30, 17, 17, 30 } }
local ERR = { n = { 3, 4 }, every = 16, warn = 34, fall = 13, w = 96, h = 62, life = 260, hit = { 11, { 80, 5.8, 0.75 } } }
local CARDS = { n = { 5, 7 }, every = 9, bounce = 0.82, grav = 0.32, hit = { 7, { 55, 5, 0.6 } } }
local PIPES = { n = 2, step = 14, every = 3, steps = 46, hit = { 9, { 60, 5.4, 0.6 } } }
local CRASH = { n = 9, every = 6, warn = 30, hit = { 9, { 80, 5, 0.55 } } }
local HANG = { every = 4, dur = 170 }
local POPUP = { warn = 50, hit = { 10, { 80, 5.6, 0.7 } } }
local DIAL = { warn = 70, on = 60, h = 30, hit = { 5, { 40, 4.6, 0.4 } } }
local SHUT = { crash = 60, safe = 70, off = 170, len = 320 }
local ONLINE = { at = 0.2, dial = 150, open = 1.6 }
local SPAM = { n = { 6, 8 }, every = 9, speed = 4.2, turn = 0.045, home = 110, life = 240, hit = { 6, { 45, 4.6, 0.5 } } }
local BANNER = { n = 3, warn = 46, gap = 40, speed = 8, h = 24, ys = { -24, -84, -138 }, len = 260, hit = { 8, { 40, 5, 0.6 } }, words = { "CLICK HERE!", "YOU WIN!!!", "FREE MONEY", "FREE RAM", "1 NEW MSG", "HIT #99999" } }
local SNAKE = { cell = 16, step = { 6, 5 }, grow = 14, start = 4, life = 300, hit = { 7, { 50, 5, 0.55 } } }
-- the arena's own hazards in a boss fight: how long before the first, and between them
local HZ = { first = 1500, gap = 1250, jitter = 240 }
K.DEATH = SHUT.len

local function lerp(a, b, k) return a + (b - a) * k end
local function clamp(v, a, b) return math.max(a, math.min(b, v)) end
local function sign(v) return v > 0 and 1 or (v < 0 and -1 or 0) end

function K.init(B)
	B.cur = { x = 120, y = -120, mode = "arrow", press = 0, vy = 0 }
	B.count, B.hang, B.blue, B.mood = 0, 0, 0, "idle"
	B.puddles, B.discs, B.tray, B.pour, B.low = {}, {}, 0, nil, false
	B.errs, B.cards, B.pipes, B.blocks, B.dial, B.win = {}, {}, {}, {}, nil, nil
	B.paint, B.fill, B.mines, B.digits, B.letters, B.viz, B.balls, B.keyFlash = nil, nil, nil, {}, {}, nil, {}, nil
	B.online, B.needDial, B.dialing, B.onlineK = false, false, false, 0
	B.spam, B.banners, B.snake = {}, {}, nil
	B.uidM, B.mt, B.offK = 0, 0, 0
	B.hzNext, B.hzA = HZ.first, nil
	B.lastHurtLine = -999
end
--- A fresh id for things it throws.
local function uid(B, tag)
	B.uidM += 1
	return "mc-" .. tag .. "-" .. B.uidM
end
--- How far it floats up and down.
local function bob(B)
	return math.sin(B.mt * 0.03) * 6 + (B.hang > 0 and 18 or 0)
end
--- Its screen: what the camera, the death and the CPU aim at.
function K.core(B)
	return { x = MON.x, y = MON.y + bob(B) }
end
--- Where it can be hit: the screen (x1, x1.5 NOT RESPONDING), the casing (x0.5), the cursor (x0.3).
function K.hurt(B)
	local c, sw, sh, b, k = K.core(B), MON.sw / 2, MON.sh / 2, MON.bez, B.cur
	return {
		{ x1 = c.x - sw, y1 = c.y - sh, x2 = c.x + sw, y2 = c.y + sh, mult = B.dialing and ONLINE.open or (B.hang > 0 and 1.5 or 1.0) },
		{ x1 = c.x - sw - b, y1 = c.y - sh - b, x2 = c.x + sw + b, y2 = c.y + sh + b + 20, mult = 0.5 },
		{ x1 = k.x - 4, y1 = k.y - 4, x2 = k.x + 30, y2 = k.y + 46, mult = 0.3 },
	}
end
--- What it does next: every few attacks it hangs; enraged adds more; ONLINE (its last phase) spams, banners and snakes.
function K.pattern(B, phase)
	if B.needDial then return { "connect" } end
	if B.count % HANG.every == HANG.every - 1 then return { "hang" } end
	if B.online then return { "spam", "banner", "snake", "cds", "spam", "banner", "sludge", "snake", "music" } end
	if B.low then return { "cds", "sludge", "cds", "paint", "mines", "music", "bin", "notes" } end
	if phase == 1 then return { "paint", "mines", "calc", "notes", "click", "errors", "cards", "sludge" } end
	return { "paint", "mines", "calc", "notes", "music", "bin", "errors", "pipes", "crash", "sludge" }
end
--- It says something snobby (a line from `list`) over its screen.
local function snob(B, list)
	local c = K.core(B)
	B:say(c.x, c.y - 40, list[math.floor(B:rand() * #list) + 1], 0xc8ffd8)
	B:sfx("menu")
end
--- Half health: the screen goes BLUE and the room flickers blue.
function K.onRage(B)
	B.blue = 150
	B:sfx("glitch")
	B:sfx("ding")
	B:shake(8)
end
--- A hit on its screen: now and then it's outraged.
function K.onHurt(B, r)
	if r.mult >= 1 and B.mt - B.lastHurtLine > 150 and B:rand() < 0.5 then
		B.lastHurtLine = B.mt
		snob(B, SNOB.hurt)
	end
end
--- Moves the cursor part of the way toward a point.
local function toward(B, x, y, q)
	B.cur.x += (x - B.cur.x) * q
	B.cur.y += (y - B.cur.y) * q
end
--- At rest: the cursor drifts over toward the nearest player, wiggling.
function K.idle(B)
	local k = B.cur
	local tg = B:nearest(k.x)
	B.mood, k.mode = "idle", "arrow"
	if B.mt % SNOB.every == 200 then snob(B, SNOB.lines) end
	if tg then
		k.x += (tg.x + 70 - k.x) * 0.03
		k.y += (-180 + math.sin(B.mt * 0.07) * 14 - k.y) * 0.05
	end
end
--- Counts its attacks (every few, it hangs).
local function tally(B)
	B.count += 1
end
for _, n in { "click", "paint", "mines", "calc", "notes", "music", "bin", "sludge", "cds", "errors", "cards", "pipes", "crash", "hang" } do
	K["start_" .. n] = function(B) tally(B) end
end
local function bhit(B, id, x1, y1, x2, y2, hit, more)
	B:bhit(id, x1, y1, x2, y2, hit[1], hit[2], more)
end

--------------------------------------------------------------------------- windows
--- Opens a program window: it zooms out of its screen to (x, y).
local function openWin(B, kind, x, y, w, h)
	local c = K.core(B)
	B.win = { kind = kind, x = x, y = y, w = w, h = h, k = 0, fx = c.x, fy = c.y }
	B:sfx("menu")
	B:sfx("ding")
end
local function stepWin(B)
	local W = B.win
	if not W then return end
	if W.close then
		W.k -= 0.12
		if W.k <= 0 then B.win = nil end
	else
		W.k = math.min(1, W.k + 0.09)
	end
end
local function closeWin(B)
	if B.win then B.win.close = true end
end

--------------------------------------------------------------------------- the attacks
--- DOUBLE CLICK: the cursor tracks the nearest player from above (its shadow below), then clicks down twice.
function K.atk_click(B, a)
	local k = B.cur
	local tr, cyc = B:sp(CLICK.track), CLICK.drop + CLICK.hold + 8
	B.mood, k.mode = "angry", "arrow"
	if a.t < tr then
		local tg = B:nearest(k.x)
		if tg then a.tx = clamp(tg.x, -255, 255) end
		toward(B, a.tx or 0, -190, 0.12)
		a.shadow = true
		return false
	end
	local q = a.t - tr
	local i, e = q // cyc, q % cyc
	if i >= 2 then
		a.shadow = false
		toward(B, 80, -170, 0.1)
		return a.t > tr + 2 * cyc + 20
	end
	if e < CLICK.drop then
		k.y = -190 + (190 - 2) * (e + 1) / CLICK.drop
		bhit(B, "click" .. a.id .. i, k.x - 22, k.y - 30, k.x + 34, k.y + 6, CLICK.hit)
	elseif e == CLICK.drop then
		k.press = 6
		B:sfx("clang")
		B:sfx("hit")
		B:shake(6)
		B:say(k.x, -60, "CLICK!", 0xffffff)
	elseif e > CLICK.drop + CLICK.hold then
		k.y += (-190 - k.y) * 0.4
	end
	return false
end

--- A dialog that will fall on x (boss = its hit is the boss's; else the POP-UP hazard's).
local function dropDialog(B, x, boss)
	table.insert(B.errs, { x = x, y = -460, t = 0, st = "mark", id = uid(B, "err"), life = 0, boss = boss, k = 1 })
end
--- Dialogs: the mark, the fall (a hit), then lying on the taskbar as a ledge until they close.
local function stepErrors(B)
	local keep = {}
	for _, d in B.errs do
		d.t += 1
		if d.st == "mark" and d.t > (d.boss and B:sp(ERR.warn) or POPUP.warn) then d.st = "fall" end
		if d.st == "fall" then
			d.y += ERR.fall
			bhit(B, d.id, d.x - ERR.w / 2, d.y - ERR.h, d.x + ERR.w / 2, d.y, d.boss and ERR.hit or POPUP.hit)
			if d.y >= 0 then
				d.y, d.st = 0, "lie"
				B:sfx("bighit")
				B:shake(4)
				d.plat = { x1 = d.x - ERR.w / 2 + 4, x2 = d.x + ERR.w / 2 - 4, y = -ERR.h, solid = false, temp = true }
				table.insert(B.m.stage.platforms, d.plat)
			end
		end
		if d.st == "lie" then
			d.life += 1
			if d.life > ERR.life then
				d.st, d.k = "close", 1
				local list = B.m.stage.platforms
				local i = table.find(list, d.plat)
				if i then table.remove(list, i) end
				for _, f in B.m.fighters do
					if f.platform == d.plat then
						f.grounded, f.platform = false, nil
						if f.state == "idle" or f.state == "run" or f.state == "land" then f:setState("air") end
					end
				end
				B:sfx("menu")
			end
		end
		if d.st == "close" then d.k -= 0.12 end
		if not (d.st == "close" and d.k <= 0) then table.insert(keep, d) end
	end
	B.errs = keep
end
--- ERROR CASCADE: error dialogs drop onto marks one after another and land on the taskbar as ledges.
function K.atk_errors(B, a)
	local n = ERR.n[B.phase]
	B.mood, B.cur.mode = "angry", "wait"
	if a.t % ERR.every == 1 and a.t < n * ERR.every then
		local tg = B:nearest()
		dropDialog(B, clamp((a.t < ERR.every and tg) and tg.x or (B:rand() - 0.5) * 460, -215, 215), true)
		B:sfx("ding")
	end
	stepErrors(B)
	return a.t > n * ERR.every + ERR.warn + 40
end

--- The cards: gravity, a bounce on the taskbar, a trail; gone off either edge.
local function stepCards(B)
	local keep = {}
	for _, k in B.cards do
		k.vy += CARDS.grav
		k.x += k.vx
		k.y += k.vy
		if k.y > -16 and k.vy > 0 and math.abs(k.x) < 270 then
			k.y = -16
			k.vy = -math.abs(k.vy) * CARDS.bounce
			k.n += 1
			B:sfx("land")
		end
		if B.mt % 2 == 0 then
			table.insert(k.trail, { k.x, k.y })
			if #k.trail > 40 then table.remove(k.trail, 1) end
		end
		bhit(B, k.id .. k.n, k.x - 11, k.y - 16, k.x + 11, k.y + 16, CARDS.hit, { dirX = sign(k.vx) ~= 0 and sign(k.vx) or 1 })
		if not (math.abs(k.x) > 330 or k.y > 300) then table.insert(keep, k) end
	end
	B.cards = keep
end
--- SOLITAIRE: cards fly out of its screen one after another and bounce across the taskbar, leaving trails.
function K.atk_cards(B, a)
	local n, c = CARDS.n[B.phase], K.core(B)
	B.mood = "happy"
	if a.t % CARDS.every == 1 and a.t < n * CARDS.every then
		local s = (a.t / CARDS.every) % 2 < 1 and -1 or 1
		table.insert(B.cards, { x = c.x, y = c.y, vx = s * (2.2 + B:rand() * 2), vy = -3 - B:rand() * 2, trail = {}, n = 0, id = uid(B, "card"), suit = math.floor(B:rand() * 4) })
		B:sfx("menu")
	end
	stepCards(B)
	return a.t > n * CARDS.every and #B.cards == 0
end

--- PIPES (enraged): the old screensaver - pipes grow across the room, turning at right angles; their growing ends hit.
function K.atk_pipes(B, a)
	B.mood = "blank"
	if a.t == 1 then
		B:sfx("limit")
		for i = 0, PIPES.n - 1 do
			local s = (i % 2 == 1) and 1 or -1
			table.insert(B.pipes, { pts = { { s * 280, -40 - B:rand() * 160 } }, dx = -s, dy = 0, n = 0, col = C.pipe[math.floor(B:rand() * 4) + 1], id = uid(B, "pipe"), fade = 0 })
		end
	end
	if a.t % PIPES.every == 0 then
		for _, p in B.pipes do
			if p.n < PIPES.steps then
				local h = p.pts[#p.pts]
				if p.n % 6 == 5 or B:rand() < 0.12 then
					if B:rand() < 0.5 then p.dx, p.dy = p.dy, -p.dx else p.dx, p.dy = -p.dy, p.dx end
				end
				local nx, ny = h[1] + p.dx * PIPES.step, h[2] + p.dy * PIPES.step
				if math.abs(nx) > 275 or ny > -14 or ny < -280 then
					p.dx, p.dy = -p.dx, -p.dy
					nx, ny = h[1] + p.dx * PIPES.step, h[2] + p.dy * PIPES.step
				end
				table.insert(p.pts, { nx, ny })
				p.n += 1
				if p.n % 4 == 0 then B:sfx("clang") end
			end
		end
	end
	local all = true
	for _, p in B.pipes do
		local h = p.pts[#p.pts]
		if p.n < PIPES.steps then
			all = false
			bhit(B, p.id .. (p.n // 6), h[1] - 14, h[2] - 14, h[1] + 14, h[2] + 14, PIPES.hit, { radial = true })
		end
	end
	if all then
		for _, p in B.pipes do p.fade += 1 end
		if B.pipes[1] and B.pipes[1].fade > 40 then
			B.pipes = {}
			return true
		end
	end
	return false
end

--- SYSTEM CRASH (enraged): its screen glitches, and blocks of corrupted pixels rain down in marked columns.
function K.atk_crash(B, a)
	B.mood = "glitch"
	if a.t % CRASH.every == 1 and a.t < CRASH.n * CRASH.every then
		local tg = B:nearest()
		table.insert(B.blocks, { x = clamp((a.t < CRASH.every * 2 and tg) and tg.x or (B:rand() - 0.5) * 500, -250, 250), y = -400, t = 0, id = uid(B, "blk"),
			c = ({ 0xff00ff, 0x00ffff, 0xffff00, 0x00ff00 })[math.floor(B:rand() * 4) + 1] })
		B:sfx("glitch")
	end
	local keep = {}
	for _, b in B.blocks do
		b.t += 1
		local dead = false
		if b.t >= B:sp(CRASH.warn) then
			b.y += 15
			if b.y > -20 then bhit(B, b.id, b.x - 16, b.y - 16, b.x + 16, b.y + 16, CRASH.hit) end
			if b.y >= -8 then
				dead = true
				B:sfx("hit")
				B:puff(b.x, -6, b.c, 6)
			end
		end
		if not dead then table.insert(keep, b) end
	end
	B.blocks = keep
	return a.t > CRASH.n * CRASH.every and #B.blocks == 0
end

--- NOT RESPONDING: it freezes - an hourglass cursor, its screen greyed, sagging - and its screen takes x1.5.
function K.atk_hang(B, a)
	if a.t == 1 then
		B.hang = B:sp(HANG.dur) + 30
		B:sfx("glitch")
		B.m:event({ k = "bossRage", s = "(NOT RESPONDING)" })
	end
	B.mood, B.cur.mode = "hang", "wait"
	return B.hang <= 0
end

--------------------------------------------------------------------------- ONLINE (its last phase)
--- CONNECTING...: it dials up (its screen takes x1.6 meanwhile) - then YOU'VE GOT MAIL: it's ONLINE for the rest.
function K.atk_connect(B, a)
	local D = B:sp(ONLINE.dial)
	B.mood, B.cur.mode, B.dialing, B.needDial = "dial", "wait", true, false
	if a.t == 1 then
		B:sfx("glitch")
		B.m:event({ k = "bossRage", s = "CONNECTING..." })
	end
	if a.t % 30 == 15 then B:shake(3) end
	if a.t >= D then
		B.dialing, B.onlineK = false, 0.01
		B:sfx("ding")
		B:shake(8)
		B.m:event({ k = "bossRage", s = "YOU'VE GOT MAIL." })
		snob(B, { "WELCOME TO THE INFORMATION SUPERHIGHWAY.", "NOW I AM EVERYWHERE." })
		return true
	end
	return false
end
--- SPAM: its screen spits junk mail - envelopes that home in on you for a while, then fly straight. One hit pops one.
function K.start_spam(B, a)
	tally(B)
	a.n, a.k = SPAM.n[B.phase] or SPAM.n[2], 0
	snob(B, { "FORWARD THIS TO TEN FRIENDS.", "YOU HAVE WON A FREE PRIZE!" })
end
function K.atk_spam(B, a)
	B.mood, B.cur.mode = "grin", "hand"
	local c = K.core(B)
	if a.t > 20 and a.k < a.n and a.t % B:sp(SPAM.every) == 0 then
		local tg = B:nearest(c.x)
		local ang = math.atan2((tg and tg.y - 30 or 0) - c.y, (tg and tg.x or 0) - c.x) + (B:rand() - 0.5) * 1.6
		table.insert(B.spam, { x = c.x + (B:rand() - 0.5) * 60, y = c.y + (B:rand() - 0.5) * 30, a = ang, tg = tg, age = 0, id = uid(B, "spam") })
		B:sfx("ding")
		a.k += 1
	end
	return a.k >= a.n and a.t > 20 + a.n * B:sp(SPAM.every) + 40
end
--- BANNERS: ad windows fire scrolling marquee banners across the room - low (jump it), middle (stay down), high.
function K.start_banner(B, a)
	tally(B)
	local hs = { 1, 2, 3 }
	for i = 3, 2, -1 do
		local j = math.floor(B:rand() * i) + 1
		hs[i], hs[j] = hs[j], hs[i]
	end
	a.list = {}
	for i = 1, BANNER.n do table.insert(a.list, { y = BANNER.ys[hs[i]], s = B:rand() < 0.5 and -1 or 1, at = 20 + (i - 1) * B:sp(BANNER.gap) }) end
end
function K.atk_banner(B, a)
	B.mood, B.cur.mode = "grin", "arrow"
	for _, L in a.list do
		if a.t == L.at then
			table.insert(B.banners, { y = L.y, s = L.s, t = 0, x = nil, id = uid(B, "ban"), word = BANNER.words[math.floor(B:rand() * #BANNER.words) + 1] })
			B:sfx("error")
		end
	end
	return a.t > a.list[#a.list].at + B:sp(BANNER.warn) + 110
end
--- SNAKE: the old snake game escapes - a pixel snake slithers after you on a grid, growing. Hit its head to bite it.
function K.start_snake(B, a)
	tally(B)
	local c, S = K.core(B), SNAKE.cell
	local sx, sy = math.round(c.x / S) * S, math.round((c.y + 60) / S) * S
	local segs = {}
	for i = 0, SNAKE.start - 1 do table.insert(segs, { sx, sy - i * S }) end
	B.snake = { segs = segs, dx = 0, dy = 1, t = 0, grow = SNAKE.grow - SNAKE.start, life = B:sp(SNAKE.life), id = uid(B, "snk"), hurt = 0 }
	B:sfx("glitch")
	snob(B, { "A CLASSIC. LIKE ME." })
end
function K.atk_snake(B)
	B.mood, B.cur.mode = "happy", "arrow"
	return not B.snake
end
--- Moves everything ONLINE: the spam, the banners, the snake.
local function stepOnline(B)
	if B.onlineK > 0 then B.onlineK = math.min(1, B.onlineK + 0.02) end
	local keep = {}
	for _, E in B.spam do
		E.age += 1
		if E.age < SPAM.home and E.tg and E.tg.alive then
			local want = math.atan2(E.tg.y - 30 - E.y, E.tg.x - E.x)
			local d = want - E.a
			while d > math.pi do d -= math.pi * 2 end
			while d < -math.pi do d += math.pi * 2 end
			E.a += clamp(d, -SPAM.turn, SPAM.turn)
		end
		E.x += math.cos(E.a) * SPAM.speed
		E.y += math.sin(E.a) * SPAM.speed
		bhit(B, E.id, E.x - 11, E.y - 8, E.x + 11, E.y + 8, SPAM.hit, { dirX = math.cos(E.a) >= 0 and 1 or -1 })
		if not (E.dead or E.age > SPAM.life or E.y > 8 or math.abs(E.x) > 400) then table.insert(keep, E) end
	end
	B.spam = keep
	local keepB = {}
	for _, Bn in B.banners do
		Bn.t += 1
		local W = B:sp(BANNER.warn)
		local dead = false
		if Bn.t == W then Bn.x = -Bn.s * 330 end
		if Bn.t > W then
			Bn.x += Bn.s * BANNER.speed
			local x1, x2 = math.min(Bn.x, Bn.x - Bn.s * BANNER.len), math.max(Bn.x, Bn.x - Bn.s * BANNER.len)
			bhit(B, Bn.id, x1, Bn.y - BANNER.h / 2, x2, Bn.y + BANNER.h / 2, BANNER.hit, { dirX = Bn.s })
			if math.abs(Bn.x) > 330 + BANNER.len then dead = true end
		end
		if not dead then table.insert(keepB, Bn) end
	end
	B.banners = keepB
	local N = B.snake
	if N then
		N.t += 1
		if N.hurt > 0 then N.hurt -= 1 end
		local S, step = SNAKE.cell, SNAKE.step[B.phase == 2 and 2 or 1]
		if N.t % step == 0 and #N.segs > 0 then
			local h = N.segs[1]
			local tg = B:nearest(h[1])
			if N.life > 0 and tg then -- turn toward you (never straight back on itself)
				local ex, ey = tg.x - h[1], (tg.y - 24) - h[2]
				local sy = sign(ey) ~= 0 and sign(ey) or 1
				local sx = sign(ex) ~= 0 and sign(ex) or 1
				local opts = math.abs(ex) > math.abs(ey) and { { sign(ex), 0 }, { 0, sy } } or { { 0, sy }, { sx, 0 } }
				local pick = nil
				for _, d in opts do
					if not (d[1] == -N.dx and d[2] == -N.dy) and (d[1] ~= 0 or d[2] ~= 0) then
						pick = d
						break
					end
				end
				pick = pick or { N.dx, N.dy }
				N.dx, N.dy = pick[1], pick[2]
			else -- time's up: it slithers back up into the screen
				N.dx, N.dy = 0, -1
			end
			local nx, ny = clamp(h[1] + N.dx * S, -256, 256), clamp(h[2] + N.dy * S, -232, -8)
			table.insert(N.segs, 1, { nx, ny })
			if N.grow > 0 then N.grow -= 1 else table.remove(N.segs) end
			if N.t % (step * 3) == 0 then B:sfx("menu") end
		end
		N.life -= 1
		local hid = N.id .. "-" .. (N.t // 45)
		for _, q in N.segs do
			bhit(B, hid, q[1] - S / 2 + 2, q[2] - S / 2 + 2, q[1] + S / 2 - 2, q[2] + S / 2 - 2, SNAKE.hit, { dirX = N.dx ~= 0 and N.dx or 1 })
		end
		if N.life < -60 or #N.segs == 0 then B.snake = nil end
	end
end
--- Players can pop spam and bite the snake's head.
function K.strikeExtra(B, hbs)
	local function over(hb, x1, y1, x2, y2)
		return hb.owner and hb.x1 < x2 and hb.x2 > x1 and hb.y1 < y2 and hb.y2 > y1
	end
	for _, E in B.spam do
		if not E.dead then
			for _, hb in hbs do
				if over(hb, E.x - 12, E.y - 9, E.x + 12, E.y + 9) then
					E.dead = true
					B:puff(E.x, E.y, 0xffffff, 6)
					B:sfx("hit")
					break
				end
			end
		end
	end
	local N = B.snake
	if N and #N.segs > 0 and N.hurt <= 0 then
		local h, S = N.segs[1], SNAKE.cell
		for _, hb in hbs do
			if over(hb, h[1] - S, h[2] - S, h[1] + S, h[2] + S) then
				N.hurt = 12
				local q = table.remove(N.segs)
				if q then B:puff(q[1], q[2], 0x30ff80, 6) end
				B:say(h[1], h[2] - 10, "CRUNCH!", 0x30ff80)
				B:sfx("hit")
				if #N.segs <= 2 then N.life = math.min(N.life, 0) end
				break
			end
		end
	end
end

--------------------------------------------------------------------------- its programs
--- PAINT: a brush sweeps a thick wavy stroke across the room at your height; then the paint bucket floods half the desk.
function K.atk_paint(B, a)
	local k = B.cur
	local st, sw = 20, B:sp(PAINT.stroke)
	local bw = st + sw + B:sp(PAINT.warn)
	if a.t == 1 then
		openWin(B, "paint", 0, -258, 190, 64)
		local tg = B:nearest(0)
		a.y = clamp((tg and tg.y or 0) - 22, -150, -16)
		a.s = B:rand() < 0.5 and -1 or 1
		a.col = PAINT.cols[math.floor(B:rand() * #PAINT.cols) + 1]
		B.paint = { pts = {}, col = a.col, fade = 0 }
		k.mode = "brush"
	end
	B.mood = "happy"
	if a.t < st then
		toward(B, -a.s * 270, a.y, 0.25)
		return false
	end
	if a.t < st + sw then
		local q = (a.t - st) / sw
		k.x = -a.s * 270 + a.s * 540 * q
		k.y = a.y + math.sin(q * math.pi * 3) * 26
		table.insert(B.paint.pts, { math.round(k.x), math.round(k.y + 8) })
		if a.t % 5 == 0 then B:sfx("whoosh") end
		bhit(B, "brush" .. a.id .. (a.t // 12), k.x - 22, k.y - 18, k.x + 22, k.y + 26, PAINT.hit, { dirX = a.s })
		return false
	end
	if a.t == st + sw then
		local tg = B:nearest(0)
		a.b = (tg and tg.x < 0) and -1 or 1
		k.mode = "bucket"
		B.fill = { s = a.b, k = 0, col = a.col, warn = true }
		B:sfx("ding")
	end
	if a.t < bw then
		toward(B, a.b * 130, -170, 0.2)
		return false
	end
	if a.t == bw then
		B.fill.warn = false
		B:sfx("geyser")
		B:shake(6)
	end
	if a.t < bw + 30 then
		B.fill.k = math.min(1, (a.t - bw) / 8)
		bhit(B, "bucket" .. a.id, a.b < 0 and -275 or 0, -135 * B.fill.k, a.b < 0 and 0 or 275, 0, PAINT.fill)
		return false
	end
	B.fill.k -= 0.06
	closeWin(B)
	if B.paint then B.paint.fade += 1 end
	if B.fill.k <= 0 then
		B.fill, B.paint, k.mode = nil, nil, "arrow"
		return true
	end
	return false
end
--- MINESWEEPER: a grid spreads along the desk; tiles flip - numbers, and flags on the mines (one under you); then they blow.
function K.atk_mines(B, a)
	local rev, n = B:sp(MINES.reveal), MINES.n[B.phase]
	if a.t == 1 then
		openWin(B, "mines", -140, -250, 120, 70)
		local tg = B:nearest(0)
		local cols = 540 // MINES.w
		local under = clamp(math.floor(((tg and tg.x or 0) + 270) / MINES.w), 0, cols - 1)
		local set = { [under] = true }
		local count = 1
		while count < n do
			local j = math.floor(B:rand() * cols)
			if not set[j] then
				set[j] = true
				count += 1
			end
		end
		local tiles = {}
		for i = 0, cols - 1 do
			table.insert(tiles, { i = i, x = -270 + i * MINES.w + MINES.w / 2, mine = set[i] == true, open = 0, boom = 0,
				num = (set[i - 1] and 1 or 0) + (set[i + 1] and 1 or 0) })
		end
		B.mines = { tiles = tiles, id = B:sid("mines") }
		B:sfx("menu")
	end
	local M = B.mines
	B.mood = "angry"
	for i, T in M.tiles do
		if a.t > 6 + (i - 1) * (rev / #M.tiles) then T.open = math.min(1, T.open + 0.2) end
	end
	local j = 0
	for _, T in M.tiles do
		if T.mine then
			local at = rev + 10 + j * MINES.chain
			if a.t == at then
				T.boom = 1
				B:sfx("bighit")
				B:shake(6)
				B:puff(T.x, -10, 0xff3020, 10)
			end
			if a.t >= at and a.t < at + 6 then bhit(B, M.id .. T.i, T.x - MINES.w / 2 - 6, -96, T.x + MINES.w / 2 + 6, 0, MINES.hit, { radial = true }) end
			if T.boom > 0 then T.boom += 1 end
			j += 1
		end
	end
	if a.t > rev + 10 + j * MINES.chain + 24 then
		closeWin(B)
		B.mines = nil
		return true
	end
	return false
end
--- The calculator's digits: arcing, spinning, gone when they hit the desk.
local function stepDigits(B)
	local keep = {}
	for _, D in B.digits do
		D.vy += CALC.grav
		D.x += D.vx
		D.y += D.vy
		D.a += 0.2
		bhit(B, D.id, D.x - 13, D.y - 17, D.x + 13, D.y + 17, CALC.hit, { dirX = sign(D.vx) ~= 0 and sign(D.vx) or 1 })
		if D.y > -14 then
			B:sfx("hit")
			B:puff(D.x, -12, 0x30ff80, 5)
		else
			table.insert(keep, D)
		end
	end
	B.digits = keep
end
--- CALCULATOR: its keys clatter - each number it punches in flies out of its display at you, spinning.
function K.atk_calc(B, a)
	local n, every = CALC.n[B.phase], B:sp(CALC.every)
	if a.t == 1 then openWin(B, "calc", 150, -250, 76, 96) end
	B.mood = "angry"
	if a.t > 16 and (a.t - 16) % every == 0 and (a.t - 16) / every <= n then
		local tg = B:nearest(150)
		local T, x0, y0 = CALC.flight, 150, -270
		local tx = clamp((tg and tg.x or 0) + (B:rand() - 0.5) * 60, -255, 255)
		table.insert(B.digits, { x = x0, y = y0, vx = (tx - x0) / T, vy = ((tg and tg.y - 20 or -10) - y0 - 0.5 * CALC.grav * T * T) / T, d = math.floor(B:rand() * 10), a = 0, id = B:sid("digit") })
		B:sfx("clang")
		B:sfx("menu")
	end
	stepDigits(B)
	if a.t > 16 + (n + 1) * every and #B.digits == 0 then
		closeWin(B)
		return true
	end
	return false
end
--- The typed letters: flying flat across the room.
local function stepLetters(B)
	local keep = {}
	for _, L in B.letters do
		L.x += L.vx
		bhit(B, L.id, L.x - 11, L.y - 15, L.x + 11, L.y + 15, NOTES.hit, { dirX = sign(L.vx) })
		if math.abs(L.x) <= 330 then table.insert(keep, L) end
	end
	B.letters = keep
end
--- NOTEPAD: the keyboard's keys clack down and the letters it types fly across the room at your height: GET OUT.
function K.atk_notes(B, a)
	local every = B:sp(NOTES.every)
	if a.t == 1 then
		a.w = math.floor(B:rand() * #NOTES.words) + 1
		openWin(B, "notes", 0, -258, 170, 64)
		local tg = B:nearest(0)
		a.s = (tg and tg.x < 0) and -1 or 1
		a.y = clamp((tg and tg.y or 0) - 24, -140, -18)
		a.typed = 0
	end
	B.mood = "grin"
	local W = NOTES.words[a.w]
	if a.t > 14 and (a.t - 14) % every == 0 and a.typed < #W then
		a.typed += 1
		local ch = string.sub(W, a.typed, a.typed)
		B.keyFlash = { i = math.floor(B:rand() * 54), t = 6 }
		if ch ~= " " then
			table.insert(B.letters, { ch = ch, x = -a.s * 280, y = a.y + math.sin(a.typed) * 6, vx = a.s * NOTES.speed, id = B:sid("letter") })
			B:sfx("clang")
		end
	end
	stepLetters(B)
	if a.typed >= #W and #B.letters == 0 then
		closeWin(B)
		return true
	end
	return false
end
--- MEDIA PLAYER (enraged): a visualizer of bars bounces up out of the desk to the beat - stand in the short ones.
function K.atk_music(B, a)
	local beat = MUSIC.beat
	local warn, live = 3 * beat, MUSIC.beats * beat
	if a.t == 1 then
		openWin(B, "music", 0, -258, 170, 60)
		a.flip = B:rand() < 0.5 and 0 or 1
	end
	B.mood = "happy"
	local n, b, ph = 540 // MUSIC.w, a.t // beat, (a.t % beat) / beat
	B.viz = { bars = {} }
	for i = 0, n - 1 do
		local tall = (i + b + a.flip) % 2 == 0
		local x = -270 + i * MUSIC.w + MUSIC.w / 2
		local h = a.t < warn and (10 + 8 * math.abs(math.sin(a.t * 0.3 + i)) + (tall and 14 or 0)) or (tall and MUSIC.tall * (1 - ph * 0.6) or 16)
		table.insert(B.viz.bars, { math.round(x), math.round(h) })
		if a.t >= warn and tall and ph < 0.55 then bhit(B, "viz" .. a.id .. b .. i, x - MUSIC.w / 2 + 3, -h, x + MUSIC.w / 2 - 3, 0, MUSIC.hit) end
	end
	if a.t % beat == 0 then
		B:sfx(a.t >= warn and "bighit" or "land")
		if a.t >= warn then B:shake(2) end
	end
	if a.t > warn + live then
		B.viz = nil
		closeWin(B)
		return true
	end
	return false
end
--- RECYCLE BIN (enraged): it sucks everyone toward the middle, then empties itself: paper balls shoot out both ways.
function K.atk_bin(B, a)
	local suck = B:sp(BIN.suck)
	if a.t == 1 then
		openWin(B, "bin", 0, -262, 70, 70)
		B:sfx("geyser")
	end
	B.mood = "angry"
	if a.t < suck then
		for _, f in B.m.fighters do
			if f.alive and f.state ~= "respawn" then f.x += sign(0 - f.x) * BIN.pull * (math.abs(f.x) > 8 and 1 or 0) end
		end
		if a.t % 20 == 0 then B:sfx("whoosh") end
		return false
	end
	if a.t == suck then
		B:sfx("bighit")
		for i = 0, BIN.n - 1 do
			local s = (i % 2 == 1) and 1 or -1
			table.insert(B.balls, { x = 0, y = -240, vx = s * (2.5 + (i // 2) * 1.6), vy = -3 - B:rand() * 2, id = B:sid("ball"), a = 0 })
		end
	end
	local keep = {}
	for _, b in B.balls do
		b.vy += 0.3
		b.x += b.vx
		b.y += b.vy
		b.a += 0.2
		if b.y > -12 and b.vy > 0 then
			b.y = -12
			b.vy *= -0.55
			b.vx *= 0.8
		end
		bhit(B, b.id, b.x - 12, b.y - 12, b.x + 12, b.y + 12, BIN.hit, { radial = true })
		if not (math.abs(b.x) > 320 or a.t > suck + 120) then table.insert(keep, b) end
	end
	B.balls = keep
	if a.t > suck and #B.balls == 0 then
		closeWin(B)
		return true
	end
	return false
end
--- SLUDGE: it tips the paint bucket and pours sticky sludge onto the desk - puddles that slow you to half speed.
function K.atk_sludge(B, a)
	local n, k, every = SLUDGE.n[B.phase], B.cur, B:sp(SLUDGE.every)
	B.mood, k.mode = "grin", "bucket"
	local i, q = (a.t - 1) // every, (a.t - 1) % every
	if i >= n then
		k.mode, B.pour, B.fill = "arrow", nil, nil
		return a.t > n * every + 20
	end
	if q == 0 then
		local tg = B:nearest(k.x)
		a.tx = clamp((i == 0 and tg) and tg.x or (B:rand() - 0.5) * 460, -230, 230)
		if i == 0 then
			B.fill = { col = C.sludge[2] }
			local c = K.core(B)
			B:say(c.x, c.y - 40, "STAY. PUT.", 0xc8ffd8)
		end
	end
	toward(B, a.tx - 24, -150, 0.2)
	if q >= 10 and q < 10 + SLUDGE.pour then
		B.pour = { x = k.x + 26, y = k.y + 24 }
		if q % 3 == 0 then bhit(B, "pour" .. a.id .. i, B.pour.x - 10, B.pour.y, B.pour.x + 10, 0, SLUDGE.hit) end
		if q == 10 then B:sfx("geyser") end
		if q == 10 + SLUDGE.pour - 1 then
			table.insert(B.puddles, { x = B.pour.x, t = 0, w = SLUDGE.w, seed = B:rand() * 9 })
			B:sfx("land")
			B.pour = nil
		end
	else
		B.pour = nil
	end
	return false
end
--- The sludge puddles: they grow in, slow anyone standing in them, bubble, and dry up.
local function stepPuddles(B)
	local keep = {}
	for _, P in B.puddles do
		P.t += 1
		for _, f in B.m.fighters do
			if f.alive and f.y > -8 and math.abs(f.x - P.x) < P.w / 2 * math.min(1, P.t / 12) then f.slow = math.max(f.slow or 0, SLUDGE.slow) end
		end
		if P.t < SLUDGE.life then table.insert(keep, P) end
	end
	B.puddles = keep
end
--- Where the CD tray's tip is (the tower's top drive, slid out toward the room).
local function trayTip(B)
	return { x = 112 - 30 * B.tray, y = -196 + 18 }
end
--- The CDs: flying, spinning; one skip off the desk; gone off screen.
local function stepDiscs(B)
	local keep = {}
	for _, D in B.discs do
		D.x += D.vx
		D.y += D.vy
		D.a += 0.5
		if D.y > -CDS.r and D.vy > 0 and math.abs(D.x) < 270 and D.n == 0 then
			D.vy = -math.abs(D.vy) * 0.7
			D.n = 1
			B:sfx("clang")
		end
		bhit(B, D.id, D.x - CDS.r, D.y - CDS.r, D.x + CDS.r, D.y + CDS.r, CDS.hit, { dirX = sign(D.vx) ~= 0 and sign(D.vx) or 1 })
		if not (math.abs(D.x) > 360 or D.y < -460 or D.y > 200) then table.insert(keep, D) end
	end
	B.discs = keep
end
--- CDs (low on health): the drive tray slides out and it fires CDs at you one after another.
function K.atk_cds(B, a)
	local n, every = CDS.n[B.phase], B:sp(CDS.every)
	local o = trayTip(B)
	B.mood = "angry"
	if a.t == 1 then
		B:sfx("menu")
		B:say(o.x, o.y - 30, ({ "ENJOY MY MIXTAPE.", "A CLASSIC. UNLIKE YOU.", "SIDE B. EVEN WORSE." })[math.floor(B:rand() * 3) + 1], 0xc8ffd8)
	end
	B.tray = math.min(1, a.t / 12)
	if a.t > 14 and (a.t - 14) % every == 0 and (a.t - 14) / every <= n then
		local tg = B:nearest(o.x)
		local tx, ty = (tg and tg.x or -200) + (B:rand() * 2 - 1) * CDS.spread, tg and tg.y - 24 or -20
		local d = math.sqrt((tx - o.x) ^ 2 + (ty - o.y) ^ 2)
		if d == 0 then d = 1 end
		table.insert(B.discs, { x = o.x, y = o.y, vx = (tx - o.x) / d * CDS.speed, vy = (ty - o.y) / d * CDS.speed, a = 0, n = 0, id = B:sid("cd") })
		B:sfx("whoosh")
	end
	stepDiscs(B)
	if a.t > 14 + (n + 1) * every then
		B.tray = math.max(0, 1 - (a.t - 14 - (n + 1) * every) / 12)
		if B.tray <= 0 and #B.discs == 0 then return true end
	end
	return false
end

--------------------------------------------------------------------------- the arena's hazards (in the fight too)
--- POP-UP (a window falls on a mark and lies there as a ledge) and DIAL-UP (a screeching beam sweeps a marked band).
local function stepHazards(B)
	local m = B.m
	if not B.hzA then
		B.hzNext -= 1
		if B.hzNext > 0 then return end
		B.hzA = { kind = (B.hzLast == "popup") and "dialup" or (B.hzLast == "dialup" and "popup" or (B:rand() < 0.5 and "popup" or "dialup")), t = 0, id = B:sid("hz") }
		B.hzLast = B.hzA.kind
		B:sfx("warn")
		if B.hzA.kind == "popup" then
			m:event({ k = "bossRage", s = "POP-UP!" })
			local tg = B:nearest()
			dropDialog(B, clamp(tg and tg.x or 0, -215, 215), false)
		else
			m:event({ k = "bossRage", s = "DIAL-UP!" })
			B.hzA.y = B:rand() < 0.5 and -DIAL.h or -130
			B.hzA.s = B:rand() < 0.5 and -1 or 1
			B:sfx("glitch")
		end
	end
	local h = B.hzA
	h.t += 1
	local done = false
	if h.kind == "popup" then
		done = h.t > POPUP.warn + 50
	else
		if h.t < DIAL.warn then
			B.dial = { y = h.y, warn = h.t / DIAL.warn }
		elseif h.t < DIAL.warn + DIAL.on then
			local q = (h.t - DIAL.warn) / DIAL.on
			local x = h.s * (-300 + 600 * q)
			B.dial = { y = h.y, x = x, s = h.s }
			bhit(B, "dial" .. h.id .. (h.t // 10), x - 60, h.y, x + 60, h.y + DIAL.h, DIAL.hit, { dirX = h.s })
			if h.t % 6 == 0 then B:sfx("laser") end
		else
			B.dial = nil
			done = true
		end
	end
	if done then
		B.hzA = nil
		B.hzNext = HZ.gap + math.floor(B:rand() * HZ.jitter)
	end
end

--------------------------------------------------------------------------- every frame
function K.step(B)
	B.mt += 1
	if B.dying > 0 then return end
	if B.hang > 0 then B.hang -= 1 end
	if B.blue > 0 then B.blue -= 1 end
	if B.cur.press > 0 then B.cur.press -= 1 end
	stepWin(B)
	if B.keyFlash then
		B.keyFlash.t -= 1
		if B.keyFlash.t <= 0 then B.keyFlash = nil end
	end
	local an = B.atk and B.atk.name
	if an ~= "calc" then stepDigits(B) end
	if an ~= "notes" then stepLetters(B) end
	if an ~= "errors" then stepErrors(B) end
	if an ~= "cards" then stepCards(B) end
	stepPuddles(B)
	if an ~= "cds" then
		stepDiscs(B)
		B.tray = math.max(0, B.tray - 0.08)
	end
	stepOnline(B)
	stepHazards(B)
	if not B.online and B.hp <= B.max * ONLINE.at then B.online, B.needDial = true, true end
	if not B.low and B.hp <= B.max * CDS.at then
		B.low = true
		B.m:event({ k = "bossRage", s = "MUSIC TRAY ONLINE." })
		B:sfx("ding")
	end
end

--- Its death - SHUT DOWN: it crashes, then IT IS NOW SAFE TO TURN OFF YOUR COMPUTER., a click - the picture collapses
--- to a line, then a dot - the tower sparks and smokes, and its cursor drops out of the air onto the desk.
function K.onDeath(B)
	B.offK = 0
	B.spam, B.banners, B.snake, B.dialing, B.discs, B.pour = {}, {}, nil, false, {}, nil
	closeWin(B)
	B.paint, B.fill, B.mines, B.digits, B.letters, B.viz, B.balls, B.cards, B.pipes, B.blocks, B.hang = nil, nil, nil, {}, {}, nil, {}, {}, {}, {}, 0
	B.dial, B.hzA = nil, nil
end
function K.stepDeath(B)
	local d, k = B.dying, B.cur
	if d < SHUT.crash then
		B.mood, k.mode = "glitch", "wait"
		if d % 8 == 0 then
			B:sfx("glitch")
			B:shake(4)
		end
		if d % 20 < 3 then B.blue = 4 end
	elseif d < SHUT.off then
		B.mood, k.mode = "safe", "arrow"
		if d == SHUT.crash then B:sfx("ding") end
		toward(B, 150, -120, 0.08)
	else
		B.mood = "dead"
		B.offK = math.min(1, (d - SHUT.off) / 40)
		if d == SHUT.off then B:sfx("zap") end
		if d > SHUT.off + 40 and d % 6 == 0 and d < SHUT.len - 40 then B:puff(140 + B:rand() * 30, -200 + B:rand() * 40, ({ 0xffe060, 0xffffff, 0xff9a20 })[d % 3 + 1], 2) end
		if d > SHUT.off + 30 and d % 8 == 0 then B:puff(128 + B:rand() * 40, -210, 0x3a3a3a, 3) end
	end
	if d >= SHUT.off + 20 then -- the cursor drops onto the desk
		k.vy += 0.4
		k.y += k.vy
		k.mode = "arrow"
		if k.y > -12 then
			k.y = -12
			if math.abs(k.vy) > 2 then
				k.vy *= -0.4
				B:sfx("land")
				B:shake(2)
			else
				k.vy = 0
			end
		end
	end
	if B.blue > 0 then B.blue -= 1 end
end
--------------------------------------------------------------------------- what the screens get
local R = math.round
function K.snapView(B)
	local k = B.cur
	local v = { t = B.mt, md = B.mood, cu = { R(k.x), R(k.y), k.mode, k.press }, bl = B.blue, hg = B.hang, ph = B.phase, lo = B.low and 1 or 0,
		ok = R(B.onlineK * 100) / 100, dl = B.dialing and 1 or 0, tr = R(B.tray * 100) / 100, off = R(B.offK * 100) / 100, dk = B.dying, bob = R(bob(B) * 10) / 10 }
	if B.atk and B.atk.shadow then v.sh = 1 end
	if B.win then v.win = { B.win.kind, B.win.x, B.win.y, B.win.w, B.win.h, R(B.win.k * 100) / 100, R(B.win.fx), R(B.win.fy) } end
	if #B.puddles > 0 then
		v.pu = {}
		for _, P in B.puddles do table.insert(v.pu, { R(P.x), P.t, P.w, R(P.seed * 10) / 10 }) end
	end
	if B.pour then v.po = { R(B.pour.x), R(B.pour.y) } end
	if #B.discs > 0 then
		v.cd = {}
		for _, D in B.discs do table.insert(v.cd, { R(D.x), R(D.y), R(D.a * 10) / 10 }) end
	end
	if B.paint then v.pa = { B.paint.col, B.paint.fade, B.paint.pts } end
	if B.fill then v.fi = { B.fill.s or 1, R((B.fill.k or 0) * 100) / 100, B.fill.col, B.fill.warn and 1 or 0 } end
	if B.mines then
		v.mi = {}
		for _, T in B.mines.tiles do table.insert(v.mi, { R(T.x), T.mine and 1 or 0, R(T.open * 10) / 10, T.boom, T.num }) end
	end
	if #B.digits > 0 then
		v.dg = {}
		for _, D in B.digits do table.insert(v.dg, { R(D.x), R(D.y), D.d }) end
	end
	if #B.letters > 0 then
		v.lt = {}
		for _, L in B.letters do table.insert(v.lt, { R(L.x), R(L.y), L.ch }) end
	end
	if B.viz then v.vz = B.viz.bars end
	if #B.balls > 0 then
		v.ba = {}
		for _, b in B.balls do table.insert(v.ba, { R(b.x), R(b.y), R(b.a * 10) / 10 }) end
	end
	if #B.errs > 0 then
		v.er = {}
		for _, d in B.errs do table.insert(v.er, { R(d.x), R(d.y), d.st, d.t, R(d.k * 100) / 100 }) end
	end
	if #B.cards > 0 then
		v.ca = {}
		for _, c in B.cards do
			local tr = {}
			for i = 1, #c.trail, 3 do table.insert(tr, { R(c.trail[i][1]), R(c.trail[i][2]) }) end
			table.insert(v.ca, { R(c.x), R(c.y), c.suit, tr })
		end
	end
	if #B.pipes > 0 then
		v.pp = {}
		for _, p in B.pipes do
			local pts = {}
			for _, q in p.pts do table.insert(pts, { R(q[1]), R(q[2]) }) end
			table.insert(v.pp, { p.col, p.fade, pts })
		end
	end
	if #B.blocks > 0 then
		v.bk = {}
		for _, b in B.blocks do table.insert(v.bk, { R(b.x), R(b.y), b.t, b.c }) end
	end
	v.cw = B:sp(CRASH.warn)
	if B.dial then v.di = { R(B.dial.y), B.dial.warn and R(B.dial.warn * 100) / 100 or nil, B.dial.x and R(B.dial.x) or nil } end
	if B.keyFlash then v.kf = B.keyFlash.i end
	if #B.spam > 0 then
		v.sp = {}
		for _, E in B.spam do table.insert(v.sp, { R(E.x), R(E.y) }) end
	end
	if #B.banners > 0 then
		v.bn = {}
		for _, Bn in B.banners do table.insert(v.bn, { Bn.y, Bn.s, Bn.t, Bn.x and R(Bn.x) or nil, Bn.word }) end
		v.bw = B:sp(BANNER.warn)
	end
	if B.snake then
		local segs = {}
		for _, q in B.snake.segs do table.insert(segs, { R(q[1]), R(q[2]) }) end
		v.sn = { segs, B.snake.dx, B.snake.dy, B.snake.hurt }
	end
	return v
end
-- (the parts list the older bosses use: BEIGE.EXE is drawn by `draw` instead)
function K.view() end

--------------------------------------------------------------------------- drawing (players' screens, through Gfx)
--- A bevelled grey box (lit top-left, shaded bottom-right) - the look of every old window and button.
local function bevel(g, x, y, w, h, inset)
	g:fillStyle(C.grey[3], 1)
	g:fillRect(x, y, w, h)
	g:fillStyle(inset and C.grey[1] or C.grey[5], 1)
	g:fillRect(x, y, w, 2)
	g:fillRect(x, y, 2, h)
	g:fillStyle(inset and C.grey[5] or C.grey[1], 1)
	g:fillRect(x, y + h - 2, w, 2)
	g:fillRect(x + w - 2, y, 2, h)
end
--- A pixel letter (5x7) - for NOTEPAD's typed words.
local function glyph(g, ch, x, y, s, col)
	local G = GLYPHS[ch]
	if not G then return end
	g:fillStyle(col, 1)
	for r, row in G do
		for c = 0, 4 do
			if bit32.band(row, bit32.rshift(16, c)) ~= 0 then g:fillRect(x + c * s, y + (r - 1) * s, s, s) end
		end
	end
end
-- the seven-segment digits: which bars are lit (top, top-right, bottom-right, bottom, bottom-left, top-left, middle)
local SEG = { "1111110", "0110000", "1101101", "1111001", "0110011", "1011011", "1011111", "1110000", "1111111", "1111011" }
--- A seven-segment digit (the calculator's numbers), w x h, in colour col.
local function seg7(g, d, x, y, w, h, col)
	local S, t = SEG[d + 1], math.max(2, w * 0.2)
	local bars = { { x, y, w, t }, { x + w - t, y, t, h / 2 }, { x + w - t, y + h / 2, t, h / 2 }, { x, y + h - t, w, t }, { x, y + h / 2, t, h / 2 }, { x, y, t, h / 2 }, { x, y + h / 2 - t / 2, w, t } }
	g:fillStyle(col, 1)
	for i, b in bars do
		if string.sub(S, i, i) == "1" then g:fillRect(b[1], b[2], b[3], b[4]) end
	end
end
--- A program window zooming out of its screen as it opens: bevelled frame, title bar, its contents by kind.
local function drawProgWin(g, v)
	local W = v.win
	if not W or W[6] <= 0.02 then return end
	local kind, wx, wy, ww, wh, k, fx, fy = W[1], W[2], W[3], W[4], W[5], W[6], W[7], W[8]
	local e = 1 - (1 - k) ^ 3
	local cx, cy, w, h = lerp(fx, wx, e), lerp(fy, wy, e), ww * e, wh * e
	local x, y, t = cx - w / 2, cy - h / 2, v.t
	g:fillStyle(C.out, 1)
	g:fillRect(x - 1, y - 1, w + 2, h + 2)
	bevel(g, x, y, w, h)
	g:fillStyle(C.navy, 1)
	g:fillRect(x + 3, y + 3, w - 6, 10)
	g:fillStyle(C.blue, 1)
	g:fillRect(x + 3 + (w - 6) / 2, y + 3, (w - 6) / 2, 10)
	if k < 0.7 then return end
	local ix, iy, bx, by, bw, bh = x + 6, y + 4, x + 4, y + 15, w - 8, h - 19
	if kind == "paint" then
		g:fillStyle(0xffd040, 1)
		g:fillCircle(ix + 4, iy + 4, 4)
		g:fillStyle(0xffffff, 1)
		g:fillRect(bx + 22, by, bw - 22, bh)
		for i, c in PAINT.cols do
			g:fillStyle(c, 1)
			g:fillRect(bx + 2 + ((i - 1) % 2) * 9, by + 2 + ((i - 1) // 2) * 9, 8, 8)
		end
		if v.pa then
			g:fillStyle(v.pa[1], 1)
			g:fillRect(bx + 30, by + bh / 2, math.min(bw - 40, #v.pa[3] * 2), 5)
		end
	elseif kind == "mines" then
		g:fillStyle(0x101010, 1)
		g:fillCircle(ix + 4, iy + 4, 4)
		bevel(g, cx - 8, by + 2, 16, 14)
		g:fillStyle(0xffe020, 1)
		g:fillCircle(cx, by + 9, 5)
		g:fillStyle(0x101010, 1)
		g:fillRect(cx - 3, by + 7, 2, 2)
		g:fillRect(cx + 1, by + 7, 2, 2)
		for i = 0, 7 do
			for j = 0, 1 do bevel(g, bx + 6 + i * 13, by + 20 + j * 13, 12, 12, (i * 3 + j) % 4 == 0) end
		end
	elseif kind == "calc" then
		g:fillStyle(0x606060, 1)
		g:fillRect(ix, iy, 8, 8)
		g:fillStyle(0x203a20, 1)
		g:fillRect(bx + 4, by + 2, bw - 8, 18)
		for i = 0, 3 do seg7(g, ((t // 6) + i * 3) % 10, bx + 10 + i * 13, by + 5, 9, 12, 0x30ff80) end
		for i = 0, 3 do
			for j = 0, 3 do bevel(g, bx + 4 + i * 16, by + 24 + j * 13, 14, 11) end
		end
	elseif kind == "notes" then
		g:fillStyle(0xffffff, 1)
		g:fillRect(ix, iy, 7, 8)
		g:fillRect(bx, by, bw, bh)
		g:fillStyle(0x202020, 1)
		for i = 0, 3 do g:fillRect(bx + 4, by + 5 + i * 10, 20 + ((i * 37 + t) % 100), 3) end
		if t % 30 < 15 then
			g:fillStyle(0x000000, 1)
			g:fillRect(bx + 30, by + 34, 2, 8)
		end
	elseif kind == "music" then
		g:fillStyle(0xffa020, 1)
		g:fillTriangle(ix, iy, ix + 8, iy + 4, ix, iy + 8)
		g:fillStyle(0x000000, 1)
		g:fillRect(bx, by, bw, bh)
		for i = 0, 15 do
			local hh = (bh - 6) * math.abs(math.sin(t * 0.3 + i * 0.7))
			g:fillStyle(({ 0x30ff80, 0xffe040, 0xff4040 })[math.min(2, math.floor(hh / (bh / 3))) + 1], 1)
			g:fillRect(bx + 4 + i * (bw - 8) / 16, by + bh - 3 - hh, (bw - 8) / 16 - 2, hh)
		end
	elseif kind == "bin" then
		g:fillStyle(C.grey[4], 1)
		g:fillRect(cx - 14, by + 6, 28, 34)
		g:fillStyle(C.grey[2], 1)
		for i = 0, 2 do g:fillRect(cx - 9 + i * 8, by + 10, 3, 26) end
		g:fillStyle(C.grey[3], 1)
		g:fillRect(cx - 18, by + 2, 36, 5)
	end
end
--- One error dialog: a grey window, navy title bar with an X, a red error icon, two text lines, an OK button.
local function drawDialog(g, d, t)
	local dx, dy, st, dt, dk = d[1], d[2], d[3], d[4], d[5]
	if st == "mark" then
		if dt > 0 then
			g:fillStyle(0xff2020, 0.3 + ((t % 8 < 4) and 0.3 or 0))
			g:fillRect(dx - ERR.w / 2, -4, ERR.w, 4)
		end
		return
	end
	local k = st == "close" and math.max(0, dk) or 1
	local w, h = ERR.w * k, ERR.h * k
	local x, y = dx - w / 2, dy - h
	if w < 4 then return end
	g:fillStyle(C.out, 1)
	g:fillRect(x - 1, y - 1, w + 2, h + 2)
	bevel(g, x, y, w, h)
	g:fillStyle(C.navy, 1)
	g:fillRect(x + 3, y + 3, w - 6, 11 * k)
	bevel(g, x + w - 14 * k, y + 4, 10 * k, 9 * k)
	if k > 0.6 then
		g:fillStyle(0xd01010, 1)
		g:fillCircle(x + 18, y + 30, 10)
		g:lineStyle(3, 0xffffff, 1)
		g:lineBetween(x + 13, y + 25, x + 23, y + 35)
		g:lineBetween(x + 23, y + 25, x + 13, y + 35)
		g:fillStyle(C.out, 1)
		g:fillRect(x + 34, y + 23, 50, 3)
		g:fillRect(x + 34, y + 30, 38, 3)
		bevel(g, x + w / 2 - 16, y + h - 18, 32, 13)
		g:fillStyle(C.out, 1)
		g:fillRect(x + w / 2 - 6, y + h - 13, 4, 4)
		g:fillRect(x + w / 2 + 1, y + h - 13, 5, 4)
	end
end
--- A playing card: white with a red or black pip.
local function drawCard(g, x, y, suit, a)
	g:fillStyle(C.out, a)
	g:fillRect(x - 11, y - 16, 22, 32)
	g:fillStyle(C.card[1], a)
	g:fillRect(x - 10, y - 15, 20, 30)
	g:fillStyle(suit % 2 == 1 and C.card[2] or C.card[3], a)
	if suit == 1 then
		g:fillCircle(x - 3, y - 2, 4)
		g:fillCircle(x + 3, y - 2, 4)
		g:fillTriangle(x - 7, y, x + 7, y, x, y + 8)
	elseif suit == 3 then
		g:fillTriangle(x, y - 8, x + 6, y, x, y + 8)
		g:fillTriangle(x, y - 8, x - 6, y, x, y + 8)
	else
		g:fillCircle(x, y - 3, 4)
		g:fillCircle(x - 4, y + 2, 4)
		g:fillCircle(x + 4, y + 2, 4)
		g:fillRect(x - 1, y + 2, 2, 7)
	end
	g:fillRect(x - 8, y - 13, 3, 4)
end
--- Its giant cursor: an arrow, a pointing hand, the hourglass, the brush or the bucket; pressed in when it clicks.
local ARROW = { { 0, 0 }, { 0, 16 }, { 4, 12 }, { 7, 19 }, { 10, 18 }, { 7, 11 }, { 12, 11 } }
local HAND = { { 3, 0 }, { 6, 0 }, { 6, 6 }, { 9, 6 }, { 12, 7 }, { 14, 9 }, { 14, 16 }, { 11, 20 }, { 4, 20 }, { 0, 14 }, { 0, 9 }, { 3, 11 } }
local function drawCursor(g, v)
	local cu = v.cu
	local x, y, mode, press = cu[1], cu[2], cu[3], cu[4]
	local s = 2.6 * (press > 0 and 0.9 or 1)
	if mode == "wait" then
		local a = (v.t * 0.06) % math.pi
		g:fillStyle(C.out, 1)
		g:fillRect(x - 12, y - 4, 24, 46)
		g:fillStyle(C.grey[5], 1)
		g:fillRect(x - 10, y - 2, 20, 42)
		g:fillStyle(C.out, 1)
		g:fillRect(x - 12, y - 4, 24, 5)
		g:fillRect(x - 12, y + 37, 24, 5)
		g:fillStyle(0xe8c840, 1)
		g:fillTriangle(x - 7, y + 4, x + 7, y + 4, x, y + 19)
		g:fillTriangle(x - 7 * math.cos(a), y + 36, x + 7 * math.cos(a), y + 36, x, y + 22)
		return
	end
	if mode == "brush" then -- the paint brush: handle up and back, wet bristles at the tip
		local col = v.pa and v.pa[1] or 0xff3040
		g:lineStyle(12, C.out, 1)
		g:lineBetween(x + 6, y - 10, x + 46, y - 60)
		g:lineStyle(8, 0xc08040, 1)
		g:lineBetween(x + 6, y - 10, x + 46, y - 60)
		g:fillStyle(C.grey[3], 1)
		g:fillRect(x - 4, y - 18, 16, 12)
		g:fillStyle(C.out, 1)
		g:fillTriangle(x - 8, y - 8, x + 14, y - 8, x, y + 12)
		g:fillStyle(col, 1)
		g:fillTriangle(x - 5, y - 7, x + 11, y - 7, x, y + 9)
		return
	end
	if mode == "bucket" then -- the paint bucket, tipping
		local col = v.fi and v.fi[3] or 0x30a0ff
		g:fillStyle(C.out, 1)
		g:fillPoints({ { x - 20, y - 20 }, { x + 20, y - 26 }, { x + 26, y + 16 }, { x - 14, y + 22 } })
		g:fillStyle(C.grey[3], 1)
		g:fillPoints({ { x - 17, y - 17 }, { x + 17, y - 22 }, { x + 22, y + 13 }, { x - 12, y + 18 } })
		g:fillStyle(col, 1)
		g:fillEllipse(x + 22, y + 15, 16, 8)
		g:fillRect(x + 26, y + 15, 4, 10 + (v.t % 10))
		g:lineStyle(3, C.out, 1) -- its handle (an arc)
		local px, py = x - 18, y - 22
		for i = 1, 8 do
			local a = math.pi + i / 8 * math.pi
			local nx, ny = x + math.cos(a) * 18, y - 22 + math.sin(a) * 18
			g:lineBetween(px, py, nx, ny)
			px, py = nx, ny
		end
		return
	end
	local P = mode == "hand" and HAND or ARROW
	local function pts(dx, dy)
		local o = {}
		for i, p in P do o[i] = { x + p[1] * s + dx, y + p[2] * s + dy } end
		return o
	end
	g:fillStyle(C.out, 1)
	g:fillPoints(pts(-2, -2))
	g:fillPoints(pts(2, 2))
	g:fillStyle(C.grey[5], 1)
	g:fillPoints(pts(0, 0))
	if press > 0 then
		g:lineStyle(2, 0xffffff, press / 6)
		g:strokeCircle(x, y, 20 + (6 - press) * 4)
	end
	if v.sh then
		g:fillStyle(0x000000, 0.3)
		g:fillEllipse(x + 10, -2, 40, 8)
	end
end
--- The machine: a beige tower case, a fat CRT monitor on its stand (with a bow tie) and its face on the green screen.
local function drawMachine(g, v, flash, off)
	local c = { x = MON.x, y = MON.y + v.bob }
	local sw, sh, b = MON.sw, MON.sh, MON.bez
	local Bg = flash and { 0xffffff, 0xffffff, 0xffffff, 0xffffff } or C.beige
	local t = v.t
	-- the tower case beside it on the desk
	local tx, ty, th = 112, -196, 172
	g:fillStyle(C.out, 1)
	g:fillRect(tx - 2, ty - 2, 60, th + 2)
	g:fillStyle(Bg[2], 1)
	g:fillRect(tx, ty, 56, th)
	g:fillStyle(Bg[3], 1)
	g:fillRect(tx, ty, 48, th)
	for i = 0, 2 do
		g:fillStyle(C.out, 1)
		g:fillRect(tx + 6, ty + 12 + i * 20, 36, 12)
		g:fillStyle(Bg[1], 1)
		g:fillRect(tx + 7, ty + 13 + i * 20, 34, 10)
		g:fillStyle(C.out, 1)
		g:fillRect(tx + 11, ty + 17 + i * 20, 22, 2)
	end
	g:fillStyle(off and 0x203020 or ((t % 40 < 30) and 0x30ff60 or 0x108030), 1)
	g:fillRect(tx + 8, ty + 80, 6, 4)
	g:fillStyle(0xffa020, off and 0.2 or ((t % 7 < 3) and 1 or 0.2))
	g:fillRect(tx + 18, ty + 80, 6, 4)
	g:fillStyle(Bg[1], 1)
	for i = 0, 6 do g:fillRect(tx + 8, ty + 100 + i * 9, 32, 3) end
	g:lineStyle(6, C.out, 1)
	g:lineBetween(c.x + 60, c.y + sh / 2 + b + 10, tx + 10, ty + 150)
	g:lineStyle(4, C.grey[2], 1)
	g:lineBetween(c.x + 60, c.y + sh / 2 + b + 10, tx + 10, ty + 150)
	-- the stand (wearing a little bow tie)
	g:fillStyle(C.out, 1)
	g:fillRect(c.x - 26, c.y + sh / 2 + b - 4, 52, 34)
	g:fillStyle(Bg[2], 1)
	g:fillRect(c.x - 24, c.y + sh / 2 + b - 2, 48, 30)
	local by = c.y + sh / 2 + b + 22
	g:fillStyle(C.out, 1)
	g:fillTriangle(c.x, by, c.x - 22, by - 11, c.x - 22, by + 11)
	g:fillTriangle(c.x, by, c.x + 22, by - 11, c.x + 22, by + 11)
	g:fillStyle(0xb01830, 1)
	g:fillTriangle(c.x, by, c.x - 19, by - 8, c.x - 19, by + 8)
	g:fillTriangle(c.x, by, c.x + 19, by - 8, c.x + 19, by + 8)
	g:fillStyle(C.out, 1)
	g:fillCircle(c.x, by, 5)
	g:fillStyle(0xd02040, 1)
	g:fillCircle(c.x, by, 3.5)
	g:fillStyle(C.out, 1)
	g:fillEllipse(c.x, c.y + sh / 2 + b + 32, 130, 22)
	g:fillStyle(Bg[3], 1)
	g:fillEllipse(c.x, c.y + sh / 2 + b + 30, 124, 18)
	-- the CRT's deep back, then the bezel
	g:fillStyle(C.out, 1)
	g:fillRoundedRect(c.x - sw / 2 - b + 16, c.y - sh / 2 - b - 10, sw + b * 2 - 32, sh + b * 2 + 14, 14)
	g:fillStyle(Bg[1], 1)
	g:fillRoundedRect(c.x - sw / 2 - b + 18, c.y - sh / 2 - b - 8, sw + b * 2 - 36, 20, 10)
	g:fillStyle(C.out, 1)
	g:fillRoundedRect(c.x - sw / 2 - b - 2, c.y - sh / 2 - b - 2, sw + b * 2 + 4, sh + b * 2 + 22, 10)
	g:fillStyle(Bg[2], 1)
	g:fillRoundedRect(c.x - sw / 2 - b, c.y - sh / 2 - b, sw + b * 2, sh + b * 2 + 18, 9)
	g:fillStyle(Bg[4], 1)
	g:fillRoundedRect(c.x - sw / 2 - b + 3, c.y - sh / 2 - b + 3, sw + b * 2 - 6, 8, 4)
	g:fillStyle(Bg[3], 1)
	g:fillRect(c.x - sw / 2 - b + 3, c.y - sh / 2 - b + 10, sw + b * 2 - 6, sh + b * 2 - 6)
	g:fillStyle(Bg[1], 1)
	for i = 0, 4 do g:fillRect(c.x - sw / 2 + 6 + i * 6, c.y + sh / 2 + b + 4, 3, 8) end -- vents
	g:fillStyle(C.out, 1)
	g:fillCircle(c.x + sw / 2 - 2, c.y + sh / 2 + b + 8, 5)
	g:fillStyle(Bg[2], 1)
	g:fillCircle(c.x + sw / 2 - 2, c.y + sh / 2 + b + 8, 4)
	g:fillStyle(off and 0x203020 or 0x30ff60, 1)
	g:fillRect(c.x + sw / 2 - 16, c.y + sh / 2 + b + 6, 5, 3)
	-- the screen
	local x0, y0 = c.x - sw / 2, c.y - sh / 2
	g:fillStyle(C.out, 1)
	g:fillRoundedRect(x0 - 3, y0 - 3, sw + 6, sh + 6, 10)
	local mood = v.md
	local blue = mood ~= "dial" and mood ~= "dead" and (v.bl > 0 or (v.ph == 2 and mood ~= "grin" and mood ~= "blank" and mood ~= "glitch" and t % 300 < 20))
	local bgc = C.screen[1]
	if off or mood == "dead" then bgc = 0x101810 elseif mood == "hang" then bgc = 0x3a4a40 elseif blue then bgc = C.bsod elseif mood == "blank" then bgc = 0x000000 end
	g:fillStyle(bgc, 1)
	g:fillRoundedRect(x0, y0, sw, sh, 8)
	--- the face's 20 x 15 pixel grid
	local function px(gx, gy, w, h, col)
		g:fillStyle(col or C.screen[3], 1)
		g:fillRect(x0 + 15 + gx * 6, y0 + 10 + gy * 6, (w or 1) * 6, (h or 1) * 6)
	end
	if off then
		g:fillStyle(0xffffff, 0.08)
		g:fillRoundedRect(x0 + 10, y0 + 8, 50, 26, 8)
	elseif mood == "safe" then -- black, with the orange words
		g:fillStyle(0x000000, 1)
		g:fillRoundedRect(x0, y0, sw, sh, 8)
		g:text(c.x, c.y, "IT IS NOW SAFE TO\nTURN OFF YOUR\nCOMPUTER.", { size = 8, color = 0xff9a20, stroke = false })
	elseif mood == "dead" then -- switched off: the picture collapses to a line, then a dot
		local k = v.off
		g:fillStyle(0x000000, 1)
		g:fillRoundedRect(x0, y0, sw, sh, 8)
		if k < 0.5 then
			local q = k / 0.5
			g:fillStyle(0xffffff, 1)
			g:fillRect(c.x - sw / 2 * (1 - q * 0.97), c.y - (sh / 2) * (1 - math.min(1, q * 3)) - 1, sw * (1 - q * 0.97), math.max(2, sh * (1 - math.min(1, q * 3))))
		elseif k < 1 then
			g:fillStyle(0xffffff, 1 - (k - 0.5) * 2)
			g:fillCircle(c.x, c.y, 3)
			g:fillStyle(0xffffff, 0.3 * (1 - (k - 0.5) * 2))
			g:fillCircle(c.x, c.y, 8)
		end
	elseif blue then -- FATAL EXCEPTION
		local W = 0xffffff
		px(2, 2, 2, 2, W)
		px(2, 6, 2, 2, W)
		px(7, 2, 1, 6, W)
		px(8, 2, 2, 1, W)
		px(8, 7, 2, 1, W) -- a ":("
		for i = 0, 4 do px(2, 10 + i, 6 + ((i * 7) % 10), 0.4, W) end
	elseif mood == "dial" then -- dialling: a phone handset and the dots filling in
		g:fillStyle(C.navy, 1)
		g:fillRoundedRect(x0, y0, sw, sh, 8)
		local W = 0xffffff
		px(6, 3, 8, 2, W)
		px(5, 4, 2, 3, W)
		px(13, 4, 2, 3, W)
		for i = 0, 4 do px(5 + i * 2, 10, 1, 1, i <= (t // 15) % 6 and 0x30ff80 or 0x2a3a6a) end
	elseif mood == "hang" then
		px(4, 3, 3, 3, C.grey[3])
		px(13, 3, 3, 3, C.grey[3])
		px(6, 10, 8, 1, C.grey[3])
		g:fillStyle(0xffffff, 0.2)
		g:fillRect(x0, y0 + ((t * 3) % sh), sw, 3)
	elseif mood == "blank" then
		g:fillStyle(0xffffff, 0.6)
		for i = 0, 19 do g:fillRect(x0 + ((i * 37 + t) % sw), y0 + ((i * 53) % sh), 2, 2) end
	elseif mood == "glitch" then
		for i = 0, 13 do
			g:fillStyle(({ 0xff00ff, 0x00ffff, 0xffff00, 0x30ff80 })[i % 4 + 1], 0.8)
			g:fillRect(x0 + math.random() * (sw - 20), y0 + math.random() * (sh - 8), 10 + math.random() * 30, 4 + math.random() * 6)
		end
	else -- its face
		local blink = t % 140 < 6
		local evil = v.ph == 2 or v.lo == 1
		local fc = evil and 0xff3a3a or C.screen[3]
		if mood == "angry" then -- slanted brows, narrowed glaring eyes, a jagged sneer
			px(2, 2, 1, 1, fc) px(3, 3, 2, 1, fc) px(5, 4, 2, 1, fc) px(17, 2, 1, 1, fc) px(15, 3, 2, 1, fc) px(13, 4, 2, 1, fc)
			px(4, 5, 3, 1, fc) px(13, 5, 3, 1, fc) px(5, 5, 1, 1, evil and 0xffffff or C.screen[4]) px(14, 5, 1, 1, evil and 0xffffff or C.screen[4])
			for i = 0, 5 do px(5 + i * 2, 10 + (i % 2), 2, 1, fc) end
			px(4, 9, 1, 1, fc) px(16, 9, 1, 1, fc)
		elseif mood == "grin" or mood == "happy" then -- a nasty, knowing grin
			px(3, 3, 4, 1, fc) px(13, 2, 4, 1, fc) px(4, 4, 3, 2, fc) px(13, 4, 3, 1, fc)
			px(4, 9, 12, 1, fc) px(5, 10, 10, 1, fc) px(6, 11, 8, 1, fc) px(6, 10, 8, 1, 0x0a2a1a)
			for i = 0, 3 do px(6 + i * 2, 10, 1, 1, 0xffffff) end
		else -- SNOBBY at rest: half-lidded, one brow raised, a smirk off to the side
			px(3, 1, 4, 1, fc) px(13, 3, 4, 1, fc)
			if blink then
				px(4, 5, 3, 1, fc) px(13, 5, 3, 1, fc)
			else
				px(4, 4, 3, 2, fc) px(13, 4, 3, 2, fc) px(4, 4, 3, 1, 0x0a2a1a) px(13, 4, 3, 1, 0x0a2a1a) px(5, 5, 1, 1, C.screen[4]) px(14, 5, 1, 1, C.screen[4])
			end
			px(9, 11, 6, 1, fc) px(15, 10, 1, 1, fc) px(8, 11, 1, 1, fc)
		end
		if mood ~= "angry" then -- the monocle, on its right eye, with its chain
			local mx, my = x0 + 15 + 14.5 * 6, y0 + 10 + 5 * 6
			g:lineStyle(3, 0xe0c040, 1)
			g:strokeCircle(mx, my, 15)
			g:lineStyle(1, 0xffffff, 0.5)
			g:strokeCircle(mx - 2, my - 2, 11)
			g:fillStyle(0xffffff, 0.12)
			g:fillCircle(mx, my, 14)
			g:fillStyle(0xe0c040, 1)
			for i = 0, 5 do g:fillRect(mx + 10 + i * 3, my + 12 + i * 5, 2, 2) end
		end
	end
	if v.ok > 0 and not off and mood ~= "dead" then -- ONLINE: a little spinning globe in the corner
		local gx, gy = x0 + sw - 18, y0 + 16
		g:fillStyle(0x1060d0, 1)
		g:fillCircle(gx, gy, 9)
		g:fillStyle(0x30c860, 1)
		for i = 0, 2 do
			local q = ((t * 0.03 + i / 3) % 1) * 2 - 1
			g:fillEllipse(gx + q * 8, gy - 2 + i * 3, 6 * (1 - math.abs(q)) + 1, 4)
		end
		g:lineStyle(1, 0xffffff, 0.6)
		g:strokeCircle(gx, gy, 9)
	end
	if not off then -- scanlines
		g:fillStyle(0x000000, 0.12)
		for y = y0, y0 + sh - 1, 3 do g:fillRect(x0, y, sw, 1) end
	end
	g:fillStyle(0xffffff, 0.1)
	g:fillRoundedRect(x0 + 8, y0 + 6, sw * 0.45, sh * 0.25, 8) -- the glass's shine
end

--- Behind the desk's front: the web in the room (ONLINE) and the machine itself.
function K.draw(g, bs, t)
	local v = bs.v
	if not v then return end
	local k = v.ok
	if k > 0 then -- the web in the room: falling data and link-blue lines
		for i = 0, 25 do
			local x, sp = -300 + i * 24, 1 + (i * 7) % 3
			local y = ((v.t * sp * 2 + i * 97) % 520) - 420
			g:fillStyle((i % 3 ~= 0) and 0x30ff80 or 0x40a0ff, 0.28 * k)
			for j = 0, 5 do g:fillRect(x, y - j * 10, 3, 6) end
			g:fillStyle(0xffffff, 0.5 * k)
			g:fillRect(x, y, 3, 6)
		end
		for i = 0, 3 do
			local y = -60 - i * 50 + math.sin(v.t * 0.02 + i) * 8
			g:lineStyle(2, 0x40a0ff, 0.25 * k)
			g:lineBetween(-300, y, 300, y + 20)
		end
	end
	drawMachine(g, v, bs.fl == 1, v.dk > SHUT.off + 40)
end

--- In front of the desk: the mouse, the puddles, CDs, programs, dialogs, cards, pipes, the cursor...
function K.drawFront(g, bs, _)
	local v = bs.v
	if not v then return end
	local t = v.t
	-- the physical mouse on its mat: it slides along with the giant cursor
	local mx, my = clamp(110 + (v.cu[1] - 60) * 0.12, 60, 170), -14
	g:lineStyle(3, C.out, 1)
	g:lineBetween(mx, my - 8, 196, -30)
	g:lineStyle(1.5, C.grey[2], 1)
	g:lineBetween(mx, my - 8, 196, -30)
	g:fillStyle(C.out, 1)
	g:fillEllipse(mx, my, 24, 16)
	g:fillStyle(C.beige[3], 1)
	g:fillEllipse(mx, my - 1, 21, 13)
	g:fillStyle(C.beige[4], 1)
	g:fillEllipse(mx - 3, my - 4, 8, 4)
	g:fillStyle(C.out, 1)
	g:fillRect(mx - 1, my - 7, 1, 6)
	if v.cu[4] > 0 then
		g:fillStyle(0xffffff, 0.6)
		g:fillRect(mx - 9, my - 7, 8, 4)
	end
	for _, P in v.pu or {} do -- SLUDGE puddles: purple goo with bubbles, drying at the edges
		local px, pt, pw, seed = P[1], P[2], P[3], P[4]
		local k = math.min(1, pt / 12) * math.min(1, (SLUDGE.life - pt) / 40)
		local w = pw * k
		g:fillStyle(C.sludge[1], 1)
		g:fillEllipse(px, -2, w + 6, 12)
		g:fillStyle(C.sludge[2], 1)
		g:fillEllipse(px, -3, w, 9)
		g:fillStyle(C.sludge[3], 1)
		g:fillEllipse(px - w * 0.15, -5, w * 0.5, 3)
		for i = 0, 2 do
			local bx, ph = px + math.sin(seed + i * 2.1) * w * 0.35, (t * 0.05 + i * 0.7 + seed) % 1
			g:fillStyle(C.sludge[4], 0.8 * (1 - ph))
			g:fillCircle(bx, -6 - ph * 6, 2 + ph * 3)
		end
		g:fillStyle(C.sludge[2], 1)
		for i = 0, 3 do g:fillEllipse(px - w * 0.45 + i * w * 0.3, 2, 8, 6 + (i % 2) * 6) end
	end
	if v.po then
		local P = v.po
		g:fillStyle(C.sludge[1], 1)
		g:fillRect(P[1] - 7, P[2], 14, -P[2])
		g:fillStyle(C.sludge[2], 1)
		g:fillRect(P[1] - 5, P[2], 10, -P[2])
		g:fillStyle(C.sludge[3], 1)
		for i = 0, 3 do g:fillCircle(P[1] + math.sin(t * 0.4 + i) * 3, P[2] + ((t * 6 + i * 30) % math.max(1, -P[2])), 3) end
	end
	for _, D in v.cd or {} do -- the CDs: silver discs with a rainbow glint, spinning
		local sq = math.abs(math.cos(D[3])) * 0.6 + 0.4
		g:fillStyle(C.out, 1)
		g:fillEllipse(D[1], D[2], CDS.r * 2 + 3, (CDS.r * 2 + 3) * sq)
		g:fillStyle(0xd8dce8, 1)
		g:fillEllipse(D[1], D[2], CDS.r * 2, CDS.r * 2 * sq)
		g:fillStyle(({ 0xff80c0, 0x80c0ff, 0xffe080, 0x80ffc0 })[math.floor(D[3]) % 4 + 1], 0.8)
		g:fillEllipse(D[1] - 3, D[2] - 3 * sq, CDS.r, CDS.r * 0.5 * sq)
		g:fillStyle(0x7a7a8a, 1)
		g:fillEllipse(D[1], D[2], 7, 7 * sq)
		g:fillStyle(0x000000, 1)
		g:fillEllipse(D[1], D[2], 3, 3 * sq)
	end
	if v.tr > 0 then
		local ox, oy = 112 - 30 * v.tr, -196 + 18
		g:fillStyle(C.out, 1)
		g:fillRect(ox - 2, oy - 6, 32 * v.tr + 2, 12)
		g:fillStyle(C.beige[2], 1)
		g:fillRect(ox, oy - 4, 30 * v.tr, 8)
		g:fillStyle(0x303030, 1)
		g:fillEllipse(ox + 12, oy, 18 * v.tr, 5)
	end
	drawProgWin(g, v)
	if v.pa then -- the paint stroke
		local col, fade, pts = v.pa[1], v.pa[2], v.pa[3]
		local a = math.max(0, 1 - fade / 30)
		g:lineStyle(18, col, a)
		for i = 2, #pts do g:lineBetween(pts[i - 1][1], pts[i - 1][2], pts[i][1], pts[i][2]) end
		g:lineStyle(6, 0xffffff, 0.3 * a)
		for i = 2, #pts do g:lineBetween(pts[i - 1][1], pts[i - 1][2] - 5, pts[i][1], pts[i][2] - 5) end
		g:fillStyle(col, a)
		for i = 1, #pts, 7 do g:fillRect(pts[i][1] - 2, pts[i][2] + 8, 4, 6 + ((i - 1) * 13) % 14) end
	end
	if v.fi and v.fi[2] ~= nil then -- the bucket's flood
		local s, k, col, warn = v.fi[1], v.fi[2], v.fi[3], v.fi[4] == 1
		local x1, x2 = s < 0 and -275 or 0, s < 0 and 0 or 275
		if warn then
			g:lineStyle(2, col, (t % 8 < 4) and 1 or 0.3)
			g:strokeRect(x1, -135, x2 - x1, 135)
			g:fillStyle(col, 0.12)
			g:fillRect(x1, -135, x2 - x1, 135)
		elseif k > 0 then
			local kk = math.min(1, k)
			g:fillStyle(col, 0.85 * math.min(1, k * 1.2))
			g:fillRect(x1, -135 * kk, x2 - x1, 135 * kk)
			g:fillStyle(0xffffff, 0.3)
			g:fillRect(x1, -135 * kk, x2 - x1, 4)
		end
	end
	for _, T in v.mi or {} do -- MINESWEEPER's grid along the desk
		local x, mine, open, boom, num = T[1], T[2] == 1, T[3], T[4], T[5]
		local tx, w = x - MINES.w / 2 + 1, MINES.w - 2
		if boom > 0 then
			if boom < 14 then
				g:fillStyle(0xffd040, 1 - boom / 14)
				g:fillCircle(x, -30, 20 + boom * 3)
			end
			g:fillStyle(0x101010, 1)
			g:fillRect(tx, -6, w, 6)
		elseif open < 1 then
			bevel(g, tx, -10, w, 10)
		else
			g:fillStyle(C.grey[4], 1)
			g:fillRect(tx, -10, w, 10)
			g:fillStyle(C.grey[2], 1)
			g:fillRect(tx, -10, 1, 10)
			if mine then
				g:fillStyle(0x101010, 1)
				g:fillRect(x - 1, -38, 2, 28)
				g:fillStyle(0xff2020, (t % 10 < 5) and 1 or 0.6)
				g:fillTriangle(x + 1, -38, x + 1, -26, x + 14, -32)
			elseif num > 0 then
				g:fillStyle(num > 1 and 0x20a020 or 0x2040ff, 1)
				g:fillRect(x - 2, -9, 4, 8)
			end
		end
	end
	for _, D in v.dg or {} do
		g:fillStyle(0x0a1a0a, 0.8)
		g:fillRect(D[1] - 13, D[2] - 17, 26, 34)
		seg7(g, D[3], D[1] - 9, D[2] - 13, 18, 26, 0x30ff80)
	end
	for _, L in v.lt or {} do
		g:fillStyle(0xffffff, 1)
		g:fillRect(L[1] - 11, L[2] - 15, 22, 30)
		g:fillStyle(C.grey[2], 1)
		g:fillRect(L[1] - 11, L[2] + 13, 22, 2)
		glyph(g, L[3], L[1] - 8, L[2] - 11, 3.2, 0x101010)
	end
	for _, b in v.vz or {} do -- the visualizer's bars
		g:fillStyle(C.out, 1)
		g:fillRect(b[1] - MUSIC.w / 2 + 2, -b[2] - 1, MUSIC.w - 4, b[2] + 1)
		for yy = 0, b[2] - 1, 8 do
			g:fillStyle(yy > 90 and 0xff4040 or (yy > 40 and 0xffe040 or 0x30ff80), 1)
			g:fillRect(b[1] - MUSIC.w / 2 + 4, -yy - 6, MUSIC.w - 8, 5)
		end
	end
	for _, B2 in v.ba or {} do -- balls of paper
		g:fillStyle(C.out, 1)
		g:fillCircle(B2[1], B2[2], 12)
		g:fillStyle(0xf8f4e8, 1)
		g:fillCircle(B2[1], B2[2], 10)
		g:lineStyle(1, C.grey[2], 1)
		g:lineBetween(B2[1] - 6 + math.cos(B2[3]) * 3, B2[2] - 3, B2[1] + 5, B2[2] + 4 + math.sin(B2[3]) * 2)
		g:lineBetween(B2[1] - 4, B2[2] + 5, B2[1] + 6, B2[2] - 5)
	end
	for _, d in v.er or {} do drawDialog(g, d, t) end
	for _, k in v.ca or {} do
		for _, p in k[4] do drawCard(g, p[1], p[2], k[3], 0.9) end
		drawCard(g, k[1], k[2], k[3], 1)
	end
	for _, p in v.pp or {} do -- the screensaver's pipes: shaded tubes with ball joints
		local col, fade, pts = p[1], p[2], p[3]
		local a = math.max(0, 1 - fade / 40)
		for _, L in { { 16, C.out, 1, 0 }, { 12, col, 1, 0 }, { 4, 0xffffff, 0.45, 3 } } do
			g:lineStyle(L[1], L[2], a * L[3])
			for i = 2, #pts do g:lineBetween(pts[i - 1][1], pts[i - 1][2] - L[4], pts[i][1], pts[i][2] - L[4]) end
		end
		for i = 2, #pts - 1 do
			local q, pr, nx = pts[i], pts[i - 1], pts[i + 1]
			if (q[1] - pr[1]) * (nx[2] - q[2]) ~= (q[2] - pr[2]) * (nx[1] - q[1]) then
				g:fillStyle(col, a)
				g:fillCircle(q[1], q[2], 9)
				g:fillStyle(0xffffff, 0.5 * a)
				g:fillCircle(q[1] - 3, q[2] - 3, 3)
			end
		end
	end
	for _, b in v.bk or {} do -- SYSTEM CRASH's blocks
		if b[3] < v.cw then
			g:fillStyle(b[4], 0.3 + ((t % 6 < 3) and 0.3 or 0))
			g:fillRect(b[1] - 16, -4, 32, 4)
		else
			for i = 0, 3 do
				g:fillStyle(({ b[4], 0x000000, 0xffffff, b[4] })[i + 1], 1)
				g:fillRect(b[1] - 16 + (i % 2) * 16, b[2] - 16 + (i // 2) * 16, 16, 16)
			end
		end
	end
	if v.di then -- DIAL-UP: warning stripes, then the screech
		local y, warn, x = v.di[1], v.di[2], v.di[3]
		if warn then
			for sx = -270, 269, 20 do
				g:fillStyle((t % 10 < 5) and 0xffff00 or 0x000000, 0.4 * warn + 0.1)
				g:fillTriangle(sx, y + DIAL.h, sx + 10, y, sx + 20, y + DIAL.h)
			end
		elseif x then
			for i = 0, 23 do
				g:fillStyle(({ 0xffffff, 0x30ff80, 0x00ffff })[i % 3 + 1], 0.7)
				g:fillRect(x - 60 + math.random() * 120, y + math.random() * DIAL.h, 3 + math.random() * 10, 2)
			end
		end
	end
	if v.bl > 0 and v.bl % 10 < 5 then
		g:fillStyle(C.bsod, 0.25 * v.bl / 150)
		g:fillRect(-700, -700, 1400, 1100)
	end
	if v.kf then -- a key clacking down on the keyboard
		local r, k2 = v.kf // 18, v.kf % 18
		g:fillStyle(0xffffff, 0.8)
		g:fillRect(-112 + k2 * 12.6 + r * 3, -19 + r * 4.6 + 1, 10, 3.4)
	end
	-- ONLINE: the modem, the spam, the banners, the snake
	if v.ok > 0 or v.dl == 1 then
		local mx2, my2, dial = 176, -18, v.dl == 1
		g:fillStyle(C.out, 1)
		g:fillRect(mx2 - 2, my2 - 2, 52, 20)
		g:fillStyle(C.beige[3], 1)
		g:fillRect(mx2, my2, 48, 16)
		g:fillStyle(C.beige[4], 1)
		g:fillRect(mx2, my2, 48, 3)
		for i = 0, 5 do
			local on = dial and ((t + i * 5) % 8 < 4) or ((t * (i + 1)) % 23 < 12)
			g:fillStyle(on and ({ 0x30ff60, 0xffa020, 0xff3030 })[i % 3 + 1] or 0x203020, 1)
			g:fillRect(mx2 + 5 + i * 7, my2 + 8, 4, 3)
		end
		g:lineStyle(3, C.out, 1)
		g:lineBetween(mx2 + 48, my2 + 8, 290, my2 - 40)
		for i = 0, 4 do
			local q = (t * 0.04 + i / 5) % 1
			g:fillStyle(0x30ff80, dial and 0.9 or 0.6 * v.ok)
			g:fillCircle(lerp(290, mx2 + 48, q), lerp(my2 - 40, my2 + 8, q), 2)
		end
	end
	for _, E in v.sp or {} do -- junk mail: envelopes with a red stamp
		g:fillStyle(C.out, 1)
		g:fillRect(E[1] - 12, E[2] - 9, 24, 18)
		g:fillStyle(0xfafaf0, 1)
		g:fillRect(E[1] - 11, E[2] - 8, 22, 16)
		g:lineStyle(1, C.grey[2], 1)
		g:lineBetween(E[1] - 11, E[2] - 8, E[1], E[2] + 1)
		g:lineBetween(E[1] + 11, E[2] - 8, E[1], E[2] + 1)
		g:fillStyle(0xd02020, 1)
		g:fillRect(E[1] + 5, E[2] - 6, 5, 5)
		if t % 10 < 5 then
			g:fillStyle(0xffe040, 1)
			g:fillRect(E[1] - 16, E[2] - 12, 3, 3)
		end
	end
	for _, Bn in v.bn or {} do -- BANNERS: the ad window, the warning line, then the marquee
		local y, s, bt, bx, word = Bn[1], Bn[2], Bn[3], Bn[4], Bn[5]
		local W, side = v.bw, -s * 236
		if bt < W + 20 then
			local a = math.min(1, bt / 6)
			bevel(g, side - 40, y - 26, 80, 52)
			g:fillStyle((t % 8 < 4) and 0xff2a8a or C.navy, a)
			g:fillRect(side - 38, y - 24, 76, 9)
			g:fillStyle(0xffe040, a)
			for i = 0, 4 do g:fillRect(side - 30 + i * 13, y - 8 + (i % 2) * 6, 8, 8) end
			g:fillStyle((t % 6 < 3) and 0x30ff80 or 0xff3030, a)
			g:fillRect(side - 20, y + 14, 40, 7)
		end
		if bt < W then
			g:fillStyle(0xff2a8a, (t % 8 < 4) and 0.5 or 0.2)
			for x = -270, 269, 16 do g:fillRect(x, y - 1, 8, 2) end
		elseif bx then
			local x1, h = math.min(bx, bx - s * BANNER.len), BANNER.h
			g:fillStyle(C.out, 1)
			g:fillRect(x1 - 2, y - h / 2 - 2, BANNER.len + 4, h + 4)
			for i = 0, BANNER.len - 1, 20 do
				g:fillStyle(((i / 20 + t // 4) % 2 == 1) and 0xff2a8a or 0xffd020, 1)
				g:fillRect(x1 + i, y - h / 2, 20, h)
			end
			g:fillStyle(0x000000, 0.55)
			g:fillRect(x1 + 4, y - h / 2 + 4, BANNER.len - 8, h - 8)
			g:text(x1 + BANNER.len / 2, y, word, { size = 10, color = 0xffffff, stroke = 0x000000 })
		end
	end
	if v.sn then -- SNAKE: chunky green blocks, the head with eyes and a flicking tongue
		local segs, dx, dy, hurt = v.sn[1], v.sn[2], v.sn[3], v.sn[4]
		local S = SNAKE.cell
		for i, q in segs do
			local hurtNow = hurt > 0 and hurt % 4 < 2
			g:fillStyle(C.out, 1)
			g:fillRect(q[1] - S / 2, q[2] - S / 2, S, S)
			g:fillStyle(hurtNow and 0xffffff or (i == 1 and 0x60ff90 or ((i - 1) % 2 == 1 and 0x30c860 or 0x28a850)), 1)
			g:fillRect(q[1] - S / 2 + 1, q[2] - S / 2 + 1, S - 2, S - 2)
			if i == 1 then
				g:fillStyle(0x000000, 1)
				g:fillRect(q[1] - 4 + dx * 2, q[2] - 4 + dy * 2, 3, 3)
				g:fillRect(q[1] + 2 + dx * 2, q[2] - 4 + dy * 2, 3, 3)
				if t % 12 < 6 then
					g:fillStyle(0xff3040, 1)
					g:fillRect(q[1] + dx * 10 - 1, q[2] + dy * 10 - 1, 3, 3)
				end
			end
		end
	end
	drawCursor(g, v)
end

return K
