-- WIPERWARE - DECAY MODE (his true final form) and THE FINAL KILL - port of src/stage/wiperwareDecay.js and
-- wiperwareKill.js (sim and drawing; attached onto the Wiperware module by `attach(K)`).
-- In FULL SYSTEM WIPE, at DECAY.at health (or if he's "killed" before it), he doesn't die: THE TOPPLE - his screen falls
-- over and goes dark, THE LOST FILES (every file anyone ever deleted, come back wrong) pour out of the sky into his
-- screen (RECEIVING LOST FILES...), black, a heartbeat - DECAY.SYS - and he's DECAY MODE (body_decay, the dk_* faces,
-- his health partly back, the wipe gone, the rotted void). His attacks: THE HOLLOW CHOIR (a shrinking ring of lost files
-- with one gap, dives, then THE SCREAM's pillars), THE HEAD SMASH (he smashes his own screen; ghosts burst out of the
-- cracks and charge) and THE DRAGON NEST (his loose eye bounces round his emptied screen; every bounce lets a malware
-- dragon out). Lost files orbit his head; blood runs off his screen; now and then THE SMILE / THE WATCHER, subliminal frames.
-- THE FINAL KILL: the last player standing, on their last life, about to be KO'd - his cursor catches them at the edge,
-- drags them to the middle of SECTOR ZERO, he taunts them (Mason's kill_1 clip), and claps them into pixels. DELETED.

local D = {}

-- DECAY MODE: it starts at this much health; his health after the reboot; his board's tint; the lost files orbiting him;
-- blood dripping off his screen every `drip` frames; odd faces (every n frames at m, for k); subliminal frames (every n at m, k long)
local DECAY = { at = 0.1, hp = 0.4, tint = 0xff8080, orbit = 5, orbitR = { 92, 40 }, drip = 7, odd = { 300, 150, 90 }, sub = { 420, 77, 4 } }
-- THE CUTSCENE (frames)
local DCUT = { n = 1000, topple = 50, thud = 112, dark = 140, sky = 170, come = { 200, 600 }, files = 340, wide = { 70, 70 }, wideZoom = 0.42, black = 630, boot = 670, right = 720, flash = 760, l1 = 790, l2 = 870, l3 = 940 }
local SMASH = { n = 3, wind = 20, slam = 8, rest = 14, wave = { 7, { 60, 4.6, 0.5 } }, waveV = 6.5, ghosts = { 8, 10, 12 }, hover = 54, aim = 26, v = 12.5, pair = 2, every = 20, hit = { 10, { 55, 5.4, 0.7 } } }
local DRAGON = { eye = 0.017, eyeUp = 0.0012, n = { 4, 5, 6 }, segs = 12, gap = 4, out = 34, hunt = 90, v = 6.2, turn = 0.07, aim = 18, strike = 11.5, eyeK = 0.42,
	hit = { 11, { 55, 5.6, 0.75 } }, names = { "龍.EXE", "ウイルス", "マルウェア", "削除", "呪.EXE", "竜.SYS" } }
local CHOIR = {
	n = { 12, 14, 16 }, out = 56, ring = { r0 = 260, r1 = 38, t = 190, gap = 1.05, spin = 0.011 }, loose = 150,
	dive = { aim = 30, v = 13, every = 16 }, scream = { warn = 64, live = 28 },
	hit = { 9, { 50, 5, 0.6 } }, diveHit = { 11, { 60, 5.5, 0.7 } }, pillar = { 15, { 88, 6.6, 0.9 } },
}
-- THE FINAL KILL (frames): the cursor reaches you, CLICK, the drag, the drop; the taunt (Mason's kill_1: its mouth track),
-- then the clap; where you're dragged to
local KILL = { reach = 34, drag = { 44, 118 }, drop = 118, taunt = 150, gap = 24, spread = 0, wind = 46, clap = 64, hit = 70, laugh = 116, ending = 176, centre = { x = 0, y = -118 } }
local KILL_MOUTH = "1111122222222221111221122211222222222111110111222222211111111111011111110110012111222221"
local KILL_LEN = math.ceil(#KILL_MOUTH * 60 / 20)

local function lerp(a, b, k) return a + (b - a) * k end
local function clamp(v, a, b) return math.max(a, math.min(b, v)) end
local function hypot(x, y) return math.sqrt(x * x + y * y) end
local function sign(v) return v > 0 and 1 or (v < 0 and -1 or 0) end
local function ease3(q) return 1 - (1 - clamp(q, 0, 1)) ^ 3 end
local function easeIO(q)
	q = clamp(q, 0, 1)
	return q < 0.5 and 4 * q * q * q or 1 - (-2 * q + 2) ^ 3 / 2
end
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

function D.attach(K)
	local sp, victim, say, play, screenAt = K.sp, K.victim, K.say, K.play, K.screenAt
	local WF = K.C.WF
	local function hit(B, id, x1, y1, x2, y2, h, more) B:bhit(id, x1, y1, x2, y2, h[1], h[2], more) end
	local function setFace(B, f, hold) B.face, B.faceT = f, hold or 60 end
	local function flash(B, c, k)
		if k > B.flashK then B.flashK, B.flashC = k, c end
	end
	local function aimHand(h, x, y, rot, kind, k)
		h.busy, h.tx, h.ty, h.trot, h.kind, h.k = true, x, y, rot, kind, k or 0.16
	end
	local function pixel(B, x, y, vx, vy, life, s, c, g)
		if #B.pix < 240 then table.insert(B.pix, { x = x, y = y, vx = vx, vy = vy, life = life, s = s, c = c, g = g }) end
	end
	local function impact(B, x, y)
		B:puff(x, y - 4, 0xff4040, 10)
		B:puff(x, y - 4, 0xd0a03c, 6)
	end
	local function restFace(B)
		if B.dying == 0 and B.hp < B.max * 0.1 then return "fear" end
		return B.ph == 4 and "dk_idle" or (B.ph == 3 and "laughing" or (B.ph == 2 and "furious" or "skull"))
	end
	--- A point on his screen (u, v 0..1 from its top-left), in the world.
	local function onScreen(B, u, v)
		local P = screenAt(B).pts
		return { x = lerp(lerp(P[1].x, P[2].x, u), lerp(P[4].x, P[3].x, u), v), y = lerp(lerp(P[1].y, P[2].y, u), lerp(P[4].y, P[3].y, u), v) }
	end
	--- Poses him on a frame of one of his animations by hand (the smash is faster than the renders' own timing).
	local function poseAt(B, name, k)
		local A = WF["body_" .. K.bodyKey(B)].anims
		local L = A[name] or A.idle
		B.an = { name = A[name] and name or "idle", f = clamp(math.round(k * (#L - 1)), 0, #L - 1), tick = 0, hold = true }
	end

	local baseInit = K.init
	function K.init(B)
		B.souls, B.choir, B.smash, B.nest, B.crackK, B.soulsIn, B.soulsOut, B.inT = {}, nil, nil, nil, 0, 0, 0, 0
		B.kill, B.choirSaid, B.smashSaid, B.nestSaid = nil, false, false, false
		baseInit(B)
	end

	------------------------------------------------------------------------- getting there
	--- DECAY MODE's end state: phase 4, the new body and void, his health partly back, the wipe and its damage gone.
	local function decayNow(B)
		B.ph, B.decayed, B.decaying, B.open, B.set, B.decayK = 4, true, false, true, "decay", 1
		B.wipe, B.dels, B.half = nil, {}, 280
		K.rebuildFloor(B)
		B.hp = math.max(B.hp, math.round(B.max * DECAY.hp))
		B.chip = B.hp
		B.heartTint, B.orbGone, B.orb.tx, B.souls = 0xff5050, false, nil, {}
		for _, h in B.hands do h.busy, h.gone = false, false end
		B.face, B.faceLock, B.glitchK, B.blackout = restFace(B), nil, 0, 0
		play(B, "idle")
	end
	--- DECAY MODE begins: the cutscene.
	local function startDecay(B)
		B.decaying = true
		K.startCut(B, "decay", DCUT.n, function() decayNow(B) end)
	end
	--- He can't die before DECAY MODE: health that would kill him stops at 1 and DECAY MODE begins instead.
	function K.preventDeath(B)
		if not B.decayed and not B.decaying then
			B.hp, B.dying = 1, 0
			startDecay(B)
			return true
		end
		return false
	end
	function K.checkDecay(B)
		if B.ph == 3 and B.hp <= B.max * DECAY.at and not B.atk and not B.cut and not B.decaying then startDecay(B) end
	end
	--- DECAY MODE's every frame: blood running off the bottom of his screen; THE SMILE / THE WATCHER; a SUBLIMINAL frame.
	function K.bleedDrip(B)
		if not B.decayed or B.dying > 0 or B.cut then return end
		if B.wt % DECAY.odd[1] == DECAY.odd[2] and B.faceT == 0 then setFace(B, B:rand() < 0.5 and "dk_smile" or "dk_watch", DECAY.odd[3]) end
		if B.wt % DECAY.sub[1] == DECAY.sub[2] then
			B.subT, B.subFace = DECAY.sub[3], nil
			B:sfx("glitch")
		end
		if B.shown < 0.5 or B.wt % DECAY.drip ~= 0 then return end
		local P = screenAt(B).pts
		local c, d = P[3], P[4]
		local u = B:rand() < 0.5 and 0.31 or 0.69
		pixel(B, lerp(d.x, c.x, u) + (B:rand() - 0.5) * 6, lerp(d.y, c.y, u) + 2, (B:rand() - 0.5) * 0.3, 0.4, 70, 2 + B:rand() * 2, B:rand() < 0.6 and 0x9a0612 or 0xdc1824, 0.16)
	end

	--- DECAY MODE's cutscene: FATAL EXCEPTION. - THE TOPPLE - the dark (a test card) - THE LOST FILES pour in - black, a
	--- heartbeat - DECAY.SYS - it rights itself - the flash - EVERY FILE YOU EVER DELETED... / THEY REMEMBER YOU. / DECAY MODE: ONLINE.
	function K.cut_decay(B, C, t, once)
		local s = screenAt(B)
		local w0, w1 = DCUT.come[1] + DCUT.wide[1], DCUT.come[2] - DCUT.wide[2]
		local Wy, Wz = -250, DCUT.wideZoom
		local x, y, z
		if t < DCUT.dark then
			x, y, z = s.x, s.y + 20, 1.9
		elseif t < DCUT.come[1] then
			x, y, z = 0, -330, 0.72
		elseif t < w0 then
			local k = ease3((t - DCUT.come[1]) / DCUT.wide[1])
			x, y, z = 0, lerp(-330, Wy, k), lerp(0.72, Wz, k)
		elseif t < w1 then
			x, y, z = math.sin(t * 0.01) * 30, Wy + math.sin(t * 0.013) * 12, Wz + (t - w0) * 0.0002
		elseif t < DCUT.black then
			local k = ease3((t - w1) / (DCUT.black - w1))
			x, y, z = lerp(0, s.x, k), lerp(Wy, s.y + 10, k), lerp(Wz, 1.7, k)
		elseif t < DCUT.l1 then
			x, y, z = s.x, s.y + 30, 1.7
		else
			x, y, z = 0, -150, 1.05
		end
		B.camShot = { x = x, y = y, z = z }
		once(C, "fatal", 1, function()
			B.face, B.glitchK = "corrupted", 1
			say(B, "FATAL EXCEPTION.", 30)
			B:sfx("glitch")
			B:sfx("bighit")
			B:shake(10)
		end)
		once(C, "topple", DCUT.topple, function()
			B.glitchK, B.face, B.set = 0, "blank", "topple"
			play(B, "topple", { hold = true })
			B:sfx("servo")
			B:sfx("buzz")
			for _, h in B.hands do aimHand(h, h.s * 210, -34, math.pi / 2 + h.s * 0.4, "open", 0.05) end
			B.orb.tx, B.orb.ty, B.orb.k = 130, -16, 0.05
		end)
		once(C, "thud", DCUT.thud, function()
			B.face, B.beatV = "flatline", 0.2
			B:sfx("bighit")
			B:sfx("clang")
			B:shake(14)
			impact(B, s.x, s.y + 30)
		end)
		once(C, "dark", DCUT.dark, function()
			B.face = "blank"
			B:sfx("buzz")
		end)
		once(C, "come", DCUT.come[1], function()
			B.bigBar = { text = "RECEIVING LOST FILES...", t = 0, n = DCUT.black - DCUT.come[1] }
			B.soulsIn, B.soulsOut = 0, 0
			B:sfx("dialup")
		end)
		if t >= DCUT.come[1] and t < DCUT.come[2] then -- HUNDREDS of lost files come down out of the sky
			local want = math.floor(DCUT.files * math.min(1, ((t - DCUT.come[1]) / (DCUT.come[2] - DCUT.come[1] - 110)) ^ 0.6))
			while B.soulsOut < want do
				local i = B.soulsOut
				B.soulsOut += 1
				local sx = (B:rand() - 0.5) * 2200
				table.insert(B.souls, { i = i, x = sx, y = -760 - B:rand() * 380, vx = -sign(sx) * (1 + B:rand() * 3), vy = 2 + B:rand() * 2, kind = math.floor(B:rand() * 4), t = 0, st = "fall", spin = B:rand() < 0.5 and -1 or 1, lite = i % 4 ~= 0, sc = 0.8 + B:rand() * 0.6, d = 999 })
			end
			if t % 9 == 0 then B:sfx("whoosh") end
			if t % 30 == 0 then B:sfx("laugh") end
		end
		if B.bigBar and t < DCUT.black then B.bigBar.text = "RECEIVING LOST FILES... " .. B.soulsIn end
		for _, q in B.souls do -- ...swirling in toward his screen
			if q.st == "fall" then
				q.t += 1
				local dx, dy = s.x - q.x, s.y - q.y
				local d = hypot(dx, dy)
				if d == 0 then d = 1 end
				local v = math.min(17, 4 + q.t * 0.09)
				q.d = d
				local ux, uy = dx / d, dy / d
				local sw = math.min(1, d / 260) * 0.9
				q.vx = lerp(q.vx, (ux - uy * sw * q.spin) * v, 0.08)
				q.vy = lerp(q.vy, (uy + ux * sw * q.spin) * v, 0.08)
				q.x += q.vx
				q.y += q.vy
				if d < 16 + v then
					q.st = "in"
					B.soulsIn += 1
					B.glitchK, B.inT = 0.6, 6
					B.face = ({ "corrupted", "blank", "flatline" })[math.floor(B:rand() * 3) + 1]
					if B.soulsIn % 3 == 0 then B:sfx("glitch") end
					if B.soulsIn % 5 == 0 then B:shake(3) end
				end
			end
		end
		B.souls = filter(B.souls, function(q) return q.st ~= "in" end)
		if B.inT > 0 then
			B.inT -= 1
			if B.inT == 0 then B.glitchK, B.face = 0, "blank" end
		end
		once(C, "black", DCUT.black, function()
			B.souls, B.bigBar, B.soulsIn = {}, nil, 0
			B.blackout = DCUT.boot - DCUT.black
			B:sfx("bighit")
		end)
		if B.blackout > 0 then B.blackout -= 1 end
		if t > DCUT.black and t < DCUT.boot and (t - DCUT.black) % 24 == 0 then B:sfx("bighit") end -- (a heartbeat in the dark)
		once(C, "boot", DCUT.boot, function()
			B.decayed, B.face = true, "dk_boot"
			B:sfx("ding")
		end)
		once(C, "right", DCUT.right, function()
			play(B, "topple", { rev = true })
			B:sfx("servo")
		end)
		once(C, "flash", DCUT.flash, function()
			decayNow(B)
			B.ph = 4
			flash(B, 0xffffff, 1)
			play(B, "roar", { hold = true })
			B.face = "dk_scream"
			B:sfx("roar")
			B:sfx("bighit")
			B:sfx("glitch")
			B:shake(18)
			for i = 0, 17 do
				local q = i / 18 * math.pi * 2
				table.insert(B.souls, { x = s.x, y = s.y, vx = math.cos(q) * 6, vy = math.sin(q) * 6, kind = i % 4, t = 0, st = "burst" })
			end
		end)
		for _, q in B.souls do
			if q.st == "burst" then
				q.t += 1
				q.x += q.vx
				q.y += q.vy
				q.vx *= 0.97
				q.vy *= 0.97
				if q.t > 70 then q.st = "in" end
			end
		end
		if t >= DCUT.flash then B.decayK = math.max(B.decayK or 0, math.min(1, (t - DCUT.flash) / 20)) end
		once(C, "l1", DCUT.l1, function()
			B.face = "dk_talk1"
			say(B, "EVERY FILE YOU EVER DELETED... ENDED UP HERE.", 30)
		end)
		once(C, "l2", DCUT.l2, function()
			B.face = "dk_idle"
			play(B, "idle")
			say(B, "THEY REMEMBER YOU.", 30)
		end)
		once(C, "l3", DCUT.l3, function()
			B.face = "dk_laugh"
			play(B, "roar", { hold = true })
			say(B, "DECAY MODE: ONLINE.", 40)
			B:sfx("laugh")
			B:shake(10)
		end)
	end

	------------------------------------------------------------------------- THE HOLLOW CHOIR
	--- Where soul `i` of `n` sits on the ring (the gap left empty).
	local function ringAt(a, i, n, r)
		local q = a.gapA + CHOIR.ring.gap / 2 + i * (math.pi * 2 - CHOIR.ring.gap) / math.max(1, n - 1)
		return { x = a.cx + math.cos(q) * r, y = a.cy + math.sin(q) * r }
	end
	--- A wave of THE SCREAM: two of the board's quarters marked (they'll burst), the other two safe.
	local function startScream(B, a)
		local q = (B.half * 2) / 4
		local which = (a.first + a.wave) % 2
		a.lanes = {}
		for i = 0, 3 do
			if i % 2 == which then table.insert(a.lanes, { -B.half + i * q, -B.half + (i + 1) * q }) end
		end
		a.w0 = a.t
		setFace(B, "dk_scream", 99999)
		play(B, "roar", { hold = true })
		B:sfx("buzz")
	end
	--- THE HOLLOW CHOIR: the lost files burst out of his screen and take their places in a ring round you.
	function K.start_choir(B, a)
		local f = victim(B)
		local n = CHOIR.n[clamp(B.tier or 1, 1, 3)]
		local s = screenAt(B)
		a.cx, a.cy, a.ph, a.t0, a.gapA = f and f.x or 0, (f and f.y or 0) - 30, "out", 0, B:rand() * math.pi * 2
		a.souls = {}
		for i = 0, n - 1 do
			local q = B:rand() * math.pi * 2
			table.insert(a.souls, { i = i, x = s.x, y = s.y, vx = math.cos(q) * 7, vy = math.sin(q) * 7 - 2, kind = i % 4, st = "ring", id = B:sid("choir") })
		end
		B.choir = a
		play(B, "roar", { hold = true })
		setFace(B, "dk_scream", 99999)
		B.glitchK = 0.5
		B:sfx("roar")
		B:sfx("glitch")
		B:shake(10)
		flash(B, 0xff2020, 0.25)
		if not B.choirSaid then
			B.choirSaid = true
			say(B, "SING FOR THEM.", 40)
		end
	end
	function K.atk_choir(B, a)
		local t, n = a.t - a.t0, #a.souls
		if a.ph == "out" then -- flying out to their places on the ring
			local k = math.min(1, t / CHOIR.out)
			for _, q in a.souls do
				local p = ringAt(a, q.i, n, CHOIR.ring.r0)
				q.x = lerp(q.x + q.vx, p.x, 0.05 + k * 0.25)
				q.y = lerp(q.y + q.vy, p.y, 0.05 + k * 0.25)
				q.vx *= 0.92
				q.vy *= 0.92
			end
			if t >= sp(B, CHOIR.out) then
				a.ph, a.t0 = "ring", a.t
				B.glitchK = 0
				B:sfx("rumble")
			end
			return false
		end
		if a.ph == "ring" then -- closing in, turning, one gap
			local k = t / sp(B, CHOIR.ring.t)
			local r = lerp(CHOIR.ring.r0, CHOIR.ring.r1, math.min(1, k) ^ 1.4)
			a.gapA += CHOIR.ring.spin
			a.r = r
			for _, q in a.souls do
				local p = ringAt(a, q.i, n, r)
				q.x, q.y = p.x, p.y
				hit(B, q.id, q.x - 13, q.y - 14, q.x + 13, q.y + 14, CHOIR.hit)
			end
			if t % 20 == 0 then B:sfx("whoosh") end
			if k >= 1 then
				a.ph, a.t0, a.next = "loose", a.t, 0
				B:sfx("laugh")
				setFace(B, "dk_laugh", 99999)
			end
			return false
		end
		if a.ph == "loose" then -- loosening into an orbit, then diving one by one
			local dv = CHOIR.dive
			a.gapA += 0.02
			for _, q in a.souls do
				if q.st == "ring" then
					local p = ringAt(a, q.i, n, lerp(a.r, CHOIR.loose, math.min(1, t / 40)))
					q.x, q.y = lerp(q.x, p.x, 0.15), lerp(q.y, p.y, 0.15)
				elseif q.st == "aim" then
					if q.f and q.f.alive then q.tx, q.ty = q.f.x, q.f.y - 26 end
					q.k = (a.t - q.t0) / sp(B, dv.aim)
					if q.k >= 1 then
						local dx, dy = q.tx - q.x, q.ty - q.y
						local d = hypot(dx, dy)
						if d == 0 then d = 1 end
						q.vx, q.vy, q.st, q.id = dx / d * dv.v, dy / d * dv.v, "dive", B:sid("cdive")
						B:sfx("whoosh")
						B:sfx("glitch")
					end
				elseif q.st == "dive" then
					q.x += q.vx
					q.y += q.vy
					hit(B, q.id, q.x - 14, q.y - 15, q.x + 14, q.y + 15, CHOIR.diveHit)
					if math.abs(q.x) > 720 or q.y > 240 or q.y < -760 then q.st = "gone" end
				end
			end
			if t > 40 and t >= (a.next or 0) then
				for _, q in a.souls do
					if q.st == "ring" then
						q.st, q.t0 = "aim", a.t
						q.f = victim(B)
						q.tx, q.ty = q.f and q.f.x or 0, q.f and q.f.y - 26 or -30
						a.next = t + sp(B, dv.every)
						break
					end
				end
			end
			local all = true
			for _, q in a.souls do
				if q.st ~= "gone" then all = false end
			end
			if all then
				a.ph, a.t0, a.wave = "scream", a.t, 0
				a.first = B:rand() < 0.5 and 0 or 1
				startScream(B, a)
			end
			return false
		end
		if a.ph == "scream" then -- pillars out of half the board, then the other half
			local S = CHOIR.scream
			local warn, live, w = sp(B, S.warn), S.live, a.t - a.w0
			if w == warn then
				B:sfx("roar")
				B:sfx("bighit")
				B:sfx("glitch")
				B:shake(14)
				flash(B, 0xff2020, 0.35)
				B.glitchK = 1
				a.pid = B:sid("pillar")
			end
			if w >= warn and w < warn + live then
				for _, L in a.lanes do hit(B, a.pid, L[1], -430, L[2], 6, CHOIR.pillar) end
			end
			if w == warn + live then
				B.glitchK = 0
				a.wave += 1
				if a.wave < 2 then
					startScream(B, a)
				else
					a.ph, a.t0 = "end", a.t
					setFace(B, "dk_laugh", 60)
					play(B, "roar", { rev = true })
				end
			end
			return false
		end
		if t > 40 then
			B.choir = nil
			setFace(B, restFace(B), 1)
			return true
		end
		return false
	end

	------------------------------------------------------------------------- THE HEAD SMASH
	--- THE HEAD SMASH: he smashes his own screen three times (shockwaves), the glass cracks and bleeds; ghosts burst out and charge.
	function K.start_smash(B, a)
		a.ph, a.k, a.t0 = "wind", 0, 0
		B.smash, B.crackK = a, 0
		setFace(B, "dk_rage", 99999)
		if not B.smashSaid then
			B.smashSaid = true
			say(B, "GET. OUT. OF. MY. HEAD.", 30)
		end
	end
	function K.atk_smash(B, a)
		local t, s = a.t - a.t0, screenAt(B)
		if a.ph == "wind" then -- head thrown back, fists drawn back by his screen
			poseAt(B, "roar", t / sp(B, SMASH.wind))
			for _, h in B.hands do aimHand(h, s.x + h.s * 120, s.y - 30, math.atan2(0, -h.s), "fist", 0.25) end
			if t == 1 then B:sfx("servo") end
			if t >= sp(B, SMASH.wind) then
				a.ph, a.t0 = "slam", a.t
				B:sfx("whoosh")
			end
			return false
		end
		if a.ph == "slam" then -- face first, fists into the sides of the screen
			poseAt(B, "lean", t / SMASH.slam)
			for _, h in B.hands do aimHand(h, s.x + h.s * 54, s.y, math.atan2(0, -h.s), "fist", 0.6) end
			if t >= SMASH.slam then
				a.k += 1
				B.crackK, a.ph, a.t0 = a.k, "rest", a.t
				B:sfx("bighit")
				B:sfx("glass")
				B:sfx("clang")
				B:shake(12 + a.k * 3)
				flash(B, 0xffffff, 0.25 + a.k * 0.1)
				setFace(B, "dk_hurt", SMASH.rest + 6)
				B.glitchK = 1
				for i = 0, 25 do
					local q, v = B:rand() * math.pi * 2, 1 + B:rand() * 5
					pixel(B, s.x, s.y, math.cos(q) * v, math.sin(q) * v - 1.5, 50 + B:rand() * 30, 2 + B:rand() * 3, ({ 0x9a0612, 0xdc1824, 0xff7a6a, 0xff2a2a })[i % 4 + 1], 0.2)
				end
				local x = clamp(s.x, -B.half + 20, B.half - 20)
				impact(B, x, 0)
				for _, d in { -1, 1 } do table.insert(B.waves, { x = x, dir = d, id = B:sid("sw"), v = SMASH.waveV }) end
			end
			return false
		end
		if a.ph == "rest" then
			if t == 6 then B.glitchK = 0 end
			if t >= sp(B, SMASH.rest) then
				if a.k < SMASH.n then
					a.ph, a.t0 = "wind", a.t
					setFace(B, "dk_rage", 99999)
				else -- the ghosts burst out of the cracks
					local n = SMASH.ghosts[clamp(B.tier or 1, 1, 3)]
					a.ghosts = {}
					for i = 0, n - 1 do
						local q = -math.pi * (0.1 + 0.8 * i / math.max(1, n - 1))
						table.insert(a.ghosts, { i = i, kind = i % 4, x = s.x, y = s.y, vx = math.cos(q) * 9, vy = math.sin(q) * 9, hx = -250 + 500 * i / math.max(1, n - 1), hy = -250 - 40 * math.sin(i / math.max(1, n - 1) * math.pi), st = "hover" })
					end
					a.ph, a.t0 = "hover", a.t
					play(B, "roar", { hold = true })
					setFace(B, "dk_scream", 99999)
					flash(B, 0xff2020, 0.4)
					B:sfx("roar")
					B:sfx("glitch")
					B:sfx("bighit")
					B:shake(16)
					for _, h in B.hands do h.busy = false end
				end
			end
			return false
		end
		if a.ph == "hover" or a.ph == "charge" then
			for _, q in a.ghosts do
				if q.st == "hover" then
					q.x = lerp(q.x + q.vx, q.hx + math.sin(B.wt * 0.07 + q.i) * 8, 0.08)
					q.y = lerp(q.y + q.vy, q.hy + math.cos(B.wt * 0.09 + q.i) * 8, 0.08)
					q.vx *= 0.9
					q.vy *= 0.9
				elseif q.st == "aim" then
					if q.f and q.f.alive then q.tx, q.ty = q.f.x, q.f.y - 26 end
					q.k = (a.t - q.t0) / sp(B, SMASH.aim)
					q.x += math.sin(B.wt * 0.9 + q.i) * 1.5 -- (shaking with rage before it goes)
					if q.k >= 1 then
						local dx, dy = q.tx - q.x, q.ty - q.y
						local d = hypot(dx, dy)
						if d == 0 then d = 1 end
						q.vx, q.vy, q.st, q.id = dx / d * SMASH.v, dy / d * SMASH.v, "charge", B:sid("sg")
						B:sfx("whoosh")
					end
				elseif q.st == "charge" then
					q.x += q.vx
					q.y += q.vy
					hit(B, q.id, q.x - 15, q.y - 16, q.x + 15, q.y + 16, SMASH.hit, { dirX = sign(q.vx) ~= 0 and sign(q.vx) or 1 })
					if math.abs(q.x) > 720 or q.y > 240 or q.y < -760 then q.st = "gone" end
				end
			end
			if a.ph == "hover" and t >= sp(B, SMASH.hover) then
				a.ph, a.t0, a.next = "charge", a.t, 0
				setFace(B, "dk_laugh", 99999)
				B:sfx("laugh")
				t = 0
			end
			if a.ph == "charge" and t >= a.next then
				for _ = 1, SMASH.pair do
					for _, q in a.ghosts do
						if q.st == "hover" then
							q.st, q.t0 = "aim", a.t
							q.f = victim(B)
							q.tx, q.ty = q.f and q.f.x or 0, q.f and q.f.y - 26 or -30
							B:sfx("buzz")
							break
						end
					end
				end
				a.next = t + sp(B, SMASH.every)
			end
			local all = true
			for _, q in a.ghosts do
				if q.st ~= "gone" then all = false end
			end
			if a.ph == "charge" and all then
				a.ph, a.t0 = "end", a.t
				play(B, "roar", { rev = true })
			end
			return false
		end
		if t > 40 then
			B.smash, B.crackK = nil, 0
			setFace(B, restFace(B), 1)
			return true
		end
		return false
	end

	------------------------------------------------------------------------- THE DRAGON NEST
	--- A malware dragon tears out of his screen at `p` (heading out from its middle `c`).
	local function summonDragon(B, a, p, c)
		local Dg = { x = p.x, y = p.y, h = math.atan2(p.y - c.y, p.x - c.x), st = "out", t = 0, path = {}, id = B:sid("drg"), name = DRAGON.names[math.floor(B:rand() * #DRAGON.names) + 1], wig = B:rand() * 6, f = victim(B), v = 0 }
		for _ = 1, DRAGON.segs * DRAGON.gap + 2 do table.insert(Dg.path, { x = p.x, y = p.y }) end
		table.insert(a.list, Dg)
		a.made += 1
		flash(B, 0xff2020, 0.12)
		for i = 0, 13 do
			local q = B:rand() * math.pi * 2
			pixel(B, p.x, p.y, math.cos(q) * 3, math.sin(q) * 3, 30, 3, i % 2 == 1 and 0xff2020 or 0x0a0000)
		end
		B:sfx("roar")
		B:sfx("whoosh")
		B:shake(5)
	end
	--- One frame of a dragon: out of the screen, hunting you, locking on, striking straight through; the head and every other segment hurt.
	local function stepDragon(B, Dg)
		Dg.t += 1
		if Dg.st == "out" then
			Dg.h += math.sin(Dg.t * 0.18 + Dg.wig) * 0.08
			Dg.v = 4.5
			if Dg.t >= DRAGON.out then Dg.st, Dg.t = "hunt", 0 end
		elseif Dg.st == "hunt" or Dg.st == "aim" then
			if not Dg.f or not Dg.f.alive then Dg.f = victim(B) end
			local tx, ty = Dg.f and Dg.f.x or 0, Dg.f and Dg.f.y - 24 or -40
			local want = math.atan2(ty - Dg.y, tx - Dg.x)
			local dh = want - Dg.h
			dh = math.atan2(math.sin(dh), math.cos(dh))
			Dg.h += clamp(dh, -DRAGON.turn, DRAGON.turn) + (Dg.st == "hunt" and math.sin(Dg.t * 0.15 + Dg.wig) * 0.05 or 0)
			Dg.v = Dg.st == "aim" and 2 or DRAGON.v
			if Dg.st == "hunt" and Dg.t >= sp(B, DRAGON.hunt) then
				Dg.st, Dg.t, Dg.tx, Dg.ty = "aim", 0, tx, ty
				B:sfx("buzz")
			end
			if Dg.st == "aim" then
				Dg.tx, Dg.ty = tx, ty
				if Dg.t >= sp(B, DRAGON.aim) then
					Dg.st, Dg.h, Dg.t = "strike", want, 0
					B:sfx("roar")
					B:sfx("whoosh")
				end
			end
		else
			Dg.v = DRAGON.strike
		end
		Dg.x += math.cos(Dg.h) * Dg.v
		Dg.y += math.sin(Dg.h) * Dg.v
		table.insert(Dg.path, 1, { x = Dg.x, y = Dg.y })
		while #Dg.path > DRAGON.segs * DRAGON.gap + 2 do table.remove(Dg.path) end
		if Dg.st == "strike" and (math.abs(Dg.x) > 760 or Dg.y > 300 or Dg.y < -820) then Dg.st = "leave" end
		if Dg.st == "leave" then
			local tail = Dg.path[#Dg.path]
			if math.abs(tail.x) > 760 or tail.y > 300 or tail.y < -820 then
				Dg.st = "gone"
				return
			end
		end
		hit(B, Dg.id, Dg.x - 18, Dg.y - 14, Dg.x + 18, Dg.y + 14, DRAGON.hit, { dirX = sign(math.cos(Dg.h)) ~= 0 and sign(math.cos(Dg.h)) or 1 })
		local k = 2
		while k <= DRAGON.segs do
			local P = Dg.path[k * DRAGON.gap + 1]
			hit(B, Dg.id, P.x - 10, P.y - 10, P.x + 10, P.y + 10, DRAGON.hit)
			k += 2
		end
	end
	--- THE DRAGON NEST: his screen empties, his loose eye bounces round inside it; every bounce lets a malware dragon out.
	function K.start_dragons(B, a)
		a.ph, a.t0, a.want, a.made, a.list = "bounce", 0, DRAGON.n[clamp(B.tier or 1, 1, 3)], 0, {}
		a.u, a.v = 0.5, 0.5
		local q = B:rand() * math.pi * 2
		a.du, a.dv = math.cos(q) * DRAGON.eye, math.sin(q) * DRAGON.eye * 0.8
		if a.dv == 0 then a.dv = 0.015 end
		a.trail = {}
		B.nest = a
		setFace(B, "dk_void", 99999)
		B.glitchK = 0.6
		B:sfx("glitch")
		B:sfx("buzz")
		flash(B, 0xff2020, 0.2)
		if not B.nestSaid then
			B.nestSaid = true
			say(B, "C:\\NEST\\ - RELEASING ALL.", 30)
		end
	end
	function K.atk_dragons(B, a)
		local t, M = a.t - a.t0, 0.16
		if t == 8 then B.glitchK = 0 end
		if a.ph == "bounce" then -- the eye bounces round the empty screen
			a.u += a.du
			a.v += a.dv
			local hitAt = nil
			if a.u < M or a.u > 1 - M then
				a.du = -a.du
				a.u = clamp(a.u, M, 1 - M)
				hitAt = { u = a.u < 0.5 and 0 or 1, v = a.v }
			end
			if a.v < M or a.v > 1 - M then
				a.dv = -a.dv
				a.v = clamp(a.v, M, 1 - M)
				hitAt = { u = a.u, v = a.v < 0.5 and 0 or 1 }
			end
			if hitAt and t > 10 then
				B:sfx("clang")
				B:sfx("glitch")
				local k = 1 + DRAGON.eyeUp / DRAGON.eye * 8
				a.du *= k
				a.dv *= k
				if a.made < a.want then
					local Sc = screenAt(B)
					summonDragon(B, a, onScreen(B, hitAt.u, hitAt.v), { x = Sc.x, y = Sc.y })
				end
			end
			if a.made >= a.want then a.ph, a.t0 = "fly", a.t end
		elseif a.ph == "fly" then
			a.u, a.v = lerp(a.u, 0.5, 0.05), lerp(a.v, 0.5, 0.05)
		end
		local e = onScreen(B, a.u, a.v)
		table.insert(a.trail, 1, { x = e.x, y = e.y })
		if #a.trail > 10 then table.remove(a.trail) end
		for _, Dg in a.list do stepDragon(B, Dg) end
		a.list = filter(a.list, function(Dg) return Dg.st ~= "gone" end)
		if a.ph == "fly" and #a.list == 0 then
			a.ph, a.t0 = "end", a.t
			setFace(B, "dk_laugh", 50)
			B:sfx("laugh")
		end
		if a.ph == "end" and t > 30 then
			B.nest = nil
			setFace(B, restFace(B), 1)
			return true
		end
		return false
	end
	--- Drops the choir's files, the smash, the nest (a cutscene, his death).
	function K.clearDecay(B)
		B.nest, B.smash, B.crackK, B.choir = nil, nil, 0, nil
		if not B.cut or B.cut.kind ~= "decay" then B.souls = {} end
	end

	------------------------------------------------------------------------- THE FINAL KILL
	--- Match:onKO asks first: is this KO the one that ends the fight (the last player standing, on their last life)?
	--- Then he catches them instead - the FINAL KILL starts and the KO waits for it (returns true).
	function K.catchKO(B, f)
		local m = B.m
		if B.dying > 0 or m.over or B.cut or B.wiping or f.wwKill then return false end
		if f.stocks ~= 1 then return false end
		for _, o in m.fighters do
			if o ~= f and not o.eliminated then return false end
		end
		local s = KILL.taunt + KILL_LEN + KILL.gap
		f.x, f.y, f.vx, f.vy = clamp(f.x, -560, 560), clamp(f.y, -330, 290), 0, 0
		K.startCut(B, "kill", s + KILL.ending, function()
			B.kill = nil
			f.x, f.y, f.wwKill, f.alive = KILL.centre.x, KILL.centre.y, true, true -- (the smash hid them as not alive)
			if not f.eliminated then m:onKO(f) end
		end)
		local sc = screenAt(B)
		B.kill = { f = f, x0 = f.x, y0 = f.y, cx = sc.x, cy = sc.y + 30, sel = 0, held = false, smash = s }
		B.camShot, B.camSnap = { x = f.x * 0.85, y = f.y - 20, z = 1.5 }, true
		B:sfx("glitch")
		B:sfx("buzz")
		B:shake(6)
		flash(B, 0xff2020, 0.35)
		B.glitchK = 1
		B.face, B.faceT = "kl_lock", 0
		return true
	end
	--- One frame of THE FINAL KILL: CAUGHT - the drag - the taunt - the clap - DELETED.
	function K.cut_kill(B, C, t, once)
		local Kl = B.kill
		if not Kl then return end
		local f, s, c, S = Kl.f, screenAt(B), KILL.centre, Kl.smash
		local function shot(x, y, z, snap)
			B.camShot = { x = x, y = y, z = z }
			if snap then B.camSnap = true end
		end
		if t <= KILL.reach then -- CAUGHT: his cursor flies out to you
			local q = easeIO(t / KILL.reach)
			Kl.cx, Kl.cy, Kl.sel = lerp(s.x, f.x + 8, q), lerp(s.y + 30, f.y - 20, q), 0
			if t == 10 then B.glitchK = 0 end
			shot(f.x * 0.85, f.y - 20, 1.5)
		end
		once(C, "click", KILL.reach, function()
			Kl.held = true
			B:sfx("menu")
			B:sfx("ding")
			B:shake(4)
			say(B, "SELECTED: 1 USER.", 30)
		end)
		if t > KILL.reach and t < KILL.drag[1] then Kl.sel = math.min(1, (t - KILL.reach) / 8) end
		if t >= KILL.drag[1] and t <= KILL.drag[2] then -- THE DRAG: to the middle of SECTOR ZERO
			local q = easeIO((t - KILL.drag[1]) / (KILL.drag[2] - KILL.drag[1]))
			f.x, f.y = lerp(Kl.x0, c.x, q), lerp(Kl.y0, c.y, q) - math.sin(q * math.pi) * 40
			Kl.cx, Kl.cy, Kl.sel = f.x + 8, f.y - 20, 1
			if t % 5 == 0 then pixel(B, f.x + (B:rand() - 0.5) * 20, f.y - B:rand() * 40, 0, 0, 30, 3, 0xff3a3a) end
			if t % 10 == 0 then B:sfx("servo") end
			shot(lerp(f.x, 0, 0.3), f.y - 30, 1.35)
		end
		once(C, "drag", KILL.drag[1], function()
			B.bigBar = { text = "MOVING USER TO SECTOR_ZERO\\CENTER", t = 0, n = KILL.drag[2] - KILL.drag[1] }
			B:sfx("dialup")
		end)
		once(C, "drop", KILL.drop, function()
			f.x, f.y, B.bigBar = c.x, c.y, nil
			B:sfx("clang")
			B:sfx("bighit")
			B:shake(8)
			flash(B, 0xffffff, 0.3)
			shot(0, -140, 1.05, true)
			play(B, "roar", { hold = true })
			B.face = "kl_lock"
		end)
		if t > KILL.drop then
			f.x, f.y = c.x, c.y + math.sin(t * 0.08) * 2
			Kl.cx, Kl.cy = c.x + 30 + math.sin(t * 0.05) * 3, c.y - 60
		end
		-- THE TAUNT: Mason's clip, the camera on his grinning screen
		local from = KILL.taunt
		once(C, "line0", from, function()
			B.voiceK = { kind = "kill", t = 0, n = KILL_LEN }
			B.m:event({ k = "wwVoice", s = "kill_1" })
			play(B, "idle")
			B:shake(4)
			B.camSnap = true
			B:sfx("glitch")
		end)
		if t >= from and t < from + KILL_LEN then
			local u = t - from
			local i = math.floor(u / 3) + 1
			local lv = tonumber(string.sub(KILL_MOUTH, i, i)) or 0
			B.faceLock = "kl_talk" .. lv
			shot(s.x + (lv >= 2 and (B:rand() - 0.5) * 3 or 0), s.y + 22, 2.0 + u / KILL_LEN * 0.6)
			B.vignK = 0.2 + lv * 0.15
			for _, h in B.hands do aimHand(h, c.x + h.s * (120 + math.sin(t * 0.06 + h.s) * 10), c.y + 30 + math.cos(t * 0.05) * 8, -math.pi / 2 + h.s * 0.3, "claw", 0.06) end
		end
		local u = t - S -- THE CLAP
		once(C, "spread", S + KILL.spread, function()
			B.voiceK, B.faceLock = nil, nil
			B.vignK, B.face = 0.35, "kl_grin"
			play(B, "roar", { hold = true })
			B:sfx("servo")
			B:sfx("laugh")
			shot(c.x, c.y - 30, 1.5, true)
			for _, h in B.hands do aimHand(h, c.x + h.s * 150, c.y + 36, -math.pi / 2 + h.s * 0.12, "open", 0.12) end
		end)
		once(C, "wind", S + KILL.wind, function()
			for _, h in B.hands do aimHand(h, c.x + h.s * 200, c.y + 32, -math.pi / 2 + h.s * 0.25, "open", 0.2) end
			B:sfx("servo")
			Kl.sel = 1
		end)
		if u >= KILL.wind and u < KILL.clap then shot(c.x, c.y - 30, 1.5 + (u - KILL.wind) / (KILL.clap - KILL.wind) * 0.5) end
		once(C, "clap", S + KILL.clap, function()
			for _, h in B.hands do aimHand(h, c.x + h.s * 30, c.y + 38, -math.pi / 2, "open", 0.55) end
			B.face = "kl_smash"
		end)
		once(C, "hit", S + KILL.hit, function() -- SMASHED INTO PIXELS
			Kl.held, Kl.gone, f.alive = false, true, false
			flash(B, 0xffffff, 1)
			B:shake(26)
			B:sfx("bighit")
			B:sfx("glass")
			B:sfx("glitch")
			B:sfx("ko")
			local col = f.def and f.def.fxColor or 0xffffff
			local cols = { col, 0xffffff, 0xff3a3a, 0x141416, 0x8a8a96 }
			for i = 0, 219 do
				local q, v = B:rand() * math.pi * 2, 1 + B:rand() * 9
				if #B.pix < 400 then table.insert(B.pix, { x = c.x + (B:rand() - 0.5) * 24, y = c.y - 10 - B:rand() * 40, vx = math.cos(q) * v, vy = math.sin(q) * v * 0.7 - 2, g = 0.15, life = 60 + B:rand() * 70, s = 2 + B:rand() * 5, c = cols[i % #cols + 1] }) end
			end
			B.cdown = { text = "DELETED.", k = 0, go = true, sc = 0.6 }
			shot(c.x, c.y - 30, 1.25, true)
		end)
		if B.cdown and B.cdown.go and u >= KILL.hit then B.cdown.k = (u - KILL.hit) / (KILL.ending - KILL.hit) end
		if u > KILL.hit and u < KILL.laugh and u % 4 == 0 then pixel(B, c.x + (B:rand() - 0.5) * 30, c.y + 10, B:rand() - 0.5, 1 + B:rand(), 50, 2 + B:rand() * 3, ({ 0xff3a3a, 0xffffff, 0xffd040 })[u % 3 + 1], 0.1) end
		once(C, "laugh", S + KILL.laugh, function()
			B.face = "laughing"
			B:sfx("laugh")
			for _, h in B.hands do aimHand(h, c.x + h.s * 90, c.y + 20, -math.pi / 2 + h.s * 0.5, "open", 0.08) end
			shot(0, -140, 1.0)
			say(B, "USER DELETED.", 40)
		end)
	end
	local baseEnd = K.endCutExtra
	function K.endCutExtra(B, C)
		if C.kind == "kill" then
			for _, h in B.hands do h.busy = false end
			play(B, "idle")
			return true
		end
		return baseEnd and baseEnd(B, C) or false
	end

	------------------------------------------------------------------------- the snapshot
	local R = math.round
	local function r2(x) return R(x * 100) / 100 end
	local baseSnap = K.snapExtra
	function K.snapExtra(B, v)
		if baseSnap then baseSnap(B, v) end
		v.ck2 = B.crackK > 0 and B.crackK or nil
		-- the lost files: the cutscene's crowd (at most 160), the choir, the smash's ghosts
		local list = {}
		for _, q in B.souls do
			if #list >= 160 then break end
			local sc, al = (q.sc or 1) * 1.2, q.st == "burst" and math.max(0, 1 - q.t / 70) or 1
			if q.st == "fall" and q.d < 90 then
				sc *= math.max(0.25, q.d / 90)
				al *= math.max(0.3, q.d / 90)
			end
			table.insert(list, { R(q.x), R(q.y), q.kind, q.i or 0, r2(sc), r2(al), q.lite and 0 or 1, r2(q.vx), r2(q.vy) })
		end
		local Ch = B.choir
		if Ch and B.atk == Ch then
			for _, q in Ch.souls do
				if q.st ~= "gone" then table.insert(list, { R(q.x), R(q.y), q.kind, q.i, q.st == "dive" and 1.4 or 1.25, (q.st == "ring" and Ch.ph == "loose") and 0.7 or 1, 1, r2(q.vx or 0), r2(q.vy or 0) }) end
			end
			v.choir = { Ch.ph, R(Ch.cx), R(Ch.cy), R(Ch.r or CHOIR.ring.r0), r2(Ch.gapA) }
			if Ch.ph == "scream" then
				v.choir[6] = Ch.t - Ch.w0
				v.choir[7] = sp(B, CHOIR.scream.warn)
				v.choir[8] = Ch.lanes
			end
			v.caim = {}
			for _, q in Ch.souls do
				if q.st == "aim" then table.insert(v.caim, { R(q.x), R(q.y), R(q.tx), R(q.ty), r2(q.k or 0) }) end
			end
		end
		local H = B.smash
		if H and B.atk == H and H.ghosts then
			v.saim = {}
			for _, q in H.ghosts do
				if q.st ~= "gone" then table.insert(list, { R(q.x), R(q.y), q.kind, q.i, q.st == "charge" and 1.6 or 1.4, 1, 1, r2(q.vx), r2(q.vy) }) end
				if q.st == "aim" then table.insert(v.saim, { R(q.x), R(q.y), R(q.tx), R(q.ty), r2(q.k or 0) }) end
			end
		end
		if #list > 0 then v.sl = list end
		v.orbitOn = (B.decayed and B.shown > 0 and not (Ch and B.atk == Ch and Ch.ph ~= "end") and not (H and B.atk == H and H.ghosts)) and 1 or 0
		local N = B.nest
		if N and B.atk == N then
			local dr = {}
			for _, Dg in N.list do
				local pts = {}
				for k = DRAGON.segs, 1, -1 do
					local P, Q = Dg.path[k * DRAGON.gap + 1], Dg.path[k * DRAGON.gap - 1] or Dg.path[k * DRAGON.gap + 1]
					table.insert(pts, { R(P.x), R(P.y), r2(math.atan2(Q.y - P.y, Q.x - P.x)) })
				end
				table.insert(dr, { R(Dg.x), R(Dg.y), r2(Dg.h), (Dg.st == "strike" or (Dg.t // 8) % 2 == 1) and 1 or 0, Dg.name, pts, Dg.st == "aim" and { R(Dg.tx), R(Dg.ty) } or nil })
			end
			local tr = {}
			for _, p in N.trail do table.insert(tr, { R(p.x), R(p.y) }) end
			v.nest = { r2(N.u), r2(N.v), tr, dr }
		end
		local Kl = B.kill
		if Kl then v.kill = { R(Kl.f.x), R(Kl.f.y), r2(Kl.sel), Kl.held and 1 or 0, Kl.gone and 1 or 0, R(Kl.cx), R(Kl.cy), Kl.f.slot } end
		if B.cdown and B.cdown.sc then v.cdsc = B.cdown.sc end
	end

	------------------------------------------------------------------------- drawing (client)
	local function drawCursor(g, x, y, held)
		local raw = { { 0, 0 }, { 0, 15 }, { 4, 11 }, { 7, 18 }, { 9, 17 }, { 6, 10 }, { 11, 10 } }
		local P, Sh = {}, {}
		for i, p in raw do
			P[i] = { x = x + p[1], y = y + p[2] }
			Sh[i] = { x = x + p[1] + 1, y = y + p[2] + 1 }
		end
		local function arrow(Q, c)
			g:fillStyle(c, 1)
			g:fillPoints({ Q[1], Q[2], Q[3], Q[6], Q[7] })
			g:fillPoints({ Q[3], Q[4], Q[5], Q[6] })
		end
		arrow(Sh, 0x0b0306)
		arrow(P, held and 0xff2a2a or 0xffffff)
		g:lineStyle(1, 0x0b0306, 1)
		g:strokePoints(P, true)
	end
	local baseFront = K.drawFrontExtra
	function K.drawFrontExtra(g, bs, part, place)
		if baseFront then baseFront(g, bs, part, place) end
		local v = bs.v
		local t = v.t
		local Sc = nil
		local function S()
			Sc = Sc or (function()
				local F = K.C.WF["body_" .. v.set].frames[v.fi + 1]
				local P = {}
				for i, p in F.screen do P[i] = { x = p[1] * 2, y = v.by + p[2] * 2 } end
				return { x = (P[1].x + P[3].x) / 2, y = (P[1].y + P[3].y) / 2, pts = P }
			end)()
			return Sc
		end
		local function onScr(u, w)
			local P = S().pts
			return { x = lerp(lerp(P[1].x, P[2].x, u), lerp(P[4].x, P[3].x, u), w), y = lerp(lerp(P[1].y, P[2].y, u), lerp(P[4].y, P[3].y, u), w) }
		end
		-- the lost files: glowing ghosts (with trails of their last places), the orbit round his head
		local function soul(x, y, kind, i, sc, al, trail, vx, vy)
			local fr = kind * 4 + ((t + i * 3) // 6) % 4
			if trail == 1 then
				for k = 1, 3 do place(g, part("spirit_" .. fr), x - vx * k * 2, y - vy * k * 2, sc * (1 - k * 0.08), { alpha = al * (0.4 - (k - 1) * 0.09) }) end
			end
			place(g, part("spirit_" .. fr), x, y, sc, { alpha = al })
		end
		for _, q in v.sl or {} do soul(q[1], q[2], q[3], q[4], q[5], q[6], q[7], q[8], q[9]) end
		if v.orbitOn == 1 then
			local s = S()
			local up, fade = bs.dy > 0 and bs.dy * K.C.DEATH.n * 1.6 or 0, bs.dy > 0 and math.max(0, 1 - bs.dy * K.C.DEATH.n / 200) or 0.8
			for i = 0, DECAY.orbit - 1 do
				local a = t * 0.02 + i / DECAY.orbit * math.pi * 2
				soul(s.x + math.cos(a) * DECAY.orbitR[1], s.y - 10 + math.sin(a) * DECAY.orbitR[2] - up, i % 4, i, 0.9 * 1.2, fade, 0, 0, 0)
			end
		end
		-- THE HOLLOW CHOIR: the ring's path, the gap's edges, aim lines, the scream's quarters
		local Ch = v.choir
		if Ch then
			local ph, cx, cy, r, gapA = Ch[1], Ch[2], Ch[3], Ch[4], Ch[5]
			if ph == "ring" then
				g:lineStyle(1, 0xff2020, 0.35)
				g:strokeCircle(cx, cy, r)
				for _, e in { gapA + CHOIR.ring.gap / 2, gapA - CHOIR.ring.gap / 2 } do
					g:lineStyle(3, 0xffffff, 0.5 + 0.4 * math.sin(t * 0.4))
					g:lineBetween(cx + math.cos(e) * (r - 18), cy + math.sin(e) * (r - 18), cx + math.cos(e) * (r + 18), cy + math.sin(e) * (r + 18))
				end
				g:fillStyle(0xff2020, 0.12)
				local a0, a1 = gapA - CHOIR.ring.gap / 2, gapA + CHOIR.ring.gap / 2
				for k = 0, 5 do
					local q0, q1 = lerp(a0, a1, k / 6), lerp(a0, a1, (k + 1) / 6)
					g:fillTriangle(cx, cy, cx + math.cos(q0) * (r + 20), cy + math.sin(q0) * (r + 20), cx + math.cos(q1) * (r + 20), cy + math.sin(q1) * (r + 20))
				end
			end
			for _, q in v.caim or {} do
				g:lineStyle(1 + q[5] * 2, 0xff2020, 0.4 + 0.5 * q[5])
				g:lineBetween(q[1], q[2], q[3], q[4])
				g:strokeCircle(q[3], q[4], 16 - q[5] * 8)
			end
			if ph == "scream" then
				local w, warn = Ch[6], Ch[7]
				for _, L in Ch[8] do
					local x1, x2 = L[1], L[2]
					if w < warn then
						local k = w / warn
						g:fillStyle(0x8a0010, 0.12 + 0.18 * k + 0.08 * ((t // 4) % 2))
						g:fillRect(x1, -8, x2 - x1, 12)
						g:fillStyle(0x8a0010, 0.06 + 0.1 * k)
						g:fillRect(x1, -430, x2 - x1, 422)
						for i = 0, 4 do
							g:fillStyle(0xff2020, 0.6)
							g:fillRect(x1 + ((i * 37 + t * 2) % (x2 - x1)), -8 - ((t * 3 + i * 40) % 120), 3, 3)
						end
					else
						local k = 1 - (w - warn) / (CHOIR.scream.live + 10)
						g:fillStyle(0xff2020, 0.55 * k)
						g:fillRect(x1, -430, x2 - x1, 436)
						g:fillStyle(0xffffff, 0.5 * k)
						g:fillRect((x1 + x2) / 2 - 6, -430, 12, 436)
						for kk = 0, 3 do
							local fr = (kk % 4) * 4 + (t // 4) % 4
							place(g, part("spirit_" .. fr), x1 + (x2 - x1) * ((kk + 0.5) / 4) + math.sin(t * 0.3 + kk) * 8, -((t * 14 + kk * 90) % 420), 1.4, { alpha = 0.9 })
						end
					end
				end
			end
		end
		-- THE HEAD SMASH: the cracks over his screen (seeded, bleeding), the ghosts' aim lines
		if v.ck2 and v.sh > 0.3 then
			local seed = 7
			local function rnd()
				seed = (seed * 16807) % 2147483647
				return seed / 2147483647
			end
			for cc = 0, v.ck2 * 5 - 1 do
				local u, w = 0.5 + (rnd() - 0.5) * 0.2, 0.45 + (rnd() - 0.5) * 0.2
				local ang = rnd() * math.pi * 2
				local pts = { onScr(u, w) }
				for _ = 1, 5 do
					u = clamp(u + math.cos(ang + (rnd() - 0.5)) * 0.12, 0, 1)
					w = clamp(w + math.sin(ang + (rnd() - 0.5)) * 0.12, 0, 1)
					table.insert(pts, onScr(u, w))
				end
				g:lineStyle(2, 0x0b0306, 0.9)
				g:strokePoints(pts, false)
				g:lineStyle(1, cc % 3 ~= 0 and 0xff7a6a or 0xdc1824, 0.95)
				g:strokePoints(pts, false)
			end
		end
		for _, q in v.saim or {} do
			g:lineStyle(1 + q[5] * 2, 0xdc1824, 0.4 + 0.5 * q[5])
			g:lineBetween(q[1], q[2], q[3], q[4])
			g:lineStyle(2, 0xff2020, 0.6 * q[5])
			g:strokeCircle(q[3], q[4], 18 - q[5] * 9)
		end
		-- the tape over his screen in DECAY MODE: a tracking band, noise lines, a blinking REC dot
		if v.dcy == 1 and v.sh >= 0.3 then
			local vv = ((t * 0.011) % 1.3) - 0.15
			for i = 0, 3 do
				local q = vv + i * 0.018
				if q >= 0 and q <= 1 then
					local a, b = onScr(0, q), onScr(1, q)
					g:lineStyle(2, 0xff8a80, 0.18)
					g:lineBetween(a.x, a.y, b.x, b.y)
				end
			end
			for i = 0, 1 do
				local q = hash(t + i)
				local a, b = onScr(0, q), onScr(0.3 + hash(t * 2 + i) * 0.7, q)
				g:lineStyle(1, hash(t * 3 + i) < 0.5 and 0x000000 or 0xff3030, 0.35)
				g:lineBetween(a.x, a.y, b.x, b.y)
			end
			if (t // 32) % 2 == 1 then
				local r = onScr(0.9, 0.12)
				g:fillStyle(0xff2020, 0.9)
				g:fillCircle(r.x, r.y, 2.5)
			end
		end
		-- THE DRAGON NEST: the loose eye on his emptied screen and its smear, every dragon, their labels, the aim lines
		local N = v.nest
		if N and v.sh > 0.3 then
			local P = S().pts
			local w = hypot(P[2].x - P[1].x, P[2].y - P[1].y)
			local e = onScr(N[1], N[2])
			for i = 2, #N[3] do
				local a, b = N[3][i - 1], N[3][i]
				g:lineStyle(4 - (i - 1) * 0.3, 0x9a0612, 0.6 - (i - 1) * 0.05)
				g:lineBetween(a[1], a[2], b[1], b[2])
			end
			place(g, part("eye"), e.x, e.y, w * DRAGON.eyeK / 28, { rot = math.atan2(P[2].y - P[1].y, P[2].x - P[1].x) })
			for _, Dg in N[4] do
				for k, p in Dg[6] do
					local seg = k == 1 and 3 or 2
					local kk = DRAGON.segs - (k - 1)
					place(g, part("dragon_" .. seg), p[1], p[2], 1.7 - kk / DRAGON.segs * 0.8, { rot = p[3] })
				end
				local up = math.cos(Dg[3]) < 0 -- (heading left: flipped upside down, = mirrored and turned half round)
				place(g, part("dragon_" .. Dg[4]), Dg[1], Dg[2], 1.8, { rot = up and Dg[3] + math.pi or Dg[3], flip = up })
				g:text(Dg[1] + (hash(t + Dg[1]) < 0.08 and (hash(t) - 0.5) * 8 or 0), Dg[2] - 34, Dg[5], { size = 11, color = 0xff3030, stroke = 0x000000, strokeW = 3, font = "bold" })
				if Dg[7] then
					g:lineStyle(2, 0xff2020, 0.5 + 0.4 * ((t // 3) % 2))
					g:lineBetween(Dg[1], Dg[2], Dg[7][1], Dg[7][2])
					g:strokeCircle(Dg[7][1], Dg[7][2], 14)
				end
			end
		end
		-- THE FINAL KILL: the red selection box round you, its label, his cursor
		local Kl = v.kill
		if Kl and Kl[5] == 0 then
			local fx, fy, sel = Kl[1], Kl[2], Kl[3]
			if sel > 0 then
				local w, h = 54 * sel, 76 * sel
				local x, y = fx - w / 2, fy - h + 6
				local on = (t // 4) % 2
				g:fillStyle(0xff2020, 0.12)
				g:fillRect(x, y, w, h)
				g:lineStyle(1, 0xff3a3a, 1)
				local i = 0
				while i < w do
					if (i // 6 + on) % 2 == 0 then
						g:lineBetween(x + i, y, x + math.min(w, i + 3), y)
						g:lineBetween(x + i, y + h, x + math.min(w, i + 3), y + h)
					end
					i += 6
				end
				i = 0
				while i < h do
					if (i // 6 + on) % 2 == 0 then
						g:lineBetween(x, y + i, x, y + math.min(h, i + 3))
						g:lineBetween(x + w, y + i, x + w, y + math.min(h, i + 3))
					end
					i += 6
				end
				for _, cn in { { x, y }, { x + w, y }, { x, y + h }, { x + w, y + h } } do
					g:fillStyle(0xffffff, 1)
					g:fillRect(cn[1] - 2, cn[2] - 2, 4, 4)
				end
				if sel >= 1 then
					local label = "USER_P" .. Kl[8] .. ".EXE  [LOCKED]"
					g:text(x + #label * 4, y - 7, label, { size = 8, color = 0xffffff, stroke = 0x14040a, strokeW = 3 })
				end
			end
			drawCursor(g, Kl[6], Kl[7], Kl[4] == 1)
		end
	end
	--- The analog layer on the screen: DECAY MODE's TEST CARD - PLEASE STAND BY / SIGNAL LOST - when his screen goes dark.
	local baseScreen = K.drawScreenExtra
	function K.drawScreenExtra(g, bs, viewOf)
		if baseScreen then baseScreen(g, bs, viewOf) end
		local v = bs.v
		if v.ck == "decay" and v.ct >= DCUT.dark and v.ct < DCUT.come[1] - 6 then
			local t = v.ct - DCUT.dark
			local card = t < 40
			local W, H = 640, 360
			g:fillStyle(0x000000, 1)
			g:fillRect(0, 0, W, H)
			if card then
				for i = 0, 7 do
					g:fillStyle(({ 0xffc0b0, 0xff8070, 0xe03030, 0xb01020, 0x800810, 0x500408, 0x280204, 0x000000 })[i + 1], 1)
					g:fillRect(i * W / 8, 0, W / 8 + 1, H * 0.62)
				end
				g:fillStyle(0x3a0006, 1)
				g:fillRect(0, H * 0.62, W, H * 0.12)
				g:lineStyle(3, 0xffd0c0, 1)
				g:strokeCircle(W / 2, H * 0.36, 70)
				g:lineBetween(W / 2 - 70, H * 0.36, W / 2 + 70, H * 0.36)
				g:lineBetween(W / 2, H * 0.36 - 70, W / 2, H * 0.36 + 70)
			end
			local y = 0
			while y < H do
				local n = hash(v.t + y)
				g:fillStyle(n < 0.5 and 0x000000 or 0xff3030, card and 0.12 or 0.15 + n * 0.25)
				g:fillRect(0, y, W, 2)
				y += 3
			end
			local by = ((t * 4) % (H + 40)) - 20
			g:fillStyle(0xffffff, 0.18)
			g:fillRect(0, by, W, 10)
			g:text(W / 2, H * 0.8, card and "PLEASE STAND BY" or "SIGNAL LOST", { size = 9, color = 0xff4a4a, alpha = t % 30 < 22 and 1 or 0.3 })
		end
	end
end

return D
