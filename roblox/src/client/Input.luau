-- Keyboard, gamepad and touch -> the stick and buttons the server's fighter reads, sent every frame.
-- Keyboard is the web game's: WASD / arrows move (W and Up also jump), Space jump, J attack, K special,
-- L shield, I grab, O Limit, 1 taunt. Gamepad: A jump, X attack, B special, RB / RT shield, LB grab, Y Limit,
-- right stick click taunt. Phones get an on-screen thumbstick and big thumb buttons.

local UserInputService = game:GetService("UserInputService")
local ContextActionService = game:GetService("ContextActionService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Rebirth")
local Controller = require(Shared.Sim.Controller)
local Ui = require(script.Parent.Ui)

local Input = {}
local BIT = Controller.BIT
local held = {} -- [button] = number of sources holding it
local presses = 0
local stick = { x = 0, y = 0 }
local keysDown = {}
local touchStick = { id = nil, x = 0, y = 0 }
-- Studio testing only: F6 / F7 / F8 = side / up / down special in one key (the test tools can press one key at a time)
local inject = { x = 0, y = 0, frames = 0 }
local TEST_KEYS = { [Enum.KeyCode.F6] = { 1, 0 }, [Enum.KeyCode.F7] = { 0, -1 }, [Enum.KeyCode.F8] = { 0, 1 } }
Input.facing = 1
Input.enabled = true
Input.touchUi = nil
Input.limitReady = false

local KEYMAP = {
	[Enum.KeyCode.Space] = "jump", [Enum.KeyCode.W] = "jump", [Enum.KeyCode.Up] = "jump",
	[Enum.KeyCode.J] = "attack", [Enum.KeyCode.Z] = "attack",
	[Enum.KeyCode.K] = "special", [Enum.KeyCode.X] = "special",
	[Enum.KeyCode.L] = "shield", [Enum.KeyCode.C] = "shield", [Enum.KeyCode.LeftShift] = "shield",
	[Enum.KeyCode.I] = "grab", [Enum.KeyCode.V] = "grab",
	[Enum.KeyCode.O] = "limit", [Enum.KeyCode.E] = "limit",
	[Enum.KeyCode.One] = "taunt", [Enum.KeyCode.T] = "taunt",
	[Enum.KeyCode.ButtonA] = "jump", [Enum.KeyCode.ButtonX] = "attack", [Enum.KeyCode.ButtonB] = "special",
	[Enum.KeyCode.ButtonR1] = "shield", [Enum.KeyCode.ButtonR2] = "shield", [Enum.KeyCode.ButtonL1] = "grab",
	[Enum.KeyCode.ButtonY] = "limit", [Enum.KeyCode.ButtonR3] = "taunt",
}
local MOVEKEYS = {
	[Enum.KeyCode.A] = { -1, 0 }, [Enum.KeyCode.Left] = { -1, 0 }, [Enum.KeyCode.D] = { 1, 0 }, [Enum.KeyCode.Right] = { 1, 0 },
	[Enum.KeyCode.W] = { 0, -1 }, [Enum.KeyCode.Up] = { 0, -1 }, [Enum.KeyCode.S] = { 0, 1 }, [Enum.KeyCode.Down] = { 0, 1 },
	[Enum.KeyCode.DPadLeft] = { -1, 0 }, [Enum.KeyCode.DPadRight] = { 1, 0 }, [Enum.KeyCode.DPadUp] = { 0, -1 }, [Enum.KeyCode.DPadDown] = { 0, 1 },
}

local function press(b)
	held[b] = (held[b] or 0) + 1
	presses = bit32.bor(presses, BIT[b])
end
local function release(b)
	held[b] = math.max(0, (held[b] or 0) - 1)
end
Input.press, Input.release = press, release

local function typing()
	return UserInputService:GetFocusedTextBox() ~= nil
end

