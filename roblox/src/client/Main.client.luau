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
local StoryScreen = require(script.Parent.StoryScreen)
local BossMenu = require(script.Parent.BossMenu)
local BossView = require(script.Parent.BossView)
local SocialUi = require(script.Parent.SocialUi)
local ClassicScreen = require(script.Parent.ClassicScreen)
local TradeUi = require(script.Parent.TradeUi)
local BackroomsView = require(script.Parent.BackroomsView)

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
	-- the bosses
	whoosh = { "rbxasset://sounds/Rocket whoosh 01.wav", 0.5, 1.1 }, clang = { "rbxasset://sounds/unsheath.wav", 0.55, 0.8 },
	ding = { "rbxasset://sounds/electronicpingshort.wav", 0.55, 1.8 }, laugh = { "rbxasset://sounds/swordlunge.wav", 0.4, 0.45 },
	roar = { "rbxasset://sounds/Launching rocket.wav", 0.7, 0.5 },
	-- items and stage hazards (Roblox's built-in sounds standing in for the web game's)
	item = { "rbxasset://sounds/electronicpingshort.wav", 0.5, 1.6 }, limitready = { "rbxasset://sounds/electronicpingshort.wav", 0.55, 2 },
	warn = { "rbxasset://sounds/clickfast.wav", 0.5, 0.7 }, thunder = { "rbxasset://sounds/Rocket shot.wav", 0.9, 0.45 },
	geyser = { "rbxasset://sounds/Rocket whoosh 01.wav", 0.6, 0.7 }, rumble = { "rbxasset://sounds/Launching rocket.wav", 0.5, 0.4 },
	flame = { "rbxasset://sounds/Rocket whoosh 01.wav", 0.35, 0.55 }, laser = { "rbxasset://sounds/electronicpingshort.wav", 0.5, 0.5 },
	bats = { "rbxasset://sounds/swordlunge.wav", 0.3, 1.9 }, glitch = { "rbxasset://sounds/clickfast.wav", 0.5, 0.5 },
	slam = { "rbxasset://sounds/Rocket shot.wav", 0.8, 0.5 }, saw = { "rbxasset://sounds/swordslash.wav", 0.5, 0.6 },
	shot = { "rbxasset://sounds/Rocket shot.wav", 0.6, 1.3 }, phone = { "rbxasset://sounds/electronicpingshort.wav", 0.5, 1.2 },
	-- the bosses' (BEIGE.EXE, HOPPLE...)
	buzz = { "rbxasset://sounds/clickfast.wav", 0.6, 0.35 }, airhorn = { "rbxasset://sounds/Launching rocket.wav", 0.5, 1.4 },
	popup = { "rbxasset://sounds/electronicpingshort.wav", 0.5, 1.2 }, scream = { "rbxasset://sounds/swordlunge.wav", 0.8, 0.35 },
	glass = { "rbxasset://sounds/unsheath.wav", 0.5, 1.9 },
	shing = { "rbxasset://sounds/unsheath.wav", 0.6, 1.4 }, slash = { "rbxasset://sounds/swordslash.wav", 0.6, 0.85 },
	shuriken = { "rbxasset://sounds/swordlunge.wav", 0.45, 1.6 },
	servo = { "rbxasset://sounds/electronicpingshort.wav", 0.35, 0.5 }, dialup = { "rbxasset://sounds/electronicpingshort.wav", 0.4, 1.7 },
	clocktick = { "rbxasset://sounds/clickfast.wav", 0.6, 0.8 },
	coin = { "rbxasset://sounds/electronicpingshort.wav", 0.5, 1.6 }, -- (THE BACKROOMS' almond water, mementos)
	alarm = { "rbxasset://sounds/electronicpingshort.wav", 0.7, 0.4 }, bell = { "rbxasset://sounds/electronicpingshort.wav", 0.6, 2.2 },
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
BackroomsView.init(Renderer, Hud, sfx)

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
	elseif which == "shop" then Screens.shop()
	elseif which == "party" then SocialUi.openParty() end
end)
Screens.init(gui, request, function() return profile end, sfx)
StoryScreen.init(gui, request, sfx, Screens.stagePicture)
BossMenu.init(gui, request, sfx)
SocialUi.init(gui, request, function() return profile end, sfx)
ClassicScreen.init(gui, request, sfx)
TradeUi.init(gui, request, function() return profile end, sfx)
Input.buildTouch(gui)
Input.disableDefaultControls()

