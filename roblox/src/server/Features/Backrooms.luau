-- THE BACKROOMS: four levels far east of the city (LEVEL 0 THE YELLOW HALLS, LEVEL 1 THE CONCRETE HALLS, LEVEL 2 THE
-- DEEP END, LEVEL 3 THE NEVER PARTY; drawn and laid out by tools/roblox/lobby_art.py -> Generated/LobbyMap.backrooms).
-- What happens in them (all here, on the server):
-- - NOCLIP RIFTS: Config.BR.riftsPerLevel glitching tears open on each level's rift slots. Every SHIFT
--   (LobbyMap.backrooms.shift frames) the lights flicker and they jump to new slots. Run through one fast
--   (Config.BR.riftSpeed) and you fall out of that level into another one at random.
-- - each level's twist: LEVEL 1's lights go out mid-shift (`dark`; the client draws the dark), LEVEL 2's pool (`pool`)
--   lets you swim (slow sinking and endless strokes), LEVEL 3's bouncy castle and balloons (platforms with `bounce`)
--   launch you up.
-- - ALMOND WATER: one bottle per level per shift; the first to grab it gets coins (Config.BR.waterDaily a day).
-- - a MEMENTO hidden in each level, once per player (d.secrets.mem); all four = the LEVEL HOPPER title, THE DEEP END
--   plate, coins and a badge.
-- The client gets it all as the "br" state (client/BackroomsView.luau draws it).

local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Rebirth")
local Config = require(Shared.Config)
local PlayerData = require(script.Parent.Parent.PlayerData)
local Progress = require(script.Parent.Progress)

local Backrooms = {}
local ctx = nil
local B = Config.BACKROOMS
local R = Config.BR

local frame = 0 -- frames into the current SHIFT
local shiftN = 0
local open = {} -- [level index] = { rifts = { slot index, ... }, water = slot index or nil }
local cool = {} -- [player] = frames before they can noclip again
local inside = {} -- [player] = level index they were in last check (to send the state when they arrive)

--- The level (index, data) a point is in, or nil.
local function levelAt(x, y)
	for i, L in B.levels do
		if x >= L.x1 and x <= L.x2 and y >= L.y1 - 120 and y <= L.y2 + 300 then return i, L end
	end
	return nil
end
Backrooms.levelAt = levelAt

