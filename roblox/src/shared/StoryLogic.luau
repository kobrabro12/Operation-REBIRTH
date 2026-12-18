-- STORY MODE's rules about the map, shared by the server (which decides) and the players' screens (which draw):
-- what a node's state is, what a win frees, which cutscenes are due. Ported from src/data/story.js.
-- A save: { started, at, cleared = { [node id] = true }, spirits = { [spirit id] = true }, freed = { [fighter id] = true },
--           support = spirit id?, seen = { [cutscene id] = true }, done }

local Shared = script.Parent
local Story = require(Shared.Generated.Story)

local StoryLogic = {}
StoryLogic.data = Story

local BY_ID = {}
for _, n in Story.NODES do BY_ID[n.id] = n end
StoryLogic.byId = BY_ID

--- A new story: nothing cleared, only LUMEN.
function StoryLogic.fresh()
	return { started = false, at = "start", cleared = {}, spirits = {}, freed = { [Story.STORY.start] = true }, seen = {}, done = false }
end

--- Fills in what an older (or missing) save lacks.
function StoryLogic.upgrade(s)
	s = type(s) == "table" and s or StoryLogic.fresh()
	for _, k in { "cleared", "spirits", "freed", "seen" } do
		if type(s[k]) ~= "table" then s[k] = {} end
	end
	s.freed[Story.STORY.start] = true
	s.at = s.at or "start"
	return s
end

--- Whether a node is cleared (the start always is).
function StoryLogic.cleared(s, id)
	return id == "start" or s.cleared[id] == true
end

--- Whether every node in a node's `need` is cleared.
function StoryLogic.needsMet(s, n)
	for _, id in n.need or {} do
		if not StoryLogic.cleared(s, id) then return false end
	end
	return true
end

--- Has a SECRET node been found? (a whole region freed, or a STAR CACHE opened)
function StoryLogic.secretFound(s, n)
	local R = n.reveal or {}
	if R.node then return StoryLogic.cleared(s, R.node) end
	if R.region then
		for _, m in Story.NODES do
			if m.region == R.region and not m.secret and (m.kind == "spirit" or m.kind == "fighter") and not StoryLogic.cleared(s, m.id) then return false end
		end
	end
	return true
end

--- 'cleared', 'open' (fightable), 'locked' (in sight, waiting on `need`) or 'hidden'.
function StoryLogic.state(s, id)
	local n = BY_ID[id]
	if not n then return "hidden" end
	if n.secret and not StoryLogic.secretFound(s, n) then return "hidden" end
	if StoryLogic.cleared(s, id) then return "cleared" end
	local seen = false
	for _, m in Story.NODES do
		if StoryLogic.cleared(s, m.id) and table.find(m.links, id) then
			seen = true
			break
		end
	end
	if not seen then return "hidden" end
	return StoryLogic.needsMet(s, n) and "open" or "locked"
end

--- What still holds a locked node shut, in words.
function StoryLogic.lockReason(s, n)
	local f, b, other = 0, 0, {}
	for _, id in n.need or {} do
		if not StoryLogic.cleared(s, id) then
			local m = BY_ID[id]
			if m.kind == "fighter" then f += 1
			elseif m.kind == "boss" then b += 1
			else table.insert(other, Story.SPIRITS[m.ref] and Story.SPIRITS[m.ref].name or m.id) end
		end
	end
	local parts = {}
	if f > 0 then table.insert(parts, "FREE " .. f .. " MORE FIGHTER" .. (f > 1 and "S" or "") .. " NEARBY") end
	if b > 0 then table.insert(parts, "DEFEAT " .. b .. " MORE WARDEN" .. (b > 1 and "S" or "")) end
	if #other > 0 then table.insert(parts, "FREE " .. table.concat(other, ", ")) end
	return #parts > 0 and table.concat(parts, "  /  ") or "NOT YET"
end

--- The fighters you can play as in the story (LUMEN first).
function StoryLogic.freedFighters(s)
	local out = { Story.STORY.start }
	local rest = {}
	for id, v in s.freed do
		if v and id ~= Story.STORY.start then table.insert(rest, id) end
	end
	table.sort(rest)
	for _, id in rest do table.insert(out, id) end
	return out
end

