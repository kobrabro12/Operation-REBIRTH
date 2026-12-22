-- 13 WILLOW LANE (port of src/stage/willowStage.js): a 90s slasher homage (original - no real movie, killer or mask).
-- Hazards, all done by THE CALLER (a doll-faced killer in a rain slicker, drawn by `killer()`):
--   THE CALL    the phone on the porch rings and rings - then the front door bursts open and he charges across the lawn
--   BEHIND YOU  his shape slowly fades in right behind one fighter (following them) - then the knife comes down
--   THE STALK   he walks the length of the lawn, slow and steady, slashing at anyone who gets close
-- Ambience (drawn here; the capture leaves it out): rain, lightning (with thunder) that now and then shows him in the
-- upstairs window, the TV's flicker, the attic's glow, the front door and the ringing phone.

local H = {}

local P = {
	lamp = 0xffd890, tv = 0x6a9aff, grassLit = 0x2e5232, wood = 0x5a3e2a, rain = 0x9aa8d0, outline = 0x06060c,
	coat = 0x1e2a1a, coatLit = 0x34442c, hat = 0x161e12, mask = 0xf0e8e0, maskShade = 0xc0b4a8, blade = 0xdce2ec,
}
H.CYCLE = { kinds = { "call", "behind", "stalk" }, gap = 600, jitter = 260, first = 460, warn = 90, color = 0xff2a3a }
-- THE CALL: how long the phone rings, how fast he charges and for how long, and how hard he hits
local CALL = { ring = 150, speed = 6.4, run = 80, dmg = 14, angle = 40, base = 5.4, growth = 5.0 }
-- BEHIND YOU: how long his shape takes to fade in behind them, the wind-up, and the stab
local BEHIND = { fade = 110, windup = 18, dmg = 17, angle = 60, base = 5.6, growth = 5.4, reach = 34 }
-- THE STALK: his walking speed, how close you have to get before he slashes, how often he can, and the slash
local STALK = { speed = 1.05, near = 46, every = 48, dmg = 11, angle = 35, base = 4.6, growth = 4.2 }
-- the lightning: how often (frames, on average) and how often (1 in N) it shows him in the upstairs window
local STORM = { every = 360, window = 3 }
local DOOR_X = -8
local LAWN = { x1 = -258, x2 = 258 }
local DORMER_Y = -186

function H.new()
	return { t = 0, flash = 0, nextBolt = 200, inWindow = false, thunderAt = -1, door = 0, ringing = false }
end

--- The storm and the door, every frame.
function H.ambient(st, m)
	st.t += 1
	local t = st.t
	st.nextBolt -= 1
	if st.nextBolt <= 0 then
		st.flash = 14
		st.thunderAt = t + 20 + math.floor(m.rng:NextNumber() * 30)
		st.nextBolt = STORM.every / 2 + math.floor(m.rng:NextNumber() * STORM.every)
		st.inWindow = m.rng:NextNumber() < 1 / STORM.window
	end
	if st.thunderAt == t then m:event({ k = "sfx", s = "thunder" }) end
	if st.flash > 0 then st.flash -= 1 end
end

--------------------------------------------------------------------------- THE CALL
function H.start_call(st, m, h)
	h.title = "THE PHONE IS RINGING..."
	st.ringing = true
	local live, right = 0, 0
	for _, f in m.fighters do
		if f.alive then
			live += 1
			if f.x > DOOR_X then right += 1 end
		end
	end
	h.dir = right >= live / 2 and 1 or -1 -- towards whichever side has more of you
end
function H.step_call(st, m, h, out)
	if h.t < CALL.ring then
		if h.t % 33 == 1 then m:event({ k = "sfx", s = "phone" }) end
		return false
	end
	if h.t == CALL.ring then st.ringing = false end
	local t2 = h.t - CALL.ring
	if t2 < 30 then return false end -- silence... then
	local t3 = t2 - 30
	if t3 == 0 then
		st.door = 1
		m:event({ k = "sfx", s = "bighit" })
		m:event({ k = "shake", a = 6 })
		h.x = DOOR_X
	end
	if t3 < CALL.run then
		h.x += h.dir * CALL.speed * math.min(1, t3 / 8)
		table.insert(out, { x1 = h.x - 12 + h.dir * 6, x2 = h.x + 12 + h.dir * 18, y1 = -54, y2 = 0, dmg = CALL.dmg, angle = CALL.angle, base = CALL.base, growth = CALL.growth, id = "call" .. h.id, hazard = true, dirX = h.dir })
		if t3 % 6 == 0 then m:event({ k = "puff", x = h.x - h.dir * 8, y = -2, c = P.grassLit, n = 1 }) end
		return false
	end
	if (t3 - CALL.run) / 30 < 1 then return false end -- gone into the dark
	st.door = math.max(0, st.door - 0.05)
	return st.door <= 0
