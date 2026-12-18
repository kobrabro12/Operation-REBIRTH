-- A fighter's buttons and stick, read once per game frame (the web game's src/input/controllers.js).
-- Players' controllers are filled from the input their device sends; CPUs press the same buttons themselves.

local Controller = {}
Controller.__index = Controller

Controller.BUTTONS = { "jump", "attack", "special", "shield", "grab", "limit", "taunt" }
-- bit for each button in the input the players send
Controller.BIT = { jump = 1, attack = 2, special = 4, shield = 8, grab = 16, limit = 32, taunt = 64 }

function Controller.new()
	local self = setmetatable({}, Controller)
	self.x, self.y, self.px, self.py = 0, 0, 0, 0 -- stick: x -1 left .. 1 right, y -1 up .. 1 down
	self.cur, self.prev = {}, {}
	self.latch = 0 -- presses that arrived since the last frame (so a very quick tap still counts)
	self.heldMask = 0
	self.smash = false -- (CPUs ask for a smash attack outright)
	for _, b in Controller.BUTTONS do
		self.cur[b] = false
		self.prev[b] = false
	end
	return self
end

-- Called once per game step before the fighter reads it: last frame's state moves to prev.
function Controller:beginFrame()
	self.px, self.py = self.x, self.y
	for _, b in Controller.BUTTONS do
		self.prev[b] = self.cur[b]
	end
end

-- A player's device sent its stick and buttons (held mask + presses since the last send).
function Controller:setFromNet(x: number, y: number, held: number, presses: number)
	self.x = math.clamp(x, -1, 1)
	self.y = math.clamp(y, -1, 1)
	self.heldMask = held
	self.latch = bit32.bor(self.latch, presses)
end

-- Turns the network state into this frame's buttons (players only; CPUs set cur directly).
function Controller:applyNet()
	for b, bitv in Controller.BIT do
		local down = bit32.band(self.heldMask, bitv) ~= 0
		local tapped = bit32.band(self.latch, bitv) ~= 0
		-- a tap that came and went between two frames: down for this one frame
		self.cur[b] = down or (tapped and not self.prev[b])
	end
	self.latch = 0
end

function Controller:held(b: string): boolean
	return self.cur[b] == true
end
function Controller:pressed(b: string): boolean
	return self.cur[b] == true and not self.prev[b]
end
function Controller:up(): boolean
	return self.y < -0.5
end
function Controller:down(): boolean
	return self.y > 0.5
end
function Controller:tappedDown(): boolean
	return self.y > 0.5 and self.py <= 0.5
end
function Controller:tappedSide(): boolean
	return math.abs(self.x) > 0.5 and math.abs(self.px) <= 0.5
end
function Controller:clear()
	for _, b in Controller.BUTTONS do
		self.cur[b] = false
	end
	self.x, self.y = 0, 0
end

return Controller
