-- VACANCY, THE MANAGER OF EVERY LEVEL - the Roblox version's own secret boss, found at THE FRONT DESK at the end of
-- LEVEL ! (server/Features/Backrooms.luau). Arena: THE FRONT DESK - AFTER HOURS; art by tools/roblox/vacancy_art.py.
-- A towering hotel manager the Backrooms grew: a crown of fluorescent tubes, an EXIT sign for a face, a wallpaper suit,
-- extension-cord arms ending in light-switch hands, legs that fade into noclip static.
--
-- His mechanic is LEVEL SWITCH: he lowers a giant light switch from the ceiling and flips it, and the whole arena
-- BECOMES another level - rules and all:
--   LEVEL 0   (lobby) the normal room
--   LIGHTS OUT (dark)  the dark ring (B.fog); his face burns in it; EYES IN THE DARK sweeps a beam across
--   THE DEEP END (flood) the room floods: below the surface you float (gravity x0.4, slow sinking, endless strokes);
--                        WHIRLPOOL drags you to the drain
--   THE NEVER PARTY (party) the floor bounces you when you land; BALLOON BOMBS drift down and pop
--   LEVEL ! (run)       red alarms; THE STATIC TIDE sweeps across the floor - get up on a platform
-- and CHECK OUT: three hotel doors rise from the floor and one hums. Hit the humming door and he's dragged through it
-- and comes back OUT OF ORDER (his master KEYCARD heart exposed: x2.5) for a while; hit a wrong door and it bursts.
-- Other attacks: MAINTENANCE (ceiling tiles fall on warned spots), EXTENSION CORD (a hand sweeps the floor: jump it),
-- LIGHTS ON (his tubes fire beams down where you stand), NOCLIP (he sinks into the floor and his hand bursts up
-- under you). ENRAGED ("EVERY ROOM IS OCCUPIED!"): he switches levels twice as often, both arms sweep, more of all.
-- His death: the tubes pop one by one, his face reads CLOSED, he glitches apart into static - NO VACANCY.

local Boss = require(script.Parent.Parent.Boss)

local V = {}
V.NAME, V.SHORT, V.TITLE, V.COLOR, V.COINS = "VACANCY", "VACANCY", "THE MANAGER OF EVERY LEVEL", 0xff3a5a, 300
V.BLURB = "HE KEEPS EVERY LEVEL OF THE BACKROOMS. HE FLIPS THE SWITCH AND THE ROOM BECOMES ANOTHER. FIND THE DOOR THAT HUMS AND CHECK HIM OUT."
V.HP, V.W, V.H = 420, 150, 300
V.DEATH = 260
V.TAUNTS = { "THANK YOU FOR STAYING WITH US.", "YOUR ROOM IS READY. IT ALWAYS WAS.", "CHECK-OUT TIME IS NEVER.", "PLEASE ENJOY YOUR STAY. FOREVER." }
V.rageLine = "EVERY ROOM IS OCCUPIED!"

-- where he stands (his base at the floor), how far he drifts, his shoulders, neck and face (from his base)
local BODY = { range = 140, drift = 0.02, shoulderX = 62, shoulderY = -214, neckY = -218, faceY = -243, rest = { 120, -22 } }
-- the levels he can switch to, their banners, how long a switch takes and every how many attacks he switches
local LEVELS = {
	lobby = { "LEVEL 0", "THE LOBBY", 0xe6c45a }, dark = { "LEVEL 6", "LIGHTS OUT", 0x8a8aa0 },
	flood = { "LEVEL 2", "THE DEEP END", 0x5ad0ff }, party = { "LEVEL 3", "THE NEVER PARTY", 0xff7ab0 }, run = { "LEVEL !", "RUN FOR YOUR LIFE", 0xff3a3a },
}
local SWITCH = { lower = 40, reach = 26, pull = 16, rise = 30, every = { 4, 2 }, x = 110, top = -470, low = -340 }
-- THE DEEP END: the water's surface, how fast it rises, the floating (gravity x, fastest sinking)
local FLOOD = { surface = -92, rise = 2.2, grav = 0.4, sink = 1.6 }
-- THE NEVER PARTY: how hard the floor bounces you
local PARTY = { bounce = 9.5 }
-- CHECK OUT: the doors (x), how long they stay, how long he's OUT OF ORDER, the heart's damage, a wrong door's burst
local DOORS = { xs = { -210, 0, 210 }, rise = 24, stay = 330, stun = 330, heart = 2.5, burst = { 10, { 70, 6.5, 0.8 } }, every = 4 }
-- MAINTENANCE: tiles (normal / enraged), warning frames, fall speed, hit
local TILES = { n = { 5, 8 }, warn = 44, every = 7, grav = 0.5, hit = { 9, { 80, 4.8, 0.6 } } }
-- EXTENSION CORD: wind-up, sweep frames, the hand's height, hit
local WHIP = { wind = 42, cross = 38, y = -16, hit = { 12, { 40, 6.2, 0.9 } } }
-- LIGHTS ON: beams (normal / enraged), warning, how long each fires, width, hit
local BEAMS = { n = { 2, 3 }, warn = 52, fire = 18, w = 34, hit = { 11, { 85, 6, 0.8 } } }
-- NOCLIP: sinking, warning crack, the burst, rising back, hit
local NOCLIP = { sink = 30, warn = 48, burst = 16, rise = 34, hit = { 14, { 88, 7, 1.0 } } }
-- WHIRLPOOL (flood): how long, the pull, the drain's hit every few frames
local WHIRL = { len = 170, pull = 0.22, every = 28, hit = { 5, { 90, 4, 0.4 } } }
-- BALLOON BOMBS (party): how many, frames between, drift, lifetime, the pop
local BALLOONS = { n = { 5, 8 }, every = 14, life = 210, pop = { 9, { 75, 5.5, 0.7 } } }
-- EYES IN THE DARK (dark): warning, the sweep, its height, hit
local EYES = { warn = 46, sweep = 30, h = 26, hit = { 11, { 30, 6, 0.8 } } }
-- THE STATIC TIDE (run): how many sweeps, its height, speed, hit
local TIDE = { n = { 2, 3 }, h = 74, speed = 7, gap = 36, hit = { 10, { 60, 6.2, 0.8 } } }

