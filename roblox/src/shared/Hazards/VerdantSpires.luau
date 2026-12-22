-- VERDANT SPIRES' hazards (port of src/stage/spireStage.js), one at a time every 10-14 s with a CAUTION banner:
--   GEYSERS         - the ground bubbles in two or three spots, then columns of water blast straight up from them.
--   ROLLING BOULDER - the central peak rumbles and sheds a boulder that rolls in from one edge and bounces across.

local H = {}

local P = {
	outline = 0x2a1410, waterDark = 0x2a98c8, water = 0x4ad8e0, waterLight = 0xb0f4f4, foam = 0xe4f6fb,
	rock = 0xc07848, rockLight = 0xe0a070, rockMid = 0x9a5a34, rockShade = 0x4a2418, jungleDark = 0x237a34,
}
H.CYCLE = { kinds = { "geyser", "boulder" }, gap = 600, jitter = 240, first = 420, warn = 90, color = 0xb4ee6a }
-- the boulder's radius
local R = 17

function H.new()
	return {}
end

--------------------------------------------------------------------------- GEYSERS
function H.start_geyser(st, m, h)
	h.title = "GEYSERS - MOVE!"
	local n = m.rng:NextNumber() < 0.5 and 2 or 3
	local xs = {}
	local tries = 0
	while #xs < n and tries < 200 do
		tries += 1
		local x = math.round(-250 + m.rng:NextNumber() * 500)
		local ok = true
		for _, o in xs do
			if math.abs(o - x) <= 110 then ok = false end
		end
		if ok then table.insert(xs, x) end
	end
	h.spots = {}
	for i, x in xs do h.spots[i] = { x = x, delay = (i - 1) * 14 } end
end
--- A geyser's height and half-width `et` frames after it bursts.
local function column(et)
	local Hh = et < 8 and et * 22 or (et < 50 and 176 + math.sin(et * 0.5) * 6 or 176 * (1 - (et - 50) / 20)) -- shoot up, hold, collapse
	return Hh, 11 + math.sin(et * 0.8) * 2
end
function H.step_geyser(st, m, h, out)
	local busy = false
	for _, s in h.spots do
		local lt = h.t - s.delay
		if lt < 0 then
			busy = true
		elseif lt < 90 then -- the ground cracks and bubbles
			busy = true
			if lt == 89 then
				m:event({ k = "sfx", s = "geyser" })
				m:event({ k = "shake", a = 4 })
			end
		else
			local et = lt - 90
			if et <= 70 then
				busy = true
				local Hh, half = column(et)
				if et % 4 == 0 then m:event({ k = "puff", x = s.x + (m.rng:NextNumber() - 0.5) * 30, y = -Hh, c = P.waterLight, n = 2 }) end
				if et >= 2 and et < 50 then
					table.insert(out, { x1 = s.x - half, x2 = s.x + half, y1 = -Hh, y2 = 2, dmg = 9, angle = 88, base = 5.2, growth = 4.6, id = "geyser" .. h.id .. ":" .. s.x, hazard = true })
				end
			end
		end
	end
	return not busy
end

--------------------------------------------------------------------------- ROLLING BOULDER
function H.start_boulder(st, m, h)
	h.side = m.rng:NextNumber() < 0.5 and -1 or 1 -- the edge it comes in from
	h.title = "ROLLING BOULDER - JUMP!"
	h.x, h.y, h.vy, h.rot = h.side * 330, -18, 0, 0
end
function H.step_boulder(st, m, h, out)
	if h.t < 90 then -- rumbling: pebbles rain at that edge
		if h.t % 20 == 1 then
			m:event({ k = "sfx", s = "rumble" })
			m:event({ k = "shake", a = 2 })
		end
		return false
	end
	h.x += -h.side * 4.4
	h.rot += -h.side * 4.4 / R
	h.vy += 0.5
	h.y += h.vy
	local over = math.abs(h.x) < 296 or math.sign(h.x) == h.side -- over the island (or still coming in): off the far edge it just falls
	if over and h.y >= -R then -- bounce along the ground
		h.y = -R
		if math.abs(h.x) < 296 then
			h.vy = (h.t % 60 < 30) and -4.2 or -2.6
			m:event({ k = "shake", a = 3 })
			m:event({ k = "sfx", s = "rumble" })
			m:event({ k = "puff", x = h.x, y = -2, c = P.rockLight, n = 5 })
		else
			h.vy = 0
		end
	end
	local x, y = math.round(h.x), math.round(h.y)
	if h.t % 3 == 0 and h.y >= -R - 1 then m:event({ k = "puff", x = h.x + h.side * R, y = -3, c = P.rockLight, n = 1 }) end
	table.insert(out, { x1 = x - R, x2 = x + R, y1 = y - R, y2 = y + R, dmg = 13, angle = 40, base = 5.4, growth = 5.2, dirX = -h.side, id = "boulder" .. h.id, hazard = true })
	return math.abs(h.x) > 360 or h.y > 300
