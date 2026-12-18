-- Small builders for the game's look ("bold arcade", like the web game's menus): dark glassy panels with gold
-- trim, slanted buttons, pixel lettering for numbers and titles.

local TweenService = game:GetService("TweenService")

local Ui = {}

Ui.GOLD = Color3.fromRGB(255, 205, 60)
Ui.INK = Color3.fromRGB(20, 14, 30)
Ui.PANEL = Color3.fromRGB(22, 19, 36)
Ui.PANEL2 = Color3.fromRGB(36, 32, 54)
Ui.WHITE = Color3.new(1, 1, 1)
Ui.DIM = Color3.fromRGB(190, 190, 210)
Ui.GREEN = Color3.fromRGB(80, 200, 120)
Ui.BLUE = Color3.fromRGB(90, 120, 255)
Ui.RED = Color3.fromRGB(255, 90, 90)
Ui.PIXEL = Enum.Font.Arcade
Ui.BOLD = Enum.Font.GothamBlack
Ui.SEMI = Enum.Font.GothamBold
Ui.BODY = Enum.Font.GothamMedium

-- Instance.new with properties and children in one go
function Ui.new(class: string, props, children)
	local o = Instance.new(class)
	local parent = nil
	for k, v in props or {} do
		if k == "Parent" then parent = v else o[k] = v end
	end
	for _, c in children or {} do
		c.Parent = o
	end
	if parent then o.Parent = parent end
	return o
end

function Ui.corner(r)
	return Ui.new("UICorner", { CornerRadius = typeof(r) == "UDim" and r or UDim.new(0, r or 12) })
end
function Ui.stroke(color, thick, transp)
	return Ui.new("UIStroke", { Color = color or Ui.WHITE, Thickness = thick or 2, Transparency = transp or 0, ApplyStrokeMode = Enum.ApplyStrokeMode.Border })
end
function Ui.pad(px)
	return Ui.new("UIPadding", { PaddingLeft = UDim.new(0, px), PaddingRight = UDim.new(0, px), PaddingTop = UDim.new(0, px), PaddingBottom = UDim.new(0, px) })
end
function Ui.gradient(c1, c2, rot)
	return Ui.new("UIGradient", { Color = ColorSequence.new(c1, c2), Rotation = rot or 90 })
end

-- a rounded dark panel
function Ui.panel(props, children)
	props = props or {}
	local color = props.Color or Ui.PANEL
	props.Color = nil
	local trim = props.Trim
	props.Trim = nil
	local radius = props.Radius
	props.Radius = nil
	local p = Ui.new("Frame", props)
	p.BackgroundColor3 = color
	if props.BackgroundTransparency == nil then p.BackgroundTransparency = 0.08 end
	p.BorderSizePixel = 0
	Ui.corner(radius or 14).Parent = p
	if trim then Ui.stroke(trim, 2).Parent = p end
	for _, c in children or {} do
		c.Parent = p
	end
	return p
end

-- text: font defaults to the bold UI font; px = true uses the pixel font
function Ui.text(props)
	local t = Instance.new("TextLabel")
	t.BackgroundTransparency = 1
	t.TextColor3 = Ui.WHITE
	t.Font = Ui.SEMI
	t.TextSize = 16
	t.TextXAlignment = Enum.TextXAlignment.Left
	t.TextYAlignment = Enum.TextYAlignment.Center
	for k, v in props do
		if k == "Stroke" then
			Ui.new("UIStroke", { Color = Color3.new(0, 0, 0), Thickness = v, ApplyStrokeMode = Enum.ApplyStrokeMode.Contextual }).Parent = t
		elseif k ~= "Parent" then
			t[k] = v
		end
	end
	t.Parent = props.Parent
	return t
end