-- a loading curtain until the first picture arrives
local curtain = Ui.new("Frame", { Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.fromRGB(12, 8, 24), ZIndex = 200, Parent = gui })
Ui.text({ Text = "OPERATION REBIRTH", Font = Ui.PIXEL, TextSize = 54, TextColor3 = Ui.GOLD, AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.45), Size = UDim2.fromOffset(900, 80), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 201, Stroke = 4, Parent = curtain })
local loadingText = Ui.text({ Text = "LOADING...", Font = Ui.SEMI, TextSize = 18, TextColor3 = Ui.DIM, AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.56), Size = UDim2.fromOffset(600, 30), TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 201, Parent = curtain })
if next(require(script.Parent.Sprites).assets) == nil then
	loadingText.Text = "LOADING...  (the art hasn't been uploaded yet: run the REBIRTH plugin's UPLOAD ART)"
end

---------------------------------------------------------------------------- the city's menu spots: walk up, press E (or tap)
local SPOT_VERB = { locker = "OPEN THE LOCKER", shop = "OPEN THE SHOP", pass = "OPEN THE BATTLE PASS", challenges = "SEE CHALLENGES",
	hall = "HALL OF CHAMPIONS", training = "WARP TO VS CPU", story = "STEP INTO THE RIFT  -  STORY", boss = "ENTER THE BREACH  -  BOSS FIGHTS", classic = "CLASSIC MODE",
	trade = "TRADE WITH SOMEONE", lost = "BROWSE $@L'S STALL", surface = "CLIMB BACK UP",
	hum = "TALK TO HUM", wick = "BROWSE OLD WICK'S WARDROBE", wakeup = "WAKE UP",
	wanderer = "TALK TO THE WANDERER", reddoor = "OPEN THE RED DOOR", frontdesk = "RING THE BELL" }
local spotNow = nil
--- Opens what a menu spot is for.
local function useSpot(spot)
	if not spot or Screens.isOpen() or BossMenu.isOpen() or TradeUi.isOpen() then return end
	sfx("menu")
	if spot.id == "locker" then Screens.locker()
	elseif spot.id == "shop" then Screens.shop()
	elseif spot.id == "pass" then Screens.pass()
	elseif spot.id == "challenges" then Screens.challenges()
	elseif spot.id == "hall" then Screens.hall()
	elseif spot.id == "training" then request("train")
	elseif spot.id == "story" then task.spawn(request, "storyOpen")
	elseif spot.id == "boss" then task.spawn(BossMenu.open)
	elseif spot.id == "classic" then task.spawn(request, "classicOpen")
	elseif spot.id == "trade" then TradeUi.openPost()
	elseif spot.id == "lost" then Screens.lostStall()
	elseif spot.id == "surface" then
		task.spawn(request, "surface")
		sfx("whoosh")
	elseif spot.id == "hum" then Screens.humTalk()
	elseif spot.id == "wick" then Screens.wickShop()
	elseif spot.id == "wanderer" then Screens.wandererTalk()
	elseif spot.id == "reddoor" then
		task.spawn(request, "reddoor")
		sfx("whoosh")
	elseif spot.id == "frontdesk" then Screens.frontDesk()
	elseif spot.id == "wakeup" then
		task.spawn(request, "wakeup")
		sfx("whoosh")
	end
end
local prompt, promptLabel = Ui.button({ Text = "", Color = Ui.GOLD, TextColor = Ui.INK, AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -66), Size = UDim2.fromOffset(360, 52), Radius = 26, TextSize = 20, ZIndex = 30, Parent = gui }, function()
	useSpot(spotNow)
end)
prompt.Visible = false

