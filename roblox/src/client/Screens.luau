-- The menus: LOCKER (fighters, costumes, KO effects, name plates, trails), the BATTLE PASS, CHALLENGES, the SHOP,
-- the RESULTS after a match, and the pop-up toasts (badges, tier ups, queue joined).

local Players = game:GetService("Players")
local MarketplaceService = game:GetService("MarketplaceService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Rebirth")
local Config = require(Shared.Config)
local Cosmetics = require(Shared.Cosmetics)
local Extras = require(Shared.Extras)
local FIGHTERS = require(Shared.Generated.Fighters)
local StageArt = require(Shared.Generated.StageArt)
local Ui = require(script.Parent.Ui)
local Sprites = require(script.Parent.Sprites)

local Screens = {}
local gui, overlay, request, getProfile, sfx
local open = nil -- the open menu's name
local animators = {} -- sprites that loop their idle in the menus
local toastList = {}
local voteState = nil -- the stage vote on screen (see Screens.vote)

local RAR = Cosmetics.RARITY

--------------------------------------------------------------------------- helpers
local function lookOf(fighterId, lookId)
	local def = FIGHTERS[fighterId]
	if not def then return nil, nil end
	local look = def.looks[1]
	for _, L in def.looks do
		if L.id == lookId then look = L end
	end
	return def, look
end

-- a sprite that plays its idle loop inside `parent`, feet at (fx, fy) of the parent's size (0..1)
local function idleSprite(parent, fighterId, lookId, fx, fy, scale, z)
	local def, look = lookOf(fighterId, lookId)
	if not def then return end
	local im = Sprites.newLabel(parent, z or 30)
	table.insert(animators, { im = im, parent = parent, def = def, sheet = look.sheets.idle, fx = fx, fy = fy, scale = scale, t = math.random() * 3 })
	return im
end
Screens.idleSprite = idleSprite
Screens.lookOf = lookOf

function Screens.step(dt)
	if open == "vote" and voteState and voteState.bar and not voteState.done then
		local left = math.max(0, voteState.ends - os.clock())
		voteState.bar.Size = UDim2.fromScale(left / voteState.total, 1)
	end
	for i = #animators, 1, -1 do
		local a = animators[i]
		if not a.im.Parent then
			table.remove(animators, i)
		else
			a.t += dt
			local size = a.parent.AbsoluteSize
			local fr = Sprites.frame(a.sheet, math.floor(a.t * 10) % math.max(1, math.min(32, Sprites.count(a.sheet))))
			Sprites.place(a.im, fr, size.X * a.fx, size.Y * a.fy, a.scale, a.def.originX or 0.5, a.def.originY or 0.92, false)
		end
	end
	for _, t in toastList do
		if t.update then t.update() end
	end
end

local DRAWN_KO
local KO_ICON = { ghostpixels = "▦", burst = "✸", fireworks = "✺", grave = "RIP", star = "★", shatter = "▦", bluescreen = ":(", soulflame = "✦" }
local KO_COLOR = { ghostpixels = Color3.fromRGB(190, 240, 255), burst = Color3.new(1, 1, 1), fireworks = Color3.fromRGB(255, 120, 120), grave = Color3.fromRGB(190, 190, 210), star = Ui.GOLD, shatter = Color3.fromRGB(150, 220, 255), bluescreen = Color3.fromRGB(80, 130, 255), soulflame = Color3.fromRGB(110, 170, 255) }

-- a ring of thin rays around a centre (BURST): n rays, length len, thickness th
local function rays(art, n, len, th, col, z, rot)
	for i = 0, n - 1 do
		local f = Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(len, th), Rotation = (rot or 0) + i * 180 / n, BackgroundColor3 = col, BorderSizePixel = 0, ZIndex = z, Parent = art })
		Ui.stroke(Color3.fromRGB(20, 16, 34), 2).Parent = f
	end
end

-- KO effect icons drawn from shapes (Roblox fonts have no star/sparkle glyphs). Each gets the art frame, a size scale and its colour.
DRAWN_KO = {
	ghostpixels = function(art, k, col) -- three little pixel ghosts rising out of a scatter of pixels
		for i, g in { { -18, 6, 1 }, { 2, -10, 1.3 }, { 20, 4, 0.9 } } do
			local s = 5 * k * g[3]
			for _, o in { { 0, -2 }, { -1, -1 }, { 0, -1 }, { 1, -1 }, { -1, 0 }, { 0, 0 }, { 1, 0 }, { -1, 1 }, { 1, 1 } } do
				Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.new(0.5, g[1] * k + o[1] * s, 0.5, g[2] * k + o[2] * s), Size = UDim2.fromOffset(s + 1, s + 1), BackgroundColor3 = i == 2 and Ui.WHITE or col, BorderSizePixel = 0, ZIndex = 31, Parent = art })
			end
			for _, ex in { -1, 1 } do
				Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.new(0.5, g[1] * k + ex * s, 0.5, g[2] * k - s), Size = UDim2.fromOffset(s * 0.5, s * 0.5), BackgroundColor3 = Color3.fromRGB(40, 60, 90), BorderSizePixel = 0, ZIndex = 32, Parent = art })
			end
		end
		for j = 1, 10 do
			local a = j * 2.4
			Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.new(0.5, math.cos(a) * 30 * k, 0.5, 20 * k + math.sin(a) * 8 * k), Size = UDim2.fromOffset(3 * k, 3 * k), BackgroundColor3 = col, BorderSizePixel = 0, ZIndex = 31, Parent = art })
		end
	end,
	burst = function(art, k, col)
		rays(art, 4, 46 * k, 6 * k, col, 31)
		rays(art, 4, 28 * k, 5 * k, Ui.GOLD, 32, 22.5)
	end,
	fireworks = function(art, k, col)
		local cols = { col, Ui.GOLD, Color3.fromRGB(120, 220, 255), Color3.fromRGB(180, 120, 255) }
		for i = 0, 11 do
			local a = i / 12 * math.pi * 2
			local r = (i % 2 == 0 and 22 or 14) * k
			Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.new(0.5, math.cos(a) * r, 0.5, math.sin(a) * r), Size = UDim2.fromOffset(6 * k, 6 * k), BackgroundColor3 = cols[i % 4 + 1], BorderSizePixel = 0, ZIndex = 31, Parent = art })
		end
	end,
	soulflame = function(art, k, col)
		for i, s in { 34, 22, 12 } do
			local f = Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.new(0.5, 0, 0.5, (i - 1) * 3 * k), Size = UDim2.fromOffset(s * k, s * k), Rotation = 45, BackgroundColor3 = i == 1 and col or (i == 2 and Color3.fromRGB(190, 220, 255) or Ui.WHITE), BorderSizePixel = 0, ZIndex = 30 + i, Parent = art })
			if i == 1 then Ui.stroke(Color3.fromRGB(20, 16, 34), 3).Parent = f end
		end
	end,
}

-- the picture for any item, drawn inside `art`
local function itemArt(art, it, big)
	if it.kind == "costume" then
		idleSprite(art, it.fighter, it.look, 0.5, 0.96, big and 4 or 2, 31)
	elseif it.kind == "fighter" then
		idleSprite(art, it.id, "default", 0.5, 0.96, big and 4 or 2, 31)
	elseif it.kind == "ko" then
		local key = string.gsub(it.id, "^ko%-", "")
		if DRAWN_KO[key] then
			DRAWN_KO[key](art, big and 2.4 or 1, KO_COLOR[key])
			return
		end
		local t = Ui.text({ Text = KO_ICON[key] or "✸", Font = key == "grave" and Ui.PIXEL or Ui.BOLD, TextSize = big and 120 or 48, TextColor3 = KO_COLOR[key] or Ui.WHITE, Size = UDim2.fromScale(1, 1), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 31, Stroke = 3, Parent = art })
		if key == "bluescreen" then
			t.BackgroundTransparency = 0
			t.BackgroundColor3 = Color3.fromRGB(20, 60, 200)
			t.Size = UDim2.fromScale(0.7, 0.55)
			t.Position = UDim2.fromScale(0.15, 0.2)
			t.TextColor3 = Ui.WHITE
			t.TextSize = big and 64 or 30
		end
	elseif it.kind == "plate" then
		local col = it.trim or Ui.RED
		local p = Ui.panel({ AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromScale(0.86, big and 0.3 or 0.42), Color = it.color, Radius = 8, BackgroundTransparency = 0, ZIndex = 31, Parent = art })
		Ui.stroke(col, it.trim and 3 or 2).Parent = p
		Ui.text({ Text = Players.LocalPlayer.DisplayName, Font = Ui.BOLD, TextSize = big and 20 or 12, TextColor3 = col, Position = UDim2.fromScale(0.08, 0.05), Size = UDim2.fromScale(0.9, 0.4), ZIndex = 32, Parent = p })
		Ui.text({ Text = "0%", Font = Ui.PIXEL, TextSize = big and 40 or 20, TextXAlignment = Enum.TextXAlignment.Right, Position = UDim2.fromScale(0, 0.4), Size = UDim2.fromScale(0.92, 0.55), ZIndex = 32, Parent = p })
	elseif it.kind == "emote" then -- a speech bubble with the emote's words
		local bub = Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.45), Size = UDim2.fromScale(0.86, big and 0.32 or 0.5), BackgroundColor3 = Color3.new(1, 1, 1), ZIndex = 31, Parent = art }, {
			Ui.corner(12), Ui.stroke(it.color or Ui.GOLD, big and 5 or 3),
		})
		Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.3, 0, 1, -4), Size = UDim2.fromOffset(big and 18 or 10, big and 18 or 10), Rotation = 45, BackgroundColor3 = Color3.new(1, 1, 1), ZIndex = 30, Parent = bub })
		Ui.text({ Text = it.name, Font = Ui.PIXEL, TextScaled = true, TextColor3 = it.color or Ui.INK, Size = UDim2.fromScale(0.9, 0.7), Position = UDim2.fromScale(0.05, 0.15), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 32, Stroke = 2, Parent = bub })
	elseif it.kind == "title" then -- your name with the title under it
		Ui.text({ Text = Players.LocalPlayer.DisplayName, Font = Ui.BOLD, TextSize = big and 26 or 14, Position = UDim2.fromScale(0, 0.28), Size = UDim2.fromScale(1, 0.2), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 31, Stroke = 2, Parent = art })
		Ui.text({ Text = it.id == "title-none" and "-" or it.name, Font = Ui.PIXEL, TextSize = big and 18 or 10, TextColor3 = it.color or Ui.DIM, TextWrapped = true, Position = UDim2.fromScale(0.04, 0.5), Size = UDim2.fromScale(0.92, 0.22), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 31, Stroke = 2, Parent = art })
	elseif it.kind == "trail" then
		if it.colors then
			for k = 1, 9 do
				local col = it.colors[(k % #it.colors) + 1]
				Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.15 + k * 0.08, 0.5 + math.sin(k) * 0.12), Size = UDim2.fromOffset((big and 16 or 8) - k % 3, (big and 16 or 8) - k % 3), BackgroundColor3 = col, BackgroundTransparency = k * 0.06, ZIndex = 31, Parent = art }, {
					it.id ~= "trail-pixels" and Ui.new("UICorner", { CornerRadius = UDim.new(0.5, 0) }) or nil,
				})
			end
		else
			Ui.text({ Text = "NONE", Font = Ui.PIXEL, TextSize = big and 30 or 16, TextColor3 = Ui.DIM, Size = UDim2.fromScale(1, 1), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 31, Parent = art })
		end
	end
