-- The server side of what keeps players coming back (Shared/Extras has the numbers): the 7-day LOGIN STREAK,
-- FIGHTER MASTERY (XP per fighter, level-up rewards, the GOLD look), earned TITLES and EMOTES, the DAILY BREACH's
-- reward, the STARTER PACK / EMOTE PACK, and the extra BADGES. Main.server calls in here (`init` gives it what it
-- needs from Main: the remotes, `sendProfile`, `awardBadge`...).

local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Rebirth")
local Cosmetics = require(Shared.Cosmetics)
local Extras = require(Shared.Extras)
local PlayerData = require(script.Parent.Parent.PlayerData)

local Progress = {}
local ctx = nil

--- Sets the module up with Main's pieces and registers its menu requests.
function Progress.init(c)
	ctx = c
	local H = ctx.handlers
	-- switch a mastered fighter's GOLD look on / off
	H.gold = function(player, fid, on)
		local d = PlayerData.get(player)
		if type(fid) ~= "string" or not d then return false end
		if Extras.masteryLevel(d.mastery[fid] or 0) < Extras.MAX_MASTERY then return false, "MASTERY 10 FIRST" end
		d.gold[fid] = on == true or nil
		local s = ctx.session[player]
		if s and s.where == "lobby" then ctx.enterLobby(player) end
		return true
	end
	Progress.ready = true
end

--- Gives an item (and says so with a toast); returns false if it was already owned.
local function give(player, itemId, quiet)
	local d = PlayerData.get(player)
	local it = Cosmetics.BY_ID[itemId]
	if not d or not it or d.owned[itemId] then return false end
	d.owned[itemId] = true
	if not quiet then ctx.toast(player, { kind = "unlock", text = (it.kind == "title" and "NEW TITLE: " or it.kind == "emote" and "NEW EMOTE: " or "UNLOCKED: ") .. it.name }) end
	return true
end
Progress.give = give

