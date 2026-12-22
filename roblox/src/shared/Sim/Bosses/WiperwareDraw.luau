-- WIPERWARE on the players' screens (client only): the web game's drawing code from wiperwareBossStage.js,
-- wiperwareCinema.js and wiperwareInfect.js, through client/Gfx, from the state Wiperware.snapView sends (`bs.v`).
-- His pictures are the web game's own files (BossArt parts: `b_<set>_<n>` body frames anchored at his hips, `face_<n>`,
-- `hand_<kind>`, `orb_<n>`, `heart`, `board`, `ram`, the voids `bg_format` / `bg_wipe` / `bg_decay`).
--   drawSky    - the voids he changes (FORMAT C:'s alert, THE WIPE's wireframe), the drifting red voxels, the alarm beams, the wipe's glow
--   draw       - behind the fighters: him (body, heart, ribs, face, cables, hands, orb), the board (crumbling) and the
--                RAM sticks, the infected board, deleted sectors, webs, the FORMAT warning
--   drawFront  - over the fighters: pop-up windows, scan lines, the pixel storm, rings, links, pixels, the aim lines and
--                the cursor, THE GLARE, the FORMAT beam, his fallen heart, his screen booting
--   drawScreen - the entrance's terminal and pop-up flood, the letterbox, the red vignette, the countdown, the dropped
--                picture, the tearing, the big progress pop-ups, DELETE WIPERWARE? [YES] [YES], his dialogue pop-up,
--                the stage-change sweeps, the FULL SYSTEM WIPE bar and the flashes

local Draw = {}

local VIEW_W, VIEW_H = 640, 360
-- the bg layer (scroll 0.18) seen by the sky picture's camera (0, -20): world (x, y) -> sky (x, y + 3.6)
local SKY_DY = 3.6
-- the voids' place on the sky picture (bg images at (0, -120), scale 3.2)
local BG = { x = 0, y = -120 + SKY_DY, sc = 3.2 }
-- sizes: his hands, the orb, the heart; the dialogue pop-up
local HAND_SC, ORB_SC, HEART_SC = 1.45, 1.6, 1.25
local BOX = { y = VIEW_H - 74, w = 380, h = 50 }

local function lerp(a, b, k) return a + (b - a) * k end
local function clamp(v, a, b) return math.max(a, math.min(b, v)) end
local function hypot(x, y) return math.sqrt(x * x + y * y) end
local function ease(q) return 1 - (1 - clamp(q, 0, 1)) ^ 3 end
local function pt(x, y) return { x = x, y = y } end
--- A pseudo-random 0..1 from a number (the web game uses Math.random in its drawing; these stay steady per frame).
local function hash(n)
	local x = math.sin(n * 12.9898) * 43758.5453
	return x - math.floor(x)
end

