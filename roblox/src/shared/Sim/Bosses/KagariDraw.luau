-- KAGARI on the players' screens (client only): the web game's drawing code from kagariBossStage.js, kagariBrick.js
-- and kagariNeon.js, line by line through client/Gfx, from the state Kagari.snapView sends (`bs.v`).
--   drawSky    - the searchlights over the city, the rival's kanji signs in the skyline (VANTA / GNASH)
--   draw       - behind the roof's front: the billboard's flicker, the rival's neon, the marks, the fin, the webs, the
--                hands, the storm's tells, the silk, his afterimages and HIM (the hunter in his mask, or the KAIJU)
--   drawFront  - over the roof: the masks circling / falling, the aim lines, slash arcs, foxfire, crescents, feathers,
--                walls, webs, the cyclone, the gaze, waves, rocks and bricks, the core beam, the RAIJIN / DOKU / YAMI
--                effects (the web game's Sprite Fusion effects, drawn here as plain shapes), the NEON mask's effects,
--                the demon ghosts, STUNNED, the sign and the vent, the rain's splashes
--   drawScreen - the rain, the CLASH panels, the letterbox, the mask CUT-IN, the sound words, flashes, IMPACT FRAMES,
--                speed lines, the subtitles, the Japanese line and the NEON RESONANCE meter

local Draw = {}

local INK = 0x07060c
local C = {
	roof = { 0x4a4a58, 0x3a3a48, 0x2a2a36, 0x1c1c26, 0x121218 },
	suit = 0x16161e, suit2 = 0x262634, shirt = 0xe8eaf2, shirt2 = 0xa8acc0, tie = 0xc0182a, skin = 0xf2cfae, skin2 = 0xc89878,
	hair = 0x101018, red = 0xe0203a, coat = 0x1e1a26, coat2 = 0x34303e, blade = 0xdfe6f2, bladeD = 0x8a96aa, tsuba = 0xd4a43a, wrap = 0x2a1a3a, belt = 0x3a2618,
	hide = 0x23302c, plate = 0x3e524a, plate2 = 0x5a7064, muscle = 0xb0263a, muscle2 = 0xe04a4a, bone = 0xe8e0cc, core = { 0xffffff, 0xfff0a0, 0xffa030, 0xff5a1a }, eye = 0xffe040,
}
-- HLB - HIT LIKE A BRICK's look: his colours while he wears it
local HLB_LOOK = { coat = 0x241a1a, coat2 = 0x3a2622, hair = 0xd8d0c8, red = 0xff7a2a, tie = 0x7a1a1a, suit = 0x1a1414, suit2 = 0x2a2020, wrap = 0x7a1a1a, tsuba = 0x5a4a44 }
local LEDGE = { y = -118, l = { -262, -168 }, r = { 168, 262 } }
-- where the background layers' points sit on the 640 x 360 sky picture (the capture's background camera: scroll 0, -20):
-- the searchlights (scroll 0.12, at 320, 250), the city's signs (scroll 0.3, at 320, 270)
local SKY = { x = 320, y = 252.4 }
local CITY = { x = 320, y = 276 }
local CITY_SIGNS = { { "ネ\nオ\nン", -300, -150 }, { "電\n光", -120, -175 }, { "悪\n魔", 60, -160 }, { "狩\n人", 230, -170 }, { "夜\n街", 380, -140 } }
local BARS = 30
local VIEW_W, VIEW_H = 640, 360
local STUN_COL = { 0xffd040, 0xff5a2a, 0xffffff }

local function lerp(a, b, k) return a + (b - a) * k end
local function clamp(v, a, b) return math.max(a, math.min(b, v)) end
local function hypot(x, y) return math.sqrt(x * x + y * y) end
local function pt(x, y) return { x = x, y = y } end
--- A string cut into lines of at most n characters (at spaces) - the subtitles wrap like the web game's.
local function wrapText(s, n)
	local lines, cur = {}, ""
	for w in string.gmatch(s, "%S+") do
		if #cur > 0 and #cur + 1 + #w > n then
			table.insert(lines, cur)
			cur = w
		else
			cur = #cur > 0 and (cur .. " " .. w) or w
		end
	end
	if #cur > 0 then table.insert(lines, cur) end
	return table.concat(lines, "\n")
end

