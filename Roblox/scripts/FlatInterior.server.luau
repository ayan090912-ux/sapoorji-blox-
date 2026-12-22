-- ServerScriptService/FlatInterior.server.luau
-- Builds a spacious, true human-scale furnished flat interior at Y = 600 (62 x 48 x 14 studs)
-- with warm recessed lighting (Shadows=false), architectural trim, rug, pillows, artwork,
-- kitchen backsplash, and Shukhobrishti lift-lobby corridor.
local Players = game:GetService("Players")
local Lighting = game:GetService("Lighting")

local FLAT_ORIGIN = Vector3.new(0, 600, 0)
local lastEntrance = {}

local function addPrompt(parent, actionText, objectText, cb)
	local pr = Instance.new("ProximityPrompt")
	pr.ActionText = actionText
	pr.ObjectText = objectText
	pr.MaxActivationDistance = 12
	pr.RequiresLineOfSight = false
	pr.Parent = parent
	pr.Triggered:Connect(cb)
	return pr
end

local function buildFlatInterior()
	local existing = workspace:FindFirstChild("FlatInterior")
	if existing then return existing end
	local model = Instance.new("Model")
	model.Name = "FlatInterior"
	model.Parent = workspace

	local function block(name, offset, size, color, mat, castShadow)
		local p = Instance.new("Part")
		p.Name = name
		p.Anchored = true
		p.Size = size
		p.Position = FLAT_ORIGIN + offset
		p.Color = color
		p.Material = mat or Enum.Material.SmoothPlastic
		p.CastShadow = castShadow ~= nil and castShadow or (mat ~= Enum.Material.Neon)
		p.TopSurface = Enum.SurfaceType.Smooth
		p.BottomSurface = Enum.SurfaceType.Smooth
		p.Parent = model
		return p
	end

	local function ceilingLight(name, offset, range, brightness, color)
		local fixture = block(name, offset, Vector3.new(4.2, 0.35, 4.2), color or Color3.fromRGB(255, 244, 224), Enum.Material.Neon, false)
		local pl = Instance.new("PointLight")
		pl.Color = color or Color3.fromRGB(255, 236, 206)
		pl.Brightness = brightness or 1.4
		pl.Range = math.min(28, range or 26)
		pl.Shadows = false -- per roblox-skills: avoid costly shadow passes on indoor fill lights
		pl.Parent = fixture
		return fixture
	end

	-- Spacious human-scale shell (62 x 48 x 14 studs)
	block("Floor", Vector3.new(0, 0, 0), Vector3.new(62, 1, 48), Color3.fromRGB(218, 198, 170), Enum.Material.WoodPlanks)
	block("Ceiling", Vector3.new(0, 14, 0), Vector3.new(62, 1, 48), Color3.fromRGB(246, 244, 238))
	block("WallNorth", Vector3.new(0, 7, -24), Vector3.new(62, 14, 1.2), Color3.fromRGB(240, 235, 224), Enum.Material.Plaster)
	block("WallSouth", Vector3.new(0, 7, 24), Vector3.new(62, 14, 1.2), Color3.fromRGB(240, 235, 224), Enum.Material.Plaster)
	block("WallWest", Vector3.new(-31, 7, 0), Vector3.new(1.2, 14, 48), Color3.fromRGB(230, 225, 214), Enum.Material.Plaster)
	block("WallEast", Vector3.new(31, 7, 0), Vector3.new(1.2, 14, 48), Color3.fromRGB(230, 225, 214), Enum.Material.Plaster)
	-- Baseboard skirting & cornice trim for crisp depth
	block("BaseboardN", Vector3.new(0, 0.9, -23.3), Vector3.new(61, 0.8, 0.3), Color3.fromRGB(112, 86, 62), Enum.Material.Wood, false)
	block("BaseboardW", Vector3.new(-30.3, 0.9, 0), Vector3.new(0.3, 0.8, 47), Color3.fromRGB(112, 86, 62), Enum.Material.Wood, false)
	block("BaseboardE", Vector3.new(30.3, 0.9, 0), Vector3.new(0.3, 0.8, 47), Color3.fromRGB(112, 86, 62), Enum.Material.Wood, false)
	-- Bedroom divider wall with wide doorway
	block("BedroomWallL", Vector3.new(2, 7, -14), Vector3.new(1.0, 14, 20), Color3.fromRGB(234, 229, 219), Enum.Material.Plaster)
	-- Sunlit window panel overlooking township sky
	local win = block("LivingWindow", Vector3.new(-30.25, 7.6, -2), Vector3.new(0.28, 6.8, 16), Color3.fromRGB(186, 222, 248), Enum.Material.Neon, false)
	win.Transparency = 0.25
	block("WindowFrame", Vector3.new(-30.15, 4.1, -2), Vector3.new(0.45, 0.35, 16.6), Color3.fromRGB(72, 76, 82), Enum.Material.Metal, false)
	block("WindowMullion", Vector3.new(-30.15, 7.6, -2), Vector3.new(0.42, 6.8, 0.32), Color3.fromRGB(72, 76, 82), Enum.Material.Metal, false)

	-- Warm woven living rug & framed wall artwork
	block("LivingRug", Vector3.new(-16, 0.56, 2), Vector3.new(20, 0.14, 16), Color3.fromRGB(188, 164, 134), Enum.Material.Fabric, false)
	block("WallArtFrame", Vector3.new(-16, 8.2, -23.25), Vector3.new(10.6, 5.8, 0.3), Color3.fromRGB(78, 56, 38), Enum.Material.Wood, false)
	block("WallArtCanvas", Vector3.new(-16, 8.2, -23.08), Vector3.new(9.6, 4.8, 0.15), Color3.fromRGB(204, 124, 86), Enum.Material.SmoothPlastic, false)

	-- Recessed ceiling fixtures (living, bedroom, kitchen, corridor)
	ceilingLight("LivingLight", Vector3.new(-15, 13.35, 1), 28, 1.5)
	ceilingLight("BedroomLight", Vector3.new(16, 13.35, -10), 26, 1.35)
	ceilingLight("KitchenLight", Vector3.new(17, 13.35, 15), 24, 1.45, Color3.fromRGB(255, 250, 238))
	ceilingLight("CorridorLightA", Vector3.new(-12, 13.35, 34), 26, 1.25)
	ceilingLight("CorridorLightB", Vector3.new(12, 13.35, 34), 26, 1.25)

	-- Living Room: Sofa + Pillows + Seat + Coffee Table + TV Unit
	block("Sofa", Vector3.new(-16, 2, -6), Vector3.new(14, 3, 5), Color3.fromRGB(64, 108, 146), Enum.Material.Fabric)
	block("SofaBack", Vector3.new(-16, 4.0, -8.1), Vector3.new(14, 2.8, 1.1), Color3.fromRGB(56, 96, 132), Enum.Material.Fabric)
	block("PillowL", Vector3.new(-21, 4.0, -6.8), Vector3.new(2.2, 1.8, 0.8), Color3.fromRGB(238, 224, 198), Enum.Material.Fabric, false)
	block("PillowR", Vector3.new(-11, 4.0, -6.8), Vector3.new(2.2, 1.8, 0.8), Color3.fromRGB(214, 132, 82), Enum.Material.Fabric, false)
	local sofaSeat = Instance.new("Seat")
	sofaSeat.Anchored = true
	sofaSeat.Size = Vector3.new(4, 0.8, 3)
	sofaSeat.Position = FLAT_ORIGIN + Vector3.new(-16, 3.6, -6)
	sofaSeat.Transparency = 1
	sofaSeat.Parent = model
	block("CoffeeTable", Vector3.new(-16, 1.5, 2), Vector3.new(8, 1.5, 4), Color3.fromRGB(148, 106, 68), Enum.Material.Wood)
	block("TVConsole", Vector3.new(-16, 1.8, 14), Vector3.new(12, 2.4, 2.5), Color3.fromRGB(54, 48, 44), Enum.Material.Wood)
	block("TVScreen", Vector3.new(-16, 6.2, 14.2), Vector3.new(10, 5.6, 0.4), Color3.fromRGB(20, 24, 30), Enum.Material.Glass, false)

	-- Master Bedroom: Human-scale Bed + Headboard + Blanket + Pillows + Sleep Prompt + Wardrobe
	block("BedFrame", Vector3.new(17, 1.6, -12), Vector3.new(10.4, 2.2, 13.4), Color3.fromRGB(134, 92, 58), Enum.Material.Wood)
	block("Headboard", Vector3.new(17, 4.8, -18.5), Vector3.new(10.6, 4.6, 0.8), Color3.fromRGB(112, 76, 48), Enum.Material.Wood)
	local mattress = block("BedMattress", Vector3.new(17, 3.0, -12), Vector3.new(9.4, 1.1, 12.2), Color3.fromRGB(246, 247, 250), Enum.Material.Fabric)
	block("Blanket", Vector3.new(17, 3.62, -9.2), Vector3.new(9.6, 0.36, 6.8), Color3.fromRGB(92, 132, 122), Enum.Material.Fabric, false)
	block("BedPillowL", Vector3.new(14.5, 3.85, -16.4), Vector3.new(3.4, 0.65, 2.0), Color3.fromRGB(252, 250, 246), Enum.Material.Fabric, false)
	block("BedPillowR", Vector3.new(19.5, 3.85, -16.4), Vector3.new(3.4, 0.65, 2.0), Color3.fromRGB(252, 250, 246), Enum.Material.Fabric, false)
	addPrompt(mattress, "Sleep (Morning)", "Bed", function(player)
		Lighting.ClockTime = 14.2
		Lighting.Brightness = 2.2
		local char = player.Character
		local hrp = char and char:FindFirstChild("HumanoidRootPart")
		if hrp then hrp.CFrame = CFrame.new(FLAT_ORIGIN + Vector3.new(17, 5, -12)) end
	end)

	local wardrobe = block("Wardrobe", Vector3.new(27, 5.5, -20), Vector3.new(5, 10, 3.5), Color3.fromRGB(122, 86, 58), Enum.Material.Wood)
	addPrompt(wardrobe, "Change Look", "Wardrobe", function(player)
		local char = player.Character
		if not char then return end
		local bc = char:FindFirstChildOfClass("BodyColors")
		if bc then
			local palette = { Color3.fromRGB(59, 130, 246), Color3.fromRGB(239, 68, 68), Color3.fromRGB(16, 185, 129), Color3.fromRGB(168, 85, 247) }
			bc.TorsoColor3 = palette[math.random(1, #palette)]
		end
	end)

	-- Study Desk
	local desk = block("StudyDesk", Vector3.new(12, 2.2, 4), Vector3.new(8, 3.2, 4), Color3.fromRGB(144, 106, 72), Enum.Material.Wood)
	addPrompt(desk, "Study / Work", "Desk", function() end)

	-- Full Kitchen Counter + Backsplash + Upper Cabinets + Make Chai Prompt
	local counter = block("KitchenCounter", Vector3.new(17, 2.2, 18), Vector3.new(18, 3.4, 4.2), Color3.fromRGB(78, 86, 96), Enum.Material.Concrete)
	block("KitchenTop", Vector3.new(17, 4.02, 18), Vector3.new(18.2, 0.28, 4.4), Color3.fromRGB(224, 222, 218), Enum.Material.Concrete, false)
	block("Backsplash", Vector3.new(17, 6.2, 20.1), Vector3.new(18, 4.0, 0.25), Color3.fromRGB(218, 214, 204), Enum.Material.SmoothPlastic, false)
	block("UpperCabinets", Vector3.new(17, 9.5, 19.3), Vector3.new(18, 3.2, 1.8), Color3.fromRGB(152, 118, 84), Enum.Material.Wood)
	block("UnderCabGlow", Vector3.new(17, 7.82, 19.2), Vector3.new(14, 0.14, 0.22), Color3.fromRGB(255, 236, 196), Enum.Material.Neon, false)
	addPrompt(counter, "Make Fresh Chai", "Kitchen", function(player)
		if player.Backpack:FindFirstChild("Homemade Chai") then return end
		local tool = Instance.new("Tool")
		tool.Name = "Homemade Chai"
		tool.RequiresHandle = true
		local handle = Instance.new("Part")
		handle.Name = "Handle"
		handle.Size = Vector3.new(0.8, 1.0, 0.8)
		handle.Color = Color3.fromRGB(189, 96, 47)
		handle.Material = Enum.Material.SmoothPlastic
		handle.Parent = tool
		tool.Parent = player.Backpack
	end)

	-- Exit door opening into authentic Shukhobrishti lift-lobby corridor
	local exitDoor = block("ExitDoor", Vector3.new(-2, 4.8, 23.2), Vector3.new(6.5, 9.6, 1.2), Color3.fromRGB(118, 74, 44), Enum.Material.Wood)
	addPrompt(exitDoor, "Back Outside", "Exit Flat", function(player)
		local char = player.Character
		local hrp = char and char:FindFirstChild("HumanoidRootPart")
		if hrp then
			local target = lastEntrance[player.UserId] or Vector3.new(0, 5, 0)
			hrp.CFrame = CFrame.new(target + Vector3.new(0, 3, 0))
		end
	end)

	-- Shukhobrishti typical double-loaded corridor & lift lobby outside the flat door
	block("CorridorFloor", Vector3.new(0, 0, 34), Vector3.new(62, 1, 20), Color3.fromRGB(229, 223, 210), Enum.Material.Concrete)
	block("CorridorRunner", Vector3.new(0, 0.55, 34), Vector3.new(44, 0.12, 6), Color3.fromRGB(209, 186, 154), Enum.Material.Concrete, false)
	block("CorridorBorderN", Vector3.new(0, 0.56, 25.5), Vector3.new(62, 0.12, 2.2), Color3.fromRGB(89, 83, 76), Enum.Material.Concrete, false)
	block("CorridorBorderS", Vector3.new(0, 0.56, 42.5), Vector3.new(62, 0.12, 2.2), Color3.fromRGB(89, 83, 76), Enum.Material.Concrete, false)
	block("CorridorWallS", Vector3.new(0, 7, 44), Vector3.new(62, 14, 1.2), Color3.fromRGB(235, 229, 218), Enum.Material.Plaster)
	block("CorridorCeiling", Vector3.new(0, 14, 34), Vector3.new(62, 1, 20), Color3.fromRGB(246, 245, 240))
	block("FireHoseCabinet", Vector3.new(-22, 5.5, 43.2), Vector3.new(3.2, 4.6, 0.8), Color3.fromRGB(184, 41, 36))
	block("NoticeBoard", Vector3.new(0, 6.2, 43.2), Vector3.new(6.8, 4.2, 0.4), Color3.fromRGB(31, 63, 54))
	block("ElectricalDB", Vector3.new(22, 5.8, 43.2), Vector3.new(3.8, 5.8, 0.6), Color3.fromRGB(111, 117, 114), Enum.Material.Metal)
	block("LiftDoorA", Vector3.new(-10, 4.8, 43.2), Vector3.new(5.5, 9.2, 0.5), Color3.fromRGB(158, 165, 160), Enum.Material.Metal)
	block("LiftDoorB", Vector3.new(10, 4.8, 43.2), Vector3.new(5.5, 9.2, 0.5), Color3.fromRGB(158, 165, 160), Enum.Material.Metal)
	block("ExitSign", Vector3.new(-2, 10.6, 24.7), Vector3.new(2.8, 0.9, 0.25), Color3.fromRGB(32, 178, 96), Enum.Material.Neon, false)

	return model
end

buildFlatInterior()

-- Wire every residential entrance ProximityPrompt
local township = workspace:FindFirstChild("Township")
if township then
	for _, prompt in ipairs(township:GetDescendants()) do
		if prompt:IsA("ProximityPrompt") then
			prompt.Triggered:Connect(function(player)
				local char = player.Character
				local hrp = char and char:FindFirstChild("HumanoidRootPart")
				if not hrp then return end
				lastEntrance[player.UserId] = hrp.Position
				local ls = player:FindFirstChild("leaderstats")
				if ls and ls:FindFirstChild("Flats") then
					ls.Flats.Value += 1
				end
				hrp.CFrame = CFrame.new(FLAT_ORIGIN + Vector3.new(-2, 4.5, 16))
			end)
		end
	end
end

Players.PlayerRemoving:Connect(function(player)
	lastEntrance[player.UserId] = nil
end)
