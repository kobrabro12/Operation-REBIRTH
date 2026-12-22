-- SKY SANCTUM's hazard (port of src/stage/skyStage.js): the LIGHTNING STORM. Every 15-25 s a warning marker
-- flashes over a spot on the island (near a random fighter), then lightning strikes it. (Sim/StageHz runs it.)

local H = {}

local PAL = { white = 0xf0f2f3 }
-- the wait between storms (frames): at least, and up to this much more; the warning; the strike
local STORM = { every = 900, extra = 600, warn = 90, strike = 14 }

function H.new(m)
	return { timer = STORM.every + math.floor(m.rng:NextNumber() * STORM.extra), warn = 0, strike = 0, x = 0, id = 0 }
end

--- The storm's own timer (it isn't a HazardCycle): wait, warn, strike.
function H.ambient(st, m, out)
	if m.countdown > 0 then return end
	if st.strike > 0 then
		st.strike -= 1
		if st.strike >= 8 then
			table.insert(out, { x1 = st.x - 18, x2 = st.x + 18, y1 = -420, y2 = 4, dmg = 14, angle = 80, base = 4.5, growth = 5.5, id = "storm" .. st.id, hazard = true })
		end
		return
	end
	if st.warn > 0 then
		st.warn -= 1
		if st.warn % 30 == 0 then m:event({ k = "sfx", s = "warn" }) end
		if st.warn == 0 then
			st.strike = STORM.strike
			st.id += 1
			m:event({ k = "sfx", s = "thunder" })
			m:event({ k = "shake", a = 10 })
		end
		return
	end
	st.timer -= 1
	if st.timer <= 0 then
		st.timer = STORM.every + math.floor(m.rng:NextNumber() * STORM.extra)
		st.warn = STORM.warn
		-- aim near a random fighter, but stay on the island
		local alive = {}
		for _, f in m.fighters do
			if f.alive then table.insert(alive, f) end
		end
		local tgt = #alive > 0 and alive[math.floor(m.rng:NextNumber() * #alive) + 1].x or 0
		st.x = math.clamp(math.round(tgt + (m.rng:NextNumber() * 80 - 40)), -250, 250)
	end
end

function H.snap(st)
	if st.strike > 0 then return { s = st.strike, x = st.x } end
	if st.warn > 0 then return { w = st.warn, x = st.x } end
	return nil
end

--- (client) the bolt, or the flashing "!" and a dark patch of cloud over the spot.
function H.draw(g, s)
	if s.s then
		local flick = s.s % 4 < 2
		g:fillStyle(flick and PAL.white or 0xfff27a, 1)
		local x = s.x
		for y = -420, -1, 20 do -- jagged bolt
			local nx = s.x + (((y / 20) % 2 == 0) and -6 or 6)
			g:fillRect(math.min(x, nx) - 3, y, math.abs(nx - x) + 8, 22)
			x = nx
		end
		g:fillStyle(0xfff27a, 0.35)
		g:fillRect(s.x - 26, -420, 52, 420)
	elseif s.w then
		if s.w % 16 < 8 then
			g:fillStyle(0xffe14a, 1)
			g:fillRect(s.x - 12, -6, 24, 4)
			g:fillRect(s.x - 2, -30, 4, 14)
			g:fillRect(s.x - 2, -12, 4, 4) -- "!"
		end
		g:fillStyle(0x1a1030, 0.25)
		g:fillRect(s.x - 40, -440, 80, 60)
	end
end

return H
