-- INFECTED.EXE's hazards (port of src/stage/infectedStage.js) - three infamous viruses take turns with the machine:
--   YOU ARE INFECTED  laughing pop-ups flashing black and white bounce all over the screen and slam into whoever
--                     they touch. Twenty of them - and hitting them does nothing.
--   ILOVEYOU          "1 NEW MESSAGE". Love letters rain onto the taskbar and burst into hearts - then it mails
--                     itself to everyone: a second wave falls right on top of each fighter.
--   THE RED SCREEN      "Do you like the red screen?" won't stay closed. The screen goes red, a crosshair picks someone
--                     and follows them... then locks on, and a red window slams down on that spot.
-- (YOU ARE INFECTED's song and the mail voice are Mason's recordings: not on Roblox yet.)

local H = {}

local P = {
	win = 0xc0c0c0, winLight = 0xffffff, winShade = 0x808080, title = 0x0a2484, titleLight = 0x2a6ad8,
	love = 0xff7ab0, heart = 0xff2a5a, paper = 0xfff6e8, paperShade = 0xe0d0b8,
	red = 0x8a0000, redHot = 0xff2a2a, redDark = 0x2a0000, outline = 0x0a0a12,
}
H.CYCLE = { kinds = { "idiot", "love", "redroom" }, gap = 560, jitter = 240, first = 360, warn = 90, color = 0xffffff }
-- YOU ARE INFECTED's pop-ups: how long the hazard lasts, a new one this often, how many, their size
local IDIOT = { ["end"] = 920, every = 16, max = 20, total = 20, w = 80, h = 64 }
-- THE RED SCREEN's Japanese: "It's your fault for doing this", "She's still alive", "Welcome to the red screen"
local JP = { "これをしたあなたのせいだ", "彼女はまだ生きている", "赤い部屋へようこそ" }
local JP_FLASHES = 16 -- how many lines can be flashing on screen at once

function H.new()
	return {}
end

--------------------------------------------------------------------------- YOU ARE INFECTED
function H.start_idiot(st, m, h)
	h.title = "YOU ARE INFECTED"
	h.wins, h.n, h.spawned = {}, 0, 0
end
--- A new pop-up at (x, y), flying off in a random direction.
local function openWindow(m, h, x, y)
	if h.spawned >= IDIOT.total then return end
	local a = m.rng:NextNumber() * math.pi * 2
	local sp = 1.8 + m.rng:NextNumber() * 0.9
	local vx = math.cos(a) * sp
	if vx == 0 then vx = 1.5 end
	h.n += 1
	table.insert(h.wins, { x = x, y = y, vx = vx, vy = math.sin(a) * sp, n = h.n, open = 0 })
	h.spawned += 1