--------------------------------------------------------------------------- the LOGIN STREAK
--- A player arrived: if it's a new day, the streak goes on (or starts again) and pays today's reward; their screen
--- shows the 7-day card.
function Progress.onJoin(player)
	local d = PlayerData.get(player)
	if not d then return end
	local today = math.floor(os.time() / 86400)
	local st = d.streak
	if st.last == today then return end
	st.n = (st.last == today - 1) and st.n + 1 or 1
	st.last = today
	local day = ((st.n - 1) % #Extras.DAILY) + 1
	local R = Extras.DAILY[day]
	local got = {}
	if R.item then
		if give(player, R.item, true) then
			table.insert(got, "EMOTE: " .. Cosmetics.BY_ID[R.item].name)
		elseif R.coinsIfOwned then
			d.coins += R.coinsIfOwned
			table.insert(got, R.coinsIfOwned .. " COINS")
		end
	end
	if R.coins then
		d.coins += R.coins
		table.insert(got, R.coins .. " COINS")
	end
	if R.title and give(player, R.title, true) then table.insert(got, "TITLE: " .. Cosmetics.BY_ID[R.title].name) end
	if R.xp then
		d.xp += R.xp
		table.insert(got, R.xp .. " BATTLE PASS XP")
	end
	if st.n >= 7 then ctx.awardBadge(player, "STREAK_7") end
	task.delay(2.5, function()
		if player.Parent then ctx.state(player, "daily", { streak = st.n, day = day, got = got }) end
	end)
	PlayerData.save(player)
	if ctx.sendProfile then ctx.sendProfile(player) end
end

--------------------------------------------------------------------------- MASTERY
--- Adds mastery XP to a fighter: pays every level reached. Returns { xp, level, up = { "MASTERY 5: ..." } }.
function Progress.mastery(player, fid, xp)
	local d = PlayerData.get(player)
	if not d or type(fid) ~= "string" then return nil end
	local before = Extras.masteryLevel(d.mastery[fid] or 0)
	d.mastery[fid] = (d.mastery[fid] or 0) + xp
	local after = Extras.masteryLevel(d.mastery[fid])
	local up = {}
	for lv = before + 1, after do
		local R = Extras.MASTERY_REWARDS[lv] or {}
		local text = "MASTERY " .. lv
		if R.coins then
			d.coins += R.coins
			text ..= "  +" .. R.coins .. " COINS"
		end
		if R.title then
			give(player, "title-" .. fid .. "-" .. string.lower(R.title), true)
			text ..= "  TITLE " .. R.title
		end
		if R.gold then
			text ..= "  GOLD LOOK UNLOCKED!"
			ctx.awardBadge(player, "MASTERY_10")
		end
		table.insert(up, text)
	end
	if #up > 0 then ctx.toast(player, { kind = "unlock", text = up[#up] }) end
	return { xp = xp, level = after, up = up }
end

--- After any match: mastery XP for the fighter you played (and the earned titles / emotes are checked).
--- Returns result lines for the results screen.
function Progress.afterMatch(player, info)
	local X = Extras.MASTERY_XP
	local xp = X.play + (info.won and X.win or 0) + (info.kos or 0) * X.ko
	local r = Progress.mastery(player, info.fighter, xp)
	Progress.checkEarned(player)
	return r
end

--- Unlocks every earned title / emote the save now qualifies for (with a toast each).
function Progress.checkEarned(player)
	local d = PlayerData.get(player)
	if not d then return end
	for id, rule in Extras.TITLE_RULES do
		if not d.owned[id] and rule(d) then give(player, id) end
	end
	for id, rule in Extras.EMOTE_RULES do
		if not d.owned[id] and rule(d) then give(player, id) end
	end
end

--------------------------------------------------------------------------- the DAILY BREACH
--- A boss fight ended in a win: if it was today's DAILY BREACH and not done yet today, pay it.
function Progress.dailyBreach(player, fight)
	local d = PlayerData.get(player)
	if not d or not fight.daily then return nil end
	local today = math.floor(os.time() / 86400)
	if d.dailyDone == today then return nil end
	d.dailyDone = today
	d.stats.dailyBreaches = (d.stats.dailyBreaches or 0) + 1
	local R = Extras.DAILY_BREACH
	d.coins += R.coins
	d.xp += R.xp
	ctx.awardBadge(player, "DAILY_BREACH")
	return R
end

--------------------------------------------------------------------------- packs
--- Every EMOTE PACK emote.
function Progress.grantPack(player)
	for _, it in Cosmetics.ITEMS do
		if it.kind == "emote" and type(it.get) == "table" and it.get.pack then give(player, it.id, true) end
	end
	ctx.toast(player, { kind = "unlock", text = "EMOTE PACK UNLOCKED!" })
end
--- The one-time STARTER PACK: coins, the emote pack, a day of double XP.
function Progress.grantStarter(player)
	local d = PlayerData.get(player)
	if not d or d.starter then return false, "OWNED" end
	d.starter = true
	d.coins += Extras.STARTER.coins
	d.xpBoostUntil = math.max(d.xpBoostUntil or 0, os.time()) + Extras.STARTER.xpHours * 3600
	Progress.grantPack(player)
	PlayerData.save(player)
	return true
end

--------------------------------------------------------------------------- what the screens need
--- The extra parts of a player's profile: mastery per fighter, gold, streak, today's DAILY BREACH, packs.
function Progress.profile(player)
	local d = PlayerData.get(player)
	if not d then return nil end
	local today = math.floor(os.time() / 86400)
	local m = {}
	for fid, xp in d.mastery do
		local lv, k = Extras.masteryLevel(xp)
		m[fid] = { xp = xp, level = lv, k = k }
	end
	local B = Extras.dailyBreach(today)
	return {
		mastery = m, gold = d.gold, streak = d.streak.n, starter = d.starter, xpBoostUntil = d.xpBoostUntil or 0,
		daily = { boss = B.boss, mod = B.mod.id, done = d.dailyDone == today },
	}
end

return Progress
