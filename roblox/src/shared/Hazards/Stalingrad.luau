-- STALINGRAD's hazards (port of src/stage/stalingradStage.js), taking turns:
--   ARTILLERY  red marks appear on the floor and ledges, a whistle rises - then the shells land and blow up
--   SNIPER     a glint in the ruined tower on the right; a sight-line follows one fighter, turns red and locks - BANG
--   COLLAPSE   a broken wall up above cracks and comes down on one of the ledges in chunks
-- Plus the fire in the oil drum and the snow (drawn here; the capture leaves them out).

local H = {}

local P = {
	concrete = 0x6e6a66, concreteLit = 0x8e8a84, snow = 0xe8ecf4, fire = 0xff8a2a, fireHot = 0xffe08a, smoke = 0x2a2826,
	red = 0xc8201e, outline = 0x0e0e12,
}
H.CYCLE = { kinds = { "artillery", "sniper", "collapse" }, gap = 560, jitter = 240, first = 420, warn = 90, color = 0xff5a3a }
-- ARTILLERY: how many shells, how long the marks show before they land, and how hard they hit
local SHELLS = { count = 5, warn = 100, gap = 14, radius = 34, dmg = 13, angle = 75, base = 5.0, growth = 4.6 }
-- SNIPER: where it shoots from, how long it tracks before locking, how long the lock lasts, the shot
local SNIPER = { from = { 430, -250 }, track = 120, lock = 26, dmg = 16, angle = 30, base = 6.0, growth = 5.6, width = 14 }
-- COLLAPSE: the chunks of wall that fall, how long the cracks show first, and how hard a chunk hits
local COLLAPSE = { chunks = 7, warn = 80, dmg = 9, angle = 85, base = 3.6, growth = 3.4 }

function H.new()
	return {}
end

--------------------------------------------------------------------------- ARTILLERY
function H.start_artillery(st, m, h)
	h.title = "ARTILLERY!"
	h.shells = {}
	local pl = m.stage.platforms
	for i = 0, SHELLS.count - 1 do
		local p = m.rng:NextNumber() < 0.7 and pl[1] or pl[2 + math.floor(m.rng:NextNumber() * 3)]
		table.insert(h.shells, { x = p.x1 + 20 + m.rng:NextNumber() * (p.x2 - p.x1 - 40), y = p.y, at = SHELLS.warn + i * SHELLS.gap, id = i })
	end
end
function H.step_artillery(st, m, h, out)
	if h.t == SHELLS.warn - 50 then m:event({ k = "sfx", s = "whoosh" }) end
	for _, s in h.shells do
		local dt = h.t - s.at
		if dt == 0 then
			m:event({ k = "sfx", s = "bighit" })
			m:event({ k = "sfx", s = "thunder" })
			m:event({ k = "shake", a = 8 })
			for i = 0, 15 do m:event({ k = "puff", x = s.x, y = s.y - 2, c = ({ P.fire, P.fireHot, 0x5a4a3a, P.snow })[i % 4 + 1], n = 1 }) end
		end
		if dt >= 0 and dt < 6 then
			table.insert(out, { x1 = s.x - SHELLS.radius, x2 = s.x + SHELLS.radius, y1 = s.y - SHELLS.radius * 1.4, y2 = s.y + 4, dmg = SHELLS.dmg, angle = SHELLS.angle, base = SHELLS.base, growth = SHELLS.growth, id = "shell" .. h.id .. ":" .. s.id, hazard = true, radial = true })
		end
	end
	return h.t > SHELLS.warn + SHELLS.count * SHELLS.gap + 70
end

--------------------------------------------------------------------------- SNIPER
function H.start_sniper(st, m, h)
	h.title = "SNIPER!"
	local live = {}
	for _, f in m.fighters do
		if f.alive and f.state ~= "respawn" then table.insert(live, f) end
	end
	h.target = #live > 0 and live[math.floor(m.rng:NextNumber() * #live) + 1] or nil
	m:event({ k = "sfx", s = "glass" })
end
function H.step_sniper(st, m, h, out)
	local sx, sy = SNIPER.from[1], SNIPER.from[2]
	local T = h.target
	local fire = SNIPER.track + SNIPER.lock
	if not h.shot and (not T or not T.alive) then return h.t > 60 end
	if h.t <= SNIPER.track and T then h.aim = { x = T.x, y = T.y - 28 } end -- following them
	if h.t < fire then
		if h.t == SNIPER.track + 1 then m:event({ k = "sfx", s = "warn" }) end
		return false
	end
	if h.t == fire then -- BANG: the shot goes down the line, on past where they were
		m:event({ k = "sfx", s = "bighit" })
		m:event({ k = "shake", a = 5 })
		local a = h.aim
		local dx, dy = a.x - sx, a.y - sy
		local len = math.sqrt(dx * dx + dy * dy)
		h.shot = { ux = dx / len, uy = dy / len }
		local w = SNIPER.width
		local d = 0
		while d < len + 160 do
			local x, y = sx + h.shot.ux * d, sy + h.shot.uy * d
			table.insert(out, { x1 = x - w / 2, x2 = x + w / 2, y1 = y - w / 2, y2 = y + w / 2, dmg = SNIPER.dmg, angle = SNIPER.angle, base = SNIPER.base, growth = SNIPER.growth, id = "snipe" .. h.id, hazard = true, dirX = math.sign(dx) ~= 0 and math.sign(dx) or -1 })
			d += 12
		end
	end
	return h.t - fire > 20