end

-- how to get an item, as a short label
local function howToGet(it, prof)
	local g = it.get
	if g == "free" then return "FREE" end
	if g.vip then return "VIP" end
	if g.coins then return Ui.num(g.coins) .. " COINS" end
	if g.pass then return (g.premium and "PREMIUM " or "") .. "PASS TIER " .. g.pass end
	if g.pack then return "EMOTE PACK" end
	if g.streak then return "LOGIN DAY " .. g.streak end
	if g.earn then return string.upper(g.earn) end
	return ""
end

-- a rarity-bordered card with a picture, a name and a status line
local function card(parent, it, prof, selected, onClick)
	local col = RAR[it.rarity] or RAR.COMMON
	local owned = prof.owned[it.id] == true
	local b = Ui.new("TextButton", { Text = "", AutoButtonColor = false, BackgroundColor3 = Color3.fromRGB(28, 26, 42), BorderSizePixel = 0, ZIndex = 30, Parent = parent }, {
		Ui.corner(10), Ui.stroke(selected and Ui.WHITE or col, selected and 4 or 3),
	})
	local art = Ui.new("Frame", { Position = UDim2.fromOffset(4, 4), Size = UDim2.new(1, -8, 1, -50), BackgroundColor3 = col, BackgroundTransparency = 0.78, ClipsDescendants = true, ZIndex = 30, Parent = b }, { Ui.corner(8) })
	itemArt(art, it, false)
	Ui.new("Frame", { Position = UDim2.new(0, 3, 1, -44), Size = UDim2.new(1, -6, 0, 2), BackgroundColor3 = col, BorderSizePixel = 0, ZIndex = 31, Parent = b })
	Ui.text({ Text = it.name, Font = Ui.BOLD, TextSize = 13, Position = UDim2.new(0, 0, 1, -40), Size = UDim2.new(1, 0, 0, 20), TextXAlignment = Enum.TextXAlignment.Center, TextTruncate = Enum.TextTruncate.AtEnd, ZIndex = 31, Parent = b })
	Ui.text({ Text = owned and it.rarity or howToGet(it, prof), Font = Ui.SEMI, TextSize = 11, TextColor3 = owned and col or Color3.fromRGB(255, 215, 90), Position = UDim2.new(0, 0, 1, -21), Size = UDim2.new(1, 0, 0, 16), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 31, Parent = b })
	if not owned then
		Ui.new("Frame", { Position = UDim2.fromOffset(4, 4), Size = UDim2.new(1, -8, 1, -50), BackgroundColor3 = Color3.fromRGB(10, 8, 18), BackgroundTransparency = 0.55, ZIndex = 32, Parent = b }, { Ui.corner(8) })
		Ui.text({ Text = "🔒", Font = Ui.BOLD, TextSize = 18, Position = UDim2.fromOffset(8, 6), Size = UDim2.fromOffset(24, 24), ZIndex = 33, Parent = b })
	end
	local eq = false
	local e = prof.equip
	if it.kind == "costume" then eq = e.costume[it.fighter] == it.id and e.fighter == it.fighter
	elseif it.kind == "fighter" then eq = e.fighter == it.id
	else eq = e[it.kind] == it.id end
	if eq then
		local chk = Ui.new("Frame", { Size = UDim2.fromOffset(26, 26), Position = UDim2.new(1, -32, 0, 6), BackgroundColor3 = Ui.GREEN, ZIndex = 34, Parent = b }, { Ui.new("UICorner", { CornerRadius = UDim.new(0.5, 0) }), Ui.stroke(Ui.WHITE, 2) })
		Ui.text({ Text = "✓", Font = Ui.BOLD, TextSize = 16, Size = UDim2.fromScale(1, 1), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 35, Parent = chk })
	end
	b.Activated:Connect(onClick)
	return b
end

Screens.itemArt = itemArt
Screens.RARITY = RAR
Screens.howToGet = howToGet

--------------------------------------------------------------------------- the modal frame every menu sits in
local function modal(title, accent)
	Screens.close()
	local o = Ui.new("Frame", { Name = "Modal", Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.fromRGB(6, 4, 14), BackgroundTransparency = 0.35, ZIndex = 50, Active = true, Parent = gui })
	local p = Ui.panel({ AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.53), Size = UDim2.fromScale(0.92, 0.84), Color = Color3.fromRGB(18, 15, 30), Trim = accent or Ui.GOLD, ZIndex = 51, Parent = o })
	Ui.new("UISizeConstraint", { MaxSize = Vector2.new(1180, 680), Parent = p })
	Ui.gradient(Color3.fromRGB(255, 255, 255), Color3.fromRGB(170, 160, 210), 90).Parent = p
	Ui.banner(p, title, UDim2.fromOffset(18, -26), UDim2.fromOffset(#title * 22 + 60, 50), accent)
	Ui.button({ Text = "X", Color = Ui.RED, AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, 14, 0, -14), Size = UDim2.fromOffset(46, 46), Radius = 23, ZIndex = 60, Parent = p }, function()
		Screens.close()
	end)
	overlay = o
	o.Size = UDim2.fromScale(1, 1)
	p.Size = UDim2.fromScale(0.86, 0.78)
	Ui.tween(p, 0.22, { Size = UDim2.fromScale(0.92, 0.84) }, Enum.EasingStyle.Back)
	if sfx then sfx("menu") end
	return o, p
end

function Screens.close()
	if overlay then overlay:Destroy() end
	overlay = nil
	open = nil
	if Screens.onClose then Screens.onClose() end
end
function Screens.isOpen() return open end

--------------------------------------------------------------------------- LOCKER
local lockerState = { tab = "costume", fighter = nil, sel = nil }
local TABS = { { "fighter", "FIGHTERS" }, { "costume", "COSTUMES" }, { "ko", "KO EFFECTS" }, { "plate", "NAME PLATES" }, { "trail", "TRAILS" }, { "emote", "EMOTES" }, { "title", "TITLES" } }

function Screens.locker()
	local prof = getProfile()
	if not prof then return end
	local _, p = modal("LOCKER", Color3.fromRGB(120, 160, 255))
	open = "locker"
	lockerState.fighter = lockerState.fighter or prof.equip.fighter
	-- tabs down the left
	local tabCol = Ui.new("Frame", { Position = UDim2.fromOffset(16, 40), Size = UDim2.new(0, 190, 1, -56), BackgroundTransparency = 1, ZIndex = 52, Parent = p })
	Ui.new("UIListLayout", { Padding = UDim.new(0, 8), Parent = tabCol })
	for i, t in TABS do
		local on = lockerState.tab == t[1]
		Ui.button({ Text = t[2], Color = on and Ui.GOLD or Ui.PANEL2, TextColor = on and Ui.INK or Ui.WHITE, NoStroke = on, Size = UDim2.new(1, 0, 0, 42), TextSize = 15, ZIndex = 53, LayoutOrder = i, Parent = tabCol }, function()
			lockerState.tab, lockerState.sel = t[1], nil
			Screens.locker()
		end)
	end
	-- the item list
	local items = {}
	if lockerState.tab == "fighter" then
		for _, f in Cosmetics.FIGHTERS do
			table.insert(items, { id = f.id, kind = "fighter", name = f.name, rarity = "COMMON", get = "free", blurb = f.blurb })
		end
	else
		for _, it in Cosmetics.ITEMS do
			-- (THE UNDERCITY's things stay hidden until you own one)
			if it.kind == lockerState.tab and (it.kind ~= "costume" or it.fighter == lockerState.fighter) and (not it.secret or prof.owned[it.id]) then table.insert(items, it) end
		end
	end
	for _, it in items do
		if it.kind == "fighter" then prof.owned[it.id] = true end
	end
	local sel = lockerState.sel
	if not sel then
		local e = prof.equip
		for _, it in items do
			if (it.kind == "fighter" and e.fighter == it.id) or (it.kind == "costume" and e.costume[it.fighter] == it.id) or e[it.kind] == it.id then sel = it end
		end
		sel = sel or items[1]
		lockerState.sel = sel
	end
	-- preview in the middle
	local prev = Ui.panel({ Position = UDim2.new(0, 222, 0, 40), Size = UDim2.new(0.36, -80, 1, -56), Color = Color3.fromRGB(28, 22, 46), ZIndex = 52, Parent = p })
	local col = RAR[sel.rarity] or RAR.COMMON
	local glow = Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.42), Size = UDim2.fromScale(0.9, 0.6), BackgroundColor3 = col, BackgroundTransparency = 0.7, ZIndex = 52, Parent = prev }, {
		Ui.new("UICorner", { CornerRadius = UDim.new(0.5, 0) }),
		Ui.new("UIGradient", { Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.2), NumberSequenceKeypoint.new(1, 1) }), Rotation = 90 }),
	})
	local _ = glow
	local art = Ui.new("Frame", { Position = UDim2.fromScale(0.05, 0.04), Size = UDim2.fromScale(0.9, 0.62), BackgroundTransparency = 1, ZIndex = 53, Parent = prev })
	itemArt(art, sel, true)
	Ui.text({ Text = sel.name, Font = Ui.BOLD, TextSize = 28, Position = UDim2.fromScale(0, 0.67), Size = UDim2.new(1, 0, 0, 34), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 54, Stroke = 3, Parent = prev })
	local sub = sel.kind == "costume" and (sel.rarity .. "  -  " .. (FIGHTERS[sel.fighter] and FIGHTERS[sel.fighter].name or "")) or (sel.blurb or sel.rarity)
	Ui.text({ Text = sub, Font = Ui.SEMI, TextSize = 14, TextColor3 = sel.kind == "fighter" and Ui.DIM or col, Position = UDim2.new(0, 10, 0.67, 34), Size = UDim2.new(1, -20, 0, 36), TextWrapped = true, TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 54, Parent = prev })
	-- FIGHTER MASTERY: the level, the bar to the next, the GOLD look at 10
	if sel.kind == "fighter" then
		local ex = prof.extras or {}
		local m = (ex.mastery or {})[sel.id] or { level = 1, k = 0, xp = 0 }
		local mb = Ui.new("Frame", { Position = UDim2.new(0.1, 0, 0.67, 72), Size = UDim2.new(0.8, 0, 0, 40), BackgroundTransparency = 1, ZIndex = 54, Parent = prev })
		Ui.text({ Text = "MASTERY " .. m.level .. (m.level >= Extras.MAX_MASTERY and "  (MAX)" or ""), Font = Ui.PIXEL, TextSize = 14, TextColor3 = m.level >= Extras.MAX_MASTERY and Ui.GOLD or Ui.WHITE, Size = UDim2.new(1, 0, 0, 18), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 55, Parent = mb })
		local bg = Ui.new("Frame", { Position = UDim2.fromOffset(0, 22), Size = UDim2.new(1, 0, 0, 10), BackgroundColor3 = Color3.fromRGB(50, 46, 66), ZIndex = 55, Parent = mb }, { Ui.corner(5) })
		Ui.new("Frame", { Size = UDim2.fromScale(math.clamp(m.k, 0.02, 1), 1), BackgroundColor3 = Ui.GOLD, ZIndex = 56, Parent = bg }, { Ui.corner(5) })
		if m.level >= Extras.MAX_MASTERY then
			local on = (ex.gold or {})[sel.id] == true
			Ui.button({ Text = on and "GOLD: ON" or "GOLD: OFF", Color = on and Ui.GOLD or Ui.PANEL2, TextColor = on and Ui.INK or Ui.WHITE, AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -10, 0, 10), Size = UDim2.fromOffset(120, 36), TextSize = 13, ZIndex = 56, Parent = prev }, function()
				request("gold", sel.id, not on)
				task.wait(0.05)
				Screens.locker()
			end)
		end
	end
	-- the action button
	local owned = prof.owned[sel.id] == true
	local equipped = false
	if sel.kind == "fighter" then equipped = prof.equip.fighter == sel.id
	elseif sel.kind == "costume" then equipped = prof.equip.costume[sel.fighter] == sel.id and prof.equip.fighter == sel.fighter
	else equipped = prof.equip[sel.kind] == sel.id end
	local label, color, act = "EQUIP", Ui.GREEN, nil
	if sel.kind == "emote" and owned then -- emotes aren't equipped: every one you own is on your wheel
		label, color = "TRY IT", Ui.GREEN
		act = function() request("emote", sel.id) end
	elseif equipped then
		label, color = "EQUIPPED", Color3.fromRGB(60, 140, 90)
	elseif owned then
		act = function()
			if sel.kind == "fighter" then request("fighter", sel.id) else request("equip", sel.id) end
		end
	elseif type(sel.get) == "table" and sel.get.coins then
		label, color = "BUY  " .. Ui.num(sel.get.coins), Ui.GOLD
		act = function()
			local ok, err = request("buy", sel.id)
			if ok then
				request("equip", sel.id)
				if sfx then sfx("buy") end
			else
				Screens.toast({ kind = "error", text = err or "CAN'T BUY" })
			end
		end
	elseif type(sel.get) == "table" and sel.get.pass then
		label, color = "PASS TIER " .. sel.get.pass, Color3.fromRGB(90, 80, 120)
		act = function() Screens.pass() end
	elseif type(sel.get) == "table" and sel.get.vip then
		label, color = "VIP ONLY", Color3.fromRGB(120, 90, 30)
		act = function() Screens.shop() end
	elseif type(sel.get) == "table" and sel.get.pack then
		label, color = "EMOTE PACK", Color3.fromRGB(255, 120, 80)
		act = function() Screens.shop() end
	elseif type(sel.get) == "table" and (sel.get.earn or sel.get.streak) then
		label, color = "LOCKED", Color3.fromRGB(90, 80, 120)
	end
	Ui.button({ Text = label, Color = color, TextColor = color == Ui.GOLD and Ui.INK or Ui.WHITE, NoStroke = color == Ui.GOLD, AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -14), Size = UDim2.new(0.8, 0, 0, 52), TextSize = 20, ZIndex = 55, Parent = prev }, function()
		if act then
			act()
			task.wait(0.05)
			Screens.locker()
		end
	end)
	-- fighter filter (costumes)
	local right = Ui.new("Frame", { Position = UDim2.new(0.36, 158, 0, 40), Size = UDim2.new(0.64, -174, 1, -56), BackgroundTransparency = 1, ZIndex = 52, Parent = p })
	local top = 0
	if lockerState.tab == "costume" then
		top = 48
		-- one chip per fighter, in a strip that scrolls sideways (12 fighters don't fit)
		local chips = Ui.new("ScrollingFrame", { Size = UDim2.new(1, 0, 0, 44), BackgroundTransparency = 1, BorderSizePixel = 0, ScrollBarThickness = 4, ScrollingDirection = Enum.ScrollingDirection.X,
			AutomaticCanvasSize = Enum.AutomaticSize.X, CanvasSize = UDim2.new(), ZIndex = 52, Parent = right })
		Ui.new("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, Padding = UDim.new(0, 8), Parent = chips })
		for i, f in Cosmetics.FIGHTERS do
			local on = lockerState.fighter == f.id
			Ui.button({ Text = f.name, Color = on and Ui.GOLD or Ui.PANEL2, TextColor = on and Ui.INK or Ui.WHITE, NoStroke = on, Size = UDim2.fromOffset(124, 36), Radius = 18, TextSize = 13, ZIndex = 53, LayoutOrder = i, Parent = chips }, function()
				lockerState.fighter, lockerState.sel = f.id, nil
				Screens.locker()
			end)
		end
	end
	local grid = Ui.new("ScrollingFrame", { Position = UDim2.fromOffset(0, top), Size = UDim2.new(1, 0, 1, -top), BackgroundTransparency = 1, BorderSizePixel = 0, ScrollBarThickness = 6, AutomaticCanvasSize = Enum.AutomaticSize.Y, CanvasSize = UDim2.new(), ZIndex = 52, Parent = right })
	Ui.new("UIGridLayout", { CellSize = UDim2.fromOffset(150, 176), CellPadding = UDim2.fromOffset(12, 12), SortOrder = Enum.SortOrder.LayoutOrder, Parent = grid })
	Ui.pad(6).Parent = grid
	for i, it in items do
		local c = card(grid, it, prof, it.id == sel.id, function()
			lockerState.sel = it
			Screens.locker()
		end)
		c.LayoutOrder = i
	end
end

--------------------------------------------------------------------------- BATTLE PASS
local function rewardArt(parent, r, big)
	if r.item then
		local it = Cosmetics.BY_ID[r.item]
		if it then itemArt(parent, it, big) end
		return it and it.name or ""
	end
	-- coins
	for k = 0, 3 do
		Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.new(0.5, -10 + k * 6, 0.5, 10 - k * 8), Size = UDim2.fromOffset(34, 22), BackgroundColor3 = Color3.fromRGB(255, 200, 40), ZIndex = 33, Parent = parent }, {
			Ui.new("UICorner", { CornerRadius = UDim.new(0.5, 0) }), Ui.stroke(Color3.fromRGB(160, 110, 0), 3),
		})
	end
	return Ui.num(r.coins) .. " COINS"
