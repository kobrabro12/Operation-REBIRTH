-- HOPPLE on the players' screens (client only): the web game's drawing code from hoppleBossStage.js / hoppleLost.js,
-- line by line through client/Gfx, from the state Hopple.snapView sends (`bs.v`).
--   drawSky    - the sky, the sun (an eye in the lost build), the clouds with faces, his face rising behind the hills
--                (IT SEES YOU), the hills and trees, the blood rain, lightning and the girl, the posters on the trees
--   drawFront  - everything in the arena over the captured island: shadows and X's, his gore on the grass, the debug
--                grid, HOPPLE himself, his shockwaves / spikes / letters / heads / friends / coins / crawls / blocks,
--                the text box, the save slots, PLAYER 2, the glove, the credits, the ? blocks, the sign, his pixels
--   drawScreen - the tape over everything: the dark, scanlines, the test card, the alert, the tracking band, the OSD and
--                timecode, the fake HUD, big words, the cutscene's box, THE HAUNTING and the jumpscare
-- His PixelPen outline is drawn as an ink silhouette under him; flashes and ghosts reuse the silhouette.

local Draw = {}

local function lerp(a, b, k) return a + (b - a) * k end
local function clamp(v, a, b) return math.max(a, math.min(b, v)) end
--- A colour mixed toward another (k = 0..1).
local function mix(a, b, k)
	local function c(s) return math.round((bit32.rshift(a, s) % 256) * (1 - k) + (bit32.rshift(b, s) % 256) * k) end
	return c(16) * 65536 + c(8) * 256 + c(0)
end
local function easeOut(q) return 1 - (1 - clamp(q, 0, 1)) ^ 3 end
--- The points of an oval turned by `rot` (for ears and the like).
local function oval(cx, cy, rx, ry, rot, n)
	n = n or 18
	local out = {}
	for i = 0, n - 1 do
		local a = i / n * math.pi * 2
		local x, y = math.cos(a) * rx, math.sin(a) * ry
		out[i + 1] = { cx + x * math.cos(rot) - y * math.sin(rot), cy + x * math.sin(rot) + y * math.cos(rot) }
	end
	return out
end

-- his colours, cartoon (`base`) and in the lost build (`lost`)
local COL = {
	base = { fur = 0xf6ecd4, furD = 0xd8c8a0, pink = 0xf4a0b8, overall = 0x3a6ad8, overallD = 0x2a4aa8, button = 0xffd040, shoe = 0xe03030, sole = 0xffffff, glove = 0xffffff, mouth = 0x6a1020, ink = 0x1a1020 },
	lost = { fur = 0xb8ae9c, furD = 0x8a8070, pink = 0x9a4a5a, overall = 0x2a2a4a, overallD = 0x1a1a30, button = 0x8a7a30, shoe = 0x6a1414, sole = 0xa8a098, glove = 0xd0ccc0, mouth = 0x050204, ink = 0x07040a },
}
-- his hand poses, relative to his feet, facing right: front hand x, y, back hand x, y
local POSE = { idle = { 24, -46, -24, -46 }, wave = { 30, -104, -24, -46 }, up = { 26, -112, -26, -112 }, grab = { 56, -62, 44, -58 }, point = { 48, -74, -24, -46 }, crouch = { 26, -34, -26, -34 }, fall = { 34, -96, -34, -96 }, hold = { 30, -108, -30, -108 } }
local BLOOD = { d = 0x3a0306, m = 0x7a0a12, l = 0xb81a22, meat = 0xd85a5a, stuff = 0xe8e0c8, stitch = 0x140808 }
-- THE LOST WORLD: rain drops, the girl's spots on the hills (screen x, y, scale - closer every strike)
local RAIN = 90
local GIRL = { { 96, 246, 0.5 }, { 548, 250, 0.6 }, { 190, 262, 0.78 }, { 452, 276, 0.95 }, { 300, 300, 1.3 } }

-- what the client keeps between frames: the arms' pose, the rain, his pixels when he dies
local S = { hp = { 24, -46, -24, -46 }, rain = nil, pix = nil, pixAt = 0, lastT = -1 }