end

--------------------------------------------------------------------------- COLLAPSE
function H.start_collapse(st, m, h)
	h.title = "COLLAPSE!"
	local p = m.stage.platforms[2 + math.floor(m.rng:NextNumber() * 3)]
	h.p, h.chunks = { x1 = p.x1, x2 = p.x2, y = p.y }, {}
	for i = 0, COLLAPSE.chunks - 1 do
		table.insert(h.chunks, { x = p.x1 + 6 + m.rng:NextNumber() * (p.x2 - p.x1 - 12), y = p.y - 240 - m.rng:NextNumber() * 60, vy = 0, at = COLLAPSE.warn + i * 6, s = 6 + math.floor(m.rng:NextNumber() * 6), done = false, id = i })
	end
	m:event({ k = "sfx", s = "rumble" })
end
function H.step_collapse(st, m, h, out)
	if h.t < COLLAPSE.warn then
		if h.t % 20 == 0 then m:event({ k = "shake", a = 2 }) end
		return false
	end
	local live = false
	for _, c in h.chunks do
		if not c.done then
			live = true
			if h.t >= c.at then
				c.vy = math.min(9, c.vy + 0.45)
				c.y += c.vy
				table.insert(out, { x1 = c.x - c.s, x2 = c.x + c.s, y1 = c.y - c.s, y2 = c.y + c.s, dmg = COLLAPSE.dmg, angle = COLLAPSE.angle, base = COLLAPSE.base, growth = COLLAPSE.growth, id = "coll" .. h.id .. ":" .. c.id, hazard = true })
				local land = nil
				for _, q in m.stage.platforms do
					if c.y >= q.y and c.y - c.vy < q.y and c.x >= q.x1 and c.x <= q.x2 then land = q end
				end
				if land or c.y > 320 then
					c.done = true
					if land then
						m:event({ k = "sfx", s = "land" })
						for i = 0, 5 do m:event({ k = "puff", x = c.x, y = land.y - 2, c = (i % 2 == 1) and P.concrete or P.snow, n = 1 }) end
					end
				end
			end
		end
	end
	return not live and h.t > COLLAPSE.warn
end

--------------------------------------------------------------------------- the screens
function H.snap(st, h)
	if not h then return {} end
	local s = { k = h.kind, t = h.t }
	if h.kind == "artillery" then
		s.sh = {}
		for _, sh in h.shells do table.insert(s.sh, { math.round(sh.x), sh.y, sh.at, sh.id }) end
	elseif h.kind == "sniper" then
		if h.aim then s.ax, s.ay = math.round(h.aim.x), math.round(h.aim.y) end
		if h.shot then s.ux, s.uy = math.round(h.shot.ux * 1000) / 1000, math.round(h.shot.uy * 1000) / 1000 end
	else
		s.p = { h.p.x1, h.p.x2, h.p.y }
		s.c = {}
		for _, c in h.chunks do
			if not c.done and h.t >= c.at then table.insert(s.c, { math.round(c.x), math.round(c.y), c.s }) end
		end
	end
	return s
end

