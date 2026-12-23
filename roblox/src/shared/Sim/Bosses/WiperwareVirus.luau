-- WIPERWARE's VIRUSES, GLITCHES and TOXIC CHAT - port of src/stage/wiperwareVirus.js and wiperwareToxic.js (sim and
-- drawing; attached onto the Wiperware module by `attach(K)`):
-- - INSTALL (`install`): the orb fires a slow homing download at every fighter. Touch one (unshielded) and you're
--   INFECTED: an install bar fills over your head - HOLD SHIELD to quarantine it. At 100% its payload runs: REVERSE.DLL
--   (left and right swap - Fighter `reversed`, swapped in Match:tick), LAG.SYS (half speed, stutters), TROJAN.BAT (it
--   blows up on you), ADWARE.EXE (pop-up windows rain on you). Hit a download to delete it.
-- - RANSOMWARE (`ransom`): a padlock reticle hunts you, locks, snaps shut - caught = ENCRYPTED (held, state `seized`):
--   MASH to crack the password before the timer runs out, or his fist collects the ransom.
-- - FREE GIFTS (`gift`): presents with tempting names; one is real (heals), the rest are TROJANS (a trojan's label
--   flickers a skull now and then). Hitting a gift deletes it, whatever it was. Left alone, the trojans go off.
-- - DISPLAY DRIVER FAILURE (`glitch`): he glitches YOUR SCREEN while another attack runs under it: TEAR (torn bands,
--   red / cyan copies of every fighter - drawn by the Renderer from `bs.v.tear`), DEAD PIXELS (black dead cells spread
--   across the screen) or, from phase 2, SCREEN FLIP (the whole picture turns upside down - `bs.v.flip`).
-- - TOXIC CHAT (`toxic`, his signature from phase 2): a LIVE CHAT window slams open and its insults fly across the arena
--   in LANES (one lane safe each wave, warned by a dashed line); hit one to REPORT it. Then YOU'VE BEEN REPORTED - THE
--   BAN HAMMER locks onto you, falls, slams the board (shockwaves both ways) and leaves TOXIC WASTE puddles.

local V = {}

-- INSTALL: frames before the downloads fly, their speed, how hard they home in, frames before one fizzles, its size,
-- frames to install, how fast shielding drains it (x a frame)
local INSTALL = { warn = 44, v = 2.7, turn = 0.055, life = 250, r = 13, time = 210, clean = 3, kinds = { "reverse", "lag", "trojan", "adware" } }
-- what each virus does when it finishes installing (frames = how long it lasts)
local PAYLOAD = {
	reverse = { name = "REVERSE.DLL", c = 0x30e0ff, text = "CONTROLS REVERSED!", frames = 300 },
	lag = { name = "LAG.SYS", c = 0xffd040, text = "LAG SPIKE!", frames = 300, every = 22, stall = 6 },
	trojan = { name = "TROJAN.BAT", c = 0xff3a3a, text = "TROJAN!", hit = { 16, { 80, 6.2, 1.0 } } },
	adware = { name = "ADWARE.EXE", c = 0xff7ad0, text = "ADWARE!", n = 4 },
}
-- RANSOMWARE: frames the reticle hunts, the last frames it stops moving, its reach, frames to crack it, presses needed, the ransom
local RANSOM = { aim = 78, lock = 20, r = 46, hold = 170, cracks = 9, hit = { 14, { 80, 6.4, 0.9 } } }
-- FREE GIFTS: how many by phase, fall speed, frames they lie there, heal (%), size, a trojan's blast and reach, its skull's flicker
local GIFT = { n = { 2, 3, 3 }, fall = 4, life = 480, heal = 12, r = 16, hit = { 13, { 70, 6, 0.85 } }, blast = 56, tell = 52, names = { "FREE_RAM.EXE", "HEALTH+.EXE", "NOT_A_VIRUS.EXE", "BONUS_LIFE.ZIP", "GIFT.EXE" } }
-- DISPLAY DRIVER FAILURE: frames each version lasts; frames to flip the screen over; the dead cells' size
local GLITCH = { tear = 280, dead = 300, flip = 300, turn = 26, cell = 32 }
local COLS, ROWS = math.ceil(640 / GLITCH.cell), math.ceil(360 / GLITCH.cell)
-- TOXIC CHAT: the window opening, waves by phase, gap between waves, a lane's warning, speed / spacing / how many per lane,
-- damage, the lanes, the insults; THE BAN HAMMER; TOXIC WASTE puddles
local TOXIC = {
	open = 40, waves = { [2] = 3, [3] = 4 }, every = 62, warn = 34, v = 6.2, gap = 74, per = 4, hit = { 6, { 40, 3.6, 0.4 } },
	lanes = { lo = -22, mid = -86, hi = -150 },
	words = { "LAG?", "BRB", "LOL", "AFK", "SPAM", "POP-UP!", "LOADING...", "404", "ZZZ", "PING 999", "WIFI?", "BUFFERING", "OOPS", "REBOOT?", "ERROR" },
	hammer = { track = 70, lock = 18, fall = 20, hit = { 16, { 80, 6.8, 1.0 } }, wave = { 8, { 55, 4.8, 0.5 } }, waveV = 6.5 },
	waste = { life = 320, r = 40, tick = 28, hit = { 3, { 90, 2, 0 } }, n = 3, gap = 95 },
	acid = 0x9dff2a, slime = 0x4a8a10,
}

local function lerp(a, b, k) return a + (b - a) * k end
local function clamp(v, a, b) return math.max(a, math.min(b, v)) end
local function hypot(x, y) return math.sqrt(x * x + y * y) end
local function sign(v) return v > 0 and 1 or (v < 0 and -1 or 0) end
local function filter(list, fn)
	local out = {}
	for _, q in list do
		if fn(q) then table.insert(out, q) end
	end
	return out
end
local function hash(n)
	local x = math.sin(n * 12.9898) * 43758.5453
	return x - math.floor(x)
end