local function setScreen(name)
	screen = name
	Hud.mode(name == "match" and "match" or (name == "lobby" and "lobby" or "none"))
	if name ~= "results" and Screens.isOpen() == "results" then Screens.close() end
	if name ~= "story" then StoryScreen.close() end
	if name ~= "classic" then ClassicScreen.close() end
	if name ~= "lobby" then BossMenu.hide() end
	SocialUi.setLobby(name == "lobby")
	TradeUi.setLobby(name == "lobby")
	Input.releaseAll()
end

-- WIPERWARE's voice clip playing now (one at a time)
local wwVoice: Sound? = nil

---------------------------------------------------------------------------- messages from the server
Net.SnapBig.OnClientEvent:Connect(function(s)
	Renderer.pushSnap(s)
end)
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
		elseif e.k == "wwVoice" then -- WIPERWARE speaks one of Mason's clips (if it's uploaded: Config.WIPER_VOICE)
			if wwVoice then
				wwVoice:Stop()
				wwVoice:Destroy()
				wwVoice = nil
			end
			local id = Config.WIPER_VOICE[e.s]
			if id and id ~= 0 then
				wwVoice = Instance.new("Sound")
				wwVoice.SoundId = "rbxassetid://" .. id
				wwVoice.Volume = 0.9
				wwVoice.Parent = SoundService
				wwVoice:Play()
			end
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
		Renderer.setRoster(roster, you, inLobby, data.stage)
	elseif kind == "screen" then
		setScreen(data.name)
		if data.name == "match" then
			Screens.close()
			sfx("go")
			if data.story then StoryScreen.matchBanner(data.story) end
			-- (a boss with its own entrance - WIPERWARE - shows its card when the entrance ends: a bossCard event)
			if data.boss and not BossView.hasIntro(data.boss.id) then BossView.card(data.boss.id, data.boss.tier) end
		elseif data.name == "story" then
			Screens.close()
			StoryScreen.open(data.save, data.after)
		elseif data.name == "classic" then
			Screens.close()
			ClassicScreen.open(data.classic)
		end
	elseif kind == "storyResult" then
		StoryScreen.result(data)
	elseif kind == "bossRooms" then
		BossMenu.rooms(data)
	elseif kind == "classicResult" then
		ClassicScreen.result(data)
	elseif kind == "bossResult" then
		BossMenu.result(data)
	elseif kind == "results" then
		setScreen("results")
		task.delay(1.2, function() Screens.results(data, roster) end)
	elseif kind == "toast" then
		Screens.toast(data)
	elseif kind == "queues" then
		Renderer.setQueues(data)
	elseif kind == "vote" then
		Screens.vote(data)
	elseif kind == "voteTally" then
		Screens.voteTally(data)
	elseif kind == "voteResult" then
		Screens.voteResult(data)
	elseif kind == "party" then
		SocialUi.party(data)
	elseif kind == "partyInvite" then
		SocialUi.invite(data)
	elseif kind == "daily" then
		task.delay(1, SocialUi.daily, data)
	elseif kind == "tradeRequest" then
		TradeUi.request(data)
	elseif kind == "trade" then
		Screens.close()
		TradeUi.update(data)
	elseif kind == "tradeDone" then
		TradeUi.done(data)
	elseif kind == "tradeClosed" then
		TradeUi.closed(data)
	elseif kind == "br" then -- THE BACKROOMS (rifts, almond water, mementos, the SHIFT)
		BackroomsView.set(data)
	elseif kind == "secret" then -- THE UNDERCITY: the grate giving way, then the fall in
		if data.phase == "rumble" then
			sfx("rumble")
			Hud.big("...", Ui.DIM, 0.8)
		elseif data.phase == "hum" then -- halfway through standing still under the light
			sfx("rumble")
			Hud.big("bzzzzz...", Color3.fromRGB(255, 240, 150), 1.2, 56)
		elseif data.phase == "noclip" then
			sfx("glitch")
			Hud.big(data.first and "YOU NOCLIPPED OUT OF REALITY" or "LEVEL 0", Color3.fromRGB(226, 206, 122), 2.5, data.first and 36 or 64)
		elseif data.phase == "in" then
			sfx("glitch")
			sfx("whoosh")
			Hud.big(data.first and "YOU FOUND THE UNDERCITY" or "THE UNDERCITY", Color3.fromRGB(138, 240, 255), 2.5, data.first and 40 or 64)
		end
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
	if key == Enum.KeyCode.P and RunService:IsStudio() and screen == "match" then task.spawn(request, "testLimit") end
	if (key == Enum.KeyCode.E or key == Enum.KeyCode.ButtonY) and screen == "lobby" and spotNow then useSpot(spotNow) end
	-- the EMOTE WHEEL (in the city and in matches)
	if (key == Enum.KeyCode.G or key == Enum.KeyCode.ButtonL3) and (screen == "lobby" or screen == "match") and (Screens.isOpen() == nil or SocialUi.wheelOpen()) then SocialUi.toggleWheel() end
