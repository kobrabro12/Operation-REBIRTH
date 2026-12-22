-- FRACTURED's hazards (port of src/stage/fracturedStage.js), taking turns:
--   SHARD RAIN    - glints in the sky over where each shard will land, then crystal shards drop straight down in
--                   two volleys and shatter into glitter on whatever they hit.
--   CRYSTAL SURGE - three cracks in the floor glow brighter and brighter, then crystal spikes burst up out of them.

local H = {}

local G = { gem = 0x4428bc, gemDark = 0x2c1a8a, gemLight = 0x6888fc, gemPale = 0x9878f8, gemShine = 0xb8b8f8, ice = 0xa4e4fc, pink = 0xf878c8, white = 0xf8f8f8, outline = 0x06030f }
H.CYCLE = { kinds = { "rain", "surge" }, gap = 620, jitter = 260, first = 480, warn = 90, color = 0xb8b8f8 }
-- SHARD RAIN: how many shards, how hard they hit
local RAIN = { volleys = 2, perVolley = 5, gap = 70, dmg = 7, angle = 80, base = 3.2, growth = 3.2 }
-- CRYSTAL SURGE: how many spikes, how long the cracks glow first, how hard they launch
local SURGE = { spikes = 3, warn = 80, up = 26, dmg = 10, angle = 86, base = 4.6, growth = 4.2 }
local GLITTER = { G.gemShine, G.ice, G.gemLight, G.white, G.pink }

function H.new()
	return {}
end

--------------------------------------------------------------------------- SHARD RAIN
function H.start_rain(st, m, h)
	h.title = "SHARD RAIN"
	h.shards = {}
	for v = 0, RAIN.volleys - 1 do
		for i = 0, RAIN.perVolley - 1 do
			table.insert(h.shards, { at = 90 + v * RAIN.gap + i * 7, x = -230 + m.rng:NextNumber() * 460, y = -330, vy = 0, spin = m.rng:NextNumber() * 6, done = false, id = v * 10 + i, s = 9 + math.floor(m.rng:NextNumber() * 6) })
		end
	end
end
function H.step_rain(st, m, h, out)
	local live = false
	for _, c in h.shards do
		if not c.done then
			live = true
			if h.t >= c.at then
				if h.t == c.at and c.id % 3 == 0 then m:event({ k = "sfx", s = "whoosh" }) end
				c.vy = math.min(9, c.vy + 0.5)
				c.y += c.vy
				c.spin += 0.2
				table.insert(out, { x1 = c.x - 7, x2 = c.x + 7, y1 = c.y - 10, y2 = c.y + 10, dmg = RAIN.dmg, angle = RAIN.angle, base = RAIN.base, growth = RAIN.growth, id = "shard" .. h.id .. ":" .. c.id, hazard = true })
				local onLedge = false
				for _, p in m.stage.platforms do
					if c.y >= p.y and c.y - c.vy < p.y and c.x >= p.x1 and c.x <= p.x2 then onLedge = true end
				end
				if onLedge then -- shatters into glitter
					c.done = true
					m:event({ k = "sfx", s = "glass" })
					for i = 0, 7 do m:event({ k = "puff", x = c.x, y = c.y - 2, c = GLITTER[i % 5 + 1], n = 1 }) end
				elseif c.y > 330 then
					c.done = true
				end
			end
		end
	end
	return h.t > 90 and not live
end

--------------------------------------------------------------------------- CRYSTAL SURGE
function H.start_surge(st, m, h)
	h.title = "CRYSTAL SURGE"
	local spots = { -170, -60, 50, 160 }
	for i = #spots, 2, -1 do
		local j = math.floor(m.rng:NextNumber() * i) + 1
		spots[i], spots[j] = spots[j], spots[i]
	end
	h.spikes = {}
	for i = 1, SURGE.spikes do table.insert(h.spikes, { x = spots[i] + math.round((m.rng:NextNumber() - 0.5) * 30) }) end
	m:event({ k = "sfx", s = "rumble" })
end
--- How far up the spikes are `lt` frames after they burst (0..1).
local function rise(lt)
	return lt < 6 and lt / 6 or (lt < 40 and 1 or math.max(0, 1 - (lt - 40) / 18))
