-- STORY MODE's rules inside a match (ported from src/scenes/storyRules.js): a spirit battle's twists, a rescue (a
-- HOLLOW copy of a fighter) or a warden, applied to the fighters and run every tick. The server makes one when it
-- starts a story battle (`Match.story`); Match calls `apply()` once the fighters are in, `tick()` every step and
-- `checkEnd()` in place of its own end check.
--   foes   giant / tiny, metal, atk / def / speed / jump, rage, heal, invisible, limitFull, foeStart, foeStocks, hollow
--   world  gravity, poison, wind, fog, pulse (the lights go out), survive (seconds), start (you start damaged),
--          stamina (here: a fighter is out once their damage reaches it)
--   you    your SUPPORT spirit's perk, and the power gap (a foe stronger than your support hits a little harder)

local Shared = script.Parent.Parent
local Config = require(Shared.Config)

local StoryRules = {}
StoryRules.__index = StoryRules

-- how strong each perk is per tier of the spirit giving it (NOVICE .. LEGEND, then MYTHIC)
local PERK = { atk = { 1.05, 1.08, 1.12, 1.16, 1.22 }, def = { 0.95, 0.92, 0.88, 0.84, 0.78 }, speed = { 1.05, 1.08, 1.12, 1.15, 1.2 },
	jump = { 1.08, 1.12, 1.16, 1.2, 1.26 }, heavy = { 0.94, 0.9, 0.86, 0.82, 0.76 }, regen = { 300, 240, 180, 140, 100 },
	float = { 0.92, 0.88, 0.84, 0.8, 0.74 }, headstart = { 10, 15, 20, 30, 40 }, limit = { 25, 40, 55, 70, 100 }, armor = { 0.96, 0.93, 0.9, 0.87, 0.82 } }
-- THE BELL (rule `pulse`): every `every` ticks the lights go out for `dark` ticks
local PULSE = { every = 540, dark = 200 }
-- sizes for giant / tiny, and how much harder / easier each is to launch
local SIZE = { giant = 1.55, tiny = 0.62, giantKb = 0.72, tinyKb = 1.3, metalKb = 0.62, metalTaken = 0.85, metalGrav = 1.25 }
-- the turning gale: strongest push (px a tick), how long a full turn takes (ticks)
local WIND = { push = 0.9, period = 600 }
-- every how many ticks the poison floor bites (1%) and a healing foe mends (1%)
local EVERY = { poison = 80, heal = 100 }
-- the looks the players' screens give foes: hollow (a rescue / a warden), metal
StoryRules.TINT = { hollow = 0x4a3a7a, metal = 0x9aa4b8 }

--- A story battle's rules for one match. `story` = { rules, power, yourPower, perk, perkTier, label }.
function StoryRules.new(match, story)
	local self = setmetatable({}, StoryRules)
	self.m = match
	self.S = story
	self.R = story.rules or {}
	self.t = 0
	self.won = false
	self.dark = false
	self.surviveLeft = 0
	return self
end

--- A fighter's def with its speeds, jumps and body scaled (each story fighter gets its own copy).
local function scaledDef(def, speed, jump, size)
	local d = table.clone(def)
	for _, k in { "walkSpeed", "runAccel", "airSpeed", "airAccel" } do
		if d[k] then d[k] *= speed end
	end
	for _, k in { "jumpV", "shortHopV", "doubleJumpV" } do
		if d[k] then d[k] *= jump end
	end
	if size ~= 1 then
		d.body = { w = def.body.w * size, h = def.body.h * size }
		d.headTop = def.headTop and def.headTop * size or nil
	end
	return d
end

--- The fighters on the other side.
function StoryRules:foes()
	local out = {}
	for _, f in self.m.fighters do
		if f ~= self.you and not f.storyAlly then table.insert(out, f) end
	end
	return out
end

