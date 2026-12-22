-- NEON ARCADE's hazards (port of src/stage/arcadeStage.js), inspired by famous retro moves (original designs), one
-- at a time every 10-14 s with an arcade CAUTION banner:
--   PIXEL WAVE   - an energy ball charges at one edge, then flies across at standing height (sometimes one each side)
--   SPIN DASH    - a spiked wheel revs up at the edge, then blasts across the floor
--   BLOCK DROP   - three puzzle blocks drop where their shadows show; landed, they're platforms for a few seconds
--   INVADER RAID - a squadron of pixel aliens marches in overhead, stepping side to side and raining lasers

local StageHz = require(script.Parent.Parent.Sim.StageHz)

local H = {}

local A = {
	outline = 0x0a0418,
	wave = { 0x0a2a8a, 0x2a6aff, 0x5ae0ff, 0xc8f8ff, 0xffffff },
	saw = { 0x5a0a3a, 0xc8186a, 0xff4fa0, 0xffb8d8 },
	blocks = { { 0xff3f5a, 0xff8aa0, 0x8a0a2a }, { 0xffd23f, 0xfff0a0, 0x9a6a00 }, { 0x3ae6ff, 0xb8f8ff, 0x0a6a8a }, { 0x5aff8a, 0xc8ffd8, 0x0a7a3a }, { 0xb06aff, 0xe0c0ff, 0x4a1a8a } },
	alien = { D = 0x7aff5a, E = 0x0a2a0a, X = 0xb06aff, L = 0xffd23f, T = 0x7a3ac0 }, laser = 0xff3f5a,
}
H.CYCLE = { kinds = { "wave", "spin", "blocks", "invaders" }, gap = 600, jitter = 240, first = 480, firstJitter = 0, warn = 90, color = 0xffd23f }
-- the falling puzzle pieces, as cells (cell = 14 px)
local PIECES = {
	{ { 0, 0 }, { 1, 0 }, { 2, 0 }, { 3, 0 } }, -- line
	{ { 0, 0 }, { 1, 0 }, { 0, 1 }, { 1, 1 } }, -- square
	{ { 0, 0 }, { 1, 0 }, { 2, 0 }, { 1, 1 } }, -- tee
	{ { 0, 0 }, { 0, 1 }, { 1, 1 }, { 2, 1 } }, -- hook
	{ { 1, 0 }, { 2, 0 }, { 0, 1 }, { 1, 1 } }, -- zigzag
}
local CELL = 14
local ALIEN = {
	{ "....DDDDD....", "...DDEDEDD...", "..DDDDDDDDD..", ".XXXXXXXXXXX.", "XXLXXLXXLXXLX", ".XXXXXXXXXXX.", "...T..T..T...", "..T...T...T.." },
	{ "....DDDDD....", "...DDEDEDD...", "..DDDDDDDDD..", ".XXXXXXXXXXX.", "XLXXLXXLXXLXX", ".XXXXXXXXXXX.", "...T..T..T...", "....T.T.T...." },
}
local FLOOR = { x1 = -290, x2 = 290 }

function H.new()
	return { landed = {}, uid = 0 }
end

--------------------------------------------------------------------------- landed blocks (they outlive their hazard)
--- Landed pieces: platforms for 4 s, then they blink and vanish (anyone standing on one drops).
function H.ambient(st, m)
	local keep = {}
	for _, d in st.landed do
		d.life -= 1
		if d.life <= 0 then
			StageHz.removePlatform(m, d.plat)
			m:event({ k = "puff", x = d.x, y = d.y + 10, c = d.col[2], n = 10 })
			m:event({ k = "sfx", s = "item" })
		else
			table.insert(keep, d)
		end
	end
	st.landed = keep
end