local CORD, CORD2 = 0xe8781e, 0xffb050

local function lerp(a, b, k) return a + (b - a) * k end
local function ease(k) return k * k * (3 - 2 * k) end

function V.init(B)
	B.x, B.tx = 0, 0
	B.mode = "lobby"
	B.water = 0 -- how far the flood has risen (0..1)
	B.count = 0 -- attacks since the last switch
	B.sinceDoors = 0
	B.stun, B.alpha, B.sink = 0, 1, 0
	B.hands = { { x = -BODY.rest[1], y = BODY.rest[2], s = -1 }, { x = BODY.rest[1], y = BODY.rest[2], s = 1 } }
	B.tiles, B.beams, B.balloons, B.tides = {}, {}, {}, {}
	B.doors, B.doorSeen = nil, {}
	B.sw = nil -- the switch: { y, down }
	B.face = "calm"
	B.saved = {} -- fighters' own gravity (restored when the flood drains)
	B.popped = 0
end

--- His chest (the KEYCARD).
function V.core(B)
	return { x = B.x - 30, y = -170 + B.sink }
end

--- Where he can be hit: his torso and his face; his KEYCARD heart (x2.5) only while he's OUT OF ORDER; his hands
--- when they rest on the floor (x0.5). Nothing while he's noclipped into the floor.
function V.hurt(B)
	if B.alpha < 0.5 or B.sink > 60 then return {} end
	local out = {
		{ x1 = B.x - 52, y1 = -210 + B.sink, x2 = B.x + 52, y2 = -96 + B.sink, mult = B.stun > 0 and 1 or 0.7 },
		{ x1 = B.x - 34, y1 = BODY.faceY - 22 + B.sink, x2 = B.x + 34, y2 = BODY.faceY + 20 + B.sink, mult = 1.2 },
	}
	if B.stun > 0 then
		local c = V.core(B)
		table.insert(out, 1, { x1 = c.x - 30, y1 = c.y - 24, x2 = c.x + 30, y2 = c.y + 24, mult = DOORS.heart })
	end
	for _, h in B.hands do
		if h.rest then table.insert(out, { x1 = h.x - 22, y1 = h.y - 22, x2 = h.x + 22, y2 = h.y + 20, mult = 0.5 }) end
	end
	return out
end

--- The next attack: a forced SWITCH or CHECK OUT when it's due, else his moves plus the current level's own.
function V.pattern(B, phase)
	if B.stun > 0 then return { "wait" } end
	if B.count >= SWITCH.every[phase] then return { "switch" } end
	if B.sinceDoors >= DOORS.every and not B.doors then return { "checkout" } end
	local list = { "tiles", "whip", "beams", "noclip" }
	local own = ({ dark = "eyes", flood = "whirl", party = "balloons", run = "tide" })[B.mode]
	if own then
		table.insert(list, own)
		table.insert(list, own)
	end
	return list
end

