-- A small drawing kit with the web game's Phaser Graphics calls (fillStyle, fillRect, fillCircle, fillTriangle,
-- fillPoints, lineBetween, ...), drawn with pooled Frames / ImageLabels in world coordinates - so the web game's stage
-- hazard and boss drawing code ports to Luau line by line (src/shared/Hazards/*). Each frame: `g:begin()`, the
-- calls, `g:finish()` (hides what wasn't used). Triangles are two right triangles cut from one white picture
-- (`fx_p1`, made by tools/roblox/fx_art.py); everything else is plain frames.
-- Not supported: blend modes (ADD draws normally), gradients (fillGradientStyle uses its first colour).

local Sprites = require(script.Parent.Sprites)

local Gfx = {}
Gfx.__index = Gfx

local TRI = "fx_p1" -- the white right triangle (right angle top-left), 256 x 256
local TRI_SIZE = 256

local function c3(hex)
	return Color3.fromRGB(bit32.rshift(hex, 16) % 256, bit32.rshift(hex, 8) % 256, hex % 256)
end
Gfx.c3 = c3

--- A drawing surface on `layer` at ZIndex `z`; `toScreen(x, y)` -> screen x, y, pixels per game pixel.
function Gfx.new(layer, z, toScreen)
	local self = setmetatable({}, Gfx)
	self.z, self.toScreen = z, toScreen
	-- everything goes in one see-through holder at ZIndex z; inside it each shape's ZIndex is its turn in the frame,
	-- so shapes stack in the order they were drawn (as in Phaser), whatever kind they are
	local root = Instance.new("Frame")
	root.Name = "Gfx"
	root.BackgroundTransparency = 1
	root.BorderSizePixel = 0
	root.Size = UDim2.fromScale(1, 1)
	root.ZIndex = z
	root.Parent = layer
	self.layer, self.order = root, 0
	self.frames, self.nf = {}, 0
	self.rounds, self.nr = {}, 0
	self.tris, self.nt = {}, 0
	self.rings, self.nring = {}, 0
	self.texts, self.ntext = {}, 0
	self.pics, self.npic = {}, 0
	self.fill, self.fillA = Color3.new(1, 1, 1), 1
	self.line, self.lineA, self.lineW = Color3.new(1, 1, 1), 1, 1
	self.ox, self.oy = 0, 0 -- an offset added to every point (a Graphics object's x / y)
	self.rot, self.sx, self.sy = 0, 1, 1 -- turn (radians) and scale about that point (a Graphics object's rotation / scale)
	return self
end

--- Starts a frame of drawing (everything from last frame is reused or hidden at finish).
function Gfx:begin()
	self.nf, self.nr, self.nt, self.nring, self.ntext, self.npic, self.order = 0, 0, 0, 0, 0, 0, 0
	self.ox, self.oy, self.rot, self.sx, self.sy = 0, 0, 0, 1, 1
end
--- Hides whatever this frame didn't use.
function Gfx:finish()
	for i = self.nf + 1, #self.frames do self.frames[i].Visible = false end
	for i = self.nr + 1, #self.rounds do self.rounds[i].Visible = false end
	for i = self.nt + 1, #self.tris do self.tris[i].Visible = false end
	for i = self.nring + 1, #self.rings do self.rings[i].Visible = false end
	for i = self.ntext + 1, #self.texts do self.texts[i].Visible = false end
	for i = self.npic + 1, #self.pics do self.pics[i].Visible = false end
end
--- Removes everything (the stage changed).
function Gfx:destroy()
	for _, list in { self.frames, self.rounds, self.tris, self.rings, self.texts, self.pics } do
		for _, o in list do o:Destroy() end
	end
	self.frames, self.rounds, self.tris, self.rings, self.texts, self.pics = {}, {}, {}, {}, {}, {}
end

function Gfx:fillStyle(color, alpha)
	self.fill, self.fillA = typeof(color) == "Color3" and color or c3(color), alpha or 1
end
function Gfx:lineStyle(width, color, alpha)
	self.lineW = width or 1
	if color then self.line = typeof(color) == "Color3" and color or c3(color) end
	self.lineA = alpha or 1
end
--- (gradients: the first corner's colour)
function Gfx:fillGradientStyle(c1, _, _, _, alpha)
	self:fillStyle(c1, alpha)
end
--- Moves every following point by (x, y) (like setting a Graphics object's x / y), turned by `rot` radians and
--- scaled by (sx, sy) about that point first (a Graphics object's rotation / scale). setOffset() puts it back.
function Gfx:setOffset(x, y, rot, sx, sy)
	self.ox, self.oy, self.rot, self.sx, self.sy = x or 0, y or 0, rot or 0, sx or 1, sy or 1
end
--- A local point -> world point through the offset / turn / scale.
local function W(self, x, y)
	x, y = x * self.sx, y * self.sy
	if self.rot ~= 0 then
		local c, s = math.cos(self.rot), math.sin(self.rot)
		x, y = x * c - y * s, x * s + y * c
	end
	return x + self.ox, y + self.oy
end

local function nextOf(self, list, key, make)
	self[key] += 1
	local o = list[self[key]]
	if not o then
		o = make()
		list[self[key]] = o
	end
	o.Visible = true
	self.order += 1
	o.ZIndex = self.order
	return o
end
local function frame(self)
	return nextOf(self, self.frames, "nf", function()
		local f = Instance.new("Frame")
		f.BorderSizePixel = 0
		f.ZIndex = self.z
		f.Parent = self.layer
		return f
	end)
end
local function round(self)
	return nextOf(self, self.rounds, "nr", function()
		local f = Instance.new("Frame")
		f.BorderSizePixel = 0
		f.AnchorPoint = Vector2.new(0.5, 0.5)
		f.ZIndex = self.z
		local c = Instance.new("UICorner")
		c.CornerRadius = UDim.new(0.5, 0)
		c.Parent = f
		f.Parent = self.layer
		return f
	end)
end
local function tri(self)
	return nextOf(self, self.tris, "nt", function()
		local im = Instance.new("ImageLabel")
		im.BackgroundTransparency = 1
		im.BorderSizePixel = 0
		im.AnchorPoint = Vector2.new(0.5, 0.5)
		im.ScaleType = Enum.ScaleType.Stretch
		im.ZIndex = self.z
		im.Parent = self.layer
		return im
	end)
end
local function ring(self)
	return nextOf(self, self.rings, "nring", function()
		local f = Instance.new("Frame")
		f.BackgroundTransparency = 1
		f.BorderSizePixel = 0
		f.AnchorPoint = Vector2.new(0.5, 0.5)
		f.ZIndex = self.z
		local c = Instance.new("UICorner")
		c.CornerRadius = UDim.new(0.5, 0)
		c.Parent = f
		local st = Instance.new("UIStroke")
		st.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
		st.Parent = f
		f.Parent = self.layer
		return f
	end)
end

--- A filled box (world x, y = its top-left). (Frames are shared with lines and rounded boxes: reset them.)
function Gfx:fillRect(x, y, w, h)
	if w < 0 then x, w = x + w, -w end
	if h < 0 then y, h = y + h, -h end
	if self.rot ~= 0 then -- a turned box: drawn round its centre
		local cx, cy = W(self, x + w / 2, y + h / 2)
		local px, py, s = self.toScreen(cx, cy)
		local f = frame(self)
		local c = f:FindFirstChildOfClass("UICorner")
		if c then c.CornerRadius = UDim.new(0, 0) end
		f.AnchorPoint = Vector2.new(0.5, 0.5)
		f.Position = UDim2.fromOffset(px, py)
		f.Size = UDim2.fromOffset(w * math.abs(self.sx) * s + 0.5, h * math.abs(self.sy) * s + 0.5)
		f.Rotation = math.deg(self.rot)
		f.BackgroundColor3 = self.fill
		f.BackgroundTransparency = 1 - self.fillA
		return
	end
	x, y, w, h = x * self.sx, y * self.sy, w * self.sx, h * self.sy
	if w < 0 then x, w = x + w, -w end
	if h < 0 then y, h = y + h, -h end
	local sx, sy, s = self.toScreen(x + self.ox, y + self.oy)
	local f = frame(self)
	f.AnchorPoint = Vector2.zero
	f.Rotation = 0
	local c = f:FindFirstChildOfClass("UICorner")
	if c then c.CornerRadius = UDim.new(0, 0) end
	f.Position = UDim2.fromOffset(math.floor(sx), math.floor(sy))
	f.Size = UDim2.fromOffset(math.ceil(w * s), math.ceil(h * s))
	f.BackgroundColor3 = self.fill
	f.BackgroundTransparency = 1 - self.fillA
end
--- A box with rounded corners (r = the corner radius).
function Gfx:fillRoundedRect(x, y, w, h, r)
	self:fillRect(x, y, w, h)
	local f = self.frames[self.nf]
	local c = f:FindFirstChildOfClass("UICorner")
	if not c then
		c = Instance.new("UICorner")
		c.Parent = f
	end
	local _, _, s = self.toScreen(0, 0)
	c.CornerRadius = UDim.new(0, (r or 4) * s)
end
--- A filled ellipse centred on (x, y), w wide and h tall.
function Gfx:fillEllipse(x, y, w, h)
	local wx, wy = W(self, x, y)
	local sx, sy, s = self.toScreen(wx, wy)
	local f = round(self)
	f.Position = UDim2.fromOffset(sx, sy)
	f.Size = UDim2.fromOffset(math.abs(w * self.sx) * s, math.abs(h * self.sy) * s)
	f.Rotation = math.deg(self.rot)
	f.BackgroundColor3 = self.fill
	f.BackgroundTransparency = 1 - self.fillA
end
--- A filled circle centred on (x, y).
function Gfx:fillCircle(x, y, r)
	self:fillEllipse(x, y, r * 2, r * 2)
end

--- One right triangle: right angle at screen point f, one leg along u (length a), the other along v (length b),
--- where v is u turned a quarter clockwise.
local function rightTri(self, fx, fy, ux, uy, a, b)
	local im = tri(self)
	im.Image = Sprites.image(TRI) or ""
	im.ImageRectOffset = Vector2.zero
	im.ImageRectSize = Vector2.new(TRI_SIZE, TRI_SIZE)
	im.ImageColor3 = self.fill
	im.ImageTransparency = 1 - self.fillA
	local vx, vy = -uy, ux
	im.Size = UDim2.fromOffset(a + 1, b + 1)
	im.Position = UDim2.fromOffset(fx + ux * a / 2 + vx * b / 2, fy + uy * a / 2 + vy * b / 2)
	im.Rotation = math.deg(math.atan2(uy, ux))
end
--- A filled triangle (world points).
function Gfx:fillTriangle(x1, y1, x2, y2, x3, y3)
	local ax, ay = self.toScreen(W(self, x1, y1))
	local bx, by = self.toScreen(W(self, x2, y2))
	local cx, cy = self.toScreen(W(self, x3, y3))
	-- the longest edge p-q, the other corner r
	local pts = { { ax, ay }, { bx, by }, { cx, cy } }
	local best, bi = -1, 1
	for i = 1, 3 do
		local p, q = pts[i], pts[i % 3 + 1]
		local d = (p[1] - q[1]) ^ 2 + (p[2] - q[2]) ^ 2
		if d > best then best, bi = d, i end
	end
	local p, q, r = pts[bi], pts[bi % 3 + 1], pts[(bi + 1) % 3 + 1]
	local ex, ey = q[1] - p[1], q[2] - p[2]
	local L = math.sqrt(ex * ex + ey * ey)
	if L < 0.5 then return end
	local ux, uy = ex / L, ey / L
	local t = (r[1] - p[1]) * ux + (r[2] - p[2]) * uy -- the foot of the drop from r onto p-q
	local fx, fy = p[1] + ux * t, p[2] + uy * t
	local hx, hy = r[1] - fx, r[2] - fy
	local h = math.sqrt(hx * hx + hy * hy)
	if h < 0.5 then return end
	-- each half: legs along the edge (toward p, toward q) and toward r
	for _, side in { { -ux, -uy, t }, { ux, uy, L - t } } do
		local dx, dy, len = side[1], side[2], side[3]
		if len > 0.5 then
			-- the leg toward r must be the edge direction turned a quarter clockwise; if not, swap the legs
			if math.abs((-dy) - hx / h) < 0.01 and math.abs(dx - hy / h) < 0.01 then
				rightTri(self, fx, fy, dx, dy, len, h)
			else
				rightTri(self, fx, fy, hx / h, hy / h, h, len)
			end
		end
	end
end
--- A filled polygon (points {x=, y=} or {x, y}): a fan of triangles from the first point (fine for convex shapes).
function Gfx:fillPoints(points)
	local function xy(pt) return pt.x or pt[1], pt.y or pt[2] end
	local x0, y0 = xy(points[1])
	for i = 2, #points - 1 do
		local x1, y1 = xy(points[i])
		local x2, y2 = xy(points[i + 1])
		self:fillTriangle(x0, y0, x1, y1, x2, y2)
	end
end

--- A straight line in the current line style.
function Gfx:lineBetween(x1, y1, x2, y2)
	local ax, ay, s = self.toScreen(W(self, x1, y1))
	local bx, by = self.toScreen(W(self, x2, y2))
	local len = math.sqrt((bx - ax) ^ 2 + (by - ay) ^ 2)
	local f = frame(self)
	local c = f:FindFirstChildOfClass("UICorner")
	if c then c.CornerRadius = UDim.new(0, 0) end
	f.AnchorPoint = Vector2.new(0.5, 0.5)
	f.Position = UDim2.fromOffset((ax + bx) / 2, (ay + by) / 2)
	f.Size = UDim2.fromOffset(len + 1, math.max(1, self.lineW * s))
	f.Rotation = math.deg(math.atan2(by - ay, bx - ax))
	f.BackgroundColor3 = self.line
	f.BackgroundTransparency = 1 - self.lineA
end
--- An outlined box.
function Gfx:strokeRect(x, y, w, h)
	self:lineBetween(x, y, x + w, y)
	self:lineBetween(x + w, y, x + w, y + h)
	self:lineBetween(x + w, y + h, x, y + h)
	self:lineBetween(x, y + h, x, y)
end
--- An outlined triangle.
function Gfx:strokeTriangle(x1, y1, x2, y2, x3, y3)
	self:lineBetween(x1, y1, x2, y2)
	self:lineBetween(x2, y2, x3, y3)
	self:lineBetween(x3, y3, x1, y1)
end
--- An outlined circle.
function Gfx:strokeCircle(x, y, r)
	local sx, sy, s = self.toScreen(W(self, x, y))
	local f = ring(self)
	f.Position = UDim2.fromOffset(sx, sy)
	f.Size = UDim2.fromOffset(r * 2 * s, r * 2 * s)
	local st = f:FindFirstChildOfClass("UIStroke")
	st.Color = self.line
	st.Thickness = math.max(1, self.lineW * s)
	st.Transparency = 1 - self.lineA
end
--- An outlined ellipse centred on (x, y), w wide and h tall.
function Gfx:strokeEllipse(x, y, w, h)
	local sx, sy, s = self.toScreen(W(self, x, y))
	local f = ring(self)
	f.Position = UDim2.fromOffset(sx, sy)
	f.Size = UDim2.fromOffset(math.abs(w) * s, math.abs(h) * s)
	local st = f:FindFirstChildOfClass("UIStroke")
	st.Color = self.line
	st.Thickness = math.max(1, self.lineW * s)
	st.Transparency = 1 - self.lineA
end
--- An outlined polygon.
function Gfx:strokePoints(points, closed)
	local function xy(pt) return pt.x or pt[1], pt.y or pt[2] end
	for i = 1, #points - 1 do
		local x1, y1 = xy(points[i])
		local x2, y2 = xy(points[i + 1])
		self:lineBetween(x1, y1, x2, y2)
	end
	if closed and #points > 2 then
		local x1, y1 = xy(points[#points])
		local x2, y2 = xy(points[1])
		self:lineBetween(x1, y1, x2, y2)
	end
end
--- A line (or lines: \n) of text centred on (x, y): `o` = { size (game px, default 12), color, stroke (colour or false),
--- alpha, rot (degrees), font ("pixel" default / "bold") }.
function Gfx:text(x, y, str, o)
	o = o or {}
	local px, py, s = self.toScreen(W(self, x, y))
	local t = nextOf(self, self.texts, "ntext", function()
		local l = Instance.new("TextLabel")
		l.BackgroundTransparency = 1
		l.AnchorPoint = Vector2.new(0.5, 0.5)
		l.Size = UDim2.fromOffset(2000, 400)
		l.TextXAlignment = Enum.TextXAlignment.Center
		l.TextYAlignment = Enum.TextYAlignment.Center
		l.ZIndex = self.z + 1
		local st = Instance.new("UIStroke")
		st.ApplyStrokeMode = Enum.ApplyStrokeMode.Contextual
		st.Parent = l
		l.Parent = self.layer
		return l
	end)
	t.Text = str
	t.Font = o.font == "bold" and Enum.Font.GothamBlack or Enum.Font.Arcade
	t.TextSize = math.max(6, (o.size or 12) * s)
	t.TextColor3 = typeof(o.color) == "Color3" and o.color or c3(o.color or 0xffffff)
	t.TextTransparency = 1 - (o.alpha or 1)
	t.Position = UDim2.fromOffset(px, py)
	t.Rotation = o.rot or 0
	local st = t:FindFirstChildOfClass("UIStroke")
	st.Enabled = o.stroke ~= false
	st.Color = typeof(o.stroke) == "Color3" and o.stroke or c3(type(o.stroke) == "number" and o.stroke or 0x000000)
	st.Thickness = math.max(1, (o.strokeW or 2) * s * 0.5)
	st.Transparency = 1 - (o.alpha or 1)
end

--- A captured picture (`pic` = { img, x, y, w, h }: a page and its rect, e.g. a BossArt part) centred on (x, y):
--- `o` = { scale, alpha, tint (colour), flip, rot (radians) }.
function Gfx:image(x, y, pic, o)
	if not pic then return end
	o = o or {}
	local px, py, s = self.toScreen(W(self, x, y))
	local im = nextOf(self, self.pics, "npic", function()
		local l = Instance.new("ImageLabel")
		l.BackgroundTransparency = 1
		l.BorderSizePixel = 0
		l.AnchorPoint = Vector2.new(0.5, 0.5)
		l.ResampleMode = Enum.ResamplerMode.Pixelated
		l.Parent = self.layer
		return l
	end)
	local k = (o.scale or 1) * s * self.sx
	im.Image = Sprites.image(pic.img) or ""
	im.ImageRectOffset = Vector2.new(o.flip and pic.x + pic.w or pic.x, pic.y)
	im.ImageRectSize = Vector2.new(o.flip and -pic.w or pic.w, pic.h)
	im.Size = UDim2.fromOffset(pic.w * k * (o.sx or 1), pic.h * k * (o.sy or 1)) -- (sx / sy: stretched, e.g. WIPERWARE's face on his screen)
	im.Position = UDim2.fromOffset(px, py)
	im.Rotation = math.deg((o.rot or 0) + self.rot)
	im.ImageTransparency = 1 - (o.alpha or 1)
	im.ImageColor3 = o.tint and c3(o.tint) or Color3.new(1, 1, 1)
end

--- (Phaser's clear: a no-op here - begin() starts every frame clean)
function Gfx:clear() end

return Gfx
