-- ServerScriptService/WorldSetup.server.luau
-- Sets up leaderstats (Flats, Stars), smooth TweenService lighting moods (per roblox-skills),
-- GlobalWind, snack stalls, pet particles, Battle Arena M416 tool, and collectible stars.
local Players = game:GetService("Players")
local Lighting = game:GetService("Lighting")
local TweenService = game:GetService("TweenService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

-- Prefer modern LightingStyle API in Studio/live (avoids deprecated Technology write)
pcall(function()
	Lighting.LightingStyle = Enum.LightingStyle.Realistic
	Lighting.PrioritizeLightingQuality = true
end)
pcall(function()
	workspace.GlobalWind = Vector3.new(6, 0, 2)
end)

local atmo = Lighting:FindFirstChildOfClass("Atmosphere")
local grade = Lighting:FindFirstChild("ColorGrade") or Lighting:FindFirstChildOfClass("ColorCorrectionEffect")
local bloom = Lighting:FindFirstChildOfClass("BloomEffect")
local sunRays = Lighting:FindFirstChildOfClass("SunRaysEffect")

local remotes = Instance.new("Folder")
remotes.Name = "ShukhobrishtiRemotes"
remotes.Parent = ReplicatedStorage

local setTimeEvent = Instance.new("RemoteEvent")
setTimeEvent.Name = "SetTimeOfDay"
setTimeEvent.Parent = remotes

local teleportFlatEvent = Instance.new("RemoteEvent")
teleportFlatEvent.Name = "TeleportFlat"
teleportFlatEvent.Parent = remotes

Players.PlayerAdded:Connect(function(player)
	local ls = Instance.new("Folder")
	ls.Name = "leaderstats"
	ls.Parent = player

	local flats = Instance.new("IntValue")
	flats.Name = "Flats"
	flats.Value = 0
	flats.Parent = ls

	local stars = Instance.new("IntValue")
	stars.Name = "Stars"
	stars.Value = 0
	stars.Parent = ls
end)

-- Balanced lighting moods tuned per roblox-skills (readable night, warm dusk, anti-bleed bloom)
local PRESETS = {
	day = {
		clock = 14.2,
		brightness = 2.2,
		exposure = 0.05,
		diffuse = 0.65,
		specular = 0.75,
		ambient = Color3.fromRGB(132, 152, 174),
		outdoor = Color3.fromRGB(168, 194, 224),
		shiftTop = Color3.fromRGB(255, 246, 226),
		atmoDensity = 0.18,
		atmoHaze = 0.65,
		atmoColor = Color3.fromRGB(186, 220, 248),
		atmoDecay = Color3.fromRGB(224, 212, 198),
		gradeTint = Color3.fromRGB(255, 251, 244),
		gradeSat = 0.14,
		gradeCon = 0.04,
		bloomInt = 0.22,
		sunRaysInt = 0.06,
		lamps = false,
	},
	sunset = {
		clock = 17.65,
		brightness = 1.95,
		exposure = -0.05,
		diffuse = 0.24, -- keeps surfaces warm instead of grey-navy at dusk
		specular = 0.65,
		ambient = Color3.fromRGB(154, 114, 98),
		outdoor = Color3.fromRGB(224, 158, 116),
		shiftTop = Color3.fromRGB(255, 194, 128),
		atmoDensity = 0.24,
		atmoHaze = 1.25,
		atmoColor = Color3.fromRGB(238, 166, 122),
		atmoDecay = Color3.fromRGB(188, 102, 82),
		gradeTint = Color3.fromRGB(255, 238, 222),
		gradeSat = 0.16,
		gradeCon = 0.05,
		bloomInt = 0.26,
		sunRaysInt = 0.12,
		lamps = true,
	},
	night = {
		clock = 21.8,
		brightness = 1.85, -- keeps world readable instead of crushing into dark blobs
		exposure = 0.12,
		diffuse = 0.35,
		specular = 0.45,
		ambient = Color3.fromRGB(96, 112, 140),
		outdoor = Color3.fromRGB(124, 142, 172),
		shiftTop = Color3.fromRGB(150, 176, 224),
		atmoDensity = 0.14,
		atmoHaze = 0.85,
		atmoColor = Color3.fromRGB(56, 74, 108),
		atmoDecay = Color3.fromRGB(38, 48, 76),
		gradeTint = Color3.fromRGB(236, 242, 255),
		gradeSat = -0.1,
		gradeCon = 0.0, -- no dark crushing contrast at night
		bloomInt = 0.28,
		sunRaysInt = 0.0,
		lamps = true,
	},
}

local function setLampState(on)
	local folder = workspace:FindFirstChild("StreetLamps")
	if not folder then return end
	for _, d in ipairs(folder:GetDescendants()) do
		if d:IsA("Light") then
			d.Enabled = on
		elseif d:IsA("BasePart") and d.Name == "LampBulb" then
			d.Material = on and Enum.Material.Neon or Enum.Material.SmoothPlastic
			d.Color = on and Color3.fromRGB(255, 214, 138) or Color3.fromRGB(232, 226, 212)
		end
	end
end

local currentMood = "day"
local function applyMood(mode, instant)
	local p = PRESETS[mode]
	if not p then return end
	currentMood = mode
	Lighting:SetAttribute("Mood", mode)
	local info = TweenInfo.new(instant and 0 or 0.75, Enum.EasingStyle.Sine, Enum.EasingDirection.Out)
	TweenService:Create(Lighting, info, {
		ClockTime = p.clock,
		Brightness = p.brightness,
		ExposureCompensation = p.exposure,
		EnvironmentDiffuseScale = p.diffuse,
		EnvironmentSpecularScale = p.specular,
		Ambient = p.ambient,
		OutdoorAmbient = p.outdoor,
		ColorShift_Top = p.shiftTop,
	}):Play()
	if atmo then
		TweenService:Create(atmo, info, {
			Density = p.atmoDensity,
			Haze = p.atmoHaze,
			Color = p.atmoColor,
			Decay = p.atmoDecay,
		}):Play()
	end
	if grade then
		TweenService:Create(grade, info, {
			TintColor = p.gradeTint,
			Saturation = p.gradeSat,
			Contrast = p.gradeCon,
		}):Play()
	end
	if bloom then
		TweenService:Create(bloom, info, { Intensity = p.bloomInt }):Play()
	end
	if sunRays then
		TweenService:Create(sunRays, info, { Intensity = p.sunRaysInt }):Play()
	end
	setLampState(p.lamps)
end

applyMood("day", true)

setTimeEvent.OnServerEvent:Connect(function(_player, mode)
	if PRESETS[mode] and mode ~= currentMood then
		applyMood(mode, false)
	end
end)

-- Helper to give a handheld snack Tool
local function giveSnack(player, snackName, handleColor)
	local existing = player.Backpack:FindFirstChild(snackName)
	if existing then return end
	local tool = Instance.new("Tool")
	tool.Name = snackName
	tool.RequiresHandle = true

	local handle = Instance.new("Part")
	handle.Name = "Handle"
	handle.Size = Vector3.new(0.8, 1.0, 0.8)
	handle.Color = handleColor
	handle.Material = Enum.Material.SmoothPlastic
	handle.Parent = tool

	tool.Parent = player.Backpack
end

-- Wire snack stalls
local shopsFolder = workspace:FindFirstChild("Shops")
if shopsFolder then
	for _, shop in ipairs(shopsFolder:GetChildren()) do
		local prompt = shop:FindFirstChildWhichIsA("ProximityPrompt", true)
		if prompt then
			prompt.Triggered:Connect(function(player)
				local isCake = string.find(shop.Name, "Cake") ~= nil
				if isCake then
					giveSnack(player, "Chocolate Cake", Color3.fromRGB(117, 56, 27))
				elseif string.find(shop.Name, "juice") ~= nil then
					giveSnack(player, "Nimbu Pani", Color3.fromRGB(213, 218, 116))
				elseif string.find(shop.Name, "snacks") ~= nil then
					giveSnack(player, "Singara", Color3.fromRGB(227, 154, 52))
				else
					giveSnack(player, "Masala Chai", Color3.fromRGB(189, 96, 47))
				end
			end)
		end
	end
end

-- Wire petting Street Dogs & Street Cats (additive short-lived heart bursts, LightInfluence 0)
local petsFolder = workspace:FindFirstChild("PetsAndWildlife")
if petsFolder then
	for _, prompt in ipairs(petsFolder:GetDescendants()) do
		if prompt:IsA("ProximityPrompt") then
			prompt.Triggered:Connect(function(_player)
				local part = prompt.Parent
				if not part or not part:IsA("BasePart") then return end
				local pe = Instance.new("ParticleEmitter")
				pe.Color = ColorSequence.new({
					ColorSequenceKeypoint.new(0, Color3.fromRGB(255, 190, 210)),
					ColorSequenceKeypoint.new(1, Color3.fromRGB(255, 68, 118)),
				})
				pe.LightEmission = 0.85
				pe.LightInfluence = 0
				pe.Size = NumberSequence.new({
					NumberSequenceKeypoint.new(0, 0.35),
					NumberSequenceKeypoint.new(0.4, 0.72),
					NumberSequenceKeypoint.new(1, 0),
				})
				pe.Lifetime = NumberRange.new(0.45, 0.75)
				pe.Rate = 0
				pe.Speed = NumberRange.new(2.5, 4.5)
				pe.SpreadAngle = Vector2.new(35, 35)
				pe.Parent = part
				pe:Emit(10)
				task.delay(1.0, function() pe:Destroy() end)
			end)
		end
	end
end

-- Wire Battle Arena lobby prompt: hands player a silhouette-clear M416 rifle
local arenaFolder = workspace:FindFirstChild("BattleArena")
if arenaFolder then
	local lobby = arenaFolder:FindFirstChild("BattleArena_Lobby")
	local enterPr = lobby and lobby:FindFirstChildWhichIsA("ProximityPrompt", true)
	if enterPr then
		enterPr.Triggered:Connect(function(player)
			if player.Backpack:FindFirstChild("M416") then return end
			local tool = Instance.new("Tool")
			tool.Name = "M416"
			tool.RequiresHandle = true
			local h = Instance.new("Part")
			h.Name = "Handle"
			h.Size = Vector3.new(0.32, 0.48, 2.2)
			h.Color = Color3.fromRGB(48, 54, 62)
			h.Material = Enum.Material.Metal
			h.Parent = tool
			local barrel = Instance.new("Part")
			barrel.Size = Vector3.new(0.16, 0.16, 1.35)
			barrel.Color = Color3.fromRGB(32, 36, 42)
			barrel.Material = Enum.Material.Metal
			barrel.CanCollide = false
			barrel.Massless = true
			barrel.CFrame = h.CFrame * CFrame.new(0, 0.12, -1.55)
			barrel.Parent = tool
			local weld = Instance.new("WeldConstraint")
			weld.Part0 = h
			weld.Part1 = barrel
			weld.Parent = barrel
			local mag = Instance.new("Part")
			mag.Size = Vector3.new(0.22, 0.65, 0.34)
			mag.Color = Color3.fromRGB(28, 32, 36)
			mag.Material = Enum.Material.Metal
			mag.CanCollide = false
			mag.Massless = true
			mag.CFrame = h.CFrame * CFrame.new(0, -0.45, -0.25)
			mag.Parent = tool
			local weldM = Instance.new("WeldConstraint")
			weldM.Part0 = h
			weldM.Part1 = mag
			weldM.Parent = mag
			tool.Parent = player.Backpack
		end)
	end
end

-- Wire collectible Garden Trail Stars with gentle float tween
local starsFolder = workspace:FindFirstChild("GardenStars")
if starsFolder then
	for i, star in ipairs(starsFolder:GetChildren()) do
		if star:IsA("BasePart") then
			local baseY = star.Position.Y
			TweenService:Create(
				star,
				TweenInfo.new(1.6 + (i % 3) * 0.25, Enum.EasingStyle.Sine, Enum.EasingDirection.InOut, -1, true),
				{ Position = Vector3.new(star.Position.X, baseY + 1.15, star.Position.Z) }
			):Play()
			local claimed = {}
			star.Touched:Connect(function(hit)
				local player = Players:GetPlayerFromCharacter(hit.Parent)
				if not player or claimed[player.UserId] then return end
				claimed[player.UserId] = true
				local ls = player:FindFirstChild("leaderstats")
				if ls and ls:FindFirstChild("Stars") then
					ls.Stars.Value += 1
				end
				local orig = star.Transparency
				star.Transparency = 0.78
				task.delay(2, function()
					star.Transparency = orig
					claimed[player.UserId] = nil
				end)
			end)
		end
	end
end