--- Between attacks: drift, rest the hands on the floor, breathe.
function V.idle(B)
	if B.t % 140 == 0 then B.tx = (B:rand() - 0.5) * 2 * BODY.range end
	B.x += (B.tx - B.x) * BODY.drift
	for _, h in B.hands do
		h.x += (B.x + h.s * BODY.rest[1] - h.x) * 0.12
		h.y += (BODY.rest[2] - h.y) * 0.12
		h.rest = true
	end
	B.face = B.phase == 2 and "mad" or "calm"
end

local function shoulder(B, h)
	return B.x + h.s * BODY.shoulderX, BODY.shoulderY + B.sink
end

-------------------------------------------------------------------- LEVEL SWITCH
--- A new level for the room (never the one it is): its banner, its rules start.
local function setMode(B, mode)
	local m = B.m
	B.mode = mode
	B.fog = mode == "dark" or nil
	local L = LEVELS[mode]
	m:event({ k = "bossRage", s = L[1] .. ": " .. L[2] })
	B:sfx(mode == "run" and "alarm" or "buzz")
	B:shake(8)
	for _, f in m.fighters do -- a flash on everyone
		m:event({ k = "puff", x = f.x, y = f.y - 30, c = L[3], n = 6 })
	end
end

function V.start_switch(B, a)
	B.sw = { y = SWITCH.top, down = false }
	B.face = "calm"