--------------------------------------------------------------------------- PIXEL WAVE
function H.start_wave(st, m, h)
	local side = m.rng:NextNumber() < 0.5 and -1 or 1
	h.title = "PIXEL WAVE - JUMP!"
	h.balls = { { side = side, x = side * 296, delay = 0 } }
	if m.rng:NextNumber() < 0.4 then table.insert(h.balls, { side = -side, x = -side * 296, delay = 70 }) end
end
function H.step_wave(st, m, h, out)
	local alive = 0
	local y = -26
	for _, w in h.balls do
		local lt = h.t - w.delay
		if lt < 0 then
			alive += 1
		elseif lt < 80 then -- charging at the edge
			alive += 1
			if lt == 79 then
				m:event({ k = "sfx", s = "limit" })
				m:event({ k = "shake", a = 4 })
			end
		else
			w.x -= w.side * 5.6
			if math.abs(w.x) <= 420 then
				alive += 1
				table.insert(out, { x1 = w.x - 13, x2 = w.x + 13, y1 = y - 12, y2 = y + 12, dmg = 12, angle = 36, base = 5, growth = 5.2, dirX = -w.side, id = "wave" .. h.id .. w.side, hazard = true })
			end
		end
	end
	return h.t > 90 and alive == 0
end

--------------------------------------------------------------------------- SPIN DASH
function H.start_spin(st, m, h)
	h.side = m.rng:NextNumber() < 0.5 and -1 or 1
	h.title = "SPIN DASH - GET OFF THE FLOOR!"
	h.x, h.ang = h.side * 268, 0
end
function H.step_spin(st, m, h, out)
	local y = -14
	if h.t < 90 then -- revving: spins faster and faster, kicking up dust
		h.ang += 0.1 + h.t * 0.012
		if h.t % 4 == 0 then m:event({ k = "puff", x = h.x + h.side * 12, y = -2, c = 0xff4fa0, n = 2 }) end
		if h.t % 12 == 0 then m:event({ k = "sfx", s = "dodge" }) end
	else
		if h.t == 90 then
			m:event({ k = "sfx", s = "djump" })
			m:event({ k = "shake", a = 5 })
		end
		h.x -= h.side * 9
		h.ang += 0.9
		if h.t % 2 == 0 then m:event({ k = "puff", x = h.x, y = -2, c = 0xffb8d8, n = 1 }) end
		table.insert(out, { x1 = h.x - 13, x2 = h.x + 13, y1 = y - 13, y2 = y + 13, dmg = 11, angle = 55, base = 4.6, growth = 5.4, dirX = -h.side, id = "spin" .. h.id, hazard = true })
	end
	return math.abs(h.x) > 420
end