function H.draw(g, s, t)
	-- the fire in an oil drum on the floor
	local dx = -120
	g:fillStyle(0x3a3a2a, 1)
	g:fillRect(dx - 7, -16, 14, 16)
	g:fillStyle(0x4e4e38, 1)
	g:fillRect(dx - 7, -16, 3, 16)
	g:fillStyle(P.outline, 1)
	g:fillRect(dx - 7, -10, 14, 1)
	for i = 0, 5 do
		local k = (t * 0.12 + i * 0.37) % 1
		g:fillStyle(k < 0.4 and P.fireHot or P.fire, 1 - k)
		g:fillCircle(dx + math.sin(t * 0.3 + i * 2) * 4, -16 - k * 18, 4 * (1 - k) + 1)
	end
	g:fillStyle(P.fire, 0.08 + 0.03 * math.sin(t * 0.4))
	g:fillCircle(dx, -14, 34)
	if s.k == "artillery" then
		for _, sh in s.sh do
			local x, y, at, id = sh[1], sh[2], sh[3], sh[4]
			local dt = s.t - at
			if dt < 0 then -- the mark: a red ring, pulsing faster as it gets close
				local k = 1 - math.max(0, -dt) / (SHELLS.warn + id * SHELLS.gap)
				local on = ((s.t // (k > 0.7 and 2 or 4)) % 2)
				g:lineStyle(2, P.red, 0.4 + 0.5 * on)
				g:strokeEllipse(x, y - 1, SHELLS.radius * 1.4, 8)
				g:fillStyle(P.red, 0.15 * k)
				g:fillEllipse(x, y - 1, SHELLS.radius * 1.4 * k, 8 * k)
				if dt > -12 then -- the shell, coming down
					g:lineStyle(2, 0x2a2a2a, 1)
					g:lineBetween(x - dt * 2, y + dt * 22, x - dt * 2 + 3, y + dt * 22 - 10)
				end
			elseif dt < 18 then -- the blast
				local r = SHELLS.radius * math.min(1, dt / 5 + 0.3)
				g:fillStyle(P.fireHot, 0.9 * (1 - dt / 18))
				g:fillCircle(x, y - 10, r * 0.6)
				g:fillStyle(P.fire, 0.6 * (1 - dt / 18))
				g:fillCircle(x, y - 14, r)
				g:fillStyle(P.smoke, 0.5 * (dt / 18))
				g:fillCircle(x, y - 20 - dt, r * 0.9)
			elseif dt < 70 then -- smoke drifting up
				g:fillStyle(P.smoke, 0.35 * (1 - (dt - 18) / 52))
				g:fillCircle(x + (dt - 18) * 0.3, y - 30 - (dt - 18) * 0.6, 20 + (dt - 18) * 0.3)
			end
		end
	elseif s.k == "sniper" then
		local sx, sy = SNIPER.from[1], SNIPER.from[2]
		local fire = SNIPER.track + SNIPER.lock
		g:fillStyle(0xffffff, 0.6 + 0.4 * ((s.t // 8) % 2)) -- the glint
		g:fillRect(sx - 4, sy, 9, 1)
		g:fillRect(sx, sy - 4, 1, 9)
		if s.ax and s.t < fire then
			local locked = s.t > SNIPER.track
			g:lineStyle(1, locked and P.red or 0xffffff, locked and 0.9 or 0.35)
			g:lineBetween(sx, sy, s.ax, s.ay)
			g:lineStyle(1, locked and P.red or 0xffffff, 0.8)
			g:strokeCircle(s.ax, s.ay, locked and 6 or 10 - (s.t % 20) * 0.2)
		elseif s.ux and s.t - fire < 10 then
			local k = s.t - fire
			g:lineStyle(3 - k * 0.25, P.fireHot, 1 - k / 10)
			g:lineBetween(sx, sy, sx + s.ux * 900, sy + s.uy * 900)
			g:fillStyle(P.fireHot, 1 - k / 10)
			g:fillCircle(sx, sy, 6 - k * 0.4)
		end
	elseif s.k == "collapse" then
		local x1, x2, py = s.p[1], s.p[2], s.p[3]
		if s.t < COLLAPSE.warn then -- dust trickling down onto the ledge, a shadow growing
			local k = s.t / COLLAPSE.warn
			g:fillStyle(P.concreteLit, 0.6)
			for i = 0, 5 do g:fillRect(x1 + ((i * 37 + s.t * 2) % (x2 - x1)), py - 200 + ((s.t * 3 + i * 40) % 200), 1, 3) end
			g:fillStyle(0x000000, 0.3 * k)
			g:fillEllipse((x1 + x2) / 2, py - 1, (x2 - x1) * k, 6)
		end
		for _, c in s.c do
			local x, y, sz = c[1], c[2], c[3]
			g:fillStyle(P.outline, 1)
			g:fillRect(x - sz / 2 - 1, y - sz / 2 - 1, sz + 2, sz + 2)
			g:fillStyle(P.concrete, 1)
			g:fillRect(x - sz / 2, y - sz / 2, sz, sz)
			g:fillStyle(P.concreteLit, 1)
			g:fillRect(x - sz / 2, y - sz / 2, sz, 2)
		end
	end
end

--- Snow, drifting across the whole view.
function H.drawSky(g, s, t)
	for i = 0, 69 do
		local x = ((i * 97 + t * (0.6 + (i % 5) * 0.15) + math.sin(t * 0.02 + i) * 10) % 700) - 30
		local y = ((i * 53 + t * (0.5 + (i % 3) * 0.3)) % 380) - 10
		local big = (i % 6 == 0) and 1 or 0
		g:fillStyle(P.snow, 0.5 + (i % 3) * 0.2)
		g:fillRect(x, y, 1 + big, 1 + big)
	end
end

return H
