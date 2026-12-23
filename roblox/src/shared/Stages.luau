-- The stages: platforms (game pixels, 0,0 = centre of the main floor, +y down) and where fighters start.
-- Their pictures come from the web game (tools/roblox/capture_stage.mjs -> Generated/StageArt).

local Stages = {}

local LobbyMap = require(script.Parent.Generated.LobbyMap)

Stages.LIST = {
	-- the lobby (no fighting): see tools/roblox/lobby_art.py
	["sky-city"] = {
		name = LobbyMap.name,
		platforms = LobbyMap.platforms,
		spawns = LobbyMap.spawns,
		blast = LobbyMap.blast,
		roam = LobbyMap.roam,
	},
}
-- the match stages, from the web game (tools/roblox/capture_stage.mjs reads their platforms, spawns and pictures)
local StageArt = require(script.Parent.Generated.StageArt)
Stages.MATCH = {} -- ids, in a fixed order, for the map vote
-- stages kept out of the vote and CLASSIC so the game suits ages 9+: STALINGRAD (a real war: artillery and a sniper)
-- and 13 WILLOW LANE (a slasher-movie killer with a knife). Their art stays; take them out of here to bring them back.
Stages.HIDDEN = { ["stalingrad"] = true, ["willow-lane"] = true }
for id, art in StageArt do
	Stages.LIST[id] = { name = art.name, platforms = art.platforms, spawns = art.spawns, blast = art.blast }
	if not Stages.HIDDEN[id] then table.insert(Stages.MATCH, id) end
end
table.sort(Stages.MATCH)
-- the boss arenas (tools/roblox/capture_boss.mjs): "boss:<boss id>"
local BossArt = require(script.Parent.Generated.BossArt)
for id, art in BossArt do
	Stages.LIST["boss:" .. id] = { name = art.name, platforms = art.platforms, spawns = art.spawns }
end

function Stages.make(id)
	local def = Stages.LIST[id] or Stages.LIST["sky-sanctum"]
	local platforms = {}
	for i, p in def.platforms do
		platforms[i] = table.clone(p)
	end
	return { id = id, name = def.name, platforms = platforms, spawns = def.spawns, blast = def.blast, roam = def.roam }
end

return Stages
