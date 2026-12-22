-- THE SCRAPYARD's hazards (port of src/stage/scrapyardStage.js), taking turns every ~11-15 s:
--   THE CRUSHER  - a hydraulic press over one side: red lights and its shadow, then it slams down (18%).
--   THE MAGNET   - the crane's electromagnet crosses overhead, lifting anyone under it and dropping scrap (7% each).
--   LOOSE BLADE  - a giant saw blade breaks loose and rolls across the whole floor (13%) - jump it.

local H = {}

local SY = {
	steel = { 0xd8dce6, 0xa0a6b8, 0x5e6474, 0x2a2e38 },
	cars = { { 0x7a3230, 0x3e1a1a }, { 0x34506a, 0x1a2a3e }, { 0x7e6a36, 0x443818 }, { 0x3e5e36, 0x1e3018 }, { 0x6a6660, 0x3a3834 }, { 0x4e3a5e, 0x281e34 } },
	ink = 0x08060c, spark = { 0xfff0a0, 0xffc83a, 0xff8a2a },
}
H.CYCLE = { kinds = { "crusher", "magnet", "blade" }, gap = 640, jitter = 240, first = 420, warn = 90, color = 0xffb84a }
-- THE CRUSHER: how wide, how long it warns, how fast it falls, how long it stays down, its hit
local CRUSH = { w = 120, warn = 70, fall = 10, hold = 40, rise = 50, hit = { dmg = 18, angle = 50, base = 6.0, growth = 5.4 } }
-- THE MAGNET: how fast it crosses, how high it rides, how hard it lifts (up to `reach` below it), the scrap it drops
local MAG = { speed = 2.2, y = -250, reach = 220, lift = 0.62, every = 34, scrap = { dmg = 7, angle = 70, base = 3.6, growth = 3.4 } }
-- LOOSE BLADE: its size, speed, the warning, its hit
local BLADE = { r = 26, speed = 5.4, warn = 60, hit = { dmg = 13, angle = 60, base = 5.0, growth = 4.8 } }

--- A hit table from a base one plus fields.
local function hit(base, more)
	local t = table.clone(base)
	for k, v in more do t[k] = v end
	return t
end

function H.new()
	return {}
end

--------------------------------------------------------------------------- THE CRUSHER
function H.start_crusher(st, m, h)
	h.title = "THE CRUSHER!"
	h.x = (m.rng:NextNumber() < 0.5 and -1 or 1) * (60 + m.rng:NextNumber() * 120)
end
--- The press's bottom edge at frame t.
local function pressY(t)
	local down, up = CRUSH.warn + CRUSH.fall, CRUSH.warn + CRUSH.fall + CRUSH.hold
	if t < CRUSH.warn then return -230 + math.sin(t * 0.4) * 2 end
	if t < down then return -230 + (t - CRUSH.warn) / CRUSH.fall * 230 end
	if t < up then return 0 end
	return -(t - up) / CRUSH.rise * 230
end
function H.step_crusher(st, m, h, out)
	local W, t = CRUSH.w, h.t
	local x1 = h.x - W / 2
	local down, up = CRUSH.warn + CRUSH.fall, CRUSH.warn + CRUSH.fall + CRUSH.hold
	local y = pressY(t)
	if t == CRUSH.warn then m:event({ k = "sfx", s = "whoosh" }) end
	if t == down then
		m:event({ k = "sfx", s = "bighit" })
		m:event({ k = "sfx", s = "clang" })
		m:event({ k = "shake", a = 12 })
		for i = 0, 13 do m:event({ k = "puff", x = x1 + m.rng:NextNumber() * W, y = -2, c = SY.spark[i % 3 + 1], n = 1 }) end
	end
	if t >= down - 3 and t < down + 6 then
		table.insert(out, hit(CRUSH.hit, { x1 = x1, x2 = x1 + W, y1 = y - 40, y2 = y + 2, dirX = 0, id = "crush" .. h.id, hazard = true, radial = true }))
	end
	return t > up + CRUSH.rise
end

