-- GRAVEMOON BRIDGE's hazards (port of src/stage/moonStage.js), one at a time every 10-14 s with a CAUTION banner:
--   GARGOYLE GAZE - a gargoyle's head rises over one end of the bridge, its eyes burning brighter, then it fires a
--                   red eye-beam along the deck at ankle height. Jump!
--   BAT SWARM     - a swarm of bats streams across the sky in a wave, through the ledges and the air. Stay low.
-- THE LANTERN: every attack that hits it sets it swinging and cracks the glass; on the 10th hit the chain snaps: it
-- falls (hurting anyone under it), shatters on the deck and fire spreads across the bridge for 10 s. A new lantern
-- is lowered 15 s later. (The capture leaves the lantern out of the stage picture: it's drawn here.)

local H = {}

local S = {
	outline = 0x0a0818, streak = 0x5a56a8, lava = 0xff5a2a, lavaHot = 0xffb040, lavaDark = 0x8a1a10,
	stoneLight = 0xb3becd, stoneMid = 0x38384f, stoneDark = 0x232239,
	iron = 0x2a2838, ironLit = 0x55526e, ironDark = 0x15131f,
	lanternFrame = 0x24182a, glass = 0xff6a20, glassHot = 0xffc060, eye = 0xff3a3a,
}
H.CYCLE = { kinds = { "gaze", "bats" }, gap = 600, jitter = 240, first = 420, warn = 90, color = 0xff6a6a }
-- the crossbeam's y (platform 4) + 7 = where the chain hangs from
local ANCHOR_Y = -170 + 7
local DECK = { x1 = -300, x2 = 300 }

function H.new()
	return { lamp = { state = "hung", hits = 0, ang = 0, vel = 0, seen = {}, nseen = 0, t = 0, drop = 1, id = 0 }, t = 0 }
end

--------------------------------------------------------------------------- THE LANTERN
--- Where the lantern's body is right now (world), for hits.
local function lampBox(L)
	local ay = ANCHOR_Y - (1 - L.drop) * 40
	local cx, cy = math.sin(L.ang) * 45, ay + math.cos(L.ang) * 45
	return { x1 = cx - 10, x2 = cx + 10, y1 = cy - 16, y2 = cy + 16, cx = cx, cy = cy }
end

--- Fighters' attacks: each new one that touches the hanging lantern knocks it swinging and cracks it; 10 = it falls.
function H.strike(st, m, hbs)
	local L = st.lamp
	if L.state ~= "hung" then return end
	local b = lampBox(L)
	for _, hb in hbs do
		if hb.owner and not hb.grab and not L.seen[hb.id] and hb.x1 < b.x2 and hb.x2 > b.x1 and hb.y1 < b.y2 and hb.y2 > b.y1 then
			L.seen[hb.id] = true
			L.nseen += 1
			L.hits += 1
			local dir = hb.facing or math.sign(b.cx - hb.owner.x)
			if dir == 0 then dir = 1 end
			L.vel += dir * (0.07 + m.rng:NextNumber() * 0.03) -- knocked swinging
			m:event({ k = "sfx", s = "clang" })
			m:event({ k = "puff", x = b.cx, y = b.cy, c = S.glassHot, n = 4 })
			if L.hits >= 10 then -- the chain snaps
				L.state, L.x, L.y = "fall", b.cx, b.cy - 12
				L.vx, L.vy, L.rot, L.t = math.sin(L.ang) * 1.5 + L.vel * 20, -1, -L.ang, 0
				L.id += 1
				m:event({ k = "sfx", s = "shield" })
				m:event({ k = "shake", a = 4 })
			end
		end
	end
	if L.nseen > 400 then
		L.seen, L.nseen = {}, 0
	end
end

--- The lantern every frame: swinging, falling, the fire, a new one lowered.
function H.ambient(st, m, out)
	st.t += 1
	local L = st.lamp
	if L.state == "hung" or L.state == "lower" then
		-- a pendulum: knocked by hits, settling back to a gentle idle sway
		L.vel += -math.sin(L.ang) * 0.018 + math.sin(st.t * 0.03) * 0.0004
		L.vel *= 0.988
		L.ang += L.vel
		if L.state == "lower" then -- a new lantern let down on its chain
			L.drop = math.min(1, L.drop + 0.012)
			if L.drop >= 1 then L.state = "hung" end
		end
		return
	end
	if L.state == "fall" then -- falling, tumbling, hurting anyone underneath
		L.t += 1
		L.vy += 0.4
		L.x += L.vx
		L.y += L.vy
		L.rot += L.vx * 0.04
		table.insert(out, { x1 = L.x - 10, x2 = L.x + 10, y1 = L.y + 20, y2 = L.y + 62, dmg = 8, angle = 70, base = 3.6, growth = 3.8, id = "lampfall" .. L.id, hazard = true })
		if L.y + 60 >= 0 or L.t > 120 then -- shatters on the deck
			L.state, L.t = "fire", 0
			L.x = math.clamp(L.x, -290, 290)
			L.l, L.r = L.x, L.x
			m:event({ k = "sfx", s = "bighit" })
			m:event({ k = "sfx", s = "flame" })
			m:event({ k = "shake", a = 10 })
			for i = 0, 23 do m:event({ k = "puff", x = L.x, y = -6, c = (i % 3 ~= 0) and S.lava or S.glassHot, n = 1 }) end
			m:event({ k = "btext", x = L.x, y = 20, s = "THE BRIDGE IS BURNING!", c = 0xff8a3a })
		end
		return
	end
	if L.state == "fire" then -- fire across the bridge for 10 s
		L.t += 1
		local spread = 7
		L.l, L.r = math.max(DECK.x1, L.l - spread), math.min(DECK.x2, L.r + spread)
		local fade = L.t > 540 and (600 - L.t) / 60 or 1
		if st.t % 14 == 0 then m:event({ k = "sfx", s = "flame" }) end
		if fade > 0.3 then
			table.insert(out, { x1 = L.l, x2 = L.r, y1 = -18, y2 = 2, dmg = 3, angle = 85, base = 3.2, growth = 1.0, id = "lampfire" .. L.id .. ":" .. (L.t // 40), hazard = true })
		end
		if L.t >= 600 then L.state, L.t = "gone", 0 end
		return
	end
	if L.state == "gone" then
		L.t += 1
		if L.t >= 900 then -- a fresh lantern is lowered 15 s later
			L.state, L.hits, L.ang, L.vel, L.drop, L.t = "lower", 0, 0, 0, 0, 0
			L.seen, L.nseen = {}, 0
		end
	end
end

--------------------------------------------------------------------------- GARGOYLE GAZE
function H.start_gaze(st, m, h)
	h.side = m.rng:NextNumber() < 0.5 and -1 or 1
	h.title = "GARGOYLE GAZE - JUMP!"
end
function H.step_gaze(st, m, h, out)
	local hx, dir, beamY = h.side * 274, -h.side, -9
	if h.t == 2 then m:event({ k = "sfx", s = "rumble" }) end
	if h.t == 90 then
		m:event({ k = "sfx", s = "laser" })
		m:event({ k = "shake", a = 5 })
	end
	if h.t >= 90 and h.t < 140 then -- the beam: shoots out fast, then holds
		local bt = h.t - 90
		local len = math.min(640, bt * 26)
		local x0 = hx + dir * 8
		local x1 = x0 + dir * len
		local lo, w = math.min(x0, x1), math.abs(x1 - x0)
		if bt % 3 == 0 then m:event({ k = "puff", x = x1, y = beamY, c = S.eye, n = 2 }) end
		if bt % 12 == 0 and bt > 0 then m:event({ k = "sfx", s = "laser" }) end
		if bt < 46 then
			table.insert(out, { x1 = lo, x2 = lo + w, y1 = beamY - 6, y2 = beamY + 6, dmg = 10, angle = 72, base = 4.6, growth = 4.4, dirX = dir, id = "gaze" .. h.id, hazard = true })
		end
	end
	return h.t > 186
end

--------------------------------------------------------------------------- BAT SWARM
function H.start_bats(st, m, h)
	h.side = m.rng:NextNumber() < 0.5 and -1 or 1
	h.title = "BAT SWARM - STAY LOW!"
	h.bats = {}
	for i = 0, 11 do
		table.insert(h.bats, { x = h.side * (360 + i * 30 + m.rng:NextNumber() * 20), y = -80 - m.rng:NextNumber() * 80, ph = m.rng:NextNumber() * 6, sp = 3 + m.rng:NextNumber() * 0.8, id = i })
	end
end
--- A bat's height at a moment.
local function batY(b, t)
	return math.round(b.y + math.sin(t * 0.12 + b.ph) * 18)
end
function H.step_bats(st, m, h, out)
	local dir = -h.side
	if h.t < 90 then -- a few scouts flit about the far edge
		if h.t % 30 == 5 then m:event({ k = "sfx", s = "bats" }) end
		return false
	end
	if h.t % 18 == 0 then m:event({ k = "sfx", s = "bats" }) end
	local left = 0
	for _, b in h.bats do
		b.x += dir * b.sp
		if dir * b.x <= 420 then -- (not flown off the far side yet)
			left += 1
			local x, y = math.round(b.x), batY(b, h.t)
			table.insert(out, { x1 = x - 12, x2 = x + 12, y1 = y - 7, y2 = y + 7, dmg = 3, angle = 65, base = 3, growth = 2.2, dirX = dir, id = "bat" .. h.id .. ":" .. b.id, hazard = true })
		end
	end
	return left == 0
end

--------------------------------------------------------------------------- the screens
function H.snap(st, h)
	local L = st.lamp
	local s = { ls = L.state, a = math.round(L.ang * 1000) / 1000, hi = L.hits, d = L.drop, lt = L.t }
	if L.state == "fall" then s.lx, s.ly, s.lr = math.round(L.x), math.round(L.y), math.round(L.rot * 100) / 100 end
	if L.state == "fire" then s.fl, s.fr = math.round(L.l), math.round(L.r) end
	if h then
		s.k, s.t, s.sd = h.kind, h.t, h.side
		if h.kind == "bats" and h.t >= 90 then
			local bx, by = {}, {}
			for i, b in h.bats do bx[i], by[i] = math.round(b.x), batY(b, h.t) end
			s.bx, s.by = bx, by
		end
	end
	return s
end

--- pixelDisc from moonArt.js: a disc on the stone kit's two-pixel grid.
local function pixelDisc(g, x, y, r)
	local yy = -r
	while yy < r do
		local half = math.floor(math.sqrt(math.max(0, r * r - (yy + 2) ^ 2)) / 2) * 2
		g:fillRect(math.round(x / 2) * 2 - half, math.round((y + yy) / 2) * 2, half * 2, 4)
		yy += 4
	end
end
--- A curved horn: steps along an arc from (x, y), thick at the root and thin at the tip.
local function horn(g, x, y, dir, len, curl, thick, col, lit)
	col, lit = col or S.iron, lit or S.ironLit
	local steps = math.ceil(len * 1.5)
	local pts = {}
	for i = 0, steps do
		local k = i / steps
		local a = k * curl
		table.insert(pts, { math.round(x + dir * math.sin(a) * len * 0.7), math.round(y - (1 - math.cos(a)) * len * 0.15 - k * len * 0.6), math.max(1, math.round(thick * (1 - k * 0.85))) })
	end
	g:fillStyle(S.outline, 1)
	for _, p in pts do g:fillRect(p[1] - p[3] // 2 - 1, p[2] - 1, p[3] + 2, 3) end
	g:fillStyle(col, 1)
	for _, p in pts do g:fillRect(p[1] - p[3] // 2, p[2], p[3], 1) end
	g:fillStyle(lit, 1)
	for _, p in pts do
		if p[3] > 2 then g:fillRect(p[1] - p[3] // 2, p[2], math.max(1, math.round(p[3] / 3)), 1) end
	end
end
-- the cracks spreading over the glass, one more with every hit: x, y, slant, length
local CR = { { -5, 5, 1, 4 }, { 3, 6, -1, 5 }, { -4, 14, 2, 3 }, { 4, 16, -2, 4 }, { -5, 19, 3, 2 }, { 2, 4, 2, 3 }, { -3, 9, -1, 4 }, { 5, 11, -2, 3 }, { 0, 18, 2, 3 } }
--- The lantern's body in its own coordinates: (0, 0) is the chain's anchor, the lantern hangs 33 px below it.
local function drawLamp(g, flick, hits, chain)
	local ly = 33
	if chain then
		for y = 0, ly - 1, 4 do
			g:fillStyle(S.ironLit, 1)
			g:fillRect(-1, y, 3, 2)
			g:fillStyle(S.ironDark, 1)
			g:fillRect(0, y + 2, 1, 2)
		end
	end
	g:fillStyle(S.glass, 0.08 + 0.04 * flick)
	pixelDisc(g, 0, ly + 12, 34)
	g:fillStyle(S.glass, 0.12 + 0.05 * flick)
	pixelDisc(g, 0, ly + 12, 20)
	g:fillStyle(S.outline, 1)
	g:fillRect(-9, ly - 2, 18, 30)
	g:fillStyle(S.lanternFrame, 1)
	g:fillRect(-8, ly - 1, 16, 4)
	g:fillRect(-8, ly + 23, 16, 4)
	g:fillRect(-4, ly - 5, 8, 4)
	g:fillStyle(S.glass, 1)
	g:fillRect(-6, ly + 3, 12, 20)
	g:fillStyle(S.glassHot, 1)
	g:fillRect(-2, ly + 8 + math.round(flick * 3), 4, 10 - math.round(flick * 3))
	g:fillStyle(0xfff0d0, 1)
	for i = 1, math.min(hits, #CR) do
		local c = CR[i]
		for k = 0, c[4] - 1 do g:fillRect(c[1] + math.round(c[3] * k / 2), ly + c[2] + k, 1, 1) end
	end
	g:fillStyle(S.lanternFrame, 1)
	g:fillRect(-1, ly + 3, 2, 20)
	g:fillRect(-6, ly + 12, 12, 1)
end
--- The gargoyle's head at (x, y), facing `dir`, its eyes glowing `glow` (0..1).
local function gargoyleHead(g, x, y, dir, glow)
	g:fillStyle(S.outline, 1)
	g:fillRect(x - 15, y - 14, 30, 30)
	g:fillStyle(S.stoneMid, 1)
	g:fillRect(x - 13, y - 12, 26, 26)
	g:fillStyle(S.stoneLight, 1)
	g:fillRect(x - 13, y - 12, 8, 26)
	g:fillStyle(S.stoneDark, 1)
	g:fillRect(x + dir * 2 - 9, y + 6, 18, 6) -- jaw
	g:fillStyle(0xe6eaff, 1)
	for k = -2, 2 do g:fillRect(x + dir * 2 + k * 4 - 1, y + 6, 2, 3) end -- fangs
	horn(g, x - 9, y - 12, -1, 16, 1.6, 5)
	horn(g, x + 9, y - 12, 1, 16, 1.6, 5)
	g:fillStyle(S.eye, 0.25 * glow)
	pixelDisc(g, x + dir * 4, y - 3, 10 + glow * 6) -- eye glow
	for _, ex in { -5, 5 } do
		g:fillStyle(S.outline, 1)
		g:fillRect(x + dir * 3 + ex - 3, y - 6, 6, 5)
		g:fillStyle(glow > 0.9 and 0xffd0d0 or S.eye, 0.4 + 0.6 * glow)
		g:fillRect(x + dir * 3 + ex - 2, y - 5, 4, 3)
	end
end
--- A chunky bat, rimmed in moonlight so it reads on the night sky.
local function bat(g, x, y, flap)
	local up = flap and -6 or 3
	local function wing(c, o)
		g:fillStyle(c, 1)
		g:fillRect(x - 4 - o, y - 4 - o, 9 + o * 2, 9 + o * 2) -- body
		g:fillRect(x - 15 - o, y + up - o, 11 + o, 4 + o * 2)
		g:fillRect(x - 9 - o, y + up / 2 - o, 5 + o, 4 + o * 2) -- wings
		g:fillRect(x + 5, y + up - o, 11 + o, 4 + o * 2)
		g:fillRect(x + 5, y + up / 2 - o, 5 + o, 4 + o * 2)
		g:fillRect(x - 4 - o, y - 8 - o, 2 + o * 2, 4 + o)
		g:fillRect(x + 3 - o, y - 8 - o, 2 + o * 2, 4 + o) -- ears
	end
	wing(S.streak, 1)
	wing(S.outline, 0)
	g:fillStyle(S.eye, 1)
	g:fillRect(x - 2, y - 2, 2, 2)
	g:fillRect(x + 1, y - 2, 2, 2)
end

function H.draw(g, s, t)
	local flick = (math.sin(t * 0.7) + math.sin(t * 1.9 + 1)) * 0.25
	-- the lantern
	if s.ls == "hung" or s.ls == "lower" then
		g:setOffset(0, ANCHOR_Y - (1 - (s.d or 1)) * 40, -s.a)
		drawLamp(g, flick, s.hi, true)
		g:setOffset()
	else
		g:fillStyle(S.ironLit, 1) -- the snapped chain end, still hanging from the crossbeam
		for y = 0, 13, 4 do g:fillRect(-1, ANCHOR_Y + y, 3, 2) end
		if s.ls == "fall" then
			g:setOffset(s.lx, s.ly, s.lr)
			drawLamp(g, flick, 9, false)
			g:setOffset()
		elseif s.ls == "fire" then
			local fade = s.lt > 540 and (600 - s.lt) / 60 or 1
			g:fillStyle(S.lava, 0.12 * fade)
			g:fillRect(s.fl, -40, s.fr - s.fl, 40) -- heat glow over the deck
			for x = s.fl, s.fr - 1, 6 do
				local hgt = (8 + 7 * math.abs(math.sin(x * 0.37 + t * 0.31)) + 4 * math.abs(math.sin(x * 0.11 - t * 0.17))) * fade
				g:fillStyle(S.lavaDark, 0.9 * fade)
				g:fillRect(x, -math.round(hgt * 0.4), 6, math.round(hgt * 0.4))
				g:fillStyle(S.lava, fade)
				g:fillRect(x + 1, -math.round(hgt * 0.75), 4, math.round(hgt * 0.75) - 1)
				g:fillStyle(S.lavaHot, fade)
				g:fillRect(x + 2, -math.round(hgt * 0.5), 2, math.round(hgt * 0.5) - 2)
			end
		end
	end
	-- the hazard
	if s.k == "gaze" then
		local hx, dir, beamY = s.sd * 274, -s.sd, -9
		local rise = s.t < 30 and s.t / 30 or (s.t > 160 and math.max(0, 1 - (s.t - 160) / 24) or 1)
		local hy = math.round(30 - rise * 48)
		local glow = math.min(1, s.t / 88)
		gargoyleHead(g, hx, hy, dir, s.t < 140 and glow or 1 - (s.t - 140) / 20)
		if s.t > 60 and s.t < 90 then -- light gathering in its eyes
			for i = 0, 2 do
				local a = s.t * 0.4 + i * 2.1
				local d = 20 - (s.t - 60) * 0.6
				g:fillStyle(S.eye, 1)
				g:fillRect(math.round(hx + dir * 4 + math.cos(a) * d), math.round(hy - 3 + math.sin(a) * d), 2, 2)
			end
		end
		if s.t >= 90 and s.t < 140 then
			local bt = s.t - 90
			local len = math.min(640, bt * 26)
			local x0 = hx + dir * 8
			local x1 = x0 + dir * len
			local fade = bt > 42 and (50 - bt) / 8 or 1
			local wob = (bt % 4 < 2) and 1 or 0
			local lo, w = math.min(x0, x1), math.abs(x1 - x0)
			g:fillStyle(S.eye, 0.35 * fade)
			g:fillRect(lo, beamY - 7 - wob, w, 14 + wob * 2)
			g:fillStyle(S.eye, fade)
			g:fillRect(lo, beamY - 4, w, 8)
			g:fillStyle(0xffd0d0, fade)
			g:fillRect(lo, beamY - 1, w, 2)
			for k = 0, 7 do
				local sx = x0 + dir * ((bt * 9 + k * 83) % math.max(1, len))
				g:fillStyle(0xffffff, fade)
				g:fillRect(math.round(sx), beamY - 5 + (k % 3) * 4, 3, 1)
			end
		end
	elseif s.k == "bats" then
		if s.t < 90 then
			for i = 0, 3 do
				local a = s.t * 0.12 + i * 1.6
				bat(g, math.round(s.sd * 262 + math.cos(a) * 26), math.round(-120 + math.sin(a * 1.3) * 22), ((s.t // 4) % 2) == (i % 2))
			end
		elseif s.bx then
			local dir = -s.sd
			for i, x in s.bx do
				if dir * x <= 420 then bat(g, x, s.by[i], (((s.t // 4) + (i - 1)) % 2) == 0) end
			end
		end
	end
end

return H