function Draw.attach(K)
	local C = K.C
	local FLOOR, LEDGE, BOX = C.FLOOR, C.LEDGE, C.BOX
	local BossArt = nil
	local function part(name)
		BossArt = BossArt or require(script.Parent.Parent.Parent.Generated.BossArt)
		return BossArt.hopple and BossArt.hopple.parts[name]
	end
	--- His colours now (cartoon blending into the lost build).
	local function cols(L)
		local o = {}
		for n, a in COL.base do o[n] = mix(a, COL.lost[n], L) end
		return o
	end
	-- the haunting's words: fixed spots, so the screen fills the same creepy way each time
	local wordAt = {}
	do
		local seed = 1994
		local function rnd()
			seed = (seed * 16807) % 2147483647
			return seed / 2147483647
		end
		for i = 1, C.MAX_WORDS do
			wordAt[i] = { x = 20 + rnd() * 600, y = 14 + rnd() * 332, size = 7 + math.floor(rnd() * 3) * 3, flip = rnd() < 0.18, white = rnd() < 0.2, ph = rnd() * 6 }
		end
	end

	--------------------------------------------------------------------------- the sky (screen pixels)
	function K.drawSky(g, bs)
		local v = bs.v
		local L, t = v.lost, v.t
		local bands = { { 0x5ab8ff, 0x1a0206 }, { 0x7ac8ff, 0x34060e }, { 0x9ad6ff, 0x4e0a14 }, { 0xbce4ff, 0x6a1018 }, { 0xdcf2ff, 0x8a1a1a } }
		for i, b in bands do
			g:fillStyle(mix(b[1], b[2], L), 1)
			g:fillRect(0, (i - 1) * 46, 640, 46 + (i == 5 and 200 or 0))
			if i < 5 then
				g:fillStyle(mix(bands[i + 1][1], bands[i + 1][2], L), 1)
				for x = ((i - 1) % 2) * 2, 639, 4 do g:fillRect(x, (i - 1) * 46 + 44, 2, 2) end
			end
		end
		-- the sun: a smiling sun... that is an eye in the lost build
		local sx, sy = 548, 66
		g:fillStyle(mix(0xffe060, 0x2a0204, L), 1)
		g:fillCircle(sx, sy, 30)
		for i = 0, 11 do
			local a = i / 12 * math.pi * 2 + t * 0.004
			g:fillTriangle(sx + math.cos(a) * 32, sy + math.sin(a) * 32, sx + math.cos(a + 0.18) * 32, sy + math.sin(a + 0.18) * 32, sx + math.cos(a + 0.09) * 44, sy + math.sin(a + 0.09) * 44)
		end
		g:fillStyle(mix(0xfff0a0, 0x4a0408, L), 1)
		g:fillCircle(sx, sy, 24)
		if L < 0.5 then
			g:fillStyle(0x3a1a08, 1)
			g:fillRect(sx - 10, sy - 8, 4, 6)
			g:fillRect(sx + 6, sy - 8, 4, 6)
			for i = -10, 10, 2 do g:fillRect(sx + i, sy + 6 + math.round(math.cos(i / 10 * 1.4) * 4), 2, 2) end
		else
			local dx = clamp(v.nx / 50, -6, 6)
			g:fillStyle(0xf0e8d8, 1)
			g:fillEllipse(sx, sy, 40, 24)
			g:fillStyle(0xc01010, 1)
			g:fillCircle(sx + dx, sy, 9)
			g:fillStyle(0x000000, 1)
			g:fillCircle(sx + dx, sy, 4)
		end
		-- clouds with faces (hollow eyes in the lost build)
		for i = 0, 3 do
			local cx = ((i * 190 + t * 0.12 * (i % 2 == 1 and 1 or 0.7)) % 760) - 60
			local cy = 40 + (i % 3) * 30
			g:fillStyle(mix(0xffffff, 0x5a3a3a, L), 1)
			for _, c in { { -18, 4, 12 }, { 0, -2, 16 }, { 18, 4, 12 } } do g:fillCircle(cx + c[1], cy + c[2], c[3]) end
			g:fillRect(cx - 28, cy + 4, 56, 12)
			g:fillStyle(L < 0.5 and 0x5a6a8a or 0x000000, 1)
			if L < 0.5 then
				g:fillRect(cx - 7, cy, 2, 4)
				g:fillRect(cx + 5, cy, 2, 4)
				g:fillRect(cx - 4, cy + 8, 8, 2)
			else
				g:fillEllipse(cx - 6, cy + 2, 6, 9)
				g:fillEllipse(cx + 6, cy + 2, 6, 9)
				g:fillEllipse(cx, cy + 11, 5, 4)
			end
		end
		-- IT SEES YOU: his huge face rising behind the hills
		if v.face then
			local k = easeOut(v.face)
			local cx, cy, r = 320 + math.sin(t * 0.05) * 4, 420 - k * 250, 150 + k * 40
			g:fillStyle(0xb8ae9c, 1)
			g:fillEllipse(cx, cy, r * 2, r * 1.7)
			for _, s in { -1, 1 } do
				g:fillStyle(0x020102, 1)
				g:fillEllipse(cx + s * 58, cy - 30, 54, 78)
				g:fillStyle(0xffffff, 1)
				g:fillRect(cx + s * 58 - 2, cy - 30, 4, 4)
			end
			g:fillStyle(0x050204, 1)
			g:fillEllipse(cx, cy + 70, 230 * k, 70)
			g:fillStyle(0xe0d8c0, 1)
			for i = 0, 13 do
				local x = cx - 105 * k + i * 16 * k
				g:fillTriangle(x - 5, cy + 40, x + 5, cy + 40, x, cy + 56)
			end
			for _, s in { -1, 1 } do
				g:fillStyle(0x8a0a12, 1)
				g:fillRect(cx + s * 58 - 3, cy + 6, 6, 40 + ((t // 4) % 20))
				g:fillRect(cx + s * 100, cy + 76, 8, 30 + ((t // 4) % 16))
			end
			g:fillStyle(0x6a0a10, 1)
			g:fillEllipse(cx - 90, cy - 70, 60, 30)
			g:fillEllipse(cx + 70, cy - 96, 40, 22)
		end
		-- the hills: far striped hills, near hills with trees (bare in the lost build)
		local far, farS, near, nearS = mix(0x6ad86a, 0x2a1a1e, L), mix(0x58c058, 0x221418, L), mix(0x3aa84a, 0x180c10, L), mix(0x2a9038, 0x120808, L)
		for i = 0, 5 do
			local cx, r = i * 130 - 20, 90 + (i % 2) * 30
			g:fillStyle(far, 1)
			g:fillCircle(cx, 260, r)
			g:fillStyle(farS, 1)
			for k = 0, r - 1, 10 do g:fillRect(cx - math.sqrt(r * r - k * k), 260 - k, 4, 2) end
		end
		g:fillStyle(far, 1)
		g:fillRect(0, 250, 640, 110)
		for i = 0, 4 do
			local cx, r = i * 170 + 60, 60 + (i % 2) * 20
			g:fillStyle(near, 1)
			g:fillCircle(cx, 300, r)
			g:fillStyle(nearS, 1)
			g:fillCircle(cx + r * 0.3, 300 + r * 0.2, r * 0.6)
		end
		g:fillStyle(near, 1)
		g:fillRect(0, 300, 640, 60)
		for i = 0, 5 do
			local tx, ty = 40 + i * 112 + (i % 2) * 20, 262 + (i % 3) * 8
			g:fillStyle(mix(0x7a4a2a, 0x1a0a0a, L), 1)
			g:fillRect(tx - 2, ty - 18, 5, 20)
			if L < 0.6 then
				g:fillStyle(mix(0x2a9a3a, 0x2a1a1a, L), 1)
				g:fillCircle(tx, ty - 24, 11)
				g:fillCircle(tx - 7, ty - 18, 8)
				g:fillCircle(tx + 7, ty - 18, 8)
			else
				g:lineStyle(2, 0x1a0a0a, 1)
				g:lineBetween(tx, ty - 16, tx - 9, ty - 30)
				g:lineBetween(tx, ty - 18, tx + 8, ty - 34)
				g:lineBetween(tx + 4, ty - 26, tx + 12, ty - 28)
			end
		end
		-- the lost world: blood rain, lightning, the girl on the hills
		if v.w then
			if not S.rain then
				S.rain = {}
				for i = 1, RAIN do S.rain[i] = { x = math.random() * 700, y = math.random() * 360, v = 6 + math.random() * 4, l = 6 + math.random() * 8 } end
			end
			local steps = S.lastRainT and math.clamp(t - S.lastRainT, 0, 4) or 1
			S.lastRainT = t
			g:lineStyle(1, 0x8a0a12, 0.55)
			for _, r in S.rain do
				for _ = 1, steps do
					r.y += r.v
					r.x -= r.v * 0.25
					if r.y > 360 then r.y, r.x = -10, math.random() * 700 end
				end
				g:lineBetween(r.x, r.y, r.x - r.l * 0.25, r.y + r.l)
			end
			local bolt, boltX, girlI = v.w[1], v.w[2], v.w[3]
			if bolt > 0 then
				local k = bolt / 12
				g:fillStyle(0xffe0e0, 0.35 * k)
				g:fillRect(0, 0, 640, 360)
				local x, y = boltX, 0
				g:lineStyle(2, 0xffffff, k)
				while y < 220 do
					local nx, ny = x + (math.random() - 0.5) * 40, y + 20 + math.random() * 20
					g:lineBetween(x, y, nx, ny)
					x, y = nx, ny
				end
				local G = GIRL[girlI + 1]
				if G then -- her, in the lightning: a little girl with pigtails, standing still
					local gx, gy, s = G[1], G[2], G[3]
					g:fillStyle(0x050203, math.min(1, k * 1.6))
					g:fillCircle(gx, gy - 30 * s, 6 * s)
					g:fillCircle(gx - 7 * s, gy - 27 * s, 3 * s)
					g:fillCircle(gx + 7 * s, gy - 27 * s, 3 * s)
					g:fillTriangle(gx - 9 * s, gy, gx + 9 * s, gy, gx, gy - 24 * s)
					g:fillRect(gx - 3 * s, gy, 2 * s, 7 * s)
					g:fillRect(gx + 1 * s, gy, 2 * s, 7 * s)
				end
			end
			-- the missing posters on the trees
			for _, i in { 1, 3, 5 } do g:image(40 + i * 112 + (i % 2) * 20, 262 + (i % 3) * 8 - 10, part("missing0"), { scale = 0.07 }) end
		else
			S.rain = nil
		end
	end

	--------------------------------------------------------------------------- HOPPLE (the pixel art, as shapes)
	--- One of his life icons: his little head, chomping (o = mouth open).
	local function drawHead(g, x, y, d, o)
		g:fillStyle(0x1a1020, 1)
		g:fillEllipse(x, y, 26, 23)
		for _, s in { -1, 1 } do
			g:fillStyle(0x1a1020, 1)
			g:fillEllipse(x + s * 5, y - 15, 9, 18)
			g:fillStyle(0xf6ecd4, 1)
			g:fillEllipse(x + s * 5, y - 15, 6, 15)
		end
		g:fillStyle(0xf6ecd4, 1)
		g:fillEllipse(x, y, 23, 20)
		g:fillStyle(0x020102, 1)
		g:fillEllipse(x - 4 + d, y - 3, 5, 7)
		g:fillEllipse(x + 4 + d, y - 3, 5, 7)
		g:fillStyle(0x5a0a14, 1)
		g:fillEllipse(x + d * 2, y + 5, 12, o == 1 and 8 or 3)
		if o == 1 then
			g:fillStyle(0xffffff, 1)
			for i = -2, 2 do g:fillTriangle(x + d * 2 + i * 2.4 - 1, y + 2, x + d * 2 + i * 2.4 + 1, y + 2, x + d * 2 + i * 2.4, y + 4) end
		end
	end

	--- HOPPLE: feet, overalls, arms, the big head with its ears, his eyes and his smile, then his gore. `pass` = nil for
	--- the real thing, or { col, a, grow, dx } for a one-colour silhouette (his ink outline, a hit flash, a tape ghost).
	local function drawHopple(g, v, pass)
		local e = v.e
		local x0, y0, d, sq = e[1] + (pass and pass.dx or 0), e[2], e[3], clamp(e[4], -0.6, 1)
		local arms, eyes, grin, tilt, tear, headDown = e[5], e[6], e[7], e[8], e[11], e[12]
		local Cc = cols(v.lost)
		local t = v.t
		local sx, sy, rot = 1 + sq * 0.18, 1 - sq * 0.2, tilt
		local grow = pass and pass.grow or 0
		local function T(px, py)
			local ux, uy = px * sx * d, py * sy
			return x0 + ux * math.cos(rot) - uy * math.sin(rot), y0 + ux * math.sin(rot) + uy * math.cos(rot)
		end
		-- (a silhouette part: drawn in the pass's colour, grown by `grow`; a detail: only in the real pass)
		local function fill(c, sil)
			if pass then
				if not sil then return false end
				g:fillStyle(pass.col, pass.a)
			else
				g:fillStyle(c, 1)
			end
			return true
		end
		local function ell(x, y, w, h, c, sil)
			if fill(c, sil) then g:fillEllipse(x, y, w + grow, h + grow) end
		end
		local function circ(x, y, r, c, sil)
			if fill(c, sil) then g:fillCircle(x, y, r + grow / 2) end
		end
		local function rect(x, y, w, h, c, sil)
			if fill(c, sil) then g:fillRect(x - grow / 2, y - grow / 2, w + grow, h + grow) end
		end
		local function line(x1, y1, x2, y2, w, c, sil)
			if pass and not sil then return end
			g:lineStyle(w + grow, pass and pass.col or c, pass and pass.a or 1)
			g:lineBetween(x1, y1, x2, y2)
		end
		local function poly(pts, c, sil)
			if fill(c, sil) then g:fillPoints(pts) end
		end
		local function tri(x1, y1, x2, y2, x3, y3, c)
			if fill(c, false) then g:fillTriangle(x1, y1, x2, y2, x3, y3) end
		end
		local hp = S.hp
		local bob = math.sin(t * 0.12) * 1.5 + headDown * 12
		-- ears (behind the head): long, the left one torn and flopped in the lost build
		local hx, hy = T(0, -90 + bob)
		for _, s in { -1, 1 } do
			local torn = s < 0 and tear > 0.5
			local sw = math.sin(t * 0.08 + s) * 2
			local bx, by = T(s * 13, -112 + bob)
			local tx, ty
			if torn then tx, ty = T(s * 13 - 28, -104 + bob + sw) else tx, ty = T(s * 22 + sw, -158 + bob) end
			local a2, len = math.atan2(ty - by, tx - bx), math.sqrt((tx - bx) ^ 2 + (ty - by) ^ 2)
			local cx, cy = (bx + tx) / 2, (by + ty) / 2
			poly(oval(cx, cy, len / 2 + 3 + grow / 2, 10 + grow / 2, a2), Cc.fur, true)
			poly(oval(cx, cy, len / 2 - 4, 4.5, a2), Cc.pink, false)
			if torn then circ(tx, ty, 3, Cc.mouth, false) end
		end
		-- the back arm
		local shx, shy = T(-18, -64)
		local hbx, hby = T(hp[3], hp[4])
		line(shx, shy, hbx, hby, 9, Cc.furD, true)
		circ(hbx, hby, 6.5, Cc.glove, true)
		-- feet and legs
		for _, s in { -1, 1 } do
			local fx, fy = T(s * 14 + 4, -5)
			local kx, ky = T(s * 11, -22)
			rect(kx - 6, ky - 6, 12, 16, Cc.fur, true)
			ell(fx + 5 * d, fy, 30 * sx, 13, Cc.shoe, true)
			rect(fx - 9 + 5 * d, fy + 3, 18, 3, Cc.sole, false)
		end
		-- body: overalls over a cream belly
		local bx, by = T(0, -42)
		ell(bx, by - 6, 54 * sx, 52 * sy, Cc.fur, true)
		ell(bx, by + 6, 54 * sx, 36 * sy, Cc.overall, true)
		rect(bx - 16, by - 22, 32, 26, Cc.overall, false)
		rect(bx - 16, by - 22, 32, 3, Cc.overallD, false)
		for _, s in { -1, 1 } do
			local stx, sty = T(s * 11, -66)
			line(stx, sty, bx + s * 12, by - 20, 5, Cc.overall, false)
			circ(bx + s * 12, by - 18, 3, Cc.button, false)
		end
		rect(bx - 8, by - 12, 16, 10, Cc.overallD, false)
		-- the front arm
		local fsx, fsy = T(18, -64)
		local hfx, hfy = T(hp[1], hp[2])
		line(fsx, fsy, hfx, hfy, 9, Cc.fur, true)
		circ(hfx, hfy, 7.5, Cc.glove, true)
		if arms == "point" or arms == "grab" then ell(hfx + d * 8, hfy, 12, 6, Cc.glove, true) end
		-- the head
		ell(hx, hy, 68, 58, Cc.fur, true)
		if pass then return end
		ell(hx - d * 24, hy + 4, 14, 30, Cc.furD)
		ell(hx + d * 10, hy + 12, 38, 24, 0xfffaf0) -- muzzle
		circ(hx + d * 26, hy + 6, 5, Cc.pink) -- cheeks
		circ(hx - d * 6, hy + 6, 4, Cc.pink)
		-- eyes: big cartoon eyes looking at you - or (in the lost build, and for a frame now and then) black holes
		local voidEyes = eyes > 0.5 or v.bk > 0
		local look = clamp((v.nx - e[1]) / 120, -1, 1)
		for _, E2 in { { 2, -6 }, { 20, -6 } } do
			local px, py = T(E2[1], -90 + E2[2] + bob)
			if not voidEyes then
				ell(px, py, 13, 19, 0xffffff)
				ell(px + look * 2.5, py + 2, 7, 11, 0x101018)
				rect(math.round(px + look * 2.5) - 2, math.round(py) - 2, 2, 2, 0xffffff)
			else
				ell(px, py + 1, 15, 21, 0x020102)
				if t % 90 > 3 then rect(math.round(px + look * 2), math.round(py + 1), 2, 2, 0xffffff) end
				if v.lost >= 1 then rect(math.round(px) - 1, math.round(py) + 8, 3, 8 + ((t // 8) + E2[1]) % 5, 0x020102) end
			end
		end
		-- the nose and the smile: a buck-toothed grin... that splits wider and wider
		local nx, ny = T(12, -82 + bob)
		tri(nx - 4, ny - 2, nx + 4, ny - 2, nx, ny + 3, Cc.pink)
		local mx0, my = T(10, -73 + bob)
		local mouth
		if grin < 0.15 then
			g:lineStyle(2, Cc.mouth, 1)
			local px, py
			for i = 0, 6 do -- (an arc)
				local a = 0.3 + (math.pi - 0.6) * i / 6
				local qx, qy = mx0 + math.cos(a) * 9, my - 4 + math.sin(a) * 9
				if px then g:lineBetween(px, py, qx, qy) end
				px, py = qx, qy
			end
			rect(mx0 - 4, my + 3, 8, 5, 0xffffff)
			rect(mx0, my + 3, 1, 5, Cc.mouth)
			mouth = { x = mx0, y = my, w = 10 }
		else
			local w, h, mx = 18 + grin * 34, 8 + grin * 12, mx0 - d * grin * 4
			ell(mx, my + 2, w, h, Cc.mouth)
			local tc = mix(0xffffff, 0xe0d8c0, v.lost)
			local N = math.round(6 + grin * 8)
			for i = 0, N - 1 do
				local tx2 = mx - w / 2 + 3 + i * (w - 6) / (N - 1)
				tri(tx2 - 2, my + 2 - h / 2 + 1, tx2 + 2, my + 2 - h / 2 + 1, tx2, my + 2 - h / 2 + 5, tc)
				tri(tx2 - 2, my + 2 + h / 2 - 1, tx2 + 2, my + 2 + h / 2 - 1, tx2, my + 2 + h / 2 - 5, tc)
			end
			mouth = { x = mx, y = my, w = w }
		end
		-- HIS GORE (the lost build): matted blood, blood from his grin and eyes, the torn ear's stump, the stitched rip,
		-- red-soaked gloves, splashes on his shoes
		if v.gore > 0 then
			local bob2 = math.sin(t * 0.12) * 1.5
			for _, q in { { -16, -104, 12, 8 }, { 22, -96, 8, 6 }, { -24, -86, 7, 10 }, { 6, -112, 9, 5 } } do
				local px, py = T(q[1], q[2] + bob2)
				ell(px, py, q[3], q[4], BLOOD.m)
				ell(px + 1, py + 1, q[3] * 0.5, q[4] * 0.5, BLOOD.d)
			end
			for _, s in { -1, 1 } do
				local x0b = mouth.x + s * mouth.w * 0.42
				local len = 14 + ((t // 8) + (s > 0 and 3 or 0)) % 9
				line(x0b, mouth.y + 3, x0b + s, mouth.y + 3 + len, 3, BLOOD.l)
				circ(x0b + s, mouth.y + 4 + len, 2.2, BLOOD.l)
			end
			local chx, chy = T(10, -64)
			ell(chx, chy, 20, 10, BLOOD.m)
			for _, q in { { 2, -96 }, { 20, -96 } } do
				local px, py = T(q[1], q[2] + 9 + bob2)
				local l = 10 + ((t // 8) + q[1]) % 10
				line(px, py, px, py + l, 2, BLOOD.l)
				circ(px, py + l, 1.6, BLOOD.l)
			end
			local stx, sty = T(-13, -112 + bob2)
			circ(stx, sty, 6, BLOOD.meat)
			circ(stx, sty, 3.5, BLOOD.m)
			circ(stx - 4 * d, sty - 3, 2, BLOOD.stuff)
			local b0x, b0y = T(-16, -38)
			local b1x, b1y = T(18, -30)
			local mdx, mdy = T(1, -34)
			poly({ { b0x, b0y }, { mdx, mdy - 5 }, { b1x, b1y }, { mdx, mdy + 5 } }, BLOOD.d)
			ell(mdx, mdy, 18, 4, BLOOD.m)
			for _, k in { -0.3, 0.1, 0.45 } do circ(lerp(b0x, b1x, k + 0.3), lerp(b0y, b1y, k + 0.3) - 1, 2.5, BLOOD.stuff) end
			for i = 0, 4 do
				local k = (i + 0.5) / 5
				local x, y = lerp(b0x, b1x, k), lerp(b0y, b1y, k)
				line(x - 3, y - 4, x + 3, y + 4, 1, BLOOD.stitch)
				line(x + 3, y - 4, x - 3, y + 4, 1, BLOOD.stitch)
			end
			for i = 0, 2 do
				local x = lerp(b0x, b1x, 0.25 + i * 0.25)
				local l = 8 + ((t // 8) + i * 5) % 12
				line(x, mdy + 3, x, mdy + 3 + l, 2, BLOOD.l)
			end
			for _, q in { { hp[1], hp[2], 7.5 }, { hp[3], hp[4], 6.5 } } do
				local px, py = T(q[1], q[2])
				ell(px, py + q[3] * 0.35, q[3] * 1.8, q[3], BLOOD.m)
			end
			for _, s in { -1, 1 } do
				local fx, fy = T(s * 14 + 6, -7)
				circ(fx, fy, 2.5, BLOOD.m)
			end
		end
	end

	--- One friend: a bear, a duck or a cat with a big cartoon grin - gored and black-eyed in the lost build.
	local function drawPal(g, x, y, vx, type_, L, t)
		local d = vx < 0 and -1 or 1
		local col = ({ 0xb8742a, 0xffd23a, 0xa8a8b8 })[type_ + 1]
		g:fillStyle(0x140a0a, 1)
		g:fillEllipse(x, y + 2, 26, 26)
		if type_ == 0 then
			for _, e in { -1, 1 } do
				g:fillStyle(0x140a0a, 1)
				g:fillCircle(x + e * 9, y - 9, 6)
				g:fillStyle(col, 1)
				g:fillCircle(x + e * 9, y - 9, 4.5)
			end
		end
		if type_ == 2 then
			for _, e in { -1, 1 } do
				g:fillStyle(0x140a0a, 1)
				g:fillTriangle(x + e * 4, y - 8, x + e * 12, y - 8, x + e * 10, y - 18)
				g:fillStyle(col, 1)
				g:fillTriangle(x + e * 5, y - 9, x + e * 11, y - 9, x + e * 9.5, y - 16)
			end
		end
		g:fillStyle(col, 1)
		g:fillEllipse(x, y + 2, 23, 23)
		if type_ == 1 then
			g:fillStyle(0xff8a1a, 1)
			g:fillEllipse(x + d * 9, y + 4, 10, 5)
		end
		for _, e in { -1, 1 } do
			local ex = x + d * 2 + e * 5
			if L then
				g:fillStyle(0x020102, 1)
				g:fillEllipse(ex, y - 1, 5, 7)
				g:fillStyle(0xb81a22, 1)
				g:fillRect(ex - 0.5, y + 3, 1, 4 + ((t // 8) + e) % 4)
			else
				g:fillStyle(0xffffff, 1)
				g:fillEllipse(ex, y - 1, 5, 7)
				g:fillStyle(0x101018, 1)
				g:fillCircle(ex + d, y, 1.6)
			end
		end
		g:fillStyle(L and 0x3a0306 or 0x6a1020, 1)
		g:fillEllipse(x + d * 2, y + 7, L and 13 or 8, L and 5 or 3)
		if L then
			g:fillStyle(0xffffff, 1)
			for i = -2, 2 do g:fillTriangle(x + d * 2 + i * 2.4 - 1, y + 5, x + d * 2 + i * 2.4 + 1, y + 5, x + d * 2 + i * 2.4, y + 7) end
			g:fillStyle(0x7a0a12, 1)
			g:fillEllipse(x - 5, y + 6, 6, 3)
		end
	end
	--- The ? blocks (one row of five), in the build's state, bleeding in the lost build.
	local function drawLedge(g, s, y, L, t)
		local ink = 0x1a0a08
		for i = 0, 4 do
			local x, q = (s < 0 and -LEDGE.x2 or LEDGE.x1) + i * 16, i == 2
			g:fillStyle(ink, 1)
			g:fillRect(x, y, 16, 16)
			g:fillStyle(q and mix(0xffc030, 0x5a4a3a, L) or mix(0xc86030, 0x4a2020, L), 1)
			g:fillRect(x + 1, y + 1, 14, 14)
			if q then
				g:fillStyle(mix(0xffffff, 0xff2a2a, L), 1)
				g:fillRect(x + 6, y + 4, 4, 2)
				g:fillRect(x + 9, y + 5, 2, 3)
				g:fillRect(x + 7, y + 8, 2, 2)
				g:fillRect(x + 7, y + 11, 2, 2)
			else
				g:fillStyle(mix(0x8a3a1a, 0x2a1010, L), 1)
				g:fillRect(x + 1, y + 7, 14, 1)
				g:fillRect(x + 7, y + 1, 1, 6)
				g:fillRect(x + 4, y + 8, 1, 7)
				g:fillRect(x + 11, y + 8, 1, 7)
			end
		end
	end
	--- His pixels when he falls apart (GAME OVER): little squares of his colours, scattered and bouncing.
	local function makePixels(v)
		local e = v.e
		local Cc = cols(v.lost)
		local pix = {}
		for y = -160, 0, 4 do
			for x = -40, 40, 4 do
				local c = nil
				local hx, hy = x / 34, (y + 90) / 29
				if hx * hx + hy * hy <= 1 then c = Cc.fur end
				local bx, by = x / 27, (y + 42) / 26
				if not c and bx * bx + by * by <= 1 then c = (y > -48) and Cc.overall or Cc.fur end
				if not c and y > -12 and math.abs(x) < 24 then c = Cc.shoe end
				if not c and y < -110 and (math.abs(x - 17) < 6 or math.abs(x + 17) < 6) then c = Cc.fur end
				if c then table.insert(pix, { x = e[1] + x * e[3], y = e[2] + y, c = c, vx = (math.random() - 0.5) * 2.5, vy = -math.random() * 3, d = math.random() * 30 }) end
			end
		end
		return pix
	end

	--------------------------------------------------------------------------- the arena (world)
	function K.drawFront(g, bs)
		local v = bs.v
		local t, L, lostOn = v.t, v.lost, v.lost >= 1
		local e = v.e
		-- (the client follows the arms' pose)
		if t < S.lastT then S.hp, S.pix = { 24, -46, -24, -46 }, nil end
		local want = POSE[e[5]] or POSE.idle
		for i = 1, 4 do S.hp[i] = lerp(S.hp[i], want[i], 0.25) end
		if e[5] == "wave" then
			S.hp[2] = want[2] + math.sin(t * 0.35) * 8
			S.hp[1] = want[1] + math.sin(t * 0.35) * 6
		end
		S.lastT = t
		-- on the ground: his blood stains, the drips falling, the ? blocks' bleeding
		for _, s in v.sn or {} do
			g:fillStyle(0x5a0408, math.min(0.85, s[3] / 120))
			g:fillEllipse(s[1], 0, s[2] * 2.4, s[2] * 0.7)
		end
		g:fillStyle(0x9a0a12, 1)
		for _, p in v.dr or {} do g:fillRect(p[1] - 1, p[2] - 2, 2, 4) end
		if lostOn then
			for i = 1, 2 do
				local ly = v.ly[i]
				local x1 = i == 1 and -LEDGE.x2 or LEDGE.x1
				for k = 0, 2 do
					local x, l = x1 + 12 + k * 26, 4 + ((t // 4) + k * 7) % 14
					g:fillRect(x, ly + 16, 2, l)
				end
			end
		end
		-- the save slots
		if v.sv then
			local labels, glitch, warn, erase = v.sv[1], v.sv[2], v.sv[3] == 1, v.sv[4]
			for i, x in C.SAVE.xs do
				local lab = labels[i]
				local empty = lab == "EMPTY"
				local x0 = x - C.SAVE.w / 2
				local j = glitch == 1 and (math.random() - 0.5) * 8 or 0
				g:fillStyle(0x0a0a3a, 0.8)
				g:fillRect(x0 + j, -46, C.SAVE.w, 40)
				g:lineStyle(2, (warn and not empty and t % 8 < 4) and 0xff2a2a or 0xffffff, 1)
				g:strokeRect(x0 + 2 + j, -44, C.SAVE.w - 4, 36)
				g:fillStyle(empty and 0x2a6aff or 0xb01010, 0.18)
				g:fillRect(x0, -2, C.SAVE.w, 4)
				if warn and not empty then
					g:fillStyle(0xff1a1a, 0.12 + 0.08 * math.sin(t * 0.6))
					g:fillRect(x0, -210, C.SAVE.w, 210)
				end
				if erase > 0 and not empty then
					for _ = 1, 40 do
						g:fillStyle(math.random() < 0.5 and 0xffffff or 0x7a7a7a, 0.8)
						g:fillRect(x0 + math.random() * C.SAVE.w, -math.random() * 210, 2 + math.random() * 10, 1 + math.random() * 2)
					end
				end
				g:text(x + j, -26, "FILE " .. i .. "\n" .. ((glitch == 1 and math.random() < 0.4) and "?????" or lab), { size = 8, color = empty and 0x7ab8ff or (lab == "YOU" and 0xff3a3a or 0xffffff) })
			end
		end
		-- the shadows and the red X's
		for _, m in v.mk or {} do
			if m[1] == "shadow" then
				g:fillStyle(0x000000, 0.45)
				g:fillEllipse(m[2], 0, m[3] * 2.4, m[3] * 0.6)
				if m[4] == 1 then
					g:lineStyle(2, 0xff2a2a, t % 6 < 3 and 1 or 0.4)
					g:strokeEllipse(m[2], 0, m[3] * 2.6, m[3] * 0.8)
				end
			end
		end
		-- the debug grid, and the warning columns for its blocks
		if v.grid then
			g:lineStyle(1, 0x3aff6a, 0.35)
			for x = -320, 320, C.DEBUG.cell do g:lineBetween(x, -360, x, 0) end
			for y = 0, -360, -C.DEBUG.cell do g:lineBetween(FLOOR.x1 - 60, y, FLOOR.x2 + 60, y) end
			if e[9] == 0 then
				g:lineStyle(1, 0xff3a3a, 0.9)
				for _, r in K.hurt({ e = { x = e[1], y = e[2], hide = false } }) do g:strokeRect(r.x1, r.y1, r.x2 - r.x1, r.y2 - r.y1) end
			end
		end
		for _, b in v.bl or {} do
			if b[3] == "warn" then
				g:fillStyle(0x3aff6a, t % 8 < 4 and 0.35 or 0.15)
				g:fillRect(b[1] - C.DEBUG.cell / 2, -360, C.DEBUG.cell, 360)
			end
		end
		-- HOPPLE: his ink outline, the tape's colour ghosts, himself, a white flash when he's hit
		if e[9] == 0 then
			local ink = cols(L).ink
			drawHopple(g, v, { col = ink, a = 1, grow = 3, dx = 0 })
			drawHopple(g, v, nil)
			if bs.fl == 1 then drawHopple(g, v, { col = 0xffffff, a = 1, grow = 0, dx = 0 }) end
			if e[10] > 0.08 then
				drawHopple(g, v, { col = 0xff2040, a = 0.35 * e[10], grow = 0, dx = -3 * e[10] + (math.random() - 0.5) * 2 })
				drawHopple(g, v, { col = 0x20c0ff, a = 0.35 * e[10], grow = 0, dx = 3 * e[10] + (math.random() - 0.5) * 2 })
			end
		end
		-- the credits
		for _, r in v.rw or {} do
			local text, ry, gx, safe = r[1], r[2], r[3], r[4] == 1
			if ry <= 80 and ry >= -400 then
				if not safe then
					g:fillStyle(0xffffff, 0.9)
					g:fillRect(FLOOR.x1 - 60, ry - 3, gx - FLOOR.x1 + 60, 4)
					g:fillRect(gx + C.CREDITS.gap, ry - 3, FLOOR.x2 + 60 - gx - C.CREDITS.gap, 4)
					g:lineStyle(1, 0xff3a3a, 0.6)
					g:strokeRect(gx, ry - 6, C.CREDITS.gap, 10)
				end
				local left = gx - FLOOR.x1 > FLOOR.x2 - gx - C.CREDITS.gap
				local cx = safe and 0 or (left and (FLOOR.x1 + gx) / 2 or (gx + C.CREDITS.gap + FLOOR.x2) / 2)
				g:text(cx, ry - 10, text, { size = 8, color = safe and 0xff4a4a or 0xffffff })
			end
		end
		-- PLAYER 2: a child-sized black rabbit with two white pinprick eyes and a P2 tag
		if v.p2 then
			local x, y, hp, hurt = v.p2[1], v.p2[2], v.p2[3], v.p2[4]
			local fl, k = hurt > 0 and t % 4 < 2, (t // 4) % 2
			g:fillStyle(0xff1a1a, 0.25)
			g:fillEllipse(x, y - 22, 40, 56)
			g:fillStyle(fl and 0xffffff or 0x020102, 1)
			g:fillEllipse(x - 5, y - 52, 7, 20)
			g:fillEllipse(x + 5, y - 54, 7, 22)
			g:fillCircle(x, y - 34, 11)
			g:fillEllipse(x, y - 14, 20, 24)
			g:fillRect(x - 7, y - 4, 5, 4 + k)
			g:fillRect(x + 2, y - 4, 5, 4 + (1 - k))
			g:fillStyle(0xffffff, 1)
			g:fillRect(x - 5, y - 36, 2, 2)
			g:fillRect(x + 3, y - 36, 2, 2)
			g:fillStyle(0x8a0a12, 1)
			g:fillRect(x - 2, y - 30, 5, 2)
			g:fillStyle(0xff3a3a, 1)
			for i = 0, hp - 1 do g:fillRect(x - 8 + i * 6, y - 74, 4, 3) end
			g:text(x, y - 66, "P2", { size = 7, color = 0xff3a3a })
		end
		-- CONTINUE?'s glove: its shadow on the floor and the giant white glove, soaked red at the fingertips
		if v.hd then
			local x, y, st = v.hd[1], v.hd[2], v.hd[3]
			local k = clamp(1 - (-y) / 380, 0.2, 1)
			local W = C.CONT.w
			g:fillStyle(0x000000, 0.35 + 0.3 * k)
			g:fillEllipse(x, 0, W * (0.6 + 0.6 * k), 12)
			if st == "lock" then
				g:lineStyle(2, 0xff2a2a, t % 6 < 3 and 1 or 0.4)
				g:strokeEllipse(x, 0, W * 1.3, 16)
			end
			g:fillStyle(0x1a1020, 1)
			g:fillEllipse(x, y - 34, W + 8, 62)
			for i = 0, 3 do
				local fx = x - 30 + i * 20
				g:fillStyle(0x1a1020, 1)
				g:fillEllipse(fx, y - 6, 20, 34)
				g:fillStyle(0xf4f0e8, 1)
				g:fillEllipse(fx, y - 7, 16, 30)
				g:fillStyle(0x8a0a12, 1)
				g:fillEllipse(fx, y + 2, 14, 10)
			end
			g:fillStyle(0xf4f0e8, 1)
			g:fillEllipse(x, y - 34, W, 56)
			g:fillStyle(0x1a1020, 1)
			g:fillRect(x - 3, y - 54, 2, 22)
			g:fillRect(x + 12, y - 52, 2, 18)
			g:fillRect(x - 18, y - 52, 2, 18)
			g:fillStyle(0x7a0a12, 1)
			g:fillEllipse(x + 18, y - 26, 24, 14)
			g:fillEllipse(x - 22, y - 40, 14, 10)
			g:fillStyle(0xd8d0c0, 1)
			g:fillRect(x - W / 2 + 4, y - 80, W - 8, 18)
			g:fillStyle(0x1a1020, 1)
			g:fillRect(x - W / 2 + 4, y - 80, W - 8, 2)
			g:fillStyle(0x9a0a12, 1)
			for i = 0, 2 do g:fillRect(x - 20 + i * 20, y + 8, 2, 6 + ((t // 4) + i * 4) % 14) end
		end
		-- the red X's (PLEASE STAND BY)
		for _, m in v.mk or {} do
			if m[1] == "x" then
				g:lineStyle(5, 0xff1a1a, t % 10 < 6 and 1 or 0.5)
				g:lineBetween(m[2] - 14, -26, m[2] + 14, -2)
				g:lineBetween(m[2] + 14, -26, m[2] - 14, -2)
			end
		end
		-- shockwaves
		for _, w in v.wv or {} do
			g:fillStyle(0xffffff, 0.8)
			g:fillTriangle(w[1] - 10, 0, w[1] + 10, 0, w[1] + w[2] * 4, -18)
			g:fillStyle(0x7ad8ff, 0.7)
			g:fillTriangle(w[1] - 6, 0, w[1] + 6, 0, w[1] + w[2] * 3, -11)
		end
		-- the spikes
		for _, sp in v.sk or {} do
			local h = C.STANDBY.spikeH * sp[2]
			for i = -2, 2 do
				local x, hh = sp[1] + i * 9, h * (1 - math.abs(i) * 0.18)
				g:fillStyle(0x0a0408, 1)
				g:fillTriangle(x - 6, 2, x + 6, 2, x, -hh)
				g:fillStyle(0x8a1020, 1)
				g:fillTriangle(x - 2, 0, x + 2, 0, x, -hh + 8)
			end
		end
		-- letters, life heads, friends
		for _, s in v.sh or {} do
			local k, x, y, vx, vy = s[1], s[2], s[3], s[4], s[5]
			if k == "letter" then
				g:lineStyle(1, 0xffffff, 0.25)
				g:lineBetween(x, y, x - vx * 3, y - vy * 3)
				g:text(x, y, s[6], { size = 8, color = lostOn and 0xff3a3a or 0xffffff, strokeW = 3 })
			elseif k == "pal" then
				drawPal(g, x, y, vx, s[6], lostOn, t)
			else
				drawHead(g, x, y, vx < 0 and -1 or 1, (t // 5) % 2)
			end
		end
		-- coins (red, dripping, when they're his)
		for _, c in v.co or {} do
			local x, y, spin, deco, landed = c[1], c[2], c[3], c[4] == 1, c[5] == 1
			local w = math.abs(math.cos(spin)) * 7 + 1
			local red = not deco or lostOn
			if not deco and not landed then
				g:fillStyle(0x000000, 0.3)
				g:fillEllipse(x, 0, 14, 4)
			end
			g:fillStyle(0x2a0404, 1)
			g:fillEllipse(x, y, w * 2 + 2, 16)
			g:fillStyle(red and 0xd01a1a or 0xffd040, 1)
			g:fillEllipse(x, y, w * 2, 14)
			g:fillStyle(red and 0xff6a5a or 0xfff0a0, 1)
			g:fillRect(x - 1, y - 4, 2, 8)
			if red and not deco then
				g:fillStyle(0x9a0a0a, 1)
				g:fillRect(x - 1, y + 7, 2, 4 + (t + math.floor(x)) % 6)
				if landed then
					g:fillStyle(0x6a0606, 0.8)
					g:fillEllipse(x, 0, 20, 4)
				end
			end
		end
		-- EMERGENCY BROADCAST's crawls
		for _, c in v.cr or {} do
			local band, x, w = c[1], c[2], c[3]
			local y = ({ lo = -14, hi = -118, hi2 = -127 })[band]
			local hgt = band == "lo" and 32 or 40
			g:fillStyle(0x000000, 0.9)
			g:fillRect(x, y - hgt / 2, w, hgt)
			g:fillStyle(0xd01010, 1)
			g:fillRect(x, y - hgt / 2, w, 3)
			g:fillRect(x, y + hgt / 2 - 3, w, 3)
			g:text(x + w / 2, y, "DO NOT CONTINUE PLAYING", { size = 9, color = t % 16 < 10 and 0xffffff or 0xff6a6a, stroke = false })
		end
		-- DEBUG MODE's SOLID blocks
		for _, b in v.bl or {} do
			if b[3] ~= "warn" then
				local x, y, Cl = b[1], b[2], C.DEBUG.cell
				g:fillStyle(0x0a2a12, 1)
				g:fillRect(x - Cl / 2, y, Cl, Cl)
				g:lineStyle(2, 0x3aff6a, 1)
				g:strokeRect(x - Cl / 2 + 1, y + 1, Cl - 2, Cl - 2)
				g:lineBetween(x - Cl / 2, y, x + Cl / 2, y + Cl)
				g:lineBetween(x + Cl / 2, y, x - Cl / 2, y + Cl)
				g:text(x, y - 5, "SOLID", { size = 5, color = 0x7aff8a, stroke = false })
			end
		end
		-- the text box (an RPG dialogue box with his portrait; a cutscene's box is on the screen instead)
		if v.box and v.box[8] == 0 then
			local X = v.box
			local a = 1 - X[5]
			local bx = X[1] - BOX.w / 2 + (X[6] > 0 and (math.random() - 0.5) * 4 or 0)
			local by = X[2]
			local red = X[7] == 1 or lostOn
			g:fillStyle(0x0a0a3a, 0.95 * a)
			g:fillRect(bx, by, BOX.w, BOX.h)
			g:lineStyle(3, 0xffffff, a)
			g:strokeRect(bx + 2, by + 2, BOX.w - 4, BOX.h - 4)
			g:lineStyle(1, 0x6a8aff, a)
			g:strokeRect(bx + 5, by + 5, BOX.w - 10, BOX.h - 10)
			g:fillStyle(0xf6ecd4, a)
			g:fillRect(bx + 10, by + 10, 36, 36)
			g:fillStyle(0xf4a0b8, a)
			g:fillRect(bx + 14, by + 10, 6, 10)
			g:fillRect(bx + 36, by + 10, 6, 10)
			g:fillStyle(red and 0x000000 or 0x101018, a)
			g:fillRect(bx + 18, by + 22, 5, 8)
			g:fillRect(bx + 32, by + 22, 5, 8)
			g:fillStyle(red and 0x6a0a14 or 0x6a1020, a)
			g:fillRect(bx + 18, by + 36, red and 20 or 12, 3)
			if t % 30 < 20 and X[3] >= #X[4] then
				g:fillStyle(0xffffff, a)
				g:fillTriangle(bx + BOX.w - 18, by + BOX.h - 14, bx + BOX.w - 10, by + BOX.h - 14, bx + BOX.w - 14, by + BOX.h - 9)
			end
			g:text(bx + 54 + 80, by + 24, "HOPPLE:\n" .. string.sub(X[4], 1, X[3]), { size = 8, color = red and 0xff4a4a or 0xffffff, alpha = a, stroke = false })
		end
		-- the arena's hazards
		if v.st then
			local x, ht = v.st[1], v.st[2]
			local on = ht >= C.STATIC.warn
			local W = C.STATIC.w
			for _ = 1, on and 60 or 18 do
				g:fillStyle(math.random() < 0.5 and 0xffffff or 0x8a8a8a, on and 0.9 or 0.35)
				g:fillRect(x - W / 2 + math.random() * W, -math.random() * 260, 2 + math.random() * 4, 1 + math.random() * 2)
			end
			if on then
				g:fillStyle(0xffffff, 0.25)
				g:fillRect(x - W / 2, -260, W, 262)
			end
		end
		if v.tk and v.tk[2] >= C.TRACK.warn then
			local x, H = v.tk[1], C.TRACK.h
			for i = 0, 7 do
				g:fillStyle(i % 2 == 1 and 0xffffff or 0x40e0ff, 0.6)
				g:fillRect(x - 24 + math.random() * 6, -H + i * 2.3, 48, 1)
			end
			g:fillStyle(0xff2a6a, 0.3)
			g:fillRect(x - 26, -H, 52, H)
		end
		-- his death's pixels (the client scatters them from where he stood)
		if v.dy >= C.DIE.pixels then
			if not S.pix then
				S.pix, S.pixAt = makePixels(v), C.DIE.pixels
			end
			local steps = math.clamp(v.dy - S.pixAt, 0, 6)
			S.pixAt = v.dy
			for _, p in S.pix do
				for _ = 1, steps do
					if p.d > 0 then
						p.d -= 1
					else
						p.vy += 0.25
						p.x += p.vx
						p.y += p.vy
						if p.y > -2 then
							p.y = -2
							p.vy *= -0.3
							p.vx *= 0.8
						end
					end
				end
				g:fillStyle(p.c, 1)
				g:fillRect(p.x, p.y, 4, 4)
			end
		elseif v.dy == 0 then
			S.pix = nil
		end
		-- the ? blocks (they bob in the lost build) and the sign's word / poster
		drawLedge(g, -1, v.ly[1], L, t)
		drawLedge(g, 1, v.ly[2], L, t)
		if lostOn then
			g:image(-233, -40, part("missing0"), { scale = 0.1 })
		else
			g:text(-233, -40, "START", { size = 5, color = 0x3a2a10, stroke = false })
		end
	end

	--------------------------------------------------------------------------- the tape (the whole screen)
	--- Text with some of its letters wrong (k = how much).
	local function garble(s, k)
		local out = {}
		for i = 1, #s do
			local c = string.sub(s, i, i)
			if c ~= " " and math.random() < k * 0.6 then
				local n = math.random(1, 8)
				c = string.sub("HOPLE?!#", n, n)
			end
			out[i] = c
		end
		return table.concat(out)
	end
	--- Left-aligned text at (x, y) (Gfx centres its text): a rough width for the pixel font.
	local function leftText(g, x, y, s, o)
		g:text(x + #s * o.size * 0.5, y + o.size / 2, s, o)
	end
	function K.drawScreen(g, bs, _, viewOf)
		local v = bs.v
		local t, lostOn = v.t, v.lost >= 1
		local e = v.e
		if v.dark then
			g:fillStyle(0x000000, 0.86 * v.dark)
			g:fillRect(0, 0, 640, 360)
		end
		-- the tape's scanlines
		g:fillStyle(0x000000, 0.16)
		for y = 0, 359, 3 do g:fillRect(0, y, 640, 1) end
		if v.card then -- the test card (PLEASE STAND BY)... and in it, faintly, his eyes
			local cl = { 0xc0c0c0, 0xc0c000, 0x00c0c0, 0x00c000, 0xc000c0, 0xc00000, 0x0000c0 }
			for i, c in cl do
				g:fillStyle(c, 1)
				g:fillRect((i - 1) * 640 / 7, 0, 640 / 7 + 1, 240)
			end
			g:fillStyle(0x101010, 1)
			g:fillRect(0, 240, 640, 120)
			g:fillStyle(0xffffff, 1)
			g:fillRect(0, 270, 640 * 0.25, 60)
			g:fillStyle(0x2a0a5a, 1)
			g:fillRect(640 * 0.25, 270, 640 * 0.15, 60)
			g:fillStyle(0x000000, 0.85)
			g:fillRect(170, 130, 300, 60)
			g:lineStyle(2, 0xffffff, 1)
			g:strokeRect(170, 130, 300, 60)
			g:text(320, 160, "PLEASE STAND BY", { size = 12, color = 0xffffff, strokeW = 4 })
			local px, py = viewOf(e[1], e[2] - 96)
			g:fillStyle(0x000000, 0.6)
			g:fillEllipse(px - 8, py, 10, 14)
			g:fillEllipse(px + 8, py, 10, 14)
		end
		if v.alert then
			g:fillStyle(0x000000, 0.55)
			g:fillRect(0, 70, 640, 44)
			g:fillStyle(t % 20 < 10 and 0xd01010 or 0x8a0a0a, 1)
			g:fillRect(0, 70, 640, 4)
			g:fillRect(0, 110, 640, 4)
			g:text(320, 92, "EMERGENCY BROADCAST\nDO NOT CONTINUE PLAYING", { size = 10, color = 0xff2a2a, strokeW = 4 })
		elseif v.sl then
			g:text(320, 268, v.sl, { size = 10, color = 0xff2a2a, strokeW = 4 })
		end
		-- the ? blocks glow while his face rises (the safe places), his eyes under the floor (HIDE AND SEEK)
		if v.face then
			for i, s in { -1, 1 } do
				local x1, y1, sc = viewOf(s < 0 and -LEDGE.x2 or LEDGE.x1, v.ly[i])
				g:lineStyle(2, 0xffe060, 0.5 + 0.5 * math.sin(t * 0.3))
				g:strokeRect(x1 - 2, y1 - 2, (LEDGE.x2 - LEDGE.x1) * sc + 4, 16 * sc + 4)
			end
		end
		if v.sx and v.sx[2] == 1 then
			local px, py, z = viewOf(v.sx[1], 18)
			local r = (3 + v.sx[3] * 2) * z
			for _, s in { -1, 1 } do
				g:fillStyle(0xff0a0a, 0.25)
				g:fillCircle(px + s * 7 * z, py, r * 2.2)
				g:fillStyle(0xff2a2a, 1)
				g:fillCircle(px + s * 7 * z, py, r)
			end
		end
		-- the tracking band: always a little, more when the tape glitches or the build is lost
		local strength = 0.25 + v.gk + v.lost * 0.35
		local by = ((t * (1.4 + v.lost)) % 460) - 50
		for i = 0, 5 do
			g:fillStyle(0xffffff, 0.04 * strength + math.random() * 0.05 * strength)
			g:fillRect(math.random() * 20 - 10, by + i * 3, 640, 2)
		end
		for _ = 1, math.floor(20 * strength) do
			g:fillStyle(0xffffff, 0.5 * math.random())
			g:fillRect(math.random() * 640, math.random() * 360, 1 + math.random() * 3, 1)
		end
		if v.gk > 0.2 then
			for i = 0, 4 do
				g:fillStyle(({ 0xff2a4a, 0x2ad0ff, 0xffffff })[i % 3 + 1], 0.25 * v.gk)
				g:fillRect(0, math.random() * 360, 640, 2 + math.random() * 8)
			end
		end
		if v.fl > 0 then
			g:fillStyle(0xffffff, v.fl / 10)
			g:fillRect(0, 0, 640, 360)
		end
		-- the OSD and the clock (frames, so the timecode runs with the fight)
		local sec = t // 60
		local tc = string.format("SP %d:%02d:%02d", sec // 3600, (sec // 60) % 60, sec % 60)
		local osd = v.osd or "PLAY >"
		if not v.osd or t % 30 < 22 then g:text(628 - #osd * 4, 32, osd, { size = 8, color = 0xffffff }) end
		local clock = (lostOn and t % 120 < 6) and "SP 9:99:99" or tc
		g:text(628 - #clock * 3, 43, clock, { size = 6, color = 0xffffff })
		-- the fake game HUD: his lives and the score
		local hudC = lostOn and 0xff4a4a or 0xffe060
		leftText(g, 12, 28, lostOn and "HOPPLE x0" or ("HOPPLE x" .. v.lv), { size = 7, color = hudC, stroke = 0x2a1404, strokeW = 3 })
		leftText(g, 12, 40, "SCORE " .. string.format("%06d", math.min(999999, v.sc)), { size = 7, color = hudC, stroke = 0x2a1404, strokeW = 3 })
		if not lostOn then
			for i = 0, v.lv - 1 do drawHead(g, 90 + i * 14, 33, 1, 0) end
		end
		-- big words (RUN., the counting...)
		if v.big then g:text(320 + (math.random() - 0.5) * 3, 120 + (math.random() - 0.5) * 3, v.big[1], { size = v.big[2], color = 0xff1a1a, strokeW = 6 }) end
		-- his death's THANK YOU FOR PLAYING (garbling, then gone when the tape stops)
		local dy = v.dy
		if dy >= C.DIE.thanks and dy < C.DIE.stop then
			local s = "THANK YOU FOR PLAYING!"
			if dy > C.DIE.thanks + 40 then s = garble(s, (dy - C.DIE.thanks - 40) / 40) end
			g:text(320, 180, s, { size = 12, color = dy > C.DIE.thanks + 40 and 0xff3a3a or 0xffe060, strokeW = 4 })
		end
		-- the cutscene's dialogue box (on the screen, like the game's own RPG box)
		if v.box and v.box[8] == 1 then
			local X = v.box
			local red = X[7] == 1
			local x, y, w, h = 70, 262, 500, 74
			g:fillStyle(red and 0x140204 or 0x0a0a3a, 0.94)
			g:fillRect(x, y, w, h)
			g:lineStyle(3, red and 0xb01010 or 0xffffff, 1)
			g:strokeRect(x + 2, y + 2, w - 4, h - 4)
			g:lineStyle(1, red and 0x5a0a0a or 0x6a8aff, 1)
			g:strokeRect(x + 6, y + 6, w - 12, h - 12)
			g:fillStyle(0x000000, 1)
			g:fillRect(x + 12, y + 12, 50, 50)
			drawHead(g, x + 37, y + 40, 1, (red and t % 20 < 10) and 1 or 0)
			if red then
				g:fillStyle(0x9a0a12, 1)
				g:fillRect(x + 31, y + 41, 2, 8)
				g:fillRect(x + 41, y + 41, 2, 6)
			end
			leftText(g, x + 76 + (red and (math.random() - 0.5) * 2 or 0), y + 14, "HOPPLE:", { size = 10, color = red and 0xff3a3a or 0xffffff, stroke = false })
			local said = string.sub(X[4], 1, X[3])
			leftText(g, x + 76, y + 32, said, { size = 10, color = red and 0xff3a3a or 0xffffff, stroke = false })
		end
		-- THE HAUNTING (black, the poster, the words, static)
		if v.hn then
			local poster, scale, shake, words, red, static, ct = v.hn[1], v.hn[2], v.hn[3], v.hn[4], v.hn[5] == 1, v.hn[6] == 1, v.hn[7]
			g:fillStyle(0x000000, 1)
			g:fillRect(0, 0, 640, 360)
			if poster >= 0 then
				local function j() return (math.random() - 0.5) * 2 * shake end
				g:image(320 + j(), 180 + j(), part("missing" .. poster), { scale = scale * 1.18, alpha = math.random() < 0.08 and 0.5 or 1, tint = (red and ct % 6 < 3) and 0xff9a9a or nil })
			end
			for i = 1, words do
				local W = wordAt[i]
				local jit = red and 3 or 1
				if (ct + i - 1) % 23 > (red and 1 or 4) then
					g:text(W.x + (math.random() - 0.5) * jit * 2, W.y + (math.random() - 0.5) * jit * 2, "YOU DID THIS TO HER", { size = W.size + (red and 2 or 0),
						color = red and (ct % 4 < 2 and 0xff1010 or 0x8a0000) or (W.white and 0xd8d0d0 or 0xa00e0e), alpha = 0.55 + 0.45 * math.abs(math.sin(ct * 0.07 + W.ph)), stroke = false })
				end
			end
			if words > 20 and ct % 30 < 22 then
				g:text(320 + (math.random() - 0.5) * (red and 6 or 2), 336, "YOU DID THIS TO HER", { size = red and 18 or 12, color = 0xff1a1a, strokeW = 4 })
			end
			if static then
				for _ = 1, 70 do
					g:fillStyle(math.random() < 0.5 and 0xffffff or 0x606060, math.random() * 0.5)
					g:fillRect(math.random() * 640, math.random() * 360, 2 + math.random() * 40, 1 + math.random() * 2)
				end
			end
			if red then
				g:fillStyle(0x6a0000, 0.18 + 0.1 * math.sin(ct * 0.5))
				g:fillRect(0, 0, 640, 360)
			end
		end
		-- the jumpscare: his face (hopple_poster.py's picture), lunging at the screen
		if v.scare then
			local k = v.scare
			local function j() return (math.random() - 0.5) * 18 * k end
			g:fillStyle(0x000000, k)
			g:fillRect(0, 0, 640, 360)
			g:image(320 + j(), 180 + j(), part("scare"), { scale = 2 + (1 - k) * 0.4 + math.random() * 0.06, alpha = math.min(1, k * 1.5), tint = t % 4 < 2 and 0xffffff or 0xffb0b0 })
		end
	end
end

return Draw