--- Your SUPPORT spirit (only one you've freed), or nil.
function StoryLogic.support(s)
	local id = s.support
	return id and s.spirits[id] and Story.SPIRITS[id] or nil
end

--- Your power: your support spirit's, or the base.
function StoryLogic.power(s)
	local sp = StoryLogic.support(s)
	return sp and sp.power or Story.STORY.basePower
end

--- The node's foe power (what your support is measured against).
function StoryLogic.foePower(n)
	if n.kind == "spirit" then return Story.SPIRITS[n.ref].power end
	if n.kind == "fighter" then return 2500 + (Story.RESCUES[n.ref].cpu or 1) * 1500 end
	return 12000
end

--- How far through: { spirits, fighters, wardens, pct }.
function StoryLogic.progress(s)
	local sp, fi, wa, counted, done = 0, 0, 0, 0, 0
	for _ in s.spirits do sp += 1 end
	for id, v in s.freed do
		if v and id ~= Story.STORY.start then fi += 1 end
	end
	for _, n in Story.NODES do
		if n.kind ~= "start" and n.kind ~= "chest" then
			counted += 1
			if s.cleared[n.id] then
				done += 1
				if n.kind == "boss" or n.kind == "final" then wa += 1 end
			end
		end
	end
	return { spirits = sp, fighters = fi, wardens = wa, pct = counted > 0 and math.floor(100 * done / counted) or 0 }
end

--- The cutscenes due now (not seen yet): region openings for regions that have a node in sight, and the first secret.
function StoryLogic.dueCuts(s)
	local out = {}
	if not s.seen.opening then table.insert(out, "opening") end
	local shown = {}
	for _, n in Story.NODES do
		local st = StoryLogic.state(s, n.id)
		if st ~= "hidden" then
			local cut = Story.REGIONS[n.region] and Story.REGIONS[n.region].cut
			if cut and Story.CUTS[cut] and not s.seen[cut] and not shown[cut] and st ~= "cleared" then
				shown[cut] = true
				table.insert(out, cut)
			end
			if n.secret and st == "open" and not s.seen.secret and not shown.secret then
				shown.secret = true
				table.insert(out, "secret")
			end
		end
	end
	return out
end

--- A node was won: clears it, frees what it held, returns { kind, spirit?, fighter?, coins, first }.
function StoryLogic.win(s, id)
	local n = BY_ID[id]
	local first = not s.cleared[id]
	s.cleared[id] = true
	s.at = id
	local coins = 0
	local out = { kind = n.kind, first = first, node = id }
	if n.kind == "spirit" then
		s.spirits[n.ref] = true
		out.spirit = n.ref
		coins = first and Story.TIERS[Story.SPIRITS[n.ref].tier].coins or 0
	elseif n.kind == "fighter" then
		s.freed[n.ref] = true
		out.fighter = n.ref
		coins = first and Story.STORY.rescueCoins or 0
	elseif n.kind == "boss" then
		coins = first and Story.STORY.bossCoins or 0
	elseif n.kind == "final" then
		coins = first and Story.STORY.endCoins or 0
		s.done = true
	elseif n.kind == "chest" then
		coins = first and n.coins or 0
	end
	out.coins = coins
	return out
end

--- The battle for a node: { title, stage, foes = { {fighter, costume} }, cpu, rules, foeStocks, yourStocks, color, ruleText }.
function StoryLogic.battle(n)
	local T = Story.TIERS
	if n.kind == "spirit" then
		local sp = Story.SPIRITS[n.ref]
		local R = table.clone(sp.rules)
		R.foeStocks = R.foeStocks or T[sp.tier].stocks
		return { title = sp.name, stage = sp.stage, foes = sp.foes, cpu = T[sp.tier].cpu, rules = R, color = T[sp.tier].color,
			ruleText = Story.RULE_TEXT[sp.id], power = sp.power, kind = "spirit" }
	elseif n.kind == "fighter" then
		local r = Story.RESCUES[n.ref]
		return { title = "HOLLOW " .. string.upper(string.gsub(n.ref, "-", " ")), stage = r.stage, foes = { { n.ref } }, cpu = r.cpu,
			rules = { hollow = true, foeStocks = 2 }, color = 0xb48aff, ruleText = { "FREE THEM FROM THE HOLLOW" }, power = StoryLogic.foePower(n), kind = "fighter" }
	elseif n.kind == "boss" or n.kind == "final" then
		local w = Story.WARDENS[n.ref]
		local R = table.clone(w.rules)
		R.hollow = true
		return { title = w.name, stage = w.stage, foes = { { w.fighter } }, cpu = w.cpu, rules = R, color = n.kind == "final" and 0xff4a6a or 0xffb03a,
			ruleText = Story.RULE_TEXT["boss:" .. n.ref], power = 12000, kind = n.kind, label = w.short, yourStocks = w.stocks }
	end
	return nil
end

return StoryLogic