end
function H.step_idiot(st, m, h, out)
	local W, Hh = IDIOT.w, IDIOT.h
	local closing = h.t > IDIOT["end"] - 30
	if h.t == 70 then
		for _, p in { { -160, -190 }, { 160, -160 }, { -40, -120 }, { 60, -210 } } do openWindow(m, h, p[1], p[2]) end
		m:event({ k = "sfx", s = "error" })
	end
	if h.t > 70 and h.t < IDIOT["end"] - 80 and h.t % IDIOT.every == 0 and #h.wins < IDIOT.max then
		openWindow(m, h, (m.rng:NextNumber() - 0.5) * 400, -230)
		m:event({ k = "sfx", s = "error" })
	end
	for _, w in h.wins do
		w.open = math.min(1, w.open + 0.15)
		w.x += w.vx
		w.y += w.vy
		if w.x < -300 + W / 2 or w.x > 300 - W / 2 then
			w.vx = -w.vx
			w.x = math.clamp(w.x, -300 + W / 2, 300 - W / 2)
		end
		if w.y < -244 + Hh / 2 or w.y > -Hh / 2 - 2 then
			w.vy = -w.vy
			w.y = math.clamp(w.y, -244 + Hh / 2, -Hh / 2 - 2)
		end
		local k = closing and math.max(0, (IDIOT["end"] - h.t) / 30) or w.open
		local ww, hh = W * k, Hh * k
		if ww >= 6 and k > 0.8 then
			local x, y = math.round(w.x - ww / 2), math.round(w.y - hh / 2)
			local dir = math.sign(w.vx)
			table.insert(out, { x1 = x, x2 = x + ww, y1 = y, y2 = y + hh, dmg = 5, angle = 50, base = 3.4, growth = 2.6, dirX = dir ~= 0 and dir or 1, id = "idiot" .. h.id .. ":" .. w.n .. ":" .. (h.t // 40), hazard = true })
		end
	end
	return h.t >= IDIOT["end"]
end

--------------------------------------------------------------------------- ILOVEYOU
function H.start_love(st, m, h)
	h.title = "ILOVEYOU"
	h.letters = {}
	for i = 0, 4 do table.insert(h.letters, { x = -240 + i * 120 + (m.rng:NextNumber() - 0.5) * 60, at = 80 + i * 14 }) end
	h.wave2, h.sent = 210, false
end
function H.step_love(st, m, h, out)
	if h.t == 10 then m:event({ k = "sfx", s = "ding" }) end
	if h.t == h.wave2 - 30 and not h.sent then -- it found your address book
		h.sent = true
		m:event({ k = "sfx", s = "ding" })
		for _, f in m.fighters do
			if f.alive and f.state ~= "respawn" then table.insert(h.letters, { x = f.x, at = h.wave2 + (#h.letters % 3) * 6, follow = f }) end
		end
	end
	local live = false
	for _, L in h.letters do
		if not L.done then
			live = true
			if h.t < L.at then -- a heart-shaped target on the floor (it follows its fighter until it drops)
				local alive = L.follow and L.follow.alive
				if alive then L.x = L.follow.x end
				L.fy = alive and L.follow.y or 0
			else
				if L.y == nil then
					L.y, L.vy, L.floor = (L.fy or 0) - 330, 0, L.fy or 0
				end
				if L.burst == nil then
					L.vy = math.min(9, L.vy + 0.45)
					L.y += L.vy
					table.insert(out, { x1 = L.x - 12, x2 = L.x + 12, y1 = L.y - 8, y2 = L.y + 8, dmg = 5, angle = 80, base = 3.0, growth = 2.6, id = "letter" .. h.id .. ":" .. L.at .. ":" .. math.round(L.x), hazard = true })
					local landed = (L.y >= L.floor - 2 and L.x > -280 and L.x < 280 and L.floor == 0) or L.y >= L.floor + 4 or L.y > 260
					if landed then
						L.burst = 0
						m:event({ k = "sfx", s = "hit" })
						for i = 0, 8 do m:event({ k = "puff", x = L.x, y = L.y, c = (i % 2 == 0) and P.heart or P.love, n = 1 }) end
					end
				else
					L.burst += 1
					if L.burst <= 5 then
						table.insert(out, { x1 = L.x - 34, x2 = L.x + 34, y1 = L.y - 40, y2 = L.y + 6, dmg = 7, angle = 70, base = 3.6, growth = 3.4, radial = true, id = "heartburst" .. h.id .. ":" .. L.at .. ":" .. math.round(L.x), hazard = true })
					end
					if L.burst >= 8 then L.done = true end
				end
			end
		end
	end
	return h.sent and not live
end

--------------------------------------------------------------------------- THE RED SCREEN
function H.start_redroom(st, m, h)
	h.title = "THE RED SCREEN"
	local alive = {}
	for _, f in m.fighters do
		if f.alive and f.state ~= "respawn" then table.insert(alive, f) end
	end
	h.target = #alive > 0 and alive[math.floor(m.rng:NextNumber() * #alive) + 1] or nil
	h.cx, h.cy = h.target and h.target.x or 0, h.target and h.target.y - 26 or -26
	h.lockAt, h.slamAt, h["end"] = 280, 316, 380
end
function H.step_redroom(st, m, h, out)
	local t = h.t
	if t == 0 or t == 42 or t == 74 then m:event({ k = "sfx", s = "error" }) end
	local T = h.target
	if t >= 120 and t < h.lockAt and T and T.alive then -- the crosshair follows its target...
		h.cx += (T.x - h.cx) * 0.07
		h.cy += (T.y - 26 - h.cy) * 0.07
	end
	if t == 120 then m:event({ k = "sfx", s = "curse" }) end
	if t == h.lockAt then -- ...then locks
		m:event({ k = "sfx", s = "warn" })
		h.lockY = h.cy
	end
	if t >= h.slamAt and t < h.slamAt + 22 then -- the slam: a red window drops on the spot like a guillotine
		local k = math.min(1, (t - h.slamAt + 1) / 4)
		local bottom = -420 + (h.lockY + 30 + 420) * k
		if t == h.slamAt + 3 then
			m:event({ k = "sfx", s = "bighit" })
			m:event({ k = "shake", a = 9 })
			m:event({ k = "puff", x = h.cx, y = h.lockY + 26, c = P.redHot, n = 12 })
		end
		if t >= h.slamAt + 2 and t <= h.slamAt + 7 then
			table.insert(out, { x1 = h.cx - 30, x2 = h.cx + 30, y1 = bottom - 120, y2 = bottom, dmg = 15, angle = 80, base = 5.0, growth = 4.8, id = "redroom" .. h.id, hazard = true })
		end
	end
	return t >= h["end"]
end

--------------------------------------------------------------------------- the screens
function H.snap(st, h)
	if not h then return nil end
	local s = { k = h.kind, t = h.t, id = h.id }
	if h.kind == "idiot" then
		s.w = {}
		for _, w in h.wins do table.insert(s.w, { math.round(w.x), math.round(w.y), math.round(w.open * 100) / 100 }) end
	elseif h.kind == "love" then
		s.l = {}
		for _, L in h.letters do
			if not L.done then table.insert(s.l, { math.round(L.x), L.y and math.round(L.y) or nil, L.at, L.fy or 0, L.burst }) end
		end
	else
		s.cx, s.cy, s.ly = math.round(h.cx), math.round(h.cy), h.lockY and math.round(h.lockY) or nil
	end
	return s
end

--- A grey bevelled box, the way every window and button on this desktop is drawn.
local function bevel(g, x, y, w, h, sunk)
	g:fillStyle(P.outline, 1)
	g:fillRect(x - 1, y - 1, w + 2, h + 2)
	g:fillStyle(sunk and P.winShade or P.winLight, 1)
	g:fillRect(x, y, w, h)
	g:fillStyle(sunk and P.winLight or P.winShade, 1)
	g:fillRect(x + 1, y + 1, w - 1, h - 1)
	g:fillStyle(P.win, 1)
	g:fillRect(x + 1, y + 1, w - 2, h - 2)
end
--- A window: frame, title bar (with fake text and an X button), and the client area's colour.
local function drawWindow(g, x, y, w, h, body, title)
	body, title = body or P.winLight, title or P.title
	bevel(g, x, y, w, h)
	g:fillStyle(title, 1)
	g:fillRect(x + 2, y + 2, w - 4, 8)
	if title == P.title then
		g:fillStyle(P.titleLight, 1)
		g:fillRect(x + w * 0.5, y + 2, w * 0.5 - 2, 8) -- the title bar fades lighter
	end
	g:fillStyle(0xffffff, 1)
	for i = 0, math.min(6, (w - 20) / 6) - 1 do g:fillRect(x + 4 + i * 5, y + 5, 3 + (i % 2), 2) end -- the title, too small to read
	bevel(g, x + w - 10, y + 3, 7, 6)
	g:fillStyle(P.outline, 1)
	g:fillRect(x + w - 8, y + 5, 3, 1)
	g:fillRect(x + w - 7, y + 6, 1, 1)
	g:fillRect(x + w - 8, y + 7, 3, 1) -- the X
	g:fillStyle(body, 1)
	g:fillRect(x + 3, y + 11, w - 6, h - 14)
end
local function drawSmiley(g, cx, cy, r, face, ink)
	g:fillStyle(ink, 1)
	g:fillCircle(cx, cy, r + 1)
	g:fillStyle(face, 1)
	g:fillCircle(cx, cy, r)
	g:fillStyle(ink, 1)
	g:fillRect(cx - r * 0.45, cy - r * 0.45, math.max(1, r * 0.25), math.max(2, r * 0.4))
	g:fillRect(cx + r * 0.2, cy - r * 0.45, math.max(1, r * 0.25), math.max(2, r * 0.4))
	for i = -3, 3 do g:fillRect(cx + i * r * 0.17 - 0.5, cy + r * 0.25 + (3 - math.abs(i)) * r * 0.08, math.max(1, r * 0.18), math.max(1, r * 0.14)) end
end
local function drawHeart(g, x, y, s, col)
	g:fillStyle(col, 1)
	g:fillCircle(x - s * 0.5, y - s * 0.2, s * 0.55)
	g:fillCircle(x + s * 0.5, y - s * 0.2, s * 0.55)
	g:fillTriangle(x - s * 1.05, y - s * 0.05, x + s * 1.05, y - s * 0.05, x, y + s * 1.05)
end
local function drawEnvelope(g, x, y)
	g:fillStyle(P.outline, 1)
	g:fillRect(x - 12, y - 8, 24, 16)
	g:fillStyle(P.paper, 1)
	g:fillRect(x - 11, y - 7, 22, 14)
	g:fillStyle(P.paperShade, 1)
	g:fillTriangle(x - 11, y - 7, x + 11, y - 7, x, y + 1)
	g:fillStyle(P.outline, 1)
	for i = 0, 10 do
		g:fillRect(x - 11 + i, y - 7 + i * 0.73, 1, 1)
		g:fillRect(x + 10 - i, y - 7 + i * 0.73, 1, 1)
	end
	drawHeart(g, x, y + 1, 3, P.heart)
end

--- The stage (world): the pop-ups, the letters, the crosshair and the slam.
function H.draw(g, s)
	if s.k == "idiot" then
		local inv = (s.t // 8) % 2 == 1
		local closing = s.t > IDIOT["end"] - 30
		for _, w in s.w do
			local k = closing and math.max(0, (IDIOT["end"] - s.t) / 30) or w[3]
			local ww, hh = IDIOT.w * k, IDIOT.h * k
			if ww >= 6 then
				local x, y = math.round(w[1] - ww / 2), math.round(w[2] - hh / 2)
				drawWindow(g, x, y, ww, hh, inv and 0x000000 or 0xffffff)
				if k > 0.8 then
					for i = -1, 1 do drawSmiley(g, w[1] + i * 22, w[2] + 8, 7, 0xffffff, inv and 0x2a2a2a or 0x000000) end
				end
			end
		end
		if #s.w > 0 and not closing then -- the caption across the sky, flashing with them
			g:text(0, -222, "YOU ARE INFECTED!\nHA HA HA HA HA", { size = 14, color = inv and 0x000000 or 0xffffff, stroke = inv and 0xffffff or 0x000000, strokeW = 4 })
		end
	elseif s.k == "love" then
		if s.t < 70 then -- the new-mail alert, bouncing above the stage
			local b = math.abs(math.sin(s.t * 0.15)) * 4
			if (s.t // 8) % 4 ~= 0 then g:text(0, -182 - b, "1 NEW MESSAGE\nSUBJECT: ILOVEYOU", { size = 9, color = 0xffffff, stroke = 0x9a0a2a, strokeW = 4 }) end
			drawEnvelope(g, 0, -208 - b)
		end
		for _, L in s.l do
			local x, y, at, fy, burst = L[1], L[2], L[3], L[4], L[5]
			if s.t < at then
				g:fillStyle(P.love, 0.3 + 0.25 * ((s.t // 4) % 2))
				g:fillEllipse(x, fy + 1, 30, 6)
				drawHeart(g, x, fy - 3, 2, P.heart)
			elseif y and burst == nil then
				drawEnvelope(g, x + math.sin((s.t + at) * 0.3) * 3, y)
			elseif y and burst then
				g:lineStyle(2, P.love, 1 - burst / 8)
				g:strokeCircle(x, y - 4, 10 + burst * 5)
			end
		end
	else
		local t = s.t
		if t >= 120 and t < 316 then
			local blink = t >= 280 and (t // 2) % 2 == 1
			local r = t < 280 and 22 or 22 - (t - 280) * 0.3
			g:lineStyle(2, blink and 0xffffff or P.redHot, 1)
			g:strokeCircle(s.cx, s.cy, r)
			g:fillStyle(blink and 0xffffff or P.redHot, 1)
			g:fillRect(s.cx - r - 8, s.cy - 1, 12, 2)
			g:fillRect(s.cx + r - 4, s.cy - 1, 12, 2)
			g:fillRect(s.cx - 1, s.cy - r - 8, 2, 12)
			g:fillRect(s.cx - 1, s.cy + r - 4, 2, 12)
			if t >= 280 then -- where it'll land
				g:fillStyle(P.redHot, 0.15 + 0.1 * ((t // 2) % 2))
				g:fillRect(s.cx - 28, -420, 56, s.cy + 446)
			end
		end
		if t >= 316 and t < 338 and s.ly then
			local k = math.min(1, (t - 316 + 1) / 4)
			local bottom = -420 + (s.ly + 30 + 420) * k
			drawWindow(g, s.cx - 30, bottom - 120, 60, 120, P.red, P.redHot)
			g:fillStyle(P.redDark, 1)
			g:fillRect(s.cx - 22, bottom - 96, 44, 2)
			g:fillRect(s.cx - 22, bottom - 80, 30, 2)
		end
	end
end

--- How red the room is at frame t of THE RED SCREEN (0..1).
local function redness(t)
	return math.clamp((t - 100) / 20, 0, 1) * math.clamp((380 - t) / 30, 0, 1)
end

--- Behind the stage (the wallpaper): YOU ARE INFECTED's flicker, THE RED SCREEN's flood and its pasted welcome.
function H.drawSky(g, s, frame)
	if s.k == "idiot" then
		if s.t < IDIOT["end"] - 30 and #s.w > 0 then
			g:fillStyle((s.t // 8) % 2 == 1 and 0x000000 or 0xffffff, 0.06)
			g:fillRect(0, 0, 640, 360)
		end
	elseif s.k == "redroom" then
		local red = redness(s.t)
		if red > 0 then
			g:fillStyle(P.red, 0.85 * red)
			g:fillRect(0, 0, 640, 360)
			for i = 0, 5 do
				g:fillStyle(P.redDark, 0.5 * red)
				g:fillRect(0, ((i * 67 + frame * 0.6) % 380) - 20, 640, 10)
			end
			local row = string.rep(JP[3] .. "　", 6)
			local scroll = (frame * 0.4) % 44
			for i = 0, 17 do
				g:text(300 + (i % 2) * 24, -20 + i * 22 + 11 - scroll, row, { size = 16, color = 0x1a0000, stroke = false, alpha = 0.75 * red, font = "bold" })
			end
		end
	end
end

--- On the glass (over everything): THE RED SCREEN's pop-up, its red tint and the phrases flashing everywhere.
function H.drawScreen(g, s)
	if s.k ~= "redroom" then return end
	local t = s.t
	if t < 110 then -- the pop-up: open, closed, open, closed... and open again
		local shown = t < 30 or (t >= 42 and t < 62) or t >= 74
		if shown then
			drawWindow(g, 220, 112, 200, 92, P.win, t >= 74 and P.red or P.title)
			bevel(g, 262, 178, 40, 14)
			bevel(g, 338, 178, 40, 14) -- [YES] [NO] - neither one closes it
			g:text(320, 150, "DO YOU LIKE THE\nRED SCREEN?", { size = 9, color = t >= 74 and 0x8a0000 or 0x000000, stroke = false })
			g:text(282, 186, "YES", { size = 8, color = 0x000000, stroke = false })
			g:text(358, 186, "NO", { size = 8, color = 0x000000, stroke = false })
		end
	end
	local red = redness(t)
	if red > 0 then
		g:fillStyle(P.red, 0.18 * red)
		g:fillRect(0, 0, 640, 360)
		if t > 120 and t < 280 and (t // 16) % 2 == 1 then g:text(320, 40, "DO YOU LIKE THE RED SCREEN?", { size = 9, color = 0xff2a2a }) end
		-- the phrases, flashing all over (faster and more of them as the slam comes)
		local step = t > 280 and 3 or 6
		local slot = t // step
		local n = math.round(JP_FLASHES * (t < 140 and 0.3 or (t < 280 and 0.6 or 1)))
		for i = 0, n - 1 do
			local r = Random.new(s.id * 100003 + slot * 101 + i)
			if r:NextNumber() >= 0.3 then -- (else it flickers off)
				local big = r:NextNumber() < 0.2
				local col = ({ 0xff2a2a, 0xffffff, 0x000000, 0xff8a8a })[r:NextInteger(1, 4)]
				local text = JP[r:NextInteger(1, #JP)]
				local x, y = 40 + r:NextNumber() * 560, 20 + r:NextNumber() * 300
				local size = big and 34 or 12 + math.floor(r:NextNumber() * 14)
				g:text(x, y, text, { size = size, color = col, stroke = col == 0x000000 and 0xff2a2a or 0x000000, rot = (r:NextNumber() - 0.5) * 16, alpha = red * (0.6 + 0.4 * r:NextNumber()), font = "bold" })
			end
		end
	end
end

return H
