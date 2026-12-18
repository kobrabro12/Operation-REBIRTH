-- Finds a sprite frame on the uploaded atlas pages and shows it on an ImageLabel (crisp pixels, flipped
-- for fighters facing left). Frames were trimmed and packed by tools/roblox/export.mjs (Generated/Sheets).

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Rebirth")
local SheetData = require(Shared.Generated.Sheets)

local Sprites = {}

local assets = {}
do
	local mod = Shared:FindFirstChild("Assets")
	if mod then
		local ok, res = pcall(require, mod)
		if ok and type(res) == "table" then assets = res end
	end
end
Sprites.assets = assets

-- the asset URL of an atlas page (nil until the art has been uploaded)
function Sprites.page(atlas: string, page: number): string?
	local names = SheetData.atlases[atlas]
	local name = names and names[page]
	return name and assets[name] or nil
end
function Sprites.image(name: string): string?
	return assets[name]
end

-- where frame `i` (0-based) of sheet `key` is: { url, x, y, w, h, ox, oy, fw, fh } or nil for an empty frame
local cache = {}
local frameLists = {} -- [sheet key] = its numbers, read the first time the sheet is drawn
local function framesOf(key, sh)
	local list = frameLists[key]
	if list then return list end
	local mod = Shared.Generated:FindFirstChild("Frames_" .. sh.atlas)
	local part = mod and require(mod)
	list = {}
	if part and part[key] then
		for n in string.gmatch(part[key], "[^,]+") do
			table.insert(list, tonumber(n))
		end
	end
	frameLists[key] = list
	return list
end
function Sprites.frame(key: string, i: number)
	local ck = key .. "#" .. i
	local hit = cache[ck]
	if hit ~= nil then return hit or nil end
	local sh = SheetData.sheets[key]
	if not sh then cache[ck] = false return nil end
	local F = framesOf(key, sh)
	local b = i * 7
	local page = F[b + 1]
	if not page or page == 0 then cache[ck] = false return nil end
	local fr = {
		url = Sprites.page(sh.atlas, page),
		x = F[b + 2], y = F[b + 3], w = F[b + 4], h = F[b + 5],
		ox = F[b + 6], oy = F[b + 7], fw = sh.fw, fh = sh.fh,
	}
	cache[ck] = fr
	return fr
end

--- How many frames a sheet has (0 if it's unknown).
function Sprites.count(key: string): number
	local sh = SheetData.sheets[key]
	return sh and sh.count or 0
end

-- A new ImageLabel set up for pixel art.
function Sprites.newLabel(parent: Instance?, z: number?): ImageLabel
	local im = Instance.new("ImageLabel")
	im.BackgroundTransparency = 1
	im.BorderSizePixel = 0
	im.ResampleMode = Enum.ResamplerMode.Pixelated
	im.ScaleType = Enum.ScaleType.Stretch
	im.ZIndex = z or 5
	im.Parent = parent
	return im
end

-- Places frame `fr` on label `im` with the feet (origin) at screen point (sx, sy), `scale` screen pixels per
-- game pixel. originX / originY are 0..1 of the full frame; flip mirrors it (facing left).
function Sprites.place(im: ImageLabel, fr, sx: number, sy: number, scale: number, originX: number, originY: number, flip: boolean)
	if not fr then
		im.Visible = false
		return
	end
	im.Visible = true
	if fr.url then
		if im.Image ~= fr.url then im.Image = fr.url end
		im.BackgroundTransparency = 1
	else
		-- art not uploaded yet: a coloured box where the sprite would be
		im.Image = ""
		im.BackgroundTransparency = 0.4
	end
	local left, top
	if flip then
		left = sx - (1 - originX) * fr.fw * scale
		left += (fr.fw - fr.ox - fr.w) * scale
		im.ImageRectOffset = Vector2.new(fr.x + fr.w, fr.y)
		im.ImageRectSize = Vector2.new(-fr.w, fr.h)
	else
		left = sx - originX * fr.fw * scale + fr.ox * scale
		im.ImageRectOffset = Vector2.new(fr.x, fr.y)
		im.ImageRectSize = Vector2.new(fr.w, fr.h)
	end
	top = sy - originY * fr.fh * scale + fr.oy * scale
	im.Position = UDim2.fromOffset(math.round(left), math.round(top))
	im.Size = UDim2.fromOffset(math.round(fr.w * scale), math.round(fr.h * scale))
end

return Sprites
