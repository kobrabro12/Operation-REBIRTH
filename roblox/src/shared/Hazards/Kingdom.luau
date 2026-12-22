-- CARTRIDGE KINGDOM's hazards (port of src/stage/kingdomStage.js), drawn only in the NES's own colours:
--   BAD CARTRIDGE - a column of the screen flickers with garbage tiles, then corrupts: everything in it gets hurt
--   CANNON VOLLEY - a cannon rises at each end of the island and fires cannonballs across, low then high
--   NIGHTFALL     - the palette swaps to night (stars, a crescent moon) and pixel bats swoop at whoever's closest

local H = {}

local C = {
	k = 0x000000, w = 0xfcfcfc, stone = 0xbcbcbc, stoneD = 0x7c7c7c, red = 0xf83800, gold = 0xf8b800, bat = 0x4428bc, batL = 0x9878f8,
	glitch = { 0xd800cc, 0x00e8d8, 0xf83800, 0xb8f818, 0xf8b800, 0x0000fc, 0xfcfcfc, 0x000000 },
}
H.CYCLE = { kinds = { "glitch", "cannons", "night" }, gap = 600, jitter = 240, first = 420, warn = 90, color = 0xf8b800 }
-- the cannonballs: [height, frame it's fired]
local VOLLEY = { { 14, 0 }, { 62, 46 }, { 14, 92 }, { 62, 138 } }
local GLITCH = { warn = 90, hit = 40 }

function H.new()
	return { night = 0, nightTo = 0 }
end

--- Night comes (and goes) in steps - never a smooth fade, the NES couldn't.
function H.ambient(st)
	st.night += math.sign(st.nightTo - st.night) * 0.25
	if math.abs(st.night - st.nightTo) < 0.25 then st.night = st.nightTo end
end

--------------------------------------------------------------------------- BAD CARTRIDGE
function H.start_glitch(st, m, h)
	h.title = "BAD CARTRIDGE! BLOW ON IT!"
	local alive = {}
	for _, f in m.fighters do
		if f.alive then table.insert(alive, f) end
	end
	local tgt = #alive > 0 and alive[math.floor(m.rng:NextNumber() * #alive) + 1].x or 0
	h.x = math.clamp(math.round((tgt + m.rng:NextNumber() * 60 - 30) / 16) * 16, -240, 240)
	h.w = 64
end
function H.step_glitch(st, m, h, out)
	if h.t < GLITCH.warn then
		if h.t % 20 == 0 then m:event({ k = "sfx", s = "glitch" }) end
		return false
	end
	if h.t == GLITCH.warn then
		m:event({ k = "sfx", s = "glitch" })
		m:event({ k = "sfx", s = "bighit" })
		m:event({ k = "shake", a = 8 })
	end
	if h.t < GLITCH.warn + GLITCH.hit then
		table.insert(out, { x1 = h.x - h.w / 2, x2 = h.x + h.w / 2, y1 = -420, y2 = 8, dmg = 13, angle = 80, base = 4.2, growth = 5.0, id = "glitch" .. h.id, hazard = true })
		return false
	end
	return h.t > GLITCH.warn + GLITCH.hit + 10
end

--------------------------------------------------------------------------- CANNON VOLLEY
function H.start_cannons(st, m, h)
	h.title = "CANNON VOLLEY!"
	h.balls = {}
end
function H.step_cannons(st, m, h, out)
	for _, side in { -1, 1 } do
		local x = side * 262
		for _, v in VOLLEY do
			if h.t == 100 + v[2] + (side > 0 and 23 or 0) then
				table.insert(h.balls, { x = x - side * 14, y = -v[1], vx = -side * 4.4, id = #h.balls })
				m:event({ k = "sfx", s = "bighit" })
				m:event({ k = "shake", a = 3 })
			end
		end
	end
	for _, b in h.balls do
		b.x += b.vx
		if math.abs(b.x) <= 340 then
			table.insert(out, { x1 = b.x - 8, x2 = b.x + 8, y1 = b.y - 8, y2 = b.y + 8, dmg = 9, angle = 40, base = 3.6, growth = 4.0, dirX = math.sign(b.vx), id = "ball" .. h.id .. "_" .. b.id .. (b.vx > 0 and "r" or "l"), hazard = true })
		end
	end
	return h.t > 370
end

--------------------------------------------------------------------------- NIGHTFALL
function H.start_night(st, m, h)
	h.title = "NIGHTFALL! WATCH THE SKY!"
	h.bats = {}
	st.nightTo = 1
	m:event({ k = "sfx", s = "bats" })
end
function H.step_night(st, m, h, out)
	if h.t > 60 and h.t < 420 and h.t % 45 == 0 then
		local side = m.rng:NextNumber() < 0.5 and -1 or 1
		table.insert(h.bats, { x = side * 360, y = -240 - m.rng:NextNumber() * 60, vx = -side * 2.6, vy = 0.5, id = h.t })
		m:event({ k = "sfx", s = "bats" })
	end
	local alive = {}
	for _, f in m.fighters do
		if f.alive then table.insert(alive, f) end
	end
	for _, b in h.bats do
		local tgt = nil
		for _, f in alive do
			if not tgt or math.abs(f.x - b.x) < math.abs(tgt.x - b.x) then tgt = f end
		end
		if tgt then b.vy = math.clamp(b.vy + math.sign(tgt.y - 30 - b.y) * 0.08, -2.4, 2.4) end
		b.x += b.vx
		b.y += b.vy
		if math.abs(b.x) <= 420 then
			table.insert(out, { x1 = b.x - 10, x2 = b.x + 10, y1 = b.y - 6, y2 = b.y + 6, dmg = 5, angle = 60, base = 2.4, growth = 2.0, dirX = math.sign(b.vx), id = "bat" .. h.id .. "_" .. b.id, hazard = true })
		end
	end
	if h.t == 480 then st.nightTo = 0 end
	return h.t > 500
end

--------------------------------------------------------------------------- the screens
function H.snap(st, h)
	local s = { n = st.night }
	if h then
		s.k, s.t = h.kind, h.t
		if h.kind == "glitch" then
			s.x, s.w = h.x, h.w
		elseif h.kind == "cannons" then
			s.b = {}
			for _, b in h.balls do
				if math.abs(b.x) <= 340 then table.insert(s.b, { math.round(b.x), b.y, b.vx > 0 and 1 or -1 }) end
			end
		elseif h.kind == "night" then
			s.b = {}
			for _, b in h.bats do
				if math.abs(b.x) <= 420 then table.insert(s.b, { math.round(b.x), math.round(b.y), b.id }) end
			end
		end
	end
	return s
end

function H.draw(g, s, t)
	if s.k == "glitch" then
		--- a column of garbage tiles
		local function tiles(alpha, density)
			for y = -400, 15, 16 do
				for x = s.x - s.w / 2, s.x + s.w / 2 - 1, 16 do
					if math.random() <= density then
						g:fillStyle(C.glitch[math.random(1, #C.glitch)], alpha)
						g:fillRect(x + (math.random() < 0.3 and (math.random() - 0.5) * 12 or 0), y, 16, math.random() < 0.5 and 16 or 8)
						if math.random() < 0.3 then
							g:fillStyle(C.k, alpha)
							g:fillRect(x + 4, y + 4, 8, 2)
						end
					end
				end
			end
		end
		if s.t < GLITCH.warn then
			if s.t % 6 < 3 then tiles(0.55, 0.18) end
		elseif s.t < GLITCH.warn + GLITCH.hit then
			tiles(1, 0.75)
			g:fillStyle(C.w, (s.t % 4 < 2) and 0.25 or 0)
			g:fillRect(s.x - s.w / 2 - 8, -400, s.w + 16, 420)
		end
	elseif s.k == "cannons" then
		local rise = math.min(1, s.t / 40)
		local sink = s.t > 330 and math.min(1, (s.t - 330) / 30) or 0
		local up = rise - sink
		for _, side in { -1, 1 } do -- the cannons rise out of the island's ends
			local x, y = side * 262, -24 * up
			g:fillStyle(C.k, 1)
			g:fillRect(x - 12, y - 2, 24, 26 * up + 2)
			g:fillCircle(x, y, 13)
			g:fillStyle(C.stoneD, 1)
			g:fillCircle(x, y, 11)
			g:fillRect(x - 10, y, 20, 24 * up)
			g:fillStyle(C.k, 1)
			g:fillRect(side < 0 and x or x - 18, y - 6, 18, 12)
			g:fillStyle(C.stone, 1)
			g:fillRect(x - 6, y - 8, 4, 4)
		end
		for _, b in s.b do
			g:fillStyle(C.k, 1)
			g:fillCircle(b[1], b[2], 8)
			g:fillStyle(C.w, 1)
			g:fillRect(b[1] - 4, b[2] - 5, 3, 3)
			if t % 4 < 2 then
				g:fillStyle(C.stoneD, 1)
				g:fillRect(b[1] - b[3] * 12, b[2] - 2, 4, 4)
			end
		end
	elseif s.k == "night" then
		for _, b in s.b do
			local x, y = b[1], b[2]
			local fl = math.floor(t / 6 + b[3]) % 2 == 1 -- two-frame flap
			g:fillStyle(C.bat, 1)
			g:fillRect(x - 4, y - 3, 8, 7)
			g:fillStyle(C.batL, 1)
			if fl then
				g:fillRect(x - 12, y - 6, 8, 4)
				g:fillRect(x + 4, y - 6, 8, 4)
			else
				g:fillRect(x - 12, y, 8, 4)
				g:fillRect(x + 4, y, 8, 4)
			end
			g:fillStyle(C.red, 1)
			g:fillRect(x - 2, y - 1, 2, 2)
			g:fillRect(x + 1, y - 1, 2, 2)
		end
	end
end

--- NIGHTFALL on the sky: it goes dark (in steps), stars and a crescent moon come out.
function H.drawSky(g, s, t)
	if (s.n or 0) <= 0 then return end
	g:fillStyle(C.k, 0.8 * s.n)
	g:fillRect(0, 0, 640, 360)
	if s.n > 0.5 then
		for i = 0, 39 do
			if (t // 16) % 7 ~= i % 7 then
				g:fillStyle(i % 5 ~= 0 and C.w or C.gold, 1)
				g:fillRect((i * 151) % 640, (i * 67) % 200, 2, 2)
			end
		end
		g:fillStyle(C.w, 1) -- a crescent moon
		g:fillCircle(520, 60, 16)
		g:fillStyle(C.k, 1)
		g:fillCircle(528, 54, 14)
	end
end

return H
