-- ELDERWOOD HOLLOW's hazards (port of src/stage/forestStage.js), one at a time every 10-14 s with a CAUTION banner:
--   BRAMBLE SNARE - the moss writhes in two or three spots, then thorny brambles burst up out of it.
--   SPIRIT STAG   - a bell chimes and a great glowing stag charges across the root from one edge.

local H = {}

local P = {
	outline = 0x08100e, thorn = 0x6a2a3a, thornLight = 0xa04a5a, vine = 0x2c6a30, moss = 0x3f8a3c, barkLight = 0x6e5034,
	rune = 0x8affd8, glow = 0x9dffe0, wisp = 0xbffcff,
}
H.CYCLE = { kinds = { "thorns", "stag" }, gap = 600, jitter = 240, first = 420, warn = 90, color = 0x9dffe0 }

function H.new()
	return {}
end

--------------------------------------------------------------------------- BRAMBLE SNARE
function H.start_thorns(st, m, h)
	h.title = "BRAMBLE SNARE - MOVE!"
	local n = m.rng:NextNumber() < 0.5 and 2 or 3
	local xs = {}
	for _ = 1, 200 do
		if #xs >= n then break end
		local x = math.round(-250 + m.rng:NextNumber() * 500)
		local ok = true
		for _, o in xs do
			if math.abs(o - x) <= 110 then ok = false end
		end
		if ok then table.insert(xs, x) end
	end
	h.spots = {}
	for i, x in xs do h.spots[i] = { x = x, delay = (i - 1) * 12 } end
end
--- The brambles' height `et` frames after they burst.
local function bramble(et)
	return et < 6 and et * 10 or (et < 42 and 60 or 60 * (1 - (et - 42) / 18))
end
function H.step_thorns(st, m, h, out)
	local busy = false
	for _, s in h.spots do
		local lt = h.t - s.delay
		if lt < 0 then
			busy = true
		elseif lt < 90 then -- vines writhing out of the moss
			busy = true
			if lt == 89 then
				m:event({ k = "sfx", s = "swing" })
				m:event({ k = "sfx", s = "rumble" })
				m:event({ k = "shake", a = 4 })
			end
		else
			local et = lt - 90
			if et <= 60 then
				busy = true
				local Hh = bramble(et)
				if et == 0 then
					for i = 0, 9 do m:event({ k = "puff", x = s.x, y = -4, c = (i % 2 == 1) and P.moss or P.barkLight, n = 1 }) end
				end
				if et >= 1 and et < 42 then
					table.insert(out, { x1 = s.x - 18, x2 = s.x + 18, y1 = -Hh, y2 = 2, dmg = 10, angle = 82, base = 5, growth = 4.6, id = "thorns" .. h.id .. ":" .. s.x, hazard = true })
				end
			end
		end
	end
	return not busy
end

--------------------------------------------------------------------------- SPIRIT STAG
function H.start_stag(st, m, h)
	h.side = m.rng:NextNumber() < 0.5 and -1 or 1
	h.title = "SPIRIT STAG - JUMP!"
	h.x = h.side * 340
end
function H.step_stag(st, m, h, out)
	local dir = -h.side
	if h.t < 90 then -- a bell, and glowing hoofprints leading in from the edge
		if h.t % 30 == 1 then m:event({ k = "sfx", s = "item" }) end
		return false
	end
	if h.t == 90 then
		m:event({ k = "sfx", s = "limitready" })
		m:event({ k = "sfx", s = "rumble" })
	end
	h.x += dir * 6
	if h.t % 6 == 0 then
		m:event({ k = "shake", a = 2 })
		m:event({ k = "puff", x = h.x - dir * 10, y = -2, c = P.wisp, n = 2 })
	end
	table.insert(out, { x1 = h.x - 18, x2 = h.x + 18, y1 = -36, y2 = 0, dmg = 12, angle = 42, base = 5.2, growth = 5, dirX = dir, id = "stag" .. h.id, hazard = true })
	return math.abs(h.x) > 380 and math.sign(h.x) == dir
end

