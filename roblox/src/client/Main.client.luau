-- Operation REBIRTH (Roblox) - the player's side: draws the lobby and matches, the HUD and menus, and sends
-- the controls to the server every frame.

local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local StarterGui = game:GetService("StarterGui")
local SoundService = game:GetService("SoundService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Rebirth")
local Net = Shared:WaitForChild("Net")
local Config = require(Shared.Config)
local Ui = require(script.Parent.Ui)
local Renderer = require(script.Parent.Renderer)
local Hud = require(script.Parent.Hud)
local Screens = require(script.Parent.Screens)
local Input = require(script.Parent.Input)

local player = Players.LocalPlayer
pcall(function()
	StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.Backpack, false)
	StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.Health, false)
end)

---------------------------------------------------------------------------- sounds (Roblox's built-in ones)
local SOUNDS = {
	jump = { "rbxasset://sounds/action_jump.mp3", 0.5, 1 }, djump = { "rbxasset://sounds/action_jump.mp3", 0.45, 1.25 },
	land = { "rbxasset://sounds/action_jump_land.mp3", 0.4, 1 },
	swing = { "rbxasset://sounds/swordslash.wav", 0.4, 1 }, swingQuick = { "rbxasset://sounds/swordslash.wav", 0.35, 1.35 },
	hit = { "rbxasset://sounds/collide.wav", 0.7, 1.1 }, bighit = { "rbxasset://sounds/Rocket shot.wav", 0.7, 0.75 }, hitLight = { "rbxasset://sounds/collide.wav", 0.4, 1.5 },
	ko = { "rbxasset://sounds/Launching rocket.wav", 0.7, 1 }, shield = { "rbxasset://sounds/unsheath.wav", 0.35, 1.5 }, shieldHit = { "rbxasset://sounds/unsheath.wav", 0.45, 1.2 },
	dodge = { "rbxasset://sounds/swordlunge.wav", 0.35, 1.4 }, grab = { "rbxasset://sounds/swordlunge.wav", 0.4, 0.8 }, throw = { "rbxasset://sounds/swordslash.wav", 0.5, 0.8 },
	fireball = { "rbxasset://sounds/Rocket shot.wav", 0.45, 1.5 }, charge = { "rbxasset://sounds/electronicpingshort.wav", 0.25, 0.6 },
	zap = { "rbxasset://sounds/electronicpingshort.wav", 0.4, 1.6 }, orb = { "rbxasset://sounds/electronicpingshort.wav", 0.4, 0.7 },
	curse = { "rbxasset://sounds/swordlunge.wav", 0.5, 0.55 }, boom = { "rbxasset://sounds/Rocket shot.wav", 0.8, 0.6 },
	summon = { "rbxasset://sounds/electronicpingshort.wav", 0.4, 0.5 }, bite = { "rbxasset://sounds/collide.wav", 0.35, 1.8 },
	upb = { "rbxasset://sounds/Rocket whoosh 01.wav", 0.4, 1.2 }, limit = { "rbxasset://sounds/Rocket whoosh 01.wav", 0.7, 0.7 },
	menu = { "rbxasset://sounds/button.wav", 0.5, 1 }, buy = { "rbxasset://sounds/electronicpingshort.wav", 0.5, 1.2 },
	badge = { "rbxasset://sounds/electronicpingshort.wav", 0.6, 0.9 }, queue = { "rbxasset://sounds/button.wav", 0.5, 1.3 },
	error = { "rbxasset://sounds/button.wav", 0.5, 0.6 }, tick = { "rbxasset://sounds/clickfast.wav", 0.4, 1 },
	count = { "rbxasset://sounds/button.wav", 0.6, 0.9 }, go = { "rbxasset://sounds/electronicpingshort.wav", 0.6, 1.4 },
	game = { "rbxasset://sounds/Launching rocket.wav", 0.6, 0.8 }, win = { "rbxasset://sounds/electronicpingshort.wav", 0.6, 1.1 },
	lose = { "rbxasset://sounds/button.wav", 0.5, 0.7 },
}
local soundObjs = {}
local function sfx(name)
	local def = SOUNDS[name]
	if not def then return end
	local s = soundObjs[name]
	if not s then
		s = Instance.new("Sound")
		s.SoundId = def[1]
		s.Volume = def[2]
		s.PlaybackSpeed = def[3]
		s.Parent = SoundService
		soundObjs[name] = s
	end
	SoundService:PlayLocalSound(s)
end

---------------------------------------------------------------------------- the screen
local gui = Instance.new("ScreenGui")
gui.Name = "Rebirth"
gui.IgnoreGuiInset = true
gui.ResetOnSpawn = false
gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
gui.ScreenInsets = Enum.ScreenInsets.None
gui.Parent = player:WaitForChild("PlayerGui")

Renderer.init(gui)

local profile = nil
local roster, you, inLobby = {}, 0, true
local screen = "lobby"

local function request(action, ...)
	local ok, a, b = pcall(function(...)
		return Net.Request:InvokeServer(action, ...)
	end, ...)
	if not ok then return false, "ERROR" end
	return a, b
end

Hud.init(gui, function(which)
	sfx("menu")
	if which == "locker" then Screens.locker()
	elseif which == "pass" then Screens.pass()
	elseif which == "challenges" then Screens.challenges()
	elseif which == "shop" then Screens.shop() end
end)
Screens.init(gui, request, function() return profile end, sfx)
Input.buildTouch(gui)
Input.disableDefaultControls()

-- a loading curtain until the first picture arrives
local curtain = Ui.new("Frame", { Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.fromRGB(12, 8, 24), ZIndex = 200, Parent = gui })
Ui.text({ Text = "OPERATION REBIRTH", Font = Ui.PIXEL, TextSize = 54, TextColor3 = Ui.GOLD, AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.45), Size = UDim2.fromOffset(900, 80), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 201, Stroke = 4, Parent = curtain })
local loadingText = Ui.text({ Text = "LOADING...", Font = Ui.SEMI, TextSize = 18, TextColor3 = Ui.DIM, AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.56), Size = UDim2.fromOffset(600, 30), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 201, Parent = curtain })
if next(require(script.Parent.Sprites).assets) == nil then
	loadingText.Text = "LOADING...  (the art hasn't been uploaded yet: run the REBIRTH plugin's UPLOAD ART)"