function V.attach(K)
	local sp, victim, say = K.sp, K.victim, K.say
	local function hit(B, id, x1, y1, x2, y2, h, more) B:bhit(id, x1, y1, x2, y2, h[1], h[2], more) end
	local function setFace(B, f, hold) B.face, B.faceT = f, hold or 60 end
	--- He says a line once per fight (the first time an attack comes out).
	local function quip(B, key, text, life)
		if not B.said[key] then
			B.said[key] = true
			say(B, text, life or 40)
		end
	end
	--- Whether a fighter can be got at right now.
	local function fair(f)
		return f.alive and f.state ~= "respawn" and f.state ~= "seized" and f.invincible <= 0 and not f:isIntangible()
	end
	local function handFor(B, x) return B.hands[x < 0 and 1 or 2] end
	local function aimHand(h, x, y, rot, kind, k)
		h.busy, h.tx, h.ty, h.trot, h.kind, h.k = true, x, y, rot, kind, k or 0.16
	end
	local function pickVirus(B, f)
		local L = filter(INSTALL.kinds, function(k) return k ~= f.lastVirus end)
		return L[math.floor(B:rand() * #L) + 1]
	end
	local function impact(B, x, y)
		B:puff(x, y - 4, 0xff4040, 10)
		B:puff(x, y - 4, 0xd0a03c, 6)
	end

	local baseInit = K.init
	function K.init(B)
		B.packets, B.infections, B.gifts, B.locks, B.glitch, B.said = {}, {}, {}, {}, nil, {}
		B.toxicWords, B.toxicWaste, B.chatWin, B.lastGlitch = {}, {}, nil, nil
		baseInit(B)
	end

	------------------------------------------------------------------------- INSTALL
	--- A fighter is INFECTED: the install starts over their head (one virus each at a time).
	local function infect(B, f, kind)
		for _, I in B.infections do
			if I.f == f then return false end
		end
		f.lastVirus = kind
		table.insert(B.infections, { f = f, kind = kind, t = 0, st = "install", n = INSTALL.time })
		B:say(f.x, f.y - 70, "INFECTED! HOLD SHIELD TO QUARANTINE", PAYLOAD[kind].c)
		B:sfx("glitch")
		B:sfx("popup")
		return true
	end
	--- A virus finished installing: its payload runs on the fighter.
	local function payload(B, I, live)
		local f, P = I.f, PAYLOAD[I.kind]
		B:say(f.x, f.y - 70, P.text, P.c)
		B:sfx("glitch")
		setFace(B, "laughing", 80)
		I.st, I.t = "run", 0
		if I.kind == "reverse" then f.reversed = P.frames end
		if I.kind == "trojan" then
			if live then hit(B, B:sid("troj"), f.x - 40, f.y - 70, f.x + 40, f.y + 10, P.hit, { radial = true }) end
			impact(B, f.x, f.y - 20)
			B:shake(8)
			B:sfx("bighit")
			I.done = true
		end
		if I.kind == "adware" then
			for i = 0, P.n - 1 do table.insert(B.wins, { x = clamp(f.x + (i - (P.n - 1) / 2) * 70, -B.half + 40, B.half - 40), y = -420, st = "warn", t = -i * 10, id = B:sid("ad"), text = "BUY" }) end
			I.done = true
		end
	end
	--- INSTALL: the orb rises over the board and fires a homing download at every fighter.
	function K.start_install(B, a)
		B.orb.tx, B.orb.ty, B.orb.k = 0, -300, 0.06
		a.fired = false
		setFace(B, "smug", 180)
		B:sfx("dialup")
		quip(B, "install", "FREE DOWNLOAD. NO NEED TO THANK ME.")
	end
	function K.atk_install(B, a)
		local O = B.orb
		O.glow = 1
		if not a.fired and a.t >= sp(B, INSTALL.warn) then
			a.fired = true
			local L = filter(B.m.fighters, function(f) return f.alive and f.state ~= "respawn" end)
			local n = B.ph == 3 and 2 or 1
			for i = 1, math.min(4, #L) do
				local f = L[i]
				for j = 0, n - 1 do
					local q = -math.pi / 2 + ((i - 1) - (math.min(4, #L) - 1) / 2) * 0.7 + j * 0.5
					table.insert(B.packets, { x = O.x, y = O.y, vx = math.cos(q) * INSTALL.v, vy = math.sin(q) * INSTALL.v, f = f, life = INSTALL.life + j * 40, t = 0, kind = pickVirus(B, f) })
				end
			end
			B:sfx("ding")
			B:sfx("laser")
		end
		if a.fired and a.t > sp(B, INSTALL.warn) + 40 then
			O.tx = nil
			return true
		end
		return false
	end

	------------------------------------------------------------------------- RANSOMWARE
	--- A fighter is ENCRYPTED: held in a padlock cage; a hand closes in as a fist.
	local function encrypt(B, f)
		f:setState("seized")
		f.vx, f.vy = 0, 0
		local h, s = handFor(B, f.x), f.x < 0 and -1 or 1
		aimHand(h, f.x + s * 90, f.y - 70, math.atan2(30, -s * 90), "fist", 0.1)
		table.insert(B.locks, { f = f, x = f.x, y = f.y, t = 0, cracks = 0, h = h, s = s, shake = 0 })
		B:say(f.x, f.y - 70, "ENCRYPTED! MASH TO CRACK IT", 0xffd040)
		B:sfx("popup")
		setFace(B, "laughing", 120)
	end
	--- Lets an ENCRYPTED fighter go (cracked, paid, or the fight moved on).
	local function unlock(B, L)
		local f = L.f
		L.done = true
		if f.state == "seized" then f:setState("air") end
		if L.h then L.h.busy = false end
	end
	--- RANSOMWARE: a padlock reticle hunts one fighter, stops, then snaps shut on whoever's inside.
	function K.start_ransom(B, a)
		a.f = victim(B)
		a.x, a.y, a.ph, a.caught = a.f and a.f.x or 0, a.f and a.f.y - 24 or -30, "aim", 0
		setFace(B, "scanning", 200)
		B:sfx("servo")
		quip(B, "ransom", "YOUR FILES ARE VERY IMPORTANT TO YOU. I KNOW.")
	end
	function K.atk_ransom(B, a)
		local AIM = sp(B, RANSOM.aim)
		if a.ph == "aim" then
			if a.t < AIM - RANSOM.lock and a.f and a.f.alive then
				a.x, a.y = lerp(a.x, a.f.x, 0.16), lerp(a.y, a.f.y - 24, 0.16)
			end
			if a.t == AIM - RANSOM.lock then B:sfx("clocktick") end
			table.insert(B.marks, { kind = "lock", x = a.x, y = a.y, k = a.t / AIM })
			if a.t >= AIM then
				a.ph, a.t0 = "snap", a.t
				B:sfx("clang")
				B:shake(4)
				for _, f in B.m.fighters do
					if fair(f) and hypot(f.x - a.x, f.y - 24 - a.y) < RANSOM.r then
						encrypt(B, f)
						a.caught += 1
					end
				end
				if a.caught == 0 then
					B:say(a.x, a.y - 30, "ACCESS DENIED", 0xffffff)
					setFace(B, "furious", 60)
					K.voice(B, "mistake")
				end
			end
			return false
		end
		if a.ph == "snap" then table.insert(B.marks, { kind = "lock", x = a.x, y = a.y, k = 1, shut = true }) end
		return a.t - a.t0 > 20 and #B.locks == 0
	end

	------------------------------------------------------------------------- FREE GIFTS
	--- A trojan gift goes off (opened, or left too long): a blast and, if someone opened it, a virus.
	local function blowGift(B, G, live, f)
		G.dead = true
		if live then hit(B, B:sid("gift"), G.x - GIFT.blast, -GIFT.blast - 20, G.x + GIFT.blast, 6, GIFT.hit, { radial = true }) end
		impact(B, G.x, 0)
		B:shake(7)
		B:sfx("bighit")
		B:sfx("glitch")
		B:say(G.x, -60, "IT WAS A TROJAN!", 0xff5a5a)
		if f then infect(B, f, pickVirus(B, f)) end
		setFace(B, "laughing", 90)
	end
	--- A gift is opened by walking into it: the real one heals, a trojan blows up and infects.
	local function openGift(B, G, f, live)
		G.dead = true
		if G.real then
			f.percent = math.max(0, f.percent - GIFT.heal)
			B:say(f.x, f.y - 70, "IT WAS REAL! -" .. GIFT.heal .. "%", 0x7dffc4)
			B:sfx("item")
			B:sfx("ding")
			B:puff(G.x, -14, 0x7dffc4, 14)
			setFace(B, "furious", 60)
		else
			blowGift(B, G, live, f)
		end
	end
	--- FREE GIFTS: presents drop onto the board, one real, the rest trojans.
	function K.start_gift(B, a)
		local n = GIFT.n[math.min(3, B.ph)]
		local real = math.floor(B:rand() * n)
		local span = B.half - 50
		for i = 0, n - 1 do
			local x = -span + (i + 0.5) * (span * 2 / n) + (B:rand() - 0.5) * 50
			table.insert(B.gifts, { x = x, y = -420, st = "warn", t = -i * 14, real = i == real, name = GIFT.names[math.floor(B:rand() * #GIFT.names) + 1], ph = math.floor(B:rand() * GIFT.tell) })
		end
		setFace(B, "smug", 200)
		B:sfx("ding")
		quip(B, "gift", "A GIFT. FOR MY FAVOURITE USER. GO ON. OPEN IT.", 50)
	end
	function K.atk_gift(B, a) return a.t > 130 end

	------------------------------------------------------------------------- DISPLAY DRIVER FAILURE
	--- The screen comes back: the glitch is gone and the picture turns back upright.
	local function endGlitch(B)
		B.glitch = nil
	end
	function K.start_glitch(B, a)
		local kinds = B.ph >= 2 and { "tear", "dead", "flip" } or { "tear", "dead" }
		local L = filter(kinds, function(k) return k ~= B.lastGlitch end)
		local kind = L[math.floor(B:rand() * #L) + 1]
		B.lastGlitch = kind
		B.glitch = { kind = kind, t = 0, n = GLITCH[kind], cells = {}, seeds = {} }
		a.k, a.kind = 0, kind
		setFace(B, "corrupted", GLITCH[kind])
		K.play(B, "slump", { hold = true })
		B:sfx("glitch")
		B:sfx("buzz")
		B:shake(6)
		quip(B, "glitch", "DISPLAY DRIVER HAS STOPPED RESPONDING. ...OOPS.")
		if kind == "flip" then B:say(0, -160, "SCREEN ROTATED 180", 0xffffff) end
		if kind == "dead" then
			for _ = 1, 5 do table.insert(B.glitch.seeds, { math.floor(B:rand() * COLS), math.floor(B:rand() * ROWS) }) end
		end
	end
	function K.atk_glitch(B, a)
		local G = B.glitch
		if not G then return true end
		if a.t == 30 then K.play(B, "slump", { rev = true }) end
		if a.kind == "tear" and a.k < 3 and a.t >= 60 + a.k * sp(B, 70) then -- ping volleys from the orb through the tear
			local f = victim(B)
			local O = B.orb
			local tx, ty = f and f.x or 0, f and f.y - 24 or -30
			local dx, dy = tx - O.x, ty - O.y
			local d = hypot(dx, dy)
			if d == 0 then d = 1 end
			for i = 0, 4 do table.insert(B.shots, { x = O.x, y = O.y, ux = dx / d, uy = dy / d, v = 6.5, s = 0, delay = i * 4, ph = i * 0.9, id = B:sid("gping"), r = 8, zig = 0 }) end
			B:sfx("laser")
			a.k += 1
		end
		if a.kind == "dead" and a.k < 2 and a.t >= 50 + a.k * sp(B, 110) then -- pop-ups falling where you can't see
			for i = 0, 3 do table.insert(B.wins, { x = (B:rand() * 2 - 1) * (B.half - 50), y = -420, st = "warn", t = -i * 12, id = B:sid("gpop"), text = "???" }) end
			B:sfx("popup")
			a.k += 1
		end
		if a.kind == "flip" and a.k < 3 and a.t >= GLITCH.turn + 30 + a.k * sp(B, 76) then -- scan lines while it's upside down
			local lo = a.k % 2 == 0
			table.insert(B.bands, { y1 = lo and -44 or -150, y2 = lo and 2 or -98, t = 0, warn = sp(B, 48), live = 20, id = B:sid("gscan"), hit = { 10, { 60, 5.4, 0.7 } } })
			B:sfx("laser")
			a.k += 1
		end
		return B.glitch == nil
	end

	------------------------------------------------------------------------- TOXIC CHAT
	--- Sends a lane of insults across from side `dir` (they drip out of the chat window first).
	local function toxicLane(B, lane, dir, C)
		local y = TOXIC.lanes[lane]
		table.insert(B.toxicWords, { warnLane = true, y = y, dir = dir, t = 0, warn = sp(B, TOXIC.warn) })
		for i = 0, TOXIC.per - 1 do
			local w = TOXIC.words[math.floor(B:rand() * #TOXIC.words) + 1]
			table.insert(B.toxicWords, { text = w, x = C.x, y = C.y + 30, ty = y, dir = dir, t = -sp(B, TOXIC.warn) - i * math.round(TOXIC.gap / TOXIC.v), id = B:sid("tox"), w = 10 + #w * 6 })
		end
	end
	--- TOXIC CHAT: the chat window opens on the far side from you, then the waves of insults, then THE BAN HAMMER.
	function K.start_toxic(B, a)
		local f = victim(B)
		a.s = (f and f.x < 0) and 1 or -1
		a.k, a.ph, a.n = 0, "open", TOXIC.waves[B.ph] or 3
		B.chatWin = { x = a.s * 250, y = -215, t = 0, lines = {}, s = a.s }
		setFace(B, "laughing", 600)
		K.play(B, "roar", { hold = true })
		B:sfx("popup")
		B:sfx("glitch")
		B:shake(6)
		quip(B, "toxic", "CHAT, SAY HI TO OUR GUEST.", 40)
	end
	function K.atk_toxic(B, a)
		local C = B.chatWin
		if not C then return true end
		C.t += 1
		if C.t % 7 == 0 then
			table.insert(C.lines, TOXIC.words[math.floor(B:rand() * #TOXIC.words) + 1])
			if #C.lines > 6 then table.remove(C.lines, 1) end
			if C.t % 14 == 0 then B:sfx("tick") end
		end
		if a.ph == "open" then
			if a.t >= TOXIC.open then
				a.ph, a.t0 = "spam", a.t
				K.play(B, "roar", { rev = true })
			end
			return false
		end
		if a.ph == "spam" then
			local t, every = a.t - a.t0, sp(B, TOXIC.every)
			if a.k < a.n and t >= a.k * every then -- a wave: two lanes of insults, one lane safe
				local all = { "lo", "mid", "hi" }
				local safe = all[math.floor(B:rand() * 3) + 1]
				for _, lane in all do
					if lane ~= safe then toxicLane(B, lane, a.k % 2 == 1 and -C.s or C.s, C) end
				end
				B:sfx("laser")
				a.k += 1
			end
			if a.k >= a.n and t >= a.n * every + 60 then
				a.ph, a.t0 = "aim", a.t
				a.f = victim(B)
				a.hx = a.f and a.f.x or 0
				setFace(B, "smug", 200)
				say(B, "YOU'VE BEEN REPORTED.", 30)
				B:sfx("warn")
			end
			return false
		end
		local H = TOXIC.hammer
		if a.ph == "aim" then -- THE BAN HAMMER tracks you, then holds still
			local t, track = a.t - a.t0, sp(B, H.track)
			if t < track and a.f and a.f.alive then a.hx += (clamp(a.f.x, -B.half + 40, B.half - 40) - a.hx) * 0.12 end
			table.insert(B.marks, { kind = "ban", x = a.hx, k = math.min(1, t / (track + H.lock)) })
			if t == track then B:sfx("clocktick") end
			if t >= track + H.lock then
				a.ph, a.t0, a.hy = "fall", a.t, -460
				B:sfx("whoosh")
			end
			return false
		end
		if a.ph == "fall" then
			local t = a.t - a.t0
			local k = math.min(1, t / H.fall)
			a.hy = -460 + 460 * k * k
			table.insert(B.marks, { kind = "ban", x = a.hx, k = 1, y = a.hy })
			if k >= 1 and not a.hit then -- SLAM: the hit, shockwaves, TOXIC WASTE
				a.hit = true
				hit(B, B:sid("ban"), a.hx - 52, -70, a.hx + 52, 4, H.hit, { radial = true })
				for _, dir in { -1, 1 } do table.insert(B.toxicWords, { wave = true, x = a.hx, y = -12, dir = dir, id = B:sid("banw"), t = 0 }) end
				local Wt = TOXIC.waste
				for i = 0, Wt.n - 1 do
					local x = a.hx + (i - (Wt.n - 1) / 2) * Wt.gap
					if math.abs(x) < B.half - 20 then table.insert(B.toxicWaste, { x = x, t = 0, id = B:sid("waste") }) end
				end
				impact(B, a.hx, 0)
				if TOXIC.acid > B.flashK then B.flashK, B.flashC = 0.3, TOXIC.acid end
				B:shake(16)
				B:sfx("bighit")
				B:sfx("clang")
				B:say(a.hx, -120, "BANNED", TOXIC.acid)
				a.ending = a.t
			end
			if a.hit then table.insert(B.marks, { kind = "ban", x = a.hx, k = 1, y = 0, stuck = a.t - a.ending }) end
			if a.hit and a.t - a.ending > 40 then
				B.chatWin = nil
				return true
			end
			return false
		end
		return true
	end
	local function stepToxic(B, live)
		local function push(id, x1, y1, x2, y2, h, more)
			if live then hit(B, id, x1, y1, x2, y2, h, more) end
		end
		for _, w in B.toxicWords do
			w.t += 1
			if w.warnLane then
				if w.t > w.warn then w.dead = true end
			elseif w.wave then
				w.x += w.dir * TOXIC.hammer.waveV
				push(w.id, w.x - 14, -30, w.x + 14, 2, TOXIC.hammer.wave, { dirX = w.dir })
				if math.abs(w.x) > B.half + 10 then w.dead = true end
			elseif w.t >= 0 then
				if w.t < 12 then -- (dripping out of the window down to its lane)
					local k = w.t / 12
					w.y += (w.ty - w.y) * 0.3
					w.x += (-w.dir * 360 - w.x) * k * 0.35
				else
					if w.t == 12 then w.x, w.y = -w.dir * 360, w.ty end
					w.x += w.dir * TOXIC.v
					push(w.id, w.x - w.w / 2, w.y - 9, w.x + w.w / 2, w.y + 9, TOXIC.hit, { dirX = w.dir })
					if math.abs(w.x) > 420 and sign(w.x) == w.dir then w.dead = true end
				end
			end
		end
		B.toxicWords = filter(B.toxicWords, function(w) return not w.dead end)
		local Wt = TOXIC.waste
		for _, p in B.toxicWaste do
			p.t += 1
			local onBoard = false
			for _, P in B.floorObj do
				if p.x > P.x1 and p.x < P.x2 then onBoard = true end
			end
			if not onBoard then p.t = Wt.life end -- (its sector was deleted)
			for _, f in B.m.fighters do
				if f.alive and math.abs(f.x - p.x) < Wt.r and f.y > -30 and f.y < 6 then
					f.slow = math.max(f.slow, 4)
					if p.t % Wt.tick == 0 then push(p.id .. "-" .. p.t, f.x - 6, f.y - 30, f.x + 6, f.y, Wt.hit, { dirX = 1 }) end
				end
			end
			if p.t % 9 == 0 and #B.pix < 240 then table.insert(B.pix, { x = p.x + (B:rand() - 0.5) * Wt.r * 1.6, y = -4, vx = 0, vy = -0.6 - B:rand() * 0.8, life = 40, s = 3 + B:rand() * 3, c = p.t % 2 == 1 and TOXIC.slime or TOXIC.acid }) end
		end
		B.toxicWaste = filter(B.toxicWaste, function(p) return p.t < Wt.life end)
	end

	------------------------------------------------------------------------- every frame
	--- Moves every virus thing a frame (live = false: harmless now).
	function K.stepVirus(B, live)
		local over = not live or B.m.over
		-- the downloads: home in, infect on touch (a shield blocks), fizzle out
		for _, p in B.packets do
			p.t += 1
			if over then
				p.dead = true
				continue
			end
			local f = p.f
			if not f or not f.alive or f.state == "respawn" then
				f = victim(B)
				p.f = f
			end
			if f then
				local want, cur = math.atan2(f.y - 24 - p.y, f.x - p.x), math.atan2(p.vy, p.vx)
				local d = want - cur
				d = math.atan2(math.sin(d), math.cos(d))
				local q = cur + clamp(d, -INSTALL.turn, INSTALL.turn)
				local v = INSTALL.v * (B.ph == 3 and 1.2 or 1)
				p.vx, p.vy = math.cos(q) * v, math.sin(q) * v
			end
			p.x += p.vx
			p.y += p.vy
			if p.t > p.life then
				p.dead = true
				B:puff(p.x, p.y, 0xff3a3a, 6)
				continue
			end
			for _, g in B.m.fighters do
				if g.alive and g.state ~= "respawn" and math.abs(g.x - p.x) <= 18 and math.abs(g.y - 24 - p.y) <= 30 then
					if g.state == "shield" then
						p.dead = true
						B:say(g.x, g.y - 70, "BLOCKED", 0xffffff)
						B:sfx("shield")
						break
					end
					if fair(g) then
						p.dead = true
						infect(B, g, p.kind)
						break
					end
				end
			end
		end
		B.packets = filter(B.packets, function(p) return not p.dead end)
		-- the infections: install (shield drains it), then the payload
		for _, I in B.infections do
			local f = I.f
			if over or not f.alive or f.state == "respawn" then
				f.reversed = 0
				I.done = true
				continue
			end
			I.t += 1
			if I.st == "install" then
				if f.state == "shield" then
					I.t -= 1 + INSTALL.clean
					if I.t % 10 == 0 then B:sfx("menu") end
				end
				if I.t <= 0 then
					I.done = true
					B:say(f.x, f.y - 70, "QUARANTINED!", 0x7dffc4)
					K.voice(B, "mistake")
					B:sfx("ding")
					setFace(B, "furious", 50)
				elseif I.t >= I.n then
					payload(B, I, live)
				end
				continue
			end
			local P = PAYLOAD[I.kind]
			if I.kind == "lag" then
				f.slow = math.max(f.slow, 2)
				if I.t % P.every == 0 then
					f.hitstop = math.max(f.hitstop, P.stall)
					B:sfx("buzz")
				end
			end
			if I.t >= (P.frames or 0) then I.done = true end
		end
		B.infections = filter(B.infections, function(I) return not I.done end)
		-- ENCRYPTED fighters: held; mash to crack; time's up = the fist collects
		for _, L in B.locks do
			local f = L.f
			if over or not f.alive or f.state ~= "seized" then
				unlock(B, L)
				continue
			end
			L.t += 1
			f.x, f.y, f.vx, f.vy = L.x, L.y, 0, 0
			local c = f.ctrl
			if c then
				local n = 0
				for _, b in { "jump", "attack", "special", "shield", "grab" } do
					if c:pressed(b) then n += 1 end
				end
				if c:tappedSide() or c:tappedDown() then n += 1 end
				if n > 0 then
					L.cracks += n
					L.shake = 4
					B:sfx("menu")
				end
			end
			if L.shake > 0 then L.shake -= 1 end
			if L.cracks >= RANSOM.cracks then
				unlock(B, L)
				B:say(f.x, f.y - 70, "DECRYPTED!", 0x7dffc4)
				K.voice(B, "mistake")
				B:sfx("ding")
				B:sfx("glass")
				f.invincible = math.max(f.invincible, 30)
				setFace(B, "furious", 60)
			elseif L.t >= sp(B, RANSOM.hold) then
				unlock(B, L)
				L.h.tx, L.h.ty, L.h.k = f.x, f.y - 30, 0.6
				if live then hit(B, B:sid("ransom"), f.x - 30, f.y - 60, f.x + 30, f.y + 4, RANSOM.hit, { dirX = -L.s, radial = true }) end
				B:say(f.x, f.y - 70, "RANSOM PAID", 0xff5a5a)
				B:sfx("bighit")
				B:sfx("ding")
				B:shake(8)
				impact(B, f.x, f.y - 20)
			end
		end
		B.locks = filter(B.locks, function(L) return not L.done end)
		-- the gifts: fall, lie on the board, open when walked into, trojans go off when left
		local function onBoard(x)
			for _, P in B.floorObj do
				if x > P.x1 and x < P.x2 then return true end
			end
			return false
		end
		for _, G in B.gifts do
			G.t += 1
			if over then
				G.dead = true
			elseif G.st == "warn" then
				if G.t >= 30 then G.st = "fall" end
			elseif G.st == "fall" then
				G.y += GIFT.fall
				if G.y >= 0 and onBoard(G.x) then
					G.y, G.st, G.t = 0, "lie", 0
					B:sfx("land")
				end
				if G.y > 300 then G.dead = true end
			elseif not onBoard(G.x) then
				G.st = "fall" -- (its sector was deleted under it)
			else
				for _, f in B.m.fighters do
					if fair(f) and math.abs(f.x - G.x) < GIFT.r + 8 and f.y > -40 and f.y < 8 then
						openGift(B, G, f, live)
						break
					end
				end
				if not G.dead and G.t >= GIFT.life then
					if G.real then
						G.dead = true
						B:say(G.x, -40, "EXPIRED", 0xaaaaaa)
					else
						blowGift(B, G, live)
					end
				end
			end
		end
		B.gifts = filter(B.gifts, function(G) return not G.dead end)
		-- the glitch: counts down; the screen turns back
		local G = B.glitch
		if G then
			G.t += 1
			if G.kind == "dead" and G.t < G.n - 50 and G.t % 4 == 0 then -- dead cells spread out from the seeds
				for _, s in G.seeds do
					local key = s[1] + s[2] * COLS
					if not table.find(G.cells, key) then table.insert(G.cells, key) end
					if B:rand() < 0.55 then
						s[1] = clamp(s[1] + math.floor(B:rand() * 3) - 1, 0, COLS - 1)
						s[2] = clamp(s[2] + math.floor(B:rand() * 3) - 1, 0, ROWS - 1)
					end
				end
				if G.t % 40 == 0 and #G.seeds < 9 then table.insert(G.seeds, { math.floor(B:rand() * COLS), math.floor(B:rand() * ROWS) }) end
			end
			if G.kind == "dead" and G.t >= G.n - 50 then -- repaired, a few cells a frame
				for _ = 1, 6 do
					if #G.cells > 0 then table.remove(G.cells, 1) end
				end
			end
			if G.t % 45 == 0 then B:sfx("glitch") end
			if G.t >= G.n or over or B.cut then endGlitch(B) end
		end
		if over then
			B.toxicWords, B.toxicWaste, B.chatWin = {}, {}, nil
		else
			stepToxic(B, live)
		end
	end
	--- Every virus thing gone (a cutscene, his death): downloads, infections, gifts, the glitch; encrypted fighters let go.
	function K.clearVirus(B)
		for _, L in B.locks do unlock(B, L) end
		for _, I in B.infections do I.f.reversed = 0 end
		B.packets, B.infections, B.locks, B.gifts = {}, {}, {}, {}
		endGlitch(B)
		B.toxicWords, B.toxicWaste, B.chatWin = {}, {}, nil
	end
	--- Players' hits on his virus things: a download is deleted, a gift is deleted (real or not), an insult REPORTED.
	function K.strikeVirus(B, hb)
		for _, w in B.toxicWords do
			if w.text and not w.dead and w.t >= 12 and hb.x1 < w.x + w.w / 2 and hb.x2 > w.x - w.w / 2 and hb.y1 < w.y + 9 and hb.y2 > w.y - 9 then
				w.dead = true
				B:say(w.x, w.y - 16, "REPORTED", 0xffffff)
				B:sfx("menu")
				B:puff(w.x, w.y, TOXIC.acid, 8)
			end
		end
		B.toxicWords = filter(B.toxicWords, function(w) return not w.dead end)
		local r = INSTALL.r
		for _, p in B.packets do
			if not p.dead and hb.x1 < p.x + r and hb.x2 > p.x - r and hb.y1 < p.y + r and hb.y2 > p.y - r then
				p.dead = true
				B:say(p.x, p.y - 20, "DOWNLOAD CANCELLED", 0xffffff)
				B:sfx("menu")
			end
		end
		for _, G in B.gifts do
			if not G.dead and G.st == "lie" and hb.x1 < G.x + GIFT.r and hb.x2 > G.x - GIFT.r and hb.y1 < G.y and hb.y2 > G.y - GIFT.r * 2 then
				G.dead = true
				B:say(G.x, -50, G.real and "DELETED (IT WAS REAL...)" or "VIRUS DELETED", G.real and 0xaaaaaa or 0x7dffc4)
				B:sfx("glass")
				B:puff(G.x, -14, 0xd6161e, 10)
			end
		end
	end

	------------------------------------------------------------------------- the snapshot
	local R = math.round
	local function r2(x) return R(x * 100) / 100 end
	local baseSnap = K.snapExtra
	function K.snapExtra(B, v)
		if baseSnap then baseSnap(B, v) end
		if #B.packets > 0 then
			v.pk = {}
			for _, p in B.packets do table.insert(v.pk, { R(p.x), R(p.y), r2(p.vx), r2(p.vy), p.kind }) end
		end
		if #B.infections > 0 then
			v.inf = {}
			for _, I in B.infections do table.insert(v.inf, { R(I.f.x), R(I.f.y), I.kind, I.st, I.t, I.n, I.f.state == "shield" and 1 or 0 }) end
		end
		if #B.locks > 0 then
			v.lk = {}
			for _, L in B.locks do table.insert(v.lk, { R(L.x), R(L.y), L.t, sp(B, RANSOM.hold), L.cracks, L.shake, L.f.isCpu and 1 or 0 }) end
		end
		if #B.gifts > 0 then
			v.gf = {}
			for _, G in B.gifts do table.insert(v.gf, { R(G.x), R(G.y), G.st, G.t, G.real and 1 or 0, G.name, G.ph }) end
		end
		local G = B.glitch
		if G then
			v.glt = { G.kind, G.t, G.n }
			if G.kind == "tear" then v.tear = math.min(1, G.t / 12, (G.n - G.t) / 20) end
			if G.kind == "dead" then v.cells = G.cells end
			if G.kind == "flip" and G.t < G.n - GLITCH.turn then v.flip = 1 end
		end
		if B.chatWin then
			local C = B.chatWin
			v.chat = { C.x, C.y, C.t, C.lines }
		end
		if #B.toxicWords > 0 then
			v.tw = {}
			for _, w in B.toxicWords do
				if w.warnLane then
					table.insert(v.tw, { "l", w.y, w.dir })
				elseif w.wave then
					table.insert(v.tw, { "w", R(w.x) })
				elseif w.t >= 0 then
					table.insert(v.tw, { "t", R(w.x), R(w.y), w.w, w.dir, w.text })
				end
			end
		end
		if #B.toxicWaste > 0 then
			v.tx = {}
			for _, p in B.toxicWaste do table.insert(v.tx, { R(p.x), p.t }) end
		end
	end
	local baseSnapMark = K.snapMark
	function K.snapMark(list, m)
		if m.kind == "lock" then
			table.insert(list, { "lock", R(m.x), R(m.y), r2(m.k), m.shut and 1 or 0 })
		elseif m.kind == "ban" then
			table.insert(list, { "ban", R(m.x), r2(m.k), m.y and R(m.y) or nil, m.stuck })
		elseif baseSnapMark then
			baseSnapMark(list, m)
		end
	end

	------------------------------------------------------------------------- drawing (client)
	local function tag(g, text, x, y, color, size)
		g:text(x, y, text, { size = size or 6, color = color or 0xffffff, stroke = 0x0b0306, strokeW = 3 })
	end
	--- The ransom reticle and THE BAN HAMMER (marks, over the fighters).
	local baseMark = K.drawMark
	function K.drawMark(g, bs, m)
		local t = bs.v.t
		if m[1] == "lock" then
			local x, y, k, shut = m[2], m[3], m[4], m[5] == 1
			local r = shut and 26 or 30 + (1 - k) * 40
			local a = 0.5 + 0.5 * ((t // 3) % 2)
			g:lineStyle(shut and 4 or 2, 0xffd040, shut and 1 or a)
			g:strokeCircle(x, y, r)
			for i = 0, 3 do
				local q = i * math.pi / 2 + t * 0.05
				g:lineBetween(x + math.cos(q) * (r - 8), y + math.sin(q) * (r - 8), x + math.cos(q) * (r + 8), y + math.sin(q) * (r + 8))
			end
			g:fillStyle(0xffd040, a)
			g:fillRect(x - 7, y - 5, 14, 11)
			local pts = {}
			for i = 0, 8 do
				local q = math.pi + i / 8 * math.pi
				table.insert(pts, { x = x + math.cos(q) * 5, y = y - 5 + math.sin(q) * 5 })
			end
			g:lineStyle(2, 0xffd040, a)
			g:strokePoints(pts, false)
		elseif m[1] == "ban" then
			local x, k, my, stuck = m[2], m[3], m[4], m[5]
			local r = 54 - k * 30
			local a = 0.5 + 0.4 * ((t // 3) % 2)
			if my == nil or my < -10 then
				g:lineStyle(3, TOXIC.acid, a)
				g:strokeEllipse(x, -2, r * 2, r * 0.5)
				g:lineBetween(x, -2, x, -402)
			end
			if my == nil then return end
			local hy = my - 6 + (stuck and math.min(0, -stuck * 0.3) or 0)
			g:fillStyle(0x3a2a1a, 1)
			g:fillRect(x - 7, hy - 190, 14, 150)
			g:fillStyle(0x5a4028, 1)
			g:fillRect(x - 7, hy - 190, 4, 150)
			g:fillStyle(0x1d1c22, 1)
			g:fillRect(x - 56, hy - 54, 112, 54)
			g:fillStyle(0xd6161e, 1)
			g:fillRect(x - 52, hy - 50, 104, 46)
			g:fillStyle(0xd0a03c, 1)
			g:fillRect(x - 56, hy - 54, 112, 6)
			g:fillRect(x - 56, hy - 6, 112, 6)
			g:fillStyle(TOXIC.acid, 0.25)
			g:fillRect(x - 60, hy - 58, 120, 62)
			tag(g, "BAN", x, hy - 28, 0xffffff, 16)
		elseif baseMark then
			baseMark(g, bs, m)
		end
	end
	--- Downloads, install bars, padlocks, gifts, TOXIC CHAT (over the fighters).
	local baseFront = K.drawFrontExtra
	function K.drawFrontExtra(g, bs, part, place)
		if baseFront then baseFront(g, bs, part, place) end
		local v = bs.v
		local t = v.t
		for _, p in v.pk or {} do -- a download: a file icon with a down arrow, trailing bits
			local x, y, vx, vy, P = p[1], p[2], p[3], p[4], PAYLOAD[p[5]]
			g:fillStyle(P.c, 0.25)
			g:fillCircle(x, y, 14 + math.sin(t * 0.3) * 2)
			g:fillStyle(0xd4d2ce, 1)
			g:fillRect(x - 7, y - 9, 14, 18)
			g:fillStyle(0x0b0306, 1)
			g:fillTriangle(x + 2, y - 9, x + 7, y - 9, x + 7, y - 4)
			g:fillStyle(P.c, 1)
			g:fillRect(x - 1, y - 5, 3, 7)
			g:fillTriangle(x - 4, y + 1, x + 5, y + 1, x + 0.5, y + 6)
			for i = 1, 3 do
				g:fillStyle(P.c, 0.5 - i * 0.12)
				g:fillRect(x - vx * i * 4 - 2, y - vy * i * 4 - 2, 4, 4)
			end
		end
		for _, I in v.inf or {} do -- an install bar (or the payload running) over their head
			local P = PAYLOAD[I[3]]
			local x, y = I[1], I[2] - 92
			if I[4] == "install" then
				local k, shield = clamp(I[5] / I[6], 0, 1), I[7] == 1
				g:fillStyle(0x1e1e24, 1)
				g:fillRect(x - 33, y - 13, 66, 24)
				g:fillStyle(0xd4d2ce, 1)
				g:fillRect(x - 32, y - 12, 64, 22)
				g:fillStyle(0xd6161e, 1)
				g:fillRect(x - 31, y - 11, 62, 6)
				g:fillStyle(0x141418, 1)
				g:fillRect(x - 28, y + 2, 56, 6)
				g:fillStyle(shield and 0x7dffc4 or P.c, 1)
				g:fillRect(x - 27, y + 3, 54 * k, 4)
				tag(g, shield and "QUARANTINE..." or ("INSTALLING " .. P.name), x, y - 18, shield and 0x7dffc4 or P.c, 6)
				g:text(x, y - 2, math.floor(k * 100) .. "%", { size = 6, color = 0x141418, stroke = false })
			else
				tag(g, P.name, x, y - 4 + math.sin(t * 0.4) * 2, P.c, 6)
				if I[3] == "reverse" then
					g:lineStyle(2, P.c, 0.8)
					g:lineBetween(x - 22, y + 8, x + 22, y + 8)
					g:fillStyle(P.c, 0.8)
					g:fillTriangle(x - 26, y + 8, x - 20, y + 4, x - 20, y + 12)
					g:fillTriangle(x + 26, y + 8, x + 20, y + 4, x + 20, y + 12)
				end
				if I[3] == "lag" and (t // 6) % 2 == 1 then
					g:lineStyle(2, P.c, 0.9)
					g:strokeCircle(x, y + 10, 7)
					g:lineBetween(x, y + 10, x + math.cos(t * 0.4) * 6, y + 10 + math.sin(t * 0.4) * 6)
				end
			end
		end
		for _, L in v.lk or {} do -- ENCRYPTED: a padlock cage, the timer, the password cracking
			local x = L[1] + (L[6] > 0 and (hash(t) - 0.5) * 4 or 0)
			local y = L[2]
			local k = math.min(1, L[3] / L[4])
			g:fillStyle(0xffd040, 0.12)
			g:fillRect(x - 30, y - 74, 60, 78)
			g:lineStyle(3, 0xffd040, 0.9)
			g:strokeRect(x - 30, y - 74, 60, 78)
			for i = 1, 3 do
				g:lineStyle(2, 0xffd040, 0.5)
				g:lineBetween(x - 30 + i * 15, y - 74, x - 30 + i * 15, y + 4)
			end
			local arc = {}
			for i = 0, 8 do
				local q = math.pi + i / 8 * math.pi
				table.insert(arc, { x = x + math.cos(q) * 11, y = y - 92 + math.sin(q) * 11 })
			end
			g:lineStyle(4, 0xc8c8d0, 1)
			g:strokePoints(arc, false)
			g:fillStyle(0xffd040, 1)
			g:fillRect(x - 15, y - 94, 30, 22)
			g:fillStyle(0x0b0306, 1)
			g:fillCircle(x, y - 86, 3)
			g:fillRect(x - 1, y - 86, 3, 8)
			g:fillStyle(0x141418, 1)
			g:fillRect(x - 30, y + 8, 60, 5)
			g:fillStyle(0xff3a3a, 1)
			g:fillRect(x - 29, y + 9, 58 * (1 - k), 3)
			local pw = string.sub("X7#Q9!K2@", 1, RANSOM.cracks)
			local n = math.min(#pw, L[5])
			tag(g, string.sub(pw, 1, n) .. string.rep("*", #pw - n), x, y + 22, 0xffd040, 7)
			tag(g, L[7] == 1 and "ENCRYPTED" or "MASH!", x, y - 108, 0xffffff, 7)
		end
		for _, G in v.gf or {} do -- the gifts: a shadow while they warn, a present, its name
			local x, y, st, gt, real, name, ph = G[1], G[2], G[3], G[4], G[5] == 1, G[6], G[7]
			local r = GIFT.r
			if st == "warn" then
				if gt > 0 then
					g:fillStyle(0xffd040, 0.25 + 0.2 * ((t // 4) % 2))
					g:fillRect(x - r, -5, r * 2, 5)
				end
			else
				local tell = not real and (t + ph) % GIFT.tell < 5
				local warn = not real and st == "lie" and gt > GIFT.life - 90 and (t // 4) % 2 == 1
				g:fillStyle(0x0b0306, 1)
				g:fillRect(x - r - 1, y - r * 2 - 1, r * 2 + 2, r * 2 + 2)
				g:fillStyle(warn and 0xff3a3a or 0x2a7ad0, 1)
				g:fillRect(x - r, y - r * 2, r * 2, r * 2)
				g:fillStyle(0xffd040, 1)
				g:fillRect(x - 3, y - r * 2, 6, r * 2)
				g:fillRect(x - r, y - r - 3, r * 2, 6)
				g:fillCircle(x - 6, y - r * 2 - 4, 5)
				g:fillCircle(x + 6, y - r * 2 - 4, 5)
				if tell then
					g:fillStyle(0xffffff, 1)
					g:fillCircle(x, y - r - 2, 6)
					g:fillStyle(0x0b0306, 1)
					g:fillCircle(x - 2, y - r - 3, 1.5)
					g:fillCircle(x + 2, y - r - 3, 1.5)
				end
				if st == "lie" then tag(g, name, x, y - r * 2 - 18, tell and 0xff3a3a or 0xffffff, 6) end
			end
		end
		-- TOXIC CHAT: the window, lane warnings, the insults, the shockwaves, the puddles
		local C = v.chat
		if C then
			local k = math.min(1, C[3] / 10)
			local w, h = 150 * k, 104 * k
			local x, y = C[1] - w / 2, C[2] - h / 2
			g:fillStyle(0x000000, 0.4)
			g:fillRect(x + 5, y + 5, w, h)
			g:fillStyle(0x1e1e24, 1)
			g:fillRect(x - 1, y - 1, w + 2, h + 2)
			g:fillStyle(0x14101a, 1)
			g:fillRect(x, y, w, h)
			g:fillStyle(0xd6161e, 1)
			g:fillRect(x + 2, y + 2, w - 4, 10)
			g:fillStyle(TOXIC.acid, 0.85)
			for i = 0, 5 do
				local dx, len = x + 10 + i * 24, 6 + ((C[3] * 0.6 + i * 13) % 26)
				g:fillRect(dx, y + h, 4, len)
				g:fillCircle(dx + 2, y + h + len, 3)
			end
			if k >= 1 then
				tag(g, "LIVE CHAT - 9,999 WATCHING", C[1], y + 7, 0xffffff, 5)
				for i, ln in C[4] do tag(g, ((i - 1) % 3 == 1 and "chat: " or "WIPERWARE: ") .. ln, C[1], y + 22 + (i - 1) * 13, (i - 1) % 3 == 1 and TOXIC.acid or 0xff5a5a, 6) end
			end
		end
		for _, w in v.tw or {} do
			if w[1] == "l" then
				local a = 0.35 + 0.4 * ((t // 4) % 2)
				g:lineStyle(2, TOXIC.acid, a)
				local x = -360
				while x < 360 do
					g:lineBetween(x, w[2], x + 13, w[2])
					x += 26
				end
				g:fillStyle(TOXIC.acid, a)
				local ex = w[3] > 0 and -340 or 340
				g:fillTriangle(ex, w[2] - 8, ex, w[2] + 8, ex + w[3] * 14, w[2])
			elseif w[1] == "w" then
				g:fillStyle(TOXIC.acid, 0.8)
				g:fillTriangle(w[2] - 14, 0, w[2] + 14, 0, w[2], -30)
			else
				local x, y, ww, dir, text = w[2], w[3], w[4], w[5], w[6]
				g:fillStyle(TOXIC.slime, 0.55)
				g:fillRect(x - ww / 2 - 3, y - 10, ww + 6, 20)
				g:lineStyle(2, TOXIC.acid, 0.9)
				g:strokeRect(x - ww / 2 - 3, y - 10, ww + 6, 20)
				g:fillStyle(TOXIC.acid, 0.4)
				g:fillRect(x - dir * (ww / 2 + 14), y - 3, 12, 6)
				tag(g, text, x, y, TOXIC.acid, 8)
			end
		end
		local Wt = TOXIC.waste
		for _, p in v.tx or {} do -- TOXIC WASTE: a bubbling puddle
			local x, pt = p[1], p[2]
			local a = math.min(1, pt / 10, (Wt.life - pt) / 30)
			g:fillStyle(TOXIC.slime, 0.7 * a)
			g:fillEllipse(x, -1, Wt.r * 2, 12)
			g:fillStyle(TOXIC.acid, 0.6 * a)
			g:fillEllipse(x, -3, Wt.r * 1.5, 6)
			for i = 0, 2 do
				local bx, r = x + math.sin(pt * 0.07 + i * 2) * Wt.r * 0.6, 2 + ((pt + i * 11) % 20) / 6
				g:lineStyle(1, TOXIC.acid, a)
				g:strokeCircle(bx, -6 - ((pt + i * 9) % 20) * 0.4, r)
			end
		end
	end
	--- THE GLITCH on the screen: torn bands, a rolling bar / dead cells / the white flash as it starts.
	local baseScreen = K.drawScreenExtra
	function K.drawScreenExtra(g, bs, viewOf)
		if baseScreen then baseScreen(g, bs, viewOf) end
		local v = bs.v
		local G = v.glt
		if not G then return end
		local kind, gt, n = G[1], G[2], G[3]
		local t = v.t
		local k = clamp(math.min(1, gt / 12, (n - gt) / 20), 0, 1)
		if kind == "tear" or kind == "flip" then
			for i = 0, 8 do
				local y, h = hash(t + i) * 360, 2 + hash(t * 2 + i) * (kind == "tear" and 16 or 6)
				g:fillStyle(({ 0xff2a2a, 0x30e0ff, 0x000000, 0xffffff })[i % 4 + 1], (0.2 + hash(t * 3 + i) * 0.3) * k)
				g:fillRect(hash(t * 5 + i) * 30 - 15, y, 640, h)
			end
			local ry = (gt * 4) % 420 - 30
			g:fillStyle(0xffffff, 0.07 * k)
			g:fillRect(0, ry, 640, 30)
		end
		if kind == "dead" then
			local Cc = GLITCH.cell
			for _, key in v.cells or {} do
				local cx, cy = key % COLS, key // COLS
				g:fillStyle(0x000000, hash(t + key) < 0.04 and 0.6 or 1)
				g:fillRect(cx * Cc, cy * Cc, Cc, Cc)
				if (cx * 7 + cy * 3) % 5 == 0 then
					g:fillStyle(({ 0xff0000, 0x00ff00, 0x0040ff })[(cx + cy) % 3 + 1], 1)
					g:fillRect(cx * Cc + (cx * 11) % Cc, cy * Cc + (cy * 7) % Cc, 2, 2)
				end
			end
		end
		if gt < 14 then
			g:fillStyle(0xffffff, 0.25 * (1 - gt / 14))
			g:fillRect(0, 0, 640, 360)
		end
	end
end

return V