end

--------------------------------------------------------------------------- BEHIND YOU
function H.start_behind(st, m, h)
	h.title = "BEHIND YOU!"
	local live = {}
	for _, f in m.fighters do
		if f.alive and f.state ~= "respawn" then table.insert(live, f) end
	end
	h.target = #live > 0 and live[math.floor(m.rng:NextNumber() * #live) + 1] or nil
	m:event({ k = "sfx", s = "zap" })
end
function H.step_behind(st, m, h, out)
	local T = h.target
	if not h.x and (not T or not T.alive) then return h.t > 30 end
	if h.t <= BEHIND.fade then -- keeping just behind them
		if not T or not T.alive then return true end
		h.dir = T.facing or 1
		h.x, h.y = T.x - h.dir * 26, T.y
		if h.t == BEHIND.fade - 30 then m:event({ k = "sfx", s = "glass" }) end
		return false
	end
	local t2 = h.t - BEHIND.fade
	if t2 < BEHIND.windup then return false end
	local t3 = t2 - BEHIND.windup
	if t3 < 12 then
		if t3 == 0 then m:event({ k = "sfx", s = "swing" }) end
		if t3 < 5 then
			table.insert(out, { x1 = h.x + (h.dir > 0 and 0 or -BEHIND.reach - 10), x2 = h.x + (h.dir > 0 and BEHIND.reach + 10 or 0), y1 = h.y - 60, y2 = h.y, dmg = BEHIND.dmg, angle = BEHIND.angle, base = BEHIND.base, growth = BEHIND.growth, id = "behind" .. h.id, hazard = true, dirX = h.dir })
		end
		return false
	end
	return (t3 - 12) / 24 >= 1
end

--------------------------------------------------------------------------- THE STALK
function H.start_stalk(st, m, h)
	h.title = "HE'S IN THE YARD..."
	h.dir = m.rng:NextNumber() < 0.5 and 1 or -1
	h.x = h.dir > 0 and LAWN.x1 - 20 or LAWN.x2 + 20
	h["end"] = h.dir > 0 and LAWN.x2 + 20 or LAWN.x1 - 20
	h.cool, h.slash = 0, -1