function Draw.attach(K)
	local C = K.C
	local WF, POPS, WEB, STORM, WIPE, INTRO, INFECT, GLARE = C.WF, C.POPS, C.WEB, C.STORM, C.WIPE, C.INTRO, C.INFECT, C.GLARE
	local SC = C.SC
	local BossArt = nil
	local function part(name)
		BossArt = BossArt or require(script.Parent.Parent.Parent.Generated.BossArt)
		return BossArt.wiperware and BossArt.wiperware.parts[name]
	end
	--- A picture with its anchor at (ax, ay): scale, flip, rotation (round the anchor), alpha, tint, crop ({ c0, r0, c1, r1 } in its pixels), stretch.
	local function place(g, pic, ax, ay, sc, o)
		if not pic then return end
		o = o or {}
		if o.crop then
			local c0, r0 = math.max(0, o.crop[1]), math.max(0, o.crop[2])
			local c1, r1 = math.min(pic.w, o.crop[3]), math.min(pic.h, o.crop[4])
			if c1 - c0 < 1 or r1 - r0 < 1 then return end
			pic = { img = pic.img, x = pic.x + c0, y = pic.y + r0, w = c1 - c0, h = r1 - r0, ox = pic.ox + c0, oy = pic.oy + r0 }
		end
		local cx, cy = (pic.ox + pic.w / 2) * (o.sx or 1), (pic.oy + pic.h / 2) * (o.sy or 1)
		if o.flip then cx = -cx end
		local r = o.rot or 0
		local c, s = math.cos(r), math.sin(r)
		g:image(ax + (cx * c - cy * s) * sc, ay + (cx * s + cy * c) * sc, pic, { scale = sc, flip = o.flip, rot = r, alpha = o.alpha, tint = o.tint, sx = o.sx, sy = o.sy })
	end
	--- His skeleton points for the frame in the snapshot.
	local function frameOf(v)
		local S = WF["body_" .. v.set]
		return S.frames[v.fi + 1], S
	end
	local function W(v, p) return pt(p[1] * SC, v.by + p[2] * SC) end
	local function screenOf(v)
		local F = frameOf(v)
		local S = {}
		for i, p in F.screen do S[i] = W(v, p) end
		return { x = (S[1].x + S[3].x) / 2, y = (S[1].y + S[3].y) / 2, pts = S }
	end
	local function heartOf(v) return W(v, (frameOf(v)).heart) end
	local function wristOf(v, s)
		local F = frameOf(v)
		return W(v, s < 0 and F.wl or F.wr)
	end
	--- A pop-up window: border, grey body, red title bar with ? and X, a skull icon (screen layer).
	local function uiWin(g, x, y, w, h, a)
		a = a or 1
		g:fillStyle(0x1e1e24, a)
		g:fillRect(x - 1, y - 1, w + 2, h + 2)
		g:fillStyle(0xd4d2ce, a)
		g:fillRect(x, y, w, h)
		g:fillStyle(0xffffff, a)
		g:fillRect(x + 1, y + 1, w - 2, 1)
		g:fillStyle(0xd6161e, a)
		g:fillRect(x + 3, y + 3, w - 6, 11)
		for _, bx in { w - 26, w - 14 } do
			g:fillStyle(0xd4d2ce, a)
			g:fillRect(x + bx, y + 4, 10, 9)
		end
		g:fillStyle(0x141418, a)
		g:fillCircle(x + 16, y + 28, 6)
		g:fillRect(x + 12, y + 32, 8, 4)
		g:lineStyle(2, 0x141418, a)
		g:lineBetween(x + 8, y + 38, x + 24, y + 44)
		g:lineBetween(x + 24, y + 38, x + 8, y + 44)
	end
	--- Text set by its top-left corner (the web game's texts), as Gfx centres them: a rough width per letter.
	local function textTL(g, x, y, s, size, o)
		local lines = string.split(s, "\n")
		local w = 0
		for _, L in lines do w = math.max(w, #L) end
		o = o or {}
		o.size = size
		g:text(x + w * size * 0.5, y + #lines * size * 0.6, s, o)
	end

	--------------------------------------------------------------------------- the sky
	function K.drawSky(g, bs)
		local v = bs.v
		local t = v.t
		g:fillStyle(0x140206, 1) -- (under the void's picture)
		g:fillRect(0, 314, VIEW_W, 46)
		local fmtA = v.ph >= 4 and 0 or v.fmt
		local wipeA = (v.ph >= 4 and v.dk >= 1) and 0 or math.min(1, v.wk0 + (v.wp and 0.6 * v.wp[1] / v.wp[2] or 0))
		if fmtA > 0.01 then place(g, part("bg_format"), BG.x, BG.y, BG.sc, { alpha = fmtA }) end
		if wipeA > 0.01 then place(g, part("bg_wipe"), BG.x, BG.y, BG.sc, { alpha = wipeA }) end
		if v.dk > 0.01 then place(g, part("bg_decay"), BG.x, BG.y, BG.sc, { alpha = v.dk }) end
		g:setOffset(0, SKY_DY, 0, 1, 1)
		for i = 0, 23 do -- drifting red voxels
			local x = ((i * 137 + t * (0.2 + (i % 3) * 0.1)) % 900) - 450
			local y = -360 + ((i * 71 + t * 0.3 * (1 + i % 2)) % 420)
			local cols = v.dk > 0.5 and { 0x6a0008, 0x140002, 0xc01020 } or { 0x7a0a10, 0x4a060a, 0x9e1018 }
			g:fillStyle(cols[i % 3 + 1], 0.6)
			g:fillRect(x, y, 3 + i % 4, 3 + i % 4)
		end
		if v.wp then
			local k = v.wp[1] / v.wp[2]
			g:fillStyle(0xff1010, 0.06 + 0.06 * k + 0.04 * math.sin(t * 0.1))
			g:fillRect(-700, -600, 1400, 900)
		end
		if v.fmt > 0 and v.ph < 4 then -- FORMAT C: on: red alarm beams sweeping the void
			for _, sd in { -1, 1 } do
				local a = math.pi / 2 + sd * (0.5 + 0.45 * math.sin(t * 0.03 + sd))
				local x, y = sd * 420, -420
				g:fillStyle(0xff1010, 0.07 * v.fmt)
				g:fillTriangle(x, y, x + math.cos(a - 0.12) * 900, y + math.sin(a - 0.12) * 900, x + math.cos(a + 0.12) * 900, y + math.sin(a + 0.12) * 900)
			end
		end
		g:setOffset(0, 0, 0, 1, 1)
	end

	--------------------------------------------------------------------------- behind the fighters
	local function drawCursor(g, x, y, k)
		local raw = { { 0, 0 }, { 0, 30 }, { 8, 23 }, { 14, 36 }, { 19, 34 }, { 13, 21 }, { 23, 21 } }
		local pts, sh = {}, {}
		for i, q in raw do
			pts[i] = pt(x + q[1], y - 36 + q[2])
			sh[i] = pt(x + q[1] + 2, y - 36 + q[2] + 2)
		end
		-- (the arrow is concave: drawn as its two convex halves)
		local function arrow(P, c)
			g:fillStyle(c, 1)
			g:fillPoints({ P[1], P[2], P[3], P[6], P[7] })
			g:fillPoints({ P[3], P[4], P[5], P[6] })
		end
		arrow(sh, 0x0b0306)
		arrow(pts, k >= 1 and 0xff2020 or 0xffffff)
		g:lineStyle(1, 0x0b0306, 1)
		g:strokePoints(pts, true)
		g:lineStyle(2, 0xff3030, 0.4 + 0.6 * math.min(1, k))
		g:strokeCircle(x, -2, 30 * (1 - math.min(1, k)) + 8)
	end
	function K.draw(g, bs)
		local v = bs.v
		local t = v.t
		local vis = v.sh > 0
		local F, S = frameOf(v)
		-- his body (deleted from the feet up)
		if vis then
			local pic = part("b_" .. v.set .. "_" .. v.fi)
			if pic then
				local anchorY = S.origin[2] - S.off[2]
				local rows = S.cell[2] * v.sh - (pic.oy + anchorY)
				place(g, pic, 0, v.by, SC, { crop = v.sh < 1 and { 0, 0, pic.w, rows } or nil, tint = v.flash == 1 and 0xffb0b0 or nil })
			end
		end
		-- his heart (beating) and the ribs over it
		local h = heartOf(v)
		local pump = math.max(0, math.sin(v.bt * 2)) ^ 6 * 0.18 + math.max(0, math.sin(v.bt * 2 - 0.9)) ^ 6 * 0.1
		if vis and not v.hf then place(g, part("heart"), h.x, h.y, HEART_SC * (1 + pump), { tint = v.ht }) end
		if v.op == 0 and vis then
			for i = -2, 2 do
				g:lineStyle(3, 0x5a5a66, 1)
				g:lineBetween(h.x - 30, h.y + i * 12 - 4, h.x + 30, h.y + i * 12 + 2)
				g:lineStyle(1, 0x8a8a96, 1)
				g:lineBetween(h.x - 30, h.y + i * 12 - 5, h.x + 30, h.y + i * 12 + 1)
			end
		end
		-- his face on his screen
		local Sc = screenOf(v)
		if vis and v.sh > 0.3 then
			local a, b, d = Sc.pts[1], Sc.pts[2], Sc.pts[4]
			local fx = Sc.x + ((v.fc == K.FACE_INDEX.corrupted or v.gl > 0) and (hash(t) - 0.5) * 6 or 0)
			place(g, part("face_" .. v.fc), fx, Sc.y, 1, { rot = math.atan2(b.y - a.y, b.x - a.x), sx = hypot(b.x - a.x, b.y - a.y) / 64, sy = hypot(d.x - a.x, d.y - a.y) / 64 })
		end
		-- the cables from his wrists to his hands: black, red bands, sagging
		for i = 1, 2 do
			local H = v.hd[i]
			local s = i == 1 and -1 or 1
			if vis and H[5] == 0 then
				local w = wristOf(v, s)
				local ex, ey = H[1] - math.cos(H[3]) * 6, H[2] - math.sin(H[3]) * 6
				local sag = math.min(90, hypot(ex - w.x, ey - w.y) * 0.35)
				local pts = {}
				for k = 0, 16 do
					local q = k / 16
					pts[k + 1] = pt(lerp(w.x, ex, q), lerp(w.y, ey, q) + math.sin(q * math.pi) * sag)
				end
				g:lineStyle(7, 0x0e0e12, 1)
				g:strokePoints(pts, false)
				local k = 1
				while k < 16 do
					local c = k % 4 == 1 and (v.dcy == 1 and (k % 8 == 1 and 0xff2020 or 0x5a0008) or 0xc81820) or 0x18181c
					g:lineStyle(5, c, 1)
					g:lineBetween(pts[k + 1].x, pts[k + 1].y, pts[k + 2].x, pts[k + 2].y)
					k += 2
				end
			end
		end
		-- the board (its ends crumbled away) and the RAM sticks
		local bp = part("board")
		if bp then place(g, bp, 0, 0, SC, { crop = v.half < 280 and { -v.half / SC - bp.ox, 0, v.half / SC - bp.ox, bp.h } or nil, tint = v.dcy == 1 and 0xff8080 or nil }) end
		if v.ram == 1 then
			local rp = part("ram")
			local St = WF.stage.ram
			for i, sd in { -1, 1 } do
				local ax, ay = sd * 165, -95
				if v.rg == 1 then -- (held in his fists while he bashes them together)
					local H = v.hd[i]
					ax, ay = H[1] - 72 + math.sin(t) * 2 + St.ax * SC, H[2] + 30 + St.ay * SC
				end
				place(g, rp, ax, ay, SC, { flip = sd < 0 })
			end
		end
		-- on the board: the infection, deleted sectors, the broken ends, webs, the FORMAT warning
		local X = v.ix
		if X > -9999 or v.glr then
			local c = v.ph >= 4 and INFECT.decay or INFECT.col
			local d = v.ph >= 4 and 0x5a0006 or INFECT.dark
			local pulse = 0.5 + 0.5 * math.sin(t * 0.12)
			local segs = { { -v.half, v.half } }
			for _, D in v.dl or {} do
				if D[3] == "gone" then
					local out = {}
					for _, sgm in segs do
						if D[2] <= sgm[1] or D[1] >= sgm[2] then
							table.insert(out, sgm)
						else
							if D[1] - sgm[1] > 12 then table.insert(out, { sgm[1], D[1] }) end
							if sgm[2] - D[2] > 12 then table.insert(out, { D[2], sgm[2] }) end
						end
					end
					segs = out
				end
			end
			for _, P in segs do
				local x1, x2 = P[1], math.min(P[2], X)
				if x2 > x1 then
					g:fillStyle(c, 0.16 + 0.1 * pulse)
					g:fillRect(x1, -3, x2 - x1, 8)
					g:fillStyle(c, 0.6)
					g:fillRect(x1, -1, x2 - x1, 2)
					local x = math.ceil(x1 / 23) * 23
					while x < x2 do -- veins down the board's face
						local hh = 10 + bit32.band(x * 7, 15)
						local wob = math.sin(t * 0.05 + x) * 2
						g:lineStyle(2, d, 0.9)
						g:lineBetween(x, 1, x + wob, 1 + hh)
						g:lineStyle(1, c, 0.5 + 0.4 * pulse)
						g:lineBetween(x + 4, 1, x + 4 - wob, 1 + hh * 0.7)
						x += 23
					end
				end
			end
		end
		for i, D in v.dl or {} do -- DELETE: the bar filling (drawn in front), then the hole
			if D[3] == "gone" then
				g:fillStyle(0x07020a, 1)
				g:fillRect(D[1], -44, D[2] - D[1], 150)
				for j = 0, 17 do
					g:fillStyle(({ 0xff2a2a, 0x3a0a10, 0xffffff })[j % 3 + 1], 0.6)
					g:fillRect(D[1] + hash(t + j * 7 + i) * (D[2] - D[1] - 6), -44 + hash(t * 3 + j) * 140, 2 + hash(j + t * 5) * 8, 2)
				end
				g:lineStyle(2, 0xff3a3a, 0.8)
				g:strokeRect(D[1], -44, D[2] - D[1], 150)
			else
				g:fillStyle(0xff2020, 0.12 + 0.1 * math.sin(t * 0.4))
				g:fillRect(D[1], -6, D[2] - D[1], 10)
			end
		end
		if v.half < 280 then
			for _, sd in { -1, 1 } do
				g:lineStyle(2, 0xff3a3a, 0.5 + 0.4 * math.sin(t * 0.3))
				g:lineBetween(sd * v.half, -40, sd * v.half, 60)
			end
		end
		for _, w in v.wb or {} do
			local wx, wt, life, sx, sy = w[1], w[2], w[3], w[4], w[5]
			local k, a = math.min(1, wt / 14), math.min(1, (life - wt) / 30)
			if wt < 20 then
				g:lineStyle(2, 0xff8a8a, a)
				g:lineBetween(sx, sy, lerp(sx, wx, k), lerp(sy, -10, k))
			end
			for i = 0, 7 do
				local q = math.pi + i / 7 * math.pi
				g:lineStyle(1, 0xff6a6a, 0.7 * a)
				g:lineBetween(wx, -2, wx + math.cos(q) * WEB.r * k, -2 + math.sin(q) * 30 * k)
			end
			for _, r in { 0.35, 0.7, 1 } do
				g:lineStyle(1, 0xffa0a0, 0.6 * a)
				g:strokeEllipse(wx, -2, WEB.r * 2 * r * k, 60 * r * k)
			end
		end
		for _, m in v.mk or {} do
			if m[1] == "format" then
				local a = 0.2 + 0.25 * math.sin(t * 0.5)
				g:fillStyle(0xff2020, a)
				g:fillRect(m[2], -420, m[3] - m[2], 424)
				local x = m[2]
				while x < m[3] do
					g:fillStyle(0xff2020, 0.6)
					g:fillTriangle(x, -2, x + 10, -2, x + 5, -12)
					x += 20
				end
			end
		end
		-- his hands and the orb
		for i = 1, 2 do
			local H = v.hd[i]
			if vis and H[5] == 0 then place(g, part("hand_" .. H[4]), H[1], H[2], HAND_SC, { rot = H[3] + math.pi / 2, flip = i == 1, tint = v.dcy == 1 and 0xff5a5a or nil }) end
		end
		if vis and v.og == 0 then place(g, part("orb_" .. (t // 6) % WF.orb.n), v.orb[1], v.orb[2], ORB_SC, { tint = v.dcy == 1 and 0xff4a4a or (v.orb[3] > 0 and 0xffd0d0 or nil) }) end
		if K.drawExtra then K.drawExtra(g, bs, part, place) end
	end

	--------------------------------------------------------------------------- over the fighters
	--- A pop-up window lying / falling on the board (a red shadow while it warns).
	local function drawWin(g, w, t)
		local Wd, Ht = POPS.w, POPS.h
		local wx, wy, st, wt, n = w[1], w[2], w[3], w[4], w[5]
		if st == "warn" then
			if wt > 0 then
				g:fillStyle(0xff2020, 0.25 + 0.2 * ((t // 4) % 2))
				g:fillRect(wx - Wd / 2, -6, Wd, 6)
			end
			return
		end
		local x, y = wx - Wd / 2, wy - Ht
		local a = (st == "lie" and wt > POPS.life - 40) and ((t // 3) % 2 == 1 and 0.4 or 1) or 1
		g:fillStyle(0x1e1e24, a)
		g:fillRect(x - 1, y - 1, Wd + 2, Ht + 2)
		g:fillStyle(0xd4d2ce, a)
		g:fillRect(x, y, Wd, Ht)
		g:fillStyle(0xd6161e, a)
		g:fillRect(x + 2, y + 2, Wd - 4, 7)
		g:fillStyle(0xd4d2ce, a)
		g:fillRect(x + Wd - 11, y + 3, 6, 5)
		g:fillRect(x + Wd - 19, y + 3, 6, 5)
		g:fillStyle(0x141418, a)
		g:fillCircle(x + 9, y + 18, 4)
		g:fillRect(x + 6, y + 21, 6, 3)
		for i = 0, math.min(5, n) - 1 do g:fillRect(x + 20 + i * 9, y + 15, 6, 8) end
		g:lineStyle(1, 0x7a7876, a)
		g:lineBetween(x + 20, y + 28, x + Wd - 8, y + 28)
	end
	function K.drawFront(g, bs)
		local v = bs.v
		local t = v.t
		local Sc = screenOf(v)
		for _, D in v.dl or {} do -- DELETE's bar
			if D[3] == "fill" then
				local k, w = math.max(0, D[4] / D[5]), D[2] - D[1]
				g:fillStyle(0x0b0306, 0.85)
				g:fillRect(D[1], -74, w, 16)
				g:fillStyle(0xd6161e, 1)
				g:fillRect(D[1] + 2, -72, (w - 4) * k, 12)
				g:lineStyle(1, 0xffffff, 0.8)
				g:strokeRect(D[1], -74, w, 16)
			end
		end
		for _, m in v.mk or {} do
			if m[1] == "line" then
				g:lineStyle(2, 0xff3030, 0.4 + 0.5 * ((t // 4) % 2))
				local x = -340
				while x < 340 do
					g:lineBetween(x, m[2], x + 12, m[2])
					x += 24
				end
			elseif m[1] == "aim" then
				g:lineStyle(1 + m[6] * 2, 0xff3030, 0.5 + 0.4 * m[6])
				g:lineBetween(m[2], m[3], m[4], m[5])
				g:strokeCircle(m[4], m[5], 14 - m[6] * 6)
			elseif m[1] == "cursor" then
				drawCursor(g, m[2], -60 + math.sin(t * 0.2) * 3, m[3])
			elseif m[1] == "beam" then
				local w = (m[3] - m[2]) * (0.8 + 0.2 * math.sin(t))
				g:fillStyle(0xff3030, 0.5)
				g:fillTriangle(Sc.x - 20, Sc.y, Sc.x + 20, Sc.y, (m[2] + m[3]) / 2, -60)
				g:fillStyle(0xffffff, 0.5 * (1 - m[4]))
				g:fillRect((m[2] + m[3]) / 2 - w / 2, -420, w, 424)
				g:fillStyle(0xff4040, 0.5)
				g:fillRect(m[2], -420, m[3] - m[2], 424)
			elseif K.drawMark then
				K.drawMark(g, bs, m)
			end
		end
		for _, w in v.wn or {} do drawWin(g, w, t) end
		for _, b in v.bd or {} do
			if b[1] == 1 then -- the pixel storm
				local bx, gy, bt, warn, dir = b[2], b[3], b[4], b[5], b[6]
				if bt <= warn then
					local ex = dir > 0 and -340 or 300
					g:fillStyle(0xff2020, 0.15 + 0.15 * ((t // 4) % 2))
					g:fillRect(ex, -360, 40, 370)
					g:fillStyle(0xffffff, 0.5)
					g:fillRect(ex, gy - STORM.gap / 2, 40, 2)
					g:fillRect(ex, gy + STORM.gap / 2, 40, 2)
				else
					local y = -360
					while y < 10 do
						if math.abs(y + 5 - gy) >= STORM.gap / 2 then
							g:fillStyle(((y // 10 + t) % 2 == 1) and 0x9e1018 or 0xff3a3a, 0.9)
							g:fillRect(bx - 14 + ((y * 7) % 9), y, 12, 9)
						end
						y += 10
					end
				end
			else -- a scan line
				local y1, y2, bt, warn, live = b[2], b[3], b[4], b[5], b[6]
				if bt <= warn then
					g:fillStyle(0xff2020, 0.1 + 0.1 * ((t // 4) % 2))
					g:fillRect(-700, y1, 1400, y2 - y1)
					g:lineStyle(1, 0xff3030, 0.7)
					g:lineBetween(-700, (y1 + y2) / 2, 700, (y1 + y2) / 2)
				else
					local k = 1 - (bt - warn) / (live + 12)
					g:fillStyle(0xff3030, 0.7 * k)
					g:fillRect(-700, y1, 1400, y2 - y1)
					g:fillStyle(0xffffff, 0.6 * k)
					g:fillRect(-700, (y1 + y2) / 2 - 3, 1400, 6)
				end
			end
		end
		for _, Rg in v.rg2 or {} do -- the heartbeat's rings (one gap)
			local q = 0
			g:fillStyle(0xff3030, 0.75)
			while q < math.pi * 2 do
				local d = math.abs(((q - Rg[4]) % (math.pi * 2) + math.pi * 3) % (math.pi * 2) - math.pi)
				if d >= Rg[5] / 2 then g:fillRect(Rg[1] + math.cos(q) * Rg[3] - 3, Rg[2] + math.sin(q) * Rg[3] - 3, 6, 6) end
				q += 0.09
			end
		end
		for _, s in v.sh2 or {} do -- the links
			g:fillStyle(0xff4a50, 1)
			g:fillCircle(s[1], s[2], 5)
			g:lineStyle(2, 0xff8a8a, 0.8)
			g:lineBetween(s[1], s[2], s[1] - s[3] * 18, s[2] - s[4] * 18)
		end
		for _, p in v.px or {} do
			g:fillStyle(p[4], math.min(1, p[5] / 20))
			g:fillRect(p[1], p[2], p[3], p[3])
		end
		if v.glr then -- THE GLARE: a beam from his screen sweeping the board
			local k = v.glr
			local half = v.half
			local bx = -half + k * half * 2
			local w = GLARE.w * (0.8 + 0.3 * hash(t))
			local c = v.ph >= 4 and INFECT.decay or INFECT.col
			g:fillStyle(0xff2a2a, 0.35)
			g:fillTriangle(Sc.x - w * 0.6, Sc.y, Sc.x + w * 0.6, Sc.y, bx, -2)
			g:fillTriangle(Sc.x - w * 1.6, Sc.y, Sc.x + w * 1.6, Sc.y, bx + w, -2)
			g:fillStyle(0xffe0d0, 0.9)
			g:fillTriangle(Sc.x - w * 0.25, Sc.y, Sc.x + w * 0.25, Sc.y, bx, -2)
			g:fillStyle(0xffffff, 0.8)
			g:fillCircle(bx, -2, 8 + hash(t + 1) * 4)
			g:fillStyle(c, 0.5)
			g:fillCircle(bx, -2, 18 + hash(t + 2) * 6)
			g:fillStyle(0xffffff, 0.5)
			g:fillCircle(Sc.x, Sc.y, 16 + hash(t + 3) * 6)
		end
		if v.ck == "intro" and v.ct >= INTRO.boot[1] and v.ct < INTRO.boot[2] then -- his screen booting: a loading bar on it
			local k = (v.ct - INTRO.boot[1]) / (INTRO.boot[2] - INTRO.boot[1])
			g:fillStyle(0x07020a, 0.9)
			g:fillRect(Sc.x - 30, Sc.y + 4, 60, 8)
			g:fillStyle(0xff3030, 1)
			g:fillRect(Sc.x - 28, Sc.y + 6, 56 * k, 4)
		end
		if v.hf then -- his heart on the board after he's gone
			place(g, part("heart"), v.hf[1], v.hf[2], HEART_SC * (1 + v.hf[3] * 0.2), { tint = v.hf[4] == 1 and 0x6a5a5a or nil })
		end
		if K.drawFrontExtra then K.drawFrontExtra(g, bs, part, place) end
	end

	--------------------------------------------------------------------------- the screen
	function K.drawScreen(g, bs, _, viewOf)
		local v = bs.v
		local t = v.t
		local W, H = VIEW_W, VIEW_H
		local it = v.ck == "intro" and v.ct or -1
		if it >= 0 and it < INTRO.close then -- the dark, the terminal, the flood
			local fade = it < INTRO.spam and 1 or math.max(0, 1 - (it - INTRO.spam) / 60)
			g:fillStyle(0x000000, fade)
			g:fillRect(0, 0, W, H)
			local cmd = "C:\\> RUN WIPERWARE.EXE"
			local n = math.min(#cmd, it // 3)
			local txt = string.sub(cmd, 1, n) .. ((it // 15) % 2 == 1 and "_" or "")
			if it > INTRO.type then txt = cmd .. "\nLOADING... " .. math.min(100, math.floor((it - INTRO.type) / (INTRO.spam - INTRO.type) * 100)) .. "%" end
			if fade > 0.1 then textTL(g, 40, 150, txt, 9, { color = 0xff4a4a, alpha = fade }) end
			for _, p in v.sp or {} do
				local k = math.min(1, p[3] / 6)
				uiWin(g, p[1] - 50 * k, p[2] - 24 * k, 100 * k, 48 * k)
			end
		end
		if v.bars == 1 then -- the letterbox
			local b = v.ck and math.min(28, v.ct * 2) or 28
			if v.ck == "intro" then b = 0 end
			g:fillStyle(0x000000, 1)
			g:fillRect(0, 0, W, b)
			g:fillRect(0, H - b, W, b)
		end
		if v.vg > 0 and v.ck then -- FULL SYSTEM WIPE: a red vignette breathing with his voice
			local vk = v.vg * (0.85 + 0.15 * math.sin(t * 0.2))
			for i = 0, 5 do
				local b, a = 10 + i * 10, vk * (0.16 - i * 0.025)
				g:fillStyle(0xd0101a, a)
				g:fillRect(0, 28, b, H - 56)
				g:fillRect(W - b, 28, b, H - 56)
				g:fillRect(0, 28, W, b * 0.6)
				g:fillRect(0, H - 28 - b * 0.6, W, b * 0.6)
			end
			local y = 30
			while y < H - 28 do
				g:fillStyle(0x000000, 0.08)
				g:fillRect(0, y, W, 1)
				y += 3
			end
		end
		if v.cd then -- the countdown: huge red numbers punching in
			local text, k, go = v.cd[1], v.cd[2], v.cd[3] == 1
			local sc = (v.cdsc or 1) * (go and 1 + k * 0.3 or 1.9 - math.min(1, k * 4) * 0.9)
			local a = go and clamp((1 - k) / 0.4, 0, 1) or math.min(1, 1.4 - k)
			g:fillStyle(0x000000, 0.55 * a)
			g:fillRect(0, H / 2 - 62, W, 104)
			g:fillStyle(0xff2020, 0.8 * a)
			g:fillRect(0, H / 2 - 62, W, 2)
			g:fillRect(0, H / 2 + 40, W, 2)
			g:text(W / 2 + (k < 0.15 and (hash(t) - 0.5) * 6 or 0), H / 2 - 10, text, { size = 88 * sc, color = 0xff2a2a, stroke = 0x14040a, strokeW = 10, alpha = a })
			if not go then g:text(W / 2, H / 2 - 52, "FULL SYSTEM WIPE IN", { size = 8, color = 0xffffff, stroke = 0x14040a, strokeW = 3, alpha = a }) end
		end
		if v.bo > 0 then -- the picture dropped out
			g:fillStyle(0x000000, 1)
			g:fillRect(0, 0, W, H)
			if v.bo % 6 < 3 then
				g:fillStyle(0xff2020, 0.6)
				g:fillRect(0, H / 2 - 1, W, 2)
			end
		end
		if v.gl > 0 then -- tearing
			for i = 0, 5 do
				g:fillStyle(({ 0xff2a2a, 0x000000, v.dcy == 1 and 0x6a0008 or 0x30e0ff })[i % 3 + 1], 0.35)
				g:fillRect(hash(t + i) * 40 - 20, hash(t * 2 + i) * H, W, 2 + hash(t * 3 + i) * 8)
			end
		end
		if v.bb then -- a big progress pop-up in the middle
			local w, h = 300, 66
			local x, y = (W - w) / 2, v.ck == nil and 30 or 96
			local k = math.min(1, v.bb[2] / v.bb[3])
			uiWin(g, x, y, w, h)
			g:fillStyle(0x141418, 1)
			g:fillRect(x + 40, y + 42, w - 56, 12)
			g:fillStyle(0xd6161e, 1)
			g:fillRect(x + 42, y + 44, (w - 60) * k, 8)
			textTL(g, x + 40, y + 22, v.bb[1] .. "  " .. math.floor(k * 100) .. "%", 8, { color = 0x141418, stroke = false })
		end
		if v.ask then -- DELETE WIPERWARE? [YES] [YES] - and the cursor that clicks
			local w, h, x, y = 320, 84, (W - 320) / 2, 90
			local k = math.min(1, v.ask[1] / 8)
			uiWin(g, x, y, w, h, k)
			textTL(g, x + 40, y + 22, "ARE YOU SURE YOU WANT TO\nDELETE WIPERWARE?", 8, { color = 0x141418, alpha = k, stroke = false })
			for _, bx in { x + 90, x + 190 } do
				g:fillStyle((v.ask[2] == 1 and bx > x + 100) and 0xd6161e or 0xbcbab6, k)
				g:fillRect(bx, y + 58, 60, 18)
				g:lineStyle(1, 0x141418, k)
				g:strokeRect(bx, y + 58, 60, 18)
				g:text(bx + 30, y + 67, "YES", { size = 8, color = 0x141418, alpha = k, stroke = false })
			end
			local q = ease((v.ask[1] - 8) / 62)
			local cx, cy = lerp(40, x + 226, q), lerp(H - 40, y + 70, q)
			local raw = { { 0, 0 }, { 0, 15 }, { 4, 11 }, { 7, 18 }, { 9, 17 }, { 6, 10 }, { 11, 10 } }
			local P = {}
			for i, p in raw do P[i] = pt(cx + p[1], cy + p[2]) end
			g:fillStyle(0xffffff, 1)
			g:fillPoints({ P[1], P[2], P[3], P[6], P[7] })
			g:fillPoints({ P[3], P[4], P[5], P[6] })
			g:lineStyle(1, 0x000000, 1)
			g:strokePoints(P, true)
		end
		if v.say then -- his dialogue: an error pop-up typing
			local text, st, life = v.say[1], v.say[2], v.say[3]
			local x, y = (W - BOX.w) / 2, BOX.y - (v.ck and 6 or 0)
			local a = clamp(math.min(1, st / 5, (life - st) / 10), 0, 1)
			uiWin(g, x, y, BOX.w, BOX.h, a)
			textTL(g, x + 7, y + 5, "WIPERWARE.EXE", 7, { color = 0xffffff, alpha = a })
			local n = math.floor(st / C.BOX.per)
			local shown = string.sub(text, 1, n)
			if #shown > 0 then
				-- (wrapped at the pop-up's width like the web game's)
				local lines, cur = {}, ""
				for w in string.gmatch(shown, "%S+") do
					if #cur > 0 and #cur + 1 + #w > 36 then
						table.insert(lines, cur)
						cur = w
					else
						cur = #cur > 0 and (cur .. " " .. w) or w
					end
				end
				if #cur > 0 then table.insert(lines, cur) end
				textTL(g, x + 36, y + 22, table.concat(lines, "\n"), 8, { color = 0x141418, alpha = a, stroke = false })
			end
		end
		if v.sw then -- the stage-change sweeps
			local st, n, dir, col, text = v.sw[1], v.sw[2], v.sw[3], v.sw[4], v.sw[5]
			local k = math.min(1, st / n)
			local p = dir == "v" and k * H or k * W
			if dir == "v" then
				g:fillStyle(col, 0.12)
				g:fillRect(0, 0, W, p)
				g:fillStyle(col, 0.9)
				g:fillRect(0, p - 2, W, 3)
				g:fillStyle(0xffffff, 0.6)
				g:fillRect(0, p - 1, W, 1)
			else
				g:fillStyle(col, 0.1)
				g:fillRect(0, 0, p, H)
				g:fillStyle(col, 0.9)
				g:fillRect(p - 2, 0, 3, H)
			end
			textTL(g, dir == "v" and 20 or math.min(W - 220, p + 8), dir == "v" and math.max(30, p - 16) or 40, text .. " " .. math.floor(k * 100) .. "%", 9, { color = col == 0xffffff and 0xffffff or 0xff4a4a })
		end
		if v.wp and not v.ck and bs.dy == 0 then -- the FULL SYSTEM WIPE bar under the health bar
			local k = math.min(1, v.wp[1] / v.wp[2])
			local x, y, w, h = W / 2 - 120, 46, 240, 6
			local hot = k > 0.8 and (t // 6) % 2 == 1
			g:fillStyle(0x07020a, 0.9)
			g:fillRect(x - 3, y - 3, w + 6, h + 6)
			g:fillStyle(0x2a0a10, 1)
			g:fillRect(x, y, w, h)
			g:fillStyle(hot and 0xffffff or 0xff2a2a, 1)
			g:fillRect(x, y, math.round(w * k), h)
			for i = 1, 9 do
				g:fillStyle(0x07020a, 1)
				g:fillRect(x + i * w / 10, y, 1, h)
			end
			for _, c in WIPE.crumble do
				g:fillStyle(0xffd040, 1)
				g:fillRect(x + w * c[1] - 1, y - 2, 2, h + 4)
			end
			g:text(W / 2, y + 14, "FULL SYSTEM WIPE " .. math.floor(k * 100) .. "%", { size = 7, color = hot and 0xffffff or 0xff5a5a, stroke = 0x14040a, strokeW = 3 })
		end
		if K.drawScreenExtra then K.drawScreenExtra(g, bs, viewOf) end
		if v.fk > 0 then -- the flash
			g:fillStyle(v.fcol, v.fk)
			g:fillRect(0, 0, W, H)
		end
	end
end

return Draw