--- The fighters are in: sort them into sides and give them the rules. `you` = the player's fighter.
function StoryRules:apply(you)
	local R, S = self.R, self.S
	self.you = you
	local gap = math.clamp(((S.power or 0) - (S.yourPower or 0)) / 20000, -0.15, 0.25)
	for _, f in self.m.fighters do
		f.team = (f == you or f.storyAlly) and 1 or 2
		if R.gravity then f.gravK = R.gravity end
	end
	for _, f in self:foes() do
		f.storyDmg = (R.atk or 1) * (1 + gap)
		f.storyTaken = (R.def or 1) * (1 - gap * 0.4)
		f.storyKb = 1
		local size = 1
		if R.giant then size = SIZE.giant f.storyKb *= SIZE.giantKb end
		if R.tiny then size = SIZE.tiny f.storyKb *= SIZE.tinyKb end
		if R.metal then
			f.storyKb *= SIZE.metalKb
			f.storyTaken *= SIZE.metalTaken
			f.gravK = (f.gravK or 1) * SIZE.metalGrav
			f.tint = StoryRules.TINT.metal
		end
		if R.hollow then f.tint = StoryRules.TINT.hollow end
		f.scale = size
		f.def = scaledDef(f.def, R.speed or 1, R.jump or 1, size)
		if R.foeStart then f.percent = R.foeStart end
		if R.limitFull then f.limit = Config.LIMIT_MAX end
		if R.foeStocks then f.stocks = R.foeStocks end
		if R.invisible then f.invisible = true end
		if S.label then f.label = S.label end
	end
	if R.start then you.percent = R.start end
	-- your support spirit's perk
	self.regenEvery = 0
	local P, k = S.perk, math.clamp((S.perkTier or 1), 1, 5)
	local speed, jump = 1, 1
	if P == "atk" then you.storyDmg = PERK.atk[k] end
	if P == "def" then you.storyTaken = PERK.def[k] end
	if P == "armor" then you.storyTaken, you.storyKb = PERK.armor[k], PERK.armor[k] end
	if P == "speed" then speed = PERK.speed[k] end
	if P == "jump" then jump = PERK.jump[k] end
	if P == "heavy" then you.storyKb = PERK.heavy[k] end
	if P == "float" then you.gravK = (you.gravK or 1) * PERK.float[k] end
	if P == "limit" then you.limit = math.max(you.limit, PERK.limit[k]) end
	if P == "headstart" then
		for _, f in self:foes() do f.percent += PERK.headstart[k] end
	end
	if P == "regen" then self.regenEvery = PERK.regen[k] end
	if speed ~= 1 or jump ~= 1 then you.def = scaledDef(you.def, speed, jump, 1) end
	self.surviveLeft = R.survive and R.survive * 60 or 0
	self.base = {}
	for i, f in self:foes() do self.base[i] = f.storyDmg or 1 end
end

--- One step of the rules (after the countdown).
function StoryRules:tick()
	local m, R, you = self.m, self.R, self.you
	if m.countdown > 0 or m.over then return end
	self.t += 1
	local t = self.t
	local foes = self:foes()
	if R.rage then
		for i, f in foes do f.storyDmg = (self.base[i] or 1) * (1 + math.min(0.6, f.percent / 200)) end
	end
	if R.heal and t % EVERY.heal == 0 then
		for _, f in foes do
			if f.alive and f.percent > 0 then
				f.percent = math.max(0, f.percent - 1)
				if t % (EVERY.heal * 4) == 0 then m:event({ k = "text", slot = f.slot, s = "+HEAL", c = 0x7dffc4 }) end
			end
		end
	end
	if self.regenEvery > 0 and t % self.regenEvery == 0 and you.alive and you.percent > 0 then you.percent -= 1 end
	if R.poison and t % EVERY.poison == 0 then
		for _, f in m.fighters do
			if f.alive and f.grounded and not (R.metal and f ~= you and not f.storyAlly) then
				f.percent = math.min(999, f.percent + 1)
				m:event({ k = "puff", x = f.x, y = f.y - 4, c = 0x9ad84a, n = 3 })
			end
		end
	end
	if R.pulse then
		local ph = t % PULSE.every
		self.dark = ph >= PULSE.every - PULSE.dark
		if ph == PULSE.every - PULSE.dark then m:event({ k = "sfx", s = "ko" }) end
	end
	if R.wind then
		local w = math.sin(t / WIND.period * math.pi * 2) * WIND.push
		for _, f in m.fighters do
			local s = f.state
			if f.alive and s ~= "grabbed" and s ~= "seized" and s ~= "respawn" and string.sub(s, 1, 5) ~= "ledge" then
				f.x += w * (f.grounded and 0.5 or 1)
			end
		end
	end
	if R.stamina then -- out once your damage reaches it
		for _, f in m.fighters do
			if f.alive and f.percent >= R.stamina then m:onKO(f) end
		end
	end
	if self.surviveLeft > 0 then
		self.surviveLeft -= 1
		if self.surviveLeft == 0 and you.alive and not you.eliminated then
			self.won = true
			for _, f in foes do
				f.eliminated, f.stocks = true, 0
			end
			m:event({ k = "text", slot = you.slot, s = "SURVIVED!", c = 0x7dffc4, center = true })
		end
	end
end

--- The story way to end: you're out (lose), every foe is out (win), or the clock ran out (lose, unless surviving).
function StoryRules:checkEnd()
	local m, you = self.m, self.you
	local foesOut = true
	for _, f in self:foes() do
		if not f.eliminated then foesOut = false end
	end
	local ended = you.eliminated or foesOut or m.timeLeft <= 0
	if not ended then return false end
	self.won = (not you.eliminated) and foesOut
	if not self.won and not you.eliminated and m.timeLeft <= 0 and self.S.timeoutStandings then -- (CLASSIC: time up = whoever leads)
		self.won = m:standings()[1] == you
	end
	return true
end

--- What the players' screens need each picture: is it dark, and the survive clock (seconds).
function StoryRules:snap()
	return { d = (self.R.fog or self.dark) and 1 or 0, s = self.surviveLeft > 0 and math.ceil(self.surviveLeft / 60) or nil }
end

return StoryRules
