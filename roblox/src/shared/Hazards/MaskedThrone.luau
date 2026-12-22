-- MASKED THRONE (port of src/stage/maskedStage.js). What makes it different: IT'S DARK - a darkness covers the screen
-- and the only light is round each fighter, the brazier and the purple seams (the snapshot's `dk`, drawn by the
-- Renderer's dark grid). Hazards, taking turns:
--   THE KING'S SWORD - the statue's eyes light up, a purple line marks a spot (over someone), then the king's sword
--                      falls out of the sky onto it, and its impact sends a shockwave both ways along the floor
--   COMEDY & TRAGEDY - two giant masks hang over the stage: under COMEDY you heal, under TRAGEDY purple tears fall and
--                      sting; halfway through they swap sides
--   LIGHTS OUT       - the dark closes in until only a sliver of light is left round each fighter; eyes open in it

local H = {}

local P = { void = 0x8a2be2, voidHot = 0xc77dff, voidPale = 0xe8c8ff, outline = 0x040208, fire = 0xff7a2a, fireHot = 0xffd27a }
H.CYCLE = { kinds = { "sword", "masks", "dark" }, gap = 560, jitter = 240, first = 420, warn = 90, color = 0xc77dff }
-- the darkness: its strength, each fighter's light radius, the brazier's and the seams' light; LIGHTS OUT's
local DARK = { alpha = 0.6, fighter = 78, brazier = 96, seam = 40, lightsOut = { alpha = 0.94, fighter = 30, ramp = 40 } }
-- THE KING'S SWORD: warning time, fall speed, the blade's hit and the floor shockwave
local SWORD = { warn = 96, fall = 2.2, maxFall = 34, w = 30, dmg = 17, angle = 80, base = 6.6, growth = 5.2, stuck = 70,
	wave = { dmg = 6, angle = 40, base = 4.4, growth = 3.4, speed = 6, life = 34 } }
-- COMEDY & TRAGEDY: how long, comedy's healing (% every `every` ticks), tragedy's tears
local MASKS = { length = 600, heal = 1, every = 22, tearEvery = 5, tear = { dmg = 4, angle = -90, base = 2.2, growth = 1.6 } }
local LIGHTS = { length = 480 }
local FLOOR = { x1 = -262, x2 = 262 }
local BRAZIER = { x = -204, y = -28 }

function H.new()
	return { dark = DARK.alpha, light = DARK.fighter, eyes = 0, flash = 0, flashX = 0, lights = nil, t = 0 }
end

--- Every frame: the darkness settles back, the king's eyes close again.
function H.ambient(st)
	st.t += 1
	if st.eyes > 0 then st.eyes = math.max(0, st.eyes - 0.01) end
	if st.flash > 0 then st.flash -= 1 end
end

--------------------------------------------------------------------------- THE KING'S SWORD
function H.start_sword(st, m, h)
	h.title = "THE KING'S SWORD"
	local live = {}
	for _, f in m.fighters do
		if f.alive then table.insert(live, f) end
	end
	local tgt = #live > 0 and live[math.floor(m.rng:NextNumber() * #live) + 1] or nil
	h.x = math.clamp(tgt and tgt.x or (m.rng:NextNumber() - 0.5) * 300, -230, 230)
	h.y, h.vy, h.landed, h.waves = -420, 0, 0, {}
	st.eyes = 1
	m:event({ k = "sfx", s = "curse" })
end
function H.step_sword(st, m, h, out)
	local W = SWORD.warn
	if h.t < W then -- the mark
		if h.t == W - 30 then m:event({ k = "sfx", s = "whoosh" }) end
		st.eyes = 1
		return false
	end
	if h.landed == 0 then
		h.vy = math.min(SWORD.maxFall, h.vy + SWORD.fall)
		h.y += h.vy
		if h.y >= 0 then
			h.y, h.landed = 0, h.t
			m:event({ k = "sfx", s = "bighit" })
			m:event({ k = "sfx", s = "rumble" })
			m:event({ k = "shake", a = 12 })
			st.flash, st.flashX = 16, h.x
			h.waves = { { x = h.x, d = -1 }, { x = h.x, d = 1 } }
			for i = 0, 13 do m:event({ k = "puff", x = h.x, y = -2, c = (i % 3 ~= 0) and P.voidHot or P.voidPale, n = 1 }) end
		end
		table.insert(out, { x1 = h.x - SWORD.w / 2, x2 = h.x + SWORD.w / 2, y1 = h.y - 180, y2 = h.y, dmg = SWORD.dmg, angle = SWORD.angle, base = SWORD.base, growth = SWORD.growth, id = "ksword" .. h.id, hazard = true })
	end
	if h.landed > 0 then
		local lt = h.t - h.landed
		for _, wv in h.waves do
			if lt <= SWORD.wave.life then
				wv.x += wv.d * SWORD.wave.speed
				local hgt = 14 * (1 - lt / SWORD.wave.life)
				if wv.x >= FLOOR.x1 and wv.x <= FLOOR.x2 then
					table.insert(out, { x1 = wv.x - 10, x2 = wv.x + 10, y1 = -hgt - 6, y2 = 2, dmg = SWORD.wave.dmg, angle = SWORD.wave.angle, base = SWORD.wave.base, growth = SWORD.wave.growth, dirX = wv.d, id = "kwave" .. h.id .. (wv.d > 0 and "r" or "l"), hazard = true })
				end
			end
		end
		if lt > SWORD.stuck + 20 then return true end -- (back in the statue's hand)
	end
	return false
end

--------------------------------------------------------------------------- COMEDY & TRAGEDY
function H.start_masks(st, m, h)
	h.title = "COMEDY & TRAGEDY"
	h.side = m.rng:NextNumber() < 0.5 and 1 or -1
	h.tears, h.tid = {}, 0
	m:event({ k = "sfx", s = "curse" })
end
--- Where the masks are at frame t: comedy's x, tragedy's x, their height, how far in (0..1), the turn (-1..1).
local function maskPlace(side, t)
	local L = MASKS.length
	local half = L / 2
	local swap = t >= half and -1 or 1
	local comedyX = 130 * side * swap
	local k = math.min(math.min(1, t / 40), math.min(1, (L - t) / 40))
	local spin = math.abs(t - half) < 20 and math.cos((t - half) / 20 * math.pi / 2) or 1
	local y = -186 + (1 - k) * -90 + math.sin(t * 0.04) * 6
	return comedyX, -comedyX, y, k, spin
end
function H.step_masks(st, m, h, out)
	local L, t = MASKS.length, h.t
	local half = L / 2
	local comedyX, tragedyX, y, k = maskPlace(h.side, t)
	if t == half then m:event({ k = "sfx", s = "whoosh" }) end
	if k < 1 or math.abs(t - half) < 20 then return t >= L end
	-- comedy: whoever's under it heals
	local function side(x, cx)
		return math.sign(x ~= 0 and x or 1) == math.sign(cx)
	end
	if t % MASKS.every == 0 then
		for _, f in m.fighters do
			if f.alive and side(f.x, comedyX) then
				f.percent = math.max(0, f.percent - MASKS.heal)
				m:event({ k = "puff", x = f.x, y = f.y - 40, c = 0x9affb0, n = 1 })
			end
		end
	end
	if t % 6 == 0 then m:event({ k = "puff", x = comedyX + (m.rng:NextNumber() - 0.5) * 220, y = y + 30, c = 0xffe8a0, n = 1 }) end
	-- tragedy: tears fall from its eyes and anywhere on its side
	if t % MASKS.tearEvery == 0 then
		h.tid += 1
		table.insert(h.tears, { x = tragedyX + (m.rng:NextNumber() - 0.5) * 240, y = y + 20, vy = 2, id = h.tid })
	end
	local keep = {}
	for _, d in h.tears do
		d.vy = math.min(8, d.vy + 0.25)
		d.y += d.vy
		table.insert(out, { x1 = d.x - 4, x2 = d.x + 4, y1 = d.y - 6, y2 = d.y + 6, dmg = MASKS.tear.dmg, angle = MASKS.tear.angle, base = MASKS.tear.base, growth = MASKS.tear.growth, id = "tear" .. h.id .. ":" .. d.id, hazard = true })
		local landed = d.y > 300
		for _, p in m.stage.platforms do
			if d.y >= p.y and d.y - d.vy < p.y and d.x >= p.x1 and d.x <= p.x2 then landed = true end
		end
		if not landed then table.insert(keep, d) end
	end
	h.tears = keep
	return t >= L
end

--------------------------------------------------------------------------- LIGHTS OUT
function H.start_dark(st, m, h)
	h.title = "LIGHTS OUT"
	h.eyesAt = {}
	for i = 0, 6 do
		table.insert(h.eyesAt, { x = -300 + m.rng:NextNumber() * 600, y = -260 + m.rng:NextNumber() * 230, at = 40 + math.floor(m.rng:NextNumber() * 380), sad = i % 2 })
	end
	m:event({ k = "sfx", s = "curse" })
end
--- How open an eye is `lt` frames after it opens (0..1), or nil if it's shut.
local function eyeOpen(lt)
	if lt < 0 or lt > 120 then return nil end
	return lt < 10 and lt / 10 or (lt > 110 and (120 - lt) / 10 or ((lt % 60) < 4 and 0.1 or 1))
end
function H.step_dark(st, m, h, out)
	local R, L, t = DARK.lightsOut.ramp, LIGHTS.length, h.t
	local k = t < R and t / R or (t > L - R and (L - t) / R or 1)
	st.dark = DARK.alpha + (DARK.lightsOut.alpha - DARK.alpha) * k
	st.light = DARK.fighter + (DARK.lightsOut.fighter - DARK.fighter) * k
	for _, e in h.eyesAt do
		if t - e.at == 0 then m:event({ k = "sfx", s = "glitch" }) end
	end
	if t >= L then
		st.dark, st.light = DARK.alpha, DARK.fighter
		return true
	end
	return false
end

--------------------------------------------------------------------------- the screens
function H.snap(st, h)
	local fl = 0.85 + 0.15 * math.sin(st.t * 0.37)
	local lo = st.dark > DARK.alpha + 0.1 and 0.35 or 1
	-- the darkness: its strength, the fighters' light, and the fixed lights (x, y, radius, strength)
	local holes = { { BRAZIER.x, BRAZIER.y, DARK.brazier * fl * lo, 0.9 } }
	for _, x in { -140, 0, 140 } do table.insert(holes, { x, 6, DARK.seam * lo, 0.4 }) end
	if st.flash > 0 then table.insert(holes, { st.flashX, -60, 140, math.min(1, st.flash / 10) }) end
	local s = { dk = { a = math.round(st.dark * 100) / 100, r = math.round(st.light), h = holes }, e = math.round(st.eyes * 100) / 100 }
	if h then
		s.k, s.t = h.kind, h.t
		if h.kind == "sword" then
			s.x, s.y, s.ld = math.round(h.x), math.round(h.y), h.landed
			if h.landed > 0 then
				s.w = {}
				for _, wv in h.waves do table.insert(s.w, { math.round(wv.x), wv.d }) end
			end
		elseif h.kind == "masks" then
			s.sd = h.side
			s.tr = {}
			for _, d in h.tears do table.insert(s.tr, { math.round(d.x), math.round(d.y) }) end
		elseif h.kind == "dark" then
			s.ey = {}
			for _, e in h.eyesAt do
				local o = eyeOpen(h.t - e.at)
				if o then
					table.insert(s.ey, { math.round(e.x), math.round(e.y), math.round(o * 100) / 100, e.sad })
					table.insert(holes, { e.x, e.y, 18, 0.5 * o })
				end
			end
		end
	end
	return s
end

--- A giant theatre mask: pale stone-grey, deep eye holes, a grin or a frown (spin squashes it sideways for the turn).
local function mask(g, x, y, sad, a, spin, t)
	local w, h = 64 * math.max(0.08, math.abs(spin)), 72
	g:fillStyle(sad and P.void or 0xffe8a0, 0.08 * a)
	g:fillCircle(x, y, 64)
	g:fillStyle(P.outline, a)
	g:fillEllipse(x, y, w + 6, h + 6)
	g:fillStyle(sad and 0x5a5068 or 0x8a8098, a)
	g:fillEllipse(x, y, w, h)
	g:fillStyle(sad and 0x6a6078 or 0xa49ab2, a)
	g:fillEllipse(x - w * 0.12, y - 8, w * 0.6, h * 0.5)
	if math.abs(spin) < 0.3 then return end
	local ex, s = w * 0.2, w / 64
	g:fillStyle(0x0a060e, a)
	for _, d in { -1, 1 } do
		if sad then -- drooping eyes
			g:fillTriangle(x + d * ex - 8 * s, y - 12, x + d * ex + 8 * s, y - 12, x + d * ex + d * 6 * s, y - 2)
		else -- smiling crescent eyes
			g:fillTriangle(x + d * ex - 8 * s, y - 6, x + d * ex + 8 * s, y - 6, x + d * ex, y - 16)
		end
	end
	if sad then -- frown, tears
		g:fillTriangle(x - 14 * s, y + 24, x + 14 * s, y + 24, x, y + 12)
		g:fillStyle(P.voidHot, a)
		g:fillRect(x - ex - 1, y - 2, 2, 8 + (t % 20) / 4)
		g:fillRect(x + ex - 1, y - 2, 2, 8 + ((t + 10) % 20) / 4)
	else -- a wide grin
		g:fillTriangle(x - 18 * s, y + 10, x + 18 * s, y + 10, x, y + 26)
		g:fillStyle(0x8a8098, a)
		g:fillTriangle(x - 12 * s, y + 10, x + 12 * s, y + 10, x, y + 16)
	end
end

function H.draw(g, s, t)
	-- the brazier's fire (the capture leaves it out: it flickers)
	local fl = 0.75 + 0.25 * math.sin(t * 0.37) * math.sin(t * 0.13)
	local bz = BRAZIER
	g:fillStyle(P.fire, 0.12 * fl)
	g:fillCircle(bz.x, bz.y - 6, 22)
	g:fillStyle(P.fire, 1)
	g:fillTriangle(bz.x - 7, bz.y + 2, bz.x + 7, bz.y + 2, bz.x + math.sin(t * 0.2) * 2, bz.y - 12 * fl)
	g:fillStyle(P.fireHot, 1)
	g:fillTriangle(bz.x - 3, bz.y + 2, bz.x + 3, bz.y + 2, bz.x + math.sin(t * 0.25), bz.y - 6 * fl)
	if s.k == "sword" then
		local W = SWORD.warn
		if s.t < W then -- the mark: a flickering line and a glow on the floor
			local k = s.t / W
			local on = (s.t // 4) % 2 == 1 and 1 or 0.55
			g:fillStyle(P.void, 0.15 + 0.35 * k * on)
			g:fillRect(s.x - 1, -400, 2, 400)
			g:fillStyle(P.voidHot, 0.2 + 0.4 * k)
			g:fillEllipse(s.x, 0, 30 + 40 * k, 6)
			return
		end
		-- the sword (point down), 180 long
		local x, tip = s.x, s.y
		local a = s.ld > 0 and math.max(0, 1 - math.max(0, s.t - s.ld - SWORD.stuck) / 20) or 1
		local sink = s.ld > 0 and 6 or 0
		g:fillStyle(P.outline, a)
		g:fillRect(x - 8, tip - 176 + sink, 16, 170)
		g:fillTriangle(x - 8, tip - 8 + sink, x + 8, tip - 8 + sink, x, tip + 6 + sink)
		g:fillStyle(0x2a2436, a)
		g:fillRect(x - 6, tip - 174 + sink, 12, 166)
		g:fillTriangle(x - 6, tip - 9 + sink, x + 6, tip - 9 + sink, x, tip + 3 + sink)
		g:fillStyle(0x4a4260, a)
		g:fillRect(x - 6, tip - 174 + sink, 3, 166)
		g:fillStyle(P.voidHot, a * 0.8)
		g:fillRect(x - 1, tip - 160 + sink, 2, 140) -- a purple fuller
		g:fillStyle(P.outline, a)
		g:fillRect(x - 22, tip - 186 + sink, 44, 10)
		g:fillRect(x - 5, tip - 210 + sink, 10, 26)
		g:fillStyle(0x3a3448, a)
		g:fillRect(x - 21, tip - 185 + sink, 42, 8)
		g:fillRect(x - 4, tip - 209 + sink, 8, 24)
		if s.ld == 0 then -- speed streaks
			g:fillStyle(P.voidPale, 0.35)
			for i = 1, 4 do g:fillRect(x - 5, tip - 176 - i * 14, 10, 6) end
		else
			local lt = s.t - s.ld
			g:lineStyle(2, P.voidHot, math.max(0, 1 - lt / 60)) -- the floor split
			g:lineBetween(x - 30, 2, x - 8, 0)
			g:lineBetween(x + 8, 0, x + 34, 3)
			if lt <= SWORD.wave.life then
				local hgt = 14 * (1 - lt / SWORD.wave.life)
				for _, wv in s.w or {} do
					if wv[1] >= FLOOR.x1 and wv[1] <= FLOOR.x2 then
						g:fillStyle(P.void, 0.8)
						g:fillTriangle(wv[1] - 10, 0, wv[1] + 10, 0, wv[1] + wv[2] * 4, -hgt)
						g:fillStyle(P.voidPale, 0.9)
						g:fillRect(wv[1] - 1, -hgt + 2, 2, hgt - 2)
					end
				end
			end
		end
	elseif s.k == "masks" then
		local comedyX, tragedyX, y, k, spin = maskPlace(s.sd, s.t)
		mask(g, comedyX, y, false, k, spin, s.t)
		mask(g, tragedyX, y + 4, true, k, spin, s.t)
		for _, d in s.tr do
			g:fillStyle(P.voidHot, 0.95)
			g:fillEllipse(d[1], d[2], 4, 7)
			g:fillStyle(P.voidPale, 1)
			g:fillRect(d[1] - 1, d[2] - 2, 1, 2)
		end
	elseif s.k == "dark" then
		for _, e in s.ey do -- eyes in the dark
			g:fillStyle(e[4] == 1 and P.voidHot or 0xffe8a0, e[3])
			g:fillRect(e[1] - 8, e[2], 5, 2 * e[3] + 0.5)
			g:fillRect(e[1] + 3, e[2], 5, 2 * e[3] + 0.5)
		end
	end
end

--- The faceless king's eyes, opening, on the statue in the background (where the sky picture has him).
function H.drawSky(g, s, t)
	local e = math.max(s.e or 0, (t % 900) < 30 and math.sin((t % 900) / 30 * math.pi) * 0.6 or 0)
	if e > 0.02 then
		local kx, ky, k = 470, 272, 0.7 -- (KING: where he stands in the view, his scale)
		g:fillStyle(P.void, e * 0.25)
		g:fillCircle(kx, ky - 274 * k, 22 * k)
		g:fillStyle(P.voidHot, e)
		g:fillRect(kx - 14 * k, ky - 276 * k, 9 * k, 3 * k)
		g:fillRect(kx + 5 * k, ky - 276 * k, 9 * k, 3 * k)
	end
end

return H
