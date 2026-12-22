-- AERO MEADOW (port of src/stage/aeroStage.js): the butterflies and the goldfish in the island's glass (drawn here
-- every frame; the capture leaves them out), and the one hazard - CD SHOWER: glints high in the sky where they'll
-- come from, then spinning CDs streak down at an angle in two volleys. Each CD hits once and shatters on the ground.

local H = {}

local P = { fish = 0xff8a2a, fishLight = 0xffc070, outline = 0x0d3550 }
H.CYCLE = { kinds = { "cds" }, gap = 600, jitter = 240, first = 420, warn = 90, color = 0xffffff }
local RAINBOW = { 0xff7a9a, 0xffd84a, 0x9be85a, 0x7ad8f0, 0xb88aff }

function H.new()
	return {}
end

function H.start_cds(st, m, h)
	h.title = "CD SHOWER"
	h.dir = m.rng:NextNumber() < 0.5 and 1 or -1
	h.cds = {}
	for v = 0, 1 do
		for i = 0, 5 do
			local at = 80 + v * 90 + i * 9
			local tx = -250 + m.rng:NextNumber() * 500 -- where it'll land
			table.insert(h.cds, { at = at, tx = tx, x = tx - h.dir * 340, y = -340, vx = h.dir * 5.2, vy = 5.2, spin = m.rng:NextNumber() * 6, done = false, id = v * 10 + i })
		end
	end
end
function H.step_cds(st, m, h, out)
	local live = false
	for _, c in h.cds do
		if not c.done then
			live = true
			if h.t >= c.at then
				if h.t == c.at and c.id % 3 == 0 then m:event({ k = "sfx", s = "whoosh" }) end
				c.x += c.vx
				c.y += c.vy
				c.spin += 0.5
				table.insert(out, { x1 = c.x - 9, x2 = c.x + 9, y1 = c.y - 9, y2 = c.y + 9, dmg = 6, angle = 40, base = 3.4, growth = 3.0, dirX = math.sign(c.vx), id = "cd" .. h.id .. ":" .. c.id, hazard = true })
				if c.y >= 0 and math.abs(c.x) < 270 then -- shatters into rainbow shards
					c.done = true
					m:event({ k = "sfx", s = "glass" })
					for i = 0, 6 do m:event({ k = "puff", x = c.x, y = -2, c = RAINBOW[i % 5 + 1], n = 1 }) end
				elseif c.y > 320 then
					c.done = true
				end
			end
		end
	end
	return h.t > 80 and not live
end

function H.snap(st, h)
	if not h then return {} end
	local cds = {}
	for _, c in h.cds do
		if not c.done then table.insert(cds, { math.round(c.x), math.round(c.y), math.round(c.spin * 10) / 10, c.at, math.round(c.tx) }) end
	end
	return { t = h.t, c = cds }
end

--- A disc seen at an angle, its rainbow sheen turning.
local function drawCD(g, x, y, spin)
	local w, hgt = 18, 8 + 4 * math.abs(math.sin(spin * 0.5))
	g:fillStyle(P.outline, 1)
	g:fillEllipse(x, y, w + 2, hgt + 2)
	g:fillStyle(0xe8eef4, 1)
	g:fillEllipse(x, y, w, hgt)
	for i = 0, 2 do
		g:fillStyle(RAINBOW[(math.floor(spin) + i) % 5 + 1], 0.7)
		g:fillEllipse(x + math.cos(spin + i * 2) * 4, y + math.sin(spin + i * 2) * hgt * 0.2, 6, hgt * 0.35)
	end
	g:fillStyle(0xffffff, 0.9)
	g:fillRect(x - 6, y - hgt * 0.3, 4, 1)
	g:fillStyle(0x8a96a2, 1)
	g:fillEllipse(x, y, 5, hgt * 0.35)
	g:fillStyle(P.outline, 1)
	g:fillEllipse(x, y, 2, hgt * 0.18)
end

function H.draw(g, s, t)
	-- butterflies flitting over the island
	for i = 0, 2 do
		local x = -180 + i * 160 + math.sin(t * 0.013 + i * 2) * 60
		local y = -40 - i * 18 + math.sin(t * 0.05 + i) * 12
		local flap = (t // 4) % 2 == 1
		g:fillStyle(({ 0xffd84a, 0x9ff0ff, 0xff9ad0 })[i + 1], 1)
		g:fillRect(x - (flap and 3 or 2), y - 1, flap and 2 or 1, 3)
		g:fillRect(x + 1, y - 1, flap and 2 or 1, 3)
		g:fillStyle(P.outline, 1)
		g:fillRect(x - 0.5, y - 1, 1, 3)
	end
	-- goldfish swimming in the island's glass
	for i = 0, 5 do
		local dir = (i % 2 == 1) and 1 or -1
		local x = ((t * 0.4 * (1 + (i % 3) * 0.3) + i * 90) % 400) * dir + (dir > 0 and -200 or 200)
		local y = 22 + (i % 3) * 9 + math.sin(t * 0.05 + i) * 2
		local span = 230 - (y - 8) * 3
		if math.abs(x) <= span then
			g:fillStyle(P.fish, 1)
			g:fillRect(x - 3, y - 1, 6, 3)
			g:fillStyle(P.fishLight, 1)
			g:fillRect(x - 2 * dir, y - 1, 2, 1)
			g:fillRect(x - 5 * dir - (dir > 0 and 1 or 0), y - 2, 2, 5)
		end
	end
	if t % 40 < 20 then -- a bubble rising in the glass
		g:fillStyle(0xffffff, 0.6)
		g:fillRect(((t * 13) % 400) - 200, 30 - (t % 40), 1, 1)
	end
	-- the CD SHOWER
	for _, c in s.c or {} do
		local x, y, spin, at, tx = c[1], c[2], c[3], c[4], c[5]
		if s.t < at then -- a glint where it'll come from, and a faint mark where it lands
			if s.t > at - 50 then
				local k = (s.t - (at - 50)) / 50
				g:fillStyle(0xffffff, 0.4 + 0.6 * ((s.t // 4) % 2))
				g:fillRect(x - 1, -300 - 5 * k, 2, 10 * k)
				g:fillRect(x - 5 * k, -301, 10 * k, 2)
				g:fillStyle(0xffffff, 0.15 + 0.15 * k)
				g:fillEllipse(tx, 1, 20, 4)
			end
		else
			drawCD(g, x, y, spin)
		end
	end
end

return H