end

function Screens.pass()
	local prof = getProfile()
	if not prof then return end
	local _, p = modal(Config.SEASON.name, Ui.GOLD)
	open = "pass"
	local per = Config.SEASON.xpPerTier
	-- tier + xp
	local tb = Ui.panel({ Position = UDim2.fromOffset(20, 44), Size = UDim2.fromOffset(84, 84), Color = Ui.GOLD, BackgroundTransparency = 0, ZIndex = 53, Parent = p })
	Ui.text({ Text = "TIER", Font = Ui.BOLD, TextSize = 14, TextColor3 = Ui.INK, Size = UDim2.new(1, 0, 0, 30), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 54, Parent = tb })
	Ui.text({ Text = tostring(prof.tier), Font = Ui.PIXEL, TextSize = 38, TextColor3 = Ui.INK, Position = UDim2.fromOffset(0, 26), Size = UDim2.new(1, 0, 0, 50), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 54, Parent = tb })
	local into = prof.tier >= Config.SEASON.tiers and per or prof.xp % per
	Ui.text({ Text = string.format("%s / %s XP to tier %d", Ui.num(into), Ui.num(per), math.min(Config.SEASON.tiers, prof.tier + 1)), Font = Ui.SEMI, TextSize = 16, Position = UDim2.fromOffset(122, 50), Size = UDim2.fromOffset(500, 22), ZIndex = 53, Parent = p })
	local bar = Ui.new("Frame", { Position = UDim2.fromOffset(122, 78), Size = UDim2.new(0.5, -60, 0, 18), BackgroundColor3 = Color3.fromRGB(50, 46, 70), ZIndex = 53, Parent = p }, { Ui.corner(9) })
	Ui.new("Frame", { Size = UDim2.fromScale(math.clamp(into / per, 0.02, 1), 1), BackgroundColor3 = Ui.GOLD, ZIndex = 54, Parent = bar }, { Ui.corner(9) })
	Ui.text({ Text = "Win, KO, play and finish challenges to earn XP.   Season ends in " .. Ui.timeLeft(Config.SEASON.endsUtc - os.time()), Font = Ui.SEMI, TextSize = 13, TextColor3 = Ui.DIM, Position = UDim2.fromOffset(122, 100), Size = UDim2.fromOffset(700, 20), ZIndex = 53, Parent = p })
	-- the track: free on top, premium below
	local track = Ui.new("ScrollingFrame", { Position = UDim2.new(0, 110, 0, 134), Size = UDim2.new(1, -126, 1, -220), BackgroundTransparency = 1, BorderSizePixel = 0, ScrollBarThickness = 8, ScrollingDirection = Enum.ScrollingDirection.X,
		CanvasSize = UDim2.fromOffset(Config.SEASON.tiers * 138 + 20, 0), ZIndex = 52, Parent = p })
	Ui.text({ Text = "FREE", Font = Ui.BOLD, TextSize = 18, Position = UDim2.fromOffset(22, 170), Size = UDim2.fromOffset(90, 24), ZIndex = 53, Parent = p })
	Ui.text({ Text = "PREMIUM", Font = Ui.BOLD, TextSize = 16, TextColor3 = Ui.GOLD, Position = UDim2.fromOffset(18, 340), Size = UDim2.fromOffset(100, 24), ZIndex = 53, Parent = p })
	for t = 1, Config.SEASON.tiers do
		local R = Cosmetics.PASS[t]
		local x = (t - 1) * 138 + 10
		local reached = prof.tier >= t
		if t == math.max(1, prof.tier) then
			Ui.new("Frame", { Position = UDim2.fromOffset(x - 5, 0), Size = UDim2.new(0, 132, 1, -12), BackgroundColor3 = Ui.GOLD, BackgroundTransparency = 0.82, ZIndex = 52, Parent = track }, { Ui.corner(12) })
		end
		local badge = Ui.new("Frame", { Position = UDim2.new(0, x + 40, 0.5, -12), Size = UDim2.fromOffset(42, 22), BackgroundColor3 = reached and Ui.GOLD or Color3.fromRGB(70, 66, 90), ZIndex = 55, Parent = track }, { Ui.corner(8) })
		Ui.text({ Text = tostring(t), Font = Ui.BOLD, TextSize = 13, TextColor3 = reached and Ui.INK or Ui.WHITE, Size = UDim2.fromScale(1, 1), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 56, Parent = badge })
		for row, track_ in { "free", "premium" } do
			local r = R[track_]
			local yS, yO = (row == 1 and 0 or 0.5), (row == 1 and 6 or 16)
			local claimed = prof.claimed[track_]["t" .. t] == true
			local locked = track_ == "premium" and not prof.premium
			local rar = r.item and Cosmetics.BY_ID[r.item] and Cosmetics.BY_ID[r.item].rarity or (row == 1 and "COMMON" or "RARE")
			local col = RAR[rar]
			local c = Ui.new("TextButton", { Text = "", AutoButtonColor = false, Position = UDim2.new(0, x, yS, yO), Size = UDim2.new(0, 122, 0.5, -28), BackgroundColor3 = Color3.fromRGB(28, 26, 42), ZIndex = 53, Parent = track }, {
				Ui.corner(10), Ui.stroke(col, 3),
			})
			local art = Ui.new("Frame", { Position = UDim2.fromOffset(4, 4), Size = UDim2.new(1, -8, 1, -46), BackgroundColor3 = col, BackgroundTransparency = 0.8, ClipsDescendants = true, ZIndex = 53, Parent = c }, { Ui.corner(8) })
			local name = rewardArt(art, r, false)
			Ui.text({ Text = name, Font = Ui.BOLD, TextSize = 12, Position = UDim2.new(0, 0, 1, -40), Size = UDim2.new(1, 0, 0, 18), TextXAlignment = Enum.TextXAlignment.Center, TextTruncate = Enum.TextTruncate.AtEnd, ZIndex = 54, Parent = c })
			local status, scol = "", Ui.DIM
			if claimed then status, scol = "CLAIMED ✓", Ui.GREEN
			elseif locked then status, scol = "🔒 PREMIUM", Ui.GOLD
			elseif reached then status, scol = "CLAIM!", Ui.GOLD
			else status = "TIER " .. t end
			Ui.text({ Text = status, Font = Ui.BOLD, TextSize = 12, TextColor3 = scol, Position = UDim2.new(0, 0, 1, -21), Size = UDim2.new(1, 0, 0, 16), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 54, Parent = c })
			if locked or not reached then
				Ui.new("Frame", { Position = UDim2.fromOffset(4, 4), Size = UDim2.new(1, -8, 1, -46), BackgroundColor3 = Color3.fromRGB(10, 8, 18), BackgroundTransparency = 0.5, ZIndex = 55, Parent = c }, { Ui.corner(8) })
			end
			if reached and not claimed and not locked then
				Ui.stroke(Ui.WHITE, 4).Parent = c
				c.Activated:Connect(function()
					local ok, res = request("claim", t, track_)
					if ok then
						if sfx then sfx("buy") end
						Screens.toast({ kind = "reward", text = "TIER " .. t .. ": " .. name })
						Screens.pass()
					elseif res then
						Screens.toast({ kind = "error", text = res })
					end
				end)
			end
		end
	end
	-- jump the track to where you are
	task.defer(function()
		track.CanvasPosition = Vector2.new(math.max(0, (prof.tier - 2) * 138), 0)
	end)
	-- buttons
	local row = Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -16), Size = UDim2.fromOffset(820, 60), BackgroundTransparency = 1, ZIndex = 53, Parent = p })
	Ui.new("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, HorizontalAlignment = Enum.HorizontalAlignment.Center, Padding = UDim.new(0, 14), Parent = row })
	Ui.button({ Text = "CLAIM ALL", Color = Ui.GREEN, Size = UDim2.fromOffset(200, 58), TextSize = 18, ZIndex = 54, LayoutOrder = 1, Parent = row }, function()
		local ok, n = request("claimAll")
		if ok then
			if sfx then sfx("buy") end
			Screens.toast({ kind = "reward", text = "CLAIMED " .. n .. " REWARD" .. (n == 1 and "" or "S") })
		end
		Screens.pass()
	end)
	if not prof.premium then
		local price = Config.GAMEPASS.PREMIUM_PASS ~= 0 and (Config.ROBUX_PRICE.PREMIUM_PASS .. " R$") or (prof.studio and (Ui.num(Config.SEASON.premiumCoinsInStudio) .. " COINS (STUDIO TEST)") or "COMING SOON")
		Ui.button({ Text = "UNLOCK PREMIUM", Sub = price .. "  -  pays out every tier you reached", SubSize = 11, Color = Color3.fromRGB(255, 180, 30), TextColor = Ui.INK, NoStroke = true, Size = UDim2.fromOffset(340, 58), TextSize = 18, ZIndex = 54, LayoutOrder = 2, Parent = row }, function()
			Screens.buy("PREMIUM_PASS")
		end)
	end
	local skip = Config.PRODUCTS.SKIP_TIER ~= 0 and (Config.ROBUX_PRICE.SKIP_TIER .. " R$") or (prof.studio and "FREE (STUDIO TEST)" or "COMING SOON")
	Ui.button({ Text = "SKIP A TIER", Sub = skip, Color = Ui.PANEL2, Size = UDim2.fromOffset(200, 58), TextSize = 17, ZIndex = 54, LayoutOrder = 3, Parent = row }, function()
		Screens.buy("SKIP_TIER")
	end)
end

--------------------------------------------------------------------------- CHALLENGES
--------------------------------------------------------------------------- THE STAGE VOTE (before every match)
voteState = nil -- { cards = { [id] = { count, frame } }, mine, bar, ends } (declared at the top: Screens.step reads it)

--- A little picture of a stage: its sky with its island on top, fitted into `parent`.
local function stagePicture(parent, id, z)
	local art = StageArt[id]
	if not art then return end
	local sky = Sprites.newLabel(parent, z)
	sky.Image = Sprites.image(art.sky) or ""
	sky.Size = UDim2.fromScale(1, 1)
	sky.ScaleType = Enum.ScaleType.Crop
	-- the island tiles, scaled to fit the card's width and sat in its lower part
	local x1, x2, y1, y2 = 1e9, -1e9, 1e9, -1e9
	for _, t in art.tiles do
		x1, x2, y1, y2 = math.min(x1, t.x), math.max(x2, t.x + t.w), math.min(y1, t.y), math.max(y2, t.y + t.h)
	end
	local holder = Ui.new("Frame", { BackgroundTransparency = 1, AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.fromScale(0.5, 0.98), Size = UDim2.fromScale(0.92, 0.86), ZIndex = z + 1, Parent = parent }, {
		Ui.new("UIAspectRatioConstraint", { AspectRatio = (x2 - x1) / (y2 - y1) }),
	})
	for _, t in art.tiles do
		local im = Sprites.newLabel(holder, z + 1)
		im.Image = Sprites.image(t.img) or ""
		im.Position = UDim2.fromScale((t.x - x1) / (x2 - x1), (t.y - y1) / (y2 - y1))
		im.Size = UDim2.fromScale(t.w / (x2 - x1), t.h / (y2 - y1))
	end
end

Screens.stagePicture = stagePicture

--- Opens the stage vote: three stage cards to click, live vote counts and a countdown.
function Screens.vote(data)
	local _, p = modal("VOTE FOR THE STAGE", Color3.fromRGB(120, 200, 255))
	open = "vote"
	voteState = { cards = {}, mine = nil, ends = os.clock() + data.seconds, total = data.seconds }
	local row = Ui.new("Frame", { Position = UDim2.fromOffset(24, 60), Size = UDim2.new(1, -48, 1, -150), BackgroundTransparency = 1, ZIndex = 52, Parent = p })
	Ui.new("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, Padding = UDim.new(0, 18), HorizontalAlignment = Enum.HorizontalAlignment.Center, Parent = row })
	local n = #data.options
	for i, o in data.options do
		local card = Ui.new("TextButton", { Text = "", AutoButtonColor = false, Size = UDim2.new(1 / n, -14, 1, 0), BackgroundColor3 = Color3.fromRGB(28, 24, 44), LayoutOrder = i, ZIndex = 53, Parent = row }, { Ui.corner(14) })
		local stroke = Ui.stroke(Color3.fromRGB(80, 70, 110), 4)
		stroke.Parent = card
		local pic = Ui.new("Frame", { Position = UDim2.fromOffset(10, 10), Size = UDim2.new(1, -20, 1, -96), BackgroundColor3 = Color3.fromRGB(10, 8, 20), ClipsDescendants = true, ZIndex = 54, Parent = card }, { Ui.corner(10) })
		stagePicture(pic, o.id, 55)
		Ui.text({ Text = o.name, Font = Ui.PIXEL, TextSize = 20, Position = UDim2.new(0, 0, 1, -82), Size = UDim2.new(1, 0, 0, 36), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 54, Stroke = 3, Parent = card })
		local count = Ui.text({ Text = "0 VOTES", Font = Ui.BOLD, TextSize = 16, TextColor3 = Ui.DIM, Position = UDim2.new(0, 0, 1, -42), Size = UDim2.new(1, 0, 0, 28), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 54, Parent = card })
		voteState.cards[o.id] = { count = count, stroke = stroke, card = card }
		card.Activated:Connect(function()
			if not voteState or voteState.done then return end
			voteState.mine = o.id
			for id, c in voteState.cards do
				c.stroke.Color = (id == o.id) and Ui.GOLD or Color3.fromRGB(80, 70, 110)
				c.stroke.Thickness = (id == o.id) and 6 or 4
			end
			if sfx then sfx("menu") end
			task.spawn(request, "vote", o.id)
		end)
	end
	local barBg = Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -30), Size = UDim2.new(0.7, 0, 0, 14), BackgroundColor3 = Color3.fromRGB(40, 36, 60), ZIndex = 53, Parent = p }, { Ui.corner(7) })
	voteState.bar = Ui.new("Frame", { Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.fromRGB(120, 200, 255), ZIndex = 54, Parent = barBg }, { Ui.corner(7) })
	voteState.label = Ui.text({ Text = "CLICK A STAGE TO VOTE", Font = Ui.BOLD, TextSize = 16, AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -48), Size = UDim2.fromOffset(600, 24), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 54, Parent = p })