--- Picks n different slot numbers out of 1..count (fewer if there aren't enough).
local function pick(count, n, avoid)
	local all = {}
	for i = 1, count do
		if not avoid or not table.find(avoid, i) then table.insert(all, i) end
	end
	local out = {}
	for _ = 1, math.min(n, #all) do
		table.insert(out, table.remove(all, math.random(1, #all)))
	end
	return out
end

--- A new SHIFT: every level's rifts jump to new slots (never all the same ones) and a fresh bottle of almond water.
local function reroll()
	shiftN += 1
	for i, L in B.levels do
		local was = open[i] and open[i].rifts or nil
		local rifts = pick(#L.rifts, R.riftsPerLevel, (was and #L.rifts > R.riftsPerLevel * 2) and was or nil)
		open[i] = { rifts = rifts, water = math.random(1, #L.waters) }
	end
end

--- Is LEVEL i's light out right now (LEVEL 1, the middle of each shift)?
local function isDark(L)
	return L.dark == true and frame >= R.darkFrom and frame < R.darkTo
end

--- What a player's screen needs: the open rifts and bottles of every level, the seconds to the next SHIFT, which
--- levels are dark, and the MEMENTOS they already have.
local function view(player, extra)
	local rifts, waters, dark = {}, {}, {}
	for i, L in B.levels do
		for _, k in open[i].rifts do
			local r = L.rifts[k]
			table.insert(rifts, { r.x, r.y })
		end
		local w = open[i].water and L.waters[open[i].water]
		if w then table.insert(waters, { i, w.x, w.y }) end
		if isDark(L) then table.insert(dark, i) end
	end
	local d = PlayerData.get(player)
	local mem = {}
	for k, v in (d and d.secrets.mem) or {} do mem[k] = v end
	local v = { rifts = rifts, waters = waters, dark = dark, next = math.ceil((B.shift - frame) / 60), mem = mem, n = shiftN }
	for k, x in extra or {} do v[k] = x end
	return v
end

--- Sends the state to one player.
function Backrooms.sendTo(player, extra)
	ctx.state(player, "br", view(player, extra))
end

--- Every player standing in one of the levels (with their session).
local function playersInside()
	local out = {}
	for player, s in ctx.session do
		if s.where == "lobby" and s.fighter and levelAt(s.fighter.x, s.fighter.y) then out[player] = s end
	end
	return out
end

--- Sends the state to everyone inside (a SHIFT, a bottle taken, the lights).
local function broadcast(extra)
	for player in playersInside() do Backrooms.sendTo(player, extra) end
end

--- Today's day number (for the daily almond water limit).
local function today()
	return math.floor(os.time() / 86400)
end

--- Drops a player out of the level they're in into another one at random (a NOCLIP RIFT).
local function noclip(player, s, from)
	local choices = {}
	for i = 1, #B.levels do
		if i ~= from then table.insert(choices, i) end
	end
	local to = choices[math.random(1, #choices)]
	local L = B.levels[to]
	local x = L.arrive[math.random(1, #L.arrive)]
	s.fighter:placeAt(x, -80)
	s.fighter.vx, s.fighter.vy = 0, 0
	s.fighter.invincible = 45
	cool[player] = 90
	local d = PlayerData.get(player)
	if d then d.br.hops = (d.br.hops or 0) + 1 end
	inside[player] = to
	Backrooms.sendTo(player, { phase = "noclip", level = to })
end

--- A player picked up the bottle of almond water in level i.
local function drink(player, i)
	open[i].water = nil
	local d = PlayerData.get(player)
	local paid = 0
	if d then
		local t = today()
		if d.br.day ~= t then d.br.day, d.br.water = t, 0 end
		if d.br.water < R.waterDaily then
			d.br.water += 1
			d.coins += R.waterCoins
			paid = R.waterCoins
			ctx.sendProfile(player)
		end
	end
	ctx.state(player, "br", view(player, { phase = "water", coins = paid }))
	for p in playersInside() do
		if p ~= player then Backrooms.sendTo(p) end
	end
end

--- A player found level i's MEMENTO (once ever). All four: LEVEL HOPPER, THE DEEP END plate, coins and a badge.
local function findMemento(player, L)
	local d = PlayerData.get(player)
	if not d then return end
	d.secrets.mem = d.secrets.mem or {}
	if d.secrets.mem[L.memento.id] then return end
	d.secrets.mem[L.memento.id] = true
	d.coins += R.mementoCoins
	local n, of = 0, 0
	for _ in d.secrets.mem do n += 1 end
	for _, L2 in B.levels do
		if L2.memento then of += 1 end
	end
	local all = n >= of
	if all then
		d.coins += R.allCoins
		Progress.give(player, "title-levelhopper")
		Progress.give(player, "plate-deepend")
		ctx.awardBadge(player, "BACKROOMS_ALL")
	end
	PlayerData.save(player)
	ctx.sendProfile(player)
	Backrooms.sendTo(player, { phase = "memento", name = L.memento.name, found = n, of = of, all = all })
end

--- One frame: the SHIFT clock, then each player inside: rifts, bottles, mementos, swimming and bouncing.
function Backrooms.step()
	frame += 1
	local L1 = nil
	for _, L in B.levels do
		if L.dark then L1 = L end
	end
	if frame >= B.shift then
		frame = 0
		reroll()
		broadcast({ phase = "shift" })
	elseif L1 and (frame == R.darkFrom or frame == R.darkTo) then
		broadcast({ phase = frame == R.darkFrom and "dark" or "light" })
	end
	for player, s in ctx.session do
		local f = s.fighter
		if s.where ~= "lobby" or not f or not f.alive then
			inside[player] = nil
			continue
		end
		local i, L = levelAt(f.x, f.y)
		if not i then
			inside[player] = nil
			continue
		end
		if inside[player] ~= i then -- just arrived (the light, the wake up, another way): show them the level
			inside[player] = i
			Backrooms.sendTo(player, { phase = "arrive", level = i })
		end
		cool[player] = math.max(0, (cool[player] or 0) - 1)
		-- a NOCLIP RIFT: run through it
		local hopped = false
		if cool[player] == 0 and math.abs(f.vx) >= R.riftSpeed then
			for _, k in open[i].rifts do
				local r = L.rifts[k]
				if math.abs(f.x - r.x) <= 12 and f.y <= r.y + 2 and f.y >= r.y - 64 then
					hopped = true
					break
				end
			end
		end
		if hopped then
			noclip(player, s, i)
			continue
		end
		-- the level's ALMOND WATER
		local w = open[i].water and L.waters[open[i].water]
		if w and math.abs(f.x - w.x) <= 14 and f.y <= w.y + 2 and f.y >= w.y - 50 then drink(player, i) end
		-- the level's MEMENTO
		local m = L.memento
		local d = PlayerData.get(player)
		if m and d and not (d.secrets.mem and d.secrets.mem[m.id]) and math.abs(f.x - m.x) <= 14 and f.y <= m.y + 2 and f.y >= m.y - 50 then
			findMemento(player, L)
		end
		-- LEVEL 2's pool: slow sinking, and every stroke (jump) works again
		local P = L.pool
		if P and f.x >= P.x1 and f.x <= P.x2 and f.y > P.top then
			if not f.grounded then
				f.vy = math.min(f.vy, R.swimFall)
				f.jumpsLeft = math.max(f.jumpsLeft, 1)
			end
		end
		-- LEVEL 3's bouncy castle and balloons
		if f.grounded and f.platform and f.platform.bounce and (f.state == "idle" or f.state == "run" or f.state == "land") then
			local k = f.platform.bounce
			f.grounded, f.platform = false, nil
			f.y -= 2
			f.vy = -k
			f.jumpsLeft = 1
			f:setState("air")
			s.bounces = (s.bounces or 0) + 1
		end
	end
end

--- THE WANDERER's gift: talking to him in LEVEL 4 gives GHOST PIXELS (once). Returns ok, error text.
function Backrooms.wanderer(player)
	local s = ctx.session[player]
	local f = s and s.fighter
	local _, L = f and levelAt(f.x, f.y)
	if not (L and L.wanderer) then return false, "HE'S GONE QUIET" end
	local d = PlayerData.get(player)
	if not d then return false, "TRY AGAIN" end
	if d.owned["ko-ghostpixels"] then return false, nil end
	Progress.give(player, "ko-ghostpixels")
	PlayerData.save(player)
	ctx.sendProfile(player)
	return true
end

--- Sets the first SHIFT going.
function Backrooms.init(c)
	ctx = c
	reroll()
end

--- A player left the game.
function Backrooms.onLeave(player)
	cool[player], inside[player] = nil, nil
end

return Backrooms
