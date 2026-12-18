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
	["sky-sanctum"] = {
		name = "SKY SANCTUM",
		platforms = {
			{ x1 = -280, x2 = 280, y = 0, solid = true, bottom = 64 }, -- the floating island (ledges at both ends)
			{ x1 = -205, x2 = -85, y = -92, solid = false }, -- clouds you can drop through
			{ x1 = 85, x2 = 205, y = -92, solid = false },
			{ x1 = -60, x2 = 60, y = -178, solid = false },
		},
		spawns = { { x = -150, y = 0 }, { x = 150, y = 0 }, { x = -50, y = 0 }, { x = 50, y = 0 } },
	},
}

function Stages.make(id)
	local def = Stages.LIST[id] or Stages.LIST["sky-sanctum"]
	local platforms = {}
	for i, p in def.platforms do
		platforms[i] = table.clone(p)
	end
	return { id = id, name = def.name, platforms = platforms, spawns = def.spawns, blast = def.blast, roam = def.roam }
end

return Stages