end
function H.step_surge(st, m, h, out)
	local W = SURGE.warn
	if h.t >= W then
		local lt = h.t - W
		if lt == 0 then
			m:event({ k = "sfx", s = "glass" })
			m:event({ k = "sfx", s = "rumble" })
		end
		local hgt = SURGE.up * 2 * rise(lt)
		if hgt >= 2 and lt < 40 then
			for i, s in h.spikes do
				table.insert(out, { x1 = s.x - 16, x2 = s.x + 16, y1 = -hgt, y2 = 2, dmg = SURGE.dmg, angle = SURGE.angle, base = SURGE.base, growth = SURGE.growth, id = "surge" .. h.id .. ":" .. i, hazard = true })
			end
		end
	end
	return h.t > W + 60
end

--------------------------------------------------------------------------- the screens
function H.snap(st, h)
	if not h then return nil end
	if h.kind == "rain" then
		local c = {}
		for _, s in h.shards do
			if not s.done then table.insert(c, { math.round(s.x), math.round(s.y), s.at, s.s, math.round(s.spin * 10) / 10 }) end
		end
		return { k = "r", t = h.t, c = c }
	end
	local xs = {}
	for i, s in h.spikes do xs[i] = s.x end
	return { k = "s", t = h.t, xs = xs }
end

--- A crystal shard (centre x, y, size s).
local function shard(g, x, y, s)
	local pts = {}
	for i, uv in { { -0.5, -0.2 }, { -0.1, -0.6 }, { 0.45, -0.35 }, { 0.55, 0.2 }, { 0.05, 0.62 }, { -0.45, 0.3 } } do pts[i] = { x + uv[1] * s, y + uv[2] * s } end
	local outer = {}
	for i, p in pts do outer[i] = { x + (p[1] - x) * 1.12, y + (p[2] - y) * 1.12 } end
	g:fillStyle(G.outline, 1)
	g:fillPoints(outer)
	g:fillStyle(G.gem, 1)
	g:fillPoints(pts)
	g:fillStyle(G.gemLight, 1)
	g:fillTriangle(pts[1][1], pts[1][2], pts[2][1], pts[2][2], x, y)
	g:fillStyle(G.gemDark, 1)
	g:fillTriangle(pts[4][1], pts[4][2], pts[5][1], pts[5][2], x, y)
	g:fillStyle(G.gemPale, 1)
	g:fillRect(x - s * 0.18, y - s * 0.15, math.max(1, s * 0.12), math.max(1, s * 0.12))
end

function H.draw(g, s)
	if s.k == "r" then
		for _, c in s.c do
			local x, y, at, size, spin = c[1], c[2], c[3], c[4], c[5]
			if s.t < at then
				if s.t > at - 60 then -- a glint in the sky, a mark on the floor
					local k = (s.t - (at - 60)) / 60
					local r = 2 + k * 6
					g:fillStyle(0xffffff, 0.5 + 0.5 * ((s.t // 4) % 2))
					g:fillRect(x - r, -300, r * 2 + 1, 1)
					g:fillRect(x, -300 - r, 1, r * 2 + 1)
					g:fillStyle(G.gemShine, 0.15 + 0.25 * k)
					g:fillEllipse(x, 0, 22, 4)
				end
			else
				shard(g, x, y, size + 6 * math.abs(math.sin(spin)) * 0.3)
			end
		end
	else
		local W = SURGE.warn
		for _, x0 in s.xs do
			if s.t < W then -- the crack glows, brighter as it gets close
				local k = s.t / W
				local flick = (s.t // 4) % 2 == 1 and 1 or 0.6
				g:lineStyle(2, G.ice, (0.3 + 0.7 * k) * flick)
				g:lineBetween(x0 - 14, 0, x0 - 4, 4)
				g:lineBetween(x0 - 4, 4, x0 + 6, 1)
				g:lineBetween(x0 + 6, 1, x0 + 16, 3)
				g:fillStyle(G.gemShine, 0.15 * k)
				g:fillEllipse(x0, -4, 50, 14)
			else
				local hgt = SURGE.up * 2 * rise(s.t - W)
				if hgt >= 2 then
					for _, p in { { -10, 0.6 }, { 10, 0.7 }, { 0, 1 } } do -- a cluster of three crystal points
						local hh, x = hgt * p[2], x0 + p[1]
						g:fillStyle(G.outline, 1)
						g:fillTriangle(x - 8, 2, x + 8, 2, x, -hh - 3)
						g:fillStyle(G.gem, 1)
						g:fillTriangle(x - 6, 0, x + 6, 0, x, -hh)
						g:fillStyle(G.gemLight, 1)
						g:fillTriangle(x - 6, 0, x, 0, x, -hh)
						g:fillStyle(G.gemShine, 1)
						g:fillRect(x - 1, -hh + 3, 1, hh * 0.4)
					end
				end
			end
		end
	end
end

return H
