-- VESPERION on the players' screens (client only): the web game's drawing code from starBossStage.js, starHeart.js and
-- starKing.js, line by line through client/Gfx, from the state Vesperion.snapView sends (`bs.v`).
--   drawSky    - the sky's live layer: twinkling stars, the TOTAL ECLIPSE red, THE STAR KING's streaking stars (the
--                painted deep-space backdrop is captured)
--   draw       - behind the floor: the observatory broken by THE CHAOS (only once he's THE STAR KING - before that it's
--                the captured back), his body (robe, breastplate, moons, collar, heart / torn neck / wound) and his head
--   drawFront  - the floor (broken, as THE STAR KING), his hands, inside him (the stars in the walls, veins, drips, THE
--                CORRUPTED HEART and its attacks, the flood), and every effect
--   drawScreen - the cutscenes' iris and black, the white flashes
-- Polygons Gfx can't fan-fill (crescents, lids, the grin) are drawn as strips of quads.

local Draw = {}

local C = {
	out = 0x05030c, neb = { 0x8a2a9a, 0x2a4aba, 0xd04a8a, 0x3a9ac8 }, marble = { 0x8a8eaa, 0xb4b8d0, 0xd2d6ea, 0xeef0fa }, deep = { 0x10122a, 0x1a1e3c, 0x262c52 },
	gold = { 0x7a4a10, 0xb8801e, 0xe8b440, 0xfff0a0 }, rock = { 0x0e0a1e, 0x1a1232, 0x2a1e4a }, crystal = { 0x5a3ac8, 0x8a6aff, 0xc8b0ff },
	robe = { 0x0a0820, 0x120e2e, 0x1c1640 }, plate = { 0x0c0a18, 0x1a1630, 0x2e2852, 0x4a4280 }, moon = { 0x8a90b0, 0xc8cee6, 0xf4f6ff },
	corona = { 0xff8a20, 0xffc040, 0xfff0b0 }, rage = { 0xc81a1a, 0xff4a2a, 0xffb090 }, shell = { 0x5a2ad8, 0x9a7aff, 0xe0d4ff },
	disk = { 0xff5a1a, 0xffa040, 0xff5ad0, 0x8a5aff }, star = { 0xffb030, 0xffe070, 0xfff8e0 },
}
local P = {
	out = 0x05030c, vein = { 0x2a0820, 0x7a1650, 0xd83a8a, 0xffa0d0 }, glow = { 0x4a1ac8, 0x8a5aff, 0xd8c0ff }, eye = { 0x1a0008, 0x8a0a22, 0xe8203a, 0xff7a6a, 0xffd8c8 },
	bone = { 0x0a0814, 0x15122a, 0x241e44, 0x3a3268 }, star = { 0xffb030, 0xffe070, 0xfff8e0 }, shade = { 0x000000, 0x0a0410, 0x160822, 0x26103a },
}
local KC = { gold = { 0x7a4a10, 0xb8801e, 0xe8b440, 0xfff0a0 }, gem = { 0x8a5aff, 0x5ae8ff, 0xff5ad0, 0xc8f8ff }, fire = { 0xff2a10, 0xff7a1a, 0xffc040, 0xfff4c0 },
	lava = { 0x8a1a08, 0xd84a10, 0xff8a1a, 0xffd060, 0xfff8d0 }, blood = { 0x2a0000, 0xff1a1a, 0xffe0a0 } }
-- the floor's footprint and the ledges (the arena's platforms, as the web game sets them)
local FLOOR = { x1 = -265, x2 = 265 }
local LEDGES = { { x1 = -238, x2 = -136, y = -100, id = "ledgeL" }, { x1 = 136, x2 = 238, y = -100, id = "ledgeR" } }
-- where the sky's world points sit on the 640 x 360 sky picture (the web game's background camera at the capture's
-- scroll: x as is, y + 20 x the 0.15 scroll factor)
local SKY = { ox = 0, oy = 3 }

local function lerp(a, b, k) return a + (b - a) * k end
local function clamp(v, a, b) return math.max(a, math.min(b, v)) end
local function hypot(x, y) return math.sqrt(x * x + y * y) end
local function wrap(a)
	while a > math.pi do a -= math.pi * 2 end
	while a < -math.pi do a += math.pi * 2 end
	return a
end
local function seeded(seed)
	return function()
		seed = (seed * 1664525 + 1013904223) % 4294967296
		return seed / 4294967296
	end
