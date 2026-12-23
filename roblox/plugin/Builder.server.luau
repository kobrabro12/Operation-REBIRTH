-- Operation REBIRTH builder (a local Studio plugin, made by tools/roblox/build_plugin.mjs).
-- INSTALL GAME: writes every script of the Roblox version into this place (keeps the uploaded art list).
-- UPLOAD ART:   unpacks the sprite pages carried inside this plugin and uploads each to your Roblox account as
--               an image (AssetService:CreateAssetAsync), then writes ReplicatedStorage.Rebirth.Assets.
-- Pages already uploaded are remembered (plugin settings), so running it again only uploads what's new.

local AssetService = game:GetService("AssetService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerScriptService = game:GetService("ServerScriptService")
local StarterPlayer = game:GetService("StarterPlayer")
local ChangeHistoryService = game:GetService("ChangeHistoryService")

local SRC = script:WaitForChild("Src")
local ART = script:WaitForChild("Art")
local MANIFEST = require(script:WaitForChild("Manifest")) -- { version, files = { { path, class, src } }, art = { names } }

local function log(...)
	print("[REBIRTH builder]", ...)
end

--------------------------------------------------------------------------- INSTALL GAME
-- finds or makes the instance at a path like "ReplicatedStorage/Rebirth/Sim/Fighter"
local function ensure(path, class)
	local parts = string.split(path, "/")
	local node = game:GetService(parts[1])
	for i = 2, #parts do
		local name = parts[i]
		local want = (i == #parts) and class or "Folder"
		local child = node:FindFirstChild(name)
		if child and i == #parts and not child:IsA(want) then
			child:Destroy()
			child = nil
		end
		if not child then
			child = Instance.new(want)
			child.Name = name
			child.Parent = node
		end
		node = child
	end
	return node
end

local function install()
	local rec = ChangeHistoryService:TryBeginRecording("Install Operation REBIRTH")
	local n = 0
	for _, f in MANIFEST.files do
		local srcModule = SRC:FindFirstChild(f.src)
		if srcModule then
			local source = require(srcModule)
			local obj = ensure(f.path, f.class)
			obj.Source = source
			n += 1
		else
			warn("[REBIRTH builder] missing source", f.src)
		end
	end
	-- an empty art list until UPLOAD ART runs (the game shows coloured boxes without it)
	local shared = ReplicatedStorage:FindFirstChild("Rebirth")
	if shared and not shared:FindFirstChild("Assets") then
		local a = Instance.new("ModuleScript")
		a.Name = "Assets"
		a.Source = "return {}\n"
		a.Parent = shared
	end
	-- the game is 2D: no avatars, no default spawn needed
	game:GetService("Players").CharacterAutoLoads = false
	if rec then ChangeHistoryService:FinishRecording(rec, Enum.FinishRecordingOperation.Commit) end
	log(("installed %d scripts (version %s)"):format(n, MANIFEST.version))
	return n
end

-- UPDATE FROM FILE: installs scripts from roblox/build/scripts.json (written by build_plugin.mjs), so newer
-- scripts can go in without re-saving this plugin.
local function installFromFile()
	local StudioService = game:GetService("StudioService")
	local HttpService = game:GetService("HttpService")
	local ok, file = pcall(function()
		return StudioService:PromptImportFileAsync({ "json" })
	end)
	if not ok or not file then
		log("no file picked")
		return
	end
	local bundle = HttpService:JSONDecode(file:GetBinaryContents())
	local rec = ChangeHistoryService:TryBeginRecording("Update Operation REBIRTH")
	local n = 0
	for _, f in bundle.files do
		local obj = ensure(f.path, f.class)
		obj.Source = f.source
		n += 1
	end
	if rec then ChangeHistoryService:FinishRecording(rec, Enum.FinishRecordingOperation.Commit) end
	log(("updated %d scripts from file (version %s)"):format(n, bundle.version))
end

--------------------------------------------------------------------------- UPLOAD ART
local B64 = {}
do
	local chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
	for i = 1, 64 do
		B64[string.byte(chars, i)] = i - 1
	end
end

-- base64 text -> buffer
local function unbase64(s)
	local len = #s
	local pad = 0
	if string.sub(s, -1) == "=" then pad += 1 end
	if string.sub(s, -2, -2) == "=" then pad += 1 end
	local outLen = (len // 4) * 3 - pad
	local out = buffer.create(outLen)
	local o = 0
	for i = 1, len - 3, 4 do
		local a, b, c, d = string.byte(s, i, i + 3)
		local n = bit32.lshift(B64[a] or 0, 18) + bit32.lshift(B64[b] or 0, 12) + bit32.lshift(B64[c] or 0, 6) + (B64[d] or 0)
		if o < outLen then buffer.writeu8(out, o, bit32.rshift(n, 16)) end
		if o + 1 < outLen then buffer.writeu8(out, o + 1, bit32.band(bit32.rshift(n, 8), 255)) end
		if o + 2 < outLen then buffer.writeu8(out, o + 2, bit32.band(n, 255)) end
		o += 3
	end
	return out
end

-- The packer's format: a byte < 128 starts a run of (b + 1) literal bytes; a byte >= 128 copies (b - 128 + 3)
-- bytes from `offset` back (2 bytes, little-endian) - copies may overlap themselves (that's how long runs pack).
local function unpackLz(src, outLen)
	local out = buffer.create(outLen)
	local i, o = 0, 0
	local n = buffer.len(src)
	while i < n and o < outLen do
		local b = buffer.readu8(src, i)
		i += 1
		if b < 128 then
			local L = b + 1
			buffer.copy(out, o, src, i, L)
			i += L
			o += L
		else
			local L = b - 128 + 3
			local off = buffer.readu8(src, i) + buffer.readu8(src, i + 1) * 256
			i += 2
			local from = o - off
			if off >= L then
				buffer.copy(out, o, out, from, L)
			else
				for k = 0, L - 1 do
					buffer.writeu8(out, o + k, buffer.readu8(out, from + k))
				end
			end
			o += L
		end
	end
	return out
end

-- one page: { name, w, h, bpp (1 or 2 bytes per palette index), pal (base64 RGBA), data (base64 packed) }
local function decodePage(page)
	local pal = unbase64(page.pal)
	local idx = unpackLz(unbase64(page.data), page.w * page.h * page.bpp)
	local count = page.w * page.h
	local rgba = buffer.create(count * 4)
	for p = 0, count - 1 do
		local v
		if page.bpp == 1 then v = buffer.readu8(idx, p) else v = buffer.readu16(idx, p * 2) end
		buffer.writeu32(rgba, p * 4, buffer.readu32(pal, v * 4))
		if p % 200000 == 0 then task.wait() end
	end
	return rgba
end

local function readAssets()
	local shared = ReplicatedStorage:FindFirstChild("Rebirth")
	local mod = shared and shared:FindFirstChild("Assets")
	local out = {}
	if mod then
		for name, url in string.gmatch(mod.Source, '%["([%w_]+)"%]%s*=%s*"(rbxassetid://%d+)"') do
			out[name] = url
		end
	end
	return out
end

local function writeAssets(map)
	local shared = ReplicatedStorage:FindFirstChild("Rebirth") or ensure("ReplicatedStorage/Rebirth", "Folder")
	local mod = shared:FindFirstChild("Assets")
	if not mod then
		mod = Instance.new("ModuleScript")
		mod.Name = "Assets"
		mod.Parent = shared
	end
	local names = {}
	for k in map do table.insert(names, k) end
	table.sort(names)
	local lines = { "-- Written by the REBIRTH builder plugin (UPLOAD ART): each art page's image on Roblox.", "return {" }
	for _, k in names do
		table.insert(lines, ('\t["%s"] = "%s",'):format(k, map[k]))
	end
	table.insert(lines, "}")
	mod.Source = table.concat(lines, "\n") .. "\n"
end

local uploading = false
--- Uploads art pages (skipping ones already up) and writes the game's art list. `given` = pages already read
--- (INSTALL EVERYTHING); without it, asks for the art packs.
local function uploadArt(status, given)
	if uploading then return end
	uploading = true
	local map = readAssets()
	local done, failed = 0, 0
	-- the pages: art packs picked from roblox/build/art/ (several at once), plus any carried in the plugin
	local pages = {}
	for _, mod in ART:GetChildren() do table.insert(pages, require(mod)) end
	local StudioService = game:GetService("StudioService")
	local HttpService = game:GetService("HttpService")
	local okPick, files = false, nil
	if given then
		for _, pg in given do table.insert(pages, pg) end
	else
		okPick, files = pcall(function() return StudioService:PromptImportFilesAsync({ "json" }) end)
	end
	if okPick and files then
		for _, file in files do
			local okRead, pack = pcall(function() return HttpService:JSONDecode(file:GetBinaryContents()) end)
			if okRead and pack and pack.pages then
				for _, pg in pack.pages do table.insert(pages, pg) end
			else
				warn("[REBIRTH builder] couldn't read art pack " .. tostring(file.Name))
			end
		end
	end
	table.sort(pages, function(a, b) return a.name < b.name end)
	status(("%d art pages to check"):format(#pages))
	for i, page in pages do
		-- each picture is remembered by its name AND its content hash, so a redrawn page (same name, new pixels)
		-- uploads again instead of keeping the old picture
		local key = "rebirth_art_" .. page.name .. "_" .. page.hash
		local cached = plugin:GetSetting(key)
		if cached ~= nil and map[page.name] == cached then
			done += 1 -- this exact picture is already in the game's art list
		elseif cached and typeof(cached) == "string" then
			map[page.name] = cached
			done += 1
		else
			status(("uploading %d / %d: %s"):format(i, #pages, page.name))
			local ok, err = pcall(function()
				local rgba = decodePage(page)
				local img = AssetService:CreateEditableImage({ Size = Vector2.new(page.w, page.h) })
				img:WritePixelsBuffer(Vector2.zero, Vector2.new(page.w, page.h), rgba)
				local result, id = AssetService:CreateAssetAsync(img, Enum.AssetType.Image, { Name = "REBIRTH " .. page.name, Description = "Operation REBIRTH sprite art" })
				img:Destroy()
				if result ~= Enum.CreateAssetResult.Success then error(tostring(result) .. " " .. tostring(id)) end
				map[page.name] = "rbxassetid://" .. tostring(id)
				plugin:SetSetting(key, map[page.name])
			end)
			if ok then
				done += 1
				writeAssets(map) -- saved as it goes, so a stop halfway keeps what's done
			else
				failed += 1
				warn("[REBIRTH builder] upload failed for " .. page.name .. ": " .. tostring(err))
			end
		end
	end
	writeAssets(map)
	uploading = false
	local msg = ("art: %d uploaded / ready, %d failed"):format(done, failed)
	status(msg)
	log(msg)
	return done, failed
end

--------------------------------------------------------------------------- INSTALL EVERYTHING
--- One step: pick scripts.json AND every art pack at once (select the whole build folder's .json files); the
--- scripts go in first, then the new art uploads. Re-running only uploads what's missing.
local function installEverything(status)
	local StudioService = game:GetService("StudioService")
	local HttpService = game:GetService("HttpService")
	local okPick, files = pcall(function() return StudioService:PromptImportFilesAsync({ "json" }) end)
	if not okPick or not files or #files == 0 then
		log("no files picked")
		return
	end
	local pages, nScripts, version = {}, 0, "?"
	local rec = ChangeHistoryService:TryBeginRecording("Install everything (Operation REBIRTH)")
	for _, file in files do
		local okRead, bundle = pcall(function() return HttpService:JSONDecode(file:GetBinaryContents()) end)
		if not okRead or type(bundle) ~= "table" then
			warn("[REBIRTH builder] couldn't read " .. tostring(file.Name))
		elseif bundle.files then
			for _, f in bundle.files do
				local obj = ensure(f.path, f.class)
				obj.Source = f.source
				nScripts += 1
			end
			version = bundle.version or version
		elseif bundle.pages then
			for _, pg in bundle.pages do table.insert(pages, pg) end
		end
	end
	local shared = ReplicatedStorage:FindFirstChild("Rebirth")
	if shared and not shared:FindFirstChild("Assets") then
		local a = Instance.new("ModuleScript")
		a.Name = "Assets"
		a.Source = "return {}\n"
		a.Parent = shared
	end
	game:GetService("Players").CharacterAutoLoads = false
	if rec then ChangeHistoryService:FinishRecording(rec, Enum.FinishRecordingOperation.Commit) end
	status(("installed %d scripts (version %s); now the art (%d pages to check)..."):format(nScripts, version, #pages))
	if #pages > 0 then uploadArt(status, pages) end
	log("INSTALL EVERYTHING done - press F5 to play")
end

--------------------------------------------------------------------------- the toolbar
local toolbar = plugin:CreateToolbar("Operation REBIRTH")
local installBtn = toolbar:CreateButton("Install Game", "Write every script of the Roblox version into this place", "")
local artBtn = toolbar:CreateButton("Upload Art", "Pick the art packs (roblox/build/art/*.json) to upload to your account and link to the game", "")
installBtn.ClickableWhenViewportHidden = true
local fileBtn = toolbar:CreateButton("Update From File", "Install newer scripts from roblox/build/scripts.json", "")
local allBtn = toolbar:CreateButton("INSTALL EVERYTHING", "Pick scripts.json and every art pack at once: installs the scripts, then uploads any new art", "")
allBtn.ClickableWhenViewportHidden = true
fileBtn.ClickableWhenViewportHidden = true
fileBtn.Click:Connect(function()
	task.spawn(installFromFile)
	fileBtn:SetActive(false)
end)
artBtn.ClickableWhenViewportHidden = true

local function status(text)
	log(text)
end

installBtn.Click:Connect(function()
	install()
	installBtn:SetActive(false)
end)
artBtn.Click:Connect(function()
	task.spawn(function()
		uploadArt(status)
		artBtn:SetActive(false)
	end)
end)
allBtn.Click:Connect(function()
	task.spawn(function()
		installEverything(status)
		allBtn:SetActive(false)
	end)
end)

log(("loaded (version %s): %d scripts.  Use the Operation REBIRTH toolbar: INSTALL EVERYTHING (pick scripts.json + every art pack at once)."):format(MANIFEST.version, #MANIFEST.files))
