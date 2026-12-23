-- WIPERWARE, THE LAST PROCESS (boss XI, the FINAL BOSS) on SECTOR ZERO - port of src/stage/wiperwareBossStage.js,
-- wiperwareCinema.js and wiperwareInfect.js (and THE CREEP from wiperwareDecay.js).
-- The inside of a dying computer hanging in a red void: a giant motherboard for a floor, two RAM sticks for ledges.
-- HIM: a PS1 render (the web game's frames, captured as pictures; their geometry in Generated/WiperFrames) standing
-- behind the board - a beige all-in-one computer for a head with a cracked screen showing his FACE, a PC-tower chest
-- with a human heart beating inside it, a pixel cape and NO HANDS: his clawed robot hands fly on cables out of his
-- wrist sockets, and the WEB ORB floats by his shoulder.
-- THREE PHASES (`ph`): THREAT (the ribs shield his heart - hit his SCREEN; DOUBLE CLICK leaves him leaning in), then at
-- PHASE.format the cutscene FORMAT C: (he deletes the RAM sticks, THE GLARE infects the board - standing on it costs 1%
-- a second - and he tears his ribs away: his HEART is open); then at PHASE.wipe FULL SYSTEM WIPE - a bar counts to 100%,
-- the board crumbles from the edges, and if it gets there everything is deleted: the fight is lost.
-- His entrance (C:\> RUN WIPERWARE.EXE, the pop-up flood, he rises), his cutscenes and his deletion are cutscenes (`B.cut`
-- + `m.frozen`), with their own camera shots (`K.cam`). Every line he says is an error pop-up typed at the bottom.
-- Mason's clips for him (death, wipe, mistake, bored) play if their ids are set (`Config.WIPER_VOICE`); either way his
-- TALKING face mouths them (`VOICE_MOUTH`).
-- Hooks for the rest of him (VIRUSES, TOXIC CHAT, DECAY MODE, THE FINAL KILL, THE POP-UP HEART): an attack in his
-- pattern runs only if its `atk_` exists here.

local WF = require(script.Parent.Parent.Parent.Generated.WiperFrames)

local K = {}
K.NAME, K.SHORT, K.TITLE, K.COLOR, K.COINS = "WIPERWARE, THE LAST PROCESS", "WIPERWARE", "THE LAST PROCESS", 0xff2a2a, 1200
K.BLURB = "THE FINAL BOSS. A DYING COMPUTER WITH A HUMAN HEART. HE DELETES WHATEVER HE TOUCHES - AND AT THE END, EVERYTHING."
K.TAUNTS = { "YOUR FILES HAVE BEEN DELETED. ALL OF THEM. :)", "SPACE FREED UP: ONE USER.", "HOPE IT WASN'T ANYTHING IMPORTANT." }
K.HP, K.W, K.H = 1500, 260, 300
K.rageLine = false -- (FORMAT C: plays instead)
K.TOP = -360 -- (the camera keeps his head in view)

-- every render is shown at 2x (one render pixel = 2 world px)
local SC = 2
-- where his centre (the render's middle) stands; game frames per animation frame
local BODY = { y = -66, tick = 5 }
-- his hands: how quickly they ease to where they're sent, where they hover at rest (x either side, y)
local HANDS = { ease = 0.16, rest = { 262, -100 } }
-- the web orb: where it floats
local ORB = { home = { 150, -262 } }
-- damage multipliers: his screen (more while he leans in or is dazed), his heart by phase (0 = the ribs: a clang), his hands
local HURT = { screen = 1.2, lean = 1.6, heart = { 0, 1.6, 2.1, 2.0 }, hand = 0.5, dazed = 1.5 }
-- the phases: FORMAT C: at this much health, FULL SYSTEM WIPE at this
local PHASE = { format = 0.65, wipe = 0.3 }
-- FULL SYSTEM WIPE: seconds on each difficulty; when the board's ends break off ({ progress, half-width left })
local WIPE = { secs = { 95, 85, 75 }, crumble = { { 0.4, 222 }, { 0.7, 168 } } }
-- the attacks' tunables ({ dmg, { angle, base, growth } } = a hit)
local SWIPE = { warn = 52, v = 15, hit = { 12, { 40, 6, 0.9 } } }
local CLICK = { track = 64, drop = 16, stuck = 70, hit = { 14, { 80, 6.4, 0.9 } }, wave = { 7, { 60, 4.5, 0.5 } }, waveV = 6 }
local PING = { volleys = 3, aim = 34, links = 6, v = 7, every = 40, hit = { 6, { 50, 4, 0.5 } } }
local POPS = { n = 6, warn = 44, v = 8.5, life = 260, w = 76, h = 34, hit = { 9, { 80, 5, 0.6 } } }
local SCAN = { warn = 50, live = 22, hit = { 11, { 60, 5.5, 0.7 } } }
local DEL = { fill = 110, gone = 260, w = 150, hit = { 10, { 270, 4, 0.4 } } }
local WEB = { n = 3, r = 56, life = 330, tick = 30, hit = { 3, { 90, 2, 0 } }, zap = { 9, { 70, 5, 0.6 } } }
local PULSE = { beats = 3, every = 46, v = 4.6, gap = 1.0, hit = { 8, { 50, 5, 0.6 } } }
local DIVE = { aim = 40, v = 17, stick = 34, hit = { 15, { 60, 6.4, 1.0 } } }
local STORM = { waves = 3, warn = 46, v = 9, gap = 74, hit = { 7, { 40, 4.5, 0.5 } } }
local FORMAT = { warn = 74, live = 44, hit = { 22, { 80, 7.2, 1.1 } } }
-- the attacks by phase
local PATTERN = {
	{ "swipe", "click", "ping", "popups", "scan", "install", "glitch" },
	{ "swipe", "click", "ping", "popups", "delete", "web", "pulse", "dive", "install", "ransom", "gift", "glitch", "toxic" },
	{ "click", "ping", "delete", "web", "pulse", "dive", "storm", "format", "swipe", "install", "ransom", "gift", "glitch", "toxic", "toxic" },
	{ "choir", "choir", "smash", "smash", "dragons", "dragons", "dive", "pulse", "storm", "format", "ping", "click", "swipe", "delete", "glitch", "toxic", "install" },
}
-- the longest pause between attacks by phase (x110 frames), divided by the difficulty's speed
local WAIT = { 1, 0.8, 0.6, 0.5 }
-- Mason's clips: the least frames between two of a kind; BORED: hits in a row from the same attack, the eye roll's
-- length (s) at the start of the clip, how long his face distorts back after (frames)
local VOICE = { gap = { mistake = 600, bored = 1200 } }
local BORED = { hits = 3, roll = 0.8, distort = 28 }
-- his talking mouth through each clip: one digit per 1/20 s (0 shut, 1 half, 2 wide) - src/stage/wiperwareVoice.js
local VOICE_RATE = 20
local VOICE_MOUTH = {
	bored = "00022222222222221222222222222222222222222221111000000002222",
	death = "01221222222222222112210222222222222101222200002222100001222222222100000000122222221022221001022222222222222221222122201222222211011000002222210000222222222211222222222221111111222002222222222222222112222011222221222211022211210221012111122222220000",
	mistake = "122222222022222211111111111111111100111111111122222222222222222222222222222211111222222222222222222222221100",
	wipe = "0000001222222211122222222222102212000000222211102222221122222221221221000000000002222222222112221222222222200000000000000000001122222222221102222222211111000000000",
}
-- the entrance (frames): the terminal types, the pop-up flood, he rises, his screen boots, his hands and orb, his lines
local INTRO = { n = 560, type = 90, spam = 140, close = 220, rise = { 226, 300 }, boot = { 300, 346 }, hands = 352, orb = 396, l1 = 410, l2 = 466, l3 = 520 }
-- FORMAT C: (frames)
local FMT = { n = 620, angry = 70, reach = 150, grab = 190, apart = 226, crush = 250, glare = 300, laugh = 392, rip = 450, see = 500 }
-- FULL SYSTEM WIPE's cutscene (frames)
local WIPECUT = { n = 900, freeze = 50, quiet = 150, joke = 196, start = 270, voice = 282, shots = { 126, 228, 348 }, count = 782, beat = 32, go = 878 }
-- his death (frames), cut to Mason's death clip
local DEATH = { n = 870, drop = 132, ask = 150, click = 224, del = { 226, 520 }, head = 0.34, hands = 278, orb = 356, heart = 407, beats = { 440, 473, 527 },
	stop = 544, headCam = 560, fear = 658, flat = 700, headGo = 722, headLen = 14, gone = 760, clean = 812 }
-- the dialogue pop-up: typing speed (frames a letter)
local BOX = { per = 1.3 }
-- the INFECTED BOARD: damage per tick, frames of standing on the board per tick, its colours; THE GLARE (frames, width)
local INFECT = { dmg = 1, tick = 60, col = 0x7dff3a, dark = 0x2a6a10, decay = 0xff2a2a }
local GLARE = { n = 84, w = 16 }
-- THE CREEP (phases 1-3, between his attacks)
local CREEP = { every = { 480, 780 }, sub = 4, stare = 150, twitch = 8,
	lines = { "I CAN SEE YOU.", "YOU CAN'T CLOSE ME.", "I WAS HERE BEFORE YOU.", "DON'T LOOK AT THE CORNERS.", "SOMETHING ELSE IS IN HERE WITH US.", "YOUR HANDS ARE SHAKING.", "STAY. STAY. STAY.", "THEY'RE LISTENING." } }
-- his usual moods -> DECAY MODE's faces
local DK = { skull = "dk_idle", smug = "dk_idle", scanning = "dk_idle", blank = "dk_idle", furious = "dk_rage", laughing = "dk_laugh", corrupted = "dk_hurt", fear = "dk_fear",
	talk0 = "dk_talk0", talk1 = "dk_talk1", talk2 = "dk_talk2", bored1 = "dk_talk1", bored2 = "dk_talk2", snob = "dk_idle", snob1 = "dk_talk1", snob2 = "dk_talk2" }
local POP_WORDS = { "ERROR", "DELETE?", "NO", "404", ":)", "BYE", "OK" }
local SPAM_WORDS = { "ERROR", "DELETE?", "NO ESCAPE", "FOUND YOU", ":)", "404", "WARNING" }
K.DEATH = DEATH.n
-- shared with WiperwareDraw
K.C = { WF = WF, SC = SC, POPS = POPS, WEB = WEB, STORM = STORM, DEL = DEL, WIPE = WIPE, INTRO = INTRO, DEATH = DEATH, BOX = BOX, INFECT = INFECT, GLARE = GLARE, FMT = FMT, WIPECUT = WIPECUT }

local function lerp(a, b, k) return a + (b - a) * k end
local function clamp(v, a, b) return math.max(a, math.min(b, v)) end
local function sign(v) return v > 0 and 1 or (v < 0 and -1 or 0) end
local function hypot(x, y) return math.sqrt(x * x + y * y) end
local function ease(q) return 1 - (1 - clamp(q, 0, 1)) ^ 3 end
local function filter(list, fn)
	local out = {}
	for _, q in list do
		if fn(q) then table.insert(out, q) end
	end
	return out
end
local function pick(B, list) return list[math.floor(B:rand() * #list) + 1] end
--- One of his hits (a { dmg, { angle, base, growth } } pair).
local function hit(B, id, x1, y1, x2, y2, h, more)
	B:bhit(id, x1, y1, x2, y2, h[1], h[2], more)
end

--------------------------------------------------------------------------- his body
local function bodyKey(B) return B.set or (B.open and "open" or "ribs") end
K.bodyKey = bodyKey
--- The frame data of the frame showing now (and its index on its sheet, from 0).
local function fr(B)
	local S = WF["body_" .. bodyKey(B)]
	local L = S.anims[B.an.name] or S.anims.idle or S.anims.topple
	local idx = L[math.min(B.an.f, #L - 1) + 1]
	return S.frames[idx + 1], idx
end
K.fr = fr
--- A render point (px from his centre) in the world.
local function W(B, p) return { x = p[1] * SC, y = B.by + p[2] * SC } end
--- Plays one of his animations: idle (a loop), lean / roar / slump (held on their last frame with `hold`; `rev` back to idle).
local function play(B, name, o)
	o = o or {}
	local A = WF["body_" .. bodyKey(B)].anims
	if not A[name] then name = A.idle and "idle" or "topple" end
	B.an = { name = name, f = o.rev and #A[name] - 1 or 0, tick = 0, hold = o.hold, rev = o.rev }
end
local function stepAnim(B)
	local A = B.an
	local L = WF["body_" .. bodyKey(B)].anims[A.name]
	if not L then
		play(B, "idle")
		return
	end
	A.tick += 1
	if A.tick < BODY.tick then return end
	A.tick = 0
	if A.rev then
		A.f -= 1
		if A.f < 0 then play(B, "idle") end
		return
	end
	if A.f < #L - 1 then
		A.f += 1
	elseif A.name == "idle" then
		A.f = 0
	elseif not A.hold then
		play(B, A.name, { rev = true })
	end
end
--- Shows a face for a while (`hold` frames), then his resting face for the phase.
local function setFace(B, f, hold)
	B.face, B.faceT = f, hold or 60
end
--- His resting face: the skull; FURIOUS once his chest is open; LAUGHING while the wipe runs; FEAR under 10% health.
local function restFace(B)
	if B.dying == 0 and B.hp < B.max * 0.1 then return "fear" end
	return B.ph == 4 and "dk_idle" or (B.ph == 3 and "laughing" or (B.ph == 2 and "furious" or "skull"))
end
--- The face on his screen this frame: a locked one, a subliminal frame, the distortion, his TALKING face while a clip plays.
local function faceRaw(B)
	if B.faceLock then return B.faceLock end
	if B.subT > 0 then return B.subFace or "dk_sub" end
	if B.distortT > 0 then return "corrupted" end
	local v = B.voiceK
	if v then
		local m = VOICE_MOUTH[v.kind]
		local seek = v.t / 60
		local lv = m and tonumber(string.sub(m, math.floor(seek * VOICE_RATE) + 1, math.floor(seek * VOICE_RATE) + 1)) or 0
		if v.kind == "bored" then
			if seek < BORED.roll then return "roll" .. math.min(3, math.floor(seek / BORED.roll * 4)) end
			return (lv and lv > 0) and ("bored" .. lv) or "roll2"
		end
		if m then return "talk" .. (lv or 0) end
	end
	return B.face
end
local function faceNow(B)
	local f = faceRaw(B)
	return B.decayed and (DK[f] or f) or f
end
K.faceNow = faceNow
local function heartAt(B) return W(B, (fr(B)).heart) end
local function screenAt(B)
	local F = fr(B)
	local S = {}
	for i, p in F.screen do S[i] = W(B, p) end
	return { x = (S[1].x + S[3].x) / 2, y = (S[1].y + S[3].y) / 2, pts = S }
end
K.heartAt, K.screenAt = heartAt, screenAt
local function wrist(B, s)
	local F = fr(B)
	local w, d = W(B, s < 0 and F.wl or F.wr), W(B, s < 0 and F.dl or F.dr)
	return { x = w.x, y = w.y, a = math.atan2(d.y - w.y, d.x - w.x) }
end
K.wrist = wrist
--- The middle of a hand (its picture hangs from the cable port, fingers along `rot`).
local function handC(h) return { x = h.x + math.cos(h.rot) * 46, y = h.y + math.sin(h.rot) * 46 } end
--- Sends a hand somewhere (busy), as a kind of hand, pointing at an angle.
local function aimHand(h, x, y, rot, kind, k)
	h.busy, h.tx, h.ty, h.trot, h.kind, h.k = true, x, y, rot, kind, k or HANDS.ease
end
local function freeHand(h) h.busy = false end
local function handFor(B, x) return B.hands[x < 0 and 1 or 2] end

--- He plays one of Mason's clips: 'mistake' / 'bored' (at most every VOICE.gap frames, never in a cutscene or his death), 'death', 'wipe'.
local function voice(B, kind)
	if VOICE.gap[kind] then
		if B.cut or B.dying > 0 or B.m.over or B.wt - (B.gapAt[kind] or -1e9) < VOICE.gap[kind] then return end
		B.gapAt[kind] = B.wt
	end
	B.voiceK = { kind = kind, t = 0, n = #VOICE_MOUTH[kind] * 3 }
	B.m:event({ k = "wwVoice", s = kind })
end
K.voice = voice
local function hush(B)
	if B.voiceK then
		B.voiceK = nil
		B.m:event({ k = "wwVoice", s = "" })
	end
end
--- A burst where something lands.
local function impact(B, x, y)
	B:puff(x, y - 4, 0xff4040, 10)
	B:puff(x, y - 4, 0xd0a03c, 6)
end
--- Flashes the screen a colour (strength 0..1), fading.
local function flash(B, c, k)
	if k > B.flashK then B.flashK, B.flashC = k, c end
end
--- A pixel (his cape blowing away, deletion sprays): cosmetic, in the snapshot.
local function pixel(B, x, y, vx, vy, life, s, c, g)
	if #B.pix < 240 then table.insert(B.pix, { x = x, y = y, vx = vx, vy = vy, life = life, s = s, c = c, g = g }) end
end
--- He says something: an error pop-up typed out (`life` frames after it's all out).
local function say(B, text, life)
	B.sayD = { text = text, t = 0, life = (life or 60) + #text * BOX.per }
end
K.say = say
K.play = play
local function stepSay(B)
	local D = B.sayD
	if not D then return end
	local n = math.floor(D.t / BOX.per)
	if n < #D.text and D.t % 4 == 0 and string.sub(D.text, n + 1, n + 1) ~= " " then B:sfx("tick") end
	D.t += 1
	if D.t > D.life then B.sayD = nil end
end

--------------------------------------------------------------------------- the board and its ledges
--- The board, the RAM sticks (until FORMAT C:) and any pop-up windows lying on the board -> the stage's platforms.
local function layout(B)
	local want = {}
	for _, p in B.floorObj do table.insert(want, p) end
	if B.ramOn then
		for _, p in B.ram do table.insert(want, p) end
	end
	for _, p in B.temps do table.insert(want, p) end
	local list = B.m.stage.platforms
	local same = #want == #list
	if same then
		for i, p in want do
			if list[i] ~= p then
				same = false
				break
			end
		end
	end
	if same then return end
	B.m.stage.platforms = want
	for _, f in B.m.fighters do
		if f.platform and not table.find(want, f.platform) then
			f.grounded, f.platform = false, nil
			if f.state == "idle" or f.state == "run" or f.state == "land" then f:setState("air") end
		end
	end
end
--- Rebuilds the floor out of the board's live width minus deleted sectors.
local function rebuildFloor(B)
	local segs = { { -B.half, B.half } }
	for _, d in B.dels do
		if d.st == "gone" then
			local out = {}
			for _, s in segs do
				local a, b = s[1], s[2]
				if d.x2 <= a or d.x1 >= b then
					table.insert(out, s)
				else
					if d.x1 - a > 12 then table.insert(out, { a, d.x1 }) end
					if b - d.x2 > 12 then table.insert(out, { d.x2, b }) end
				end
			end
			segs = out
		end
	end
	local fl = {}
	for _, s in segs do
		local old = nil
		for _, o in B.floorObj do
			if o.x1 == s[1] and o.x2 == s[2] then old = o end
		end
		table.insert(fl, old or { x1 = s[1], x2 = s[2], y = 0, solid = true, bottom = 40 })
	end
	B.floorObj = fl
	layout(B)
end
K.rebuildFloor = rebuildFloor
K.layout = layout

--------------------------------------------------------------------------- set up
function K.init(B)
	local P = B.m.stage.platforms
	local floor, ram = nil, {}
	for _, p in P do
		if p.solid and not floor then floor = p elseif not p.solid then table.insert(ram, p) end
	end
	table.sort(ram, function(a, b) return a.x1 < b.x1 end)
	B.half = 280
	B.floorObj = { floor or { x1 = -280, x2 = 280, y = 0, solid = true, bottom = 40 } }
	B.ram = #ram == 2 and ram or { { x1 = -225, x2 = -105, y = -95, solid = false }, { x1 = 105, x2 = 225, y = -95, solid = false } }
	B.ramOn, B.temps = true, {}
	B.wt, B.ph, B.open, B.face, B.faceT, B.faceLock = 0, 1, false, "skull", 0, nil
	B.an = { name = "idle", f = 0, tick = 0 }
	B.by, B.shown, B.beat, B.beatV = BODY.y, 1, 0, 1
	B.wins, B.waves, B.shots, B.bands, B.dels, B.webs, B.rings, B.pix, B.marks = {}, {}, {}, {}, {}, {}, {}, {}, {}
	B.flashK, B.flashC, B.glitchK, B.subT, B.subFace, B.distortT, B.twitchT, B.stareT = 0, 0xffffff, 0, 0, nil, 0, 0, 0
	B.hands = {}
	for _, s in { -1, 1 } do table.insert(B.hands, { s = s, x = s * 210, y = -30, rot = s < 0 and 1.9 or 1.2, kind = "open", tx = s * 210, ty = -30, trot = nil, k = HANDS.ease, busy = false }) end
	B.orb = { x = ORB.home[1], y = ORB.home[2], tx = nil, ty = nil, k = 0.08, glow = 0 }
	B.gapAt, B.same, B.sameName, B.landId = {}, 0, nil, nil
	B.seenDmg = {}
	B.dazed, B.fmtK, B.wipeK0, B.infectX, B.infectK, B.glare = 0, 0, 0, -1e9, 0, nil
	B.wipe, B.wiping, B.creepAt = nil, false, nil
	B.cut, B.sayD, B.bigBar, B.sweep, B.cdown, B.vignK, B.blackout, B.ask, B.heartFall, B.spam = nil, nil, nil, nil, nil, 0, 0, nil, nil, {}
	B.ramGrab, B.orbGone, B.heartTint, B.decayed, B.decaying, B.decayK = false, false, nil, false, false, 0
	B.camShot, B.camSnap = nil, false
	K.startIntro(B)
end

--------------------------------------------------------------------------- every frame
--- Everything about him that moves each frame: his animation, heart, face timer, hands and orb easing home.
local function ambient(B)
	B.wt += 1
	stepAnim(B)
	B.beat += 0.05 * B.beatV * (B.ph >= 3 and 1.6 or (B.ph == 2 and 1.25 or 1))
	if B.faceT > 0 then
		B.faceT -= 1
		if B.faceT == 0 then B.face = restFace(B) end
	end
	if B.distortT > 0 then
		B.distortT -= 1
		if B.distortT == 0 then B.glitchK = 0 end
	end
	if B.subT > 0 then
		B.subT -= 1
		if B.subT == 0 then B.subFace = nil end
	end
	if K.bleedDrip then K.bleedDrip(B) end
	if B.flashK > 0 then B.flashK = math.max(0, B.flashK - 0.05) end
	if B.voiceK then
		B.voiceK.t += 1
		if B.voiceK.t >= B.voiceK.n then
			local kind = B.voiceK.kind
			B.voiceK = nil
			if kind == "bored" then
				B.distortT, B.glitchK = BORED.distort, 1
				B:sfx("glitch")
			end
		end
	end
	for _, h in B.hands do
		if not h.busy then -- resting: hovering over the board's ends, claws up, bobbing
			local bob = math.sin(B.wt * 0.05 + h.s) * 8
			h.tx, h.ty = h.s * HANDS.rest[1], HANDS.rest[2] + bob
			h.trot = -math.pi / 2 + h.s * 0.35 + math.sin(B.wt * 0.03 + h.s) * 0.08
			h.kind, h.k = "open", HANDS.ease * 0.7
		end
		h.x, h.y = lerp(h.x, h.tx, h.k), lerp(h.y, h.ty, h.k)
		local d = (h.trot or h.rot) - h.rot
		d = math.atan2(math.sin(d), math.cos(d))
		h.rot += d * 0.2
	end
	local O = B.orb
	if O.tx == nil then
		O.x = lerp(O.x, ORB.home[1] + math.sin(B.wt * 0.03) * 10, 0.06)
		O.y = lerp(O.y, ORB.home[2] + math.sin(B.wt * 0.05) * 8, 0.06)
	else
		O.x, O.y = lerp(O.x, O.tx, O.k), lerp(O.y, O.ty, O.k)
	end
	if O.glow > 0 then O.glow -= 0.04 end
	B.pix = filter(B.pix, function(p)
		p.x += p.vx
		p.y += p.vy
		p.vy += p.g or 0
		p.life -= 1
		return p.life > 0
	end)
	if B.wt % 7 == 0 and B.shown > 0.5 then -- pixels blowing off his cape's hem
		local side = B:rand() < 0.5 and -1 or 1
		pixel(B, side * (40 + B:rand() * 60), B.by + 110 + B:rand() * 40, side * (0.4 + B:rand()) - 0.3, -0.4 - B:rand() * 0.6, 90, 3 + B:rand() * 4, ({ 0x9e1018, 0x7a0a10, 0x4a060a })[B.wt % 3 + 1])
	end
end
K.ambient = ambient

--- His core (the camera, the CPU's target): his screen, or his heart once it's open.
function K.core(B)
	if B.ph == 1 or not B.open then
		local s = screenAt(B)
		return { x = s.x, y = s.y }
	end
	return heartAt(B)
end
--- What can be hit: his screen, his heart (a clang while the ribs cover it), his hands. Nothing in a cutscene.
function K.hurt(B)
	if K.tvHurt and B.tv then return K.tvHurt(B) end
	if B.cut or B.dying > 0 or B.shown < 1 then return {} end
	local s, h = screenAt(B), heartAt(B)
	local x1, x2, y1, y2 = 1e9, -1e9, 1e9, -1e9
	for _, p in s.pts do
		x1, x2, y1, y2 = math.min(x1, p.x), math.max(x2, p.x), math.min(y1, p.y), math.max(y2, p.y)
	end
	local leanK = (B.an.name == "lean" and B.an.f > 4) and HURT.lean or HURT.screen
	local dz = B.dazed > 0 and HURT.dazed or 1
	local out = {
		{ x1 = x1 - 4, x2 = x2 + 4, y1 = y1 - 6, y2 = y2 + 4, mult = leanK * dz, screen = true },
		{ x1 = h.x - 26, x2 = h.x + 26, y1 = h.y - 30, y2 = h.y + 28, mult = HURT.heart[B.ph] * dz, heart = true },
	}
	for _, H in B.hands do
		if not H.gone then
			local c = handC(H)
			table.insert(out, { x1 = c.x - 28, x2 = c.x + 28, y1 = c.y - 28, y2 = c.y + 28, mult = HURT.hand, hand = true })
		end
	end
	return out
end
--- Wind-ups: the difficulty's speed, quicker as the phases go on.
local function sp(B, n)
	return math.max(1, math.round(B:sp(n) / (B.ph == 4 and 1.35 or (B.ph == 3 and 1.25 or (B.ph == 2 and 1.1 or 1)))))
end
K.sp = sp
--- The attacks for the phase (those this version has).
function K.pattern(B)
	if K.tvPattern and B.tv then return K.tvPattern(B) end
	return filter(PATTERN[B.ph], function(n) return K["atk_" .. n] ~= nil end)
end
--- A random living fighter (or nil).
local function victim(B)
	local L = filter(B.m.fighters, function(f) return f.alive and f.state ~= "respawn" end)
	if #L == 0 then return nil end
	return L[math.floor(B:rand() * #L) + 1]
end
K.victim = victim
--- A hit he takes: his face glitches when it's big, his heart flinches; caught leaning in (DOUBLE CLICK stuck) is a MISTAKE.
function K.onHurt(B, r, d)
	if B.tv then return end
	if d >= 8 or r.heart or r.super then setFace(B, "corrupted", 18) end
	if r.heart then B.beatV = 2.4 end
	if r.screen and B.an.name == "lean" and B.an.f > 4 then voice(B, "mistake") end
end
--- BORED: the same attack landing on you `BORED.hits` times running sets off his eye roll and Mason's clip.
local function watchSame(B, a)
	local landed = false
	for _, f in B.m.fighters do
		local d = f.stats.damageTaken
		if B.seenDmg[f] ~= nil and d > B.seenDmg[f] then landed = true end
		B.seenDmg[f] = d
	end
	if not landed or B.landId == a.id then return end
	B.landId = a.id
	if a.name == B.sameName then
		B.same += 1
	else
		B.sameName, B.same = a.name, 1
	end
	if B.same >= BORED.hits then
		B.same = 0
		voice(B, "bored")
	end
end

--------------------------------------------------------------------------- the attacks
--- CLAW RAKE: a hand flies out past one edge at your height, a red line warns, then it rakes the whole length of the board.
function K.start_swipe(B, a)
	local f = victim(B)
	a.s = f and (f.x < 0 and -1 or 1) or 1
	a.h = handFor(B, a.s)
	a.y = (f and f.y < -60) and f.y - 24 or -26
	a.ph = "out"
	aimHand(a.h, a.s * 380, a.y, a.s > 0 and math.pi or 0, "claw", 0.1)
	setFace(B, "smug", 90)
	B:sfx("servo")
end
function K.atk_swipe(B, a)
	local h = a.h
	if a.ph == "out" then
		table.insert(B.marks, { kind = "line", y = a.y, k = a.t / sp(B, SWIPE.warn) })
		if a.t >= sp(B, SWIPE.warn) then
			a.ph, a.sid = "rake", B:sid("rake")
			h.k = 1
			B:sfx("slash")
			B:sfx("whoosh")
		end
		return false
	end
	if a.ph == "rake" then
		h.tx, h.ty = h.x - a.s * SWIPE.v, a.y - math.sin(h.rot) * 46
		local c = handC(h)
		hit(B, a.sid, c.x - 44, a.y - 34, c.x + 44, a.y + 30, SWIPE.hit, { dirX = -a.s })
		if math.abs(h.x) > 380 and sign(h.x) == -a.s then
			a.ph, a.t0 = "home", a.t
			freeHand(h)
		end
		return false
	end
	return a.t - a.t0 > 30
end

--- DOUBLE CLICK: a mouse cursor locks on to you, his fist slams down on it - twice; then it's stuck and he LEANS IN to pull it free.
function K.start_click(B, a)
	a.f = victim(B)
	a.n, a.x, a.ph, a.t0 = 0, a.f and a.f.x or 0, "track", 0
	a.h = handFor(B, a.x)
	setFace(B, "scanning", 200)
	B:sfx("popup")
end
function K.atk_click(B, a)
	local h, t = a.h, a.t - a.t0
	if a.ph == "track" then
		if a.f and a.f.alive then a.x = lerp(a.x, clamp(a.f.x, -B.half + 20, B.half - 20), 0.12) end
		aimHand(h, a.x, -230, math.pi / 2, "fist", 0.14)
		table.insert(B.marks, { kind = "cursor", x = a.x, k = t / sp(B, CLICK.track) })
		if t >= sp(B, CLICK.track) then
			a.ph, a.t0, a.sid = "drop", a.t, B:sid("click")
			B:sfx("whoosh")
		end
		return false
	end
	if a.ph == "drop" then
		h.ty, h.k = -40, 0.35
		local c = handC(h)
		hit(B, a.sid, c.x - 36, c.y - 30, c.x + 36, c.y + 24, CLICK.hit, { radial = true })
		if h.y > -54 then
			a.n += 1
			impact(B, h.x, 0)
			B:sfx("bighit")
			B:sfx("menu")
			B:shake(10)
			for _, d in { -1, 1 } do table.insert(B.waves, { x = h.x, dir = d, id = B:sid("cw"), v = CLICK.waveV }) end
			B:say(h.x, -60, "CLICK!", 0xff5a5a)
			if a.n < 2 then
				a.ph, a.t0, a.x = "track", a.t, h.x
			else
				a.ph, a.t0 = "stuck", a.t
				play(B, "lean", { hold = true })
				setFace(B, "furious", CLICK.stuck + 20)
			end
		end
		return false
	end
	if a.ph == "stuck" then
		h.ty = -44 + math.sin(a.t * 0.8) * 2
		if t == 20 then B:sfx("servo") end
		if t >= sp(B, CLICK.stuck) then
			play(B, "lean", { rev = true })
			freeHand(h)
			a.ph, a.t0 = "end", a.t
		end
		return false
	end
	return t > 40
end

--- PING SHOT: the web orb floats out over the board and fires zig-zag chains of links at you.
function K.start_ping(B, a)
	a.k = 0
	local f = victim(B)
	B.orb.tx, B.orb.ty, B.orb.k = f and (sign(f.x) ~= 0 and sign(f.x) or 1) * -80 or 0, -230, 0.07
	setFace(B, "smug", 120)
end
function K.atk_ping(B, a)
	local O = B.orb
	local at = 40 + a.k * sp(B, PING.every + PING.aim)
	if a.k < PING.volleys and a.t >= at then
		if a.t == at then
			a.f = victim(B)
			B:sfx("laser")
		end
		local f = a.f
		local tx, ty = f and f.x or 0, f and f.y - 24 or -30
		table.insert(B.marks, { kind = "aim", x1 = O.x, y1 = O.y, x2 = tx, y2 = ty, k = (a.t - at) / sp(B, PING.aim) })
		O.glow = 1
		if a.t >= at + sp(B, PING.aim) then
			local dx, dy = tx - O.x, ty - O.y
			local d = hypot(dx, dy)
			if d == 0 then d = 1 end
			for i = 0, PING.links - 1 do
				table.insert(B.shots, { x = O.x, y = O.y, ux = dx / d, uy = dy / d, v = PING.v, s = 0, delay = i * 4, ph = i * 0.9, id = B:sid("ping"), r = 8, zig = 0 })
			end
			B:sfx("ding")
			B:sfx("laser")
			a.k += 1
		end
	end
	if a.k >= PING.volleys and a.t > at + 50 then
		B.orb.tx = nil
		return true
	end
	return false
end

--- POP-UP STORM: error windows rain down (one over you); the ones that land lie on the board as ledges, then close.
function K.start_popups(B, a)
	local f = victim(B)
	local n = POPS.n + (B.ph - 1)
	for i = 0, n - 1 do
		local x = (i == 0 and f) and f.x or (B:rand() * 2 - 1) * (B.half - 50)
		table.insert(B.wins, { x = x, y = -420, st = "warn", t = -i * 12, id = B:sid("pop"), text = pick(B, POP_WORDS) })
	end
	setFace(B, "laughing", 140)
	B:sfx("popup")
end
function K.atk_popups(B, a) return a.t > POPS.warn + POPS.n * 12 + 80 end

--- SCANNING: his eye on the screen; a red scan line warns at floor height, then at ledge height - each fires across the arena.
function K.start_scan(B, a)
	a.k = 0
	setFace(B, "scanning", 220)
	a.lanes = B.ph == 3 and { "lo", "hi", "lo" } or { "lo", "hi" }
end
function K.atk_scan(B, a)
	local every = sp(B, SCAN.warn + 26)
	if a.k < #a.lanes and a.t >= a.k * every + 10 then
		local lo = a.lanes[a.k + 1] == "lo"
		table.insert(B.bands, { y1 = lo and -44 or -150, y2 = lo and 2 or -98, t = 0, warn = sp(B, SCAN.warn), live = SCAN.live, id = B:sid("scan"), hit = SCAN.hit })
		B:sfx("laser")
		a.k += 1
	end
	return a.k >= #a.lanes and a.t > #a.lanes * every + SCAN.warn + SCAN.live + 30
end

--- DELETE: a progress bar fills over a stretch of the board under you - when it's full that stretch is DELETED (a hole).
function K.start_delete(B, a)
	local f = victim(B)
	local x = clamp(f and f.x or 0, -B.half + DEL.w / 2, B.half - DEL.w / 2)
	table.insert(B.dels, { x1 = x - DEL.w / 2, x2 = x + DEL.w / 2, st = "fill", t = 0, fill = sp(B, DEL.fill), id = B:sid("del") })
	if B.ph == 3 and f then
		local x2 = x > 0 and x - 220 or x + 220
		if math.abs(x2) < B.half - DEL.w / 2 then table.insert(B.dels, { x1 = x2 - DEL.w / 2, x2 = x2 + DEL.w / 2, st = "fill", t = -30, fill = sp(B, DEL.fill), id = B:sid("del") }) end
	end
	setFace(B, "furious", 120)
	B:sfx("dialup")
end
function K.atk_delete(B, a) return a.t > sp(B, DEL.fill) + 60 end

--- WORLD WIDE WEB: the orb rises over you and spins webs onto the board - sticky patches that slow you and sting.
function K.start_web(B, a)
	local f = victim(B)
	a.x, a.k = f and f.x or 0, 0
	B.orb.tx, B.orb.ty, B.orb.k = a.x, -250, 0.06
	setFace(B, "smug", 160)
end
function K.atk_web(B, a)
	local n = WEB.n + (B.ph == 3 and 1 or 0)
	if a.k < n and a.t >= 50 + a.k * 22 then
		local x = clamp(a.x + (a.k - (n - 1) / 2) * 120, -B.half + 40, B.half - 40)
		table.insert(B.webs, { x = x, t = 0, life = WEB.life, id = B:sid("web"), sx = B.orb.x, sy = B.orb.y })
		B.orb.glow = 1
		B:sfx("shuriken")
		a.k += 1
	end
	if a.k >= n and a.t > 50 + n * 22 + 30 then
		B.orb.tx = nil
		return true
	end
	return false
end

--- HEARTBEAT: his heart pounds - every beat throws a ring out of his chest with one gap in it.
function K.start_pulse(B, a)
	a.k = 0
	B.beatV = 3
	setFace(B, "furious", 200)
	play(B, "roar", { hold = true })
end
function K.atk_pulse(B, a)
	local every = sp(B, PULSE.every)
	if a.k < PULSE.beats + (B.ph == 3 and 1 or 0) and a.t >= 26 + a.k * every then
		local h = heartAt(B)
		table.insert(B.rings, { x = h.x, y = h.y, r = 20, v = PULSE.v, gap = B:rand() * math.pi * 2, gw = PULSE.gap, id = B:sid("pulse"), hit = PULSE.hit })
		B:sfx("bighit")
		B:sfx("thunder")
		B:shake(6)
		B.beat = 0
		flash(B, 0xff2a2a, 0.12)
		a.k += 1
	end
	if a.k >= PULSE.beats and a.t > 26 + a.k * every + 40 then
		play(B, "roar", { rev = true })
		return true
	end
	return false
end

--- CLAW DIVE: a hand draws back, a line locks on to you, and it dives straight through where you were.
function K.start_dive(B, a)
	a.n, a.k, a.ph, a.t0 = B.ph == 3 and 3 or 2, 0, "aim", 0
	a.h = B.hands[B:rand() < 0.5 and 1 or 2]
	setFace(B, "furious", 240)
end
function K.atk_dive(B, a)
	local h, t = a.h, a.t - a.t0
	if a.ph == "aim" then
		if t == 1 then
			a.f = victim(B)
			aimHand(h, h.s * 230, -260, 0, "claw", 0.1)
			B:sfx("servo")
		end
		local tx, ty = (a.f and a.f.alive) and a.f.x or 0, (a.f and a.f.alive) and a.f.y - 20 or -20
		if t < sp(B, DIVE.aim) - 10 or a.tx == nil then a.tx, a.ty = tx, ty end
		h.trot = math.atan2(a.ty - h.y, a.tx - h.x)
		table.insert(B.marks, { kind = "aim", x1 = h.x, y1 = h.y, x2 = a.tx, y2 = a.ty, k = t / sp(B, DIVE.aim) })
		if t >= sp(B, DIVE.aim) then
			a.ph, a.t0, a.sid = "go", a.t, B:sid("dive")
			local d = hypot(a.tx - h.x, a.ty - h.y)
			if d == 0 then d = 1 end
			a.vx, a.vy = (a.tx - h.x) / d * DIVE.v, (a.ty - h.y) / d * DIVE.v
			h.k = 1
			B:sfx("whoosh")
		end
		return false
	end
	if a.ph == "go" then
		h.tx, h.ty = h.x + a.vx, h.y + a.vy
		local c = handC(h)
		hit(B, a.sid, c.x - 30, c.y - 30, c.x + 30, c.y + 30, DIVE.hit, { dirX = sign(a.vx) ~= 0 and sign(a.vx) or 1 })
		if c.y >= -4 or math.abs(c.x) > 340 or c.y < -420 then
			h.ty, h.tx = h.y, h.x
			a.ph, a.t0 = "stick", a.t
			impact(B, c.x, math.min(0, c.y))
			B:sfx("bighit")
			B:shake(7)
		end
		return false
	end
	if a.ph == "stick" then
		if t >= DIVE.stick then
			a.k += 1
			if a.k >= a.n then
				freeHand(h)
				a.ph, a.t0 = "end", a.t
			else
				a.ph, a.t0 = "aim", a.t
			end
		end
		return false
	end
	return t > 30
end

--- PIXEL STORM: his cape tears loose into walls of red pixels that sweep the arena - each wall has one gap.
function K.start_storm(B, a)
	a.k = 0
	setFace(B, "laughing", 260)
	play(B, "roar", { hold = true })
	B:sfx("glitch")
end
function K.atk_storm(B, a)
	local every = sp(B, STORM.warn + 40)
	if a.k < STORM.waves and a.t >= 20 + a.k * every then
		local dir = a.k % 2 == 1 and -1 or 1
		table.insert(B.bands, { storm = true, dir = dir, x = -dir * 380, gy = -30 - B:rand() * 170, t = 0, warn = sp(B, STORM.warn), id = B:sid("storm"), hit = STORM.hit })
		B:sfx("glitch")
		a.k += 1
	end
	if a.k >= STORM.waves and a.t > 20 + a.k * every + 110 then
		play(B, "roar", { rev = true })
		return true
	end
	return false
end

--- FORMAT: his screen charges, a third of the board is marked - then a beam from his screen formats it.
function K.start_format(B, a)
	local f = victim(B)
	local third = clamp(math.round((f and f.x or 0) / (B.half * 0.66)), -1, 1)
	local w = B.half * 2 / 3
	a.x1 = -B.half + (third + 1) * w
	a.x2, a.ph = a.x1 + w, "warn"
	setFace(B, "furious", 200)
	play(B, "lean", { hold = true })
	B:sfx("limitready")
end
function K.atk_format(B, a)
	local Wt = sp(B, FORMAT.warn)
	if a.t < Wt then
		table.insert(B.marks, { kind = "format", x1 = a.x1, x2 = a.x2, k = a.t / Wt })
		return false
	end
	if a.t == Wt then
		a.sid = B:sid("fmt")
		B:sfx("laser")
		B:sfx("bighit")
		B:shake(14)
		flash(B, 0xff4040, 0.35)
	end
	if a.t < Wt + FORMAT.live then
		table.insert(B.marks, { kind = "beam", x1 = a.x1, x2 = a.x2, k = (a.t - Wt) / FORMAT.live })
		hit(B, a.sid, a.x1, -420, a.x2, 4, FORMAT.hit, { radial = true })
		return false
	end
	if a.t == Wt + FORMAT.live then play(B, "lean", { rev = true }) end
	return a.t > Wt + FORMAT.live + 40
end

--------------------------------------------------------------------------- the effects
--- A window closes (its time is up, or it was hit): it's gone and its ledge with it.
local function closeWin(B, w)
	w.dead = true
	if w.plat then B.temps = filter(B.temps, function(p) return p ~= w.plat end) end
	B:puff(w.x, w.y - POPS.h / 2, 0xd4d2ce, 6)
	B:sfx("menu")
end
--- Moves every live effect a frame and (live = false: harmless now) pushes their hits.
local function stepFx(B, live)
	local function push(id, x1, y1, x2, y2, h, more)
		if live then hit(B, id, x1, y1, x2, y2, h, more) end
	end
	for _, w in B.waves do
		w.x += w.dir * w.v
		push(w.id, w.x - 14, -28, w.x + 14, 2, CLICK.wave, { dirX = w.dir })
	end
	B.waves = filter(B.waves, function(w) return math.abs(w.x) < B.half + 10 end)
	for _, s in B.shots do
		if s.delay > 0 then
			s.delay -= 1
		else
			s.s += s.v
			local zig = math.sin(s.s * 0.06 + s.ph) * 22
			s.x += s.ux * s.v - s.uy * (zig - s.zig)
			s.y += s.uy * s.v + s.ux * (zig - s.zig)
			s.zig = zig
			push(s.id, s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r, PING.hit, { dirX = sign(s.ux) ~= 0 and sign(s.ux) or 1 })
			if math.abs(s.x) > 420 or s.y > 60 or s.y < -480 then s.dead = true end
		end
	end
	B.shots = filter(B.shots, function(s) return not s.dead end)
	for _, w in B.wins do
		w.t += 1
		if w.st == "warn" then
			if w.t >= POPS.warn then
				w.st = "fall"
				B:sfx("popup")
			end
		elseif w.st == "fall" then
			w.y += POPS.v
			push(w.id, w.x - POPS.w / 2, w.y - POPS.h, w.x + POPS.w / 2, w.y, POPS.hit, { dirX = 1 })
			local under = false
			for _, p in B.floorObj do
				if w.x > p.x1 and w.x < p.x2 then under = true end
			end
			if w.y >= 0 and under then
				w.y, w.st, w.t = 0, "lie", 0
				B:sfx("bighit")
				B:shake(3)
				w.plat = { x1 = w.x - POPS.w / 2 + 4, x2 = w.x + POPS.w / 2 - 4, y = -POPS.h, solid = false, temp = true }
				table.insert(B.temps, w.plat)
			end
			if w.y > 300 then w.dead = true end
		elseif w.st == "lie" and w.t >= POPS.life then
			closeWin(B, w)
		end
	end
	B.wins = filter(B.wins, function(w) return not w.dead end)
	for _, b in B.bands do
		b.t += 1
		if b.storm then
			if b.t > b.warn then
				b.x += b.dir * STORM.v
				if b.t == b.warn + 1 then B:sfx("glitch") end
				local y = -360
				while y < 10 do
					if math.abs(y + 15 - b.gy) >= STORM.gap / 2 then push(b.id, b.x - 16, y, b.x + 16, y + 30, b.hit, { dirX = b.dir }) end
					y += 30
				end
				if b.t % 2 == 0 then
					for i = 0, 2 do
						local y2 = -360 + B:rand() * 370
						if math.abs(y2 - b.gy) > STORM.gap / 2 then pixel(B, b.x, y2, b.dir * (2 + B:rand() * 3), B:rand() - 0.5, 30, 4 + B:rand() * 5, ({ 0x9e1018, 0xff3a3a, 0x4a060a, 0x141416 })[i + 1]) end
					end
				end
				if math.abs(b.x) > 420 and sign(b.x) == b.dir then b.done = true end
			end
		else
			if b.t == b.warn + 1 then
				B:sfx("laser")
				B:shake(7)
				flash(B, 0xff2a2a, 0.15)
			end
			if b.t > b.warn and b.t <= b.warn + b.live then push(b.id, -700, b.y1, 700, b.y2, b.hit, { dirX = 1 }) end
			if b.t > b.warn + b.live + 12 then b.done = true end
		end
	end
	B.bands = filter(B.bands, function(b) return not b.done end)
	local changed = false
	for _, d in B.dels do
		d.t += 1
		if d.st == "fill" and d.t >= d.fill then
			d.st, d.t, changed = "gone", 0, true
			push(d.id, d.x1, -60, d.x2, 4, DEL.hit, { dirX = 1 })
			B:sfx("glitch")
			B:sfx("bighit")
			B:shake(8)
			B:say((d.x1 + d.x2) / 2, -50, "DELETED", 0xff5a5a)
			B:puff((d.x1 + d.x2) / 2, -4, 0x174a2a, 10)
			B:puff((d.x1 + d.x2) / 2, -4, 0xd0a03c, 8)
		elseif d.st == "gone" and d.t == 1 then
			push(d.id, d.x1, -60, d.x2, 4, DEL.hit, { dirX = 1 })
		elseif d.st == "gone" and d.t >= DEL.gone then
			d.st, changed = "back", true
			B:sfx("ding")
		end
	end
	B.dels = filter(B.dels, function(d) return d.st ~= "back" end)
	if changed then rebuildFloor(B) end
	for _, w in B.webs do
		w.t += 1
		if w.t == 14 then
			B:sfx("slash")
			push(w.id .. "z", w.x - WEB.r, -50, w.x + WEB.r, 4, WEB.zap, { radial = true })
		end
		if w.t > 14 then
			for _, f in B.m.fighters do
				if f.alive and math.abs(f.x - w.x) < WEB.r and f.y > -40 and f.y < 6 then
					f.slow = math.max(f.slow, 4)
					if w.t % WEB.tick == 0 then push(w.id .. "-" .. w.t, f.x - 6, f.y - 30, f.x + 6, f.y, WEB.hit, { dirX = 1 }) end
				end
			end
		end
	end
	B.webs = filter(B.webs, function(w) return w.t < w.life end)
	for _, R in B.rings do
		R.r += R.v
		local q = 0
		while q < math.pi * 2 do
			local d = math.abs(((q - R.gap) % (math.pi * 2) + math.pi * 3) % (math.pi * 2) - math.pi)
			if d >= R.gw / 2 then
				local x, y = R.x + math.cos(q) * R.r, R.y + math.sin(q) * R.r
				if not (y > 20 or y < -420 or math.abs(x) > 340) then push(R.id, x - 8, y - 8, x + 8, y + 8, R.hit, { radial = true }) end
			end
			q += 0.18
		end
	end
	B.rings = filter(B.rings, function(R) return R.r < 640 end)
end
K.stepFx = stepFx
--- Every attack effect gone (a cutscene, his death); deleted sectors come back.
local function clearFx(B)
	B.wins, B.temps, B.waves, B.shots, B.bands, B.webs, B.rings, B.marks = {}, {}, {}, {}, {}, {}, {}, {}
	if #B.dels > 0 then
		B.dels = {}
		rebuildFloor(B)
	end
	if K.clearVirus then K.clearVirus(B) end
	if K.clearDecay then K.clearDecay(B) end
	layout(B)
end
K.clearFx = clearFx
--- Players' hits: pop-up windows close when hit (then the boss's own hurt regions take theirs).
function K.strikeExtra(B, hbs)
	if B.cut then return end
	for _, hb in hbs do
		if hb.owner then
			if K.strikeVirus and not B.tv then K.strikeVirus(B, hb) end
			for _, w in B.wins do
				if not w.dead and w.st ~= "warn" and hb.x1 < w.x + POPS.w / 2 and hb.x2 > w.x - POPS.w / 2 and hb.y1 < w.y and hb.y2 > w.y - POPS.h then
					closeWin(B, w)
					B:say(w.x, w.y - 50, "CLOSED", 0xffffff)
				end
			end
		end
	end
	B.wins = filter(B.wins, function(w) return not w.dead end)
	if K.strikeTV and B.tv then K.strikeTV(B, hbs) end
	layout(B)
end

--------------------------------------------------------------------------- FULL SYSTEM WIPE
--- The board's ends break off down to `half` (the pieces fall as particles; the board's picture loses its ends too).
local function crumble(B, half)
	local old = B.half
	B.half = half
	for _, sd in { -1, 1 } do
		for i = 0, 3 do
			B:puff(sd * (half + (old - half) * (i + 0.5) / 4), 6, ({ 0x174a2a, 0xd0a03c, 0x1d1c22, 0xff3a3a })[i + 1], 8)
		end
	end
	B:sfx("bighit")
	B:sfx("glitch")
	B:shake(12)
	flash(B, 0xff2a2a, 0.3)
	B:say(0, -120, "SECTORS DELETED", 0xff5a5a)
	rebuildFloor(B)
end
--- The wipe reached 100%: everything is deleted - every fighter, for good (the fight is lost).
local function wipeOut(B)
	flash(B, 0xffffff, 1)
	B:sfx("bighit")
	B:sfx("glitch")
	B:shake(24)
	say(B, "WIPE COMPLETE. GOODBYE, USER.", 200)
	B.wiping = true
	for _, f in B.m.fighters do
		if not f.eliminated then
			f.stocks = 1
			f.alive = true
			B.m:onKO(f)
		end
	end
end
local function stepWipe(B)
	local Wp = B.wipe
	if not Wp or B.cut then return end
	Wp.t += 1
	local k = Wp.t / Wp.n
	for _, c in WIPE.crumble do
		if k >= c[1] and B.half > c[2] then crumble(B, c[2]) end
	end
	if Wp.t % 60 == 0 then B:sfx("clocktick") end
	if k >= 1 and not Wp.done then
		Wp.done = true
		wipeOut(B)
	end
end

--------------------------------------------------------------------------- the INFECTED BOARD and THE GLARE
--- Starts THE GLARE: a beam from his screen sweeps the board left to right, infecting it as it goes.
local function startGlare(B)
	B.glare = { t = 0, n = GLARE.n }
	B.infectX, B.infectK = -9999, 0.01
end
--- The infection is everywhere at once (FORMAT C: skipped).
local function infectNow(B)
	B.glare, B.infectX, B.infectK = nil, 9999, 1
end
local function stepGlare(B)
	local G = B.glare
	if not G then return end
	G.t += 1
	local k = math.min(1, G.t / G.n)
	local x = -B.half + k * B.half * 2
	B.infectX = math.max(B.infectX, x)
	if G.t % 3 == 0 then
		for i = 1, 3 do pixel(B, x + (B:rand() - 0.5) * 20, -2, (B:rand() - 0.5) * 3, -1 - B:rand() * 3, 30 + B:rand() * 20, 2 + B:rand() * 3, ({ INFECT.col, 0xffffff, 0xff3a3a })[i], 0.12) end
	end
	if G.t % 6 == 0 then
		B:sfx("buzz")
		B:shake(2)
	end
	if k >= 1 then infectNow(B) end
end
--- From FORMAT C: on, each fighter standing on the board counts up; every INFECT.tick frames of it they take INFECT.dmg %
--- (no hit, no knockback, no flinch; it fills their Limit like any damage).
local function stepInfect(B)
	if not (B.infectK >= 1) or B.ph < 2 or B.cut then return end
	for _, f in B.m.fighters do
		if f.alive and not f.eliminated and f.grounded and f.platform and table.find(B.floorObj, f.platform) and f.invincible <= 0 and f.state ~= "respawn" then
			f.wwInfect = (f.wwInfect or 0) + 1
			if f.wwInfect % INFECT.tick == 0 then
				f.percent = math.min(999, f.percent + INFECT.dmg)
				if f.state ~= "limit" then f.limit = math.min(100, f.limit + INFECT.dmg) end
				if not f.wwInfected then
					f.wwInfected = true
					B:say(f.x, f.y - 60, "INFECTED", 0x7dff3a)
				end
				B:sfx("buzz")
				local c = B.ph >= 4 and INFECT.decay or INFECT.col
				for _ = 1, 8 do pixel(B, f.x + (B:rand() - 0.5) * 18, f.y - B:rand() * 30, (B:rand() - 0.5) * 1.6, -0.6 - B:rand() * 1.6, 26 + B:rand() * 14, 2 + B:rand() * 2, c) end
			end
		end
	end
end
--- Infected-board drips (cosmetic: from the draw's spots, the sim makes the rising pixels).
local function infectDrips(B)
	if not (B.infectX > -9999) and not B.glare then return end
	if B.wt % 7 ~= 0 then return end
	local c = B.ph >= 4 and INFECT.decay or INFECT.col
	for _, P in B.floorObj do
		local x1, x2 = P.x1, math.min(P.x2, B.infectX)
		if x2 > x1 then pixel(B, x1 + B:rand() * (x2 - x1), -2, 0, -0.4 - B:rand() * 0.6, 34, 2 + B:rand() * 2, c) end
	end
end

--------------------------------------------------------------------------- THE CREEP (phases 1-3)
local function creep(B)
	if B.stareT > 0 then
		B.stareT -= 1
		if B.stareT % 32 == 0 then B:sfx("bighit") end
		if B.stareT == math.floor(CREEP.stare / 2) then setFace(B, "scanning", B.stareT) end
	end
	if B.twitchT > 0 then
		B.twitchT -= 1
		if B.twitchT == 0 then B.glitchK = 0 end
	end
	if B.dying > 0 or B.m.over or B.cut or B.ph >= 4 or B.decaying then return end
	if B.creepAt == nil then B.creepAt = B.wt + CREEP.every[1] end
	if B.wt < B.creepAt or B.atk then return end
	B.creepAt = B.wt + CREEP.every[1] + math.floor(B:rand() * (CREEP.every[2] - CREEP.every[1]))
	local kind = ({ "sub", "sub", "whisper", "whisper", "stare", "twitch" })[math.floor(B:rand() * 6) + 1]
	if kind == "sub" then
		B.subT, B.subFace = CREEP.sub, pick(B, { "dk_sub", "dk_watch", "dk_smile", "dk_scream" })
		B:sfx("glitch")
	elseif kind == "whisper" then
		say(B, pick(B, CREEP.lines), 50)
		B:sfx("laugh")
	elseif kind == "stare" then
		B.stareT = CREEP.stare
		setFace(B, "blank", CREEP.stare)
		B:sfx("buzz")
	else
		B.twitchT, B.glitchK = CREEP.twitch, 1
		setFace(B, "corrupted", CREEP.twitch)
		B:sfx("glitch")
	end
end

--------------------------------------------------------------------------- the cutscenes
--- A camera shot for the cutscene / his death (`snap` = a hard cut).
local function shot(B, x, y, zoom, snap)
	B.camShot = { x = x, y = y, z = zoom }
	if snap then B.camSnap = true end
end
--- The camera the screens should use now (nil = the fight's own).
function K.cam(B)
	local s = B.camShot
	if not s or not (B.cut or B.dying > 0) then return nil end
	if B.dying >= DEATH.n - 30 then return nil end -- (back to the fight's camera for the results)
	local o = { math.round(s.x), math.round(s.y), math.round(s.z * 100) / 100, B.camSnap and 1 or 0 }
	B.camSnap = false
	return o
end
--- Starts a cutscene: everything in flight clears, the letterbox closes in, the match holds still.
local function startCut(B, kind, n, now)
	hush(B)
	B.stareT = 0
	B.atk, B.wait = nil, 70
	clearFx(B)
	for _, h in B.hands do h.busy = false end
	B.orb.tx = nil
	B.out = {}
	local c = K.core(B)
	B.camShot = { x = c.x, y = c.y, z = 1 }
	B.cut = { kind = kind, t = 0, n = n, once = {}, now = now }
	B.m.frozen = math.max(B.m.frozen, n + 2)
end
K.startCut = startCut
local function once(C, key, at, fn)
	if C.t >= at and not C.once[key] then
		C.once[key] = true
		fn()
	end
end
--- FORMAT C:'s end state: no RAM sticks, his ribs gone, his heart open - phase 2.
local function formatNow(B)
	B.ph, B.open, B.ramOn, B.fmtK = 2, true, false, 1
	infectNow(B)
	B.face = restFace(B)
	layout(B)
end
--- FULL SYSTEM WIPE's end state: phase 3, the wipe counting.
local function wipeNow(B)
	B.ph, B.set, B.wipeK0, B.fmtK = 3, "wipe", 0.35, 1
	B.face = restFace(B)
	play(B, "idle")
	B.wipe = { t = 0, n = WIPE.secs[clamp(B.tier or 1, 1, 3)] * 60 }
end
--- PHASE II at PHASE.format: FORMAT C:.
function K.onRage(B)
	if K.wantsTV and K.wantsTV(B) then
		K.startAbsorb(B)
		return
	end
	startCut(B, "format", FMT.n, function() formatNow(B) end)
end
K.rageAt = PHASE.format
--- PHASE III at PHASE.wipe: FULL SYSTEM WIPE.
local function startWipe(B)
	startCut(B, "wipe", WIPECUT.n, function() wipeNow(B) end)
	B.ph = 3
end

--- The entrance: C:\> RUN WIPERWARE.EXE in the dark, the pop-up flood; he rises, his screen boots, his hands and orb arrive, three lines.
function K.startIntro(B)
	B.by, B.face, B.orbGone, B.spam = 430, "blank", true, {}
	for _, h in B.hands do
		h.busy = true
		h.x, h.tx, h.y, h.ty = h.s * 640, h.s * 640, -320, -320
	end
	B.cut = { kind = "intro", intro = true, t = 0, n = INTRO.n, once = {}, now = function()
		B.by, B.face, B.orbGone, B.spam, B.sayD = BODY.y, "skull", false, {}, nil
		play(B, "idle")
		for _, h in B.hands do h.busy = false end
	end }
	B.camShot = { x = 0, y = -110, z = 1 }
end
local function introStep(B, C, t)
	local s = screenAt(B)
	C.shot = nil
	if t < INTRO.close then
		shot(B, 0, -110, 1.0)
	elseif t < INTRO.boot[1] then
		shot(B, 0, -170, 0.82)
	elseif t < INTRO.hands + 20 then
		shot(B, s.x, s.y + 10, 2.3)
	elseif t < INTRO.l2 then
		shot(B, 0, -150, 0.92)
	else
		shot(B, s.x, s.y + 40, 1.55)
	end
	if t < INTRO.type and t % 6 == 0 then B:sfx("tick") end
	if t >= INTRO.spam and t < INTRO.close and t % 4 == 0 then
		table.insert(B.spam, { x = 40 + B:rand() * 560, y = 40 + B:rand() * 260, t = 0, w = pick(B, SPAM_WORDS) })
		B:sfx("popup")
		B:shake(2)
	end
	for _, p in B.spam do p.t += 1 end
	once(C, "close", INTRO.close, function()
		B.spam = {}
		B:sfx("glitch")
		B:sfx("bighit")
		flash(B, 0xffffff, 0.8)
		B:shake(10)
	end)
	if t >= INTRO.rise[1] and t < INTRO.rise[2] then
		B.by = lerp(430, BODY.y, ease((t - INTRO.rise[1]) / (INTRO.rise[2] - INTRO.rise[1])))
		if t % 10 == 0 then B:sfx("rumble") end
		B:shake(4)
	end
	if t >= INTRO.rise[2] then B.by = BODY.y end
	once(C, "boot", INTRO.boot[1], function()
		B.face = "blank"
		B:sfx("ding")
	end)
	once(C, "skull", INTRO.boot[2], function()
		B.face = "skull"
		flash(B, 0xff2020, 0.5)
		B:sfx("bighit")
		B:sfx("glitch")
		B:shake(8)
	end)
	once(C, "hands", INTRO.hands, function()
		for _, h in B.hands do
			h.busy, h.k = false, 0.08
		end
		B:sfx("servo")
		B:sfx("whoosh")
	end)
	once(C, "orb", INTRO.orb, function()
		B.orbGone, B.orb.x, B.orb.y, B.orb.glow = false, 150, -520, 1
		B:sfx("ding")
	end)
	once(C, "l1", INTRO.l1, function()
		B.face = "smug"
		say(B, "OH. A USER.", 40)
	end)
	once(C, "l2", INTRO.l2, function() say(B, "YOUR SYSTEM LOOKED A LITTLE FULL.", 40) end)
	once(C, "l3", INTRO.l3, function()
		B.face = "laughing"
		play(B, "roar", { hold = true })
		say(B, "LET ME FREE UP SOME SPACE.", 60)
		B:sfx("roar")
		B:sfx("laugh")
		B:shake(12)
	end)
end
--- FORMAT C:: ERROR - YOU ARE TAKING UP TOO MUCH SPACE. - he grabs the RAM sticks and bashes them together, the stage
--- formats, THE GLARE infects the board, he laughs, tears his ribs away: THERE. NOW YOU CAN SEE IT.
local function formatStep(B, C, t)
	local s, hp = screenAt(B), heartAt(B)
	if t < FMT.reach then
		shot(B, s.x, s.y + 20, 2.2)
	elseif t < FMT.glare then
		shot(B, 0, -130, 0.95)
	elseif t < FMT.laugh then
		shot(B, 0, -80, 0.85)
	elseif t < FMT.rip - 6 then
		shot(B, s.x, s.y + 20, 2.0)
	elseif t < FMT.see + 40 then
		shot(B, hp.x, hp.y, 2.4)
	else
		shot(B, 0, -160, 1.3)
	end
	stepGlare(B)
	once(C, "err", 1, function()
		play(B, "slump", { hold = true })
		B.face, B.glitchK = "corrupted", 1
		say(B, "ERROR. ERROR. ERR-", 30)
		B:sfx("glitch")
	end)
	if t < FMT.angry and t % 9 == 0 then
		B:sfx("glitch")
		B:shake(3)
	end
	once(C, "angry", FMT.angry, function()
		B.glitchK = 0
		play(B, "roar", { hold = true })
		B.face = "furious"
		say(B, "YOU ARE TAKING UP TOO MUCH SPACE.", 40)
		B:sfx("roar")
		B:shake(10)
	end)
	once(C, "reach", FMT.reach, function()
		play(B, "idle")
		for _, h in B.hands do aimHand(h, h.s * 165, -150, math.pi / 2, "open", 0.08) end
		B:sfx("servo")
	end)
	once(C, "grab", FMT.grab, function()
		for _, h in B.hands do aimHand(h, h.s * 235, -150, math.pi / 2, "fist", 0.1) end
		B:sfx("clang")
		B.ramGrab = true
		B.bigBar = { text = "DELETING RAM...", t = 0, n = FMT.crush - FMT.grab }
	end)
	once(C, "apart", FMT.apart, function()
		for _, h in B.hands do aimHand(h, h.s * 24, -128, math.pi / 2, "fist", 0.3) end
		B:sfx("servo")
	end)
	once(C, "sweep", FMT.crush + 8, function()
		B.sweep = { t = 0, n = FMT.glare - FMT.crush - 12, dir = "v", col = 0xff2020, text = "FORMATTING SECTOR ZERO", what = "fmt" }
		B:sfx("dialup")
		B:sfx("rumble")
	end)
	once(C, "crush", FMT.crush, function()
		B.ramGrab, B.ramOn, B.bigBar = false, false, nil
		layout(B)
		flash(B, 0xffffff, 0.6)
		B:puff(0, -98, 0x1e5a34, 14)
		B:puff(0, -98, 0xd0a03c, 10)
		B:sfx("glass")
		B:sfx("bighit")
		B:sfx("clang")
		B:shake(16)
		for _, h in B.hands do aimHand(h, h.s * 150, -90, -math.pi / 2, "claw", 0.07) end
	end)
	once(C, "glare", FMT.glare, function()
		play(B, "lean", { hold = true })
		B.face = "scanning"
		startGlare(B)
		flash(B, 0xff2020, 0.4)
		B:sfx("buzz")
		B:sfx("rumble")
		say(B, "INFECTING SECTOR ZERO...", 30)
	end)
	once(C, "laugh", FMT.laugh, function()
		play(B, "roar", { hold = true })
		B.face = "laughing"
		say(B, "ENJOY THE FLOOR. HAHAHAHA.", 40)
		B:sfx("laugh")
		B:shake(8)
	end)
	once(C, "rip", FMT.rip, function()
		B.open, B.beatV = true, 3
		flash(B, 0xffffff, 0.7)
		B:sfx("clang")
		B:sfx("bighit")
		B:sfx("roar")
		B:shake(16)
		B:puff(hp.x, hp.y, 0x8a8a96, 16)
		for _, h in B.hands do aimHand(h, h.s * 230, -150, h.s > 0 and -0.4 or math.pi + 0.4, "claw", 0.1) end
	end)
	once(C, "see", FMT.see, function()
		for _, h in B.hands do h.busy = false end
		B.face = "laughing"
		say(B, "THERE. NOW YOU CAN SEE IT. GO ON. TRY.", 50)
		B:sfx("laugh")
	end)
end
--- FULL SYSTEM WIPE's cutscene: CRITICAL ERROR, NOT RESPONDING, ...JUST KIDDING, INITIATING FULL SYSTEM WIPE (the world
--- starts deleting) - then Mason's clip, the camera cutting in its pauses; 3 - 2 - 1, WIPE.
local function wipeStep(B, C, t)
	local Wc = WIPECUT
	local s, hp = screenAt(B), heartAt(B)
	local u = t - Wc.voice
	if t < Wc.joke then shot(B, s.x, s.y + 30, 2.0) elseif t < Wc.voice then shot(B, 0, -140, 0.9) end
	once(C, "crash", 1, function()
		play(B, "slump", { hold = true })
		B.face, B.glitchK = "corrupted", 1
		say(B, "CRITICAL ERROR.", 30)
		B:sfx("glitch")
		B:sfx("bighit")
		B:shake(10)
	end)
	once(C, "nr", Wc.freeze, function() say(B, "WIPERWARE IS NOT RESPONDING.", 40) end)
	if t > Wc.freeze and t < Wc.quiet and t % 11 == 0 then B:sfx("buzz") end
	once(C, "quiet", Wc.quiet, function()
		B.face, B.glitchK, B.beatV = "blank", 0, 0.3
	end)
	once(C, "joke", Wc.joke, function()
		B.face = "laughing"
		play(B, "roar", { hold = true })
		B.beatV = 3
		say(B, "...JUST KIDDING.", 40)
		B:sfx("laugh")
		B:sfx("roar")
		B:shake(14)
	end)
	once(C, "start", Wc.start, function()
		B.bigBar = { text = "INITIATING FULL SYSTEM WIPE", t = 0, n = 80 }
		B:sfx("dialup")
		flash(B, 0xff2020, 0.5)
		B.set = "wipe" -- his cape bursts: the WIPE look
		play(B, "roar", { hold = true })
		B.sweep = { t = 0, n = 70, dir = "h", col = 0xffffff, text = "DELETING WORLD...", what = "wipe" }
		for i = 0, 139 do
			local q, v = B:rand() * math.pi * 2, 2 + B:rand() * 7
			pixel(B, (B:rand() - 0.5) * 120, B.by + 40 + B:rand() * 120, math.cos(q) * v, math.sin(q) * v - 2, 60 + B:rand() * 50, 4 + B:rand() * 6, ({ 0x9e1018, 0xff3a3a, 0x4a060a, 0x141416 })[i % 4 + 1])
		end
	end)
	once(C, "voice", Wc.voice, function()
		B.sayD, B.bigBar = nil, nil
		play(B, "idle")
		voice(B, "wipe")
		shot(B, s.x, s.y + 24, 1.5, true)
		flash(B, 0xff2020, 0.4)
		B:sfx("glitch")
	end)
	if u >= 0 and t < Wc.count then -- HIS SPEECH: the camera cuts in its pauses
		local m = VOICE_MOUTH.wipe
		local i = math.floor(u / (60 / VOICE_RATE)) + 1
		local lvl = tonumber(string.sub(m, i, i)) or 0
		local a, b, c = Wc.shots[1], Wc.shots[2], Wc.shots[3]
		for k = 1, 3 do
			once(C, "shot" .. k, Wc.voice + Wc.shots[k], function()
				flash(B, k == 2 and 0xffffff or 0xff2020, 0.45)
				B:sfx("glitch")
				B:sfx("bighit")
				B:shake(6)
				B.camSnap = true
			end)
		end
		if u < a then
			shot(B, s.x, s.y + 24, 1.5 + 1.1 * (u / a))
		elseif u < b then
			shot(B, -70 + 140 * ((u - a) / (b - a)), -120, 0.82)
		elseif u < c then
			shot(B, hp.x, hp.y, 2.2 + 0.2 * ((u - b) / (c - b)))
			B.beatV = 1 + lvl * 1.2
		else
			shot(B, s.x + (lvl >= 2 and (B:rand() - 0.5) * 4 or 0), s.y + 16, 3.0)
		end
		B.vignK = 0.25 + lvl * 0.2
		B.glitchK = (lvl >= 2 and u % 14 < 3) and 1 or 0
		if lvl >= 2 and u % 8 == 0 then
			B:shake(3)
			flash(B, 0xff2020, 0.1)
		end
		if u >= a and u < b and u % 3 == 0 then pixel(B, (B:rand() - 0.5) * 600, -40 - B:rand() * 200, (B:rand() - 0.5) * 2, -1 - B:rand() * 2, 60, 3 + B:rand() * 4, ({ 0x9e1018, 0xff3a3a, 0xd9ccaa })[u % 3 + 1]) end
		if u == b - a + 20 then play(B, "roar", { hold = true }) end
		if u == c then play(B, "idle") end
	end
	once(C, "count", Wc.count, function()
		B.glitchK, B.vignK = 0, 0.5
		shot(B, 0, -130, 1.0, true)
		play(B, "roar", { hold = true })
	end)
	if t >= Wc.count and t < Wc.go then -- 3 - 2 - 1
		local i, k = (t - Wc.count) // Wc.beat, (t - Wc.count) % Wc.beat
		B.cdown = { text = tostring(3 - i), k = k / Wc.beat }
		if k == 0 then
			B:sfx("clocktick")
			B:sfx("bighit")
			B:shake(8 + i * 3)
			flash(B, 0xff2020, 0.35)
			shot(B, 0, -130, 1.0 + i * 0.12, true)
		end
	end
	once(C, "go", Wc.go, function()
		B.cdown = { text = "WIPE.", k = 0, go = true }
		B:sfx("bighit")
		B:sfx("glitch")
		B:sfx("dialup")
		flash(B, 0xffffff, 0.8)
		B:shake(20)
		B.face = "laughing"
	end)
	if B.cdown and B.cdown.go then B.cdown.k = (t - Wc.go) / (Wc.n - Wc.go) end
end
--- The cutscene's over: its end state, and the phase's name card.
local function endCut(B)
	local C = B.cut
	if not C then return end
	B.cut, B.glitchK, B.bigBar, B.ramGrab, B.sayD, B.sweep, B.cdown, B.vignK = nil, 0, nil, false, nil, nil, nil, 0
	B.m.frozen = 0
	C.now()
	if C.kind == "wipe" and B.voiceK and B.voiceK.kind == "wipe" then hush(B) end
	if K.endCutExtra and K.endCutExtra(B, C) then return end
	for _, h in B.hands do h.busy = false end
	play(B, "idle")
	if C.kind == "intro" then
		B.m:event({ k = "bossCard", name = "WIPERWARE", title = "THE LAST PROCESS", tag = "-  FINAL BOSS  -" })
		return
	end
	local card = C.kind == "format" and { name = "WIPERWARE", title = "FORMAT C:", tag = "-  PHASE II  -" }
		or (C.kind == "decay" and { name = "WIPERWARE", title = "DECAY MODE", tag = "-  TRUE FINAL FORM  -" } or { name = "WIPERWARE", title = "FULL SYSTEM WIPE", tag = "-  FINAL PHASE  -" })
	B.m:event({ k = "bossCard", name = card.name, title = card.title, tag = card.tag })
end
K.endCut = endCut
--- One frame of a cutscene (Boss:cutTick, while `cut` is set: the match holds still).
function K.cutStep(B)
	local C = B.cut
	C.t += 1
	local t = C.t
	ambient(B)
	stepSay(B)
	stepFx(B, false)
	B.marks = {}
	if C.kind == "intro" then
		introStep(B, C, t)
	elseif C.kind == "format" then
		formatStep(B, C, t)
	elseif C.kind == "wipe" then
		wipeStep(B, C, t)
	elseif K["cut_" .. C.kind] then
		K["cut_" .. C.kind](B, C, t, once)
	end
	if B.bigBar then B.bigBar.t += 1 end
	if B.sweep then
		local Sw = B.sweep
		Sw.t += 1
		local k = math.min(1, Sw.t / Sw.n)
		if Sw.what == "fmt" then B.fmtK = k elseif Sw.what == "wipe" then B.wipeK0 = 0.35 * k end
		if Sw.t >= Sw.n + 10 then B.sweep = nil end
	end
	if t >= C.n then endCut(B) end
end

--------------------------------------------------------------------------- every frame of the fight
--- Before his attack: him moving, his pop-up lines, last frame's marks cleared.
function K.pre(B)
	ambient(B)
	stepSay(B)
	B.marks = filter(B.marks, function(m)
		if m.keep then
			m.keep -= 1
			return m.keep > 0
		end
		return false
	end)
	if B.beatV > 1 then B.beatV = math.max(1, B.beatV - 0.02) end
end
function K.step(B)
	if B.dying > 0 then return end
	if B.atk and not B.m.over then watchSame(B, B.atk) end
	if not B.tv then creep(B) end
	local cap = sp(B, 110 * WAIT[B.ph])
	if not B.atk and B.wait > cap then B.wait = cap end
	if not B.m.over then
		if K.stepTVAll and B.tv then K.stepTVAll(B) end
		if B.ph == 2 and not B.tv and B.hp <= B.max * PHASE.wipe and not B.atk and not B.cut then startWipe(B) end
		if K.checkDecay then K.checkDecay(B) end
		if B.wipe then stepWipe(B) end
		stepInfect(B)
		if B.dazed > 0 then B.dazed -= 1 end
	end
	if B.cut then return end
	infectDrips(B)
	stepFx(B, not B.m.over)
	if K.stepVirus then K.stepVirus(B, not B.m.over) end
	layout(B)
end
--- The phase that beat you (the death card).
function K.cardForm(B)
	return B.ph == 4 and "decay" or (B.ph == 3 and "wipe" or (B.ph == 2 and "format" or "base"))
end

--------------------------------------------------------------------------- his death
function K.onDeath(B)
	B.cut = nil
	B.m.frozen = 0
end
function K.deathLen() return DEATH.n end
--- HIS DELETION, cut to Mason's death clip: CRASH (tearing, claws at his head), the picture drops out, ARE YOU SURE YOU
--- WANT TO DELETE WIPERWARE? [YES] [YES] - click - DELETING WIPERWARE... from the feet up; his hands burst, the orb
--- shatters, his heart falls onto the board, beats three times and stops; only his head left - FEAR - FLATLINE - gone.
--- WIPERWARE HAS BEEN REMOVED. / YOUR SYSTEM IS CLEAN.
function K.stepDeath(B)
	local d, D = B.dying, DEATH
	ambient(B)
	stepSay(B)
	local m = VOICE_MOUTH.death
	local i = math.floor(math.max(0, d - 2) / (60 / VOICE_RATE)) + 1
	local lvl = tonumber(string.sub(m, i, i)) or 0
	local s = screenAt(B)
	if d == 2 then
		voice(B, "death")
		clearFx(B)
		B.wipe, B.cut = nil, nil
		B.dyingBars, B.glitchK, B.beatV = true, 1, 2.5
		play(B, "slump", { hold = true })
		B:sfx("glitch")
		B.orb.tx = nil
		shot(B, s.x, s.y + 24, 2.0, true)
	end
	if d < D.drop then -- CRASH: tearing on the beat, claws at his head
		B.glitchK = lvl >= 2 and 1 or 0
		if lvl >= 2 and d % 4 == 0 then
			B:shake(lvl * 3)
			flash(B, 0xff2020, 0.12)
		end
		if d % 30 == 2 then play(B, d % 60 == 2 and "roar" or "slump", { hold = true }) end
		for _, h in B.hands do aimHand(h, s.x + h.s * (66 + math.sin(d * 0.4 + h.s) * 8), s.y + 14 + math.cos(d * 0.3) * 8, math.atan2(-8, -h.s), "claw", 0.18) end
		shot(B, s.x + (lvl >= 2 and (B:rand() - 0.5) * 6 or 0), s.y + 24, 2.0 + d / D.drop * 0.3)
	end
	if d == D.drop then
		B.blackout, B.glitchK = D.ask - D.drop, 0
		B:sfx("buzz")
	end
	if B.blackout > 0 then B.blackout -= 1 end
	if d == D.ask then
		B.ask = { t = 0 }
		for _, h in B.hands do aimHand(h, h.s * 150, -170, -math.pi / 2 + h.s * 0.6, "open", 0.08) end
		play(B, "idle")
		B:sfx("popup")
		shot(B, s.x, s.y - 70, 1.3, true)
	end
	if B.ask then B.ask.t += 1 end
	if d == D.click then
		B.ask.click = true
		B:sfx("menu")
		B:sfx("ding")
		flash(B, 0xffffff, 0.5)
		B:shake(6)
	end
	if d == D.del[1] then
		B.ask = nil
		B.bigBar = { text = "DELETING WIPERWARE...", t = 0, n = D.headGo - D.del[1] }
		B.beatV = 1.4
		play(B, "roar", { hold = true })
		shot(B, 0, -110, 0.95, true)
	end
	if B.bigBar then B.bigBar.t += 1 end
	if d > D.del[1] and d <= D.headGo + D.headLen then -- erased from the feet up
		local k = d <= D.del[2] and (d - D.del[1]) / (D.del[2] - D.del[1]) or 1
		B.shown = d < D.headGo and lerp(1, D.head, k) or lerp(D.head, 0, (d - D.headGo) / D.headLen)
		local S = WF["body_" .. bodyKey(B)]
		local row = S.cell[2] * B.shown
		local y = B.by + (row - (S.origin[2] - S.off[2])) * SC
		for j = 0, (d >= D.headGo and 9 or 3) do pixel(B, (B:rand() - 0.5) * (d >= D.headGo and 130 or 230), y, (B:rand() - 0.5) * 2.5, -1 - B:rand() * 2.5, 50 + B:rand() * 40, 3 + B:rand() * 5, ({ 0x9e1018, 0xff3a3a, 0xd9ccaa, 0x141416 })[j % 4 + 1]) end
		if d % 6 == 0 then B:sfx("glitch") end
		if d < D.heart then shot(B, 0, -110 - k * 30, 0.95 + k * 0.2) end
	end
	if d == D.hands then -- his hands burst apart
		for _, h in B.hands do
			local c = handC(h)
			h.gone, h.busy = true, true
			for j = 0, 25 do
				local q, v = B:rand() * math.pi * 2, 1 + B:rand() * 4
				pixel(B, c.x, c.y, math.cos(q) * v, math.sin(q) * v - 1, 50 + B:rand() * 30, 3 + B:rand() * 4, ({ 0x2a2a30, 0xff3a3a, 0x8a8a96 })[j % 3 + 1], 0.12)
			end
		end
		B:sfx("glass")
		B:shake(6)
	end
	if d == D.orb and not B.orbGone then
		B.orbGone = true
		B:puff(B.orb.x, B.orb.y, 0xff4a50, 16)
		B:puff(B.orb.x, B.orb.y, 0xffffff, 8)
		B:sfx("glass")
		flash(B, 0xff4040, 0.2)
	end
	if d == D.heart then -- torn out - in front of the board it lands on
		local h = heartAt(B)
		B.heartFall = { x = h.x, y = h.y, vy = -4, beats = 0, t = 0, pump = 0 }
		B:sfx("bighit")
		B:shake(10)
		flash(B, 0xff2020, 0.35)
		shot(B, h.x, -60, 1.6, true)
	end
	local F = B.heartFall
	if F then
		F.t += 1
		if F.y < -14 then
			F.vy += 0.35
			F.y = math.min(-14, F.y + F.vy)
			if F.y == -14 then
				B:sfx("bighit")
				B:shake(4)
				impact(B, F.x, 0)
			end
		end
		if table.find(D.beats, d) then
			F.beats += 1
			F.pump = 1
			B:sfx("bighit")
			B:shake(5 - F.beats)
		end
		if F.pump > 0 then F.pump = math.max(0, F.pump - 0.05) end
		if d == D.stop then
			F.dead, B.faceLock = true, "flatline"
			B:sfx("buzz")
		end
		if d == D.stop + 14 then B.faceLock = nil end
		if d > D.heart and d < D.headCam then shot(B, F.x, -50, 1.6 + (d - D.heart) / 400) end
	end
	if d == D.headCam then shot(B, s.x, s.y + 10, 2.1, true) end
	if d > D.headCam and d < D.headGo then shot(B, s.x, s.y + 10, 2.1 + (d - D.headCam) / 300) end
	if d == D.fear then B.faceLock, B.glitchK = "fear", 0 end
	if d == D.flat then
		B.faceLock = "flatline"
		B:sfx("buzz")
	end
	if d == D.headGo then
		B.faceLock, B.glitchK = nil, 1
		B:sfx("glitch")
	end
	if d == D.headGo + D.headLen then
		B.shown, B.bigBar, B.glitchK = 0, nil, 0
		flash(B, 0xffffff, 1)
		B:sfx("bighit")
		B:shake(14)
		shot(B, 0, -70, 1.1, true)
	end
	if d == D.gone then say(B, "WIPERWARE HAS BEEN REMOVED.", 50) end
	if d == D.clean then
		say(B, "YOUR SYSTEM IS CLEAN.", 60)
		flash(B, 0xffffff, 0.8)
		B:sfx("ding")
		B.dyingBars = false
	end
end

--------------------------------------------------------------------------- what the screens get
local R = math.round
local function r2(x) return R(x * 100) / 100 end
local FACE_INDEX = {}
for i, n in WF.faces do FACE_INDEX[n] = i - 1 end
K.FACE_INDEX = FACE_INDEX
function K.snapView(B)
	local _, idx = fr(B)
	local v = {
		t = B.wt, set = bodyKey(B), fi = idx, by = r2(B.by), sh = r2(B.shown), bt = r2(B.beat), fc = FACE_INDEX[faceNow(B)] or 1, gl = r2(B.glitchK),
		op = B.open and 1 or 0, ph = B.ph, half = B.half, ram = B.ramOn and 1 or 0, fk = r2(B.flashK), fcol = B.flashC, fmt = r2(B.fmtK), wk0 = r2(B.wipeK0),
		ix = R(math.clamp(B.infectX, -9999, 9999)), og = B.orbGone and 1 or 0, dcy = B.decayed and 1 or 0, dk = r2(B.decayK or 0), vg = r2(B.vignK), bo = B.blackout,
		bars = (B.cut or B.dyingBars) and 1 or 0, ct = B.cut and B.cut.t or 0, ck = B.cut and B.cut.kind or nil, ht = B.heartTint, flash = B.flash > 0 and 1 or 0,
	}
	v.hd = {}
	for _, h in B.hands do table.insert(v.hd, { R(h.x), R(h.y), r2(h.rot), h.kind, h.gone and 1 or 0 }) end
	v.orb = { R(B.orb.x), R(B.orb.y), r2(math.max(0, B.orb.glow)) }
	if B.ramGrab then v.rg = 1 end
	if B.glare then v.glr = r2(math.min(1, B.glare.t / B.glare.n)) end
	if B.wipe then v.wp = { B.wipe.t, B.wipe.n } end
	if B.sayD then v.say = { B.sayD.text, R(B.sayD.t), R(B.sayD.life) } end
	if B.bigBar then v.bb = { B.bigBar.text, B.bigBar.t, B.bigBar.n } end
	if B.sweep then v.sw = { B.sweep.t, B.sweep.n, B.sweep.dir, B.sweep.col, B.sweep.text } end
	if B.cdown then v.cd = { B.cdown.text, r2(B.cdown.k), B.cdown.go and 1 or 0 } end
	if B.ask then v.ask = { B.ask.t, B.ask.click and 1 or 0 } end
	if B.heartFall then v.hf = { R(B.heartFall.x), R(B.heartFall.y), r2(B.heartFall.pump), B.heartFall.dead and 1 or 0 } end
	if #B.spam > 0 then
		v.sp = {}
		for _, p in B.spam do table.insert(v.sp, { R(p.x), R(p.y), p.t }) end
	end
	if #B.marks > 0 then
		v.mk = {}
		for _, m in B.marks do
			if m.kind == "line" then
				table.insert(v.mk, { "line", R(m.y) })
			elseif m.kind == "aim" then
				table.insert(v.mk, { "aim", R(m.x1), R(m.y1), R(m.x2), R(m.y2), r2(m.k) })
			elseif m.kind == "cursor" then
				table.insert(v.mk, { "cursor", R(m.x), r2(m.k) })
			elseif m.kind == "format" or m.kind == "beam" then
				table.insert(v.mk, { m.kind, R(m.x1), R(m.x2), r2(m.k) })
			elseif K.snapMark then
				K.snapMark(v.mk, m)
			end
		end
	end
	if #B.wins > 0 then
		v.wn = {}
		for _, w in B.wins do table.insert(v.wn, { R(w.x), R(w.y), w.st, w.t, #w.text }) end
	end
	if #B.bands > 0 then
		v.bd = {}
		for _, b in B.bands do
			if b.storm then
				table.insert(v.bd, { 1, R(b.x), R(b.gy), b.t, b.warn, b.dir })
			else
				table.insert(v.bd, { 0, b.y1, b.y2, b.t, b.warn, b.live })
			end
		end
	end
	if #B.dels > 0 then
		v.dl = {}
		for _, d in B.dels do table.insert(v.dl, { R(d.x1), R(d.x2), d.st, d.t, d.fill }) end
	end
	if #B.webs > 0 then
		v.wb = {}
		for _, w in B.webs do table.insert(v.wb, { R(w.x), w.t, w.life, R(w.sx), R(w.sy) }) end
	end
	if #B.rings > 0 then
		v.rg2 = {}
		for _, Rr in B.rings do table.insert(v.rg2, { R(Rr.x), R(Rr.y), R(Rr.r), r2(Rr.gap), r2(Rr.gw) }) end
	end
	if #B.shots > 0 then
		v.sh2 = {}
		for _, s in B.shots do
			if s.delay <= 0 then table.insert(v.sh2, { R(s.x), R(s.y), r2(s.ux), r2(s.uy) }) end
		end
	end
	if #B.pix > 0 then
		v.px = {}
		local n = #B.pix
		for j = math.max(1, n - 159), n do
			local p = B.pix[j]
			table.insert(v.px, { R(p.x), R(p.y), R(p.s), p.c, math.min(20, p.life) })
		end
	end
	if K.snapExtra then K.snapExtra(B, v) end
	return v
end
function K.view() end

require(script.Parent.WiperwareDraw).attach(K)
require(script.Parent.WiperwareVirus).attach(K) -- INSTALL, RANSOMWARE, FREE GIFTS, DISPLAY DRIVER FAILURE, TOXIC CHAT
-- DECAY MODE / THE FINAL KILL (WiperwareDecay) are off: too frightening for ages 9+. He is deleted at 0 health instead.
-- To bring them back: require(script.Parent.WiperwareDecay).attach(K)

return K