-- A button: a rounded plate with a label that squashes a little when pressed.
function Ui.button(props, onClick)
	local color = props.Color or Ui.BLUE
	local b = Instance.new("TextButton")
	b.AutoButtonColor = false
	b.BackgroundColor3 = color
	b.BorderSizePixel = 0
	b.Text = ""
	b.Size = props.Size or UDim2.fromOffset(160, 48)
	b.Position = props.Position or UDim2.new()
	b.AnchorPoint = props.AnchorPoint or Vector2.zero
	b.ZIndex = props.ZIndex or 20
	b.LayoutOrder = props.LayoutOrder or 0
	Ui.corner(props.Radius or 12).Parent = b
	Ui.stroke(props.Trim or Color3.fromRGB(255, 255, 255), 2, props.Trim and 0 or 0.55).Parent = b
	Ui.new("UIGradient", { Color = ColorSequence.new(Color3.new(1, 1, 1), Color3.fromRGB(200, 200, 210)), Rotation = 90 }).Parent = b
	local label = Ui.text({
		Name = "Label", Text = props.Text or "", Font = props.Font or Ui.BOLD, TextSize = props.TextSize or 18,
		TextColor3 = props.TextColor or Ui.WHITE, Size = UDim2.fromScale(1, props.Sub and 0.62 or 1),
		TextXAlignment = Enum.TextXAlignment.Center, ZIndex = b.ZIndex + 1, Parent = b,
	})
	if not props.NoStroke then Ui.new("UIStroke", { Color = Color3.new(0, 0, 0), Thickness = 2, ApplyStrokeMode = Enum.ApplyStrokeMode.Contextual, Parent = label }) end
	if props.Sub then
		Ui.text({
			Name = "Sub", Text = props.Sub, Font = Ui.SEMI, TextSize = props.SubSize or 12, TextColor3 = props.SubColor or Ui.WHITE,
			Size = UDim2.fromScale(1, 0.38), Position = UDim2.fromScale(0, 0.58), TextXAlignment = Enum.TextXAlignment.Center,
			ZIndex = b.ZIndex + 1, Parent = b,
		})
	end
	local scale = Ui.new("UIScale", { Parent = b })
	b.MouseButton1Down:Connect(function()
		TweenService:Create(scale, TweenInfo.new(0.06), { Scale = 0.94 }):Play()
	end)
	b.MouseButton1Up:Connect(function()
		TweenService:Create(scale, TweenInfo.new(0.12, Enum.EasingStyle.Back), { Scale = 1 }):Play()
	end)
	b.MouseLeave:Connect(function()
		TweenService:Create(scale, TweenInfo.new(0.1), { Scale = 1 }):Play()
	end)
	if onClick then b.Activated:Connect(onClick) end
	if props.Parent then b.Parent = props.Parent end
	return b, label
end

-- a slanted title banner (gold plate with dark pixel lettering)
function Ui.banner(parent, text, pos, size, color)
	local f = Ui.new("Frame", {
		BackgroundColor3 = color or Ui.GOLD, BorderSizePixel = 0, Position = pos, Size = size, Parent = parent, ZIndex = 30,
	})
	Ui.new("UIGradient", { Color = ColorSequence.new(Color3.new(1, 1, 1), Color3.fromRGB(230, 210, 170)), Rotation = 90 }).Parent = f
	f.Rotation = -2
	Ui.text({ Text = text, Font = Ui.PIXEL, TextScaled = true, TextColor3 = Ui.INK, Size = UDim2.fromScale(0.92, 0.7), Position = UDim2.fromScale(0.04, 0.15), ZIndex = 31, Parent = f })
	return f
end

-- a tween shortcut
function Ui.tween(o, t, props, style, dir)
	local tw = TweenService:Create(o, TweenInfo.new(t, style or Enum.EasingStyle.Quad, dir or Enum.EasingDirection.Out), props)
	tw:Play()
	return tw
end

-- formats 12345 as "12,345"
function Ui.num(n)
	local s = tostring(math.floor(n))
	local out = s:reverse():gsub("(%d%d%d)", "%1,"):reverse()
	if out:sub(1, 1) == "," then out = out:sub(2) end
	return out
end

-- "1d 04h" / "6h 12m" / "3m"
function Ui.timeLeft(sec)
	sec = math.max(0, math.floor(sec))
	local d, h, m = sec // 86400, (sec % 86400) // 3600, (sec % 3600) // 60
	if d > 0 then return string.format("%dd %02dh", d, h) end
	if h > 0 then return string.format("%dh %02dm", h, m) end
	return string.format("%dm", m)
end

return Ui