end

--------------------------------------------------------------------------- the screens
function H.snap(st, h)
	if not h then return nil end
	if h.kind == "geyser" then
		local xs, ds = {}, {}
		for i, s in h.spots do xs[i], ds[i] = s.x, s.delay end
		return { k = "g", t = h.t, xs = xs, ds = ds }
	end
	return { k = "b", t = h.t, sd = h.side, x = math.round(h.x), y = math.round(h.y), r = math.round(h.rot * 100) / 100 }
end

function H.draw(g, s)
	if s.k == "g" then
		for i, sx in s.xs do
			local lt = s.t - s.ds[i]
			if lt >= 0 and lt < 90 then -- the ground cracks and bubbles
				local k = lt / 90
				local w = 10 + k * 12
				g:fillStyle(P.outline, 1)
				g:fillRect(sx - w / 2 - 1, -2, w + 2, 4)
				g:fillStyle(P.waterDark, 1)
				g:fillRect(sx - w / 2, -1, w, 2)
				for j = 0, 3 do -- droplets hopping up
					local ph = (lt * (1 + k) + j * 9) % 18
					local bx = sx - w / 2 + ((j * 7 + lt) % math.max(1, w))
					g:fillStyle(j % 2 == 1 and P.water or P.waterLight, 1)
					g:fillRect(math.round(bx), math.round(-2 - ph * (1 - ph / 18) * (1 + k * 2)), 2, 2)
				end
			elseif lt >= 90 and lt - 90 <= 70 then
				local et = lt - 90
				local Hh, half = column(et)
				g:fillStyle(P.outline, 1)
				g:fillRect(sx - half - 1, -Hh - 1, half * 2 + 2, Hh + 1)
				g:fillStyle(P.waterDark, 1)
				g:fillRect(sx - half, -Hh, half * 2, Hh)
				local y = -Hh + ((et * 6) % 14)
				while y < 0 do -- water rushing up
					g:fillStyle(P.water, 1)
					g:fillRect(sx - half + 2, y, half * 2 - 4, 8)
					y += 14
				end
				g:fillStyle(P.waterLight, 1)
				g:fillRect(sx - half + 3, -Hh, 2, Hh)
				g:fillStyle(P.foam, 1) -- foaming crown and spray
				for j = 0, 5 do
					local a = et * 0.3 + j
					g:fillRect(math.round(sx + math.cos(a) * (half + 4)), math.round(-Hh - 3 + math.sin(a * 1.7) * 4), 3, 3)
				end
				g:fillRect(sx - half - 3, -5, half * 2 + 6, 4)
			end
		end
	else
		if s.t < 90 then
			for i = 0, 4 do
				local py = ((s.t * 3 + i * 31) % 120) - 140
				local px = s.sd * (250 + ((i * 13) % 30))
				g:fillStyle(P.rockMid, 1)
				g:fillRect(px, py, 3, 3)
			end
			g:fillStyle(P.outline, 0.4)
			g:fillRect(s.sd * 280 - 20, -2, 40, 2) -- its shadow growing
			return
		end
		local x, y = s.x, s.y
		g:fillStyle(P.outline, 0.35)
		g:fillEllipse(x, -1, R * 2, 4)
		g:fillStyle(P.outline, 1)
		g:fillCircle(x, y, R + 2)
		g:fillStyle(P.rockMid, 1)
		g:fillCircle(x, y, R)
		g:fillStyle(P.rock, 1)
		g:fillCircle(x - 3, y - 3, R - 4)
		g:fillStyle(P.rockLight, 1)
		g:fillCircle(x - 6, y - 7, 4)
		for k = 0, 2 do -- cracks and moss turning with it
			local a = s.r + k * 2.1
			g:fillStyle(k == 0 and P.jungleDark or P.rockShade, 1)
			g:fillRect(math.round(x + math.cos(a) * 10) - 2, math.round(y + math.sin(a) * 10) - 2, 5, 4)
		end
	end
end

return H
