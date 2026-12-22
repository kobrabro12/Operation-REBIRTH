-- STAGE HAZARDS (port of src/stage/hazardCycle.js and each stage's hazard code): one per match, made from the
-- stage's module in Shared/Hazards (by stage id, `MODULES`). The server steps it (`step` -> this frame's hazard
-- hitboxes, which Match adds to its hits: unblockable, each fighter hit once per id) and snapshots it (`snap`); the
-- players' screens draw it from that snapshot with the module's own `draw` (client/Gfx), so only a few numbers travel.
--
-- A hazard module (Shared/Hazards/<Stage>.luau) has:
--   CYCLE = { kinds, gap, jitter, first, warn, color, stroke }   - the HazardCycle: one hazard at a time, each
--           announced by a flashing CAUTION banner; for each kind `start_<kind>(st, m, h)` (sets h.title) and
--           `step_<kind>(st, m, h, out)` (pushes hitboxes into out, returns true when it's over)   [optional]
--   new(m) -> st                  the stage's own state (plain data)
--   ambient(st, m, out)           every frame, hazards or not: moving scenery / platforms, a stage's own timers [optional]
--   snap(st, h) -> table          what the screens need (small: numbers and short strings)
--   draw(g, s, frame, stage)      (client) draws it with Gfx calls - the web game's drawing, line by line
--   strike(st, m, hbs)            fighters' attacks hitting things on the stage                    [optional]

local Hazards = script.Parent.Parent:WaitForChild("Hazards")

local StageHz = {}
StageHz.__index = StageHz

-- stage id -> module name in Shared/Hazards
StageHz.MODULES = {
	["sky-sanctum"] = "SkySanctum",
	["verdant-spires"] = "VerdantSpires",
	["gravemoon-bridge"] = "Gravemoon",
	["neon-arcade"] = "NeonArcade",
	["elderwood-hollow"] = "Elderwood",
	["aero-meadow"] = "AeroMeadow",
	["scrapyard"] = "Scrapyard",
	["infected"] = "Infected",
	["fractured"] = "Fractured",
	["masked-throne"] = "MaskedThrone",
	["stalingrad"] = "Stalingrad",
	["willow-lane"] = "WillowLane",
	["cartridge-kingdom"] = "Kingdom",
}

--- The module for a stage id (nil = no hazards), loaded once.
local loaded = {}
function StageHz.module(id)
	local name = StageHz.MODULES[id]
	if not name then return nil end
	if loaded[name] == nil then
		local inst = Hazards:FindFirstChild(name)
		loaded[name] = inst and require(inst) or false
	end
	return loaded[name] or nil
end

--- The hazards for a match on its stage (nil when the stage has none).
function StageHz.make(m)
	local M = StageHz.module(m.stage.id)
	if not M then return nil end
	local self = setmetatable({}, StageHz)
	self.m, self.M = m, M
	self.st = M.new(m)
	local C = M.CYCLE
	if C then
		self.next = (C.first or 420) + math.floor(m.rng:NextNumber() * (C.firstJitter or C.jitter or 240))
		self.hz, self.last, self.uid = nil, nil, 0
	end
	return self
end

--- One frame: the stage's own moving bits, then the hazard cycle. Returns this frame's hazard hitboxes.
function StageHz:step()
	local m, M, st = self.m, self.M, self.st
	local out = {}
	if M.ambient then M.ambient(st, m, out) end
	local C = M.CYCLE
	if not C or m.countdown > 0 then return out end
	if not self.hz then
		self.next -= 1
		if self.next > 0 then return out end
		local kinds = {}
		for _, k in C.kinds do
			if k ~= self.last or #C.kinds == 1 then table.insert(kinds, k) end
		end
		local kind = kinds[math.floor(m.rng:NextNumber() * #kinds) + 1]
		self.uid += 1
		self.last, self.hz = kind, { kind = kind, t = 0, id = self.uid }
		M["start_" .. kind](st, m, self.hz)
		m:event({ k = "sfx", s = "warn" })
	end
	local h = self.hz
	h.t += 1
	if h.t < (C.warn or 90) and h.t % 30 == 0 then m:event({ k = "sfx", s = "warn" }) end
	if M["step_" .. h.kind](st, m, h, out) then
		self.hz = nil
		self.next = (C.gap or 600) + math.floor(m.rng:NextNumber() * (C.jitter or 240))
	end
	return out
end

--- Takes a platform out of the stage (a hazard's that vanishes): anyone standing on it drops.
function StageHz.removePlatform(m, plat)
	local list = m.stage.platforms
	local i = table.find(list, plat)
	if i then table.remove(list, i) end
	for _, f in m.fighters do
		if f.platform == plat then
			f.grounded, f.platform = false, nil
			if f.state == "idle" or f.state == "run" or f.state == "land" then f:setState("air") end
		end
	end
end

--- Fighters' attacks this frame, for things on the stage that can be hit.
function StageHz:strike(hbs)
	if self.M.strike then self.M.strike(self.st, self.m, hbs) end
end

--- What the screens draw: the module's snapshot, plus the CAUTION banner while a hazard is being announced.
function StageHz:snap()
	local s = self.M.snap(self.st, self.hz) or {}
	local C = self.M.CYCLE
	if C and self.hz and self.hz.t < (C.warn or 90) and self.hz.title then s.bn = self.hz.title end
	return s
end

return StageHz