--------------------------------------------------------------------------- the screens
function H.snap(st, h)
	if not h then return nil end
	if h.kind == "thorns" then
		local xs, ds = {}, {}
		for i, s in h.spots do xs[i], ds[i] = s.x, s.delay end
		return { k = "th", t = h.t, xs = xs, ds = ds }
	end
	return { k = "st", t = h.t, sd = h.side, x = math.round(h.x) }
end

--- The glowing stag at (x, y) running toward `dir`, its legs on frame t.
local function drawStag(g, x, y, dir, t, alpha)
	local gait = (t // 3) % 4
	local function body(c, o)
		g:fillStyle(c, alpha)
		g:fillRect(x - 14 - o, y - 22 - o, 28 + o * 2, 10 + o * 2) -- body
		g:fillRect(x + dir * 12 - 3 - o, y - 30 - o, 6 + o * 2, 10 + o * 2) -- neck
		g:fillRect(x + dir * 15 - 4 - o, y - 34 - o, 9 + o * 2, 5 + o * 2) -- head
		for _, L in { { -11, gait % 2 }, { -6, (gait + 1) % 2 }, { 7, (gait + 1) % 2 }, { 11, gait % 2 } } do
			g:fillRect(x + dir * L[1] - 1 - o, y - 13 - o, 2 + o * 2, 13 - L[2] * 4 + o)
		end
	end
	body(P.glow, 2)
	body(P.wisp, 1)
	body(0xffffff, 0)
	g:fillStyle(P.rune, alpha) -- branching antlers
	local ax, ay = x + dir * 15, y - 34
	for _, s in { -1, 1 } do
		for k = 0, 7 do g:fillRect(ax + s * 2 - dir * k * 0.6, ay - k * 2, 2, 2) end
		g:fillRect(ax + s * 2 - dir * 2 + s * 3, ay - 8, 3, 1)
		g:fillRect(ax + s * 2 - dir * 4 + s * 4, ay - 12, 3, 1)
	end
	g:fillStyle(P.outline, alpha)
	g:fillRect(x + dir * 17, y - 33, 1, 1) -- eye
end

function H.draw(g, s)
	if s.k == "th" then
		for i, sx in s.xs do
			local lt = s.t - s.ds[i]
			if lt >= 0 and lt < 90 then -- vines writhing out of the moss
				local k = lt / 90
				for j = 0, 4 do
					local vx = sx - 12 + j * 6
					local vh = 2 + math.round((3 + (j % 3) * 2) * k * (0.6 + 0.4 * math.sin(lt * 0.3 + j)))
					g:fillStyle(P.vine, 1)
					g:fillRect(vx + math.round(math.sin(lt * 0.2 + j) * 1.5), -vh, 2, vh)
				end
			elseif lt >= 90 and lt - 90 <= 60 then
				local Hh = bramble(lt - 90)
				for j = -2, 2 do -- five thorny stalks, the middle tallest
					local x = sx + j * 7
					local sh = Hh * (1 - math.abs(j) * 0.18)
					local y = 0
					while y < sh do
						local wob = math.round(math.sin(y * 0.2 + j) * 2)
						g:fillStyle(P.outline, 1)
						g:fillRect(x + wob - 2, -y - 3, 5, 4)
						g:fillStyle(y % 9 < 5 and P.thorn or P.vine, 1)
						g:fillRect(x + wob - 1, -y - 3, 3, 3)
						if y % 9 == 0 then -- thorns
							g:fillStyle(P.thornLight, 1)
							g:fillRect(x + wob + ((y % 18 ~= 0) and 2 or -3), -y - 2, 2, 1)
						end
						y += 3
					end
				end
			end
		end
	else
		local dir = -s.sd
		if s.t < 90 then
			for k = 0, 4 do
				if (s.t // 8) % 5 >= k then
					g:fillStyle(P.rune, 0.7)
					g:fillRect(s.sd * (280 - k * 26), -2, 3, 2)
				end
			end
			g:fillStyle(P.glow, 0.15 + 0.1 * math.sin(s.t * 0.3))
			g:fillCircle(s.sd * 300, -30, 26)
			return
		end
		for k = 1, 3 do drawStag(g, math.round(s.x - dir * k * 14), 0, dir, s.t - k, 0.18 / k) end -- afterimages
		drawStag(g, s.x, 0, dir, s.t, 1)
	end
end

return H