end

--- New vote counts from the server.
function Screens.voteTally(data)
	if open ~= "vote" or not voteState then return end
	for id, c in voteState.cards do
		local n = data.counts[id] or 0
		c.count.Text = n .. (n == 1 and " VOTE" or " VOTES")
		c.count.TextColor3 = n > 0 and Ui.GOLD or Ui.DIM
	end
end

--- The winner: its card lights up for a moment before the match starts.
function Screens.voteResult(data)
	if open ~= "vote" or not voteState then return end
	voteState.done = true
	for id, c in voteState.cards do
		if id == data.id then
			c.stroke.Color, c.stroke.Thickness = Ui.GOLD, 8
			Ui.tween(c.card, 0.25, { BackgroundColor3 = Color3.fromRGB(70, 56, 20) })
		else
			c.card.BackgroundTransparency = 0.5
		end
	end
	voteState.label.Text = data.name .. "!"
	voteState.label.TextColor3 = Ui.GOLD
	if sfx then sfx("go") end
end

--- THE HALL OF CHAMPIONS: the players with the most wins (asks the server; every server's best where data stores work).
function Screens.hall()
	local _, p = modal("HALL OF CHAMPIONS", Ui.GOLD)
	open = "hall"
	local list = Ui.new("Frame", { Position = UDim2.fromOffset(40, 50), Size = UDim2.new(1, -80, 1, -80), BackgroundTransparency = 1, ZIndex = 52, Parent = p })
	Ui.new("UIListLayout", { Padding = UDim.new(0, 8), Parent = list })
	local loading = Ui.text({ Text = "LOADING...", Font = Ui.SEMI, TextSize = 18, TextColor3 = Ui.DIM, Size = UDim2.new(1, 0, 0, 30), ZIndex = 53, Parent = list })
	task.spawn(function()
		local top = request("hall")
		if open ~= "hall" then return end
		loading:Destroy()
		if type(top) ~= "table" or #top == 0 then
			Ui.text({ Text = "No champions yet. Win a match to be the first!", Font = Ui.SEMI, TextSize = 18, Size = UDim2.new(1, 0, 0, 30), ZIndex = 53, Parent = list })
			return
		end
		local medal = { Ui.GOLD, Color3.fromRGB(210, 220, 235), Color3.fromRGB(230, 150, 90) }
		for i, e in top do
			local row = Ui.panel({ Size = UDim2.new(1, 0, 0, 44), Color = i <= 3 and Color3.fromRGB(40, 32, 64) or Color3.fromRGB(28, 24, 44), Radius = 10, ZIndex = 53, LayoutOrder = i, Parent = list })
			Ui.text({ Text = "#" .. i, Font = Ui.PIXEL, TextSize = 20, TextColor3 = medal[i] or Ui.WHITE, Position = UDim2.fromOffset(16, 0), Size = UDim2.fromOffset(70, 44), ZIndex = 54, Parent = row })
			Ui.text({ Text = tostring(e.name), Font = Ui.BOLD, TextSize = 20, Position = UDim2.fromOffset(90, 0), Size = UDim2.new(1, -260, 1, 0), TextTruncate = Enum.TextTruncate.AtEnd, ZIndex = 54, Parent = row })
			Ui.text({ Text = Ui.num(e.wins) .. " WINS", Font = Ui.BOLD, TextSize = 18, TextColor3 = Ui.GOLD, AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -18, 0, 0), Size = UDim2.fromOffset(160, 44), TextXAlignment = Enum.TextXAlignment.Right, ZIndex = 54, Parent = row })
		end
	end)
