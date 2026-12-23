-- Every boss's arena and pictures: Generated/BossArt (captured from the web game by tools/roblox/capture_boss.mjs)
-- plus the Roblox-only bosses drawn by their own scripts (Generated/BossArtVacancy, tools/roblox/vacancy_art.py).
-- Require this instead of Generated/BossArt.

local Generated = script.Parent.Generated
local all = require(Generated.BossArt)
for id, art in require(Generated.BossArtVacancy) do
	all[id] = art
end
return all