--------------------------------------------------------------------------- THE MAGNET
function H.start_magnet(st, m, h)
	h.title = "THE MAGNET!"
	h.side = m.rng:NextNumber() < 0.5 and -1 or 1
	h.x, h.drops, h.scrap = -h.side * 520, 0, {}
end
function H.step_magnet(st, m, h, out)
	local y = MAG.y
	h.x += h.side * MAG.speed
	for _, f in m.fighters do -- lifted toward it (less the further down they are)
		if f.alive and f.state ~= "respawn" and not f:isIntangible() then
			local dx, dy = math.abs(f.x - h.x), f.y - y
			if dx < 40 and dy > 0 and dy < MAG.reach then
				local k = 1 - dy / MAG.reach
				f.vy -= MAG.lift * k + 0.42
				f.vx += (h.x - f.x) * 0.01
				if f.grounded then f.vy = math.min(f.vy, -3) end
			end
		end
	end
	if h.t % 50 == 0 then m:event({ k = "sfx", s = "zap" }) end
	if h.t % MAG.every == 0 and math.abs(h.x) < 300 then
		h.drops += 1
		table.insert(h.scrap, { x = h.x, y = y + 4, vy = 0, id = h.drops, k = h.drops % #SY.cars + 1 })
	end
	local keep = {}
	for _, p in h.scrap do
		p.vy = math.min(9, p.vy + 0.4)
		p.y += p.vy
		table.insert(out, hit(MAG.scrap, { x1 = p.x - 9, x2 = p.x + 9, y1 = p.y - 7, y2 = p.y + 7, dirX = 0, id = "scrap" .. h.id .. ":" .. p.id, hazard = true }))
		if p.y > -4 and math.abs(p.x) < 272 then
			m:event({ k = "sfx", s = "clang" })
			m:event({ k = "puff", x = p.x, y = -2, c = 0x8a7e6a, n = 4 })
		elseif p.y < 340 then
			table.insert(keep, p)
		end
	end
	h.scrap = keep
	return math.abs(h.x) > 540 and #h.scrap == 0
end

--------------------------------------------------------------------------- LOOSE BLADE
function H.start_blade(st, m, h)
	h.title = "LOOSE BLADE!\nJUMP!"
	h.side = m.rng:NextNumber() < 0.5 and -1 or 1
	h.x = h.side * 300
end
function H.step_blade(st, m, h, out)
	local r = BLADE.r
	local y = -r - 1
	if h.t >= BLADE.warn then h.x -= h.side * BLADE.speed end
	if h.t == BLADE.warn then m:event({ k = "sfx", s = "saw" }) end
	if h.t > BLADE.warn and h.t % 10 == 0 then m:event({ k = "sfx", s = "saw" }) end
	if h.t % 2 == 0 then m:event({ k = "puff", x = h.x + h.side * r * 0.6, y = -2, c = SY.spark[h.t % 3 + 1], n = 1 }) end
	if h.t >= BLADE.warn then
		table.insert(out, hit(BLADE.hit, { x1 = h.x - r, x2 = h.x + r, y1 = y - r, y2 = y + r, dirX = -h.side, id = "blade" .. h.id, hazard = true }))
	end
	return h.t > BLADE.warn and math.abs(h.x) > 640
end

--------------------------------------------------------------------------- the screens
function H.snap(st, h)
	if not h then return nil end
	local s = { k = h.kind, t = h.t, x = math.round(h.x), sd = h.side }
	if h.kind == "magnet" then
		s.sc = {}
		for _, p in h.scrap do table.insert(s.sc, { math.round(p.x), math.round(p.y), p.k }) end
	end
	return s
end

function H.draw(g, s)
	if s.k == "crusher" then
		local W, t = CRUSH.w, s.t
		local x1, top = s.x - W / 2, -360
		local down = CRUSH.warn + CRUSH.fall
		local y = pressY(t)
		if t < down then -- its shadow on the floor, and the warning lights
			g:fillStyle(0x000000, 0.25 + ((t % 10 < 5) and 0.2 or 0))
			g:fillRect(x1, -6, W, 6)
			g:fillStyle(0xff2a2a, (t % 10 < 5) and 1 or 0.3)
			g:fillRect(x1 + 4, y - 30, 6, 6)
			g:fillRect(x1 + W - 10, y - 30, 6, 6)
		end
		g:fillStyle(SY.steel[4], 1)
		g:fillRect(s.x - 10, top, 20, y - top - 40) -- the piston
		g:fillStyle(SY.steel[2], 1)
		g:fillRect(s.x - 6, top, 4, y - top - 40)
		g:fillStyle(SY.ink, 1)
		g:fillRect(x1 - 2, y - 42, W + 4, 44) -- the head
		g:fillStyle(0xe8b818, 1)
		g:fillRect(x1, y - 40, W, 40)
		g:fillStyle(SY.ink, 1)
		for x = x1, x1 + W - 1, 16 do -- hazard stripes
			g:fillTriangle(x, y - 40, x + 8, y - 40, x, y - 32)
			g:fillTriangle(x + 8, y - 8, x + 16, y - 8, x + 16, y)
		end
		g:fillStyle(SY.steel[3], 1)
		g:fillRect(x1, y - 6, W, 6)
	elseif s.k == "magnet" then
		local y = MAG.y
		g:fillStyle(SY.steel[4], 1)
		g:fillRect(s.x - 1, y - 200, 2, 170) -- its cable
		g:fillStyle(SY.ink, 1)
		g:fillRect(s.x - 32, y - 32, 64, 28)
		g:fillStyle(SY.steel[3], 1)
		g:fillRect(s.x - 30, y - 30, 60, 24)
		g:fillStyle(SY.steel[1], 1)
		g:fillRect(s.x - 30, y - 30, 60, 3)
		g:fillStyle(0xe8323a, 1)
		g:fillRect(s.x - 30, y - 10, 60, 4)
		if s.t % 4 < 2 then -- crackling
			g:lineStyle(1, 0x7ad8ff, 0.8)
			for i = 0, 2 do
				local x = s.x - 24 + i * 24
				g:lineBetween(x, y - 6, x + (math.random() - 0.5) * 16, y + 14)
			end
		end
		g:fillStyle(0x7ad8ff, 0.06)
		g:fillTriangle(s.x - 30, y - 6, s.x + 30, y - 6, s.x, y + MAG.reach)
		for _, p in s.sc do
			local car = SY.cars[p[3]]
			g:fillStyle(SY.ink, 1)
			g:fillRect(p[1] - 9, p[2] - 7, 18, 14)
			g:fillStyle(car[1], 1)
			g:fillRect(p[1] - 8, p[2] - 6, 16, 8)
			g:fillStyle(car[2], 1)
			g:fillRect(p[1] - 8, p[2] + 2, 16, 4)
		end
	elseif s.k == "blade" then
		local r = BLADE.r
		local y = -r - 1
		local a = s.t * 0.5 * -s.sd
		g:fillStyle(SY.ink, 1)
		g:fillCircle(s.x, y, r + 2)
		g:fillStyle(SY.steel[2], 1)
		g:fillCircle(s.x, y, r)
		g:fillStyle(SY.steel[1], 1)
		for i = 0, 15 do -- the teeth
			local q = a + i * math.pi / 8
			local c, sn = math.cos(q), math.sin(q)
			g:fillTriangle(s.x + c * r, y + sn * r, s.x + math.cos(q + 0.3) * r, y + math.sin(q + 0.3) * r, s.x + c * (r + 6), y + sn * (r + 6))
		end
		g:fillStyle(SY.steel[3], 1)
		g:fillCircle(s.x, y, r * 0.45)
		g:fillStyle(SY.ink, 1)
		g:fillCircle(s.x, y, 4)
		g:fillStyle(SY.steel[4], 1)
		for i = 0, 2 do
			local q = a + i * 2.09
			g:fillRect(s.x + math.cos(q) * r * 0.7 - 2, y + math.sin(q) * r * 0.7 - 2, 4, 4)
		end
	end
end

return H