end

function Screens.challenges()
	local prof = getProfile()
	if not prof then return end
	local _, p = modal("CHALLENGES", Color3.fromRGB(120, 220, 140))
	open = "challenges"
	local function column(x, title, color, list, ends)
		local col = Ui.new("Frame", { Position = UDim2.new(x, 16, 0, 44), Size = UDim2.new(0.5, -32, 1, -60), BackgroundTransparency = 1, ZIndex = 52, Parent = p })
		Ui.text({ Text = title, Font = Ui.BOLD, TextSize = 26, TextColor3 = color, Size = UDim2.new(1, 0, 0, 34), ZIndex = 53, Parent = col })
		Ui.text({ Text = "new in " .. Ui.timeLeft(ends - os.time()), Font = Ui.SEMI, TextSize = 14, TextColor3 = Ui.DIM, Size = UDim2.new(1, 0, 0, 34), TextXAlignment = Enum.TextXAlignment.Right, ZIndex = 53, Parent = col })
		for i, c in list do
			local row = Ui.panel({ Position = UDim2.fromOffset(0, 46 + (i - 1) * 96), Size = UDim2.new(1, 0, 0, 84), Color = Ui.PANEL2, Trim = c.done and Ui.GREEN or nil, ZIndex = 53, Parent = col })
			Ui.text({ Text = c.text, Font = Ui.BOLD, TextSize = 18, Position = UDim2.fromOffset(16, 10), Size = UDim2.new(1, -140, 0, 26), ZIndex = 54, Parent = row })
			Ui.text({ Text = "+" .. Ui.num(c.xp) .. " XP", Font = Ui.BOLD, TextSize = 18, TextColor3 = Ui.GOLD, AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -16, 0, 10), Size = UDim2.fromOffset(120, 26), TextXAlignment = Enum.TextXAlignment.Right, ZIndex = 54, Parent = row })
			local bar = Ui.new("Frame", { Position = UDim2.fromOffset(16, 50), Size = UDim2.new(1, -120, 0, 16), BackgroundColor3 = Color3.fromRGB(60, 56, 80), ZIndex = 54, Parent = row }, { Ui.corner(8) })
			Ui.new("Frame", { Size = UDim2.fromScale(math.clamp(c.prog / c.goal, 0.02, 1), 1), BackgroundColor3 = c.done and Ui.GREEN or color, ZIndex = 55, Parent = bar }, { Ui.corner(8) })
			Ui.text({ Text = c.done and "DONE ✓" or (Ui.num(c.prog) .. " / " .. Ui.num(c.goal)), Font = Ui.BOLD, TextSize = 14, TextColor3 = c.done and Ui.GREEN or Ui.WHITE, AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -16, 0, 48), Size = UDim2.fromOffset(96, 20), TextXAlignment = Enum.TextXAlignment.Right, ZIndex = 54, Parent = row })
		end
	end
	column(0, "DAILY", Color3.fromRGB(120, 170, 255), prof.daily, prof.dayEnds)
	column(0.5, "WEEKLY", Color3.fromRGB(255, 150, 90), prof.weekly, prof.weekEnds)
end

--------------------------------------------------------------------------- $@L'S STALL (THE UNDERCITY)
--- The secret shopkeeper's stall: THE UNDERCITY's things for coins. Nowhere else sells them, so other players can only
--- get them by trading.
function Screens.lostStall()
	local prof = getProfile()
	if not prof then return end
	local accent = Color3.fromRGB(255, 90, 140)
	local _, p = modal("$@L'S STALL", accent)
	open = "lost"
	Ui.text({ Text = "\"...you found me. Not many do. Take something - nobody up there sells these.\"", Font = Ui.SEMI, TextSize = 16, TextColor3 = Color3.fromRGB(255, 200, 220), Position = UDim2.fromOffset(30, 40), Size = UDim2.new(1, -60, 0, 24), TextWrapped = true, ZIndex = 52, Parent = p })
	local grid = Ui.new("Frame", { Position = UDim2.fromOffset(30, 80), Size = UDim2.new(1, -60, 1, -110), BackgroundTransparency = 1, ZIndex = 52, Parent = p })
	Ui.new("UIGridLayout", { CellSize = UDim2.fromOffset(170, 220), CellPadding = UDim2.fromOffset(16, 16), HorizontalAlignment = Enum.HorizontalAlignment.Center, Parent = grid })
	for _, it in Cosmetics.ITEMS do
		if it.secret and type(it.get) == "table" and it.get.coins and not it.seller then
			local owned = prof.owned[it.id] == true
			card(grid, it, prof, false, function()
				if owned then return end
				local ok, err = request("buy", it.id)
				if ok then
					if sfx then sfx("buy") end
					Screens.toast({ kind = "unlock", text = "BOUGHT: " .. it.name })
				else
					Screens.toast({ kind = "error", text = err or "CAN'T" })
				end
			end)
		end
	end
	Ui.text({ Text = "YOU HAVE " .. Ui.num(prof.coins) .. " COINS  -  TAP SOMETHING TO BUY IT  -  THEY CAN BE TRADED", Font = Ui.BOLD, TextSize = 13, TextColor3 = Ui.DIM, AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -14), Size = UDim2.new(1, -40, 0, 18), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 52, Parent = p })
end

--------------------------------------------------------------------------- THE UNDERCITY's two characters
-- what each says (HUM's lines are the way into THE BACKROOMS, in riddles; the last one changes once you've been)
local HUM_LINES = {
	"...you hear it too, don't you. the hum.",
	"i came from under every place. yellow walls. wet carpet. lights that never go off.",
	"you don't walk there. you slip. when you stop moving and the light keeps humming.",
	"up in the alley, where the city spells its name in pink, one light never stopped buzzing.",
	"stand under it. hands off everything. don't move at all. twenty seconds. count them.",
	"if you move, the floor remembers it's a floor.",
	"when you're in, find the door that says EXIT. it's honest. mostly.",
}
local HUM_BACK = "...you came back. most don't. the carpet remembers you now."
-- once you've been in: hints for the deeper levels (THE BACKROOMS' NOCLIP RIFTS and MEMENTOS)
local HUM_DEEP = {
	"level 0 isn't the bottom. the walls are thin in places. they tear. they crackle.",
	"run at a tear. don't stop. you'll fall through into somewhere else. the tears move when the lights blink.",
	"there's a car park that forgets to keep its lights on. a pool where you float. a party nobody leaves.",
	"and a field. green, forever. a man walks it with his head in pieces. be kind to him. he's kind back.",
	"each one hides something somebody lost. find all four and the walls will know your name.",
	"drink the almond water if you see it. it's the only thing down there that's kind.",
}
local WICK_LINES = {
	"Mind the wax, friend. Everything on this rack was sewn by candlelight - you won't find a stitch of it upstairs.",
	"Three skins, one of each. Well. One of each for every fool with the coin.",
	"GLOWCAP grew on the cave roof. DEAD CHANNEL I pulled out of an old television. SLEEPING STONE... don't ask who wore it first.",
	"Burn bright, burn short, that's my motto. Buy something before I'm a puddle.",
}

--- A character's animated portrait: their strip's frames cycled in a box (the same picture as in the city).
local function npcPortrait(parent, id, fw, fh, frames, fps, pos, scale)
	local box = Ui.new("Frame", { Position = pos, Size = UDim2.fromOffset(fw * scale, fh * scale), BackgroundTransparency = 1, ZIndex = 54, Parent = parent })
	local im = Sprites.newLabel(box, 55)
	im.Size = UDim2.fromScale(1, 1)
	im.Image = Sprites.image("stage_npc_" .. id) or ""
	im.ImageRectSize = Vector2.new(fw, fh)
	task.spawn(function()
		while im.Parent do
			im.ImageRectOffset = Vector2.new((math.floor(os.clock() * fps) % frames) * fw, 0)
			task.wait(1 / fps)
		end
	end)
	return box
end