end
function H.step_stalk(st, m, h, out)
	local near = false
	for _, f in m.fighters do
		if f.alive and f.grounded and math.abs(f.y) < 4 and math.abs(f.x - (h.x + h.dir * 20)) < STALK.near then near = true end
	end
	if h.slash < 0 and near and h.cool <= 0 then
		h.slash, h.cool = 0, STALK.every
		m:event({ k = "sfx", s = "swing" })
	end
	if h.cool > 0 then h.cool -= 1 end
	if h.slash >= 0 then
		local s = h.slash
		h.slash += 1
		if s >= 10 and s < 15 then
			table.insert(out, { x1 = h.x + (h.dir > 0 and 0 or -44), x2 = h.x + (h.dir > 0 and 44 or 0), y1 = -60, y2 = 0, dmg = STALK.dmg, angle = STALK.angle, base = STALK.base, growth = STALK.growth, id = "stalk" .. h.id .. ":" .. (h.t // STALK.every), hazard = true, dirX = h.dir })
		end
		if s == 10 then m:event({ k = "sfx", s = "swing" }) end
		if s > 22 then h.slash = -1 end
	else
		h.x += h.dir * STALK.speed
		if h.t % 70 == 0 then m:event({ k = "sfx", s = "land" }) end -- heavy, slow footsteps
	end
	if h.dir > 0 then return h.x > h["end"] end
	return h.x < h["end"]
end

--------------------------------------------------------------------------- the screens
function H.snap(st, h)
	local s = { fl = st.flash, iw = st.inWindow and 1 or 0, dr = math.round(st.door * 100) / 100, rg = st.ringing and 1 or 0 }
	if h then
		s.k, s.t = h.kind, h.t
		if h.x then s.x, s.y, s.dir = math.round(h.x), math.round(h.y or 0), h.dir end
		if h.kind == "stalk" then s.sl = h.slash end
	end
	return s
end

--- THE CALLER: a tall figure in a dark green rain slicker and a wide-brimmed rain hat, wearing a cracked porcelain doll's
--- face, carrying a kitchen knife. pose: "walk" (with a step phase), "raise", "stab", "stand". Feet at x, y.
local function killer(g, x, y, d, pose, a, step)
	a, step = a or 1, step or 0
	local lean = pose == "stab" and 4 or (pose == "raise" and -1 or 1)
	local sw = pose == "walk" and math.sin(step) * 4 or 0
	g:fillStyle(0x14140e, a) -- boots and legs
	g:fillRect(x - 5 + sw, y - 16, 4, 16)
	g:fillRect(x + 1 - sw, y - 16, 4, 16)
	g:fillStyle(P.coat, a) -- the slicker, flaring out
	g:fillTriangle(x - 12 + lean * d, y - 10, x + 12 + lean * d, y - 10, x + lean * d, y - 46)
	g:fillRect(x - 8 + lean * d, y - 44, 16, 32)
	g:fillStyle(P.coatLit, a) -- the wet sheen down one side
	g:fillRect(x - 7 + lean * d + (d > 0 and 0 or 12), y - 42, 2, 28)
	g:fillStyle(0xb8a040, a) -- its brass toggles
	for k = 0, 2 do g:fillRect(x + lean * d - 1 + d * 3, y - 38 + k * 8, 2, 2) end
	local hx, hy = x + (lean + 1) * d, y - 51
	g:fillStyle(P.mask, a) -- the doll's face
	g:fillEllipse(hx + d * 2, hy + 1, 11, 13)
	g:fillStyle(P.maskShade, a)
	g:fillRect(hx + d * 2 - (d > 0 and 5 or -4), hy - 3, 1, 9)
	g:fillStyle(0xe88a9a, a * 0.85) -- rosy painted cheeks
	g:fillCircle(hx, hy + 3, 1.5)
	g:fillCircle(hx + d * 6, hy + 3, 1.5)
	g:fillStyle(P.outline, a) -- the dark eye holes
	g:fillCircle(hx + d * 1, hy - 1, 1.3)
	g:fillCircle(hx + d * 5, hy - 1, 1.3)
	g:fillRect(hx + d * 1 - 1, hy - 3, 1, 1) -- painted lashes
	g:fillRect(hx + d * 1 + 1, hy - 3, 1, 1)
	g:fillRect(hx + d * 5 - 1, hy - 3, 1, 1)
	g:fillRect(hx + d * 5 + 1, hy - 3, 1, 1)
	g:fillStyle(0xc8202a, a) -- the tiny painted smile
	g:fillRect(hx + d * 3 - 1, hy + 5, 3, 1)
	g:lineStyle(1, P.maskShade, a) -- the crack
	g:lineBetween(hx + d * 4, hy - 6, hx + d * 2, hy)
	g:lineBetween(hx + d * 2, hy, hx + d * 3, hy + 3)
	g:fillStyle(P.hat, a) -- the wide-brimmed rain hat
	g:fillRect(hx - 9 + d, hy - 7, 20, 3)
	g:fillEllipse(hx + d, hy - 9, 13, 7)
	g:fillStyle(P.coatLit, a)
	g:fillRect(hx - 9 + d, hy - 7, 20, 1)
	-- the knife arm
	local ax, ay = hx, y - 36
	local kx, ky
	local kl = 11
	if pose == "raise" then
		kx, ky = x + d * 4, y - 66
	elseif pose == "stab" then
		kx, ky = x + d * 22, y - 34
	else
		kx, ky = x + d * 9, y - 22 + math.sin(step) * 1.5
	end
	g:lineStyle(4, P.coat, a)
	g:lineBetween(ax, ay, kx, ky)
	g:fillStyle(0x0a0a0a, a) -- the glove
	g:fillCircle(kx, ky, 2.5)
	local ang = pose == "raise" and (-math.pi / 2 - d * 0.3) or (pose == "stab" and (d > 0 and 0 or math.pi) or (d > 0 and 0.6 or math.pi - 0.6))
	g:lineStyle(2, P.blade, a) -- the blade
	g:lineBetween(kx, ky, kx + math.cos(ang) * kl, ky + math.sin(ang) * kl)
	g:fillStyle(0xffffff, a)
	g:fillRect(kx + math.cos(ang) * (kl - 2), ky + math.sin(ang) * (kl - 2), 1, 1)
end

--- The house's live bits (windows, the door, the phone) and THE CALLER.
function H.draw(g, s, t)
	local lit = s.fl > 6
	-- the windows: the TV's blue flicker downstairs; the attic glowing; the upstairs window - dark, or lit by lightning
	local tv = 0.45 + 0.25 * math.sin(t * 0.7) * math.sin(t * 0.13) + ((t % 47 < 3) and 0.25 or 0)
	g:fillStyle(P.tv, tv)
	g:fillRect(55, -69, 58, 44)
	g:fillStyle(0xffffff, tv * 0.25)
	g:fillRect(70, -60, 28, 20)
	g:fillStyle(P.lamp, 0.5 + 0.1 * math.sin(t * 0.05))
	g:fillRect(-10, DORMER_Y + 12, 20, 18)
	if lit then
		g:fillStyle(0xdce4ff, 0.8)
		g:fillRect(-187, -147, 30, 34)
		if s.iw == 1 then killer(g, -172, -110, 1, "stand", 0.95) end
	end
	-- the front door: shut, or swinging open (THE CALL)
	local ow = math.round(30 * (1 - s.dr))
	g:fillStyle(0x080810, 1)
	g:fillRect(-21, -73, 28, 73)
	g:fillStyle(0x6a2a22, 1)
	g:fillRect(-21, -73, math.max(2, ow), 73)
	g:fillStyle(0x8a3a2e, 1)
	g:fillRect(-21, -73, math.max(1, ow) / 3, 73)
	if ow > 8 then
		g:fillStyle(0xd8b040, 1)
		g:fillRect(-21 + ow - 5, -38, 2, 2)
	end
	-- the phone on its little table on the porch: shaking while it rings
	local ph = s.rg == 1 and math.round(math.sin(t * 2.2)) or 0
	g:fillStyle(P.wood, 1)
	g:fillRect(-90, -16, 16, 3)
	g:fillRect(-88, -13, 2, 13)
	g:fillRect(-78, -13, 2, 13)
	g:fillStyle(0xd8d0c0, 1)
	g:fillRect(-88 + ph, -21, 12, 5)
	g:fillStyle(0xb8b0a0, 1)
	g:fillRect(-89 + ph, -24, 14, 3)
	if s.rg == 1 and t % 20 < 12 then
		g:lineStyle(1, 0xffffff, 0.8)
		for _, sd in { -1, 1 } do
			g:lineBetween(-82 + sd * 9, -26, -82 + sd * 12, -29)
			g:lineBetween(-82 + sd * 10, -21, -82 + sd * 14, -21)
		end
	end
	-- THE CALLER
	if s.k == "call" and s.x then
		local t3 = s.t - CALL.ring - 30
		if t3 >= 0 and t3 < CALL.run then
			killer(g, s.x, 0, s.dir, (t3 % 16 < 8) and "stab" or "walk", 1, t3 * 0.6)
		elseif t3 >= CALL.run and (t3 - CALL.run) / 30 < 1 then
			killer(g, s.x, 0, s.dir, "walk", 1 - (t3 - CALL.run) / 30, t3 * 0.6)
		end
	elseif s.k == "behind" and s.x then
		if s.t <= BEHIND.fade then
			killer(g, s.x, s.y, s.dir, "stand", math.min(1, s.t / BEHIND.fade) * 0.85)
		else
			local t2 = s.t - BEHIND.fade
			if t2 < BEHIND.windup then
				killer(g, s.x, s.y, s.dir, "raise", 1)
			elseif t2 - BEHIND.windup < 12 then
				killer(g, s.x, s.y, s.dir, "stab", 1)
			else
				local k = (t2 - BEHIND.windup - 12) / 24
				if k < 1 then killer(g, s.x, s.y, s.dir, "stand", 1 - k) end
			end
		end
	elseif s.k == "stalk" and s.x then
		if s.sl and s.sl >= 0 then
			killer(g, s.x, 0, s.dir, s.sl < 10 and "raise" or "stab", 1)
		else
			killer(g, s.x, 0, s.dir, "walk", 1, s.t * 0.18)
		end
	end
end

--- The lightning lighting the sky, and the far rain behind the house.
function H.drawSky(g, s, t)
	if s.fl > 0 then
		g:fillStyle(0xdce4ff, ((s.fl % 5 > 1) and 0.55 or 0.2) * s.fl / 14)
		g:fillRect(0, 0, 640, 360)
	end
	g:lineStyle(1, P.rain, 0.25)
	for i = 0, 89 do
		local x, y = ((i * 89 + t * 3.2) % 720) - 40, ((i * 47 + t * 9) % 400) - 20
		g:lineBetween(x, y, x - 3, y + 10)
	end
end

--- Rain in front of everything.
function H.drawScreen(g, s, t)
	g:lineStyle(1, P.rain, 0.4)
	for i = 0, 25 do
		local x, y = ((i * 131 + t * 4.2) % 720) - 40, ((i * 71 + t * 13) % 420) - 30
		g:lineBetween(x, y, x - 4, y + 16)
	end
end

return H