end

local function setScreen(name)
	screen = name
	Hud.mode(name == "match" and "match" or (name == "lobby" and "lobby" or "none"))
	if name ~= "results" and Screens.isOpen() == "results" then Screens.close() end
	Input.releaseAll()
end

---------------------------------------------------------------------------- messages from the server
Net.Snap.OnClientEvent:Connect(function(s)
	Renderer.pushSnap(s)
	if curtain and curtain.Parent then
		Ui.tween(curtain, 0.5, { BackgroundTransparency = 1 })
		for _, c in curtain:GetChildren() do
			if c:IsA("TextLabel") then Ui.tween(c, 0.4, { TextTransparency = 1 }) end
		end
		local c = curtain
		curtain = nil
		task.delay(0.6, function() c:Destroy() end)
	end
end)

Net.Events.OnClientEvent:Connect(function(list)
	Renderer.onEvents(list)
	for _, e in list do
		if e.k == "sfx" then
			sfx(e.s)
		elseif e.k == "count" and screen == "match" then
			if e.n > 0 then
				Hud.big(tostring(e.n), Ui.WHITE, 0.6)
				sfx("count")
			else
				Hud.big("GO!", Ui.GOLD, 0.6)
				sfx("go")
			end
		elseif e.k == "limit" then
			Hud.limitCutin(Renderer.rosterEntry(e.slot), e.name)
		elseif e.k == "game" then
			Hud.big("GAME!", Ui.GOLD, 2)
		elseif e.k == "text" and e.center then
			Hud.big(e.s, Ui.RED, 1)
		end
	end
end)

Net.State.OnClientEvent:Connect(function(kind, data)
	if kind == "profile" then
		profile = data
		Hud.setProfile(data)
		Screens.refresh()
	elseif kind == "roster" then
		roster, you, inLobby = data.roster, data.you, data.lobby
		Renderer.setRoster(roster, you, inLobby)
	elseif kind == "screen" then
		setScreen(data.name)
		if data.name == "match" then
			Screens.close()
			sfx("go")
		end
	elseif kind == "results" then
		setScreen("results")
		task.delay(1.2, function() Screens.results(data, roster) end)
	elseif kind == "toast" then
		Screens.toast(data)
	elseif kind == "queues" then
		Renderer.setQueues(data)
	end
end)

task.spawn(function()
	local p = request("profile")
	if type(p) == "table" then
		profile = p
		Hud.setProfile(p)
	end
end)

-- Studio only: F2 shows what the controls are sending (for testing)
local debugLabel = Ui.text({ Text = "", Font = Ui.SEMI, TextSize = 14, TextColor3 = Ui.GOLD, AnchorPoint = Vector2.new(0, 1), Position = UDim2.new(0, 12, 1, -60), Size = UDim2.fromOffset(520, 60), TextXAlignment = Enum.TextXAlignment.Left, ZIndex = 150, Stroke = 2, Visible = false, Parent = gui })
Input.onKey = function(key)
	if key == Enum.KeyCode.F2 and RunService:IsStudio() then debugLabel.Visible = not debugLabel.Visible end
end

---------------------------------------------------------------------------- every frame
RunService.RenderStepped:Connect(function(dt)
	local menu = Screens.isOpen()
	Input.enabled = (screen == "lobby" or screen == "match") and (menu == nil)
	Input.showTouch(Input.enabled)
	Input.send(Net.Input)
	Renderer.update(dt)
	local s = Renderer.latest()
	if s then
		Hud.update(s, roster, you)
		-- glow the touch Limit button when yours is full
		for _, fe in s.fs do
			if fe[1] == you then Input.setLimitReady(fe[11] >= Config.LIMIT_MAX) end
		end
	end
	Screens.step(dt)
	if debugLabel.Visible then
		debugLabel.Text = string.format("screen %s  menu %s  you %d\n%s  last key %s", screen, tostring(menu), you, Input.lastSent or "", Input.lastKey or "-")
	end
end)