--------------------------------------------------------------------------- BLOCK DROP
function H.start_blocks(st, m, h)
	h.title = "BLOCK DROP - WATCH THE SHADOWS!"
	h.drops = {}
	local used = {}
	for i = 0, 2 do
		local shape = PIECES[math.floor(m.rng:NextNumber() * #PIECES) + 1]
		local wCells, hCells = 0, 0
		for _, c in shape do
			wCells, hCells = math.max(wCells, c[1] + 1), math.max(hCells, c[2] + 1)
		end
		local x = 0
		for _ = 1, 20 do -- aim near fighters, keep pieces apart and on the stage
			local alive = {}
			for _, f in m.fighters do
				if f.alive then table.insert(alive, f) end
			end
			local tgt = (#alive > 0 and m.rng:NextNumber() < 0.7) and alive[math.floor(m.rng:NextNumber() * #alive) + 1].x or (m.rng:NextNumber() - 0.5) * 480
			x = math.clamp(math.round(tgt / CELL) * CELL, -280 + wCells * CELL / 2, 280 - wCells * CELL / 2)
			local apart = true
			for _, u in used do
				if math.abs(u - x) <= 80 then apart = false end
			end
			if apart then break end
		end
		table.insert(used, x)
		table.insert(h.drops, { shape = table.find(PIECES, shape), wCells = wCells, hCells = hCells, x = x, y = -460, vy = 0, at = 40 + i * 45, landed = false,
			col = A.blocks[math.floor(m.rng:NextNumber() * #A.blocks) + 1] })
	end
end
function H.step_blocks(st, m, h, out)
	local falling = 0
	for _, d in h.drops do
		if not d.landed then
			falling += 1
			local w = d.wCells * CELL
			local x0 = d.x - w / 2
			if h.t >= d.at then
				d.vy = math.min(14, d.vy + 0.45)
				d.y += d.vy
				local hh = d.hCells * CELL
				if d.y + hh >= 0 then -- landed
					d.y, d.landed, d.life = -hh, true, 330
					m:event({ k = "shake", a = 8 })
					m:event({ k = "sfx", s = "bighit" })
					m:event({ k = "puff", x = d.x, y = -2, c = d.col[1], n = 12 })
					d.plat = { x1 = x0, x2 = x0 + w, y = d.y, solid = false, block = true }
					table.insert(m.stage.platforms, d.plat)
					table.insert(st.landed, d)
				end
				table.insert(out, { x1 = x0, x2 = x0 + w, y1 = d.y, y2 = d.y + hh, dmg = 14, angle = 72, base = 4.4, growth = 5, id = "block" .. h.id .. ":" .. d.x, hazard = true })
			end
		end
	end
	return h.t > 60 and falling == 0
end

--------------------------------------------------------------------------- INVADER RAID
function H.start_invaders(st, m, h)
	h.title = "INVADER RAID - DODGE THE LASERS!"
	h.aliens, h.lasers = {}, {}
	for i = 0, 5 do table.insert(h.aliens, { col = i, row = i % 2, cool = 60 + math.floor(m.rng:NextNumber() * 90) }) end
	h.oy = -330
end
--- The squadron's step from side to side (frame t), and which of the two frames the aliens show.
local function march(t)
	local step = t // 22
	return (((step % 8) < 4) and (step % 4) or (4 - (step % 4))) * 24 - 48, step % 2
end
function H.step_invaders(st, m, h, out)
	local leaving = h.t > 560
	if h.t < 80 then h.oy += 2 elseif leaving then h.oy -= 3 end -- fly in / retreat
	local mx = march(h.t)
	for _, a in h.aliens do
		local ax, ay = -150 + a.col * 60 + mx, h.oy + a.row * 26
		if h.t > 80 and not leaving then
			a.cool -= 1
			if a.cool <= 0 then
				a.cool = 70 + math.floor(m.rng:NextNumber() * 60)
				st.uid += 1
				table.insert(h.lasers, { x = ax, y = ay + 26, id = st.uid })
				m:event({ k = "sfx", s = "zap" })
			end
		end
	end
	local keep = {}
	for _, l in h.lasers do
		l.y += 4.6
		table.insert(out, { x1 = l.x - 4, x2 = l.x + 4, y1 = l.y - 12, y2 = l.y, dmg = 5, angle = 82, base = 2.6, growth = 3, id = "laser" .. l.id, hazard = true })
		local dead = false
		if l.y >= 0 and l.x > FLOOR.x1 and l.x < FLOOR.x2 then
			dead = true
			m:event({ k = "puff", x = l.x, y = -2, c = A.laser, n = 4 })
		end
		if l.y > 400 then dead = true end
		if not dead then table.insert(keep, l) end
	end
	h.lasers = keep
	return leaving and h.oy < -420 and #h.lasers == 0
end

--------------------------------------------------------------------------- the screens
function H.snap(st, h)
	local s = {}
	if #st.landed > 0 then
		s.ld = {}
		for _, d in st.landed do table.insert(s.ld, { d.shape, d.x, d.y, table.find(A.blocks, d.col), d.life }) end
	end
	if h then
		s.k, s.t = h.kind, h.t
		if h.kind == "wave" then
			s.b = {}
			for _, w in h.balls do table.insert(s.b, { w.side, math.round(w.x), w.delay }) end
		elseif h.kind == "spin" then
			s.sd, s.x, s.a = h.side, math.round(h.x), math.round(h.ang * 100) / 100
		elseif h.kind == "blocks" then
			s.d = {}
			for _, d in h.drops do
				if not d.landed then table.insert(s.d, { d.shape, d.x, math.round(d.y), table.find(A.blocks, d.col), d.at }) end
			end
		elseif h.kind == "invaders" then
			s.oy = h.oy
			s.l = {}
			for _, l in h.lasers do table.insert(s.l, { math.round(l.x), math.round(l.y) }) end
		end
	end
	return s
end

--- An energy orb at (x, y), radius r.
local function orb(g, x, y, r, t)
	local X, Y = math.round(x), math.round(y)
	g:fillStyle(A.wave[2], 0.35)
	g:fillCircle(X, Y, r + 5 + ((t % 4 < 2) and 1 or 0))
	g:fillStyle(A.wave[1], 1)
	g:fillCircle(X, Y, r)
	g:fillStyle(A.wave[3], 1)
	g:fillCircle(X, Y, r * 0.75)
	g:fillStyle(A.wave[4], 1)
	g:fillCircle(X, Y, r * 0.45)
	g:fillStyle(A.wave[5], 1)
	g:fillRect(X - 2, Y - 2, 4, 4)
	for i = 0, 2 do
		local a = t * 0.4 + i * 2.1
		g:fillStyle(0xffffff, 0.9)
		g:fillRect(math.round(X + math.cos(a) * r * 0.7), math.round(Y + math.sin(a) * r * 0.7), 2, 2)
	end
end
--- The spiked wheel at (x, y), turned `ang`.
local function saw(g, x, y, ang)
	local X, Y = math.round(x), math.round(y)
	for i = 0, 7 do -- spikes
		local a = ang + i * math.pi / 4
		local c, s = math.cos(a), math.sin(a)
		g:fillStyle(i % 2 == 1 and A.saw[4] or A.saw[3], 1)
		g:fillTriangle(X + c * 9 - s * 4, Y + s * 9 + c * 4, X + c * 9 + s * 4, Y + s * 9 - c * 4, X + c * 16, Y + s * 16)
	end
	g:fillStyle(A.outline, 1)
	g:fillCircle(X, Y, 11)
	g:fillStyle(A.saw[2], 1)
	g:fillCircle(X, Y, 10)
	g:fillStyle(A.saw[1], 1)
	g:fillCircle(X, Y, 5)
	g:fillStyle(A.saw[4], 1)
	g:fillRect(math.round(X + math.cos(ang) * 7) - 1, math.round(Y + math.sin(ang) * 7) - 1, 3, 3)
end
--- A puzzle piece (shape index, centre x, top y, colour index).
local function piece(g, shapeI, x, y, colI)
	local shape, col = PIECES[shapeI], A.blocks[colI]
	local wCells = 0
	for _, c in shape do wCells = math.max(wCells, c[1] + 1) end
	local x0 = x - wCells * CELL / 2
	for _, c in shape do
		local px, py = math.round(x0 + c[1] * CELL), math.round(y + c[2] * CELL)
		g:fillStyle(A.outline, 1)
		g:fillRect(px, py, CELL, CELL)
		g:fillStyle(col[1], 1)
		g:fillRect(px + 1, py + 1, CELL - 2, CELL - 2)
		g:fillStyle(col[2], 1)
		g:fillRect(px + 1, py + 1, CELL - 2, 2)
		g:fillRect(px + 1, py + 1, 2, CELL - 2)
		g:fillStyle(col[3], 1)
		g:fillRect(px + 1, py + CELL - 3, CELL - 2, 2)
		g:fillRect(px + CELL - 3, py + 1, 2, CELL - 2)
	end
	return wCells
end

function H.draw(g, s)
	for _, d in s.ld or {} do -- landed pieces (blinking in their last second)
		if d[5] > 60 or (d[5] // 4) % 2 == 1 then piece(g, d[1], d[2], d[3], d[4]) end
	end
	if s.k == "wave" then
		local y = -26
		for _, w in s.b do
			local side, x, delay = w[1], w[2], w[3]
			local lt = s.t - delay
			if lt >= 0 and lt < 80 then -- charging: swirling sparks pulled into a growing orb
				local k = lt / 80
				for i = 0, 7 do
					local a = lt * 0.3 + i * 0.8
					local d = 30 * (1 - ((lt + i * 6) % 24) / 24)
					g:fillStyle(A.wave[3 + (i % 3)], 1)
					g:fillRect(math.round(x + math.cos(a) * d), math.round(y + math.sin(a) * d), 2, 2)
				end
				orb(g, x, y, 4 + k * 10, lt)
			elseif lt >= 80 and math.abs(x) <= 420 then
				for k = 1, 6 do -- trail
					g:fillStyle(A.wave[2 + (k % 3)], 0.5 - k * 0.07)
					g:fillRect(math.round(x + side * k * 7) - 6, y - 7 + (k % 2), 12, 14 - k)
				end
				orb(g, x, y, 14, lt)
			end
		end
	elseif s.k == "spin" then
		local y = -14
		if s.t >= 90 then
			for k = 1, 5 do -- speed blur
				g:fillStyle(A.saw[3], 0.45 - k * 0.08)
				g:fillRect(math.round(s.x + s.sd * k * 10) - 10, y - 8, 20, 16)
			end
			for k = 0, 2 do -- speed lines
				g:fillStyle(0xffffff, 0.7)
				g:fillRect(math.round(s.x + s.sd * (20 + k * 14)), y - 10 + k * 8, 18, 1)
			end
		end
		saw(g, s.x, y, s.a)
	elseif s.k == "blocks" then
		for _, d in s.d do
			local shapeI, x, y, colI, at = d[1], d[2], d[3], d[4], d[5]
			local wCells, hCells = 0, 0
			for _, c in PIECES[shapeI] do wCells, hCells = math.max(wCells, c[1] + 1), math.max(hCells, c[2] + 1) end
			local w = wCells * CELL
			local x0 = x - w / 2
			-- shadow on the floor, darker as it gets close
			local k = math.min(1, math.max(0.2, (y + 460) / 460))
			if (s.t // 4) % 2 == 1 or s.t > at then
				g:fillStyle(0x000000, 0.25 + 0.35 * k)
				g:fillRect(x0 + 4 - 8 * (1 - k), -3, w - 8 + 16 * (1 - k), 3)
			end
			if s.t >= at then piece(g, shapeI, x, y, colI) end
		end
	elseif s.k == "invaders" then
		local S = 3 -- each alien pixel is 3x3
		local mx, fr = march(s.t)
		for i = 0, 5 do
			local ax, ay = -150 + i * 60 + mx, s.oy + (i % 2) * 26
			for r, row in ALIEN[fr + 1] do
				for c = 1, #row do
					local col = A.alien[string.sub(row, c, c)]
					if col then
						g:fillStyle(col, 1)
						g:fillRect(ax - 19 + (c - 1) * S, ay + (r - 1) * S, S, S)
					end
				end
			end
			g:fillStyle(0xffffff, 0.6)
			g:fillRect(ax - 7, ay + 2, 3, 2) -- glint on the dome
			g:fillStyle(A.laser, 0.25 + 0.2 * math.sin(s.t * 0.3 + i))
			g:fillRect(ax - 9, ay + 18, 18, 3) -- tractor glow
		end
		for _, l in s.l do
			g:fillStyle(A.laser, 0.4)
			g:fillRect(l[1] - 3, l[2] - 14, 7, 16)
			g:fillStyle(A.laser, 1)
			g:fillRect(l[1] - 1, l[2] - 12, 3, 12)
			g:fillStyle(0xffffff, 1)
			g:fillRect(l[1], l[2] - 10, 1, 8)
		end
	end
end

return H