end
local function pt(x, y) return { x = x, y = y } end
--- A filled polygon as a fan from its centre (for star-shaped outlines Gfx's own fan gets wrong).
local function fan(g, cx, cy, pts)
	local list = { pt(cx, cy) }
	for _, p in pts do table.insert(list, p) end
	table.insert(list, pts[1])
	g:fillPoints(list)
end
--- A band between two matched outlines (a[i] faces b[i]) as quads - crescents, lids, the grin.
local function strip(g, a, b)
	for i = 1, math.min(#a, #b) - 1 do g:fillPoints({ a[i], a[i + 1], b[i + 1], b[i] }) end
end

-- the robe's stars and the sky's (seeded exactly as the web game, so they sit in the same places)
local robeStars, skyStars = {}, {}
do
	local R = seeded(77)
	local BODY_SH, BODY_HEM = 118, 205
	while #robeStars < 80 do
		local ly = -40 + R() * 320
		local w = lerp(BODY_SH - 10, BODY_HEM - 10, (ly + 40) / 320)
		local lx = (R() * 2 - 1) * w
		if not (math.abs(lx) < 46 and ly < 110) then table.insert(robeStars, { x = lx, y = ly, s = R() < 0.15 and 2 or 1, p = R() * 6 }) end
	end
	for _ = 1, 90 do table.insert(skyStars, { x = (R() * 2 - 1) * 700, y = -440 + R() * 520, p = R() * 6, s = R() < 0.12 and 2 or 1 }) end
end
local ROBE_LINES = { { 0, 3, 7, 12, 18 }, { 25, 31, 40, 44 }, { 50, 55, 61, 66, 70 } }
-- client-side bits: the sludge dripping inside him
local S = { drips = {}, lastT = -1 }

function Draw.attach(K)
	local CC = K.C
	local BODY, HAND, STAR, HEART = CC.BODY, CC.HAND, CC.STAR, CC.HEART

	--- Where his body is (from the snapshot): the heart, the head, the shoulders; `shake` jitters it.
	local function joints(v)
		local k = v.sl
		local bob = math.sin(v.t * 0.03) * 5 * (1 - k)
		local sh = v.shk > 0 and (math.random() - 0.5) * v.shk or 0
		local heart = { x = v.vx + sh, y = BODY.heart + BODY.slumpHeart * k + bob + v.sk * BODY.sink }
		local head = { x = v.hd.x + sh * 1.5, y = v.hd.y }
		return { heart = heart, head = head, shL = pt(heart.x - BODY.shoulder, heart.y - 46 + k * 18), shR = pt(heart.x + BODY.shoulder, heart.y - 46 + k * 18), mouth = pt(head.x, head.y + 20) }
	end
	--- A five-pointed star, gold with a white heart.
	local function starShape(g, x, y, r, a, al)
		local function pts(rr, ri)
			local p = {}
			for i = 0, 9 do
				local q = a + i / 10 * math.pi * 2 - math.pi / 2
				local Rr = i % 2 == 1 and ri or rr
				table.insert(p, pt(x + math.cos(q) * Rr, y + math.sin(q) * Rr))
			end
			return p
		end
		g:fillStyle(C.out, al)
		fan(g, x, y, pts(r + 2.5, r * 0.5 + 2))
		g:fillStyle(C.star[1], al)
		fan(g, x, y, pts(r, r * 0.48))
		g:fillStyle(C.star[2], al)
		fan(g, x, y, pts(r * 0.7, r * 0.34))
		g:fillStyle(C.star[3], al)
		g:fillCircle(x, y, r * 0.22)
	end
	--- A comet / meteor: a glowing head with a tail streaming back along its flight.
	local function comet(g, x, y, vx, vy, r, cols)
		local d = hypot(vx, vy)
		if d == 0 then d = 1 end
		local ux, uy = -vx / d, -vy / d
		local nx, ny = -uy, ux
		for i = 5, 0, -1 do
			local L, w = r * (2 + i * 1.6), r * (1 - i * 0.13)
			g:fillStyle(cols[math.min(2, i // 2) + 1], 0.18 + 0.1 * (5 - i))
			g:fillTriangle(x + nx * w, y + ny * w, x - nx * w, y - ny * w, x + ux * L, y + uy * L)
		end
		g:fillStyle(cols[1], 0.5)
		g:fillCircle(x, y, r * 1.5)
		g:fillStyle(cols[2], 1)
		g:fillCircle(x, y, r)
		g:fillStyle(cols[3], 1)
		g:fillCircle(x - ux * r * 0.2, y - uy * r * 0.2, r * 0.55)
	end
	--- A ring of flame tongues round (x, y).
	local function corona(g, x, y, r, cols, k, t, n)
		n = n or 26
		for layer = 0, 2 do
			g:fillStyle(cols[layer + 1], (0.3 + layer * 0.25) * k)
			for i = 0, n - 1 do
				local q = i / n * math.pi * 2 + t * 0.004 * (layer % 2 == 1 and -1 or 1)
				local L = r * (0.22 + 0.16 * math.abs(math.sin(t * 0.08 + i * 1.7 + layer))) * (1 - layer * 0.28) * k
				local w = 0.17
				g:fillTriangle(x + math.cos(q - w) * r * 0.96, y + math.sin(q - w) * r * 0.96, x + math.cos(q + w) * r * 0.96, y + math.sin(q + w) * r * 0.96, x + math.cos(q) * (r + L), y + math.sin(q) * (r + L))
			end
		end
	end
	--- A crescent moon at (x, y), r big, horns up and outward, turned by ang.
	local function crescent(g, x, y, r, side, flash, ang)
		ang = ang or 0
		local ca, sa = math.cos(ang), math.sin(ang)
		local function T(p) return pt(x + (p.x - x) * ca - (p.y - y) * sa, y + (p.x - x) * sa + (p.y - y) * ca) end
		local outer, inner = {}, {}
		local N = 12
		for i = 0, N do
			local q = -0.25 + i / N * (math.pi + 0.5)
			table.insert(outer, T(pt(x + math.cos(q) * r, y + math.sin(q) * r * 0.8)))
			local q2 = -0.1 + i / N * (math.pi + 0.2)
			table.insert(inner, T(pt(x + side * 4 + math.cos(q2) * r * 0.72, y - 12 + math.sin(q2) * r * 0.62)))
		end
		local function grow(L, kx, ky)
			local o = {}
			for i, p in L do o[i] = pt(x + (p.x - x) * kx, y + (p.y - y) * ky) end
			return o
		end
		g:fillStyle(C.out, 1)
		strip(g, grow(outer, 1.07, 1.08), grow(inner, 0.97, 0.95))
		g:fillStyle(flash and 0xffffff or C.moon[2], 1)
		strip(g, outer, inner)
		g:fillStyle(C.moon[3], 1)
		local o2, i2 = {}, {}
		for i = 2, 6 do
			table.insert(o2, outer[i])
			table.insert(i2, pt((outer[i].x + inner[i].x) / 2, (outer[i].y + inner[i].y) / 2))
		end
		strip(g, o2, i2)
		g:fillStyle(C.moon[1], 0.8)
		for _, c in { { -16, 14, 5 }, { 10, 20, 4 }, { 22, 8, 3 }, { -4, 24, 3 } } do -- its craters
			local p = T(pt(x + c[1] * side * r / 46, y + c[2] * r / 46))
			g:fillCircle(p.x, p.y, c[3] * r / 46)
		end
		g:fillStyle(0xe0e8ff, 0.12)
		g:fillCircle(x, y + 6, r * 1.1)
	end

	--------------------------------------------------------------------------- the sky
	function K.drawSky(g, bs)
		local v = bs.v
		if v.lost == 1 then return end -- (inside him: no sky)
		g:setOffset(SKY.ox, SKY.oy, 0, 1, 1)
		local t = v.t
		if v.ecl > 0.01 then
			g:fillStyle(0x5a0a10, 0.35 * v.ecl)
			g:fillRect(-760, -480, 1520, 1300)
			g:fillStyle(0xff3a2a, 0.08 * v.ecl)
			g:fillCircle(0, -220, 380)
		end
		for _, s in skyStars do
			local sx, sy = s.x + SKY.ox, s.y + SKY.oy
			if sx > -10 and sx < 650 and sy > -10 and sy < 370 then
				local a = 0.4 + 0.6 * math.abs(math.sin(t * 0.03 + s.p))
				g:fillStyle(0xffffff, a)
				g:fillRect(s.x, s.y, s.s, s.s)
				if s.s > 1 and a > 0.85 then
					g:fillStyle(0xffffff, 0.4)
					g:fillRect(s.x - 2, s.y + 0.5, 6, 1)
					g:fillRect(s.x + 0.5, s.y - 2, 1, 6)
				end
			end
		end
		if v.ch then -- THE STAR KING's chaos: stars streaking every which way (client-side sparks)
			S.streaks = S.streaks or {}
			local steps = S.lastSkyT and math.clamp(t - S.lastSkyT, 0, 4) or 1
			S.lastSkyT = t
			for _ = 1, steps do
				if v.dy == 0 then
					for i = 0, 2 do
						if #S.streaks < 130 then
							local q, spd = math.random() * math.pi * 2, 8 + math.random() * 16
							table.insert(S.streaks, { x = (math.random() * 2 - 1) * 700, y = -460 + math.random() * 520, vx = math.cos(q) * spd, vy = math.sin(q) * spd * 0.6, life = 30 + math.random() * 30, c = ({ 0xffffff, 0xffe070, 0xa8c8ff, 0xff9ad8, 0xff7a3a })[i % 5 + 1] })
						end
					end
				end
				local keep = {}
				for _, s in S.streaks do
					s.x += s.vx
					s.y += s.vy
					s.life -= 1
					if s.life > 0 then table.insert(keep, s) end
				end
				S.streaks = keep
			end
			for _, s in S.streaks do
				g:lineStyle(1.5, s.c, 0.7 * v.ch * math.min(1, s.life / 15))
				g:lineBetween(s.x, s.y, s.x - s.vx * 3, s.y - s.vy * 3)
				g:fillStyle(0xffffff, v.ch)
				g:fillRect(s.x - 1, s.y - 1, 2, 2)
			end
		end
		g:setOffset(0, 0, 0, 1, 1)
	end

	--------------------------------------------------------------------------- the observatory, broken (THE STAR KING)
	local function paintBack(g, ruin)
		local G, M = C.gold, C.marble
		for _, R0 in { { 340, 74, -0.12, 4, "ringA" }, { 300, 52, 0.18, 3, "ringB" } } do -- the orrery rings round the arena
			local rx, ry, rot, w, id = R0[1], R0[2], R0[3], R0[4], R0[5]
			local pts = {}
			for i = 0, 30 do
				local q = i / 30 * math.pi * 2
				local x, y = math.cos(q) * rx, math.sin(q) * ry
				table.insert(pts, pt(x * math.cos(rot) - y * math.sin(rot), -170 + x * math.sin(rot) + y * math.cos(rot)))
			end
			local parts = { pts }
			if ruin[id] then -- (snapped: a gap, one end sagging)
				local a, b = {}, {}
				for i = 1, 9 do table.insert(a, pts[i]) end
				for i = 16, 31 do
					local p = pts[i]
					local n = i - 16
					table.insert(b, pt(p.x, p.y + (n < 4 and (4 - n) * 12 or 0)))
				end
				parts = { a, b }
			end
			for _, q in parts do
				g:lineStyle(w + 3, C.out, 0.8)
				g:strokePoints(q, not ruin[id])
				g:lineStyle(w, G[2], 0.85)
				g:strokePoints(q, not ruin[id])
				g:lineStyle(1, G[4], 0.5)
				g:strokePoints(q, not ruin[id])
			end
		end
		for _, p in { { -318, -196, 9, 0xd86a4a, "p0" }, { 292, -128, 7, 0x6ac8e8, "p1" }, { -140, -236, 5, 0xe8d08a, "p2" } } do
			if not ruin[p[5]] then
				local x, y, r = p[1], p[2], p[3]
				g:fillStyle(C.out, 1)
				g:fillCircle(x, y, r + 2)
				g:fillStyle(p[4], 1)
				g:fillCircle(x, y, r)
				g:fillStyle(0xffffff, 0.5)
				g:fillCircle(x - r * 0.35, y - r * 0.35, r * 0.35)
			end
		end
		for _, s in { -1, 1 } do -- broken columns
			for ci, c0 in { { s * 300, -230 }, { s * 360, -150 } } do
				local cx = c0[1]
				local broke = ruin["col" .. (s < 0 and "L" or "R") .. (ci - 1)]
				local top = c0[2] + (broke and 120 or 0)
				g:fillStyle(C.out, 1)
				g:fillRect(cx - 22, top, 44, 330 - top)
				g:fillStyle(M[2], 1)
				g:fillRect(cx - 19, top + 2, 38, 330 - top)
				for i = -14, 14, 7 do
					g:fillStyle(M[(i % 14 ~= 0) and 3 or 1], 1)
					g:fillRect(cx + i - 2, top + 2, 3, 330 - top)
				end
				if broke then
					g:fillStyle(C.out, 1)
					for k = 0, 3 do g:fillTriangle(cx - 22 + k * 11, top + 1, cx - 11 + k * 11, top + 1, cx - 16 + k * 11, top - 8 - (k % 2) * 8) end
				else
					g:fillStyle(C.out, 1)
					g:fillTriangle(cx - 22, top, cx + 22, top, cx + s * 10, top - 26)
					g:fillStyle(M[3], 1)
					g:fillTriangle(cx - 18, top + 1, cx + 18, top + 1, cx + s * 10, top - 22)
				end
				g:fillStyle(G[2], 1)
				g:fillRect(cx - 22, top + 40, 44, 5)
				g:fillStyle(G[3], 1)
				g:fillRect(cx - 22, top + 40, 44, 2)
			end
		end
		-- the giant brass telescope (snapped in half by the chaos)
		local tx, ty, ang, tb = -404, -40, -0.95, ruin.tele
		local L = tb and 120 or 230
		local function P2(d, o) return pt(tx + math.cos(ang) * d - math.sin(ang) * o, ty + math.sin(ang) * d + math.cos(ang) * o) end
		g:fillStyle(C.out, 1)
		g:fillRect(tx - 34, ty - 4, 68, 120)
		g:fillStyle(G[1], 1)
		g:fillRect(tx - 30, ty, 60, 116)
		g:fillStyle(G[2], 1)
		g:fillRect(tx - 30, ty, 60, 6)
		for _, sg in (tb and { { -30, 60, 18, 22 }, { 60, L, 22, 25 } } or { { -30, 60, 18, 22 }, { 60, 150, 22, 26 }, { 150, L, 26, 32 } }) do
			local d0, d1, r0, r1 = sg[1], sg[2], sg[3], sg[4]
			g:fillStyle(C.out, 1)
			g:fillPoints({ P2(d0, -r0 - 3), P2(d1, -r1 - 3), P2(d1, r1 + 3), P2(d0, r0 + 3) })
			g:fillStyle(G[2], 1)
			g:fillPoints({ P2(d0, -r0), P2(d1, -r1), P2(d1, r1), P2(d0, r0) })
			g:fillStyle(G[3], 1)
			g:fillPoints({ P2(d0, -r0), P2(d1, -r1), P2(d1, -r1 * 0.4), P2(d0, -r0 * 0.4) })
			g:fillStyle(G[1], 1)
			g:fillPoints({ P2(d1 - 6, -r1 - 2), P2(d1, -r1 - 2), P2(d1, r1 + 2), P2(d1 - 6, r1 + 2) })
		end
		if tb then
			g:fillStyle(C.out, 1)
			for k = -2, 2 do g:fillPoints({ P2(L - 2, k * 10 - 6), P2(L + 10 + (k % 2) * 8, k * 10), P2(L - 2, k * 10 + 6) }) end
		else
			local lens = P2(L, 0)
			g:fillStyle(C.out, 1)
			g:fillCircle(lens.x, lens.y, 30)
			g:fillStyle(0x6ac8ff, 0.5)
			g:fillCircle(lens.x, lens.y, 26)
			g:fillStyle(0xffffff, 0.6)
			g:fillCircle(lens.x - 7, lens.y - 7, 7)
		end
		g:fillStyle(G[3], 1)
		g:fillCircle(tx, ty, 12)
		g:fillStyle(G[4], 1)
		g:fillCircle(tx - 3, ty - 3, 4)
	end
	--- The observatory floor on its crystal rock, broken in to half-width `fw`, and the ledges that still stand.
	local function paintFloor(g, fw, ruin)
		local G, M, D = C.gold, C.marble, C.deep
		local x1, x2 = -fw, fw
		local rock = { { x1 - 4, 60 }, { x1 + 30, 120 }, { -150, 150 }, { -60, 210 }, { 20, 180 }, { 90, 230 }, { 170, 150 }, { x2 - 20, 118 }, { x2 + 4, 60 } }
		g:fillStyle(C.out, 1)
		for i = 1, #rock - 1 do g:fillPoints({ pt(rock[i][1], 50), pt(rock[i][1], rock[i][2] + 4), pt(rock[i + 1][1], rock[i + 1][2] + 4), pt(rock[i + 1][1], 50) }) end
		g:fillStyle(C.rock[2], 1)
		for i = 1, #rock - 1 do g:fillPoints({ pt(rock[i][1], 50), pt(rock[i][1], rock[i][2]), pt(rock[i + 1][1], rock[i + 1][2]), pt(rock[i + 1][1], 50) }) end
		g:fillStyle(C.rock[3], 1)
		for i = 1, #rock - 1 do g:fillTriangle(rock[i][1], 52, rock[i + 1][1], 52, (rock[i][1] + rock[i + 1][1]) / 2, (rock[i][2] + rock[i + 1][2]) / 2 - 20) end
		for _, c in { { -120, 150, 46, 14 }, { 60, 190, 60, 16 }, { 180, 120, 36, 12 }, { -200, 100, 30, 10 }, { 0, 170, 30, 10 } } do -- violet crystals
			local x, y, h, w = c[1], c[2], c[3], c[4]
			if math.abs(x) < fw then
				g:fillStyle(C.out, 1)
				g:fillTriangle(x - w - 2, y - 2, x + w + 2, y - 2, x, y + h + 4)
				g:fillStyle(C.crystal[1], 1)
				g:fillTriangle(x - w, y, x + w, y, x, y + h)
				g:fillStyle(C.crystal[2], 1)
				g:fillTriangle(x - w * 0.3, y, x + w, y, x, y + h)
				g:fillStyle(C.crystal[3], 0.8)
				g:fillTriangle(x + w * 0.2, y, x + w * 0.6, y, x + 1, y + h * 0.7)
			end
		end
		g:fillStyle(C.out, 1)
		g:fillRect(x1 - 4, -3, x2 - x1 + 8, 58)
		g:fillStyle(D[2], 1)
		g:fillRect(x1, 8, x2 - x1, 44)
		for x = x1 + 40, x2 - 21, 76 do -- gold zodiac roundels
			g:fillStyle(G[1], 1)
			g:fillCircle(x, 30, 13)
			g:fillStyle(D[1], 1)
			g:fillCircle(x, 30, 10)
			g:lineStyle(1, G[3], 1)
			g:strokeCircle(x, 30, 7)
		end
		g:fillStyle(G[2], 1)
		g:fillRect(x1, 8, x2 - x1, 3)
		g:fillRect(x1, 49, x2 - x1, 3)
		g:fillStyle(G[3], 1)
		g:fillRect(x1, 8, x2 - x1, 1)
		g:fillStyle(M[2], 1)
		g:fillRect(x1, 0, x2 - x1, 8)
		g:fillStyle(M[4], 1)
		g:fillRect(x1, 0, x2 - x1, 2)
		g:fillStyle(M[1], 1)
		for x = x1 + 20, x2 - 1, 40 do g:fillRect(x, 2, 1, 6) end
		g:fillStyle(G[3], 1)
		g:fillRect(x1, 4, x2 - x1, 1)
		for _, p in LEDGES do -- the ledges: marble slabs on brass armillary half-rings
			if not ruin[p.id] then
				local cx, w = (p.x1 + p.x2) / 2, p.x2 - p.x1
				for _, rr in { { 42, 1 }, { 30, 0.8 } } do
					local arc = {}
					for i = 0, 10 do
						local q = 0.05 + (math.pi - 0.1) * i / 10
						table.insert(arc, pt(cx + math.cos(q) * rr[1], p.y + 6 + math.sin(q) * rr[1]))
					end
					g:lineStyle(5, C.out, rr[2])
					g:strokePoints(arc)
					g:lineStyle(3, G[2], rr[2])
					g:strokePoints(arc)
				end
				g:fillStyle(G[3], 1)
				g:fillCircle(cx, p.y + 48, 5)
				g:fillStyle(C.out, 1)
				g:fillRect(p.x1 - 3, p.y - 3, w + 6, 15)
				g:fillStyle(M[2], 1)
				g:fillRect(p.x1, p.y, w, 9)
				g:fillStyle(M[4], 1)
				g:fillRect(p.x1, p.y, w, 2)
				g:fillStyle(G[2], 1)
				g:fillRect(p.x1, p.y + 9, w, 2)
			end
		end
	end

	--------------------------------------------------------------------------- VESPERION
	--- The ring of planets orbiting his head: the far half (behind him) or the near half.
	local function orbit(g, v, front)
		local t, rx, ry, tilt = v.t, 92, 22, -0.2
		local function at(q)
			local x, y = math.cos(q) * rx, math.sin(q) * ry
			return pt(x * math.cos(tilt) - y * math.sin(tilt), -4 + x * math.sin(tilt) + y * math.cos(tilt))
		end
		local pts = {}
		for i = 0, 12 do table.insert(pts, at((front and 0 or math.pi) + i / 12 * math.pi)) end
		g:lineStyle(2, C.gold[3], 0.55 * v.co)
		g:strokePoints(pts)
		for _, pl in { { 0, 7, 0x6ac8e8 }, { 2.1, 5, 0xe86a4a }, { 4.2, 9, 0xd8b06a } } do
			local q = ((pl[1] + t * 0.012) % (math.pi * 2) + math.pi * 2) % (math.pi * 2)
			local near = math.sin(q) > 0
			local r = pl[2]
			if near == front and not (r > 8 and v.po) then
				local p = at(q)
				g:fillStyle(C.out, v.co)
				g:fillCircle(p.x, p.y, r + 1.5)
				g:fillStyle(pl[3], v.co)
				g:fillCircle(p.x, p.y, r)
				g:fillStyle(0x000000, 0.35 * v.co)
				g:fillCircle(p.x + r * 0.35, p.y + r * 0.3, r * 0.75)
				g:fillStyle(0xffffff, 0.6 * v.co)
				g:fillCircle(p.x - r * 0.4, p.y - r * 0.4, r * 0.25)
				if r > 8 then
					g:lineStyle(1.5, 0xf0e0b0, 0.8 * v.co)
					g:strokeEllipse(p.x, p.y, r * 3.6, r * 0.9)
				end
			end
		end
	end
	--- THE STAR KING's evil face (k = how far it's turned).
	local function evilFace(g, R, k, flash)
		g:fillStyle(0x000000, k)
		g:fillCircle(0, 0, R * 0.9)
		local Rc = seeded(17)
		for _ = 1, 9 do
			local q = Rc() * math.pi * 2
			local px, py = math.cos(q) * R * 0.9, math.sin(q) * R * 0.9
			for _ = 1, 3 do
				local nx, ny = px + (0 - px) * 0.25 + (Rc() - 0.5) * 10, py + (0 - py) * 0.25 + (Rc() - 0.5) * 10
				g:lineStyle(2.5, KC.fire[1], 0.5 * k)
				g:lineBetween(px, py, nx, ny)
				g:lineStyle(1, KC.fire[3], 0.8 * k)
				g:lineBetween(px, py, nx, ny)
				px, py = nx, ny
			end
		end
		for _, sx in { -1, 1 } do -- the burning slits
			local ex, ey = sx * 19, -2
			local eye = { pt(ex - sx * 15, ey + 9), pt(ex + sx * 18, ey - 13), pt(ex + sx * 13, ey + 2), pt(ex - sx * 4, ey + 10) }
			g:fillStyle(KC.blood[2], 0.3 * k)
			g:fillEllipse(ex, ey, 44, 26)
			local big = {}
			for i, p in eye do big[i] = pt(ex + (p.x - ex) * 1.2, ey + (p.y - ey) * 1.3) end
			g:fillStyle(KC.blood[2], k)
			g:fillPoints(big)
			g:fillStyle(flash and 0xffffff or KC.blood[3], k)
			g:fillPoints(eye)
			g:fillStyle(0x000000, k)
			g:fillEllipse(ex + sx * 2, ey, 3, 12)
		end
		g:fillStyle(KC.blood[2], 0.35 * k) -- the third eye, in his brow
		g:fillEllipse(0, -27, 18, 26)
		g:fillStyle(KC.blood[2], k)
		g:fillEllipse(0, -27, 9, 19)
		g:fillStyle(KC.blood[3], k)
		g:fillEllipse(0, -27, 6, 15)
		g:fillStyle(0x000000, k)
		g:fillEllipse(0, -27, 8, 2.5)
		local mw, my = 32, 16 -- the grin
		local top, bot = {}, {}
		for i = 0, 12 do
			local u = i / 12 * 2 - 1
			table.insert(top, pt(u * mw, my + (1 - u * u) * 6 - math.abs(u) * 6))
			table.insert(bot, pt(u * mw * 0.92, my + (1 - u * u) * 20 - math.abs(u) * 4))
		end
		g:fillStyle(KC.blood[1], k)
		strip(g, top, bot)
		g:fillStyle(KC.blood[2], 0.5 * k)
		g:fillEllipse(0, my + 12, mw * 1.2, 8)
		g:fillStyle(0xfff8e0, k)
		for i = 0, 8 do
			local u = (i + 0.5) / 9 * 2 - 1
			local x = u * mw * 0.92
			local y0, y1 = my + (1 - u * u) * 6 - math.abs(u) * 6, my + (1 - u * u) * 20 - math.abs(u) * 4
			g:fillTriangle(x - 3, y0, x + 3, y0, x, y0 + 7)
			g:fillTriangle(x - 3, y1, x + 3, y1, x, y1 - 6)
		end
	end
	--- The gem crown, its band's middle at (x, y), grown k, turned by ang, glowing by glow.
	local function crown(g, x, y, k, ang, glow)
		if k <= 0.01 then return end
		local sz = CC.CROWN_SZ
		local c, s = math.cos(ang) * sz, math.sin(ang) * sz
		local function Pc(lx, ly) return pt(x + lx * c - ly * s, y + lx * s + ly * c) end
		local function poly(pts, col, a)
			g:fillStyle(col, a or 1)
			local o = {}
			for i, q in pts do o[i] = Pc(q[1], q[2]) end
			g:fillPoints(o)
		end
		if glow > 0 then
			local C0 = Pc(0, -32)
			g:fillStyle(KC.gem[4], 0.15 * glow)
			g:fillCircle(C0.x, C0.y, (60 + glow * 20) * sz)
			g:fillStyle(KC.fire[3], 0.12 * glow)
			g:fillCircle(C0.x, C0.y, 34)
		end
		for _, sp in { { -36, 34, 1 }, { -18, 54, 2 }, { 0, 74, 3 }, { 18, 54, 2 }, { 36, 34, 1 } } do
			local sx, hh, col = sp[1], sp[2] * k, KC.gem[sp[3]]
			poly({ { sx - 9, -10 }, { sx + 9, -10 }, { sx, -12 - hh - 4 } }, C.out)
			poly({ { sx - 7, -10 }, { sx + 7, -10 }, { sx, -12 - hh } }, col)
			poly({ { sx - 7, -10 }, { sx, -10 }, { sx, -12 - hh } }, 0xffffff, 0.35)
			if glow > 0.3 then poly({ { sx - 2, -14 }, { sx + 2, -14 }, { sx, -12 - hh * 0.8 } }, 0xffffff, 0.5 * glow) end
		end
		poly({ { -48, 2 }, { 48, 2 }, { 44, -16 }, { -44, -16 } }, C.out)
		poly({ { -45, 0 }, { 45, 0 }, { 41, -13 }, { -41, -13 } }, KC.gold[2])
		poly({ { -45, 0 }, { 45, 0 }, { 44, -4 }, { -44, -4 } }, KC.gold[1])
		poly({ { -41, -13 }, { 41, -13 }, { 42, -10 }, { -42, -10 } }, KC.gold[4])
		for _, gm in { { -30, KC.blood[2] }, { -14, KC.gem[2] }, { 14, KC.gem[2] }, { 30, KC.blood[2] } } do
			local p = Pc(gm[1], -6)
			g:fillStyle(C.out, 1)
			g:fillCircle(p.x, p.y, 4.5 * sz)
			g:fillStyle(gm[2], 1)
			g:fillCircle(p.x, p.y, 3 * sz)
		end
		local dk = math.max(0.3, k) -- the great diamond
		poly({ { 0, -30 - 22 * dk }, { 15 * dk, -30 }, { 0, -30 + 20 * dk }, { -15 * dk, -30 } }, C.out)
		poly({ { 0, -30 - 19 * dk }, { 12 * dk, -30 }, { 0, -30 + 17 * dk }, { -12 * dk, -30 } }, KC.gem[4])
		poly({ { 0, -30 - 19 * dk }, { 12 * dk, -30 }, { 0, -30 } }, 0xffffff, 0.8)
		poly({ { 0, -30 }, { -12 * dk, -30 }, { 0, -30 + 17 * dk } }, KC.gem[2], 0.5)
		if glow > 0.5 then
			local C0 = Pc(0, -30)
			g:fillStyle(0xffffff, math.min(1, glow - 0.5))
			g:fillCircle(C0.x, C0.y, (5 + glow * 3) * sz)
		end
	end
	--- His ECLIPSE head round (0, 0) (the surface's offset puts it where it is, turned as it spins).
	local function drawHead(g, v, flash)
		local t = v.t
		local kg = v.kg
		local rage = math.max(v.ecl, v.ev)
		local cor = rage > 0.5 and C.rage or C.corona
		local R = BODY.headR
		local lowFlick = (v.lo == 1 and v.dy == 0) and (math.sin(t * 0.7) > 0.6 and 0.55 or 1) or 1
		for i = 0, 10 do -- the fan of sun-spikes behind his head
			local q = -math.pi / 2 + (i - 5) * 0.27 + math.sin(t * 0.01) * 0.03
			local L = (i % 2 == 1 and 64 or 96) + math.sin(t * 0.04 + i) * 4
			local w = 0.09
			local p = { pt(math.cos(q - w) * R * 0.8, math.sin(q - w) * R * 0.8), pt(math.cos(q) * (R + L), math.sin(q) * (R + L)), pt(math.cos(q + w) * R * 0.8, math.sin(q + w) * R * 0.8) }
			g:fillStyle(C.out, v.co)
			g:fillPoints({ pt(p[1].x * 1.04, p[1].y * 1.04), pt(p[2].x * 1.04, p[2].y * 1.04), pt(p[3].x * 1.04, p[3].y * 1.04) })
			g:fillStyle(rage > 0.5 and C.rage[2] or C.gold[2], v.co)
			g:fillPoints(p)
			g:fillStyle(rage > 0.5 and C.rage[3] or C.gold[4], v.co)
			g:fillPoints({ p[1], p[2], pt((p[1].x + p[3].x) / 2, (p[1].y + p[3].y) / 2) })
		end
		orbit(g, v, false)
		corona(g, 0, 0, R, cor, v.co * lowFlick, t)
		g:fillStyle(cor[1], 0.12 * v.co)
		g:fillCircle(0, 0, R + 30)
		g:fillStyle(0x000000, 1)
		g:fillCircle(0, 0, R)
		g:lineStyle(3, cor[3], 0.9 * v.co * lowFlick)
		g:strokeCircle(0, 0, R)
		g:lineStyle(1, 0xffffff, 0.8 * v.co)
		g:strokeCircle(0, 0, R - 1.5)
		local dq = -2.3 -- the diamond ring
		local dx, dy = math.cos(dq) * R, math.sin(dq) * R
		g:fillStyle(0xffffff, v.co)
		g:fillCircle(dx, dy, 4)
		g:fillStyle(0xffffff, 0.5 * v.co)
		g:fillTriangle(dx - 14, dy, dx + 14, dy, dx, dy - 1)
		g:fillStyle(C.plate[2], 1)
		g:fillCircle(6, 6, R * 0.86)
		g:fillStyle(0x000000, 1)
		g:fillCircle(2, 2, R * 0.86)
		if v.mo > 0.15 then -- the maw: a vortex ringed with star-teeth
			local m = (v.mo - 0.15) / 0.85
			local big = 1 + v.mb * 0.55
			local mx, my = 0, 20 - v.mb * 4
			local w, h = (18 * m + 4) * big, (20 * m + 2) * big
			g:fillStyle(C.shell[1], 1)
			g:fillEllipse(mx, my, w * 2, h * 2)
			for i = 0, 3 do
				g:fillStyle(({ C.disk[4], C.disk[3], C.shell[2], 0x000000 })[i + 1], 1)
				g:fillEllipse(mx + math.sin(t * 0.2 + i) * 2, my + math.cos(t * 0.2 + i) * 2, w * 2 * (1 - i * 0.22), h * 2 * (1 - i * 0.22))
			end
			g:lineStyle(2, C.shell[3], 0.9)
			g:strokeEllipse(mx, my, w * 2, h * 2)
			for i = 0, 11 do
				local q = i / 12 * math.pi * 2
				local ex, ey = mx + math.cos(q) * w, my + math.sin(q) * h
				local L, b = (i % 2 == 1 and 6 or 10) * m, 3.5
				g:fillStyle(C.out, 1)
				g:fillTriangle(ex + math.cos(q + 1.57) * (b + 1), ey + math.sin(q + 1.57) * (b + 1), ex - math.cos(q + 1.57) * (b + 1), ey - math.sin(q + 1.57) * (b + 1), ex - math.cos(q) * (L + 2), ey - math.sin(q) * (L + 2))
				g:fillStyle(i % 2 == 1 and C.star[2] or 0xfff8e0, 1)
				g:fillTriangle(ex + math.cos(q + 1.57) * b, ey + math.sin(q + 1.57) * b, ex - math.cos(q + 1.57) * b, ey - math.sin(q + 1.57) * b, ex - math.cos(q) * L, ey - math.sin(q) * L)
			end
		end
		if v.ey > 0.02 then -- the eyes: white-hot slits, angry
			local e = v.ey
			local hot, glow = rage > 0.5 and 0xff5a3a or 0xfff0b0, rage > 0.5 and 0xff2a1a or 0xffc040
			local open = v.brk > 0 and 0.5 or 1
			for _, sx in { -1, 1 } do
				local ex, ey = sx * 17, -6 + (v.brk > 0 and 6 or 0)
				g:fillStyle(glow, 0.22 * e)
				g:fillEllipse(ex, ey, 34, 16 * e)
				g:fillStyle(glow, 0.35 * e)
				g:fillEllipse(ex, ey, 22, 8 * e)
				local eye = { pt(ex - sx * 11, ey + 4 * open), pt(ex + sx * 13, ey - 7 * open), pt(ex + sx * 9, ey + 1 * e * open), pt(ex - sx * 6, ey + 7 * e * open) }
				local big = {}
				for i, p in eye do big[i] = pt(ex + (p.x - ex) * 1.2, ey + (p.y - ey) * 1.35) end
				g:fillStyle(glow, e)
				g:fillPoints(big)
				g:fillStyle(hot, e)
				g:fillPoints(eye)
				g:fillStyle(0xffffff, e)
				g:fillPoints({ pt(ex - sx * 6, ey + 3 * open), pt(ex + sx * 8, ey - 3 * open), pt(ex + sx * 5, ey + 1 * open), pt(ex - sx * 3, ey + 4 * open) })
			end
		end
		if flash then
			g:fillStyle(0xffffff, 0.35)
			g:fillCircle(0, 0, R)
		end
		orbit(g, v, true)
		if v.ev > 0 then evilFace(g, R, v.ev, flash) end
		if kg and kg[1] > 0 and kg[5] == 0 then crown(g, 0, -R + 6, kg[1], 0, kg[2]) end
		if kg and kg[8] > 0 then -- molten light cracking through his head as it's about to burst
			local k = kg[8]
			g:fillStyle(KC.lava[3], 0.25 * k)
			g:fillCircle(0, 0, R * (1 + k * 0.3))
			local Rc = seeded(5)
			for _ = 1, math.ceil(k * 16) do
				local q = Rc() * math.pi * 2
				local px, py = 0, 0
				for _ = 1, 4 do
					local nx, ny = px + math.cos(q + (Rc() - 0.5)) * R * 0.3, py + math.sin(q + (Rc() - 0.5)) * R * 0.3
					g:lineStyle(4, KC.lava[3], 0.8)
					g:lineBetween(px, py, nx, ny)
					g:lineStyle(1.5, KC.lava[5], 1)
					g:lineBetween(px, py, nx, ny)
					px, py = nx, ny
				end
			end
			g:fillStyle(KC.lava[5], k * k * 0.8)
			g:fillCircle(0, 0, R * 0.5 * k)
		end
	end
	--- His heart: a black hole with a spinning accretion disk, inside THE EVENT HORIZON (cracked by the stars).
	local function drawHeart(g, v, h, flash)
		local t = v.t
		local open = v.brk > 0
		local pulse = open and 1 + 0.12 * math.sin(t * 0.25) or 1
		g:fillStyle(C.disk[3], open and 0.3 or 0.15)
		g:fillCircle(h.x, h.y, 50 * pulse)
		for ring = 0, 3 do -- the accretion disk: dashes racing round
			local rx, ry = (40 - ring * 6) * pulse, (13 - ring * 2) * pulse
			g:fillStyle(C.disk[ring + 1], 0.85)
			for i = 0, 13 do
				local q = i / 14 * math.pi * 2 + t * (0.06 + ring * 0.02)
				g:fillEllipse(h.x + math.cos(q) * rx, h.y + math.sin(q) * ry, 9 - ring, 4)
			end
		end
		g:fillStyle(0x000000, 1)
		g:fillCircle(h.x, h.y, 15 * pulse)
		g:lineStyle(2, 0xffffff, 0.9)
		g:strokeCircle(h.x, h.y, 16.5 * pulse)
		g:lineStyle(1, C.disk[2], 0.8)
		g:strokeCircle(h.x, h.y, 20 * pulse)
		g:fillStyle(C.disk[2], 0.9)
		for i = 0, 6 do
			local q = i / 7 * math.pi + math.pi + t * 0.06
			g:fillEllipse(h.x + math.cos(q) * 36 * pulse, h.y + math.sin(q) * 12 * pulse, 8, 3)
		end
		if flash then
			g:fillStyle(0xffffff, 0.5)
			g:fillCircle(h.x, h.y, 30)
		end
		local sh = v.sh
		if sh > 0.02 then -- THE EVENT HORIZON
			local r = 44
			g:fillStyle(C.shell[1], 0.16 * sh)
			g:fillCircle(h.x, h.y, r)
			g:fillStyle(C.shell[2], 0.1 * sh)
			g:fillCircle(h.x - 10, h.y - 12, r * 0.55)
			g:lineStyle(2, C.shell[2], 0.75 * sh)
			g:strokeCircle(h.x, h.y, r)
			g:lineStyle(1, C.shell[3], 0.5 * sh)
			for i = 0, 2 do
				local q = t * 0.01 + i * 2.1
				g:strokeEllipse(h.x, h.y, r * 2 * math.abs(math.cos(q)), r * 2)
			end
			local Rr = seeded(13) -- the cracks the stars have made
			g:lineStyle(2, C.star[2], 0.95 * sh)
			for _ = 1, v.cr do
				local q = Rr() * math.pi * 2
				local px, py = h.x + math.cos(q) * r, h.y + math.sin(q) * r
				for k = 0, 3 do
					local nx, ny = px + (h.x - px) * 0.3 + (Rr() - 0.5) * 18, py + (h.y - py) * 0.3 + (Rr() - 0.5) * 18
					g:lineBetween(px, py, nx, ny)
					if k == 1 then g:lineBetween(nx, ny, nx + (Rr() - 0.5) * 22, ny + (Rr() - 0.5) * 22) end
					px, py = nx, ny
				end
			end
		end
	end
	--- The wound in his chest where his heart was (gold-hot while he powers up).
	local function drawWound(g, v, Ht)
		local t, x, y = v.t, Ht.x, Ht.y
		local hot = (v.kg and v.kg[4] == 1) and 1 or 0
		g:fillStyle(hot == 1 and KC.fire[3] or 0x5a2ad8, 0.2 + 0.1 * math.sin(t * 0.1) + hot * 0.3)
		g:fillCircle(x, y, 46)
		for i = 0, 13 do
			local q = i / 14 * math.pi * 2
			g:fillStyle(i % 2 == 1 and 0x1a1630 or 0x2e2852, 1)
			g:fillTriangle(x + math.cos(q - 0.25) * 30, y + math.sin(q - 0.25) * 30, x + math.cos(q + 0.25) * 30, y + math.sin(q + 0.25) * 30, x + math.cos(q) * (40 + (i % 3) * 5), y + math.sin(q) * (40 + (i % 3) * 5))
		end
		g:fillStyle(0x000000, 1)
		g:fillCircle(x, y, 30)
		for i = 0, 2 do
			g:fillStyle(({ 0x2a0a5a, 0x5a2ad8, 0x000000 })[i + 1], 0.9)
			g:fillCircle(x + math.sin(t * 0.05 + i) * 3, y + math.cos(t * 0.05 + i) * 3, 22 - i * 7)
		end
		g:fillStyle(0x000000, 1)
		for i = 0, 2 do g:fillRoundedRect(x + (i - 1) * 16 - 3, y + 24, 6, 18 + ((t * 0.5 + i * 19) % 50), 3) end
	end
	--- The torn neck on his fallen body (or, before the head comes off, a ring of light cracking round it).
	local function drawNeck(g, v, Ht)
		local t, x, y = v.t, Ht.x, Ht.y + CC.NECK.dy
		if v.nc > 0 then
			local k = v.nc
			local Rr = seeded(19)
			g:fillStyle(P.glow[3], 0.2 * k)
			g:fillEllipse(x, y - 12, 140, 40)
			for _ = 1, 12 do
				local q, L = Rr() * math.pi - math.pi, (40 + Rr() * 160) * k
				g:lineStyle(3, P.glow[2], 0.5 * k)
				g:lineBetween(x, y - 10, x + math.cos(q) * L, y - 10 + math.sin(q) * L)
				g:lineStyle(1, 0xffffff, 0.8 * k)
				g:lineBetween(x, y - 10, x + math.cos(q) * L, y - 10 + math.sin(q) * L)
			end
			local pts = {}
			for i = 0, 16 do table.insert(pts, pt(x - 50 + i * 6.25, y - 10 + (i % 2 == 1 and -4 or 4) * k)) end
			g:lineStyle(4, 0xffffff, k)
			g:strokePoints(pts)
			return
		end
		if not v.hf or v.lost == 1 then return end
		local pul = 0.6 + 0.4 * math.sin(t * 0.1)
		g:fillStyle(P.glow[2], 0.15 * pul)
		g:fillEllipse(x, y, 160, 60)
		g:fillStyle(P.out, 1)
		g:fillEllipse(x, y, 96, 34)
		for i = 0, 13 do
			local q = i / 14 * math.pi * 2
			g:fillStyle(i % 2 == 1 and 0x1a1630 or 0x2e2852, 1)
			g:fillTriangle(x + math.cos(q - 0.2) * 44, y + math.sin(q - 0.2) * 15, x + math.cos(q + 0.2) * 44, y + math.sin(q + 0.2) * 15, x + math.cos(q) * (54 + (i % 3) * 5), y + math.sin(q) * (19 + (i % 3) * 2))
		end
		g:fillStyle(0x000000, 1)
		g:fillEllipse(x, y, 80, 26)
		for i = 0, 3 do
			g:fillStyle(({ P.glow[1], P.vein[2], P.glow[2], 0x000000 })[i + 1], 0.9)
			g:fillEllipse(x + math.sin(t * 0.07 + i) * 4, y + math.cos(t * 0.07 + i) * 1.5, 70 * (1 - i * 0.22), 22 * (1 - i * 0.22))
		end
		g:lineStyle(2, P.glow[3], 0.7 * pul)
		g:strokeEllipse(x, y, 80, 26)
	end
	--- His body melting: lava running down him in streams, the robe glowing molten.
	local function drawMelt(g, v, j)
		local k = v.kg[6]
		local Ht = j.heart
		local Rr = seeded(3)
		local function robe(w)
			return { pt(j.shL.x + 10, j.shL.y - 6), pt(j.shR.x - 10, j.shR.y - 6), pt(Ht.x + 205 * w, Ht.y + 330), pt(Ht.x - 205 * w, Ht.y + 330) }
		end
		g:fillStyle(KC.lava[2], 0.5 * k)
		g:fillPoints(robe(1))
		local r2 = robe(0.55)
		r2[1] = pt(Ht.x + (r2[1].x - Ht.x) * 0.55, r2[1].y)
		r2[2] = pt(Ht.x + (r2[2].x - Ht.x) * 0.55, r2[2].y)
		g:fillStyle(KC.lava[3], 0.35 * k)
		g:fillPoints(r2)
		for _ = 1, 18 do
			local x, y0 = Ht.x + (Rr() - 0.5) * 300, Ht.y - 70 + Rr() * 40
			local L, w = (60 + Rr() * 260) * math.min(1, k * 1.6), 4 + Rr() * 6
			g:fillStyle(KC.lava[3], 0.9)
			g:fillRoundedRect(x - w / 2, y0, w, L, w / 2)
			g:fillStyle(KC.lava[5], 0.9)
			g:fillRect(x - 1, y0, 1.5, L - 4)
			g:fillStyle(KC.lava[4], 1)
			g:fillCircle(x, y0 + L, w * 0.7)
		end
	end
	--- VESPERION's body: the robe of night sky, the breastplate, the crescent pauldrons, the collar, the heart.
	local function drawBody(g, v, j, flash)
		local t, Ht = v.t, j.heart
		local sl, sr, hem, top = j.shL, j.shR, BODY.hem, Ht.y - 60
		local robe = { pt(sl.x + 10, sl.y - 6), pt(sr.x - 10, sr.y - 6), pt(Ht.x + hem, Ht.y + 330), pt(Ht.x - hem, Ht.y + 330) }
		g:fillStyle(C.out, 1)
		local ro = {}
		for i, p in robe do ro[i] = pt(p.x + (p.x > Ht.x and 4 or -4), p.y - 3) end
		g:fillPoints(ro)
		g:fillStyle(C.robe[2], 1)
		g:fillPoints(robe)
		for _, n in { { -90, 60, 130, 70, 1 }, { 80, 120, 150, 80, 2 }, { -40, 190, 160, 70, 3 }, { 110, 20, 70, 50, 4 }, { -130, 150, 80, 60, 2 } } do
			g:fillStyle(C.neb[n[5]], 0.22)
			g:fillEllipse(Ht.x + n[1], Ht.y + n[2], n[3], n[4])
			g:fillStyle(C.neb[n[5]], 0.12)
			g:fillEllipse(Ht.x + n[1] + 10, Ht.y + n[2] - 6, n[3] * 1.4, n[4] * 1.3)
		end
		g:lineStyle(1, C.gold[3], 0.5)
		for _, L in ROBE_LINES do
			for i = 1, #L - 1 do
				local a, b = robeStars[L[i] + 1], robeStars[L[i + 1] + 1]
				g:lineBetween(Ht.x + a.x, Ht.y + a.y, Ht.x + b.x, Ht.y + b.y)
			end
		end
		for _, s in robeStars do
			g:fillStyle(0xffffff, 0.45 + 0.55 * math.abs(math.sin(t * 0.04 + s.p)))
			g:fillRect(Ht.x + s.x, Ht.y + s.y, s.s, s.s)
		end
		g:fillStyle(C.gold[4], 1)
		for _, L in ROBE_LINES do
			for _, i in L do g:fillCircle(Ht.x + robeStars[i + 1].x, Ht.y + robeStars[i + 1].y, 1.6) end
		end
		g:lineStyle(4, C.gold[2], 1)
		g:lineBetween(robe[1].x, robe[1].y, robe[4].x, robe[4].y)
		g:lineBetween(robe[2].x, robe[2].y, robe[3].x, robe[3].y)
		g:lineStyle(1.5, C.gold[4], 1)
		g:lineBetween(robe[1].x + 3, robe[1].y + 2, robe[4].x + 3, robe[4].y)
		g:lineBetween(robe[2].x - 3, robe[2].y + 2, robe[3].x - 3, robe[3].y)
		-- the breastplate: obsidian, a V down to his waist, traced with gold
		local Pl = C.plate
		local bp = { pt(sl.x + 34, sl.y - 4), pt(sr.x - 34, sr.y - 4), pt(Ht.x + 62, Ht.y + 30), pt(Ht.x + 30, Ht.y + 110), pt(Ht.x, Ht.y + 128), pt(Ht.x - 30, Ht.y + 110), pt(Ht.x - 62, Ht.y + 30) }
		local bo = {}
		for i, p in bp do bo[i] = pt(Ht.x + (p.x - Ht.x) * 1.06, Ht.y + (p.y - Ht.y) * 1.04) end
		g:fillStyle(C.out, 1)
		g:fillPoints(bo)
		g:fillStyle(flash and 0xffffff or Pl[2], 1)
		g:fillPoints(bp)
		g:fillStyle(flash and 0xffffff or Pl[3], 1)
		g:fillPoints({ bp[1], pt(Ht.x - 8, top), pt(Ht.x - 12, Ht.y + 112), bp[6], bp[7] })
		g:fillStyle(Pl[4], 0.6)
		g:fillPoints({ pt(bp[1].x + 6, bp[1].y + 4), pt(Ht.x - 20, top + 6), pt(Ht.x - 50, Ht.y + 20) })
		g:lineStyle(2, C.gold[3], 1)
		g:strokePoints(bp, true)
		g:lineStyle(1.5, C.gold[3], 0.85)
		for _, sx in { -1, 1 } do
			g:lineBetween(Ht.x + sx * 46, Ht.y + 40, Ht.x + sx * 22, Ht.y + 100)
			g:lineBetween(Ht.x + sx * 70, sl.y + 10, Ht.x + sx * 46, Ht.y - 34)
			g:strokeCircle(Ht.x + sx * 44, Ht.y + 64, 6)
		end
		-- the crescent-moon pauldrons (not while he's thrown them)
		if not v.mn then
			crescent(g, sl.x - 6, sl.y - 6, 46, -1, flash)
			crescent(g, sr.x + 6, sr.y - 6, 46, 1, flash)
		else
			g:fillStyle(C.moon[2], 0.25 + 0.2 * math.sin(t * 0.3))
			g:fillCircle(sl.x, sl.y, 14)
			g:fillCircle(sr.x, sr.y, 14)
		end
		for i = -4, 4 do -- the collar of gold spikes round his neck
			local bx, by = Ht.x + i * 14, top + 4
			g:fillStyle(C.out, 1)
			g:fillTriangle(bx - 8, by + 2, bx + 8, by + 2, bx + i * 3, by - 26 + math.abs(i) * 2)
			g:fillStyle(C.gold[(i % 2 ~= 0) and 2 or 3], 1)
			g:fillTriangle(bx - 6, by, bx + 6, by, bx + i * 3, by - 22 + math.abs(i) * 2)
		end
		if v.cw == 1 then
			drawWound(g, v, Ht)
		elseif not v.hl then
			drawHeart(g, v, Ht, flash)
		end
		if v.hl or v.nc > 0 then drawNeck(g, v, Ht) end
		if v.kg and v.kg[6] > 0 then drawMelt(g, v, j) end
	end
	--- One of his hands: a sleeve of nebula, a giant obsidian gauntlet with gold claws, a star burning in its palm.
	local function drawHand(g, v, hd, side, j, flash)
		local t = v.t
		local hx, hy, ha, fist, glow = hd[1], hd[2], hd[3], hd[4], hd[5]
		local ca, sa, Sx = math.cos(ha), math.sin(ha), HAND.palm / 24
		local function W(lx, ly) return pt(hx + (lx * side * ca - ly * sa) * Sx, hy + (lx * side * sa + ly * ca) * Sx) end
		local sh = side < 0 and j.shL or j.shR
		local wr = W(0, 28)
		for i = 0, 11 do -- the sleeve of nebula, back to his shoulder
			local q = i / 11
			local mx, my = (wr.x + sh.x) / 2 + side * 40, math.max(wr.y, sh.y) + 60
			local cx = lerp(lerp(wr.x, mx, q), lerp(mx, sh.x, q), q)
			local cy = lerp(lerp(wr.y, my, q), lerp(my, sh.y, q), q)
			g:fillStyle(i % 2 == 1 and C.neb[1] or C.shell[1], 0.3 * (1 - q * 0.7))
			g:fillCircle(cx + math.sin(t * 0.05 + i) * 3, cy, 20 - q * 8)
		end
		local fill = flash and 0xffffff or C.plate[2]
		local function finger(bx, ang, L1, L2, w)
			local c, s = math.cos(ang), math.sin(ang)
			local m = pt(bx + s * L1 * (1 - 0.55 * fist), -20 - c * L1 * (1 - 0.55 * fist))
			local e = pt(m.x + s * L2 * (1 - 0.75 * fist), m.y - c * L2 * (1 - 0.75 * fist))
			local function seg(a, b, wa, wb, col)
				local A, Bb = W(a.x, a.y), W(b.x, b.y)
				local L = hypot(Bb.x - A.x, Bb.y - A.y)
				if L == 0 then L = 1 end
				local nx, ny = -(Bb.y - A.y) / L, (Bb.x - A.x) / L
				g:fillStyle(col, 1)
				g:fillPoints({ pt(A.x + nx * wa, A.y + ny * wa), pt(Bb.x + nx * wb, Bb.y + ny * wb), pt(Bb.x - nx * wb, Bb.y - ny * wb), pt(A.x - nx * wa, A.y - ny * wa) })
			end
			local b = pt(bx, -18)
			seg(b, m, w + 2.5, w + 1.5, C.out)
			seg(m, e, w + 1.5, 2.5, C.out)
			seg(b, m, w, w - 1, fill)
			seg(m, e, w - 1, 1, fill)
			local mm = W(m.x, m.y)
			g:fillStyle(C.gold[3], 1)
			g:fillCircle(mm.x, mm.y, w * 0.55)
			local T = W(e.x + s * 7, e.y - c * 7)
			local E1, E2 = W(e.x - 3, e.y), W(e.x + 3, e.y)
			g:fillStyle(C.out, 1)
			g:fillTriangle(E1.x, E1.y, E2.x, E2.y, T.x, T.y)
			g:fillStyle(C.gold[4], 1)
			g:fillTriangle(E1.x, E1.y, E2.x, E2.y, T.x, T.y)
		end
		for _, f in { { -15, -0.3, 20, 18, 5 }, { -5, -0.1, 23, 20, 5.5 }, { 5, 0.08, 22, 19, 5.5 }, { 15, 0.28, 18, 16, 4.5 } } do finger(f[1], f[2], f[3], f[4], f[5]) end
		finger(22, 1.2 - fist * 0.8, 14, 12, 5) -- the thumb (toward his body)
		local palm = {}
		for i = 0, 7 do
			local q = i / 8 * math.pi * 2 + math.pi / 8
			table.insert(palm, W(math.cos(q) * 24, math.sin(q) * 22 - 2))
		end
		local po = {}
		for i, p in palm do po[i] = pt(hx + (p.x - hx) * 1.13, hy + (p.y - hy) * 1.13) end
		g:fillStyle(C.out, 1)
		g:fillPoints(po)
		g:fillStyle(fill, 1)
		g:fillPoints(palm)
		g:fillStyle(flash and 0xffffff or C.plate[3], 1)
		g:fillPoints({ palm[6], palm[7], palm[8], W(0, -2) })
		g:lineStyle(2, C.gold[3], 1)
		g:strokePoints(palm, true)
		local k1, k2 = W(-20, -20), W(20, -20)
		g:lineStyle(5, C.gold[2], 1)
		g:lineBetween(k1.x, k1.y, k2.x, k2.y)
		g:lineStyle(2, C.gold[4], 1)
		g:lineBetween(k1.x, k1.y - 1, k2.x, k2.y - 1)
		local c = W(0, 2) -- the star in its palm
		local gl = 0.6 + 0.4 * math.sin(t * 0.12 + side) + glow
		g:fillStyle(C.star[1], 0.18 * gl)
		g:fillCircle(c.x, c.y, 18 + glow * 10)
		g:fillStyle(C.star[2], 0.5)
		g:fillCircle(c.x, c.y, 8)
		starShape(g, c.x, c.y, 7 + glow * 2, t * 0.03 * side, 1)
	end
	--- The tossed planet: a banded gas giant, a storm spot, its tilted ring in front and behind, a shadow on the floor.
	local function drawPlanet(g, b)
		local bx, by, r, spin, st = b[1], b[2], b[3], b[4], b[5]
		local function ring(front)
			local pts = {}
			for i = 0, 12 do
				local q = (front and 0 or math.pi) + i / 12 * math.pi
				table.insert(pts, pt(bx + math.cos(q) * r * 1.9 * math.cos(-0.35) - math.sin(q) * r * 0.45 * math.sin(-0.35), by + math.cos(q) * r * 1.9 * math.sin(-0.35) + math.sin(q) * r * 0.45 * math.cos(-0.35)))
			end
			g:lineStyle(4, C.out, 1)
			g:strokePoints(pts)
			g:lineStyle(2.5, 0xf0e0b0, 1)
			g:strokePoints(pts)
		end
		if st ~= "roll" then
			g:fillStyle(0x000000, 0.25)
			g:fillEllipse(bx, -2, r * 2.2 * math.max(0.3, 1 - math.abs(by) / 400), 6)
		end
		ring(false)
		g:fillStyle(C.out, 1)
		g:fillCircle(bx, by, r + 2.5)
		g:fillStyle(0xb88a50, 1)
		g:fillCircle(bx, by, r)
		for i = -3, 3 do
			local dy = i * r * 0.26 + ((spin * r * 0.2) % (r * 0.26))
			local w = math.sqrt(math.max(0, r * r - dy * dy))
			if w > 1 then
				g:fillStyle(({ 0xd8b06a, 0xa86a3a, 0xe8c88a })[(i + 3) % 3 + 1], 1)
				g:fillRect(bx - w, by + dy - r * 0.07, w * 2, r * 0.14)
			end
		end
		local sq, sx = math.cos(spin), bx + math.sin(spin) * r * 0.55
		if sq > 0 then
			g:fillStyle(0xd85a3a, 1)
			g:fillEllipse(sx, by + r * 0.3, r * 0.5 * sq, r * 0.28)
			g:fillStyle(0xffa080, 1)
			g:fillEllipse(sx, by + r * 0.27, r * 0.25 * sq, r * 0.12)
		end
		g:fillStyle(0x000000, 0.3)
		g:fillCircle(bx + r * 0.3, by + r * 0.25, r * 0.8)
		g:fillStyle(0xfff0d0, 0.5)
		g:fillCircle(bx - r * 0.4, by - r * 0.4, r * 0.25)
		ring(true)
	end

	--------------------------------------------------------------------------- behind the floor: the broken observatory, his body and head
	function K.draw(g, bs)
		local v = bs.v
		if v.lost == 1 then return end -- (inside him: the cavern is drawn in front)
		local ruin = {}
		for _, id in v.ru or {} do ruin[id] = true end
		if v.lost == 2 then paintBack(g, ruin) end
		local s = v.scl
		if v.vi > 0.01 and s > 0.01 then
			local j = joints(v)
			local flash = bs.fl == 1
			local melt = v.kg and v.kg[6] or 0
			if melt > 0 then
				g:setOffset(0, 90 * 0.6 * melt, 0, 1 + 0.15 * melt, 1 - 0.6 * melt)
			else
				g:setOffset(j.heart.x * (1 - s), j.heart.y * (1 - s), 0, s, s)
			end
			drawBody(g, v, j, flash)
			if v.hg == 0 then
				g:setOffset(j.head.x * s + j.heart.x * (1 - s), j.head.y * s + j.heart.y * (1 - s), v.hs, s, s)
				drawHead(g, v, flash)
			end
			g:setOffset(0, 0, 0, 1, 1)
		end
	end

	--------------------------------------------------------------------------- inside him (starHeart.js)
	--- THE CORRUPTED HEART: a heart of shadow, smoking, cracked with light, covered in eyes, the GREAT EYE in the middle.
	local function drawGreatEye(g, S2, cx, cy, sc, t)
		local E = S2[17]
		local top0, bot0, brow, pupil, glow, shake, tear, smile, spiral = E[1], E[2], E[3], E[4], E[5], E[6], E[7], E[8], E[9]
		local o = clamp(S2[5], 0, 1.4)
		local ew, eh = 36 * sc, 24 * sc
		local x0 = cx + (shake > 0 and (math.random() - 0.5) * shake or 0)
		local y0 = cy + (shake > 0 and (math.random() - 0.5) * shake * 0.6 or 0)
		if S2[14] == 1 then -- the empty socket, oozing
			g:fillStyle(P.out, 1)
			g:fillEllipse(x0, y0, ew * 2 + 8, eh * 2 + 8)
			g:fillStyle(0x000000, 1)
			g:fillEllipse(x0, y0, ew * 2, eh * 1.8)
			for i = 0, 8 do
				local q = i / 9 * math.pi * 2
				g:fillStyle(P.bone[3], 1)
				g:fillTriangle(x0 + math.cos(q - 0.2) * ew, y0 + math.sin(q - 0.2) * eh * 0.9, x0 + math.cos(q + 0.2) * ew, y0 + math.sin(q + 0.2) * eh * 0.9, x0 + math.cos(q) * ew * 0.75, y0 + math.sin(q) * eh * 0.65)
			end
			for i = 0, 4 do
				local dx, L = (i - 2) * ew * 0.35, 20 + ((t * 0.7 + i * 23) % 60)
				g:fillStyle(0x000000, 1)
				g:fillRoundedRect(x0 + dx - 4, y0 + eh * 0.5, 8, L, 4)
			end
			return
		end
		local top, bot = math.min(1.4, top0 * o), math.min(1.4, bot0 * math.max(0.15, o))
		g:fillStyle(P.eye[1], 1) -- the socket
		g:fillEllipse(x0, y0, ew * 2 + 10, eh * 2.6 + 10)
		g:fillStyle(0xd8b8b0, 1)
		g:fillEllipse(x0, y0, ew * 2, eh * 2.4)
		g:fillStyle(P.eye[2], 0.35)
		g:fillEllipse(x0, y0 + eh * 0.5, ew * 1.9, eh * 1.2)
		for _, sx in { -1, 1 } do
			g:fillStyle(P.eye[1], 0.45)
			g:fillEllipse(x0 + sx * ew * 0.84, y0, ew * 0.46, eh * 1.6)
		end
		local Rv = seeded(7)
		g:lineStyle(1, P.eye[3], 0.85)
		for _ = 1, 8 + math.round(math.max(glow, shake) * 5) do
			local sx = Rv() < 0.5 and -1 or 1
			local px, py = x0 + sx * ew * 0.97, y0 + (Rv() - 0.5) * eh * 1.6
			for _ = 1, 3 do
				local nx, ny = px - sx * ew * (0.12 + Rv() * 0.1), py + (Rv() - 0.5) * 7
				g:lineBetween(px, py, nx, ny)
				px, py = nx, ny
			end
		end
		-- the iris and pupil
		local ix, iy, ir = x0 + S2[6] * ew * 0.4, y0 + S2[7] * eh * 0.36, 15 * sc
		if glow > 0.8 then
			g:fillStyle(0xff3a2a, 0.22 * (glow - 0.6))
			g:fillCircle(ix, iy, ir * 1.8)
		end
		g:fillStyle(P.eye[2], 1)
		g:fillCircle(ix, iy, ir)
		g:fillStyle(glow > 1 and 0xff5a3a or P.eye[3], 1)
		g:fillCircle(ix, iy, ir * 0.8)
		g:lineStyle(1, P.eye[4], 0.7)
		for k = 0, 11 do
			local q = k / 12 * math.pi * 2
			g:lineBetween(ix + math.cos(q) * ir * 0.3, iy + math.sin(q) * ir * 0.3, ix + math.cos(q) * ir * 0.8, iy + math.sin(q) * ir * 0.8)
		end
		g:fillStyle(0x000000, 1)
		if spiral > 0.5 then
			local pts = {}
			for k = 0, 20 do
				local q = k / 20
				local a = q * math.pi * 4 + t * 0.25
				table.insert(pts, pt(ix + math.cos(a) * ir * 0.75 * q, iy + math.sin(a) * ir * 0.75 * q))
			end
			g:lineStyle(2.5, 0x000000, 1)
			g:strokePoints(pts)
		elseif pupil < 0.4 then
			g:fillCircle(ix, iy, ir * 0.2)
		else
			g:fillEllipse(ix, iy, ir * 0.34 * pupil * 2, ir * 1.75)
		end
		g:fillStyle(0xffffff, 0.85)
		g:fillCircle(ix - ir * 0.38, iy - ir * 0.42, ir * 0.18)
		if S2[15] > 0 then -- cracking before it shatters
			local Rc = seeded(31)
			for _ = 1, math.ceil(S2[15] * 9) do
				local px, py = x0 + (Rc() - 0.5) * ew * 0.6, y0 + (Rc() - 0.5) * eh
				for _ = 1, 4 do
					local nx, ny = px + (Rc() - 0.5) * ew * 0.7, py + (Rc() - 0.5) * eh * 0.8
					g:lineStyle(3, 0x000000, 0.8)
					g:lineBetween(px, py, nx, ny)
					g:lineStyle(1, 0xffffff, 0.9)
					g:lineBetween(px, py, nx, ny)
					px, py = nx, ny
				end
			end
		end
		-- the lids: shadow closing from above and below, edged with a lash line
		local N = 12
		local up, dn, sockU, sockD = {}, {}, {}, {}
		for i = 0, N do
			local u = i / N * 2 - 1
			local arc = math.sqrt(math.max(0, 1 - u * u))
			local x = x0 + u * (ew + 3)
			local uy = y0 - eh * 1.2 * top * arc
			table.insert(up, pt(x, uy))
			table.insert(dn, pt(x, math.max(uy + 1.5, y0 + eh * 1.2 * bot * arc - smile * eh * 0.9 * arc)))
			table.insert(sockU, pt(x0 + u * (ew + 4), y0 - (eh * 1.3 + 4) * arc))
			table.insert(sockD, pt(x0 + u * (ew + 4), y0 + (eh * 1.3 + 4) * arc))
		end
		g:fillStyle(P.shade[3], 1)
		strip(g, up, sockU)
		strip(g, dn, sockD)
		g:lineStyle(3.5, P.out, 1)
		g:strokePoints(up)
		g:strokePoints(dn)
		g:fillStyle(P.out, 1)
		for i = 3, N - 1, 2 do
			local p = up[i]
			local q = ((i - 1) / N - 0.5) * 1.2
			g:fillTriangle(p.x - 2, p.y, p.x + 2, p.y, p.x + math.sin(q) * 7, p.y - 7)
		end
		-- the brow ridge: a V when angry, lifted when afraid
		local by = y0 - eh * 1.2 * math.max(0.55, top) - 8
		local browPts = { pt(x0 - ew - 10, by - 4 - brow * 7), pt(x0 - ew * 0.5, by - brow * 2), pt(x0, by + brow * 9), pt(x0 + ew * 0.5, by - brow * 2), pt(x0 + ew + 10, by - 4 - brow * 7) }
		g:lineStyle(9, P.out, 1)
		g:strokePoints(browPts)
		g:lineStyle(4, P.shade[4], 1)
		g:strokePoints(browPts)
		if brow > 0.6 then
			g:lineStyle(2, P.out, 0.9)
			for _, sx in { -1, 1 } do g:lineBetween(x0 + sx * 6, by + brow * 7 - 6, x0 + sx * 14, by - 10) end
		end
		g:fillStyle(0x000000, 1)
		for _, d in S2.tears or {} do -- black tears
			g:fillCircle(x0 + d[1], y0 + eh * 0.9 + d[2], 3.5)
			g:fillRect(x0 + d[1] - 1.5, y0 + eh * 0.9, 3, d[2])
		end
	end
	local function drawCorruptedHeart(g, v, S2, flash)
		local t = v.t
		local bk, sq, bump = S2[3], S2[4], S2[10]
		local sc = 1 + bk * 0.07 - sq * 0.1 + bump * 0.08
		local sh = S2[18] == 1 and 2 + t % 4 or 0
		local cx = S2[1] + (sh > 0 and (math.random() - 0.5) * sh or 0)
		local cy = S2[2] + (sh > 0 and (math.random() - 0.5) * sh or 0)
		local r = HEART.r * sc
		for i = 0, 3 do -- its shadow aura and smoke
			g:fillStyle(i % 2 == 1 and P.glow[1] or 0x000000, 0.12 - i * 0.02)
			g:fillCircle(cx, cy + 6, r * (2.3 - i * 0.3))
		end
		for i = 0, 29 do
			local q = i / 30 * math.pi * 2 + t * 0.008 * (i % 2 == 1 and 1 or -1)
			local L, w = r * (1.1 + 0.55 * math.abs(math.sin(t * 0.06 + i * 1.9))), 0.16
			g:fillStyle(i % 3 ~= 0 and 0x000000 or P.glow[1], i % 3 ~= 0 and 0.7 or 0.35)
			g:fillTriangle(cx + math.cos(q - w) * r * 0.8, cy + math.sin(q - w) * r * 0.8, cx + math.cos(q + w) * r * 0.8, cy + math.sin(q + w) * r * 0.8, cx + math.cos(q) * L, cy + math.sin(q) * L - 6)
		end
		for _, vs in { { -18, 12, -0.25 }, { 8, 15, 0.05 }, { 28, 10, 0.4 } } do -- the vessels at its top, trailing tendrils
			local ox, w, ang = vs[1], vs[2], vs[3]
			local bx, by = cx + ox * sc, cy - r * 0.7
			local pts = {}
			for k = 0, 8 do
				local q = k / 8
				table.insert(pts, pt(bx + math.sin(ang) * q * 120 + math.sin(t * 0.04 + ox + q * 4) * 10 * q, by - q * 180))
			end
			g:lineStyle((w + 3) * sc, P.out, 1)
			g:strokePoints(pts)
			g:lineStyle(w * sc, P.shade[3], 1)
			g:strokePoints(pts)
			g:fillStyle(P.out, 1)
			g:fillEllipse(bx, by - 2, w * 2.2 * sc, w * 0.9 * sc)
		end
		-- the heart: two lobes and a point
		local function shape(k)
			local pts = {}
			for i = 0, 27 do
				local q = i / 28 * math.pi * 2
				local x = 16 * math.sin(q) ^ 3
				local y = -(13 * math.cos(q) - 5 * math.cos(2 * q) - 2 * math.cos(3 * q) - math.cos(4 * q))
				table.insert(pts, pt(cx + x * r / 16 * k, cy + (y + 2) * r / 16 * k))
			end
			return pts
		end
		g:fillStyle(P.glow[1], 0.18 + bk * 0.2)
		fan(g, cx, cy, shape(1.22))
		g:fillStyle(P.glow[2], 0.12 + bk * 0.15)
		fan(g, cx, cy, shape(1.13))
		g:fillStyle(P.out, 1)
		fan(g, cx, cy, shape(1.08))
		g:fillStyle(flash and 0xffffff or P.shade[2], 1)
		fan(g, cx, cy, shape(1))
		local inner = shape(0.78)
		for i, p in inner do inner[i] = pt(p.x - r * 0.12, p.y - r * 0.12) end
		g:fillStyle(P.shade[3], 1)
		fan(g, cx - r * 0.12, cy - r * 0.12, inner)
		g:fillStyle(P.shade[4], 0.6)
		g:fillEllipse(cx - r * 0.42, cy - r * 0.5, r * 0.5, r * 0.3)
		g:lineStyle(2, P.glow[2], 0.55 + bk * 0.4)
		g:strokePoints(shape(1), true)
		local Rc = seeded(23) -- cracks of light through it
		for c = 0, 5 + (v.mad == 1 and 3 or 0) do
			local q = Rc() * math.pi * 2
			local px, py = cx + math.cos(q) * r * 0.9, cy + math.sin(q) * r * 0.8
			for _ = 1, 3 do
				local nx, ny = px + (cx - px) * 0.32 + (Rc() - 0.5) * 16 * sc, py + (cy - py) * 0.32 + (Rc() - 0.5) * 16 * sc
				g:lineStyle(3, P.glow[1], 0.5 + bk * 0.4)
				g:lineBetween(px, py, nx, ny)
				g:lineStyle(1, c % 3 ~= 0 and P.glow[3] or P.vein[4], 0.5 + bk * 0.5)
				g:lineBetween(px, py, nx, ny)
				px, py = nx, ny
			end
		end
		-- the little eyes
		local lx, ly, lids, popped, charge = S2[6], S2[7], S2[8], S2[9], S2[16]
		for i, e in HEART.eyes do
			local x, y, lid, rr = cx + e[1] * sc, cy + e[2] * sc, lids[i], e[3] * sc
			if table.find(popped, i) then
				g:fillStyle(0x000000, 1)
				g:fillEllipse(x, y, rr * 2.2, rr * 1.2)
			else
				g:fillStyle(P.out, 1)
				g:fillEllipse(x, y, rr * 2.6, rr * 1.9 * math.max(0.2, lid))
				if lid < 0.3 then
					g:lineStyle(1.5, P.glow[2], 0.8)
					g:lineBetween(x - rr, y, x + rr, y)
				else
					g:fillStyle(P.eye[2], 1)
					g:fillEllipse(x, y, rr * 2.2, rr * 1.6 * lid)
					g:fillStyle(P.eye[1], 0.7)
					g:fillEllipse(x, y + rr * 0.35 * lid, rr * 2.1, rr * 0.8 * lid)
					local ic = v.mad == 1 and P.eye[4] or 0xffd040
					g:fillStyle(ic, 0.3)
					g:fillCircle(x + lx * rr * 0.4, y + ly * rr * 0.3, rr * 0.95)
					g:fillStyle(ic, 1)
					g:fillCircle(x + lx * rr * 0.4, y + ly * rr * 0.3, rr * 0.58)
					g:fillStyle(0x000000, 1)
					g:fillEllipse(x + lx * rr * 0.45, y + ly * rr * 0.35, rr * 0.28, rr * 0.9)
					if charge > 0 then
						g:fillStyle(P.glow[3], 0.5 * charge)
						g:fillCircle(x, y, rr * (1.4 + charge))
					end
				end
			end
		end
		drawGreatEye(g, S2, cx, cy, sc, t)
		if S2[11] == 1 then -- dizzy stars over it
			g:fillStyle(P.star[2], 1)
			for i = 0, 2 do
				local q = t * 0.12 + i * 2.1
				local x, y = cx + math.cos(q) * r * 0.9, cy - r - 10 + math.sin(q) * 6
				g:fillTriangle(x - 4, y, x + 4, y, x, y - 6)
				g:fillTriangle(x - 4, y - 3, x + 4, y - 3, x, y + 3)
			end
		end
		if flash then
			g:fillStyle(0xffffff, 0.3)
			fan(g, cx, cy, shape(1))
		end
	end
	--- The heart's attacks: behind = the warnings under it (FLATLINE's monitor, lash lines, claw marks), else in front.
	local function heartFx(g, v, behind)
		local t = v.t
		if behind then
			local F = v.ft
			if F then -- FLATLINE: the monitor's grid and its trace
				local fx, phase, ft, beats, at = F[1], F[2], F[3], F[4], F[5]
				local FL = CC.FLAT
				local a = math.min(1, at / 30)
				g:lineStyle(1, 0x1a8a4a, 0.25 * a)
				for x = -300, 300, 30 do g:lineBetween(x, -300, x, 10) end
				for y = -300, 10, 30 do g:lineBetween(-300, y, 300, y) end
				if phase == "trace" and fx > -300 then
					local pts = {}
					for x = -300, fx, 3 do table.insert(pts, pt(x, K.ecgY(x, beats))) end
					table.insert(pts, pt(fx, K.ecgY(fx, beats)))
					g:lineStyle(7, 0x1aff6a, 0.25)
					g:strokePoints(pts)
					g:lineStyle(2.5, 0x8affb0, 1)
					g:strokePoints(pts)
					local h = pts[#pts]
					g:fillStyle(0xffffff, 1)
					g:fillCircle(h.x, h.y, 3.5)
					g:fillStyle(0x5aff8a, 0.4)
					g:fillCircle(h.x, h.y, 10)
					for _, b in beats do
						if b[2] < FL.burn then
							g:fillStyle(0x5aff8a, 0.3 * (1 - b[2] / FL.burn))
							g:fillRect(b[1] - FL.w, FL.base - FL.spike, FL.w * 2, FL.spike - FL.base)
						end
					end
				elseif phase == "flat" then
					local on, blink = ft >= FL.clear, t % 6 < 3
					g:lineStyle(on and 14 or 6, on and 0xb8ffd0 or 0x1aff6a, on and 0.5 or (blink and 0.5 or 0.2))
					g:lineBetween(-300, FL.base, 300, FL.base)
					g:lineStyle(2.5, on and 0xffffff or 0x8affb0, 1)
					g:lineBetween(-300, FL.base, 300, FL.base)
					if on then
						g:lineStyle(2, 0xffffff, 0.9)
						for _ = 1, 6 do
							local x, y = -280 + math.random() * 560, -4
							for _ = 1, 4 do
								local nx, ny = x + (math.random() - 0.5) * 40, y - 8 - math.random() * 10
								g:lineBetween(x, y, nx, ny)
								x, y = nx, ny
							end
						end
					end
				end
			end
			for _, L in v.la or {} do
				local s, y, lt = L[1], L[2], L[3]
				if lt >= 0 and lt < v.lw then
					local k = lt / v.lw
					g:fillStyle(P.vein[3], (0.08 + 0.14 * k) * (t % 8 < 4 and 1 or 0.5))
					g:fillRect(-300, y - CC.LASH.h, 600, CC.LASH.h * 2)
					g:fillStyle(P.vein[4], 0.6 * k)
					g:fillCircle(-s * 300, y, 10 + 14 * k)
				end
			end
			for _, G in v.gr or {} do
				if G[2] < v.gw then
					local k = G[2] / v.gw
					g:fillStyle(0x000000, 0.5 + 0.3 * k)
					g:fillEllipse(G[1], -1, CC.GRASP.w * (0.6 + 0.6 * k), 8)
					g:lineStyle(1, P.glow[2], 0.7 * k)
					g:strokeEllipse(G[1], -1, CC.GRASP.w * 1.3, 11)
				end
			end
			return
		end
		for _, L in v.la or {} do -- the whipping vein
			local s, y, lt, lx = L[1], L[2], L[3], L[4]
			if lt >= v.lw then
				local x0 = -s * 300
				local pts = {}
				for k = 0, 12 do
					local q = k / 12
					table.insert(pts, pt(lerp(x0, lx, q), y + math.sin(q * 9 - t * 0.6) * 8 * (1 - q)))
				end
				g:lineStyle(CC.LASH.h * 1.6, P.out, 1)
				g:strokePoints(pts)
				g:lineStyle(CC.LASH.h, P.vein[2], 1)
				g:strokePoints(pts)
				g:lineStyle(4, P.vein[4], 1)
				g:strokePoints(pts)
				g:fillStyle(P.vein[4], 1)
				g:fillCircle(lx, y, CC.LASH.h * 0.7)
			end
		end
		for _, R in v.vr or {} do -- HEARTBEAT's rings of dark force
			local seg = 48
			for i = 0, seg - 1 do
				local q0, q1 = i / seg * math.pi * 2, (i + 1) / seg * math.pi * 2
				local mid = (q0 + q1) / 2
				if not (math.abs(wrap(mid - R[4])) < CC.PULSE.gap or math.abs(wrap(mid - R[5])) < CC.PULSE.gap) then
					for _, L in { { 18, 0x000000, 0.6 }, { 9, P.glow[1], 0.9 }, { 3, P.glow[3], 1 } } do
						g:lineStyle(L[1], L[2], L[3])
						g:lineBetween(R[1] + math.cos(q0) * R[3], R[2] + math.sin(q0) * R[3], R[1] + math.cos(q1) * R[3], R[2] + math.sin(q1) * R[3])
					end
				end
			end
		end
		for _, G in v.gr or {} do -- claws of shadow
			if G[2] >= v.gw then
				local up = math.min(1, (G[2] - v.gw) / 6) * (G[2] > v.gw + CC.GRASP.up and math.max(0, 1 - (G[2] - v.gw - CC.GRASP.up) / 14) or 1)
				local h = CC.GRASP.h * up
				for _, c in { { -14, -0.25, 9 }, { 0, 0, 11 }, { 14, 0.25, 9 } } do
					local bx = G[1] + c[1]
					local tx, ty, w = bx + c[2] * h, -h, c[3]
					g:fillStyle(P.out, 1)
					g:fillTriangle(bx - w - 2, 0, bx + w + 2, 0, tx, ty - 4)
					g:fillStyle(P.shade[3], 1)
					g:fillTriangle(bx - w, 0, bx + w, 0, tx, ty)
					g:fillStyle(P.glow[2], 0.8)
					g:fillTriangle(bx - 2, -h * 0.2, bx + 2, -h * 0.2, tx, ty + 6)
				end
			end
		end
		if v.gz then -- THE GAZE
			local Z = v.gz
			local ex, ey = Z[1] + Z[3] * 720, Z[2] + Z[4] * 720
			if Z[5] == "aim" or Z[5] == "lock" then
				g:lineStyle(Z[5] == "lock" and 3 or 1.5, P.eye[3], Z[5] == "lock" and ((t % 4 < 2) and 1 or 0.4) or 0.6)
				g:lineBetween(Z[1], Z[2], ex, ey)
			elseif Z[5] == "fire" then
				for _, L in { { CC.GAZE.w * 3, P.eye[2], 0.35 }, { CC.GAZE.w * 1.8, P.eye[3], 0.85 }, { CC.GAZE.w * 0.7, P.eye[5], 1 } } do
					g:lineStyle(L[1], L[2], L[3])
					g:lineBetween(Z[1], Z[2], ex, ey)
				end
			end
		end
		for _, w in v.hw or {} do
			local a = 1 - w[3] / CC.HSLAM.wave.life
			g:fillStyle(P.glow[1], 0.5 * a)
			g:fillEllipse(w[1], -8, 26, 22)
			g:fillStyle(P.glow[3], 0.8 * a)
			g:fillEllipse(w[1], -10, 10, 14)
		end
		for i, b in v.bo or {} do -- VOID BOLTS
			local r = CC.BOLT.r
			for k, p in b[3] do
				g:fillStyle(P.glow[1], 0.25 * k / #b[3])
				g:fillCircle(p[1], p[2], r * (0.4 + 0.6 * k / #b[3]))
			end
			g:fillStyle(P.glow[2], 0.3)
			g:fillCircle(b[1], b[2], r * 1.7)
			g:fillStyle(P.glow[3], 1)
			g:fillCircle(b[1], b[2], r + 1.5)
			g:fillStyle(0x000000, 1)
			g:fillCircle(b[1], b[2], r - 1)
			g:lineStyle(1, P.glow[2], 0.9)
			g:strokeEllipse(b[1], b[2], r * 2.6 * math.abs(math.cos(t * 0.2 + i)), r * 2.6)
		end
	end
	--- The live layer inside him: the swallowed stars in the walls, veins of light, sludge drips, the heart, the flood.
	local function drawInside(g, v, flash)
		local t, S2 = v.t, v.hs2
		local bk = S2[3]
		local R = seeded(57)
		for i = 0, 45 do
			local x, y = (R() * 2 - 1) * 620, -440 + R() * 400
			local a = 0.25 + 0.35 * math.abs(math.sin(t * 0.02 + i))
			if not (math.abs(x) < 120 and y > -260) then
				g:fillStyle(P.star[2], a * 0.25)
				g:fillCircle(x, y, 5 + (i % 3))
				g:fillStyle(i % 5 ~= 0 and P.star[3] or P.star[2], a)
				g:fillRect(x - 1, y - 1, 2 + (i % 4 == 0 and 1 or 0), 2)
			end
		end
		for i, vv in { { -640, -300 }, { -560, -60 }, { -380, -440 }, { 640, -280 }, { 560, -40 }, { 380, -440 } } do -- veins to the heart
			local pts = {}
			for k = 0, 10 do
				local q = k / 10
				table.insert(pts, pt(lerp(vv[1], S2[1], q) + math.sin(q * 6 + i + t * 0.02) * 16 * (1 - q), lerp(vv[2], S2[2], q) + math.cos(q * 5 + i) * 20 * (1 - q)))
			end
			g:lineStyle(11, 0x000000, 0.7)
			g:strokePoints(pts)
			g:lineStyle(7, P.vein[1], 1)
			g:strokePoints(pts)
			g:lineStyle(2, P.vein[2], 0.35 + bk * 0.45)
			g:strokePoints(pts)
			local lit = (t * 0.012 + (i - 1) * 0.37) % 1
			local p = pts[math.min(11, math.floor(lit * 11) + 1)]
			g:fillStyle(P.vein[3], 0.25)
			g:fillCircle(p.x, p.y, 7)
			g:fillStyle(P.vein[4], 0.8)
			g:fillCircle(p.x, p.y, 2.5)
		end
		if bk > 0.05 then -- the flesh throbs with each beat
			g:lineStyle(160, 0x8a0a1a, 0.12 * bk)
			g:strokeEllipse(0, -170, 1300, 760)
		end
		local steps = S.lastT >= 0 and math.clamp(t - S.lastT, 0, 4) or 1 -- black sludge dripping from the roof
		S.lastT = t
		for _ = 1, steps do
			if math.random() < 1 / 7 then
				local x = (math.random() * 2 - 1) * 560
				table.insert(S.drips, { x = x, y = -420 + (x / 640) * (x / 640) * 110, v = 0 })
			end
			local keep = {}
			for _, d in S.drips do
				d.v = math.min(8, d.v + 0.25)
				d.y += d.v
				if d.y < (math.abs(d.x) < 265 and -2 or 300) then table.insert(keep, d) end
			end
			S.drips = keep
		end
		for _, d in S.drips do
			g:fillStyle(0x000000, 1)
			g:fillEllipse(d.x, d.y, 5, 8 + d.v)
		end
		heartFx(g, v, true)
		if S2[14] == 1 then -- the heart bleeding black sludge
			for i = 0, 3 do
				local sx, w = S2[1] + (i - 1.5) * 26 + math.sin(t * 0.2 + i) * 3, 10 + (i % 2) * 6
				g:fillStyle(0x000000, 1)
				g:fillRect(sx - w / 2, S2[2], w, -S2[2] + 4)
			end
		end
		S2.tears = v.ht
		drawCorruptedHeart(g, v, S2, flash)
		heartFx(g, v, false)
		local flood = S2[13]
		if flood > 0 then -- the flood of sludge, rising
			local top = -flood
			g:fillStyle(0x040108, 1)
			for x = -900, 880, 20 do g:fillRect(x, top + math.sin(x * 0.03 + t * 0.15) * 6, 21, 900) end
			g:lineStyle(1.5, 0x4a3a5a, 0.7)
			for i = 0, 13 do g:strokeCircle(-400 + ((i * 97 + t * 2) % 800), top + 10 + ((i * 53 + t) % 80), 3 + (i % 3) * 2) end
		end
	end

	--------------------------------------------------------------------------- in front
	function K.drawFront(g, bs)
		local v = bs.v
		local t = v.t
		local flash = bs.fl == 1
		local j = joints(v)
		if v.lost == 1 then
			if v.hs2 then drawInside(g, v, flash) end
		else
			if v.lost == 2 then -- the floor, broken by THE CHAOS
				local ruin = {}
				for _, id in v.ru or {} do ruin[id] = true end
				paintFloor(g, v.fw or FLOOR.x2, ruin)
			end
			if v.vi > 0.01 and v.scl > 0.01 then -- his hands
				local s = v.scl
				local melt = v.kg and v.kg[6] or 0
				g:setOffset(j.heart.x * (1 - s), j.heart.y * (1 - s), 0, s, s)
				local hs = { -1, 1 }
				for i, h in v.h do
					if melt <= 0.99 then drawHand(g, v, h, hs[i], j, flash and v.brk > 0) end
				end
				g:setOffset(0, 0, 0, 1, 1)
			end
			-- the maw waiting for you, and the sludge geyser out of his neck
			local m = v.hf and pt(v.hf[1], v.hf[2] + 20) or pt(0, -24)
			if v.hl == "maw" then
				for i = 0, 2 do
					g:lineStyle(2, P.glow[i + 1], 0.5 + 0.3 * math.sin(t * 0.1 + i))
					g:strokeEllipse(m.x, m.y, 70 + i * 18 + math.sin(t * 0.08 + i) * 6, 40 + i * 10)
				end
				local ay = m.y - 120 + math.sin(t * 0.12) * 7
				g:fillStyle(P.out, 1)
				g:fillTriangle(m.x - 15, ay - 3, m.x + 15, ay - 3, m.x, ay + 18)
				g:fillStyle(P.star[2], 1)
				g:fillTriangle(m.x - 11, ay - 1, m.x + 11, ay - 1, m.x, ay + 14)
			end
			if v.gy then
				local n = pt(j.heart.x, j.heart.y + CC.NECK.dy)
				local k, age = math.min(1, v.gy / 30), 90 - v.gy
				for _, sd in { -1, 1 } do
					local pts = {}
					for i = 0, 12 do
						local q = i / 12
						table.insert(pts, pt(n.x + sd * q * 230, n.y - math.sin(q * math.pi * 0.85) * 150 + q * q * 60 + math.sin(age * 0.3 + i) * 3))
					end
					g:lineStyle(26, 0x000000, 0.92 * k)
					g:strokePoints(pts)
					g:fillStyle(0x050208, 0.85 * k)
					g:fillEllipse(n.x + sd * 230, -4, 90 * math.min(1, age / 30), 12)
				end
				g:fillStyle(0x000000, 0.92 * k)
				g:fillEllipse(n.x, n.y - 10, 70, 40)
			end
			-- THE STAR KING's effects: the chaos (cracks, warnings, debris, rubble, shooting stars), the aura, beam, crown, death
			if v.ch then
				local pulse = 0.6 + 0.4 * math.sin(t * 0.15)
				for _, c in v.fk or {} do
					g:lineStyle(4, C.out, 0.9)
					for i = 2, #c do g:lineBetween(c[i - 1][1], c[i - 1][2], c[i][1], c[i][2]) end
					g:lineStyle(2, KC.fire[2], pulse)
					for i = 2, #c do g:lineBetween(c[i - 1][1], c[i - 1][2], c[i][1], c[i][2]) end
				end
				if v.cu then -- the warning: cracks glowing where it's about to go
					local W, k = v.cu[1], math.min(1, v.cu[2] / CC.QUAKE.warn)
					local fl = t % 8 < 4 and 1 or 0.5
					local function zig(x1, y1, x2, y2, n)
						local pts = {}
						for i = 0, n do
							local q = i / n
							local inner = (i > 0 and i < n) and 1 or 0
							table.insert(pts, pt(x1 + (x2 - x1) * q + (i % 2 == 1 and 4 or -4) * inner, y1 + (y2 - y1) * q + (i % 2 == 1 and 3 or -3) * inner))
						end
						g:lineStyle(5, C.out, 1)
						g:strokePoints(pts)
						g:lineStyle(2.5, KC.fire[3], fl * (0.4 + 0.6 * k))
						g:strokePoints(pts)
					end
					if type(W) == "string" then
						local p = W == "ledgeL" and LEDGES[1] or LEDGES[2]
						zig(p.x1 + 6, p.y + 2, p.x2 - 6, p.y + 6, 7)
						zig((p.x1 + p.x2) / 2, p.y, (p.x1 + p.x2) / 2 + 10, p.y + 40 * k, 4)
						g:fillStyle(KC.fire[2], 0.15 * k * fl)
						g:fillRect(p.x1, p.y - 4, p.x2 - p.x1, 16)
					else
						local fw = v.fw or FLOOR.x2
						for _, sd in { -1, 1 } do
							local ex = sd * W
							zig(ex, -2, ex + sd * 6, 50, 6)
							g:fillStyle(KC.fire[2], 0.18 * k * fl)
							g:fillRect(sd > 0 and ex or -fw, -6, fw - W, 10)
						end
					end
				end
				for _, d in v.db or {} do
					local c, s = math.cos(d[3]) * d[4], math.sin(d[3]) * d[4]
					g:fillStyle(C.out, 0.9)
					g:fillTriangle(d[1] - c, d[2] - s, d[1] + s, d[2] - c, d[1] + c * 0.6, d[2] + s * 0.6)
					g:fillStyle(d[5], 1)
					g:fillTriangle(d[1] - c * 0.8, d[2] - s * 0.8, d[1] + s * 0.8, d[2] - c * 0.8, d[1] + c * 0.4, d[2] + s * 0.4)
				end
				local rock, shoot = CC.CHAOS.rock, CC.CHAOS.shoot
				for _, z in v.cz or {} do
					if z[1] == "rock" then
						local zx, zy, zt, zc = z[2], z[3], z[4], z[5]
						local k = math.min(1, zt / rock.warn)
						g:fillStyle(0x000000, 0.3 + 0.3 * k)
						g:fillEllipse(zx, -2, rock.w * 2 * (0.5 + k), 8)
						if zt < rock.warn then
							g:lineStyle(2, 0xff5a3a, t % 8 < 4 and 0.9 or 0.4)
							g:strokeEllipse(zx, -2, rock.w * 2.6, 12)
						else
							local w = rock.w
							g:fillStyle(C.out, 1)
							g:fillPoints({ pt(zx - w, zy - w * 0.4), pt(zx - w * 0.3, zy - w), pt(zx + w, zy - w * 0.6), pt(zx + w * 0.7, zy + w), pt(zx - w * 0.6, zy + w * 0.8) })
							g:fillStyle(zc, 1)
							g:fillPoints({ pt(zx - w * 0.8, zy - w * 0.3), pt(zx - w * 0.2, zy - w * 0.8), pt(zx + w * 0.8, zy - w * 0.5), pt(zx + w * 0.5, zy + w * 0.7), pt(zx - w * 0.4, zy + w * 0.6) })
						end
					else
						local x0, y0, x1, y1, zt, hx, hy = z[2], z[3], z[4], z[5], z[6], z[7], z[8]
						if zt < shoot.warn then
							g:lineStyle(zt > shoot.warn - 12 and 3 or 1.5, 0xffe070, t % 6 < 3 and 0.8 or 0.35)
							g:lineBetween(x0, y0, x1, y1)
						elseif hx then
							local dx, dy = x1 - x0, y1 - y0
							local d = hypot(dx, dy)
							local ux, uy = dx / d, dy / d
							g:lineStyle(14, 0xff9a3a, 0.35)
							g:lineBetween(hx, hy, hx - ux * 120, hy - uy * 120)
							g:lineStyle(5, 0xffe070, 0.9)
							g:lineBetween(hx, hy, hx - ux * 90, hy - uy * 90)
							g:fillStyle(0xffffff, 1)
							g:fillCircle(hx, hy, 9)
							g:fillStyle(0xffe070, 0.5)
							g:fillCircle(hx, hy, 18)
						end
					end
				end
			end
			local kg = v.kg
			if kg then
				local H = j.head
				if kg[3] == 1 and v.hg == 0 and v.dy == 0 then -- a crown of fire round his head
					for i = 0, 13 do
						local q = i / 14 * math.pi * 2 + t * 0.03
						local L = 70 + 16 * math.abs(math.sin(t * 0.2 + i))
						g:fillStyle(KC.fire[i % 3 + 1], 0.18)
						g:fillTriangle(H.x + math.cos(q - 0.12) * 52, H.y + math.sin(q - 0.12) * 52, H.x + math.cos(q + 0.12) * 52, H.y + math.sin(q + 0.12) * 52, H.x + math.cos(q) * L, H.y + math.sin(q) * L)
					end
				end
				local Bm = v.cb
				if Bm then -- CROWN BEAM
					local ex, ey = Bm[1] + Bm[3] * 780, Bm[2] + Bm[4] * 780
					if Bm[5] == "aim" or Bm[5] == "lock" then
						g:lineStyle(Bm[5] == "lock" and 3 or 1.5, KC.gold[4], Bm[5] == "lock" and ((t % 4 < 2) and 1 or 0.4) or 0.6)
						g:lineBetween(Bm[1], Bm[2], ex, ey)
					elseif Bm[5] == "fire" then
						local w = CC.CBEAM.w
						for _, L in { { w * 3.4, KC.gem[1], 0.3 }, { w * 2.4, KC.gem[3], 0.5 }, { w * 1.5, KC.gem[2], 0.85 }, { w * 0.6, 0xffffff, 1 } } do
							g:lineStyle(L[1], L[2], L[3])
							g:lineBetween(Bm[1], Bm[2], ex, ey)
						end
						g:fillStyle(0xffffff, 0.9)
						g:fillCircle(Bm[1], Bm[2], 14 + math.sin(t * 0.8) * 3)
					end
				end
				if v.fc then -- the thrown crown
					local fx, fy, fa = v.fc[1], v.fc[2], v.fc[3]
					for i = 1, 4 do
						g:fillStyle(KC.gem[i % 3 + 1], 0.12)
						g:fillCircle(fx - math.cos(fa) * i * 6, fy, 40 - i * 5)
					end
					crown(g, fx, fy + 20, 1, fa, 1)
				end
				if v.bf and v.bf[3] < 90 then -- the head bursting: a ball of molten light
					local k = v.bf[3] / 90
					local r, a = 30 + 170 * math.sqrt(k), 1 - k
					for _, L in { { r * 1.3, KC.lava[1], 0.5 }, { r, KC.lava[2], 0.7 }, { r * 0.75, KC.lava[3], 0.85 }, { r * 0.5, KC.lava[4], 1 }, { r * 0.28, KC.lava[5], 1 } } do
						g:fillStyle(L[2], L[3] * a)
						g:fillCircle(v.bf[1], v.bf[2], L[1])
					end
					g:lineStyle(6, KC.lava[4], a)
					g:strokeCircle(v.bf[1], v.bf[2], r * 1.5)
				end
				if kg[7] > 0 then -- the pool of lava he melts into
					local k = kg[7]
					local w = 80 + 420 * k
					local fade = v.dy > CC.MOLT.stars + 80 and math.max(0, 1 - (v.dy - CC.MOLT.stars - 80) / 80) or 1
					g:fillStyle(KC.lava[1], 0.9 * fade)
					g:fillEllipse(0, -1, w, 16)
					g:fillStyle(KC.lava[3], 0.9 * fade)
					g:fillEllipse(0, -2, w * 0.9, 11)
					g:fillStyle(KC.lava[4], 0.8 * fade)
					g:fillEllipse(0, -3, w * 0.6, 6)
					g:fillStyle(KC.lava[5], 0.7 * fade)
					for i = 0, 5 do g:fillCircle(((i * 71 + t) % w) - w / 2, -4, 2 + (t + i * 7) % 4) end
				end
			end
		end
		-- the effects in front: meteors, waves, the well, constellation, the sun and its rings, comets, the planet, the moons, the flare, the stars
		for _, m in v.me or {} do
			local tx, mt, mx, my, side = m[1], m[2], m[3], m[4], m[5]
			if mt >= 0 then
				local f = mt - v.mw
				if f < 0 then
					local q = mt / v.mw
					g:fillStyle(0xff7a20, (0.25 + 0.4 * q) * (t % 6 < 3 and 1 or 0.6))
					g:fillEllipse(tx, -1, 44 + 16 * q, 8)
					g:lineStyle(1, 0xffd040, 0.6)
					g:strokeEllipse(tx, -1, 60 * (1 - q) + 20, 10)
				elseif f < CC.FALL.fall then
					comet(g, mx, my, side * 150 / CC.FALL.fall, 440 / CC.FALL.fall, 15, { 0xff5a1a, 0xffa040, 0xfff0b0 })
				end
			end
		end
		for _, w in v.wv or {} do
			local a = 1 - w[3] / CC.SLAM.wave.life
			g:fillStyle(C.crystal[2], 0.5 * a)
			g:fillEllipse(w[1], -8, 26, 22)
			g:fillStyle(0xffffff, 0.8 * a)
			g:fillEllipse(w[1], -10, 10, 14)
		end
		if v.wl then
			local W = v.wl
			local r = 26 * W[3]
			for i = 0, 2 do
				g:lineStyle(2, C.disk[i + 2], 0.7)
				g:strokeEllipse(W[1], W[2], (r + 14 + i * 8) * 2 * (1 + 0.1 * math.sin(t * 0.3 + i)), (r + 4 + i * 3) * 2 * 0.5)
			end
			g:fillStyle(C.shell[1], 0.25)
			g:fillCircle(W[1], W[2], r * 2.2)
			g:fillStyle(0x000000, 1)
			g:fillCircle(W[1], W[2], r)
			g:lineStyle(2, 0xffffff, 0.8)
			g:strokeCircle(W[1], W[2], r + 1)
		end
		if v.cn then
			local pts, ct, W = v.cn[1], v.cn[2], v.cn[3]
			local every, fireT = 8, 22
			local fire = ct >= W and ct < W + fireT
			for i = 1, #pts - 1 do
				local p, q = pts[i], pts[i + 1]
				if ct > i * every then
					if fire then
						for _, L in { { 14, C.star[1], 0.35 }, { 7, C.star[2], 0.9 }, { 2, 0xffffff, 1 } } do
							g:lineStyle(L[1], L[2], L[3])
							g:lineBetween(p[1], p[2], q[1], q[2])
						end
					else
						local k = math.min(1, (ct - i * every) / 10)
						g:lineStyle(1, C.star[2], (0.35 + 0.45 * (t % 8 < 4 and 1 or 0.5)) * k)
						g:lineBetween(p[1], p[2], lerp(p[1], q[1], k), lerp(p[2], q[2], k))
					end
				end
			end
			for i, p in pts do
				if ct >= (i - 1) * every then starShape(g, p[1], p[2], 7 + (fire and 3 or 0), t * 0.05 + i, 1) end
			end
		end
		if v.nv then
			local N = v.nv
			local r = 6 + 30 * N[3]
			g:fillStyle(0xff7a20, 0.2)
			g:fillCircle(N[1], N[2], r * 2.2)
			g:fillStyle(0xffb040, 0.6)
			g:fillCircle(N[1], N[2], r * 1.3)
			g:fillStyle(0xfff0b0, 1)
			g:fillCircle(N[1], N[2], r * (0.9 + 0.1 * math.sin(t * 0.6)))
			corona(g, N[1], N[2], r, { 0xff8a20, 0xffc040, 0xfff0b0 }, 1, t, 14)
		end
		for _, R in v.rg or {} do -- SUPERNOVA's rings of fire
			local seg = 48
			for i = 0, seg - 1 do
				local q0, q1 = i / seg * math.pi * 2, (i + 1) / seg * math.pi * 2
				local mid = (q0 + q1) / 2
				if not (math.abs(wrap(mid - R[4])) < CC.NOVA.gap or math.abs(wrap(mid - R[5])) < CC.NOVA.gap) then
					for _, L in { { 16, 0xff5a1a, 0.35 }, { 8, 0xffb040, 0.85 }, { 3, 0xfff0b0, 1 } } do
						g:lineStyle(L[1], L[2], L[3])
						g:lineBetween(R[1] + math.cos(q0) * R[3], R[2] + math.sin(q0) * R[3], R[1] + math.cos(q1) * R[3], R[2] + math.sin(q1) * R[3])
					end
				end
			end
		end
		for _, c in v.cm or {} do comet(g, c[1], c[2], c[3], c[4], 11, { 0x8a5aff, 0xc8a8ff, 0xffffff }) end
		if v.bl then drawPlanet(g, v.bl) end
		for _, m in v.mn or {} do
			local r = CC.MOONS.r
			for i, p in m[5] do
				g:fillStyle(C.moon[3], 0.12 * i / #m[5])
				g:fillCircle(p[1], p[2], r * 0.8)
			end
			g:fillStyle(0xe0e8ff, 0.15)
			g:fillCircle(m[1], m[2], r * 1.3)
			g:fillStyle(C.star[2], 0.18)
			g:fillCircle(m[1], m[2], r * 0.9)
			g:lineStyle(2, C.star[2], 0.7)
			g:strokeCircle(m[1], m[2], r * 1.05 + math.sin(t * 0.4) * 2)
			crescent(g, m[1], m[2], r, m[4], false, m[3])
		end
		if v.fl then
			local F = v.fl
			local s, fy, fx, ft = F[1], F[2], F[3], F[4]
			local FL = CC.FLARE
			if ft < FL.warn then
				local k = ft / FL.warn
				g:fillStyle(0xffb040, 0.08 + 0.12 * k * (t % 8 < 4 and 1 or 0.5))
				g:fillRect(-300, fy - FL.h, 600, FL.h * 2)
				g:fillStyle(0xfff0b0, 0.5 * k)
				g:fillCircle(-s * 300, fy, 12 + 16 * k)
			else
				local x1, x2 = math.min(-s * 300, fx), math.max(-s * 300, fx)
				for _, L in { { FL.h * 1.4, 0xff7a20, 0.3 }, { FL.h, 0xffb040, 0.8 }, { FL.h * 0.45, 0xfff0b0, 1 } } do
					g:fillStyle(L[2], L[3])
					g:fillRect(x1, fy - L[1], x2 - x1, L[1] * 2)
				end
				g:fillStyle(0xffffff, 1)
				g:fillCircle(fx, fy, FL.h * 0.8)
			end
		end
		for _, s in v.s or {} do
			local sx, sy, st, life, trail, id = s[1], s[2], s[3], s[4], s[5], s[6]
			for i, p in trail do
				local q = i / #trail
				g:fillStyle(st == "shot" and 0xffe070 or 0xfff8e0, 0.5 * q)
				g:fillCircle(p[1], p[2], 2 + q * (st == "shot" and 7 or 4))
			end
			local fade = (st == "free" and life < 120) and (life % 10 < 5 and 0.4 or 1) or 1
			g:fillStyle(C.star[2], 0.18 * fade)
			g:fillCircle(sx, sy, 26 + math.sin(t * 0.15 + id) * 4)
			starShape(g, sx, sy, STAR.r, t * (st == "shot" and 0.4 or 0.04), fade)
			if st == "free" and t % 50 < 25 then -- a little arrow: hit me
				g:fillStyle(0xffffff, 0.9)
				g:fillTriangle(sx - 5, sy - 30, sx + 5, sy - 30, sx, sy - 23)
			end
		end
		-- the death: cracks of light out of him, then the freed stars and their constellations, then the new star
		local d = v.dy
		if d > 0 and v.lost == 0 and not v.hl and v.cw == 0 and d >= CC.DIE.crack and d < CC.DIE.flash then
			local h = j.heart
			local n = math.min(12, (d - CC.DIE.crack) // 8)
			local R = seeded(3)
			for _ = 1, n do
				local q, L = R() * math.pi * 2, 120 + R() * 220
				g:lineStyle(4, 0xfff0b0, 0.35)
				g:lineBetween(h.x, h.y, h.x + math.cos(q) * L * v.scl, h.y + math.sin(q) * L * v.scl)
				g:lineStyle(1.5, 0xffffff, 0.9)
				g:lineBetween(h.x, h.y, h.x + math.cos(q) * L * v.scl, h.y + math.sin(q) * L * v.scl)
			end
		end
		if v.fr then
			local link = d > 0 and math.min(1, (d - (v.cw == 1 and CC.MOLT.stars or CC.DIE.flash) - 60) / 80) or 1
			if link > 0 and v.lk then
				g:lineStyle(1, 0xffe070, 0.45 * link)
				for _, L in v.lk do
					local a, b = v.fr[L[1]], v.fr[L[2]]
					if a and b then g:lineBetween(a[1], a[2], b[1], b[2]) end
				end
			end
			for i, s in v.fr do
				g:fillStyle(s[4], 0.5 + 0.5 * math.abs(math.sin(t * 0.05 + i)))
				g:fillRect(s[1] - s[3] / 2, s[2] - s[3] / 2, s[3] + 1, s[3] + 1)
			end
			local nb = v.ns and pt(0, -150) or j.heart
			g:fillStyle(0xfff0b0, 0.2)
			g:fillCircle(nb.x, nb.y, 18 + math.sin(t * 0.1) * 3)
			starShape(g, nb.x, nb.y, 8, t * 0.02, 1)
		end
	end

	--------------------------------------------------------------------------- over the whole screen: the cutscenes' iris and black, the flashes
	function K.drawScreen(g, bs, _, viewOf)
		local v = bs.v
		local cut = v.cut
		if cut and cut[1] == "dive" then -- the picture closes to a ring round his mouth, black, then opens round the heart
			local D = CC.DIVE_IN
			local ct = cut[2]
			local function ease(k)
				k = clamp(k, 0, 1)
				return k * k * (3 - 2 * k)
			end
			local r, at
			if ct < D.pull then
				r = lerp(560, 22, ease(ct / D.pull))
				at = v.hf and pt(v.hf[1], v.hf[2] + 20) or pt(0, -24)
			elseif ct < D.black then
				r = 0
				at = pt(0, -150)
			else
				r = lerp(0, 600, ease((ct - D.black) / (D.open - D.black)))
				at = v.hs2 and pt(v.hs2[1], v.hs2[2]) or pt(0, -122)
			end
			if r < 600 then
				local sx, sy = viewOf(at.x, at.y)
				g:lineStyle(1600, 0x000000, 1)
				g:strokeCircle(sx, sy, r + 800)
				if r > 1 then
					g:lineStyle(3, P.glow[2], 0.8)
					g:strokeCircle(sx, sy, r)
				end
			end
			if ct >= D.pull and ct < D.black + 6 then -- the fall: violet streaks rushing past
				local R = seeded(ct * 7)
				for i = 0, 25 do
					local x, y, L = R() * 640, (R() * 720 - (ct * 18) % 720), 30 + R() * 80
					g:fillStyle(({ P.glow[1], P.glow[2], P.vein[3] })[i % 3 + 1], 0.6)
					g:fillRect(x, (y + 720) % 720 - 180, 2, L)
				end
			end
		elseif cut and cut[1] == "burst" then -- black as the flood closes over, opening again outside
			local B2 = CC.BURST
			local ct = cut[2]
			local dark = ct < B2.out and math.max(0, (ct - (B2.rise[2] - 20)) / 20) or math.max(0, 1 - (ct - B2.out) / 14)
			if dark > 0 then
				g:fillStyle(0x000000, math.min(1, dark))
				g:fillRect(0, 0, 640, 360)
			end
		end
		if v.wt > 0 then
			g:fillStyle(0xffffff, v.wt / 40)
			g:fillRect(0, 0, 640, 360)
		end
	end
end

return Draw
