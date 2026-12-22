-- CLASSIC MODE on the server (port of src/data/classic.js + ClassicScene's flow; the data is Generated/Classic):
-- at the CLASSIC statue over the arena, pick a fighter and a difficulty, then fight a ladder of six short fights -
-- each with its twist (one on one, two on one, STAMINA, ITEMS, a MIRROR match, three on one) - and, at the end, a
-- random boss (one of Boss.LIST). Beat it: the fighter's ENDING plays on the player's screen and they earn its CLASSIC
-- TROPHY (and coins: fewer with each CONTINUE). Lose a fight: CONTINUE (retry it) or GIVE UP.
-- Solo. The run lives in the player's session (not saved); clears are saved as `d.classic[fighter] = { n, n, n }`.
-- Main.server builds `ctx` (its pieces) and calls `init`; `finish(m)` is called when a CLASSIC match ends.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Rebirth")
local Classic = require(Shared.Generated.Classic)
local Cosmetics = require(Shared.Cosmetics)
local Stages = require(Shared.Stages)
local FIGHTERS = require(Shared.Generated.Fighters)
local Match = require(Shared.Sim.Match)
local Controller = require(Shared.Sim.Controller)
local Cpu = require(Shared.Sim.Cpu)
local StoryRules = require(Shared.Sim.StoryRules)
local Boss = require(Shared.Sim.Boss)
local Extras = require(Shared.Extras)
local PlayerData = require(script.Parent.Parent.PlayerData)

local ClassicMode = {}
local ctx = nil

-- a fight's time limit (seconds; the web game's 3 minutes), how long the result shows before the route comes back
local ROUND_SECONDS, BACK_AFTER = 180, 4
-- battle pass XP for each fight won along the way (the clear pays the tier's coins)
local XP_PER_ROUND = 60

--- A fighter's clears on each difficulty: { normal, hard, nightmare }.
local function clearsOf(d, fid)
	d.classic = type(d.classic) == "table" and d.classic or {}
	local c = d.classic[fid]
	if type(c) ~= "table" then
		c = { 0, 0, 0 }
		d.classic[fid] = c
	end
	return c
end

--- Everything the CLASSIC screen shows: each fighter's clears, and the run in progress (if any).
local function info(player)
	local d, s = PlayerData.get(player), ctx.session[player]
	local clears = {}
	for _, F in Cosmetics.FIGHTERS do clears[F.id] = table.clone(clearsOf(d, F.id)) end
	local run = s and s.classicRun
	return { clears = clears, run = run and { fighter = run.fighter, look = run.look, tier = run.tier, round = run.round, boss = run.boss, continues = run.continues,
		plan = run.plan } or nil }
end

--- Shows the CLASSIC screen (the route if a run is on, else the fighter / difficulty picker).
local function enter(player, extra)
	local s = ctx.session[player]
	if not s then return false end
	ctx.leaveQueue(player)
	if s.fighter and s.match then s.match:removeFighter(s.fighter) end
	if s.match and s.match.lobby then ctx.broadcastRoster(s.match) end
	s.where, s.fighter, s.ctrl, s.match, s.padId = "classic", nil, nil, nil, nil
	local out = info(player)
	out.after = extra
	ctx.state(player, "screen", { name = "classic", classic = out })
	return true
end
ClassicMode.enter = enter

--- Plans a new run: a different stage per round (shuffled), random foes (the mirror match = you), a random boss.
local function newRun(player, fid, tier)
	local d = PlayerData.get(player)
	local rng = Random.new()
	local stages = table.clone(Stages.MATCH)
	for i = #stages, 2, -1 do
		local j = rng:NextInteger(1, i)
		stages[i], stages[j] = stages[j], stages[i]
	end
	local ids = {}
	for _, F in Cosmetics.FIGHTERS do table.insert(ids, F.id) end
	local plan = {}
	for i, R in Classic.rounds do
		if not R.boss then
			local foes = {}
			for k = 1, (R.mirror and 1 or R.foes) do foes[k] = R.mirror and fid or ids[rng:NextInteger(1, #ids)] end
			plan[i] = { stage = stages[((i - 1) % #stages) + 1], foes = foes }
		end
	end
	return { fighter = fid, look = d.equip.costume[fid], tier = tier, round = 1, plan = plan, boss = Boss.LIST[rng:NextInteger(1, #Boss.LIST)], continues = 0 }
end

--- The CPU's look for a foe: a mirror match never wears your costume.
local function foeLook(def, fid, run, yourLook)
	if fid ~= run.fighter then return "default" end
	for _, L in def.looks do
		if L.id ~= yourLook then return L.id end
	end
	return "default"
end

--- Starts the round the run is on: a fight (CPUs at the tier's level, the round's twist) or, last, the boss.
local function startRound(player)
	local s, d = ctx.session[player], PlayerData.get(player)
	local run = s and s.classicRun
	if not run or not d then return false end
	local R, T = Classic.rounds[run.round], Classic.tiers[run.tier]
	local def = FIGHTERS[run.fighter] or FIGHTERS["soul-summoner"]
	local yourLook = ctx.lookFor(run.fighter, run.look)
	if R.boss then
		local m = ctx.startSoloBoss(player, run.boss, run.tier, run.fighter, yourLook)
		if not m then return false end
		m.classic = { player = player, round = run.round }
		return true
	end
	local P = run.plan[run.round]
	local m = Match.new({ stage = P.stage, mode = "classic", stocks = T.stocks, seconds = ROUND_SECONDS, items = R.items })
	m.classic = { player = player, round = run.round }
	local ctrl = Controller.new()
	local you = m:addFighter(def, ctrl, { slot = 1, label = string.sub(player.DisplayName, 1, 14), stocks = T.stocks, look = yourLook,
		userId = player.UserId, cosmetics = ctx.cosmeticsOf(player) })
	local level = math.clamp(T.cpu[run.round] + 1, 1, 3) -- (the web game's CPU levels are 0..2, the Roblox ones 1..3)
	for k, fid in P.foes do
		local fdef = FIGHTERS[fid] or FIGHTERS.lumen
		local fctrl = Controller.new()
		local f = m:addFighter(fdef, fctrl, { slot = k + 1, label = string.upper(fdef.name or fid), isCpu = true, stocks = T.stocks,
			look = foeLook(fdef, fid, run, yourLook), cosmetics = { ko = "ko-burst", plate = "plate-basic", trail = "trail-none" } })
		local cpu = Cpu.new(m, fctrl, level)
		cpu.fighter = f
		f.cpu = cpu
	end
	-- the round's rules: STAMINA (out at 100), a free-for-all to the last one standing; time up = whoever leads
	m.story = StoryRules.new(m, { rules = { stamina = R.mode == "stamina" and R.hp or nil }, timeoutStandings = true })
	m.story:apply(you)
	for _, f in m.fighters do f.team = f.slot end
	s.where, s.fighter, s.ctrl, s.match = "match", you, ctrl, m
	ctx.addMatch(m)
	ctx.state(player, "screen", { name = "match", mode = "classic", story = { title = "ROUND " .. run.round .. ":  " .. R.name, lines = { R.twist }, color = T.color } })
	ctx.broadcastRoster(m)
	return true
end

--- A CLASSIC fight ended (called by Main.server's finishMatch): on to the next round, the ending, or CONTINUE?
function ClassicMode.finish(m)
	local player = m.classic and m.classic.player
	local s, d = player and ctx.session[player], player and PlayerData.get(player)
	if not s or not d or s.match ~= m or not s.classicRun then return end
	local run = s.classicRun
	local won = (m.storyWon == true) or (m.bossWon == true)
	local R = Classic.rounds[run.round]
	local out = { won = won, round = run.round }
	d.stats.matches += 1
	if won then
		local xp = XP_PER_ROUND * (ctx.hasBoost(player, "XP2X") and 2 or 1)
		d.xp += xp
		out.xp = xp
		if R.boss then -- THE CLEAR: the trophy, the coins, the ending
			local c = clearsOf(d, run.fighter)
			local first = c[1] + c[2] + c[3] == 0
			c[run.tier] += 1
			local coins = math.round(Classic.tiers[run.tier].coins * 0.75 ^ run.continues)
			if ctx.hasBoost(player, "COINS2X") then coins *= 2 end
			d.coins += coins
			ctx.mastery(player, run.fighter, Extras.MASTERY_XP.boss)
			ctx.awardBadge(player, "CLASSIC_CLEAR")
			local B = Boss.info(run.boss)
			out.ending = { fighter = run.fighter, look = ctx.lookFor(run.fighter, run.look), tier = run.tier, boss = B and B.SHORT or "THE EVIL", bossId = run.boss,
				coins = coins, first = first }
			s.classicRun = nil
		else
			run.round += 1
		end
	end
	s.where = "classicResults"
	ctx.state(player, "classicResult", out)
	ctx.sendProfile(player)
	PlayerData.save(player)
	if not out.ending then
		task.delay(BACK_AFTER, function()
			local s2 = ctx.session[player]
			if s2 and s2.where == "classicResults" and s2.match == m then enter(player, { lost = not won }) end
		end)
	else
		s.match = nil -- (the ending plays on the player's screen; it asks for the CLASSIC screen when it's done)
	end
end

--- Sets the module up with Main's pieces and registers the CLASSIC requests.
function ClassicMode.init(c)
	ctx = c
	local H = ctx.handlers
	H.classicOpen = function(player)
		local s = ctx.session[player]
		if not s or (s.where ~= "lobby" and s.where ~= "classic" and s.where ~= "classicResults") then return false end
		return enter(player)
	end
	H.classicLeave = function(player)
		local s = ctx.session[player]
		if not s or (s.where ~= "classic" and s.where ~= "classicResults") then return false end
		ctx.enterLobby(player)
		return true
	end
	-- start a run (replaces one in progress)
	H.classicStart = function(player, fid, tier)
		local s = ctx.session[player]
		if not s or s.where ~= "classic" or not FIGHTERS[fid] or type(tier) ~= "number" or not Classic.tiers[tier] then return false end
		s.classicRun = newRun(player, fid, tier)
		return info(player)
	end
	-- fight the round the run is on (also CONTINUE after a loss: the same round again, counted)
	H.classicFight = function(player, continuing)
		local s = ctx.session[player]
		if not s or s.where ~= "classic" or not s.classicRun then return false end
		if continuing == true then s.classicRun.continues += 1 end
		return startRound(player)
	end
	H.classicGiveUp = function(player)
		local s = ctx.session[player]
		if not s or s.where ~= "classic" then return false end
		s.classicRun = nil
		return info(player)
	end
	H.classicInfo = function(player)
		return info(player)
	end
end

return ClassicMode