--- Talking to HUM: a dialogue box along the bottom, his flickering picture, one line at a time (tap / E / NEXT).
function Screens.humTalk()
	local prof = getProfile()
	Screens.close()
	local o = Ui.new("TextButton", { Name = "Talk", Text = "", AutoButtonColor = false, Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.new(0, 0, 0), BackgroundTransparency = 0.6, ZIndex = 50, Parent = gui })
	overlay, open = o, "hum"
	local p = Ui.panel({ AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -24), Size = UDim2.fromOffset(900, 190), Color = Color3.fromRGB(30, 26, 12), Trim = Color3.fromRGB(226, 206, 122), ZIndex = 51, Parent = o })
	npcPortrait(p, "hum", 64, 128, 12, 8, UDim2.fromOffset(14, -92), 2)
	Ui.text({ Text = "HUM", Font = Ui.PIXEL, TextSize = 20, TextColor3 = Color3.fromRGB(255, 240, 150), Position = UDim2.fromOffset(150, 14), Size = UDim2.fromOffset(300, 26), ZIndex = 53, Stroke = 2, Parent = p })
	local body = Ui.text({ Text = "", Font = Ui.SEMI, TextSize = 20, TextColor3 = Color3.fromRGB(240, 230, 190), TextWrapped = true, TextYAlignment = Enum.TextYAlignment.Top, Position = UDim2.fromOffset(150, 48), Size = UDim2.new(1, -170, 0, 90), ZIndex = 53, Parent = p })
	local hint = Ui.text({ Text = "TAP TO CONTINUE", Font = Ui.BOLD, TextSize = 12, TextColor3 = Ui.DIM, AnchorPoint = Vector2.new(1, 1), Position = UDim2.new(1, -18, 1, -12), Size = UDim2.fromOffset(240, 16), TextXAlignment = Enum.TextXAlignment.Right, ZIndex = 53, Parent = p })
	local lines = table.clone(HUM_LINES)
	if prof and prof.secrets and prof.secrets.backrooms then
		lines = { HUM_BACK }
		for _, l in HUM_DEEP do table.insert(lines, l) end
		table.insert(lines, HUM_LINES[7])
	end
	local i, typing = 0, false
	local function nextLine()
		if typing then typing = false return end
		i += 1
		if i > #lines then Screens.close() return end
		hint.Text = i == #lines and "TAP TO LEAVE" or "TAP TO CONTINUE"
		local s = lines[i]
		typing = true
		task.spawn(function()
			for k = 1, #s do
				if not typing or not body.Parent then break end
				body.Text = string.sub(s, 1, k)
				if k % 3 == 0 and sfx then sfx("tick") end
				task.wait(0.03)
			end
			body.Text = s
			typing = false
		end)
	end
	o.Activated:Connect(nextLine)
	nextLine()
	if sfx then sfx("rumble") end
end

-- THE WANDERER: the man with the fractured head who walks LEVEL 4 (THE FAR FIELD). Talk to him (all of it) and he
-- gives you the GHOST PIXELS KO effect.
local WANDERER_LINES = {
	"oh. hello. i didn't hear you come in. nobody comes in. you sort of... arrive.",
	"i've been walking this field a long time. the houses never get closer. i've stopped minding.",
	"my head? it cracked when i noclipped too fast. it doesn't hurt. light gets in, that's all. and out.",
	"bits of me drift off sometimes. little pixels. they float away and they look... happy. free.",
	"here. take some. next time you knock someone out of the fight, let a few of them go free too.",
	"go on. the field will still be here. so will i. walking.",
}
local WANDERER_AGAIN = {
	"oh. you came back. the pixels i gave you - are they behaving?",
	"i counted the houses again today. still the same number. still the same house.",
	"walk with me a while, if you like. or don't. the grass doesn't mind either way.",
}

--- Talking to THE WANDERER: his walking picture, his lines one at a time; at the end the server gives you
--- GHOST PIXELS (once).
-- THE FRONT DESK (the end of LEVEL !): ring the bell and the secret boss VACANCY comes. Pick how hard.
local DESK_TIERS = { { "NORMAL", Color3.fromRGB(90, 216, 106) }, { "HARD", Color3.fromRGB(255, 168, 58) }, { "NIGHTMARE", Color3.fromRGB(255, 58, 90) } }

--- THE FRONT DESK: the bell, a line from the dark, and NORMAL / HARD / NIGHTMARE.
function Screens.frontDesk()
	Screens.close()
	local o = Ui.new("TextButton", { Name = "Desk", Text = "", AutoButtonColor = false, Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.fromRGB(10, 2, 4), BackgroundTransparency = 0.35, ZIndex = 50, Parent = gui })
	overlay, open = o, "frontdesk"
	local p = Ui.panel({ AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(620, 330), Color = Color3.fromRGB(40, 14, 18), Trim = Color3.fromRGB(255, 214, 120), ZIndex = 51, Parent = o })
	Ui.text({ Text = "THE FRONT DESK", Font = Ui.PIXEL, TextSize = 26, TextColor3 = Color3.fromRGB(255, 214, 120), AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 18), Size = UDim2.new(1, -40, 0, 30), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 53, Stroke = 2, Parent = p })
	Ui.text({ Text = "A brass bell. A sign: PLEASE RING FOR THE MANAGER.\nSomething tall is standing just past the light, waiting.", Font = Ui.SEMI, TextSize = 18, TextColor3 = Color3.fromRGB(240, 220, 200), TextWrapped = true, AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 62), Size = UDim2.new(1, -60, 0, 60), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 53, Parent = p })
	Ui.text({ Text = "SECRET BOSS:  VACANCY, THE MANAGER OF EVERY LEVEL", Font = Ui.BOLD, TextSize = 14, TextColor3 = Color3.fromRGB(255, 90, 110), AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 132), Size = UDim2.new(1, -40, 0, 20), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 53, Parent = p })
	for i, t in DESK_TIERS do
		Ui.button({ Text = "RING  -  " .. t[1], Color = t[2], TextColor = Ui.INK, NoStroke = true, AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, (i - 2) * 196, 0, 180), Size = UDim2.fromOffset(186, 52), TextSize = 15, ZIndex = 53, Parent = p }, function()
			Screens.close()
			if sfx then sfx("bell") end
			task.spawn(function()
				local ok, err = request("frontdesk", i)
				if not ok and err then Screens.toast({ kind = "error", text = err }) end
			end)
		end)
	end
	Ui.button({ Text = "WALK AWAY", Color = Ui.PANEL2, Size = UDim2.fromOffset(200, 42), AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -18), TextSize = 14, ZIndex = 53, Parent = p }, function()
		Screens.close()
	end)
end