end
function V.atk_switch(B, a)
	local t = a.t
	local h = B.hands[2]
	h.rest = false
	local sx = B.x + SWITCH.x
	local L1, L2, L3 = B:sp(SWITCH.lower), B:sp(SWITCH.reach), B:sp(SWITCH.pull)
	if t <= L1 then
		B.sw.y = lerp(SWITCH.top, SWITCH.low, ease(t / L1))
	elseif t <= L1 + L2 then
		local k = ease((t - L1) / L2)
		h.x, h.y = lerp(h.x, sx, k), lerp(h.y, SWITCH.low + 70, k)
	elseif t <= L1 + L2 + L3 then
		local k = (t - L1 - L2) / L3
		h.x, h.y = sx, SWITCH.low + 70 + 26 * k
		if not B.sw.down and k > 0.5 then
			B.sw.down = true
			local choices = {}
			for name in LEVELS do
				if name ~= B.mode then table.insert(choices, name) end
			end
			table.sort(choices)
			setMode(B, choices[math.floor(B:rand() * #choices) + 1])
			B.count = 0
		end
	else
		local k = (t - L1 - L2 - L3) / B:sp(SWITCH.rise)
		B.sw.y = lerp(SWITCH.low, SWITCH.top, ease(math.min(1, k)))
		if k >= 1 then
			B.sw = nil
			return true
		end
	end
	return false
end

-------------------------------------------------------------------- CHECK OUT
function V.start_checkout(B, a)
	local right = math.floor(B:rand() * 3) + 1
	B.doors = { t = 0, right = right, list = {} }
	for i, x in DOORS.xs do
		B.doors.list[i] = { x = x, state = "shut", rise = 0 }
	end
	B.doorSeen = {}
	B.sinceDoors = 0
	B:say(0, -280, "CHECK OUT?", 0x5aff8a)
	B:sfx("ding")
end
function V.atk_checkout(B, a)
	return true -- (the doors live on their own in step; he goes on attacking while they stand)
end

--- A player's attack hit a door: the humming one drags him through and he's OUT OF ORDER; a wrong one bursts.
function V.strikeExtra(B, hbs)
	local D = B.doors
	if not D or D.t < DOORS.rise or B.dying > 0 then return end
	for _, hb in hbs do
		if not hb.owner or B.doorSeen[hb.id] then continue end
		for i, d in D.list do
			if d.state == "shut" and hb.x1 < d.x + 30 and hb.x2 > d.x - 30 and hb.y1 < 0 and hb.y2 > -106 then
				B.doorSeen[hb.id] = true
				if i == D.right then
					d.state = "open"
					B.atk, B.sw = nil, nil -- (whatever he was doing stops: out of the floor, lights back)
					B.sink, B.alpha = 0, 1
					for _, h in B.hands do h.rest = true end
					B.stun, B.pulled = DOORS.stun, { x = d.x, t = 0 }
					B.face = "stun"
					B:say(d.x, -150, "CHECKED OUT!", 0x5aff8a)
					B:sfx("bighit")
					B:shake(12)
					D.t = math.max(D.t, DOORS.stay - 40)
				else
					d.state = "burst"
					B:bhit(B:sid("door"), d.x - 50, -120, d.x + 50, 0, DOORS.burst[1], DOORS.burst[2], { radial = true })
					B:puff(d.x, -60, 0xffd040, 10)
					B:say(d.x, -130, "WRONG ROOM", 0xff5a5a)
					B:sfx("slam")
				end
				break
			end
		end
	end
end

-------------------------------------------------------------------- MAINTENANCE: ceiling tiles
function V.start_tiles(B, a)
	a.n, a.done = TILES.n[B.phase], 0
end
function V.atk_tiles(B, a)
	if a.done < a.n and a.t % B:sp(TILES.every) == 1 then
		local f = B:nearest(B:rand() * 600 - 300)
		local x = (a.done % 2 == 0 and f) and f.x + (B:rand() - 0.5) * 40 or (B:rand() - 0.5) * 560
		table.insert(B.tiles, { x = math.clamp(x, -290, 290), y = -440, vy = 0, warn = B:sp(TILES.warn), id = B:sid("tile"), spin = (B:rand() - 0.5) * 0.2, r = 0 })
		a.done += 1
	end
	return a.done >= a.n and a.t > B:sp(TILES.every) * a.n + 30
end

-------------------------------------------------------------------- EXTENSION CORD: a hand sweeps the floor
function V.start_whip(B, a)
	a.side = B:rand() < 0.5 and -1 or 1
	a.both = B.phase == 2
end
function V.atk_whip(B, a)
	local W1, W2 = B:sp(WHIP.wind), B:sp(WHIP.cross)
	local function sweep(h, side, delay)
		local t = a.t - delay
		h.rest = false
		if t <= W1 then
			local k = ease(math.max(0, t) / W1)
			h.x, h.y = lerp(h.x, side * 360, k), lerp(h.y, WHIP.y - 30 * k, k)
		elseif t <= W1 + W2 then
			local k = (t - W1) / W2
			h.x, h.y = lerp(side * 360, -side * 360, k), WHIP.y
			B:bhit(a.ids[side], h.x - 26, h.y - 22, h.x + 26, h.y + 16, WHIP.hit[1], { side > 0 and 150 or 30, WHIP.hit[2][2], WHIP.hit[2][3] })
			if t % 6 == 0 then B:puff(h.x, -2, 0xd8c46a, 2) end
		end
	end
	a.ids = a.ids or { [-1] = B:sid("whip"), [1] = B:sid("whip") }
	if a.t == 1 then B:sfx("whoosh") end
	sweep(a.side > 0 and B.hands[2] or B.hands[1], a.side, 0)
	if a.both then sweep(a.side > 0 and B.hands[1] or B.hands[2], -a.side, B:sp(24)) end
	return a.t > W1 + W2 + (a.both and B:sp(24) or 0) + 10
end

-------------------------------------------------------------------- LIGHTS ON: beams from his tubes
function V.start_beams(B, a)
	B.face = "mad"
	for i = 1, BEAMS.n[B.phase] do
		local f = B:nearest(B:rand() * 600 - 300)
		local x = (i == 1 and f) and f.x or (B:rand() - 0.5) * 560
		table.insert(B.beams, { x = x, t = 0, warn = B:sp(BEAMS.warn) + i * 8, id = B:sid("beam") })
	end
	B:sfx("charge")
end
function V.atk_beams(B, a)
	return #B.beams == 0
end

-------------------------------------------------------------------- NOCLIP: into the floor, then up under you
function V.start_noclip(B, a)
	local f = B:nearest(B.x)
	a.x = f and f.x or 0
	a.id = B:sid("noclip")
	B:sfx("glitch")
end
function V.atk_noclip(B, a)
	local S, Wn, Bu, R = B:sp(NOCLIP.sink), B:sp(NOCLIP.warn), B:sp(NOCLIP.burst), B:sp(NOCLIP.rise)
	local t = a.t
	if t <= S then
		B.sink = 300 * ease(t / S)
		B.alpha = 1 - 0.7 * (t / S)
	elseif t <= S + Wn then
		local f = B:nearest(a.x)
		if f and t < S + Wn - 14 then a.x += (f.x - a.x) * 0.08 end -- the crack follows you, then sets
		a.warn = true
	elseif t <= S + Wn + Bu then
		a.warn = false
		local k = (t - S - Wn) / Bu
		local h = B.hands[2]
		h.rest = false
		h.x, h.y = a.x, lerp(20, -110, ease(math.min(1, k * 2)))
		if k < 0.6 then B:bhit(a.id, a.x - 26, -130, a.x + 26, 0, NOCLIP.hit[1], NOCLIP.hit[2]) end
		if t == S + Wn + 1 then
			B:shake(10)
			B:sfx("slam")
			B:puff(a.x, -4, 0x5ad0ff, 10)
		end
	elseif t <= S + Wn + Bu + R then
		local k = (t - S - Wn - Bu) / R
		B.x = math.clamp(a.x, -BODY.range, BODY.range)
		B.tx = B.x
		B.sink = 300 * (1 - ease(k))
		B.alpha = 0.3 + 0.7 * k
	else
		B.sink, B.alpha = 0, 1
		return true
	end
	return false
end

-------------------------------------------------------------------- the levels' own attacks
--- WHIRLPOOL (THE DEEP END): everyone in the water is dragged toward the drain under him.
function V.start_whirl(B, a)
	a.x = B.x
	B:sfx("geyser")
end
function V.atk_whirl(B, a)
	local L = B:sp(WHIRL.len)
	for _, f in B.m.fighters do
		if f.alive and f.y > FLOOD.surface then
			f.vx += (a.x > f.x and 1 or -1) * WHIRL.pull
		end
	end
	if a.t % WHIRL.every == 0 then a.id = B:sid("whirl") end
	if a.id then B:bhit(a.id, a.x - 34, -40, a.x + 34, 0, WHIRL.hit[1], WHIRL.hit[2]) end
	return a.t > L
end

--- BALLOON BOMBS (THE NEVER PARTY): balloons drift down toward you and pop.
function V.start_balloons(B, a)
	a.n, a.done = BALLOONS.n[B.phase], 0
	B:sfx("item")
end
function V.atk_balloons(B, a)
	if a.done < a.n and a.t % B:sp(BALLOONS.every) == 1 then
		local x = (B:rand() - 0.5) * 560
		table.insert(B.balloons, { x = x, y = -440, life = BALLOONS.life, c = ({ "r", "b", "y" })[a.done % 3 + 1], id = B:sid("pop"), ph = B:rand() * 6 })
		a.done += 1
	end
	return a.done >= a.n and #B.balloons == 0
end

--- EYES IN THE DARK (LIGHTS OUT): only his face, at one side - then a red beam sweeps across at your height.
function V.start_eyes(B, a)
	local f = B:nearest(0)
	a.y = f and f.y - 24 or -30
	a.side = B:rand() < 0.5 and -1 or 1
	a.id = B:sid("eyes")
	B.face = "dark"
	B:sfx("laser")
end
function V.atk_eyes(B, a)
	local Wn, Sw = B:sp(EYES.warn), B:sp(EYES.sweep)
	B.alpha = 0.15
	if a.t > Wn and a.t <= Wn + Sw then
		local k = (a.t - Wn) / Sw
		local x2 = lerp(a.side * 340, -a.side * 340, k)
		local x1 = a.side * 340
		B:bhit(a.id, math.min(x1, x2), a.y - EYES.h / 2, math.max(x1, x2), a.y + EYES.h / 2, EYES.hit[1], { a.side > 0 and 170 or 10, EYES.hit[2][2], EYES.hit[2][3] })
		a.x2 = x2
	end
	if a.t > Wn + Sw + 20 then
		B.alpha = 1
		return true
	end
	return false
end

--- THE STATIC TIDE (LEVEL !): a wall of static sweeps across the floor - get up on a platform.
function V.start_tide(B, a)
	a.n, a.done = TIDE.n[B.phase], 0
	B:sfx("alarm")
end
function V.atk_tide(B, a)
	if a.done < a.n and (#B.tides == 0 or (B.tides[#B.tides].far and a.t % B:sp(TIDE.gap) == 0)) then
		local side = (a.done % 2 == 0) and -1 or 1
		table.insert(B.tides, { x = side * 380, dir = -side, id = B:sid("tide") })
		a.done += 1
	end
	return a.done >= a.n and #B.tides == 0
end

--- Waiting it out (while he's OUT OF ORDER).
function V.atk_wait(B, a)
	return B.stun <= 0
end

-------------------------------------------------------------------- every frame
--- The things that live on their own: the level's rules on the fighters, the flood, the doors, tiles, beams,
--- balloons, the tide, being OUT OF ORDER.
function V.step(B)
	local m = B.m
	-- the flood rises / drains; under the surface you float
	B.water = math.clamp(B.water + (B.mode == "flood" and 0.012 or -0.02), 0, 1)
	local surface = lerp(20, FLOOD.surface, B.water)
	for _, f in m.fighters do
		if not f.alive then continue end
		local wet = B.water > 0.3 and f.y > surface
		if wet then
			if B.saved[f] == nil then B.saved[f] = f.gravK or false end
			f.gravK = FLOOD.grav
			if not f.grounded then
				f.vy = math.min(f.vy, FLOOD.sink)
				f.jumpsLeft = math.max(f.jumpsLeft, 1)
			end
		elseif B.saved[f] ~= nil then
			f.gravK = B.saved[f] or nil
			B.saved[f] = nil
		end
		-- THE NEVER PARTY: the floor throws you back up when you land on it
		if B.mode == "party" and f.state == "land" and f.platform and f.platform.solid then
			f.grounded, f.platform = false, nil
			f.y -= 2
			f.vy = -PARTY.bounce
			f.jumpsLeft = math.max(f.jumpsLeft, 1)
			f:setState("air")
		end
	end
	if B.dying > 0 then return end
	-- OUT OF ORDER
	if B.stun > 0 then
		B.stun -= 1
		B.face = "stun"
		if B.pulled then
			B.pulled.t += 1
			local k = math.min(1, B.pulled.t / 30)
			if B.pulled.t < 30 then
				B.alpha = 1 - k
			elseif B.pulled.t < 60 then
				B.alpha = (B.pulled.t - 30) / 30
			else
				B.pulled = nil
				B.alpha = 1
			end
		end
		for _, h in B.hands do
			h.x += (B.x + h.s * 90 - h.x) * 0.1
			h.y += (-6 - h.y) * 0.1
			h.rest = true
		end
		if B.stun == 0 then
			B.face = B.phase == 2 and "mad" or "calm"
			B:say(B.x, -300, "BACK IN SERVICE", 0xff5a5a)
		end
	end
	-- the doors
	local D = B.doors
	if D then
		D.t += 1
		for _, d in D.list do
			d.rise = math.min(1, D.t / DOORS.rise)
		end
		if D.t > DOORS.stay then
			for _, d in D.list do d.rise = math.max(0, 1 - (D.t - DOORS.stay) / 20) end
			if D.t > DOORS.stay + 20 then B.doors = nil end
		end
	end
	-- ceiling tiles
	for i = #B.tiles, 1, -1 do
		local q = B.tiles[i]
		if q.warn > 0 then
			q.warn -= 1
		else
			q.vy += TILES.grav
			q.y += q.vy
			q.r += q.spin
			B:bhit(q.id, q.x - 22, q.y - 8, q.x + 22, q.y + 8, TILES.hit[1], TILES.hit[2])
			if q.y >= -6 then
				B:puff(q.x, -4, 0xe8e2cc, 6)
				table.remove(B.tiles, i)
			end
		end
	end
	-- beams
	for i = #B.beams, 1, -1 do
		local b = B.beams[i]
		b.t += 1
		if b.t == b.warn then
			B:sfx("laser")
			B:shake(4)
		end
		if b.t > b.warn then
			B:bhit(b.id, b.x - BEAMS.w / 2, -460, b.x + BEAMS.w / 2, 0, BEAMS.hit[1], BEAMS.hit[2])
			if b.t > b.warn + B:sp(BEAMS.fire) then table.remove(B.beams, i) end
		end
	end
	-- balloons
	for i = #B.balloons, 1, -1 do
		local b = B.balloons[i]
		local f = B:nearest(b.x)
		b.life -= 1
		b.y = math.min(-30, b.y + 1.1)
		b.x += (f and (f.x > b.x and 0.35 or -0.35) or 0) + math.sin(B.t * 0.05 + b.ph) * 0.4
		local near = false
		for _, g in m.fighters do
			if g.alive and math.abs(g.x - b.x) < 24 and math.abs(g.y - 30 - b.y) < 34 then near = true end
		end
		if near or b.life <= 0 then
			B:bhit(b.id, b.x - 44, b.y - 44, b.x + 44, b.y + 44, BALLOONS.pop[1], BALLOONS.pop[2], { radial = true })
			B:puff(b.x, b.y, 0xff7ab0, 10)
			B:sfx("boom")
			table.remove(B.balloons, i)
		end
	end
	-- the static tide
	for i = #B.tides, 1, -1 do
		local w = B.tides[i]
		w.x += w.dir * TIDE.speed
		w.far = math.abs(w.x) < 200 or w.far
		B:bhit(w.id, w.x - 24, -TIDE.h, w.x + 24, 0, TIDE.hit[1], { w.dir > 0 and 40 or 140, TIDE.hit[2][2], TIDE.hit[2][3] })
		if math.abs(w.x) > 420 and w.far then table.remove(B.tides, i) end
	end
end

--- Counts attacks toward the next SWITCH and CHECK OUT (called when an attack starts: wraps the starts above).
for _, name in { "tiles", "whip", "beams", "noclip", "whirl", "balloons", "eyes", "tide" } do
	local start = V["start_" .. name]
	V["start_" .. name] = function(B, a)
		B.count += 1
		B.sinceDoors += 1
		start(B, a)
	end
end

function V.onRage(B)
	B.face = "mad"
	B.count = SWITCH.every[2] -- switch straight away
end

--- He was hit hard enough to flinch his tubes (a little flicker; nothing else).
function V.onHurt(B, r, d)
	if r.mult >= DOORS.heart then B:puff(V.core(B).x, V.core(B).y, 0x5ad0ff, 6) end
end

-------------------------------------------------------------------- death
--- The tubes pop one by one, his face reads CLOSED, he glitches apart: NO VACANCY.
function V.onDeath(B)
	B.face = "closed"
	B.mode, B.fog = "lobby", nil
	B.tiles, B.beams, B.balloons, B.tides, B.doors = {}, {}, {}, {}, nil
end
function V.stepDeath(B)
	local d = B.dying
	if d % 22 == 0 and B.popped < 5 then
		B.popped += 1
		local ang = math.rad(({ -58, -30, 0, 30, 58 })[B.popped] - 90)
		local x, y = B.x + math.cos(ang) * 56, BODY.neckY - 36 + math.sin(ang) * 56
		B.m:event({ k = "spark", x = x, y = y, s = 1.4, dmg = 0 })
		B:puff(x, y, 0xeaffff, 8)
		B:sfx("glass")
	end
	if d == 130 then
		B:say(B.x, -330, "NO VACANCY", 0xff3a5a)
		B:sfx("ko")
		B:shake(14)
	end
	if d > 130 and d % 5 == 0 then
		B:puff(B.x + (B:rand() - 0.5) * 120, -120 - B:rand() * 160, ({ 0xd8c46a, 0x5ad0ff, 0xffffff })[d % 3 + 1], 3)
	end
end

-------------------------------------------------------------------- what the screens draw
local function arm(B, parts, h, L)
	local sx, sy = shoulder(B, h)
	local mx, my = (sx + h.x) / 2, (sy + h.y) / 2
	local dx, dy = h.x - sx, h.y - sy
	local len = math.max(1, math.sqrt(dx * dx + dy * dy))
	local sag = math.min(60, 4000 / len) -- cords sag when slack
	local ex, ey = mx + (-dy / len) * sag * h.s * 0.3, my + sag * 0.5
	Boss.limb(parts, sx, sy, ex, ey, 7, CORD, CORD2, L)
	Boss.limb(parts, ex, ey, h.x, h.y, 7, CORD, CORD2, L)
	local rot = math.atan2(h.y - ey, h.x - ex) - math.pi / 2
	Boss.img(parts, (h.rest or B.stun > 0) and "hand_fist" or "hand_open", h.x, h.y, L, h.s < 0, B.alpha, rot)
end

function V.view(B, parts)
	local fade = B.dying > 0 and math.max(0, 1 - math.max(0, B.dying - 130) / 110) or B.alpha
	-- the level's look on the room (behind everything): a red alarm pulse, party pink
	if B.mode == "run" then
		Boss.box(parts, -720, -480, 1440, 600, 0xff1a2a, 0.08 + 0.08 * math.abs(math.sin(B.t * 0.12)), 0)
	elseif B.mode == "party" then
		Boss.box(parts, -720, -480, 1440, 600, 0xff7ab0, 0.1, 0)
		for k = 0, 14 do -- confetti
			local x = ((k * 97 + B.t * (1 + k % 3)) % 700) - 350
			local y = ((k * 53 + B.t * (2 + k % 2)) % 480) - 470
			Boss.box(parts, x, y, 4, 3, ({ 0xff5a7a, 0x5ac8ff, 0xffd040, 0x8aee6a })[k % 4 + 1], 0.9, 1)
		end
	end
	-- the switch on its cord
	if B.sw then
		Boss.img(parts, B.sw.down and "switch_down" or "switch_up", B.x + SWITCH.x, B.sw.y, 0)
	end
	-- him: body (static legs flicker), head (tubes; all dead when the lights are out or as he dies), face
	if fade > 0 then
		local jit = (B.dying > 130 or B.alpha < 0.95) and math.sin(B.t * 2.3) * 6 or 0
		local bf = math.floor(B.t / 7) % 6
		local slump = B.stun > 0 and 14 or 0
		local by = B.sink + slump
		Boss.img(parts, "body_" .. bf, B.x + jit, by, 0, false, fade)
		local lit = B.mode ~= "dark" and B.dying == 0
		local hf = lit and ("head_" .. (math.floor(B.t / 5) % 4)) or (B.dying > 0 and B.popped < 5 and ("head_" .. (math.floor(B.t / 3) % 4)) or "head_off")
		local tilt = B.stun > 0 and 0.18 or math.sin(B.t * 0.03) * 0.04
		Boss.img(parts, hf, B.x - jit, BODY.neckY + by, 0, false, fade, tilt)
		local faceName = "face_" .. (B.dying > 0 and "closed" or B.face)
		Boss.img(parts, faceName, B.x - jit + math.sin(tilt) * 25, BODY.faceY + by, 0, false, B.mode == "dark" and 1 or fade, tilt)
		if B.stun > 0 then
			local c = V.core(B)
			Boss.img(parts, "heart", c.x, c.y + slump, 0, false, 0.6 + 0.4 * math.abs(math.sin(B.t * 0.15)))
		end
		for _, h in B.hands do arm(B, parts, h, 0) end
	end
	if B.dying > 0 then return end
	-- LIGHTS OUT: his eyes beam
	if B.atk and B.atk.name == "eyes" then
		local a = B.atk
		local Wn = B:sp(EYES.warn)
		if a.t <= Wn then
			Boss.box(parts, -340, a.y - 1, 680, 2, 0xff3040, 0.3 + 0.3 * math.sin(B.t * 0.6), 1)
		elseif a.x2 then
			local x1 = a.side * 340
			Boss.box(parts, math.min(x1, a.x2), a.y - EYES.h / 2, math.abs(a.x2 - x1), EYES.h, 0xff3040, 0.85, 1)
			Boss.box(parts, math.min(x1, a.x2), a.y - 4, math.abs(a.x2 - x1), 8, 0xffffff, 0.9, 1)
		end
	end
	-- NOCLIP: the crack where he'll come up
	if B.atk and B.atk.name == "noclip" and B.atk.warn then
		local x = B.atk.x
		for k = 0, 4 do
			Boss.box(parts, x - 30 + ((B.t * 7 + k * 13) % 60), -6 - k * 2, 10, 2, k % 2 == 0 and 0x5ad0ff or 0xffffff, 0.8, 1)
		end
		Boss.box(parts, x, -2, 70, 10, 0x000000, 0.4, 1, true)
	end
	-- tiles (with their shadows while they're warned)
	for _, q in B.tiles do
		if q.warn > 0 then
			Boss.box(parts, q.x, -3, 46 * (1 - q.warn / B:sp(TILES.warn)) + 10, 7, 0x000000, 0.35, 1, true)
		end
		Boss.img(parts, "tile", q.x, q.y, 1, false, 1, q.r)
	end
	-- beams: a thin warning line, then the column of light
	for _, b in B.beams do
		if b.t <= b.warn then
			Boss.box(parts, b.x - 1, -460, 2, 460, 0xb8f0ff, 0.25 + 0.35 * (b.t / b.warn), 1)
		else
			Boss.box(parts, b.x - BEAMS.w / 2, -460, BEAMS.w, 460, 0xb8f0ff, 0.55, 1)
			Boss.box(parts, b.x - 6, -460, 12, 460, 0xffffff, 0.9, 1)
		end
	end
	-- the doors
	if B.doors then
		for i, d in B.doors.list do
			if d.rise > 0 then
				local name = d.state == "open" and "door_open" or ((i == B.doors.right and d.state == "shut") and "door_hum" or "door_shut")
				if d.state ~= "burst" then Boss.img(parts, name, d.x, 110 * (1 - d.rise), 1) end
			end
		end
	end
	-- balloons
	for _, b in B.balloons do
		Boss.img(parts, "balloon_" .. b.c, b.x, b.y, 1, false, 1, math.sin(B.t * 0.08 + b.ph) * 0.15)
	end
	-- the static tide
	for _, w in B.tides do
		for k = 0, 7 do
			local y = -TIDE.h + k * (TIDE.h / 8)
			local off = ((B.t * 13 + k * 29) % 24) - 12
			Boss.box(parts, w.x - 24 + off * 0.5, y, 48 + off, TIDE.h / 8 + 1, k % 3 == 0 and 0xffffff or (k % 3 == 1 and 0xff2a3a or 0x14080c), 0.85, 1)
		end
	end
	-- THE DEEP END's water, over the floor
	if B.water > 0.02 then
		local surface = lerp(20, FLOOD.surface, B.water)
		Boss.box(parts, -360, surface, 720, 120 - surface, 0x2a9ad8, 0.42, 1)
		Boss.box(parts, -360, surface, 720, 3, 0xd8ffff, 0.8, 1)
		for k = 0, 6 do
			local x = ((k * 113 + B.t * 0.7) % 700) - 350
			Boss.box(parts, x, surface + 10 + (k * 17) % 60, 3, 3, 0xd8ffff, 0.6, 1, true)
		end
	end
end

return V