function Draw.attach(K)
	local KC = K.C
	local MASKS, BELT, DM, CURSE, GAZE, THUNDER, CYCLONE, WALL, BEAM, SIGN, RIVALS, LANCE, ODRV, RES, VOIDH, CANNON =
		KC.MASKS, KC.BELT, KC.DM, KC.CURSE, KC.GAZE, KC.THUNDER, KC.CYCLONE, KC.WALL, KC.BEAM, KC.SIGN, KC.RIVALS, KC.LANCE, KC.ODRV, KC.RES, KC.VOIDH, KC.CANNON
	local col = C -- (the palette in use: C, or C with HLB's look)

	--- His skeleton from the snapshot (the sim's own joints()).
	local function jointsOf(v)
		local k, p = v.k, v.p
		local B = { k = { x = k[1], y = k[2], dir = k[3], size = k[5], form = k[6], sink = k[9],
			p = { lean = p[1], head = p[2], u1 = p[3], f1 = p[4], u2 = p[5], f2 = p[6], sw = p[7], t1 = p[8], s1 = p[9], t2 = p[10], s2 = p[11] } } }
		return K.joints(B)
	end
	local function rivalOn(v) return v.rv ~= nil and RIVALS[v.rv] and not RIVALS[v.rv].talk end
	local function rivalCols(v) return (RIVALS[v.rv] or RIVALS.vanta).cols end

	--- A filled polygon, fanned from its centre (his coat, hair and the like are not all convex).
	local function fan(g, pts)
		local cx, cy = 0, 0
		for _, q in pts do
			cx += q.x
			cy += q.y
		end
		cx, cy = cx / #pts, cy / #pts
		for i = 1, #pts do
			local a, b = pts[i], pts[i % #pts + 1]
			g:fillTriangle(cx, cy, a.x, a.y, b.x, b.y)
		end
	end
	--- An ink-outlined polygon.
	local function poly(g, pts, c, alpha)
		alpha = alpha or 1
		g:fillStyle(c, alpha)
		fan(g, pts)
		g:lineStyle(2, INK, alpha)
		g:strokePoints(pts, true)
	end
	--- Ink-outlined limb: a thick line in ink, then the colour on it, with round joints.
	local function limb(g, a, b, w, c)
		g:lineStyle(w + 3, INK, 1)
		g:lineBetween(a.x, a.y, b.x, b.y)
		g:fillStyle(INK, 1)
		g:fillCircle(a.x, a.y, (w + 3) / 2)
		g:fillCircle(b.x, b.y, (w + 3) / 2)
		g:lineStyle(w, c, 1)
		g:lineBetween(a.x, a.y, b.x, b.y)
		g:fillStyle(c, 1)
		g:fillCircle(a.x, a.y, w / 2)
		g:fillCircle(b.x, b.y, w / 2)
	end
	--- A flame (a teardrop of `c` with a white core), its base at (x, y).
	local function flame(g, x, y, w, h, t, c)
		if h < 1 then return end
		local wob = math.sin(t * 0.4) * w * 0.3
		g:fillStyle(c, 0.75)
		g:fillTriangle(x - w, y, x + w, y, x + wob, y - h)
		g:fillCircle(x, y - w * 0.4, w)
		g:fillStyle(0xffffff, 0.8)
		g:fillTriangle(x - w * 0.4, y, x + w * 0.4, y, x + wob * 0.5, y - h * 0.5)
	end

	--------------------------------------------------------------------------- his masks
	--- One of his masks (size s, facing d, tilted rot); `broken` = split down the middle (his death).
	local function drawMask(g, v, m, x, y, s, d, rot, broken)
		rot = rot or 0
		local cs, sn = math.cos(rot), math.sin(rot)
		local function P(px, py) return pt(x + (px * d * cs - py * sn) * s, y + (px * d * sn + py * cs) * s) end
		local look = m == "kaiju" and { col = C.bone, acc = 0x3a3028 } or MASKS[m]
		if not look then return end
		local t = v.t
		if m == "hlb" then poly(g, { P(-10, -10), P(10, -10), P(10, 10), P(-10, 10) }, look.col) end
		local face = { P(-9, -10), P(9, -10), P(10, 2), P(5, 11), P(-5, 11), P(-10, 2) }
		poly(g, face, look.col)
		if m == "raijin" then -- a navy oni-ish face, lightning-bolt brows, yellow eyes, a grin of fangs
			g:fillStyle(0xffe04a, 1)
			g:fillPoints({ P(-9, -8), P(-5, -6), P(-6, -4), P(-2, -4), P(-3, -7) })
			g:fillPoints({ P(9, -8), P(5, -6), P(6, -4), P(2, -4), P(3, -7) })
			g:fillStyle(0xfff4a0, 1)
			g:fillRect(P(5, -2).x - s, P(5, -2).y - s, 2 * s, 2 * s)
			g:fillRect(P(-5, -2).x - s, P(-5, -2).y - s, 2 * s, 2 * s)
			g:fillStyle(INK, 1)
			g:fillPoints({ P(-6, 4), P(6, 4), P(4, 8), P(-4, 8) })
			g:fillStyle(0xf2eef8, 1)
			local i = -4
			while i < 5 do
				g:fillPoints({ P(i, 4), P(i + 1.2, 4), P(i + 0.6, 6.5) })
				i += 2.5
			end
		elseif m == "doku" then -- a green plague face, purple goggle eyes, a respirator snout with two filters
			g:fillStyle(INK, 1)
			g:fillCircle(P(-4, -3).x, P(-4, -3).y, 2.6 * s)
			g:fillCircle(P(4, -3).x, P(4, -3).y, 2.6 * s)
			g:fillStyle(0xc86aff, 1)
			g:fillCircle(P(-4, -3).x, P(-4, -3).y, 1.6 * s)
			g:fillCircle(P(4, -3).x, P(4, -3).y, 1.6 * s)
			poly(g, { P(-4, 2), P(4, 2), P(3, 9), P(-3, 9) }, 0x2a3a22)
			g:fillStyle(0xc8ff4a, 1)
			g:fillCircle(P(-5, 7).x, P(-5, 7).y, 1.8 * s)
			g:fillCircle(P(5, 7).x, P(5, 7).y, 1.8 * s)
		elseif m == "yami" then -- a black face with one violet spiral eye and a thin ring
			g:lineStyle(1, 0x6a3aa8, 1)
			g:strokeCircle(P(0, 0).x, P(0, 0).y, 7 * s)
			for i = 0, 5 do
				local q, rr = i * 1.05 + t * 0.08, (1 + i * 0.7) * s
				g:fillStyle(i % 2 == 1 and 0xb06aff or 0xffffff, 1)
				g:fillCircle(P(0, -2).x + math.cos(q) * rr, P(0, -2).y + math.sin(q) * rr, 0.8 * s)
			end
			g:fillStyle(0xffffff, 1)
			g:fillCircle(P(0, -2).x, P(0, -2).y, 0.9 * s)
		elseif m == "fox" then
			g:fillStyle(look.acc, 1)
			g:fillPoints({ P(-2, -10), P(2, -10), P(0, -3) })
			g:fillPoints({ P(3, -1), P(9, -4), P(7, 0) })
			g:fillPoints({ P(-3, -1), P(-9, -4), P(-7, 0) })
			g:fillStyle(INK, 1)
			g:fillPoints({ P(2, -3), P(7, -5), P(6, -2) })
			g:fillPoints({ P(-2, -3), P(-7, -5), P(-6, -2) })
			g:fillStyle(look.acc, 1)
			g:fillPoints({ P(-2, 7), P(2, 7), P(0, 10) })
		elseif m == "shark" then
			g:fillStyle(INK, 1)
			g:fillPoints({ P(2, -5), P(8, -6), P(6, -2) })
			g:fillPoints({ P(-2, -5), P(-8, -6), P(-6, -2) })
			g:fillStyle(look.acc, 1)
			g:fillPoints({ P(-7, 3), P(7, 3), P(5, 8), P(-5, 8) })
			g:fillStyle(INK, 1)
			local i = -6
			while i < 6 do
				g:fillPoints({ P(i, 3), P(i + 1.5, 6), P(i + 3, 3) })
				i += 3
			end
			g:lineStyle(1, 0x2a6a88, 1)
			for k = 0, 2 do
				local a, b = P(-9 + k * 2, -2), P(-9 + k * 2, 2)
				g:lineBetween(a.x, a.y, b.x, b.y)
			end
		elseif m == "oni" then
			g:fillStyle(look.acc, 1)
			g:fillPoints({ P(-9, -7), P(-1, -5), P(-3, -3) })
			g:fillPoints({ P(9, -7), P(1, -5), P(3, -3) })
			g:fillStyle(0xfff0a0, 1)
			g:fillRect(P(3, -3).x - 1.5 * s, P(3, -3).y - s, 3 * s, 2 * s)
			g:fillRect(P(-3, -3).x - 1.5 * s, P(-3, -3).y - s, 3 * s, 2 * s)
			g:fillStyle(INK, 1)
			g:fillPoints({ P(-6, 4), P(6, 4), P(4, 9), P(-4, 9) })
			g:fillStyle(look.acc, 1)
			g:fillPoints({ P(-5, 4), P(-3, 4), P(-4, 9) })
			g:fillPoints({ P(5, 4), P(3, 4), P(4, 9) })
		elseif m == "neon" then -- a black face traced in a neon tube, split down the middle, pink slash eyes, a zig-zag grin
			local c1, c2, on = v.rv == "gnash" and 0xc8ff3a or 0x3af0ff, 0xff3ab8, (t % 97) > 3
			g:lineStyle(math.max(1, 1.2 * s), c1, on and 1 or 0.4)
			g:strokePoints(face, true)
			local a1, b1 = P(0, -10), P(-1, 11)
			g:lineBetween(a1.x, a1.y, b1.x, b1.y)
			g:lineStyle(math.max(1, 1.4 * s), c2, on and 1 or 0.5)
			for _, sd in { -1, 1 } do
				local e0, e1 = P(sd * 2.5, -4), P(sd * 8, -6)
				g:lineBetween(e0.x, e0.y, e1.x, e1.y)
			end
			g:lineStyle(math.max(1, s), c1, on and 1 or 0.4)
			local z = P(-6, 5)
			for i = 1, 6 do
				local z2 = P(-6 + i * 2, i % 2 == 1 and 7.5 or 5)
				g:lineBetween(z.x, z.y, z2.x, z2.y)
				z = z2
			end
		elseif m == "hlb" then -- a face of red bricks and mortar, two narrow slits, a crack
			g:lineStyle(1, 0xffd8a8, 0.8)
			for _, yy in { -5, 0, 5 } do
				local a1, b1 = P(-9.5, yy), P(9.5, yy)
				g:lineBetween(a1.x, a1.y, b1.x, b1.y)
			end
			for _, q in { { 0, -10, -5 }, { -5, -5, 0 }, { 5, -5, 0 }, { 0, 0, 5 }, { -4, 5, 10 }, { 4, 5, 10 } } do
				local a1, b1 = P(q[1], q[2]), P(q[1], q[3])
				g:lineBetween(a1.x, a1.y, b1.x, b1.y)
			end
			g:fillStyle(INK, 1)
			g:fillPoints({ P(-8, -3), P(-2, -2.5), P(-2, -1), P(-8, -1.5) })
			g:fillPoints({ P(8, -3), P(2, -2.5), P(2, -1), P(8, -1.5) })
			g:fillStyle(0xff7a3a, 1)
			g:fillRect(P(-5, -2).x - s, P(-5, -2).y - 0.5 * s, 2 * s, s)
			g:fillRect(P(5, -2).x - s, P(5, -2).y - 0.5 * s, 2 * s, s)
			g:lineStyle(1, INK, 1)
			local c1, c2, c3 = P(6, -10), P(3, -4), P(7, 3)
			g:lineBetween(c1.x, c1.y, c2.x, c2.y)
			g:lineBetween(c2.x, c2.y, c3.x, c3.y)
		elseif m == "tengu" then -- a red crow face: black brows, a long black beak, white feather tufts
			g:fillStyle(INK, 1)
			g:fillPoints({ P(1, -7), P(9, -9), P(8, -5), P(2, -4) })
			g:fillPoints({ P(-1, -7), P(-9, -9), P(-8, -5), P(-2, -4) })
			g:fillStyle(0xffe04a, 1)
			g:fillRect(P(5, -3).x - s, P(5, -3).y - s, 2 * s, 2 * s)
			g:fillRect(P(-5, -3).x - s, P(-5, -3).y - s, 2 * s, 2 * s)
			poly(g, { P(-3, -2), P(3, -2), P(16, 6), P(0, 6) }, 0x1a1622)
			g:fillStyle(0x4a4058, 1)
			g:fillPoints({ P(-1, -1), P(2, -1), P(12, 5) })
			g:fillStyle(0xf2eef8, 1)
			g:fillPoints({ P(-10, -6), P(-15, -12), P(-9, -2) })
			g:fillPoints({ P(10, -6), P(15, -12), P(9, -2) })
		elseif m == "kumo" then -- a spider: six pink eyes, fangs, a web traced on it
			g:lineStyle(1, 0x6a4a7a, 1)
			for i = 0, 4 do
				local a0, b0 = P(0, 1), P(math.cos(i * 1.26) * 10, 1 + math.sin(i * 1.26) * 10)
				g:lineBetween(a0.x, a0.y, b0.x, b0.y)
			end
			g:fillStyle(0xff3aa8, 1)
			for _, e in { { -5, -5, 2.2 }, { 5, -5, 2.2 }, { -2, -7, 1.6 }, { 2, -7, 1.6 }, { -8, -2, 1.3 }, { 8, -2, 1.3 } } do
				local q = P(e[1], e[2])
				g:fillCircle(q.x, q.y, e[3] * s)
			end
			g:fillStyle(0xf2eef8, 1)
			g:fillPoints({ P(-3, 5), P(-1, 5), P(-2, 11) })
			g:fillPoints({ P(3, 5), P(1, 5), P(2, 11) })
		elseif m == "hollow" then -- the cursed mask: a blank white face, a crack, one slit eye up its middle, black tears
			local open = (v.gk > 0 and v.k[7] == "hollow" and s > 0.9) and v.gk or 0.25
			g:fillStyle(INK, 1)
			g:fillPoints({ P(0, -9), P(1.5 + open * 2.5, -3), P(0, 3), P(-1.5 - open * 2.5, -3) })
			g:fillStyle(0x8a2aff, 1)
			local c = P(0, -3)
			g:fillCircle(c.x, c.y, (0.8 + open * 1.6) * s)
			g:fillStyle(INK, 1)
			g:fillPoints({ P(-4, 2), P(-3, 2), P(-4, 11), P(-5, 11) })
			g:fillPoints({ P(4, 0), P(5, 0), P(5, 9), P(4, 9) })
			g:lineStyle(1, 0x5a5468, 1)
			local a1, b1, c1 = P(6, -10), P(3, -6), P(7, -1)
			g:lineBetween(a1.x, a1.y, b1.x, b1.y)
			g:lineBetween(b1.x, b1.y, c1.x, c1.y)
		elseif m == "kaiju" then
			g:fillStyle(INK, 1)
			g:fillPoints({ P(1, -5), P(8, -5), P(6, 0), P(2, 0) })
			g:fillPoints({ P(-1, -5), P(-8, -5), P(-6, 0), P(-2, 0) })
			g:fillStyle(0xff3a2a, 1)
			g:fillRect(P(5, -3).x - s, P(5, -3).y - s, 2 * s, 2 * s)
			g:fillStyle(INK, 1)
			local i = -5
			while i < 6 do
				g:fillRect(P(i, 6).x - 0.5 * s, P(i, 6).y, s, 4 * s)
				i += 2.5
			end
			g:lineStyle(1, INK, 1)
			local a, b, c = P(-3, -10), P(0, -2), P(-2, 4)
			g:lineBetween(a.x, a.y, b.x, b.y)
			g:lineBetween(b.x, b.y, c.x, c.y)
		end
		if broken then
			g:lineStyle(2, INK, 1)
			local a, b, c, e = P(0, -11), P(-2, -2), P(2, 4), P(0, 12)
			g:lineBetween(a.x, a.y, b.x, b.y)
			g:lineBetween(b.x, b.y, c.x, c.y)
			g:lineBetween(c.x, c.y, e.x, e.y)
		end
	end
	--- His masks (the belt): NEON only on a rival's roof.
	local function beltList(v)
		local out = {}
		for _, m in BELT do
			if m ~= "neon" or rivalOn(v) then table.insert(out, m) end
		end
		return out
	end

	--------------------------------------------------------------------------- the hunter
	--- The katana from the hand along `sv` to `tip`: wrapped hilt, a gold guard, the blade with a white edge and a glint.
	local function drawKatana(g, h, tip, sv, glow, t)
		local hx2, hy2 = h.x - sv.x * 14, h.y - sv.y * 14
		g:lineStyle(5, INK, 1)
		g:lineBetween(hx2, hy2, h.x, h.y)
		g:lineStyle(3, col.wrap, 1)
		g:lineBetween(hx2, hy2, h.x, h.y)
		local nx, ny = -sv.y, sv.x
		local gx, gy = h.x + sv.x * 3, h.y + sv.y * 3
		g:fillStyle(INK, 1)
		g:fillEllipse(gx, gy, 10, 10)
		g:fillStyle(col.tsuba, 1)
		g:fillCircle(gx, gy, 3.5)
		local b0 = pt(h.x + sv.x * 6, h.y + sv.y * 6)
		poly(g, { pt(b0.x + nx * 2.5, b0.y + ny * 2.5), pt(tip.x + nx, tip.y + ny), pt(tip.x + sv.x * 4, tip.y + sv.y * 4), pt(b0.x - nx * 2, b0.y - ny * 2) }, col.bladeD)
		g:lineStyle(1.5, col.blade, 1)
		g:lineBetween(b0.x + nx * 1.5, b0.y + ny * 1.5, tip.x + nx * 0.5, tip.y + ny * 0.5)
		local q = (t * 0.03) % 1.4
		if q < 1 then
			local px, py = lerp(b0.x, tip.x, q), lerp(b0.y, tip.y, q)
			g:fillStyle(glow, 0.9)
			g:fillCircle(px, py, 2.5)
			g:fillStyle(0xffffff, 1)
			g:fillRect(px - 0.5, py - 4, 1, 8)
		end
	end
	--- HLB: the coat's ember cracks.
	local function drawHlbCoat(g, coat, t)
		local n = #coat
		local glow = 0.55 + 0.3 * math.sin(t * 0.15)
		local i = 2
		while i < n - 1 do
			local a, b = coat[(i < 4) and 1 or 2], coat[i + 1]
			local mx, my = lerp(a.x, b.x, 0.5) + math.sin(i * 3.1) * 5, lerp(a.y, b.y, 0.5)
			for _, L in { { 2, 0xff5a1a, glow * 0.5 }, { 1, 0xffd060, glow } } do
				g:lineStyle(L[1], L[2], L[3])
				g:lineBetween(lerp(a.x, b.x, 0.2), lerp(a.y, b.y, 0.2), mx, my)
				g:lineBetween(mx, my, lerp(a.x, b.x, 0.9), lerp(a.y, b.y, 0.9))
			end
			i += 2
		end
	end
	--- HLB: the cleaver, red bandages, the brick pauldron, the burning slits.
	local function drawHlbGear(g, j, d, ch, t)
		local sv, tip = j.sv, j.tip
		local nx, ny = -sv.y, sv.x
		local b0 = pt(j.h1.x + sv.x * 6, j.h1.y + sv.y * 6)
		local w0, w1 = 6, 9
		poly(g, { pt(b0.x + nx * 2, b0.y + ny * 2), pt(tip.x + nx * 2, tip.y + ny * 2), pt(tip.x - nx * w1, tip.y - ny * w1), pt(b0.x - nx * w0, b0.y - ny * w0) }, 0x2a2228)
		g:lineStyle(2.5, 0xff4a1a, 0.85 + 0.15 * math.sin(t * 0.3))
		g:lineBetween(b0.x - nx * (w0 - 1), b0.y - ny * (w0 - 1), tip.x - nx * (w1 - 1), tip.y - ny * (w1 - 1))
		g:lineStyle(1, 0xffe0a0, 1)
		g:lineBetween(b0.x - nx * (w0 - 1.5), b0.y - ny * (w0 - 1.5), tip.x - nx * (w1 - 1.5), tip.y - ny * (w1 - 1.5))
		for i = 1, 3 do
			local q = i / 4
			local px, py = lerp(b0.x, tip.x, q) - nx * 3, lerp(b0.y, tip.y, q) - ny * 3
			g:lineStyle(1, 0xff7a2a, 0.8)
			g:lineBetween(px, py, px + sv.x * 4 - nx * 2, py + sv.y * 4 - ny * 2)
		end
		if ch > 0 then
			g:lineStyle(10 * ch, 0xff3a1a, 0.25 * ch)
			g:lineBetween(b0.x, b0.y, tip.x, tip.y)
			g:lineStyle(4 * ch, 0xffd060, 0.5 * ch)
			g:lineBetween(b0.x, b0.y, tip.x, tip.y)
		end
		for i = 1, 4 do -- red bandages round his forearm
			local px, py = lerp(j.e1.x, j.h1.x, i / 5), lerp(j.e1.y, j.h1.y, i / 5)
			local dx, dy = j.h1.x - j.e1.x, j.h1.y - j.e1.y
			local L = hypot(dx, dy)
			if L == 0 then L = 1 end
			local ux, uy = -dy / L * 4, dx / L * 4
			g:lineStyle(2, 0xb0182a, 1)
			g:lineBetween(px - ux, py - uy, px + ux + dx / L * 2, py + uy + dy / L * 2)
		end
		local tail = math.sin(t * 0.2) * 3
		g:lineStyle(2, 0xb0182a, 1)
		g:lineBetween(j.h1.x, j.h1.y, j.h1.x - d * 8, j.h1.y + 8 + tail)
		local s = j.s1
		for r = 0, 1 do -- the brick pauldron
			for c = 0, 1 do
				local bx, by = s.x - 7 + c * 7 + (r % 2) * 3 * d, s.y - 7 + r * 5
				g:fillStyle(INK, 1)
				g:fillRect(bx - 1, by - 1, 8, 6)
				g:fillStyle(r == 1 and 0x8a3a22 or 0xa8442a, 1)
				g:fillRect(bx, by, 6, 4)
				g:fillStyle(0xd8704a, 1)
				g:fillRect(bx, by, 6, 1)
			end
		end
		local h, k = j.head, 0.6 + 0.4 * math.sin(t * 0.25) -- the slits burn
		g:fillStyle(0xff5a1a, 0.35 * k)
		g:fillCircle(h.x + d * 3, h.y - 2, 9)
		g:fillStyle(0xffd060, k)
		g:fillRect(h.x + d - 3, h.y - 3, 7, 1.5)
	end
	--- KAGARI as a man (back to front): coat, back arm and leg, shirt and tie, the mask belt, front leg, head (hair, eyes
	--- or the mask and its demon touches), the front arm and the katana.
	local function drawHunter(g, v, j, flash, t)
		local Kv = v.k
		local d, sc, mask = Kv[3], Kv[5], Kv[7] ~= "" and Kv[7] or nil
		local wind = math.sin(t * 0.13) * 6 + (v.sl > 0 and 18 or 0)
		local M = mask and MASKS[mask] or nil
		local H = mask == "hlb"
		col = C
		if H then
			col = table.clone(C)
			for k2, c in HLB_LOOK do col[k2] = c end
		end
		if M then
			g:fillStyle(M.aura, 0.1 + 0.05 * math.sin(t * 0.2))
			g:fillEllipse(j.chest.x, j.chest.y + 10, 90, 150)
		end
		-- the coat: from his shoulders, its torn hem streaming behind him
		local back, hem = -d, j.hip.y + 34
		local coat = { pt(j.s1.x + d * 4, j.chest.y - 2), pt(j.s2.x - d * 4, j.chest.y - 2) }
		for i = 0, 6 do
			local u = i / 6
			table.insert(coat, pt(j.hip.x - d * 8 + back * (u * 30 + wind * u), hem + math.sin(t * 0.2 + i) * 3 + (i % 2) * 6))
		end
		table.insert(coat, pt(j.hip.x + d * 10, hem - 6))
		poly(g, coat, col.coat)
		if H then drawHlbCoat(g, coat, t) end
		if mask == "fox" then -- fox tails of blue fire
			for i = 0, 2 do
				local q = -0.6 + i * 0.5
				flame(g, j.hip.x - d * 10 + back * 20 * math.cos(q), j.hip.y - 10 + math.sin(q) * 20, 6, 30 + math.sin(t * 0.3 + i) * 6, t + i * 5, 0x5ab8ff)
			end
		end
		-- back arm, back leg
		limb(g, j.s2, j.e2, 7, col.coat2)
		limb(g, j.e2, j.h2, 6, col.coat2)
		g:fillStyle(col.skin, Kv[4])
		g:fillCircle(j.h2.x, j.h2.y, 3.5)
		limb(g, j.hip, j.kn2, 9, col.suit)
		limb(g, j.kn2, j.ft2, 8, col.suit)
		poly(g, { pt(j.ft2.x - d * 4, j.ft2.y - 4), pt(j.ft2.x + d * 10, j.ft2.y - 2), pt(j.ft2.x + d * 10, j.ft2.y + 2), pt(j.ft2.x - d * 4, j.ft2.y + 2) }, 0x0a0a10)
		-- torso: shirt, tie, the coat's open fronts
		poly(g, { pt(j.chest.x - 9, j.chest.y - 3), pt(j.chest.x + 9, j.chest.y - 3), pt(j.hip.x + 8, j.hip.y + 2), pt(j.hip.x - 8, j.hip.y + 2) }, col.shirt)
		g:fillStyle(col.shirt2, 1)
		g:fillTriangle(j.chest.x - d * 9, j.chest.y, j.hip.x - d * 8, j.hip.y, j.hip.x - d * 2, j.hip.y)
		local tx, ty = (j.chest.x + j.hip.x) / 2 + d * 3, (j.chest.y + j.hip.y) / 2
		poly(g, { pt(j.chest.x - 2, j.chest.y), pt(j.chest.x + 2, j.chest.y), pt(tx + 3 + math.sin(t * 0.15) * 2, ty + 6), pt(tx - 1 + math.sin(t * 0.15) * 2, ty + 9) }, col.tie)
		for _, s in { -1, 1 } do
			poly(g, { pt(j.chest.x + s * 8, j.chest.y - 4), pt(j.chest.x + s * 13, j.chest.y - 2), pt(j.hip.x + s * 12, j.hip.y + 10), pt(j.hip.x + s * 7, j.hip.y + 4) }, col.coat)
		end
		-- the belt and its masks (the one he wears is missing)
		g:fillStyle(INK, 1)
		g:fillRect(j.hip.x - 19, j.hip.y - 4, 38, 6)
		g:fillStyle(col.belt, 1)
		g:fillRect(j.hip.x - 18, j.hip.y - 3, 36, 4)
		if v.belt ~= 0 then
			for i0, m in BELT do
				local i = i0 - 1
				if not (m == mask or (m == "hlb" and v.hlbOn == 0) or (m == "neon" and not rivalOn(v))) then
					drawMask(g, v, m, j.hip.x - d * 17 + d * i * 3.2, j.hip.y + 6 + (i % 2) * 3, 0.3, d, 0.1 * (i - 3) + math.sin(t * 0.1 + i) * 0.08)
				end
			end
		end
		-- front leg
		limb(g, j.hip, j.kn1, 9, col.suit2)
		limb(g, j.kn1, j.ft1, 8, col.suit2)
		poly(g, { pt(j.ft1.x - d * 4, j.ft1.y - 4), pt(j.ft1.x + d * 11, j.ft1.y - 2), pt(j.ft1.x + d * 11, j.ft1.y + 2), pt(j.ft1.x - d * 4, j.ft1.y + 2) }, 0x0a0a10)
		-- head
		local h, r = j.head, DM.head * sc
		limb(g, j.chest, pt(h.x, h.y + r * 0.6), 6, col.skin)
		g:fillStyle(INK, 1)
		g:fillCircle(h.x, h.y, r + 2)
		g:fillStyle(col.skin, 1)
		g:fillCircle(h.x, h.y, r)
		g:fillStyle(col.skin2, 1)
		g:fillCircle(h.x - d * 3, h.y + 3, r * 0.7)
		-- hair: a spiky cap over the top and back of his head, swept back by the wind, one red streak
		local hair = {}
		for i = 0, 9 do
			local q = 0.3 + i * (math.pi + 0.25) / 9
			local rr = r + (i % 2 == 1 and 1 or 6) + (i > 5 and wind * 0.25 or 0)
			table.insert(hair, pt(h.x + d * math.cos(q) * rr, h.y - math.sin(q) * rr * 0.95))
		end
		table.insert(hair, pt(h.x - d * r * 0.5, h.y - r * 0.2))
		table.insert(hair, pt(h.x + d * r * 0.4, h.y - r * 0.45))
		poly(g, hair, col.hair)
		g:lineStyle(2, col.red, 1)
		g:lineBetween(h.x - d * 2, h.y - r - 2, h.x + back * (r + 6 + wind * 0.3), h.y - r * 0.6)
		if M then
			drawMask(g, v, mask, h.x + d * 2, h.y + 1, 1, d, 0)
		else -- his bare face: a sharp eye, a scar, a grim mouth
			g:fillStyle(INK, 1)
			g:fillTriangle(h.x + d * 2, h.y - 2, h.x + d * 9, h.y - 3, h.x + d * 8, h.y)
			g:fillStyle(0xd8203a, 1)
			g:fillRect(h.x + d * 6 - 1, h.y - 2, 2, 2)
			g:lineStyle(1, 0xa04040, 1)
			g:lineBetween(h.x + d * 4, h.y - 7, h.x + d * 8, h.y + 3)
			g:fillStyle(INK, 1)
			g:fillRect(h.x + d * 3 - (d < 0 and 5 or 0), h.y + 6, 5, 1)
		end
		if mask == "fox" then
			for _, s in { -1, 1 } do poly(g, { pt(h.x + s * 5, h.y - r + 2), pt(h.x + s * 11, h.y - r - 14), pt(h.x + s * 13, h.y - r + 3) }, 0xf6f2ea) end
		elseif mask == "shark" then
			poly(g, { pt(h.x - d * 6, h.y - r), pt(h.x - d * 16, h.y - r - 16), pt(h.x + d * 4, h.y - r - 1) }, 0x3a8aa8)
		elseif mask == "tengu" then
			for i = 0, 3 do poly(g, { pt(h.x + back * 4, h.y - r + 2 + i * 4), pt(h.x + back * (16 + i * 3 + wind * 0.3), h.y - r - 6 + i * 6), pt(h.x + back * 6, h.y - r + 6 + i * 4) }, i % 2 == 1 and 0x15121c or 0x2a2436) end
		elseif mask == "kumo" then
			for _, s2 in { -1, 1 } do
				for i = 0, 1 do
					g:lineStyle(2, 0x3a1e4a, 1)
					g:lineBetween(h.x + s2 * 6, h.y - r + 4 + i * 4, h.x + s2 * (16 + i * 3), h.y - r - 8 + i * 10)
				end
			end
		elseif mask == "hollow" then
			for i = 0, 2 do
				local q = t * 0.05 + i * 2.1
				g:fillStyle(0x8a2aff, 0.5)
				g:fillCircle(h.x + math.cos(q) * (r + 8), h.y - 4 + math.sin(q) * 6, 2.5)
			end
		elseif mask == "raijin" then -- a ring of thunder drums
			g:lineStyle(2, 0xffe04a, 0.9)
			g:strokeCircle(h.x + back * 6, h.y - 2, r + 9)
			for i = 0, 7 do
				local q = i / 8 * math.pi * 2 + t * 0.02
				g:fillStyle(0xffe04a, 1)
				g:fillCircle(h.x + back * 6 + math.cos(q) * (r + 9), h.y - 2 + math.sin(q) * (r + 9), 2.5)
			end
		elseif mask == "doku" then
			for i = 0, 2 do
				local q = t * 0.04 + i * 2.1
				g:fillStyle(0x8aff4a, 0.35)
				g:fillCircle(h.x + math.cos(q) * (r + 4), h.y - r - 4 - ((t + i * 20) % 40) * 0.3, 3 + i)
			end
		elseif mask == "yami" then
			g:lineStyle(1, 0xa04aff, 0.7)
			g:strokeEllipse(h.x, h.y - 2, (r + 10) * 2, 8)
		elseif mask == "oni" then
			for _, s in { -1, 1 } do poly(g, { pt(h.x + s * 4, h.y - r + 1), pt(h.x + s * 9, h.y - r - 13), pt(h.x + s * 10, h.y - r + 2) }, 0xf2c84a) end
		end
		if v.held then drawMask(g, v, v.held, j.h2.x, j.h2.y - 6, 1.1, d, 0.2) end -- a mask in his back hand (TAKE A HIT)
		if v.ch > 0 then
			g:fillStyle(0xff5a2a, 0.15 + 0.25 * v.ch * (t % 4 < 2 and 1 or 0.6))
			g:fillCircle(j.tip.x, j.tip.y, 10 + 20 * v.ch)
		end
		-- front arm, hand on the hilt, and the katana
		limb(g, j.s1, j.e1, 7, col.coat)
		limb(g, j.e1, j.h1, 6, col.coat)
		drawKatana(g, j.h1, j.tip, j.sv, M and M.aura or 0xffffff, t)
		if H then drawHlbGear(g, j, d, v.ch, t) end
		g:fillStyle(INK, 1)
		g:fillCircle(j.h1.x, j.h1.y, 5)
		g:fillStyle(col.skin, 1)
		g:fillCircle(j.h1.x, j.h1.y, 3.5)
		if flash then
			g:fillStyle(0xffffff, 0.45)
			g:fillCircle(j.chest.x, j.chest.y + 10, 30)
			g:fillCircle(h.x, h.y, r + 4)
		end
		col = C
	end

	--------------------------------------------------------------------------- the kaiju
	--- THE KAIJU: plated dark hide split by red muscle, spines, claws, a skull face, the bone blade and the CORE.
	local function drawKaiju(g, v, j, flash, t)
		local Kv = v.k
		local d, sc = Kv[3], Kv[5]
		local back = -d
		g:fillStyle(0xff3a2a, 0.08 + 0.04 * math.sin(t * 0.15))
		g:fillEllipse(j.chest.x, j.chest.y + 20, 120 * sc, 180 * sc)
		for i = 0, 5 do -- spines down his back
			local u = i / 5
			local x, y = lerp(j.head.x, j.hip.x, u) + back * 14 * sc, lerp(j.head.y + 8, j.hip.y, u)
			poly(g, { pt(x - 5 * sc, y), pt(x + back * (14 + (i % 2) * 6) * sc, y - (10 + (i % 3) * 4) * sc), pt(x + 5 * sc, y + 4) }, i % 2 == 1 and C.plate2 or C.bone)
		end
		poly(g, { pt(j.hip.x + back * 8 * sc, j.hip.y - 4), pt(j.hip.x + back * 50 * sc, j.hip.y + 16 * sc + math.sin(t * 0.1) * 4), pt(j.hip.x + back * 10 * sc, j.hip.y + 10) }, C.hide) -- a short tail
		local function arm(s, e, h, wU, wF)
			limb(g, s, e, wU, C.hide)
			limb(g, e, h, wF, C.hide)
			g:lineStyle(2, C.muscle, 1)
			g:lineBetween(s.x, s.y + 3, e.x, e.y)
			g:lineBetween(e.x, e.y + 2, h.x, h.y)
		end
		local function claw(h, a0)
			for i = -1, 1 do
				local q = a0 + i * 0.35
				poly(g, { pt(h.x - 3, h.y), pt(h.x + math.cos(q) * 14 * sc * d, h.y + math.sin(q) * 14 * sc), pt(h.x + 3, h.y + 2) }, C.bone)
			end
		end
		arm(j.s2, j.e2, j.h2, 16 * sc, 13 * sc)
		claw(j.h2, 0.6)
		limb(g, j.hip, j.kn2, 18 * sc, C.hide)
		limb(g, j.kn2, j.ft2, 14 * sc, C.hide)
		claw(pt(j.ft2.x, j.ft2.y - 2), 0.1)
		local w = 27 * sc -- the chest plates
		poly(g, { pt(j.chest.x - w, j.chest.y - 6 * sc), pt(j.chest.x + w, j.chest.y - 6 * sc), pt(j.hip.x + w * 0.7, j.hip.y + 4), pt(j.hip.x - w * 0.7, j.hip.y + 4) }, C.hide)
		for i = 0, 2 do
			local y, x = lerp(j.chest.y, j.hip.y, 0.25 + i * 0.25), lerp(j.chest.x, j.hip.x, 0.25 + i * 0.25)
			poly(g, { pt(x - w * 0.8, y - 4), pt(x + w * 0.8, y - 4), pt(x + w * 0.65, y + 7), pt(x - w * 0.65, y + 7) }, i % 2 == 1 and C.plate or C.plate2)
		end
		g:lineStyle(2, C.muscle2, 1)
		g:lineBetween(j.chest.x - w * 0.9, j.chest.y, j.hip.x - w * 0.5, j.hip.y)
		g:lineBetween(j.chest.x + w * 0.9, j.chest.y, j.hip.x + w * 0.5, j.hip.y)
		local Bm = v.be
		local ck = Bm and (Bm[1] == "charge" and Bm[2] or (Bm[1] == "fire" and 1 or 0)) or 0
		local cr = (8 + ck * 6 + math.sin(t * 0.3) * 1.5) * sc
		local cy = j.chest.y + 8 * sc
		for i = 4, 1, -1 do
			g:fillStyle(C.core[4], 0.08 * i * (0.6 + ck))
			g:fillCircle(j.chest.x, cy, cr + i * 6 * (1 + ck))
		end
		g:fillStyle(INK, 1)
		g:fillCircle(j.chest.x, cy, cr + 3)
		for i = 0, 3 do -- (the core's colours, outside in)
			g:fillStyle(C.core[4 - i], 1)
			g:fillCircle(j.chest.x, cy, cr * (1 - i * 0.22))
		end
		if v.low == 1 then
			g:lineStyle(2, INK, 1)
			g:lineBetween(j.chest.x - cr, cy - 3, j.chest.x + 2, cy + 1)
			g:lineBetween(j.chest.x + 2, cy + 1, j.chest.x + cr * 0.6, cy + cr * 0.8)
		end
		limb(g, j.hip, j.kn1, 18 * sc, C.plate)
		limb(g, j.kn1, j.ft1, 14 * sc, C.plate)
		claw(pt(j.ft1.x, j.ft1.y - 2), 0.1)
		local h, r = j.head, DM.head * sc * 1.1 -- the skull head
		limb(g, j.chest, h, 12 * sc, C.hide)
		poly(g, { pt(h.x - d * r, h.y - r * 0.6), pt(h.x + d * r * 1.3, h.y - r * 0.3), pt(h.x + d * r * 1.4, h.y + r * 0.6), pt(h.x + d * r * 0.2, h.y + r * 1.1), pt(h.x - d * r, h.y + r * 0.5) }, C.bone)
		for _, s in { -1, 1 } do -- swept-back horns
			poly(g, { pt(h.x + back * 2 + s * 3, h.y - r * 0.5), pt(h.x + back * (r * 1.6) + s * 6, h.y - r * 1.6 - (s > 0 and 6 or 0)), pt(h.x + back * 4 + s * 6, h.y - r * 0.2) }, C.plate2)
		end
		local open = (v.an == "roar" or v.an == "beam") and 6 * sc or 2 * sc
		poly(g, { pt(h.x + d * r * 0.1, h.y + r * 0.5), pt(h.x + d * r * 1.4, h.y + r * 0.5), pt(h.x + d * r * 1.2, h.y + r * 0.5 + open), pt(h.x + d * r * 0.1, h.y + r * 0.6 + open) }, 0x3a0a10)
		g:fillStyle(C.bone, 1)
		for i = 0, 4 do
			local x = h.x + d * r * (0.2 + i * 0.25)
			g:fillTriangle(x - 2, h.y + r * 0.5, x + 2, h.y + r * 0.5, x, h.y + r * 0.5 + 4)
		end
		g:fillStyle(INK, 1)
		g:fillTriangle(h.x + d * r * 0.3, h.y - r * 0.2, h.x + d * r * 1.1, h.y - r * 0.25, h.x + d * r * 0.9, h.y + r * 0.15)
		g:fillStyle(C.eye, 1)
		g:fillRect(h.x + d * r * 0.75 - 2, h.y - r * 0.1, 4, 2)
		g:fillStyle(C.eye, 0.3)
		g:fillCircle(h.x + d * r * 0.75, h.y - r * 0.05, 6)
		g:fillStyle(0xd8203a, 1) -- the fox's red marking, fused in
		g:fillPoints({ pt(h.x - d * r * 0.2, h.y - r * 0.55), pt(h.x + d * r * 0.3, h.y - r * 0.4), pt(h.x - d * r * 0.1, h.y - r * 0.2) })
		arm(j.s1, j.e1, j.h1, 17 * sc, 14 * sc)
		local sh = j.s1
		for i = 0, 2 do -- a spiked pauldron
			poly(g, { pt(sh.x - 10 * sc, sh.y + 4), pt(sh.x + d * (4 + i * 6) * sc - back * 4, sh.y - (16 + i * 5) * sc), pt(sh.x + 10 * sc, sh.y + 2) }, i % 2 == 1 and C.plate2 or C.bone)
		end
		local nx, ny = -j.sv.y, j.sv.x -- the blade arm: bone blade out of the forearm
		poly(g, { pt(j.e1.x + nx * 4, j.e1.y + ny * 4), pt(j.tip.x, j.tip.y), pt(j.h1.x - nx * 5, j.h1.y - ny * 5) }, C.bone)
		g:lineStyle(1, 0xffffff, 0.8)
		g:lineBetween(j.e1.x + nx * 3, j.e1.y + ny * 3, j.tip.x, j.tip.y)
		claw(j.h1, 0.3)
		if flash then
			g:fillStyle(0xffffff, 0.4)
			g:fillCircle(j.chest.x, j.chest.y + 10, 50 * sc)
		end
	end

	--------------------------------------------------------------------------- small pieces
	--- An afterimage: his skeleton in lines of his aura's colour, fading.
	local function drawGhost(g, gh)
		local f = gh[1]
		local J = {}
		for i, n in K.GHOST_JOINTS do J[n] = pt(f[i * 2 - 1], f[i * 2]) end
		local a, w = gh[2] / 12 * 0.5, 6 * (gh[4] or 1)
		g:lineStyle(w, gh[3], a)
		for _, pq in { { "hip", "chest" }, { "chest", "head" }, { "s1", "e1" }, { "e1", "h1" }, { "s2", "e2" }, { "e2", "h2" }, { "hip", "kn1" }, { "kn1", "ft1" }, { "hip", "kn2" }, { "kn2", "ft2" }, { "h1", "tip" } } do
			local p, q = J[pq[1]], J[pq[2]]
			g:lineBetween(p.x, p.y, q.x, q.y)
		end
		g:fillStyle(gh[3], a)
		g:fillCircle(J.head.x, J.head.y, 11 * (gh[4] or 1))
	end
	--- A slash arc: a thick crescent of colour round a white core (or a straight cut line).
	local function drawArc(g, A, d)
		if A[1] == "l" then
			local k = A[6] / 12
			g:lineStyle(6 * k, A[5], 0.8)
			g:lineBetween(A[2], A[4], A[3], A[4])
			g:lineStyle(2 * k, 0xffffff, 1)
			g:lineBetween(A[2], A[4], A[3], A[4])
			return
		end
		local x, y, r, a0, a1, c, life = A[2], A[3], A[4], A[5], A[6], A[7], A[8]
		local k = life / 12
		local pts = {}
		for i = 0, 10 do
			local q = lerp(a0, a1, i / 10)
			table.insert(pts, pt(x + math.cos(q) * r * d, y + math.sin(q) * r))
		end
		g:lineStyle(10 * k, c, 0.7 * k)
		g:strokePoints(pts, false)
		g:lineStyle(3 * k, 0xffffff, k)
		g:strokePoints(pts, false)
	end
	--- A brick (CAVE-IN, the walls): red with a mortar edge, a highlight and a crack.
	local function drawBrick(g, x, y, w, h)
		g:fillStyle(INK, 1)
		g:fillRect(x - 1, y - 1, w + 2, h + 2)
		g:fillStyle(0xa8442a, 1)
		g:fillRect(x, y, w, h)
		g:fillStyle(0xc8623a, 1)
		g:fillRect(x, y, w, 2)
		g:fillStyle(0x6a2a1a, 1)
		g:fillRect(x, y + h - 2, w, 2)
		g:fillRect(x + w * 0.3, y + h * 0.3, 2, h * 0.4)
		g:fillRect(x + w * 0.3, y + h * 0.3, w * 0.2, 2)
	end
	--- A demon ghost: a red teardrop head trailing a tail, two horns, slit eyes, a jagged grin.
	local function drawDemon(g, D)
		local x, y, s, f, life, max, ph = D[1], D[2], D[3], D[4], D[5], D[6], D[7]
		local a = math.min(1, life / 14, (max - life + 4) / 8) * 0.85
		local wob = math.sin(life * 0.3 + ph) * s * 0.3
		g:fillStyle(0xff2a2a, a * 0.25)
		g:fillCircle(x, y, s * 1.6)
		g:fillStyle(0xd8182a, a)
		g:fillTriangle(x - s * 0.8, y, x + s * 0.8, y, x - f * s * 1.8 + wob, y + s * 2.2)
		g:fillCircle(x, y - s * 0.1, s * 0.85)
		g:fillTriangle(x - s * 0.7, y - s * 0.5, x - s * 0.4, y - s * 0.4, x - s * 0.9, y - s * 1.4)
		g:fillTriangle(x + s * 0.7, y - s * 0.5, x + s * 0.4, y - s * 0.4, x + s * 0.9, y - s * 1.4)
		g:fillStyle(0xffe070, a)
		g:fillRect(x + f * s * 0.15 - s * 0.45, y - s * 0.3, s * 0.35, s * 0.18)
		g:fillRect(x + f * s * 0.15 + s * 0.1, y - s * 0.3, s * 0.35, s * 0.18)
		g:lineStyle(1, 0x3a0008, a)
		g:lineBetween(x - s * 0.35, y + s * 0.3, x - s * 0.1, y + s * 0.45)
		g:lineBetween(x - s * 0.1, y + s * 0.45, x + s * 0.15, y + s * 0.3)
		g:lineBetween(x + s * 0.15, y + s * 0.3, x + s * 0.4, y + s * 0.45)
	end
	--- A jagged bolt from (x0, y0) to (x1, y1) (the web game's Sprite Fusion lightning, drawn here as lines).
	local function bolt(g, x0, y0, x1, y1, seed, w, c)
		local n = 8
		local px, py = x0, y0
		local dx, dy = x1 - x0, y1 - y0
		local L = hypot(dx, dy)
		if L == 0 then return end
		local nx, ny = -dy / L, dx / L
		for i = 1, n do
			local k = i / n
			local off = i < n and math.sin(seed * 12.9898 + i * 78.233) * 14 or 0
			local qx, qy = x0 + dx * k + nx * off, y0 + dy * k + ny * off
			g:lineStyle(w * 2.4, c, 0.3)
			g:lineBetween(px, py, qx, qy)
			g:lineStyle(w, 0xffffff, 1)
			g:lineBetween(px, py, qx, qy)
			px, py = qx, qy
		end
	end

	--------------------------------------------------------------------------- the sky (640 x 360)
	function K.drawSky(g, bs)
		local v = bs.v
		local t = v.t
		g:setOffset(SKY.x, SKY.y, 0, 1, 1)
		for i = 0, 2 do -- the searchlights
			local bx = -260 + i * 220
			local a = -math.pi / 2 + math.sin(t * 0.008 + i * 2) * 0.5
			local L, w = 380, 0.06
			g:fillStyle(0xd8e8ff, 0.07)
			g:fillTriangle(bx, 20, bx + math.cos(a - w) * L, 20 + math.sin(a - w) * L, bx + math.cos(a + w) * L, 20 + math.sin(a + w) * L)
		end
		if rivalOn(v) then -- the rival's kanji signs in the skyline
			g:setOffset(CITY.x, CITY.y, 0, 1, 1)
			local cols = rivalCols(v)
			local k = 0.5 + 0.5 * v.nk
			for i, S in CITY_SIGNS do
				local on = (t + (i - 1) * 53) % 197 > 4
				local c = (i - 1) % 2 == 1 and cols[2] or cols[1]
				g:fillStyle(c, (on and 0.12 or 0.03) * k)
				g:fillRect(S[2] - 14, S[3] - 4, 28, 64)
				local n = select(2, string.gsub(S[1], "\n", "")) + 1
				g:text(S[2], S[3] + n * 9, S[1], { size = 15, color = 0xffffff, stroke = c, strokeW = 4, alpha = on and k or 0.25, font = "bold" })
			end
		end
		g:setOffset(0, 0, 0, 1, 1)
	end

	--------------------------------------------------------------------------- behind the roof's front
	function K.draw(g, bs)
		local v = bs.v
		local t = v.t
		-- the billboard's face (flickering)
		local r1, r2 = LEDGE.r[1], LEDGE.r[2]
		local bx, by = (r1 + r2) / 2, LEDGE.y - 128
		if (t % 211) > 6 or t % 3 == 0 then
			g:fillStyle(0xff3aa8, 0.07)
			g:fillRect(bx - 90, by - 16, 180, 130)
			g:lineStyle(3, 0xff3aa8, 0.95)
			g:strokeCircle(bx - 30, by + 46, 26)
			g:lineStyle(3, 0x3af0ff, 0.95)
			g:strokeCircle(bx - 30, by + 46, 14)
			g:fillStyle(0xffe04a, 1)
			g:fillCircle(bx - 30, by + 46, 5)
			for i = 0, 4 do
				g:fillStyle(i % 2 == 1 and 0x3af0ff or 0xff3aa8, (t + i * 9) % 40 < 34 and 1 or 0.3)
				g:fillRect(bx + 8, by + 18 + i * 14, 40 + (i % 3) * 10, 6)
			end
			g:lineStyle(2, 0xa04aff, 0.9)
			g:strokeRect(bx - 66, by + 4, 132, 90)
			g:fillStyle(0xff3aa8, 0.12)
			g:fillRect(LEDGE.r[1], LEDGE.y - 2, LEDGE.r[2] - LEDGE.r[1], 4)
		end
		-- the rival's neon on the roof
		if rivalOn(v) then
			local cols = rivalCols(v)
			local c1, c2 = cols[1], cols[2]
			local k = 0.45 + 0.55 * v.nk
			local function fl(i) return (t + i * 37) % 173 > 5 and 1 or 0.2 end
			g:lineStyle(2, c1, 0.8 * k * fl(1))
			g:lineBetween(-280, -6, 280, -6)
			g:lineStyle(2, c2, 0.7 * k * fl(2))
			g:lineBetween(-7, -150, -7, -10)
			for i = 0, 4 do
				g:lineStyle(2, i % 2 == 1 and c1 or c2, 0.8 * k * fl(3))
				g:lineBetween(-20 + (i % 2) * 26, -140 + i * 24, 6 - (i % 2) * 26, -128 + i * 24)
			end
			local tx, ty = -266, -206
			g:fillStyle(INK, 1)
			g:fillRect(tx, ty + 2, 12, 3)
			g:fillRect(tx - 9, ty, 18, 84)
			g:lineStyle(2, c2, k * fl(4))
			g:strokeRect(tx - 9, ty, 18, 84)
			for i = 0, 3 do
				g:fillStyle(i % 2 == 1 and c1 or c2, k * fl(5 + i))
				g:fillRect(tx - 5, ty + 6 + i * 19, 10, 3)
				g:fillRect(tx - 1, ty + 4 + i * 19, 2, 12)
			end
			for _, A in { { -74, 58 }, { 36, 46 } } do
				local ax, w = A[1], A[2]
				g:lineStyle(2, c1, 0.8 * k * fl(ax))
				g:lineBetween(ax + 6, -44, ax + w - 12, -44)
				g:lineBetween(ax + w - 18, -50, ax + w - 12, -44)
				g:lineBetween(ax + w - 18, -38, ax + w - 12, -44)
			end
			local sx, sy = 215, -204 -- the billboard shows them
			if t % 211 > 6 or t % 3 == 0 then
				g:fillStyle(INK, 0.85)
				g:fillRect(sx - 66, sy - 42, 132, 90)
				if v.rv == "vanta" then -- the moon cut in two between two blades
					local function half(cx, cy, a0, a1, c)
						local pts = {}
						for i = 0, 12 do
							local q = lerp(a0, a1, i / 12)
							table.insert(pts, pt(cx + math.cos(q) * 26, cy + math.sin(q) * 26))
						end
						g:lineStyle(3, c, k)
						g:strokePoints(pts, false)
					end
					half(sx - 4, sy, math.pi / 2, math.pi * 1.5, c1)
					half(sx + 4, sy - 4, -math.pi / 2, math.pi / 2, c2)
					g:lineStyle(2, c1, k)
					g:lineBetween(sx - 50, sy + 34, sx - 14, sy - 36)
					g:lineStyle(2, c2, k)
					g:lineBetween(sx + 50, sy + 34, sx + 14, sy - 36)
				else -- an X-eyed grin with horns
					g:lineStyle(3, c1, k)
					g:strokeCircle(sx, sy + 4, 28)
					for _, s in { -1, 1 } do
						g:lineBetween(sx + s * 14 - 5, sy - 6, sx + s * 14 + 5, sy + 4)
						g:lineBetween(sx + s * 14 + 5, sy - 6, sx + s * 14 - 5, sy + 4)
					end
					g:lineStyle(2, c2, k)
					local px, py = sx - 14, sy + 16
					for i = 1, 6 do
						local qx, qy = sx - 14 + i * 28 / 6, sy + 16 + (i % 2 == 1 and 4 or 0)
						g:lineBetween(px, py, qx, qy)
						px, py = qx, qy
					end
					g:lineStyle(3, c2, k)
					g:lineBetween(sx - 20, sy - 18, sx - 34, sy - 44)
					g:lineBetween(sx + 20, sy - 18, sx + 34, sy - 44)
				end
			end
			if v.nk > 0.5 then
				g:fillStyle(c2, 0.05 * v.nk)
				g:fillRect(-300, -260, 600, 260)
			end
		end
		-- behind him: marks, the blink's fire, the fin, the webs, the hands, the storm's tells, the silk
		if v.mk then
			local M = v.mk
			local w = (M[3] == 1 and 90 or 50) * (0.5 + 0.5 * M[2])
			g:fillStyle(M[4] or 0xff2a3a, 0.25 + 0.35 * M[2] * (t % 6 < 3 and 1 or 0.6))
			g:fillEllipse(M[1], 0, w, 10)
		end
		if v.bm then
			for i = 0, 4 do flame(g, v.bm[1] - 16 + i * 8, 0, 6 * v.bm[2], 30 * v.bm[2], t + i * 7, 0x5ab8ff) end
		end
		if v.fn then
			local F = v.fn
			if F[2] == "chase" then
				for i = 1, 4 do
					g:lineStyle(1, 0x7af0ff, 0.5 - i * 0.1)
					g:strokeEllipse(F[1] - i * 10, 1, 20 + i * 6, 4)
				end
				poly(g, { pt(F[1] - 10, 0), pt(F[1] + 2, -22), pt(F[1] + 10, 0) }, 0x3a8aa8)
			elseif F[2] == "warn" then
				for i = 0, 2 do
					g:lineStyle(2, 0x7af0ff, 0.8 * F[3])
					g:strokeEllipse(F[1], 1, 20 + i * 18 * F[3] + (t % 10), 6 + i * 2)
				end
			end
		end
		for _, P in v.pt or {} do -- sticky web patches
			local a = math.min(1, P[3] / 40) * 0.8
			local cx, w = (P[1] + P[2]) / 2, (P[2] - P[1]) / 2
			g:lineStyle(1, 0xf2eef8, a)
			for i = 0, 6 do
				local q = math.pi + i * math.pi / 6
				g:lineBetween(cx, 0, cx + math.cos(q) * w, math.sin(q) * 10)
			end
			for _, k in { 0.35, 0.65, 0.95 } do g:strokeEllipse(cx, 0, w * 2 * k, 18 * k) end
		end
		for _, H in v.hn or {} do -- GRASPING DARK
			local hx, ht, k, w = H[1], H[2], H[3], v.cw or CURSE.warn
			g:fillStyle(0x8a2aff, 0.2 + 0.4 * k * (t % 6 < 3 and 1 or 0.7))
			g:fillEllipse(hx, 0, CURSE.w * 2 * k + 6, 7)
			if ht >= w then
				local u = math.min(1, (ht - w) / 6)
				local top = -CURSE.h * u * (ht > w + CURSE.up - 6 and math.max(0, (w + CURSE.up - ht) / 6) or 1)
				poly(g, { pt(hx - 9, 0), pt(hx - 7, top + 18), pt(hx + 7, top + 18), pt(hx + 9, 0) }, 0x0a0612)
				for i = 0, 3 do
					local fx = hx - 9 + i * 6
					poly(g, { pt(fx, top + 20), pt(fx + 2 + math.sin(t * 0.5 + i) * 2, top - 4 - ((i == 1 or i == 2) and 6 or 0)), pt(fx + 5, top + 20) }, 0x0a0612)
				end
				g:fillStyle(0x8a2aff, 0.6)
				g:fillCircle(hx, top + 24, 3)
			end
		end
		-- the storm masks' tells: a yellow mark where each bolt will land, faint outlines on the poison, a ring round the hole
		for _, S in v.st or {} do
			if S[2] < THUNDER.lead then
				local k = S[2] / THUNDER.lead
				g:fillStyle(0xffe04a, 0.25 + 0.45 * k * (t % 6 < 3 and 1 or 0.6))
				g:fillEllipse(S[1], 0, 20 + 30 * k, 8)
			end
		end
		for _, Z in v.zn or {} do
			if Z[4] >= 0 then
				local a = math.min(1, (Z[5] - Z[4]) / 30) * 0.18
				g:fillStyle(0x8aff4a, a)
				if Z[1] == "cloud" then g:fillCircle(Z[2], Z[3], 42) else g:fillEllipse(Z[2], -2, 80, 8) end
			end
		end
		if v.ho and v.ho[3] < 0 then
			g:lineStyle(2, 0xa04aff, 0.6 * (t % 6 < 3 and 1 or 0.5))
			g:strokeCircle(v.ho[1], v.ho[2], VOIDH.r + 8 * (v.ho[3] / -VOIDH.open))
		end
		if v.sk then
			g:lineStyle(1, 0xe8e0ff, 0.8)
			g:lineBetween(v.sk[3] or v.sk[1], v.sk[4] or -460, v.sk[1], v.sk[2] - 60)
		end
		for _, gh in v.gh or {} do drawGhost(g, gh) end
		-- HIM
		local Kv = v.k
		if Kv[8] == 0 and Kv[4] > 0.02 then
			local j = jointsOf(v)
			if Kv[6] == "kaiju" then drawKaiju(g, v, j, bs.fl == 1, t) else drawHunter(g, v, j, bs.fl == 1, t) end
		end
	end

	--------------------------------------------------------------------------- over the roof
	function K.drawFront(g, bs)
		local v = bs.v
		local t = v.t
		local d = v.k[3]
		local j = jointsOf(v)
		if v.orb then -- the masks circling him in THE FOURTH MASK, cracking as they speed up
			local BL = beltList(v)
			for i0, m in BL do
				local q = t * (0.05 + v.orb * 0.25) + (i0 - 1) * math.pi * 2 / #BL
				local r = 70 - v.orb * 40
				drawMask(g, v, m, j.chest.x + math.cos(q) * r, j.chest.y - 10 + math.sin(q) * r * 0.5, 1.3, 1, q, v.orb > 0.5)
			end
		end
		for _, m in v.fa or {} do drawMask(g, v, m[1], m[2], m[3], 1.2, d, m[4], true) end
		for _, L in v.ln or {} do
			g:lineStyle(1 + L[4] * 2, L[5], 0.3 + 0.6 * L[4] * (t % 4 < 2 and 1 or 0.5))
			g:lineBetween(L[1], L[3], L[2], L[3])
		end
		for _, A in v.ar or {} do drawArc(g, A, d) end
		for _, f in v.fi or {} do -- foxfire
			local s = f[3] == 1 and 1.7 or 1
			g:fillStyle(0x5ab8ff, 0.25)
			g:fillCircle(f[1], f[2], 16 * s)
			g:fillStyle(0x3a8aff, 0.9)
			g:fillCircle(f[1], f[2], 8 * s)
			g:fillTriangle(f[1] - 7 * s, f[2] - 2, f[1] + 7 * s, f[2] - 2, f[1], f[2] - 18 * s - math.sin(t * 0.5 + f[4]) * 3)
			g:fillStyle(0xffffff, 1)
			g:fillCircle(f[1], f[2], 3.5 * s)
		end
		for _, s in v.cs or {} do -- crimson crescents (drawn as a strip: the shape is a crescent)
			local sx, sy, sd = s[1], s[2], s[3]
			g:fillStyle(0xff2a3a, 0.35)
			g:fillEllipse(sx - sd * 10, sy, 60, 50)
			local outer, inner = {}, {}
			for i = 0, 10 do
				local q = -1.3 + i * 0.26
				outer[i + 1] = pt(sx + math.cos(q) * 24 * sd, sy + math.sin(q) * 28)
				inner[i + 1] = pt(sx + math.cos(q) * 14 * sd - sd * 4, sy + math.sin(q) * 20)
			end
			g:fillStyle(0xff3a3a, 1)
			for i = 1, 10 do
				g:fillTriangle(outer[i].x, outer[i].y, outer[i + 1].x, outer[i + 1].y, inner[i + 1].x, inner[i + 1].y)
				g:fillTriangle(outer[i].x, outer[i].y, inner[i + 1].x, inner[i + 1].y, inner[i].x, inner[i].y)
			end
			g:lineStyle(2, INK, 1)
			g:strokePoints(outer, false)
			g:strokePoints(inner, false)
			g:fillStyle(0xffffff, 0.9)
			g:fillRect(sx + sd * 18 - 1, sy - 10, 2, 20)
			for i = 1, 3 do
				g:lineStyle(2, 0xff5a5a, 0.5 - i * 0.12)
				g:lineBetween(sx - sd * i * 14, sy - 16, sx - sd * i * 14, sy + 16)
			end
		end
		for _, f in v.fe or {} do -- black steel feathers
			local a = f[3]
			local c, s = math.cos(a), math.sin(a)
			local function P(u, w) return pt(f[1] + c * u - s * w, f[2] + s * u + c * w) end
			poly(g, { P(9, 0), P(-2, -3.5), P(-9, 0), P(-2, 3.5) }, 0x15121c, f[4] == 1 and math.max(0, 1 - f[5] / 60) or 1)
			if f[4] == 0 then
				g:lineStyle(1, 0x9ad8ff, 0.8)
				local q, r = P(-9, 0), P(-20, 0)
				g:lineBetween(q.x, q.y, r.x, r.y)
			end
		end
		for _, W in v.wl or {} do -- BRICK WALLS
			local h = WALL.h * math.min(1, W[2] / 12)
			local bw, bh = 14, 8
			local y = 0
			while y < h do
				for i = -1, 1 do
					local off = ((y // bh) % 2) * bw / 2
					drawBrick(g, W[1] - WALL.w + i * bw + off + bw / 2 - 4, -y - bh, bw, bh)
				end
				y += bh
			end
		end
		for _, w in v.wb or {} do
			g:fillStyle(0xf2eef8, 0.9)
			g:fillCircle(w[1], w[2], 5)
		end
		if v.cy then -- the CYCLONE
			local cx, ct = v.cy[1], v.cy[2]
			local grow = math.min(1, ct / 20)
			local H = CYCLONE.h * grow
			for i = 0, 8 do
				local y, w, ph = -i * H / 8, (10 + i * 5) * grow, t * 0.4 + i
				g:lineStyle(3, i % 2 == 1 and 0xd8ecff or 0x9ad8ff, 0.55)
				g:strokeEllipse(cx + math.sin(ph) * 4, y, w * 2, 8)
			end
			if H > 1 then
				for i = 0, 5 do
					local q, y = t * 0.3 + i * 1.05, -((t * 2 + i * 19) % H)
					g:fillStyle(i % 2 == 1 and 0x15121c or 0xffffff, 0.8)
					g:fillRect(cx + math.cos(q) * (10 + -y * 0.25), y, 3, 2)
				end
			end
		end
		if v.gz then -- THE GAZE
			local G = v.gz
			if G[6] == 0 then
				g:lineStyle(1, 0x8a2aff, 0.2 + 0.6 * G[5] * (t % 4 < 2 and 1 or 0.5))
				g:lineBetween(-290, G[2], 290, G[2])
			else
				g:lineStyle(GAZE.w * 1.6, 0x8a2aff, 0.3)
				g:lineBetween(G[3], G[4], G[1], G[2])
				g:lineStyle(GAZE.w * 0.7, 0xc89aff, 0.9)
				g:lineBetween(G[3], G[4], G[1], G[2])
				g:lineStyle(3, 0xffffff, 1)
				g:lineBetween(G[3], G[4], G[1], G[2])
				g:fillStyle(0xffffff, 1)
				g:fillCircle(G[1], G[2], 6)
				g:fillStyle(0x8a2aff, 0.4)
				g:fillCircle(G[1], G[2], 16)
			end
		end
		for _, w in v.wv or {} do -- the waves
			local wx, wd, wh, kind = w[1], w[2], w[3], w[4]
			local c = kind == "water" and 0x3ae0ff or (kind == "oni" and 0xff3a2a or (kind == "brick" and 0xc8582a or 0xffa030))
			local top = kind == "water" and 0xffffff or 0xffe0a0
			poly(g, { pt(wx - wd * 18, 0), pt(wx - wd * 6, -wh), pt(wx + wd * 6, -wh * 0.7), pt(wx + wd * 16, 0) }, c, 0.85)
			g:fillStyle(top, 0.9)
			g:fillCircle(wx, -wh + 2, 3)
			g:fillCircle(wx + wd * 6, -wh * 0.7, 2)
		end
		for _, r in v.rk or {} do -- falling chunks and bricks
			local rx, ry, rs, rt, rw = r[1], r[2], r[3], r[4], r[5]
			if rt < rw then
				local k = rt / rw
				g:fillStyle(0x000000, 0.25 + 0.3 * k)
				g:fillEllipse(rx, 0, rs * 3 * k, 6)
			elseif r[6] == 1 then
				drawBrick(g, rx - rs * 1.4, ry - rs, rs * 2.8, rs * 2)
			else
				g:fillStyle(INK, 1)
				g:fillRect(rx - rs - 2, ry - rs - 2, rs * 2 + 4, rs * 2 + 4)
				g:fillStyle(C.roof[2], 1)
				g:fillRect(rx - rs, ry - rs, rs * 2, rs * 2)
				g:fillStyle(C.roof[1], 1)
				g:fillRect(rx - rs, ry - rs, rs * 2, 3)
			end
		end
		if v.be then -- the CORE BEAM
			local Bm = v.be
			if Bm[1] == "charge" then
				if Bm[5] then
					g:lineStyle(1, 0xffa030, 0.3 + 0.6 * Bm[2] * (t % 4 < 2 and 1 or 0.4))
					g:lineBetween(Bm[3], Bm[4], Bm[5] + (Bm[5] - Bm[3]) * 3, Bm[6] + (Bm[6] - Bm[4]) * 3)
				end
			elseif Bm[7] then
				local L = 560
				local x2, y2 = Bm[3] + Bm[7] * L, Bm[4] + Bm[8] * L
				for _, q in { { BEAM.w * 2.6, 0xff5a1a, 0.35 }, { BEAM.w * 1.4, 0xffa030, 0.9 }, { BEAM.w * 0.5, 0xffffff, 1 } } do
					g:lineStyle(q[1], q[2], q[3])
					g:lineBetween(Bm[3], Bm[4], x2, y2)
				end
			end
		end
		-- RAIJIN / DOKU / YAMI: the bolts, the arc, the poison, the black hole, the void cannon
		for _, S in v.st or {} do
			local st = S[2]
			if st >= THUNDER.lead - 6 and st < THUNDER.lead + 14 then
				local a = st < THUNDER.lead and 0.5 or 1
				bolt(g, S[1] + math.sin(S[1]) * 30, -380, S[1], 0, S[1] + st // 3, st < THUNDER.lead and 1 or 3, 0xffe04a)
				if st >= THUNDER.lead then
					g:fillStyle(0xfff4a0, 0.6 * a)
					g:fillEllipse(S[1], -2, 60, 12)
				end
			end
		end
		if v.a2 then
			local P = v.a2
			for i = 1, #P - 1 do bolt(g, P[i][1], P[i][2], P[i + 1][1], P[i + 1][2], i + t // 3, 2, 0xffe04a) end
		end
		for _, Z in v.zn or {} do
			local zt, life = Z[4], Z[5]
			if Z[1] == "cloud" then
				if zt < 0 then -- the flask flying in
					local k = 1 + zt / 30
					g:fillStyle(0x8aff4a, 1)
					g:fillCircle(lerp(Z[2] - d * 120, Z[2], k), Z[3] - math.sin(k * math.pi) * 60, 4)
				else
					local a = math.min(1, zt / 10, (life - zt) / 30)
					for i = 0, 6 do
						local q = i * 0.9 + t * 0.02
						g:fillStyle(i % 2 == 1 and 0x6ad83a or 0x9aff5a, 0.35 * a)
						g:fillCircle(Z[2] + math.cos(q) * 22, Z[3] + math.sin(q) * 14, 18 + (i % 3) * 5)
					end
				end
			else
				local k = zt < 0 and (1 + zt / 34) or 1
				local a = zt < 0 and 0.6 or math.min(1, (life - zt) / 30)
				g:fillStyle(0x4a8a2a, 0.7 * a)
				g:fillEllipse(Z[2], -2, 80 * k, 10)
				g:fillStyle(0xa8ff5a, 0.6 * a)
				g:fillEllipse(Z[2], -3, 60 * k, 5)
				for i = 0, 2 do
					local bt = (t + i * 13 + Z[2]) % 30
					g:fillStyle(0xc8ff4a, 0.7 * a * (1 - bt / 30))
					g:fillCircle(Z[2] - 24 + i * 24, -4 - bt * 0.6, 2 + bt * 0.08)
				end
			end
		end
		if v.ho and v.ho[3] >= 0 then
			local hx, hy, ht = v.ho[1], v.ho[2], v.ho[3]
			local grow = math.min(1, ht / 20)
			if ht > VOIDH.life then grow = math.max(0, 1 - (ht - VOIDH.life) / 4) end
			for i = 0, 7 do -- the disc's swirl
				local q = t * 0.12 + i * math.pi / 4
				g:lineStyle(2, i % 2 == 1 and 0xb06aff or 0x6a2acc, 0.6 * grow)
				g:lineBetween(hx + math.cos(q) * 22 * grow, hy + math.sin(q) * 22 * grow, hx + math.cos(q + 0.8) * 46 * grow, hy + math.sin(q + 0.8) * 46 * grow)
			end
			g:fillStyle(0x6a2acc, 0.25 * grow)
			g:fillCircle(hx, hy, 40 * grow)
			g:fillStyle(0x000000, 1)
			g:fillCircle(hx, hy, 22 * grow)
			g:lineStyle(2, 0xd8b8ff, 0.9 * grow)
			g:strokeCircle(hx, hy, 23 * grow)
		end
		if v.ry then
			local R = v.ry
			if R[5] == 0 then
				g:fillStyle(0xff5ad0, 0.4)
				g:fillCircle(R[1], R[2], 4 + 10 * R[6])
				g:fillStyle(0xffffff, 0.9)
				g:fillCircle(R[1], R[2], 2 + 4 * R[6])
				g:lineStyle(1, 0xff5ad0, 0.3 + 0.5 * R[6])
				g:lineBetween(R[1], R[2], R[1] + R[3] * 600, R[2] + R[4] * 600)
			else
				for _, q in { { CANNON.w * 2.4, 0xa04aff, 0.35 }, { CANNON.w * 1.2, 0xff5ad0, 0.85 }, { 4, 0xffffff, 1 } } do
					g:lineStyle(q[1], q[2], q[3])
					g:lineBetween(R[1], R[2], R[1] + R[3] * 600, R[2] + R[4] * 600)
				end
			end
		end
		-- THE NEON mask: the glowing blade, the tether, the RAY bolts, the LANCE, the OVERDRIVE
		local cols = rivalCols(v)
		local c1, c2 = cols[1], cols[2]
		if v.k[7] == "neon" and v.k[8] == 0 and v.k[6] == "man" then
			g:lineStyle(7, c2, 0.25)
			g:lineBetween(j.h1.x, j.h1.y, j.tip.x, j.tip.y)
			g:lineStyle(3, c1, 0.85)
			g:lineBetween(j.h1.x + j.sv.x * 6, j.h1.y + j.sv.y * 6, j.tip.x, j.tip.y)
			g:lineStyle(1, 0xffffff, 0.9)
			g:lineBetween(j.h1.x + j.sv.x * 6, j.h1.y + j.sv.y * 6, j.tip.x, j.tip.y)
			if v.rfp and t % 7 < 5 then -- the tether: the mask straining toward its missing piece
				local ax, ay, bx2, by2 = j.head.x, j.head.y, v.rfp[1], v.rfp[2] - 34
				local px, py = ax, ay
				for i = 1, 8 do
					local k = i / 8
					local qx = lerp(ax, bx2, k) + (i < 8 and math.sin(t * 0.7 + i * 2) * 7 or 0)
					local qy = lerp(ay, by2, k) + (i < 8 and math.cos(t * 0.9 + i) * 7 or 0)
					g:lineStyle(2, i % 2 == 1 and c1 or c2, 0.55)
					g:lineBetween(px, py, qx, qy)
					px, py = qx, qy
				end
			end
		end
		for _, s in v.ns or {} do
			g:lineStyle(6, s[5], 0.3)
			g:lineBetween(s[1], s[2], s[1] - s[3] * 3, s[2] - s[4] * 3)
			g:lineStyle(2, 0xffffff, 1)
			g:lineBetween(s[1], s[2], s[1] - s[3] * 2, s[2] - s[4] * 2)
			g:fillStyle(s[5], 0.9)
			g:fillCircle(s[1], s[2], 4)
		end
		if v.la then
			if v.la[1] == 0 then
				g:lineStyle(1, c2, 0.4 + 0.5 * v.la[2] * (t % 4 < 2 and 1 or 0.4))
				g:lineBetween(j.tip.x, j.tip.y, j.tip.x + j.sv.x * LANCE.reach, j.tip.y + j.sv.y * LANCE.reach)
			else
				local P = {}
				local i = 0
				while i * 26 < LANCE.reach do
					local q = pt(j.tip.x + j.sv.x * i * 26, j.tip.y + j.sv.y * i * 26)
					if q.y > 0 then
						table.insert(P, pt(q.x, 0))
						break
					end
					table.insert(P, q)
					i += 1
				end
				local e = P[#P]
				for _, q in { { LANCE.w * 2.4, c2, 0.3 }, { LANCE.w * 1.3, c1, 0.8 }, { 3, 0xffffff, 1 } } do
					g:lineStyle(q[1], q[2], q[3])
					g:lineBetween(j.tip.x, j.tip.y, e.x, e.y)
				end
				g:fillStyle(0xffffff, 0.8)
				g:fillCircle(e.x, e.y, 8 + math.sin(t) * 3)
			end
		end
		if v.od then
			local O = v.od
			local st, ok, x0, od = O[1], O[2], O[3], O[4]
			local x1 = od * 640
			local xa, xb, top = math.min(x0, x1), math.max(x0, x1), ODRV.top
			if st ~= "fire" then -- the warning band: stripes in front of him, flashing faster
				local f = st == "wait" and (t % 4 < 2 and 1 or 0.3) or (0.35 + 0.4 * ok * (t % 10 < 5 and 1 or 0.6))
				g:fillStyle(c2, 0.08 + 0.12 * f)
				g:fillRect(xa, top, xb - xa, -top)
				for i = 0, 23 do
					local span = xb - xa + 40
					local sx = xa + (((i * 40 + t * 2 * od) % span) + span) % span
					g:fillStyle(c1, 0.15 * f)
					g:fillTriangle(sx, top, sx + 14, top, sx - 6, 0)
				end
				g:lineStyle(2, c1, 0.6 * f)
				g:lineBetween(xa, top, xb, top)
				local r = 6 + 22 * (st == "wait" and 1 or ok)
				g:fillStyle(c2, 0.35)
				g:fillCircle(j.tip.x, j.tip.y, r * 1.6)
				g:fillStyle(c1, 0.6)
				g:fillCircle(j.tip.x, j.tip.y, r)
				g:fillStyle(0xffffff, 0.9)
				g:fillCircle(j.tip.x, j.tip.y, r * 0.45)
			else -- THE BEAM
				local wob = math.sin(t * 1.3) * 4
				g:fillStyle(c2, 0.4)
				g:fillRect(xa, top - 14 + wob, xb - xa, -top + 14)
				g:fillStyle(c1, 0.75)
				g:fillRect(xa, top + 6 - wob, xb - xa, -top - 10)
				g:fillStyle(0xffffff, 0.95)
				g:fillRect(xa, top + 26, xb - xa, -top - 46)
				for i = 0, 15 do
					local yy = top + ((i * 23 + t * 5) % -top)
					g:fillStyle(i % 2 == 1 and c1 or 0xffffff, 0.5)
					g:fillRect(xa + ((i * 151 + t * 40) % (xb - xa)), yy, 60, 2)
				end
				g:fillStyle(0xffffff, 1)
				g:fillCircle(x0, -52, 40 + wob * 2)
			end
		end
		-- HLB: the demon ghosts, the chop's glint, STUNNED
		for _, D in v.dm or {} do drawDemon(g, D) end
		if v.gl then
			local gx, gy, gt = v.gl[1], v.gl[2], v.gl[3]
			local k, r = 1 - gt / 14, 4 + gt * 2
			g:fillStyle(0xffffff, k)
			g:fillTriangle(gx - r, gy, gx + r, gy, gx, gy - 2)
			g:fillTriangle(gx - r, gy, gx + r, gy, gx, gy + 2)
			g:fillTriangle(gx, gy - r, gx, gy + r, gx - 2, gy)
			g:fillTriangle(gx, gy - r, gx, gy + r, gx + 2, gy)
			g:fillStyle(0xff7a3a, 0.5 * k)
			g:fillCircle(gx, gy, r * 0.5)
		end
		for _, f in v.su or {} do
			local cx, cy = f[1], f[2] - 58
			for i = 0, 4 do
				local q = t * 0.12 + i * math.pi * 2 / 5
				local x, y = cx + math.cos(q) * 16, cy + math.sin(q) * 5
				if i < 3 then
					g:fillStyle(STUN_COL[i + 1], 1)
					g:fillTriangle(x - 3, y, x + 3, y, x, y - 3)
					g:fillTriangle(x - 3, y, x + 3, y, x, y + 3)
				else
					drawDemon(g, { x, y, 3.5, math.cos(q) > 0 and -1 or 1, 30, 60, i })
				end
			end
		end
		-- the arena's hazards
		if v.sg then -- NEON SIGN
			local sx, sy, sk, sc = v.sg[1], v.sg[2], v.sg[3], v.sg[4]
			g:fillStyle(sc, 0.2 + 0.3 * sk * (t % 6 < 3 and 1 or 0.5))
			g:fillEllipse(sx, 0, SIGN.w * (0.6 + 0.4 * sk), 8)
			if sy > -400 then
				g:fillStyle(INK, 1)
				g:fillRect(sx - SIGN.w / 2 - 2, sy - 22, SIGN.w + 4, 34)
				g:fillStyle(0x14061e, 1)
				g:fillRect(sx - SIGN.w / 2, sy - 20, SIGN.w, 30)
				g:lineStyle(2, sc, 1)
				g:strokeRect(sx - SIGN.w / 2 + 3, sy - 17, SIGN.w - 6, 24)
				g:fillStyle(sc, 1)
				for i = 0, 3 do g:fillRect(sx - 20 + i * 11, sy - 10, 7, 10) end
			end
		end
		if v.vt then -- STEAM VENT
			local vx, vk, on = v.vt[1], v.vt[2], v.vt[3]
			if on == 0 then
				if t % 6 < 3 then
					g:fillStyle(0xd8d8e8, 0.3 * vk)
					g:fillCircle(vx + math.sin(t * 2.7) * 3, -30, 6 + vk * 6)
				end
			else
				for i = 0, 7 do
					local y = -24 - ((t * 5 + i * 26) % 180)
					g:fillStyle(0xe8e8f4, 0.5 - (-y - 24) / 400)
					g:fillCircle(vx + math.sin(t * 0.3 + i) * 6, y, 14 + (-y) * 0.08)
				end
			end
		end
		for i = 0, 11 do -- the rain's splashes on the roof
			local x = -270 + ((i * 47 + t * 7) % 540)
			local k = (t + i * 5) % 10
			if k < 4 then
				g:fillStyle(0xd8e8ff, 0.5 - k * 0.1)
				g:fillEllipse(x, -1, 4 + k * 2, 2)
			end
		end
	end

	--------------------------------------------------------------------------- the screen (640 x 360)
	--- The CLASH split: two slanted manga panels - his burning kaiju eye on the left, yours on the right.
	local function drawSplit(g, S, t)
		local W, H = VIEW_W, VIEW_H
		local k = math.min(1, S[1] / 8)
		local sh = math.sin(t * 2.3) * 2
		local mx = W / 2
		g:fillStyle(0x000000, 0.75 * k)
		g:fillRect(0, 0, W, H)
		local function panel(pts, c)
			local o = {}
			for i, q in pts do o[i] = pt(q.x + (q.x < mx and -3 or 3), q.y) end
			g:fillStyle(INK, 1)
			g:fillPoints(o)
			g:fillStyle(c, 1)
			g:fillPoints(pts)
		end
		local L, Rr = {}, {}
		for i, q in { pt(-10, 40), pt(mx + 30, 40), pt(mx - 30, H - 40), pt(-10, H - 40) } do L[i] = pt(q.x - (1 - k) * W / 2 + sh, q.y) end
		for i, q in { pt(mx + 40, 40), pt(W + 10, 40), pt(W + 10, H - 40), pt(mx - 20, H - 40) } do Rr[i] = pt(q.x + (1 - k) * W / 2 - sh, q.y) end
		panel(L, 0x2a0a0e)
		panel(Rr, 0x0e1424)
		for i = 0, 21 do
			local yy, xx = 50 + ((i * 41) % (H - 100)), (i * 137 + t * 50) % (W / 2)
			g:fillStyle(i % 2 == 1 and 0xff3a2a or 0xffffff, 0.25)
			g:fillRect(xx - (1 - k) * W / 2, yy, 50, 2)
			g:fillStyle(0xffffff, 0.2)
			g:fillRect(W / 2 + xx + (1 - k) * W / 2, yy, 50, 2)
		end
		local ex, ey = W * 0.25 - (1 - k) * W / 2 + sh, H / 2 -- his eye: bone, a burning slit
		g:fillStyle(C.bone, 1)
		g:fillEllipse(ex, ey, 200, 110)
		g:fillStyle(INK, 1)
		g:fillTriangle(ex - 90, ey - 10, ex + 90, ey - 30, ex + 70, ey + 20)
		g:fillStyle(C.eye, 1)
		g:fillEllipse(ex + 6, ey - 6, 70, 16)
		g:fillStyle(0xff3a2a, 1)
		g:fillEllipse(ex + 6, ey - 6, 10, 16)
		g:fillStyle(0xff3a2a, 0.3)
		g:fillCircle(ex + 6, ey - 6, 40)
		local fx = W * 0.76 + (1 - k) * W / 2 - sh -- your eye: determined, in your colour
		g:fillStyle(INK, 1)
		g:fillEllipse(fx, ey, 170, 60)
		g:fillStyle(0xffffff, 1)
		g:fillEllipse(fx - 4, ey + 2, 140, 40)
		g:fillStyle(S[2], 1)
		g:fillCircle(fx - 14, ey + 2, 18)
		g:fillStyle(INK, 1)
		g:fillCircle(fx - 14, ey + 2, 9)
		g:fillStyle(0xffffff, 1)
		g:fillCircle(fx - 20, ey - 4, 4)
		g:fillStyle(INK, 1)
		g:fillTriangle(fx - 90, ey - 38, fx + 80, ey - 20, fx + 80, ey - 30)
		g:lineStyle(4, 0xffffff, k)
		g:lineBetween(mx + 30, 40, mx - 30, H - 40)
	end
	function K.drawScreen(g, bs, _, viewOf)
		local v = bs.v
		local t = v.t
		local W, H = VIEW_W, VIEW_H
		-- the rain: slanted streaks over everything
		g:lineStyle(1, 0xb8c8ff, 0.35)
		for i = 0, 89 do
			local x = ((i * 97 + t * 3) % (W + 80)) - 40
			local y = ((i * 53 + t * 14) % (H + 40)) - 20
			g:lineBetween(x, y, x - 3, y + 12)
		end
		if v.spl then drawSplit(g, v.spl, t) end
		if v.bk > 0.01 then -- the letterbox
			local bh = BARS * v.bk
			g:fillStyle(0x000000, 1)
			g:fillRect(0, 0, W, bh)
			g:fillRect(0, H - bh, W, bh)
		end
		if v.ci then -- the mask CUT-IN: a slanted manga panel, his eye through the mask's hole and its name
			local M = MASKS[v.ci[1]]
			local k = v.ci[2]
			if M then
				local slide = k < 8 and 1 - k / 8 or (k > 48 and (k - 48) / 8 or 0)
				local ox = slide * W * (k < 8 and 1 or -1)
				local y0, y1 = 118, 210
				g:fillStyle(INK, 1)
				g:fillPoints({ pt(ox - 20, y0 - 4), pt(ox + W + 20, y0 - 14), pt(ox + W + 20, y1 + 4), pt(ox - 20, y1 + 14) })
				g:fillStyle(M.col, 1)
				g:fillPoints({ pt(ox, y0), pt(ox + W, y0 - 10), pt(ox + W, y1), pt(ox, y1 + 10) })
				for i = 0, 29 do
					local yy, xx = y0 + ((i * 37) % (y1 - y0)), ox + ((i * 131 + k * 40) % W)
					g:fillStyle(i % 3 ~= 0 and INK or M.acc, 0.35)
					g:fillRect(xx, yy, 60 + (i % 4) * 30, 2)
				end
				local ex, ey = ox + 170, (y0 + y1) / 2
				g:fillStyle(INK, 1)
				g:fillEllipse(ex, ey, 150, 52)
				g:fillStyle(0xf2cfae, 1)
				g:fillEllipse(ex, ey, 132, 38)
				g:fillStyle(0xffffff, 1)
				g:fillEllipse(ex + 6, ey, 84, 26)
				g:fillStyle(M.aura, 1)
				g:fillCircle(ex + 14, ey, 13)
				g:fillStyle(INK, 1)
				g:fillCircle(ex + 14, ey, 7)
				g:fillStyle(0xffffff, 1)
				g:fillCircle(ex + 10, ey - 5, 3)
				g:fillStyle(INK, 1)
				g:fillTriangle(ex - 70, ey - 16, ex + 70, ey - 26, ex + 60, ey - 14)
				-- (the web game's texts sit by their top-left corner; Gfx centres them)
				g:text(ox + 290 + #M.name * 11, y0 + 31, M.name, { size = 26, color = M.acc, stroke = INK, strokeW = 9 })
				g:text(ox + 294 + #M.sub * 3.6, y0 + 62, M.sub, { size = 8, color = 0xffffff, stroke = INK, strokeW = 3 })
			end
		end
		if v.wd then -- the big sound word
			local text, c, wt = v.wd[1], v.wd[2], v.wd[3]
			local s = 1 + math.max(0, 6 - wt) * 0.12
			g:text(W / 2 + math.sin(wt * 0.9) * (wt < 10 and 3 or 0), 96, text, { size = 16 * s, color = c, stroke = INK, strokeW = 5, alpha = wt > 30 and (40 - wt) / 10 or 1 })
		end
		if v.fw > 0 then
			g:fillStyle(0xffffff, v.fw / 12 * 0.7)
			g:fillRect(0, 0, W, H)
		end
		if v.imp > 0 then -- IMPACT FRAME: ink, white rays from the hit
			local P = v.ia or { 0, 0 }
			local sx, sy = viewOf(P[1], P[2])
			g:fillStyle(v.imp % 2 == 1 and 0x000000 or 0xffffff, 0.3)
			g:fillRect(0, 0, W, H)
			g:fillStyle(v.imp % 2 == 1 and 0xffffff or 0x000000, 0.45)
			for i = 0, 17 do
				local q, L = i / 18 * math.pi * 2 + i * 0.3, 700
				g:fillTriangle(sx, sy, sx + math.cos(q - 0.03) * L, sy + math.sin(q - 0.03) * L, sx + math.cos(q + 0.03) * L, sy + math.sin(q + 0.03) * L)
			end
		end
		if v.sl > 0 then
			for i = 0, 13 do
				local y = (i * 29 + t * 7) % H
				g:fillStyle(0xffffff, 0.2)
				g:fillRect(((i * 211 + t * 60) % (W + 200)) - 100, y, 90, 1)
			end
		end
		if v.sb then -- the subtitle: who speaks, what they say (typed out)
			local text, who, c, st, life = v.sb[1], v.sb[2], v.sb[3], v.sb[4], v.sb[5]
			local a = clamp(math.min(1, st / 6, (life - st) / 8), 0, 1)
			local shown = wrapText(string.sub(text, 1, math.ceil(st * 1.6)), 64)
			local y = H - 60
			g:fillStyle(0x000000, 0.85 * a)
			g:fillRect(W / 2 - 290, y - 4, 580, 36)
			g:fillStyle(0xff2a4a, a)
			g:fillRect(W / 2 - 290, y - 4, 3, 36)
			if who and who ~= "" then g:text(W / 2, y + 4, who, { size = 7, color = c, stroke = INK, strokeW = 3, alpha = a }) end
			g:text(W / 2, y + 20, shown, { size = 9, color = 0xffffff, stroke = INK, strokeW = 3, alpha = a })
		end
		if v.jp then -- the Japanese line, big, with a chromatic ghost
			local text, jt, life = v.jp[1], v.jp[2], v.jp[3]
			local a = clamp(math.min(1, jt / 8, (life - jt) / 10), 0, 1)
			local sh = jt < 6 and (6 - jt) * 2 or (t % 30 < 2 and 3 or 0)
			if a > 0 then
				g:text(W / 2 + 3 + sh, 150, text, { size = 46, color = 0x3af0ff, stroke = INK, strokeW = 7, alpha = a * 0.7, font = "bold" })
				g:text(W / 2 - sh * 0.5, 148, text, { size = 46, color = 0xffffff, stroke = 0xff3ab8, strokeW = 7, alpha = a, font = "bold" })
			end
		end
		if v.res then -- the NEON RESONANCE meter
			local cols = rivalCols(v)
			local k = 1 - v.res / RES.len
			local w = 200
			local x0, y = W / 2 - w / 2, 66
			g:fillStyle(INK, 0.8)
			g:fillRect(x0 - 2, y - 2, w + 4, 8)
			g:fillStyle(cols[2], 0.9)
			g:fillRect(x0, y, w * k, 4)
			g:fillStyle(cols[1], t % 8 < 4 and 1 or 0.7)
			g:fillRect(x0, y, w * k, 2)
			g:text(W / 2, 58, "NEON RESONANCE  " .. math.ceil((RES.len - v.res) / 60), { size = 7, color = 0xffffff, stroke = INK, strokeW = 3 })
		end
	end
end

return Draw