UserInputService.InputBegan:Connect(function(io, processed)
	if typing() then return end
	if io.UserInputType == Enum.UserInputType.Keyboard or io.UserInputType.Name:match("Gamepad") then
		if MOVEKEYS[io.KeyCode] then keysDown[io.KeyCode] = true end
		-- (Roblox's own movement controls mark WASD / Space as "processed"; the game has no 3D character, so only a
		-- focused text box should stop a key here - typing() above)
		local b = KEYMAP[io.KeyCode]
		if b and Input.enabled then press(b) end
		local tk = TEST_KEYS[io.KeyCode]
		if tk and Input.enabled and game:GetService("RunService"):IsStudio() then
			inject.x, inject.y, inject.frames = tk[1] * Input.facing, tk[2], 4
			press("special")
			task.delay(0.05, function() release("special") end)
		end
		Input.lastKey = io.KeyCode.Name
		if Input.onKey then Input.onKey(io.KeyCode) end
	end
end)
UserInputService.InputEnded:Connect(function(io)
	if MOVEKEYS[io.KeyCode] then keysDown[io.KeyCode] = nil end
	local b = KEYMAP[io.KeyCode]
	if b and (held[b] or 0) > 0 then release(b) end
end)

-- the stick: keys + gamepad thumbstick + touch thumbstick
local function readStick()
	local x, y = 0, 0
	for k in keysDown do
		local v = MOVEKEYS[k]
		x += v[1]
		y += v[2]
	end
	for _, pad in { Enum.UserInputType.Gamepad1 } do
		local ok, states = pcall(function() return UserInputService:GetGamepadState(pad) end)
		if ok then
			for _, st in states do
				if st.KeyCode == Enum.KeyCode.Thumbstick1 then
					local p = st.Position
					if math.abs(p.X) > 0.2 or math.abs(p.Y) > 0.2 then
						x += p.X
						y -= p.Y
					end
				end
			end
		end
	end
	if touchStick.id then
		x += touchStick.x
		y += touchStick.y
	end
	if inject.frames > 0 then
		inject.frames -= 1
		x += inject.x
		y += inject.y
	end
	return math.clamp(x, -1, 1), math.clamp(y, -1, 1)
end

-- called every frame: sends the state to the server
function Input.send(remote)
	local x, y = 0, 0
	local mask = 0
	if Input.enabled then
		x, y = readStick()
		for b, n in held do
			if n > 0 then mask = bit32.bor(mask, BIT[b]) end
		end
	end
	remote:FireServer(x, y, mask, Input.enabled and presses or 0)
	Input.lastSent = string.format("x %.1f y %.1f held %d presses %d %s", x, y, mask, presses, Input.enabled and "on" or "OFF")
	presses = 0
end

function Input.releaseAll()
	held = {}
	keysDown = {}
	touchStick.id = nil
	touchStick.x, touchStick.y = 0, 0
end