function Screens.wandererTalk()
	local prof = getProfile()
	Screens.close()
	local o = Ui.new("TextButton", { Name = "Talk", Text = "", AutoButtonColor = false, Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.new(0, 0, 0), BackgroundTransparency = 0.65, ZIndex = 50, Parent = gui })
	overlay, open = o, "wanderer"
	local p = Ui.panel({ AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -24), Size = UDim2.fromOffset(900, 190), Color = Color3.fromRGB(26, 34, 30), Trim = Color3.fromRGB(150, 230, 255), ZIndex = 51, Parent = o })
	npcPortrait(p, "wanderer", 72, 120, 8, 7, UDim2.fromOffset(14, -78), 2)
	Ui.text({ Text = "THE WANDERER", Font = Ui.PIXEL, TextSize = 20, TextColor3 = Color3.fromRGB(190, 240, 255), Position = UDim2.fromOffset(170, 14), Size = UDim2.fromOffset(300, 26), ZIndex = 53, Stroke = 2, Parent = p })
	local body = Ui.text({ Text = "", Font = Ui.SEMI, TextSize = 20, TextColor3 = Color3.fromRGB(226, 240, 232), TextWrapped = true, TextYAlignment = Enum.TextYAlignment.Top, Position = UDim2.fromOffset(170, 48), Size = UDim2.new(1, -190, 0, 90), ZIndex = 53, Parent = p })
	local hint = Ui.text({ Text = "TAP TO CONTINUE", Font = Ui.BOLD, TextSize = 12, TextColor3 = Ui.DIM, AnchorPoint = Vector2.new(1, 1), Position = UDim2.new(1, -18, 1, -12), Size = UDim2.fromOffset(240, 16), TextXAlignment = Enum.TextXAlignment.Right, ZIndex = 53, Parent = p })
	local has = prof and prof.owned and prof.owned["ko-ghostpixels"]
	local lines = has and { WANDERER_AGAIN[math.random(#WANDERER_AGAIN)] } or WANDERER_LINES
	local i, typing = 0, false
	local function nextLine()
		if typing then typing = false return end
		i += 1
		if i > #lines then
			Screens.close()
			if not has then
				task.spawn(function()
					local ok, err = request("wanderer")
					if ok then
						if sfx then sfx("buy") end -- (the server's own UNLOCKED toast says what it was)
					elseif err then
						Screens.toast({ kind = "error", text = err })
					end
				end)
			end
			return
		end
		hint.Text = i == #lines and (has and "TAP TO LEAVE" or "TAP TO TAKE THE PIXELS") or "TAP TO CONTINUE"
		local s = lines[i]
		typing = true
		task.spawn(function()
			for k = 1, #s do
				if not typing or not body.Parent then break end
				body.Text = string.sub(s, 1, k)
				if k % 3 == 0 and sfx then sfx("tick") end
				task.wait(0.035)
			end
			body.Text = s
			typing = false
		end)
	end
	o.Activated:Connect(nextLine)
	nextLine()
end

--- OLD WICK'S WARDROBE: the candle-headed peddler's three skins (GLOWCAP, DEAD CHANNEL, SLEEPING STONE), for coins.
function Screens.wickShop()
	local prof = getProfile()
	if not prof then return end
	local accent = Color3.fromRGB(255, 170, 70)
	local _, p = modal("OLD WICK'S WARDROBE", accent)
	open = "wick"
	npcPortrait(p, "wick", 104, 120, 6, 6, UDim2.fromOffset(24, 40), 2)
	Ui.text({ Text = "\"" .. WICK_LINES[math.random(#WICK_LINES)] .. "\"", Font = Ui.SEMI, TextSize = 17, TextColor3 = Color3.fromRGB(255, 226, 180), TextWrapped = true, TextYAlignment = Enum.TextYAlignment.Top, Position = UDim2.fromOffset(250, 44), Size = UDim2.new(1, -280, 0, 70), ZIndex = 52, Parent = p })
	local grid = Ui.new("Frame", { Position = UDim2.fromOffset(250, 120), Size = UDim2.new(1, -280, 1, -160), BackgroundTransparency = 1, ZIndex = 52, Parent = p })
	Ui.new("UIGridLayout", { CellSize = UDim2.fromOffset(200, 270), CellPadding = UDim2.fromOffset(20, 16), Parent = grid })
	for _, it in Cosmetics.ITEMS do
		if it.seller == "wick" then
			local owned = prof.owned[it.id] == true
			card(grid, it, prof, false, function()
				if owned then return end
				local ok, err = request("buy", it.id)
				if ok then
					if sfx then sfx("buy") end
					Screens.toast({ kind = "unlock", text = "NEW SKIN: " .. it.name .. "  (EQUIP IT IN THE LOCKER)" })
				else
					Screens.toast({ kind = "error", text = err or "CAN'T" })
				end
			end)
		end
	end
	Ui.text({ Text = "YOU HAVE " .. Ui.num(prof.coins) .. " COINS  -  TAP A SKIN TO BUY IT  -  ONLY SOLD DOWN HERE, BUT THEY CAN BE TRADED", Font = Ui.BOLD, TextSize = 13, TextColor3 = Ui.DIM, AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -14), Size = UDim2.new(1, -40, 0, 18), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 52, Parent = p })
end

--------------------------------------------------------------------------- SHOP
function Screens.buy(key)
	local prof = getProfile()
	local player = Players.LocalPlayer
	local passId = Config.GAMEPASS[key]
	local productId = Config.PRODUCTS[key]
	if passId and passId ~= 0 then
		MarketplaceService:PromptGamePassPurchase(player, passId)
	elseif productId and productId ~= 0 then
		MarketplaceService:PromptProductPurchase(player, productId)
	elseif prof and prof.studio then
		local ok, err = request("studioBuy", key)
		if ok then
			if sfx then sfx("buy") end
			Screens.toast({ kind = "reward", text = "STUDIO TEST: " .. key:gsub("_", " ") })
		else
			Screens.toast({ kind = "error", text = err or "CAN'T" })
		end
		task.wait(0.05)
		if open == "pass" then Screens.pass() elseif open == "shop" then Screens.shop() end
	else
		Screens.toast({ kind = "error", text = "COMING SOON" })
	end
end

function Screens.shop()
	local prof = getProfile()
	if not prof then return end
	local _, p = modal("SHOP", Color3.fromRGB(255, 120, 80))
	open = "shop"
	local row = Ui.new("Frame", { Position = UDim2.fromOffset(20, 40), Size = UDim2.new(1, -40, 0.58, -40), BackgroundTransparency = 1, ZIndex = 52, Parent = p })
	Ui.new("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, Padding = UDim.new(0, 16), HorizontalAlignment = Enum.HorizontalAlignment.Center, Parent = row })
	local function price(key, studioText)
		if (Config.GAMEPASS[key] or 0) ~= 0 or (Config.PRODUCTS[key] or 0) ~= 0 then return Config.ROBUX_PRICE[key] .. " R$" end
		return prof.studio and studioText or "COMING SOON"
	end
	local function offer(order, title, color, lines, key, btnText, owned)
		local c = Ui.panel({ Size = UDim2.new(0.25, -12, 1, 0), Color = Color3.fromRGB(28, 24, 44), Trim = color, LayoutOrder = order, ZIndex = 53, Parent = row })
		Ui.new("Frame", { Size = UDim2.new(1, 0, 0, 70), BackgroundColor3 = color, ZIndex = 53, Parent = c }, { Ui.corner(14), Ui.gradient(Color3.new(1, 1, 1), Color3.fromRGB(180, 180, 200), 90) })
		Ui.text({ Text = title, Font = Ui.PIXEL, TextSize = 26, TextColor3 = Ui.INK, Size = UDim2.new(1, 0, 0, 70), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 54, Parent = c })
		for i, l in lines do
			Ui.text({ Text = "•  " .. l, Font = Ui.SEMI, TextSize = 13, Position = UDim2.fromOffset(16, 76 + (i - 1) * 22), Size = UDim2.new(1, -24, 0, 20), TextWrapped = true, ZIndex = 54, Parent = c })
		end
		Ui.button({ Text = owned and "OWNED" or btnText, Color = owned and Color3.fromRGB(60, 140, 90) or color, TextColor = owned and Ui.WHITE or Ui.INK, NoStroke = not owned, AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -10), Size = UDim2.new(1, -28, 0, 44), TextSize = 16, ZIndex = 55, Parent = c }, function()
			if not owned then Screens.buy(key) end
		end)
	end
	offer(1, "VIP", Ui.GOLD, { "Gold [VIP] name tag", "1.5x coins from every match", "VOID name plate", "SOUL FLAME KO effect" }, "VIP", price("VIP", "2,000 COINS (STUDIO)"), prof.vip)
	offer(2, "PREMIUM PASS", Color3.fromRGB(255, 160, 60), { "This season's premium track", "ECLIPSE, CELESTIAL, SUN PHARAOH", "Rare KO effects + trails", "Pays out tiers you reached" }, "PREMIUM_PASS", price("PREMIUM_PASS", "3,000 COINS (STUDIO)"), prof.premium)
	offer(3, "2x XP", Color3.fromRGB(120, 200, 255), { "Double battle pass XP", "From matches AND challenges", "Forever" }, "XP2X", price("XP2X", "FREE (STUDIO)"), prof.xp2x)
	offer(4, "2x COINS", Color3.fromRGB(150, 255, 160), { "Double coins from every match", "Stacks with VIP", "Forever" }, "COINS2X", price("COINS2X", "FREE (STUDIO)"), prof.coins2x)
	-- the second row: packs and coins (developer products)
	local ex = prof.extras or {}
	local row2 = Ui.new("Frame", { Position = UDim2.new(0, 20, 0.58, 14), Size = UDim2.new(1, -40, 0.42, -30), BackgroundTransparency = 1, ZIndex = 52, Parent = p })
	Ui.new("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, Padding = UDim.new(0, 12), HorizontalAlignment = Enum.HorizontalAlignment.Center, Parent = row2 })
	local function small(order, title, color, line, key, btnText, owned, wide)
		local c = Ui.panel({ Size = UDim2.new(wide and 0.3 or 0.17, -10, 1, 0), Color = Color3.fromRGB(28, 24, 44), Trim = color, LayoutOrder = order, ZIndex = 53, Parent = row2 })
		Ui.text({ Text = title, Font = Ui.PIXEL, TextSize = wide and 22 or 16, TextColor3 = color, Position = UDim2.fromOffset(0, 10), Size = UDim2.new(1, 0, 0, 28), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 54, Stroke = 2, Parent = c })
		Ui.text({ Text = line, Font = Ui.SEMI, TextSize = 12, TextColor3 = Ui.DIM, TextWrapped = true, Position = UDim2.fromOffset(10, 42), Size = UDim2.new(1, -20, 0, 40), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 54, Parent = c })
		Ui.button({ Text = owned and "OWNED" or btnText, Color = owned and Color3.fromRGB(60, 140, 90) or color, TextColor = owned and Ui.WHITE or Ui.INK, AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -10), Size = UDim2.new(1, -20, 0, 40), TextSize = 14, ZIndex = 55, Parent = c }, function()
			if not owned then Screens.buy(key) end
		end)
	end
	if not ex.starter then
		small(1, "STARTER PACK", Color3.fromRGB(255, 90, 160), "ONE TIME ONLY!  1,000 COINS + THE EMOTE PACK + 24 HOURS OF 2x XP", "STARTER_PACK", price("STARTER_PACK", "FREE (STUDIO)"), false, true)
	end
	local packOwned = prof.owned["e-onfire"] and prof.owned["e-clutch"] and prof.owned["e-goodluck"] and prof.owned["e-heart"]
	small(2, "EMOTE PACK", Color3.fromRGB(255, 160, 60), "ON FIRE!  CLUTCH!  GOOD LUCK!  <3", "EMOTE_PACK", price("EMOTE_PACK", "1,500 COINS (STUDIO)"), packOwned)
	small(3, "500 COINS", Ui.GOLD, "A HANDFUL OF COINS", "COINS_500", price("COINS_500", "FREE (STUDIO)"), false)
	small(4, "1,500 COINS", Ui.GOLD, "A BAG OF COINS", "COINS_1500", price("COINS_1500", "FREE (STUDIO)"), false)
	small(5, "SKIP A TIER", Color3.fromRGB(120, 200, 255), "JUMP ONE BATTLE PASS TIER", "SKIP_TIER", price("SKIP_TIER", "FREE (STUDIO)"), false)
end

--------------------------------------------------------------------------- RESULTS
function Screens.results(r, roster)
	local _, p = modal(r.won and "VICTORY!" or ("#" .. r.place .. "  -  GOOD GAME"), r.won and Ui.GOLD or Color3.fromRGB(150, 150, 190))
	open = "results"
	if sfx then sfx(r.won and "win" or "lose") end
	-- podium on the left
	local pod = Ui.panel({ Position = UDim2.fromOffset(20, 44), Size = UDim2.new(0.55, -30, 1, -130), Color = Color3.fromRGB(24, 20, 40), ZIndex = 52, Parent = p })
	local heights = { 0.42, 0.3, 0.2, 0.12 }
	local xs = { 0.5, 0.23, 0.77, 0.9 }
	for i, e in r.places do
		if i > 4 then break end
		local h = heights[i]
		local col = ({ Ui.GOLD, Color3.fromRGB(205, 205, 220), Color3.fromRGB(205, 130, 70), Color3.fromRGB(100, 96, 120) })[i]
		local block = Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.fromScale(xs[i], 1), Size = UDim2.new(0.22, 0, h, 0), BackgroundColor3 = col, ZIndex = 53, Parent = pod }, { Ui.corner(6), Ui.stroke(Color3.fromRGB(30, 24, 40), 3) })
		Ui.text({ Text = tostring(i), Font = Ui.PIXEL, TextSize = 40, TextColor3 = Color3.fromRGB(40, 30, 50), Size = UDim2.new(1, 0, 0, 50), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 54, Parent = block })
		local stand = Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(xs[i], 0, 1 - h, 0), Size = UDim2.new(0.22, 0, 0.4, 0), BackgroundTransparency = 1, ZIndex = 54, Parent = pod })
		idleSprite(stand, e.fighter, e.look, 0.5, 1, i == 1 and 3 or 2, 55)
		Ui.text({ Text = (e.slot == r.you and "YOU" or e.label), Font = Ui.BOLD, TextSize = 15, TextColor3 = e.slot == r.you and Ui.GOLD or Ui.WHITE, AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(xs[i], 0, 1 - h, i == 1 and -150 or -104), Size = UDim2.fromOffset(200, 20), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 56, Stroke = 2, Parent = pod })
		Ui.text({ Text = e.kos .. " KO  -  " .. e.dmg .. "% dealt", Font = Ui.SEMI, TextSize = 12, TextColor3 = Ui.DIM, AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(xs[i], 0, 1, -6), Size = UDim2.fromOffset(200, 16), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 56, Parent = pod })
	end
	-- rewards on the right
	local rew = Ui.panel({ AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -20, 0, 44), Size = UDim2.new(0.45, -10, 1, -130), Color = Color3.fromRGB(18, 16, 28), Trim = Ui.GOLD, ZIndex = 52, Parent = p })
	Ui.text({ Text = "REWARDS", Font = Ui.BOLD, TextSize = 26, TextColor3 = Ui.GOLD, Size = UDim2.new(1, 0, 0, 44), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 53, Parent = rew })
	local y = 50
	for _, l in r.lines do
		Ui.text({ Text = l[1], Font = Ui.SEMI, TextSize = 18, Position = UDim2.fromOffset(24, y), Size = UDim2.new(1, -48, 0, 28), ZIndex = 53, Parent = rew })
		Ui.text({ Text = "+" .. Ui.num(l[2]), Font = Ui.BOLD, TextSize = 18, TextColor3 = Ui.GOLD, Position = UDim2.fromOffset(24, y), Size = UDim2.new(1, -48, 0, 28), TextXAlignment = Enum.TextXAlignment.Right, ZIndex = 53, Parent = rew })
		y += 32
	end
	Ui.new("Frame", { Position = UDim2.fromOffset(24, y + 4), Size = UDim2.new(1, -48, 0, 2), BackgroundColor3 = Color3.fromRGB(90, 80, 110), ZIndex = 53, Parent = rew })
	y += 14
	local coinIcon = Ui.new("Frame", { Position = UDim2.fromOffset(24, y + 4), Size = UDim2.fromOffset(30, 30), BackgroundColor3 = Color3.fromRGB(255, 200, 40), ZIndex = 53, Parent = rew }, { Ui.new("UICorner", { CornerRadius = UDim.new(0.5, 0) }), Ui.stroke(Color3.fromRGB(160, 110, 0), 3) })
	local _ = coinIcon
	local coinText = Ui.text({ Text = "+0 coins", Font = Ui.BOLD, TextSize = 26, Position = UDim2.fromOffset(64, y), Size = UDim2.fromOffset(300, 38), ZIndex = 53, Parent = rew })
	-- count the coins up
	task.spawn(function()
		for k = 1, 20 do
			if not coinText.Parent then return end
			coinText.Text = "+" .. Ui.num(math.floor(r.coins * k / 20)) .. " coins"
			task.wait(0.03)
		end
	end)
	y += 48
	Ui.text({ Text = string.format("BATTLE PASS  +%s XP%s", Ui.num(r.xp), r.chXp > 0 and ("  (+" .. Ui.num(r.chXp) .. " challenges)") or ""), Font = Ui.SEMI, TextSize = 15, TextColor3 = Ui.DIM, Position = UDim2.fromOffset(24, y), Size = UDim2.new(1, -48, 0, 22), ZIndex = 53, Parent = rew })
	y += 28
	local per = Config.SEASON.xpPerTier
	local bar = Ui.new("Frame", { Position = UDim2.fromOffset(24, y), Size = UDim2.new(1, -48, 0, 18), BackgroundColor3 = Color3.fromRGB(60, 56, 74), ZIndex = 53, Parent = rew }, { Ui.corner(9) })
	local fill = Ui.new("Frame", { Size = UDim2.fromScale(0, 1), BackgroundColor3 = Ui.GOLD, ZIndex = 54, Parent = bar }, { Ui.corner(9) })
	Ui.tween(fill, 0.8, { Size = UDim2.fromScale(math.clamp((r.xpNow % per) / per, 0.02, 1), 1) })
	y += 26
	if r.tierAfter > r.tierBefore then
		Ui.text({ Text = "TIER UP!  " .. r.tierBefore .. " > " .. r.tierAfter .. "   new rewards to claim", Font = Ui.BOLD, TextSize = 16, TextColor3 = Ui.GOLD, Position = UDim2.fromOffset(24, y), Size = UDim2.new(1, -48, 0, 24), ZIndex = 53, Parent = rew })
		y += 28
	end
	for _, f in r.finished do
		Ui.text({ Text = "✓ " .. f, Font = Ui.SEMI, TextSize = 14, TextColor3 = Ui.GREEN, Position = UDim2.fromOffset(24, y), Size = UDim2.new(1, -48, 0, 20), ZIndex = 53, Parent = rew })
		y += 22
	end
	if r.mastery then -- FIGHTER MASTERY
		local name = FIGHTERS[r.mastery.fighter] and string.upper(FIGHTERS[r.mastery.fighter].name) or ""
		Ui.text({ Text = string.format("%s MASTERY %d  +%d", name, r.mastery.level, r.mastery.xp), Font = Ui.BOLD, TextSize = 14, TextColor3 = Color3.fromRGB(150, 220, 255), Position = UDim2.fromOffset(24, y), Size = UDim2.new(1, -48, 0, 20), ZIndex = 53, Parent = rew })
		y += 22
		for _, u in r.mastery.up or {} do
			Ui.text({ Text = "★ " .. u, Font = Ui.BOLD, TextSize = 14, TextColor3 = Ui.GOLD, Position = UDim2.fromOffset(24, y), Size = UDim2.new(1, -48, 0, 20), ZIndex = 53, Parent = rew })
			y += 22
		end
	end
	-- buttons
	local row = Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -14), Size = UDim2.fromOffset(600, 64), BackgroundTransparency = 1, ZIndex = 53, Parent = p })
	Ui.new("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, HorizontalAlignment = Enum.HorizontalAlignment.Center, Padding = UDim.new(0, 16), Parent = row })
	Ui.button({ Text = "PLAY AGAIN", Color = Ui.GREEN, Size = UDim2.fromOffset(240, 60), TextSize = 22, ZIndex = 54, LayoutOrder = 1, Parent = row }, function()
		request("again")
	end)
	local lobbyBtn, lobbyLabel = Ui.button({ Text = "LOBBY", Color = Ui.PANEL2, Size = UDim2.fromOffset(240, 60), TextSize = 22, ZIndex = 54, LayoutOrder = 2, Parent = row }, function()
		request("lobby")
	end)
	local _ = lobbyBtn
	local left = r.seconds
	task.spawn(function()
		while left > 0 and lobbyLabel.Parent do
			lobbyLabel.Text = "LOBBY (" .. left .. ")"
			task.wait(1)
			left -= 1
		end
	end)
	local _2 = roster
end

--------------------------------------------------------------------------- toasts (bottom left)
local BADGE_NAMES = {
	FIRST_BLOOD = { "FIRST WIN", "Win your first match" }, FIRST_KO = { "FIRST KO", "Knock someone out" },
	LIMIT_BREAK = { "LIMIT BREAK", "Use your Limit" }, CENTURION = { "CENTURION", "100 KOs" },
	FLAWLESS = { "FLAWLESS", "Win without losing a stock" }, TIER_10 = { "RISING", "Reach pass tier 10" },
	BOSS_COLOSSUS = { "GEARS STOPPED", "Beat THE CLOCKWORK COLOSSUS" }, BOSS_KARNAX = { "LAST LAUGH", "Beat KARNAX" },
	BOSS_THORNWARD = { "ROOTS CUT", "Beat THORNWARD" }, BOSS_MACHINE = { "SAFE TO TURN OFF", "Beat BEIGE.EXE" }, BOSS_HOPPLE = { "THANKS FOR PLAYING", "Beat HOPPLE" }, BOSS_STAREATER = { "SOMEWHERE IN THE STARS", "Beat VESPERION" }, BOSS_KAGARI = { "THE ROOF'S YOURS", "Beat KAGARI" }, BOSS_WIPERWARE = { "YOUR SYSTEM IS CLEAN", "Beat WIPERWARE" }, NIGHTMARE = { "NIGHTMARE", "Beat a boss on NIGHTMARE" },
	DAILY_BREACH = { "BREACH WALKER", "Clear a DAILY BREACH" }, STORY_DONE = { "DAWN", "Finish STORY MODE" },
	STREAK_7 = { "LOYAL", "Log in 7 days in a row" }, CLASSIC_CLEAR = { "CHAMPION", "Clear CLASSIC MODE" }, MASTERY_10 = { "MASTERED", "Mastery 10 with a fighter" },
	PARTY_WIN = { "SQUAD UP", "Win with your party" },
	SECRET_UNDERCITY = { "BENEATH IT ALL", "Find THE UNDERCITY" }, FIRST_TRADE = { "DEAL!", "Finish a trade" },
	SECRET_BACKROOMS = { "NOCLIP", "Slip into THE BACKROOMS" },
}
function Screens.toast(t)
	local title, sub, color = "", "", Ui.PANEL2
	if t.kind == "badge" then
		local b = BADGE_NAMES[t.key] or { t.key, "" }
		title, sub, color = b[1], "You earned a badge!  -  " .. b[2], Color3.fromRGB(255, 90, 90)
		if sfx then sfx("badge") end
	elseif t.kind == "queue" then
		local name = t.pad
		for _, pad in Config.PADS do
			if pad.id == t.pad then name = pad.name end
		end
		title, sub, color = "IN QUEUE: " .. name, "Stay on the pad - the match starts soon", Ui.BLUE
		if sfx then sfx("queue") end
	elseif t.kind == "reward" then
		title, sub, color = t.text, "", Ui.GOLD
	elseif t.kind == "unlock" then
		title, sub, color = t.text or "", "", Color3.fromRGB(150, 220, 255)
		if sfx then sfx("badge") end
	elseif t.kind == "bought" then
		title, sub, color = "THANK YOU!", t.key .. " unlocked", Ui.GOLD
	elseif t.kind == "tier" then
		title, sub, color = "TIER UP!  TIER " .. t.tier, "New battle pass rewards to claim", Ui.GOLD
	else
		title, sub, color = t.text or "", "", Ui.RED
		if sfx then sfx("error") end
	end
	local f = Ui.panel({ AnchorPoint = Vector2.new(0, 1), Position = UDim2.new(0, -420, 1, -20 - #toastList * 92), Size = UDim2.fromOffset(400, 80), Color = Color3.fromRGB(30, 30, 36), BackgroundTransparency = 0.05, ZIndex = 80, Parent = gui })
	Ui.new("Frame", { Size = UDim2.fromOffset(58, 58), Position = UDim2.fromOffset(11, 11), BackgroundColor3 = color, ZIndex = 81, Parent = f }, { Ui.new("UICorner", { CornerRadius = UDim.new(0.5, 0) }), Ui.stroke(Ui.WHITE, 3) })
	Ui.text({ Text = title, Font = Ui.BOLD, TextSize = 19, Position = UDim2.fromOffset(82, 12), Size = UDim2.new(1, -90, 0, 26), TextTruncate = Enum.TextTruncate.AtEnd, ZIndex = 81, Parent = f })
	Ui.text({ Text = sub, Font = Ui.SEMI, TextSize = 13, TextColor3 = Ui.DIM, Position = UDim2.fromOffset(82, 40), Size = UDim2.new(1, -90, 0, 24), TextTruncate = Enum.TextTruncate.AtEnd, ZIndex = 81, Parent = f })
	local entry = { f = f }
	table.insert(toastList, entry)
	Ui.tween(f, 0.3, { Position = UDim2.new(0, 20, 1, -20 - (#toastList - 1) * 92) }, Enum.EasingStyle.Back)
	task.delay(3.6, function()
		Ui.tween(f, 0.25, { Position = UDim2.new(0, -420, f.Position.Y.Scale, f.Position.Y.Offset) })
		task.delay(0.3, function()
			f:Destroy()
			local i = table.find(toastList, entry)
			if i then table.remove(toastList, i) end
		end)
	end)
end

--------------------------------------------------------------------------- setup
function Screens.init(screenGui, requestFn, profileFn, sfxFn)
	gui, request, getProfile, sfx = screenGui, requestFn, profileFn, sfxFn
end
function Screens.refresh()
	-- redraw the open menu with the new profile
	if open == "locker" then Screens.locker()
	elseif open == "pass" then Screens.pass()
	elseif open == "challenges" then Screens.challenges()
	elseif open == "shop" then Screens.shop()
	elseif open == "lost" then Screens.lostStall()
	elseif open == "wick" then Screens.wickShop() end
end

return Screens