end

---------------------------------------------------------------------------- every frame
-- the music of the part of the city you're in (Config.MUSIC: THE UNDERCITY's liminal theme, LEVEL 0's hum...),
-- faded in and out; nothing plays for a part whose id isn't set yet
local zoneMusic = Instance.new("Sound")
zoneMusic.Name = "ZoneMusic"
zoneMusic.Looped = true
zoneMusic.Volume = 0
zoneMusic.Parent = SoundService
local zoneMusicFor = nil
--- Picks the zone's track when you move between zones (or leave the city) and eases the volume toward it.
local function updateZoneMusic(dt)
	local zone = screen == "lobby" and (Renderer.zoneId or "city") or nil
	if zone and Config.ZONE_MUSIC[zone] then zone = Config.ZONE_MUSIC[zone] end -- (each BACKROOMS level has its own theme)
	local id = zone and (Config.MUSIC or {})[zone] or 0
	if zone ~= zoneMusicFor then
		zoneMusicFor = zone
		if id ~= 0 then
			zoneMusic.SoundId = "rbxassetid://" .. tostring(id)
			zoneMusic.TimePosition = 0
			zoneMusic:Play()
		end
	end
	local want = (id ~= 0) and 0.5 or 0
	zoneMusic.Volume += (want - zoneMusic.Volume) * math.min(1, dt * 2)
	if want == 0 and zoneMusic.Volume < 0.01 and zoneMusic.IsPlaying then zoneMusic:Stop() end
end

RunService.RenderStepped:Connect(function(dt)
	updateZoneMusic(dt)
	local menu = Screens.isOpen()
	Input.enabled = (screen == "lobby" or screen == "match") and (menu == nil) and not SocialUi.partyOpen() and not TradeUi.isOpen()
	Input.showTouch(Input.enabled)
	SocialUi.showTouch(Input.enabled and Input.touchUi ~= nil and Input.touchUi.Visible)
	Input.send(Net.Input)
	Renderer.update(dt)
	local s = Renderer.latest()
	-- a menu spot under you: show the prompt
	spotNow = (screen == "lobby") and Renderer.spotAt(s) or nil
	Renderer.spotHere = spotNow
	prompt.Visible = spotNow ~= nil and menu == nil and not TradeUi.isOpen()
	if spotNow then
		local verb = SPOT_VERB[spotNow.id] or spotNow.name
		promptLabel.Text = (Input.touchUi and "TAP:  " or "E  -  ") .. verb
	end
	if s then
		Hud.update(s, roster, you)
		-- glow the touch Limit button when yours is full
		for _, fe in s.fs do
			if fe[1] == you then
				Input.setLimitReady(fe[11] >= Config.LIMIT_MAX)
				Input.facing = fe[4]
			end
		end
	end
	Screens.step(dt)
	StoryScreen.step(dt)
	if debugLabel.Visible then
		debugLabel.Text = string.format("screen %s  menu %s  you %d\n%s  last key %s", screen, tostring(menu), you, Input.lastSent or "", Input.lastKey or "-")
	end
end)