--------------------------------------------------------------------------- touch controls
function Input.buildTouch(gui)
	if not UserInputService.TouchEnabled then return end
	local root = Ui.new("Frame", { Name = "Touch", Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, ZIndex = 40, Parent = gui })
	Input.touchUi = root
	-- thumbstick: anywhere on the left 40% of the screen
	local zone = Ui.new("Frame", { Size = UDim2.fromScale(0.42, 0.75), Position = UDim2.fromScale(0, 0.25), BackgroundTransparency = 1, ZIndex = 40, Active = true, Parent = root })
	local base = Ui.new("Frame", { Size = UDim2.fromOffset(170, 170), AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.new(0, 130, 1, -150), BackgroundColor3 = Color3.new(1, 1, 1), BackgroundTransparency = 0.82, ZIndex = 41, Parent = root }, {
		Ui.new("UICorner", { CornerRadius = UDim.new(0.5, 0) }), Ui.stroke(Color3.new(1, 1, 1), 3, 0.4),
	})
	local knob = Ui.new("Frame", { Size = UDim2.fromOffset(76, 76), AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), BackgroundColor3 = Color3.new(1, 1, 1), BackgroundTransparency = 0.45, ZIndex = 42, Parent = base }, {
		Ui.new("UICorner", { CornerRadius = UDim.new(0.5, 0) }),
	})
	local origin = nil
	zone.InputBegan:Connect(function(io)
		if io.UserInputType ~= Enum.UserInputType.Touch or touchStick.id then return end
		touchStick.id = io
		origin = Vector2.new(io.Position.X, io.Position.Y)
		base.Position = UDim2.fromOffset(origin.X, origin.Y)
	end)
	UserInputService.TouchMoved:Connect(function(io)
		if io ~= touchStick.id or not origin then return end
		local d = Vector2.new(io.Position.X, io.Position.Y) - origin
		local r = 70
		local m = d.Magnitude
		if m > r then d = d / m * r end
		knob.Position = UDim2.new(0.5, d.X, 0.5, d.Y)
		touchStick.x, touchStick.y = d.X / r, d.Y / r
	end)
	UserInputService.TouchEnded:Connect(function(io)
		if io ~= touchStick.id then return end
		touchStick.id = nil
		touchStick.x, touchStick.y = 0, 0
		knob.Position = UDim2.fromScale(0.5, 0.5)
		base.Position = UDim2.new(0, 130, 1, -150)
	end)
	-- the buttons (big ones under the thumb)
	local function btn(name, b, pos, r, color)
		local f = Ui.new("TextButton", { Text = "", AutoButtonColor = false, Size = UDim2.fromOffset(r * 2, r * 2), AnchorPoint = Vector2.new(0.5, 0.5), Position = pos, BackgroundColor3 = color, BackgroundTransparency = 0.3, ZIndex = 41, Parent = root }, {
			Ui.new("UICorner", { CornerRadius = UDim.new(0.5, 0) }), Ui.stroke(Color3.new(1, 1, 1), 3, 0.35),
		})
		Ui.text({ Text = name, Font = Ui.BOLD, TextSize = math.floor(r * 0.36), TextXAlignment = Enum.TextXAlignment.Center, Size = UDim2.fromScale(1, 1), ZIndex = 42, Stroke = 2, Parent = f })
		f.InputBegan:Connect(function(io)
			if io.UserInputType == Enum.UserInputType.Touch then
				press(b)
				f.BackgroundTransparency = 0.05
			end
		end)
		f.InputEnded:Connect(function(io)
			if io.UserInputType == Enum.UserInputType.Touch then
				release(b)
				f.BackgroundTransparency = 0.3
			end
		end)
		return f
	end
	btn("ATTACK", "attack", UDim2.new(1, -120, 1, -120), 58, Color3.fromRGB(230, 70, 70))
	btn("SPECIAL", "special", UDim2.new(1, -250, 1, -70), 44, Color3.fromRGB(90, 120, 255))
	btn("JUMP", "jump", UDim2.new(1, -60, 1, -250), 42, Color3.fromRGB(80, 200, 120))
	btn("SHIELD", "shield", UDim2.new(1, -235, 1, -175), 34, Color3.fromRGB(120, 120, 140))
	btn("GRAB", "grab", UDim2.new(1, -160, 1, -235), 30, Color3.fromRGB(120, 120, 140))
	local lim = btn("LIMIT", "limit", UDim2.new(1, -70, 0, 190), 38, Color3.fromRGB(255, 190, 40))
	btn("TAUNT", "taunt", UDim2.new(1, -170, 0, 190), 26, Color3.fromRGB(150, 110, 200))
	Input.limitButton = lim
	local ring = Ui.stroke(Color3.fromRGB(255, 240, 160), 6, 1)
	ring.Parent = lim
	Input.limitRing = ring
end

-- glow the Limit button when it's ready
function Input.setLimitReady(on)
	if Input.limitRing then Input.limitRing.Transparency = on and (0.1 + 0.3 * math.sin(os.clock() * 8)) or 1 end
end
function Input.showTouch(on)
	if Input.touchUi then Input.touchUi.Visible = on end
end

-- stops Roblox's own movement controls (the game has no 3D character)
function Input.disableDefaultControls()
	task.spawn(function()
		local ok, PlayerModule = pcall(function()
			local ps = game:GetService("Players").LocalPlayer:WaitForChild("PlayerScripts")
			local pm = ps:WaitForChild("PlayerModule", 15)
			return pm and require(pm)
		end)
		if ok and PlayerModule then
			pcall(function() PlayerModule:GetControls():Disable() end)
		end
	end)
	ContextActionService:UnbindAction("jumpAction")
end

return Input
