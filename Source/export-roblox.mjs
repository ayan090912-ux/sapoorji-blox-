// Exports Neighbourhood · Shukhobrishti into a complete, ready-to-open
// Roblox Studio Place package: Roblox/Shukhobrishti.rbxlx + standalone Luau scripts.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  spawn,
  buildings,
  roads,
  minor,
  lake,
  landmarks,
  stops,
  rides,
  footways,
} from './src/layout.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, '../Roblox');
const scriptsDir = path.join(outDir, 'scripts');

// Scale: 1 game unit -> 2.8 Roblox studs, centered on Garden Walk spawn
const SCALE = 2.8;
const OX = spawn.x;
const OZ = spawn.z;
const toX = (x) => (x - OX) * SCALE;
const toZ = (z) => (z - OZ) * SCALE;

let refCounter = 1;
const nextRef = () => `RBX${refCounter++}`;

const escXml = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');

const cdata = (s) => `<![CDATA[${String(s).replaceAll(']]>', ']]]]><![CDATA[>')}]]>`;

// Pack #rrggbb into Roblox Color3uint8 unsigned 32-bit integer (0xFFRRGGBB)
function hexToU32(hex) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return ((0xff000000 | (r << 16) | (g << 8) | b) >>> 0);
}

// Roblox Enum.Material tokens
const MAT = {
  Plastic: 256,
  SmoothPlastic: 272,
  Neon: 288,
  Wood: 512,
  WoodPlanks: 528,
  Concrete: 816,
  Brick: 848,
  Metal: 1088,
  Grass: 1280,
  LeafyGrass: 1284,
  Asphalt: 1376,
  Plaster: 2310,
  Glass: 1568,
  Water: 2048,
};

function cframeXml(x, y, z, yaw = 0) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return `<CoordinateFrame name="CFrame"><X>${x.toFixed(2)}</X><Y>${y.toFixed(2)}</Y><Z>${z.toFixed(2)}</Z><R00>${c.toFixed(5)}</R00><R01>0</R01><R02>${s.toFixed(5)}</R02><R10>0</R10><R11>1</R11><R12>0</R12><R20>${(-s).toFixed(5)}</R20><R21>0</R21><R22>${c.toFixed(5)}</R22></CoordinateFrame>`;
}

function partXml({
  name,
  x,
  y,
  z,
  sx,
  sy,
  sz,
  color = '#d8dde3',
  material = MAT.SmoothPlastic,
  transparency = 0,
  canCollide = true,
  canQuery = true,
  castShadow = undefined,
  yaw = 0,
  shape = 1, // 1=Block, 2=Cylinder, 0=Ball
  children = '',
}) {
  const shadow = castShadow !== undefined ? castShadow : (sy > 2 && material !== MAT.Neon && transparency < 0.25);
  return `<Item class="Part" referent="${nextRef()}"><Properties>
<string name="Name">${escXml(name)}</string>
<bool name="Anchored">true</bool>
<bool name="CanCollide">${canCollide}</bool>
<bool name="CanQuery">${canQuery}</bool>
<bool name="CanTouch">${canCollide}</bool>
<bool name="CastShadow">${shadow}</bool>
<Color3uint8 name="Color3uint8">${hexToU32(color)}</Color3uint8>
<token name="Material">${material}</token>
<float name="Transparency">${transparency}</float>
<token name="Shape">${shape}</token>
<token name="TopSurface">0</token>
<token name="BottomSurface">0</token>
${cframeXml(x, y, z, yaw)}
<Vector3 name="size"><X>${sx.toFixed(2)}</X><Y>${sy.toFixed(2)}</Y><Z>${sz.toFixed(2)}</Z></Vector3>
</Properties>${children}</Item>`;
}

function lightXml(cls, name, { color = '#ffd99e', brightness = 2.5, range = 36, shadows = false }) {
  return `<Item class="${cls}" referent="${nextRef()}"><Properties>
<string name="Name">${escXml(name)}</string>
<Color3 name="Color"><R>${(parseInt(color.slice(1,3),16)/255).toFixed(3)}</R><G>${(parseInt(color.slice(3,5),16)/255).toFixed(3)}</G><B>${(parseInt(color.slice(5,7),16)/255).toFixed(3)}</B></Color3>
<float name="Brightness">${brightness}</float>
<float name="Range">${Math.min(60, range)}</float>
<bool name="Shadows">${shadows}</bool>
<bool name="Enabled">true</bool>
</Properties></Item>`;
}

function folderXml(name, children) {
  return `<Item class="Folder" referent="${nextRef()}"><Properties><string name="Name">${escXml(name)}</string></Properties>${children}</Item>`;
}

function modelXml(name, children) {
  return `<Item class="Model" referent="${nextRef()}"><Properties><string name="Name">${escXml(name)}</string></Properties>${children}</Item>`;
}

function scriptXml(cls, name, source) {
  return `<Item class="${cls}" referent="${nextRef()}"><Properties><string name="Name">${escXml(name)}</string><ProtectedString name="Source">${cdata(source)}</ProtectedString></Properties></Item>`;
}

function stringValXml(name, value) {
  return `<Item class="StringValue" referent="${nextRef()}"><Properties><string name="Name">${escXml(name)}</string><string name="Value">${escXml(value)}</string></Properties></Item>`;
}

function intValXml(name, value) {
  return `<Item class="IntValue" referent="${nextRef()}"><Properties><string name="Name">${escXml(name)}</string><int name="Value">${value}</int></Properties></Item>`;
}

function promptXml(actionText, objectText, maxDist = 14) {
  return `<Item class="ProximityPrompt" referent="${nextRef()}"><Properties>
<string name="Name">InteractPrompt</string>
<string name="ActionText">${escXml(actionText)}</string>
<string name="ObjectText">${escXml(objectText)}</string>
<float name="MaxActivationDistance">${maxDist}</float>
<float name="HoldDuration">0</float>
<bool name="RequiresLineOfSight">false</bool>
</Properties></Item>`;
}

// ---------------------------------------------------------------------------
// Luau Scripts (embedded inside .rbxlx AND written to Roblox/scripts/)
// ---------------------------------------------------------------------------
const configLuau = `-- ReplicatedStorage/TownshipConfig.luau
-- Generated from Source/src/layout.js
local TownshipConfig = {}

TownshipConfig.Scale = ${SCALE}
TownshipConfig.Spawn = Vector3.new(0, 4, 0)

TownshipConfig.Landmarks = {
${landmarks
  .slice(0, 20)
  .map(
    (l) =>
      `  { name = ${JSON.stringify(l.name)}, pos = Vector3.new(${toX(l.x).toFixed(1)}, 4, ${toZ(l.z).toFixed(1)}) },`
  )
  .join('\n')}
}

TownshipConfig.Snacks = {
  { id = "MasalaChai", label = "Masala Chai", color = Color3.fromRGB(189, 96, 47) },
  { id = "NimbuPani", label = "Nimbu Pani", color = Color3.fromRGB(213, 218, 116) },
  { id = "Singara", label = "Singara", color = Color3.fromRGB(227, 154, 52) },
  { id = "ChocolateCake", label = "Chocolate Cake", color = Color3.fromRGB(117, 56, 27) },
}

return TownshipConfig
`;

const worldSetupLuau = `-- ServerScriptService/WorldSetup.server.luau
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
`;

const flatInteriorLuau = `-- ServerScriptService/FlatInterior.server.luau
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
`;

const clientHudLuau = `-- StarterPlayer/StarterPlayerScripts/RobloxClient.client.luau
-- Client HUD & feel tuned per roblox-skills:
-- BuilderSans + tabular Nunito (no deprecated Gotham fonts), DeviceSafeInsets, ScaledSize UIStroke,
-- GTA 5 radar with road overlay/chevron/N badge/live bars, coyote-time jump + snappier fall gravity,
-- and smooth indoor ambient tweening when visiting a flat.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local TweenService = game:GetService("TweenService")
local Lighting = game:GetService("Lighting")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local player = Players.LocalPlayer
local remotes = ReplicatedStorage:WaitForChild("ShukhobrishtiRemotes", 10)
local setTimeEvent = remotes and remotes:WaitForChild("SetTimeOfDay", 5)
local atmo = Lighting:FindFirstChildOfClass("Atmosphere")

local FONT_UI = Font.new("rbxasset://fonts/families/BuilderSans.json", Enum.FontWeight.Bold)
local FONT_NUM = Font.new("rbxasset://fonts/families/Nunito.json", Enum.FontWeight.Bold) -- equal-width digits

local sprinting = false
local stamina = 1
local canDoubleJump = true
local lastGrounded = os.clock()
local COYOTE_SECONDS = 0.1
local baseFov = 70
local curFovOffset = 0
local inFlat = false
local savedOutdoor = nil

local function emitJumpPuff(hrp)
	local pe = Instance.new("ParticleEmitter")
	pe.Color = ColorSequence.new(Color3.fromRGB(240, 246, 255))
	pe.LightInfluence = 0.25
	pe.Size = NumberSequence.new({
		NumberSequenceKeypoint.new(0, 0.55),
		NumberSequenceKeypoint.new(1, 1.85),
	})
	pe.Transparency = NumberSequence.new({
		NumberSequenceKeypoint.new(0, 0.25),
		NumberSequenceKeypoint.new(1, 1),
	})
	pe.Lifetime = NumberRange.new(0.22, 0.35)
	pe.Rate = 0
	pe.Speed = NumberRange.new(4, 7)
	pe.SpreadAngle = Vector2.new(85, 85)
	pe.EmissionDirection = Enum.NormalId.Bottom
	pe.Parent = hrp
	pe:Emit(10)
	task.delay(0.5, function() pe:Destroy() end)
end

local function attachJumpFeel(char)
	local hum = char:WaitForChild("Humanoid")
	local hrp = char:WaitForChild("HumanoidRootPart")
	hum.WalkSpeed = 16

	-- Faster fall gravity (snappier non-floaty jump per roblox-feel-audio-vfx section 6)
	local att = hrp:FindFirstChild("JumpFeelAtt") or Instance.new("Attachment")
	att.Name = "JumpFeelAtt"
	att.Parent = hrp
	local vf = hrp:FindFirstChild("FallGravityForce") or Instance.new("VectorForce")
	vf.Name = "FallGravityForce"
	vf.Attachment0 = att
	vf.RelativeTo = Enum.ActuatorRelativeTo.World
	vf.ApplyAtCenterOfMass = true
	vf.Force = Vector3.zero
	vf.Parent = hrp

	hum.StateChanged:Connect(function(_old, new)
		if new == Enum.HumanoidStateType.Landed or new == Enum.HumanoidStateType.Running then
			canDoubleJump = true
			lastGrounded = os.clock()
		end
	end)
end

if player.Character then attachJumpFeel(player.Character) end
player.CharacterAdded:Connect(attachJumpFeel)

UserInputService.InputBegan:Connect(function(input, gpe)
	if gpe then return end
	if input.KeyCode == Enum.KeyCode.LeftShift or input.KeyCode == Enum.KeyCode.RightShift then
		sprinting = stamina > 0.12
		local hum = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
		if hum and sprinting then hum.WalkSpeed = 28 end
	elseif input.KeyCode == Enum.KeyCode.Space then
		local char = player.Character
		local hum = char and char:FindFirstChildOfClass("Humanoid")
		local hrp = char and char:FindFirstChild("HumanoidRootPart")
		if not hum or not hrp then return end
		local state = hum:GetState()
		if state == Enum.HumanoidStateType.Freefall then
			if (os.clock() - lastGrounded) <= COYOTE_SECONDS then
				lastGrounded = 0
				hum:ChangeState(Enum.HumanoidStateType.Jumping)
			elseif canDoubleJump then
				canDoubleJump = false
				hum:ChangeState(Enum.HumanoidStateType.Jumping)
				emitJumpPuff(hrp)
			end
		end
	end
end)

UserInputService.InputEnded:Connect(function(input)
	if input.KeyCode == Enum.KeyCode.LeftShift or input.KeyCode == Enum.KeyCode.RightShift then
		sprinting = false
		local hum = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
		if hum then hum.WalkSpeed = 16 end
	end
end)

-- Safe-inset Roblox topbar pill UI with ScaledSize UIStroke & BuilderSans typography
local gui = Instance.new("ScreenGui")
gui.Name = "ShukhobrishtiHUD"
gui.ResetOnSpawn = false
gui.ScreenInsets = Enum.ScreenInsets.DeviceSafeInsets
gui.Parent = player:WaitForChild("PlayerGui")

local function addStroke(parent, color, thickness, transparency)
	local st = Instance.new("UIStroke")
	st.Color = color
	st.Thickness = thickness
	st.Transparency = transparency or 0.55
	st.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
	st.Parent = parent
	return st
end

local bar = Instance.new("Frame")
bar.Size = UDim2.new(0, 326, 0, 40)
bar.Position = UDim2.new(0.5, -163, 0, 10)
bar.BackgroundColor3 = Color3.fromRGB(16, 20, 26)
bar.BackgroundTransparency = 0.22
bar.BorderSizePixel = 0
bar.Parent = gui

local corner = Instance.new("UICorner")
corner.CornerRadius = UDim.new(1, 0)
corner.Parent = bar
addStroke(bar, Color3.fromRGB(255, 255, 255), 1, 0.82)

local layout = Instance.new("UIListLayout")
layout.FillDirection = Enum.FillDirection.Horizontal
layout.HorizontalAlignment = Enum.HorizontalAlignment.Center
layout.VerticalAlignment = Enum.VerticalAlignment.Center
layout.Padding = UDim.new(0, 8)
layout.Parent = bar

local function addBtn(text, onClick)
	local b = Instance.new("TextButton")
	b.Size = UDim2.new(0, 92, 0, 30)
	b.BackgroundColor3 = Color3.fromRGB(38, 45, 56)
	b.TextColor3 = Color3.fromRGB(246, 249, 252)
	b.FontFace = FONT_UI
	b.TextSize = 13
	b.Text = text
	b.AutoButtonColor = true
	b.BorderSizePixel = 0
	b.Parent = bar
	local c = Instance.new("UICorner")
	c.CornerRadius = UDim.new(1, 0)
	c.Parent = b
	addStroke(b, Color3.fromRGB(255, 255, 255), 1, 0.86)
	b.MouseButton1Click:Connect(onClick)
	return b
end

local modes = { "day", "sunset", "night" }
local modeIdx = 1
local timeBtn
timeBtn = addBtn("Day", function()
	modeIdx = (modeIdx % #modes) + 1
	local m = modes[modeIdx]
	timeBtn.Text = string.upper(string.sub(m, 1, 1)) .. string.sub(m, 2)
	if setTimeEvent then setTimeEvent:FireServer(m) end
end)

addBtn("Garden", function()
	local hrp = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
	if hrp then hrp.CFrame = CFrame.new(0, 5, 0) end
end)

addBtn("Pond", function()
	local hrp = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
	if hrp then hrp.CFrame = CFrame.new(${toX(711).toFixed(1)}, 6, ${toZ(594).toFixed(1)}) end
end)

-- GTA 5-style flat rectangular radar with subtle road blocks, chevron arrow, N badge & live bars
local isMobile = UserInputService.TouchEnabled and not UserInputService.KeyboardEnabled
local radar = Instance.new("Frame")
radar.Name = "GTARadar"
radar.Size = isMobile and UDim2.new(0, 134, 0, 90) or UDim2.new(0, 224, 0, 142)
radar.Position = isMobile and UDim2.new(1, -144, 0, 56) or UDim2.new(1, -238, 1, -156)
radar.BackgroundColor3 = Color3.fromRGB(102, 107, 102)
radar.BackgroundTransparency = 0.02
radar.BorderSizePixel = 0
radar.ClipsDescendants = false
radar.Parent = gui
addStroke(radar, Color3.fromRGB(14, 16, 18), 2, 0.0)

-- Clipped inner map canvas for clean roads + blips
local mapView = Instance.new("Frame")
mapView.Size = UDim2.new(1, 0, 1, -10)
mapView.BackgroundColor3 = Color3.fromRGB(108, 113, 107)
mapView.BorderSizePixel = 0
mapView.ClipsDescendants = true
mapView.Parent = radar

local function mapRoad(name, pos, size, col)
	local r = Instance.new("Frame")
	r.Name = name
	r.Position = pos
	r.Size = size
	r.BackgroundColor3 = col or Color3.fromRGB(203, 201, 194)
	r.BorderSizePixel = 1
	r.BorderColor3 = Color3.fromRGB(70, 74, 69)
	r.Parent = mapView
end
mapRoad("RdH", UDim2.new(0, -4, 0.56, 0), UDim2.new(1, 8, 0, 11))
mapRoad("RdV", UDim2.new(0.46, 0, 0, -4), UDim2.new(0, 10, 1, 8))
mapRoad("Pond", UDim2.new(0.54, 0, 0.22, 0), UDim2.new(0.32, 0, 0.20, 0), Color3.fromRGB(76, 116, 145))

local bars = Instance.new("Frame")
bars.Size = UDim2.new(1, 0, 0, 10)
bars.Position = UDim2.new(0, 0, 1, -10)
bars.BackgroundColor3 = Color3.fromRGB(14, 16, 18)
bars.BorderSizePixel = 0
bars.Parent = radar

local function makeBar(xScale, wScale, fillColor)
	local slot = Instance.new("Frame")
	slot.Size = UDim2.new(wScale, -2, 1, -2)
	slot.Position = UDim2.new(xScale, 1, 0, 1)
	slot.BackgroundColor3 = Color3.fromRGB(48, 52, 54)
	slot.BorderSizePixel = 0
	slot.Parent = bars
	local fill = Instance.new("Frame")
	fill.Size = UDim2.new(1, 0, 1, 0)
	fill.BackgroundColor3 = fillColor
	fill.BorderSizePixel = 0
	fill.Parent = slot
	return fill
end
local hpFill = makeBar(0, 0.49, Color3.fromRGB(83, 182, 89))
local arFill = makeBar(0.49, 0.30, Color3.fromRGB(63, 143, 199))
arFill.Size = UDim2.new(0.8, 0, 1, 0)
local spFill = makeBar(0.79, 0.21, Color3.fromRGB(224, 176, 52))

-- Crisp player directional arrow pointing UP
local myArrow = Instance.new("TextLabel")
myArrow.Size = UDim2.new(0, 18, 0, 18)
myArrow.Position = UDim2.new(0.5, -9, 0.56, -9)
myArrow.BackgroundTransparency = 1
myArrow.FontFace = FONT_UI
myArrow.TextSize = 14
myArrow.TextColor3 = Color3.new(1, 1, 1)
myArrow.Text = "▲"
myArrow.Parent = mapView
local arrowStroke = Instance.new("UIStroke")
arrowStroke.Thickness = 1.4
arrowStroke.Color = Color3.fromRGB(14, 16, 18)
arrowStroke.Parent = myArrow

-- Round N north compass badge
local northBadge = Instance.new("TextLabel")
northBadge.Size = UDim2.new(0, 20, 0, 20)
northBadge.Position = UDim2.new(1, -10, 1, -10)
northBadge.BackgroundColor3 = Color3.fromRGB(14, 16, 18)
northBadge.TextColor3 = Color3.new(1, 1, 1)
northBadge.FontFace = FONT_UI
northBadge.TextSize = 11
northBadge.Text = "N"
northBadge.BorderSizePixel = 0
northBadge.Parent = radar
local nbc = Instance.new("UICorner")
nbc.CornerRadius = UDim.new(1, 0)
nbc.Parent = northBadge
addStroke(northBadge, Color3.fromRGB(255, 255, 255), 1, 0.35)

local nearLbl = Instance.new("TextLabel")
nearLbl.Size = UDim2.new(0, 82, 0, 20)
nearLbl.Position = UDim2.new(1, -86, 0, 5)
nearLbl.BackgroundColor3 = Color3.fromRGB(14, 16, 18)
nearLbl.BackgroundTransparency = 0.2
nearLbl.FontFace = FONT_NUM
nearLbl.TextSize = 12
nearLbl.TextColor3 = Color3.fromRGB(255, 204, 128)
nearLbl.Text = "0 nearby"
nearLbl.Parent = mapView
local nlc = Instance.new("UICorner")
nlc.CornerRadius = UDim.new(0, 3)
nlc.Parent = nearLbl

-- Per-frame feel loop: fall gravity, stamina, single-owner FOV sprint kick, and indoor lighting tween
RunService.PreRender:Connect(function(dt)
	local char = player.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	local hrp = char and char:FindFirstChild("HumanoidRootPart")
	local cam = workspace.CurrentCamera
	if not hum or not hrp then return end

	if hum:GetState() ~= Enum.HumanoidStateType.Freefall then
		lastGrounded = os.clock()
	end
	local vf = hrp:FindFirstChild("FallGravityForce")
	if vf then
		if hum:GetState() == Enum.HumanoidStateType.Freefall and hrp.AssemblyLinearVelocity.Y < -0.5 then
			vf.Force = Vector3.new(0, -hrp.AssemblyMass * workspace.Gravity * 0.55, 0)
		else
			vf.Force = Vector3.zero
		end
	end

	-- Stamina + live bars
	if sprinting and hum.MoveDirection.Magnitude > 0.1 then
		stamina = math.max(0, stamina - dt * 0.18)
		if stamina <= 0.02 then
			sprinting = false
			hum.WalkSpeed = 16
		end
	else
		stamina = math.min(1, stamina + dt * 0.28)
	end
	hpFill.Size = UDim2.new(math.clamp(hum.Health / math.max(1, hum.MaxHealth), 0, 1), 0, 1, 0)
	spFill.Size = UDim2.new(stamina, 0, 1, 0)

	-- Smooth single-owner FOV offset while sprinting
	if cam then
		local target = sprinting and hum.MoveDirection.Magnitude > 0.1 and 6 or 0
		if math.abs(target - curFovOffset) > 0.05 then
			curFovOffset += (target - curFovOffset) * math.min(1, dt * 8)
			cam.FieldOfView = baseFov + curFovOffset
		end
	end

	-- Smooth indoor lighting mood transition when inside the Y=600 flat interior (4-lighting.md)
	local nowInFlat = hrp.Position.Y > 450
	if nowInFlat ~= inFlat then
		inFlat = nowInFlat
		local info = TweenInfo.new(0.6, Enum.EasingStyle.Sine, Enum.EasingDirection.Out)
		if inFlat then
			if not savedOutdoor then
				savedOutdoor = {
					Ambient = Lighting.Ambient,
					OutdoorAmbient = Lighting.OutdoorAmbient,
					ExposureCompensation = Lighting.ExposureCompensation,
					Density = atmo and atmo.Density or 0.18,
				}
			end
			TweenService:Create(Lighting, info, {
				Ambient = Color3.fromRGB(168, 152, 132),
				OutdoorAmbient = Color3.fromRGB(154, 142, 128),
				ExposureCompensation = 0.08,
			}):Play()
			if atmo then TweenService:Create(atmo, info, { Density = 0.05 }):Play() end
		elseif savedOutdoor then
			TweenService:Create(Lighting, info, {
				Ambient = savedOutdoor.Ambient,
				OutdoorAmbient = savedOutdoor.OutdoorAmbient,
				ExposureCompensation = savedOutdoor.ExposureCompensation,
			}):Play()
			if atmo then TweenService:Create(atmo, info, { Density = savedOutdoor.Density }):Play() end
			savedOutdoor = nil
		end
	end
end)

local dots = {}
task.spawn(function()
	while true do
		task.wait(0.32)
		local myHrp = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
		local count = 0
		for _, other in ipairs(Players:GetPlayers()) do
			if other ~= player then
				local oHrp = other.Character and other.Character:FindFirstChild("HumanoidRootPart")
				if myHrp and oHrp then
					local delta = oHrp.Position - myHrp.Position
					local dist = delta.Magnitude
					if dist <= 220 then count += 1 end
					local d = dots[other.UserId]
					if not d then
						d = Instance.new("Frame")
						d.Size = UDim2.new(0, 7, 0, 7)
						d.BackgroundColor3 = Color3.fromRGB(62, 224, 255)
						d.BorderSizePixel = 0
						local dc = Instance.new("UICorner")
						dc.CornerRadius = UDim.new(1, 0)
						dc.Parent = d
						d.Parent = mapView
						dots[other.UserId] = d
					end
					local nx = math.clamp(0.5 + delta.X / 440, 0.06, 0.94)
					local nz = math.clamp(0.56 + delta.Z / 440, 0.08, 0.90)
					d.Position = UDim2.new(nx, -3, nz, -3)
				end
			end
		end
		nearLbl.Text = tostring(count) .. " nearby"
	end
end)
`;

// ---------------------------------------------------------------------------
// Build Workspace geometry from actual Shukhobrishti data
// ---------------------------------------------------------------------------
const familyColors = ['#e8d4c5', '#8ec2de', '#ebb478', '#b8d4c8', '#d7c9b8'];
const familyTrim = ['#b36b4a', '#356a8a', '#9c6326', '#3d7564', '#7a6855'];
const familyBuckets = {
  Spandan: [],
  Sparsh: [],
  Spriha: [],
  Recreation: [],
  Market: [],
};
const bucketNames = ['Spandan', 'Sparsh', 'Spriha', 'Recreation', 'Market'];

buildings.forEach((b, idx) => {
  const bx = toX(b.x);
  const bz = toZ(b.z);
  const bw = Math.max(4, b.w * SCALE);
  const bd = Math.max(4, b.d * SCALE);
  const h = (b.floors || 4) * 3.1 * SCALE;
  const col = familyColors[b.t] || '#dcdcdc';
  const trim = familyTrim[b.t] || '#888888';
  const yaw = -(b.a || 0);

  // Add ProximityPrompt on every building entrance (lightweight, authentic Roblox RP)
  const plinthChildren =
    idx % 2 === 0 || b.floors >= 10
      ? promptXml('Enter Flat', b.name, 18)
      : '';

  const parts = [
    // Ground / stilt plinth
    partXml({
      name: `${b.name}_Base`,
      x: bx,
      y: 0.6,
      z: bz,
      sx: bw + 1.2,
      sy: 1.2,
      sz: bd + 1.2,
      color: '#cfd5dc',
      material: MAT.Concrete,
      yaw,
      children: plinthChildren,
    }),
    // Main facade mass
    partXml({
      name: `${b.name}_Body`,
      x: bx,
      y: 1.2 + h / 2,
      z: bz,
      sx: bw,
      sy: h,
      sz: bd,
      color: col,
      material: MAT.SmoothPlastic,
      yaw,
    }),
    // Roof parapet trim
    partXml({
      name: `${b.name}_Roof`,
      x: bx,
      y: 1.2 + h + 0.9,
      z: bz,
      sx: bw + 0.8,
      sy: 1.8,
      sz: bd + 0.8,
      color: trim,
      material: MAT.Concrete,
      yaw,
    }),
  ];

// Main facade mass with material variety + window glass bands on residential blocks
  const bodyMat = b.t === 0 ? MAT.Plaster : b.t === 1 ? MAT.Concrete : b.t === 2 ? MAT.Plaster : MAT.Concrete;
  parts[1] = partXml({
    name: `${b.name}_Body`,
    x: bx,
    y: 1.2 + h / 2,
    z: bz,
    sx: bw,
    sy: h,
    sz: bd,
    color: col,
    material: bodyMat,
    yaw,
  });
  // Subtle recessed dark roof cap inside parapet
  parts.push(
    partXml({
      name: `${b.name}_RoofCap`,
      x: bx,
      y: 1.2 + h + 1.9,
      z: bz,
      sx: Math.max(2, bw - 1.4),
      sy: 0.5,
      sz: Math.max(2, bd - 1.4),
      color: '#9aa0a6',
      material: MAT.Concrete,
      castShadow: false,
      yaw,
    })
  );
  // Subtle glazed window ribbons on mid/tall towers for architectural depth
  if (b.floors >= 6) {
    const bands = b.floors >= 12 ? 3 : 2;
    for (let bi = 1; bi <= bands; bi++) {
      parts.push(
        partXml({
          name: `${b.name}_Glass_${bi}`,
          x: bx,
          y: 1.2 + h * (bi / (bands + 1)),
          z: bz,
          sx: bw + 0.25,
          sy: 2.8,
          sz: bd + 0.25,
          color: '#5c7e94',
          material: MAT.Glass,
          transparency: 0.18,
          castShadow: false,
          yaw,
        })
      );
    }
  } else if (b.floors >= 4) {
    parts.push(
      partXml({
        name: `${b.name}_Band`,
        x: bx,
        y: 1.2 + h * 0.52,
        z: bz,
        sx: bw + 0.4,
        sy: 1.0,
        sz: bd + 0.4,
        color: '#f2ece1',
        material: MAT.Plaster,
        castShadow: false,
        yaw,
      })
    );
  }

  const meta =
    stringValXml('Family', b.family || bucketNames[b.t] || 'Township') +
    intValXml('Floors', b.floors || 4) +
    intValXml('PerFloor', b.perFloor || 4);

  const bModel = modelXml(b.name, parts.join('\n') + meta);
  const key = bucketNames[b.t] || 'Spandan';
  familyBuckets[key].push(bModel);
});

// Roads & minor lanes
const roadParts = [];
function addPolyline(lines, width, color, y, prefix) {
  let n = 0;
  for (const line of lines) {
    for (let i = 0; i < line.length - 1; i++) {
      const [x1, z1] = line[i];
      const [x2, z2] = line[i + 1];
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz) * SCALE;
      if (len < 1) continue;
      const mx = toX((x1 + x2) / 2);
      const mz = toZ((z1 + z2) / 2);
      const yaw = Math.atan2(dx, dz);
      roadParts.push(
        partXml({
          name: `${prefix}_${++n}`,
          x: mx,
          y,
          z: mz,
          sx: width * SCALE,
          sy: 0.45,
          sz: len + width * SCALE * 0.35,
          color,
          material: MAT.Asphalt,
          yaw,
        })
      );
    }
  }
}
addPolyline(roads, 7.6, '#39404a', 0.22, 'Road');
addPolyline(minor, 4.4, '#4c545f', 0.28, 'Lane');
addPolyline(footways, 3.0, '#c7b8a3', 0.36, 'Walk');

// Pond & Island Bridge
const pondParts = [
  partXml({
    name: 'PondWater',
    x: toX(711),
    y: 0.05,
    z: toZ(596),
    sx: 255 * SCALE * 0.88,
    sy: 0.6,
    sz: 36 * SCALE,
    color: '#2ea8c9',
    material: MAT.Water,
    transparency: 0.25,
    canCollide: false,
  }),
  partXml({
    name: 'CentralIsland',
    x: toX(711),
    y: 0.7,
    z: toZ(596),
    sx: 20 * SCALE,
    sy: 1.4,
    sz: 15 * SCALE,
    color: '#5ea856',
    material: MAT.Grass,
  }),
  partXml({
    name: 'IslandBridge',
    x: toX(711),
    y: 1.35,
    z: toZ(596),
    sx: 5.2 * SCALE,
    sy: 0.9,
    sz: 42 * SCALE,
    color: '#a87d52',
    material: MAT.WoodPlanks,
  }),
];

// Shops / Snack stalls
const shopModels = stops
  .filter((s) => s.kind === 'shop')
  .map((s) => {
    const sx = toX(s.x);
    const sz = toZ(s.z);
    const body = partXml({
      name: `${s.name}_Counter`,
      x: sx,
      y: 2.2,
      z: sz,
      sx: 14,
      sy: 4.4,
      sz: 9,
      color: s.paint || '#bd512b',
      material: MAT.SmoothPlastic,
      children: promptXml('Get Snack', s.name, 14),
    });
    const roof = partXml({
      name: `${s.name}_Awning`,
      x: sx,
      y: 9.2,
      z: sz,
      sx: 17,
      sy: 1.4,
      sz: 12,
      color: '#f7f5ef',
      material: MAT.SmoothPlastic,
    });
    return modelXml(s.name, body + '\n' + roof);
  });

// Full varied drivable vehicle fleet (sedans, SUV, hatchback, pickup, cargo truck, van, auto, bikes, cycles)
const vehicleModels = rides.map((v) => {
  const vx = toX(v.x);
  const vz = toZ(v.z);
  const kind = v.ride;
  const isTruck = kind === 'truck';
  const isPickup = kind === 'pickup';
  const isVan = kind === 'van';
  const isSuv = kind === 'suv';
  const isAuto = kind === 'auto';
  const isHatch = kind === 'hatchback';
  const isCar = kind === 'car';
  const isBike = ['bike', 'scooter', 'sportbike', 'commuter_bike'].includes(kind);

  const dims = isTruck
    ? { sx: 9.5, sy: 9.2, sz: 22, y: 5.0, seatY: 5.2, col: '#d8dde2' }
    : isPickup
    ? { sx: 8.6, sy: 4.8, sz: 17, y: 3.0, seatY: 5.0, col: '#3b6e8c' }
    : isVan
    ? { sx: 8.2, sy: 5.8, sz: 15.5, y: 3.4, seatY: 4.6, col: '#e9e1d6' }
    : isSuv
    ? { sx: 8.2, sy: 4.6, sz: 15.5, y: 2.9, seatY: 4.8, col: '#4e6378' }
    : isAuto
    ? { sx: 5.2, sy: 4.8, sz: 8.5, y: 2.8, seatY: 3.4, col: '#1f7a4c' }
    : isHatch
    ? { sx: 7.4, sy: 3.4, sz: 12.2, y: 2.2, seatY: 3.9, col: '#2c786c' }
    : isCar
    ? { sx: 8.0, sy: 3.2, sz: 15.0, y: 2.2, seatY: 4.0, col: '#3b82f6' }
    : isBike
    ? { sx: 3.0, sy: 2.6, sz: 6.8, y: 1.8, seatY: 3.2, col: '#dc3545' }
    : { sx: 2.4, sy: 2.2, sz: 5.8, y: 1.5, seatY: 2.8, col: '#22c55e' };

  const body = partXml({
    name: `${v.name}_Body`,
    x: vx,
    y: dims.y,
    z: vz,
    sx: dims.sx,
    sy: dims.sy,
    sz: dims.sz,
    color: dims.col,
    material: MAT.SmoothPlastic,
  });
  const extra = isPickup
    ? partXml({ name: `${v.name}_Bed`, x: vx, y: 2.8, z: vz - 4.8, sx: 8.2, sy: 2.2, sz: 7.4, color: '#1f252b', material: MAT.Concrete })
    : isTruck
    ? partXml({ name: `${v.name}_Cab`, x: vx, y: 4.6, z: vz + 9.2, sx: 9.0, sy: 6.4, sz: 6.2, color: '#2b5876', material: MAT.SmoothPlastic })
    : kind === 'delivery_cycle'
    ? partXml({ name: `${v.name}_CargoBox`, x: vx, y: 3.6, z: vz - 1.8, sx: 2.8, sy: 2.4, sz: 2.8, color: '#f0f2f5', material: MAT.SmoothPlastic })
    : '';
  const seat = `<Item class="VehicleSeat" referent="${nextRef()}"><Properties>
<string name="Name">Seat</string>
<bool name="Anchored">true</bool>
<float name="MaxSpeed">${isTruck ? 36 : isPickup ? 46 : isCar || isSuv || isHatch ? 58 : isBike ? 52 : 28}</float>
${cframeXml(vx, dims.seatY, vz, 0)}
<Vector3 name="size"><X>2</X><Y>1</Y><Z>2</Z></Vector3>
<Color3uint8 name="Color3uint8">${hexToU32('#1e242b')}</Color3uint8>
</Properties></Item>`;
  return modelXml(v.name, body + '\n' + extra + '\n' + seat);
});

// 6 Collectible Garden Trail Stars
const starCoords = [
  [711, 569],
  [711, 581],
  [711, 596],
  [711, 611],
  [711, 624],
  [726, 625],
];
const starParts = starCoords.map(([x, z], i) =>
  partXml({
    name: `Star_${i + 1}`,
    x: toX(x),
    y: 4.8,
    z: toZ(z),
    sx: 3.4,
    sy: 3.4,
    sz: 3.4,
    color: '#ffca28',
    material: MAT.Neon,
    canCollide: false,
    shape: 0,
  })
);

// Multi-layered varied trees (2-3 clustered crowns, random scale 0.85-1.25, no decor collision)
const treeModels = [];
for (let i = 0; i < 64; i++) {
  const angle = (i / 64) * Math.PI * 2 + ((i * 1.37) % 0.4);
  const dist = 42 + (i % 5) * 30;
  const sc = 0.85 + ((i * 37) % 41) / 100;
  const tx = toX(711 + Math.cos(angle) * dist);
  const tz = toZ(557 + Math.sin(angle) * dist * 0.58);
  const c1 = i % 3 === 0 ? '#4f9f44' : i % 3 === 1 ? '#3f8c42' : '#58ab49';
  const c2 = i % 3 === 0 ? '#3d853a' : '#4a9840';
  treeModels.push(
    modelXml(
      `Tree_${i + 1}`,
      partXml({
        name: 'Trunk',
        x: tx,
        y: 6 * sc,
        z: tz,
        sx: 2.1 * sc,
        sy: 12 * sc,
        sz: 2.1 * sc,
        color: '#6b3f26',
        material: MAT.Wood,
        yaw: angle,
      }) +
        partXml({
          name: 'CanopyMain',
          x: tx,
          y: 13.8 * sc,
          z: tz,
          sx: 11.4 * sc,
          sy: 8.6 * sc,
          sz: 10.6 * sc,
          color: c1,
          material: MAT.LeafyGrass,
          canCollide: false,
          canQuery: false,
          shape: 0,
        }) +
        partXml({
          name: 'CanopySide',
          x: tx + 3.4 * sc * Math.cos(angle),
          y: 12.2 * sc,
          z: tz + 3.4 * sc * Math.sin(angle),
          sx: 7.4 * sc,
          sy: 6.2 * sc,
          sz: 7.4 * sc,
          color: c2,
          material: MAT.LeafyGrass,
          canCollide: false,
          canQuery: false,
          shape: 0,
        })
    )
  );
}

// Warm streetlamps around Garden Walk & Pond (Shadows=false per 4-lighting.md to keep draw calls low)
const lampModels = [];
for (let i = 0; i < 16; i++) {
  const a = (i / 16) * Math.PI * 2;
  const lx = toX(711 + Math.cos(a) * 64);
  const lz = toZ(562 + Math.sin(a) * 34);
  lampModels.push(
    modelXml(
      `Lamp_${i + 1}`,
      partXml({ name: 'Post', x: lx, y: 7.5, z: lz, sx: 0.7, sy: 15, sz: 0.7, color: '#263a38', material: MAT.Metal }) +
      partXml({
        name: 'LampBulb',
        x: lx,
        y: 15.6,
        z: lz,
        sx: 1.6,
        sy: 1.6,
        sz: 1.6,
        color: '#e8e2d4',
        material: MAT.SmoothPlastic,
        castShadow: false,
        shape: 0,
        children: lightXml('PointLight', 'WarmPool', { color: '#ffcb80', brightness: 3.4, range: 42, shadows: false }),
      })
    )
  );
}

// SpawnLocation at Garden Walk (subtle recessed pad)
const spawnXml = `<Item class="SpawnLocation" referent="${nextRef()}"><Properties>
<string name="Name">GardenWalkSpawn</string>
<bool name="Anchored">true</bool>
<bool name="Neutral">true</bool>
<float name="Transparency">0.5</float>
<Color3uint8 name="Color3uint8">${hexToU32('#00b06f')}</Color3uint8>
<token name="Material">${MAT.SmoothPlastic}</token>
${cframeXml(0, 0.55, 0, 0)}
<Vector3 name="size"><X>12</X><Y>0.4</Y><Z>12</Z></Vector3>
</Properties></Item>`;

// Tiled playable ground core (<=150 studs per tile per 4-lighting.md so local PointLights illuminate crisply!)
// Outer perimeter aprons complete the 4200 x 3600 township with no void edges.
const groundTiles = [];
const TILE = 150;
for (let gx = -900; gx < 900; gx += TILE) {
  for (let gz = -450; gz < 450; gz += TILE) {
    groundTiles.push(
      partXml({
        name: `Ground_${gx}_${gz}`,
        x: gx + TILE / 2,
        y: -2,
        z: gz + TILE / 2,
        sx: TILE,
        sy: 4,
        sz: TILE,
        color: '#5a9d44',
        material: MAT.Grass,
        castShadow: false,
      })
    );
  }
}
// Outer skirt slabs covering [-2100..2100] x [-1800..1800] without overlapping core
groundTiles.push(
  partXml({ name: 'GroundOuterN', x: 0, y: -2, z: -1125, sx: 4200, sy: 4, sz: 1350, color: '#589742', material: MAT.Grass, castShadow: false }),
  partXml({ name: 'GroundOuterS', x: 0, y: -2, z: 1125, sx: 4200, sy: 4, sz: 1350, color: '#589742', material: MAT.Grass, castShadow: false }),
  partXml({ name: 'GroundOuterW', x: -1500, y: -2, z: 0, sx: 1200, sy: 4, sz: 900, color: '#589742', material: MAT.Grass, castShadow: false }),
  partXml({ name: 'GroundOuterE', x: 1500, y: -2, z: 0, sx: 1200, sy: 4, sz: 900, color: '#589742', material: MAT.Grass, castShadow: false }),
);
const groundXml = folderXml('GroundTiles', groundTiles.join('\n'));

// Walled C-Gate Market Complex + Perimeter Small Shops (exact same verified plot!)
const mcx = toX(1182), mcz = toZ(584), mhw = 19 * SCALE, mhd = 19 * SCALE;
const marketParts = [
  partXml({ name: 'MarketPlaza', x: mcx, y: 0.35, z: mcz, sx: mhw * 2 + 3, sy: 0.7, sz: mhd * 2 + 3, color: '#d8ceb9', material: MAT.Concrete }),
  // Compound perimeter walls (North, East, split South gate, split West C-Gate arch)
  partXml({ name: 'WallNorth', x: mcx, y: 4.0, z: mcz - mhd, sx: mhw * 2, sy: 7.2, sz: 1.5, color: '#ebe3d3', material: MAT.Concrete }),
  partXml({ name: 'WallEast', x: mcx + mhw, y: 4.0, z: mcz, sx: 1.5, sy: 7.2, sz: mhd * 2, color: '#ebe3d3', material: MAT.Concrete }),
  partXml({ name: 'WallSouthL', x: mcx - 11.2 * SCALE, y: 4.0, z: mcz + mhd, sx: 15.6 * SCALE, sy: 7.2, sz: 1.5, color: '#ebe3d3', material: MAT.Concrete }),
  partXml({ name: 'WallSouthR', x: mcx + 11.2 * SCALE, y: 4.0, z: mcz + mhd, sx: 15.6 * SCALE, sy: 7.2, sz: 1.5, color: '#ebe3d3', material: MAT.Concrete }),
  partXml({ name: 'WallWestN', x: mcx - mhw, y: 4.0, z: mcz - 11.8 * SCALE, sx: 1.5, sy: 7.2, sz: 14.4 * SCALE, color: '#ebe3d3', material: MAT.Concrete }),
  partXml({ name: 'WallWestS', x: mcx - mhw, y: 4.0, z: mcz + 11.8 * SCALE, sx: 1.5, sy: 7.2, sz: 14.4 * SCALE, color: '#ebe3d3', material: MAT.Concrete }),
  // Grand C-Gate Entry Arch
  partXml({ name: 'CGatePillarN', x: mcx - mhw, y: 7.8, z: mcz - 4.7 * SCALE, sx: 2.8, sy: 15.6, sz: 2.8, color: '#d8cab4', material: MAT.Concrete }),
  partXml({ name: 'CGatePillarS', x: mcx - mhw, y: 7.8, z: mcz + 4.7 * SCALE, sx: 2.8, sy: 15.6, sz: 2.8, color: '#d8cab4', material: MAT.Concrete }),
  partXml({ name: 'CGateBeam', x: mcx - mhw, y: 14.5, z: mcz, sx: 3.6, sy: 3.8, sz: 10.6 * SCALE, color: '#1a4238', material: MAT.SmoothPlastic }),
];

const rbxMarketShops = [
  ['Sabzi Mandi', 1182 - 11.2, 584 - 16.4, '#2b7040', 0],
  ['Fresh Fruits', 1182 - 3.8, 584 - 16.4, '#d47a28', 0],
  ['Khushi Grocery', 1182 + 3.8, 584 - 16.4, '#24588a', 0],
  ['Dairy & Paneer', 1182 + 11.2, 584 - 16.4, '#3b82a6', 0],
  ['C-Gate Pharmacy', 1182 + 16.4, 584 - 10.6, '#1b8a5a', -Math.PI / 2],
  ['Mio Bakery', 1182 + 16.4, 584 - 3.4, '#b53f64', -Math.PI / 2],
  ['Stationery & Xerox', 1182 + 16.4, 584 + 3.8, '#3c5a6e', -Math.PI / 2],
  ['Fish & Chicken', 1182 + 16.4, 584 + 11.0, '#5c4b43', -Math.PI / 2],
  ['Bela Biryani', 1182 - 10.4, 584 + 16.4, '#a82c2c', Math.PI],
  ['C-Gate Chai', 1182 + 10.4, 584 + 16.4, '#9e4726', Math.PI],
  // Central covered stalls
  ['Sabzi Stall', 1182, 584 - 4.6, '#2f8246', 0],
  ['Flower Stall', 1182, 584 + 4.6, '#d96c2b', 0],
  // Perimeter shops (C-Gate Boulevard, J-Gate, Main Rd)
  ['Gas & Hardware', 1136, 456, '#3b5c7a', Math.PI],
  ['Arambagh Mini-Mart', 1152, 456, '#1b6b5c', Math.PI],
  ['Salon & Tailor', 1168, 456, '#6b4770', Math.PI],
  ['Dryclean & Iron', 1184, 456, '#2b6f8c', Math.PI],
  ['Auto & Toto Stand', 1200, 456, '#b87a24', Math.PI],
  ['J-Gate Tea & Pan', 205, 465, '#9e4726', Math.PI / 2],
  ['J-Gate Sabzi', 205, 485, '#2b7040', Math.PI / 2],
  ['J-Gate Grocery', 205, 505, '#24588a', Math.PI / 2],
  ['Main Rd Pharmacy', 690, 738, '#1b8a5a', Math.PI],
  ['Sweet & Mishti', 720, 738, '#c45b3b', Math.PI],
  ['Fruit Cart', 735, 738, '#d47a28', Math.PI],
  ['Mobile & Recharge', 780, 738, '#384e69', Math.PI],
];
for (const [name, sx, sz, col, yaw] of rbxMarketShops) {
  marketParts.push(
    modelXml(
      name,
      partXml({ name: `${name}_Body`, x: toX(sx), y: 4.5, z: toZ(sz), sx: 16, sy: 8.6, sz: 9.5, color: col, material: MAT.SmoothPlastic, yaw, children: promptXml('Shop', name, 14) }) +
      partXml({ name: `${name}_Awning`, x: toX(sx), y: 9.4, z: toZ(sz), sx: 17.5, sy: 1.2, sz: 11.5, color: '#f7f5ef', material: MAT.SmoothPlastic, yaw })
    )
  );
}

// Street Dogs, Street Cats (pettable!), Cows, Goats, Rabbits, Ducks & Peacocks
const wildlifeModels = [
  ['Bruno_Dog', 702, 554, '#d49b5a', 1.5, 1.4, 3.0, 'Pet Bruno (Dog)'],
  ['Tiger_Dog', 721, 563, '#b8763e', 1.5, 1.4, 3.0, 'Pet Tiger (Dog)'],
  ['Moti_Dog', 1156, 580, '#ede5d8', 1.5, 1.4, 3.0, 'Pet Moti (Dog)'],
  ['Sheru_Dog', 1182, 580, '#2e2a27', 1.5, 1.4, 3.0, 'Pet Sheru (Dog)'],
  ['Simba_Dog', 215, 480, '#cf8c42', 1.5, 1.4, 3.0, 'Pet Simba (Dog)'],
  ['Milo_Cat', 725, 543, '#e68a3e', 1.0, 0.9, 2.0, 'Pet Milo (Cat)'],
  ['Luna_Cat', 759, 734, '#242429', 1.0, 0.9, 2.0, 'Pet Luna (Cat)'],
  ['Chikoo_Cat', 1169, 586, '#f2e6d5', 1.0, 0.9, 2.0, 'Pet Chikoo (Cat)'],
  ['Billi_Cat', 794, 625, '#d4a359', 1.0, 0.9, 2.0, 'Pet Billi (Cat)'],
  ['Cow_01', 1128, 842, '#f2ede4', 3.0, 3.4, 6.2, ''],
  ['Cow_02', 1148, 864, '#8c583a', 3.0, 3.4, 6.2, ''],
  ['Goat_01', 1162, 616, '#d8cfc0', 1.6, 1.8, 3.2, ''],
  ['Rabbit_01', 635, 541, '#f5efe6', 0.9, 0.8, 1.2, ''],
  ['Duck_01', 711, 590, '#5b7346', 1.2, 0.9, 1.8, ''],
  ['Swan_01', 735, 598, '#faf8f2', 1.6, 1.4, 2.4, ''],
  ['Peacock_01', 1138, 848, '#1a5c7a', 1.5, 2.2, 2.8, ''],
].map(([name, ax, az, col, sx, sy, sz, promptText]) =>
  modelXml(
    name,
    partXml({
      name: `${name}_Body`,
      x: toX(ax),
      y: sy * 0.55 + (name.startsWith('Duck') || name.startsWith('Swan') ? 0.25 : 0),
      z: toZ(az),
      sx,
      sy,
      sz,
      color: col,
      material: MAT.SmoothPlastic,
      children: promptText ? promptXml(promptText, name.replace('_', ' '), 12) : '',
    })
  )
);

// Twin Green/Blue Dustbins + Cleaning Staff NPCs (Safai Karamchari)
const binModels = [
  [705, 551], [717, 551], [729, 540], [790, 628], [754, 734],
  [1159, 580], [1159, 588], [1174, 580], [1190, 580], [1142, 460],
  [211, 472], [211, 496],
].map(([bx, bz], i) =>
  modelXml(
    `Dustbin_${i + 1}`,
    partXml({ name: 'WetBin_Green', x: toX(bx) - 1.2, y: 1.6, z: toZ(bz), sx: 1.8, sy: 3.0, sz: 1.8, color: '#247a43', material: MAT.SmoothPlastic, children: promptXml('Toss Trash', 'Wet Waste (Green)', 10) }) +
    partXml({ name: 'DryBin_Blue', x: toX(bx) + 1.2, y: 1.6, z: toZ(bz), sx: 1.8, sy: 3.0, sz: 1.8, color: '#2668a8', material: MAT.SmoothPlastic, children: promptXml('Toss Trash', 'Dry Waste (Blue)', 10) })
  )
);

const cleanerModels = [
  ['Ramesh_Cleaner', 712, 554],
  ['Kamla_Cleaner', 724, 546],
  ['Suresh_Cleaner', 1170, 584],
  ['Sunita_Cleaner', 1184, 590],
  ['Bikash_Cleaner', 1156, 462],
  ['Manoj_Cleaner', 748, 732],
].map(([name, cx, cz], i) =>
  modelXml(
    name,
    partXml({ name: 'Vest', x: toX(cx), y: 3.0, z: toZ(cz), sx: 2.0, sy: 2.2, sz: 1.1, color: i % 2 === 0 ? '#8de028' : '#f58220', material: MAT.SmoothPlastic }) +
    partXml({ name: 'Head', x: toX(cx), y: 4.9, z: toZ(cz), sx: 1.4, sy: 1.4, sz: 1.4, color: '#dc9b70', material: MAT.SmoothPlastic }) +
    partXml({ name: 'Broom', x: toX(cx) + 1.4, y: 2.4, z: toZ(cz), sx: 0.35, sy: 4.2, sz: 0.35, color: '#b5864c', material: MAT.Wood })
  )
);

// Live Battle Arena right on the real Shukhobrishti map (1170, 428) with synced Blue Zone!
const ax = toX(1245), az = toZ(355);
const arenaModels = [
  modelXml(
    'BattleArena_Lobby',
    partXml({ name: 'ArenaPlinth', x: ax, y: 0.4, z: az, sx: 88, sy: 0.8, sz: 68, color: '#232930', material: MAT.Concrete }) +
    partXml({ name: 'ArenaHall', x: ax, y: 14, z: az - 4, sx: 76, sy: 26, sz: 54, color: '#181f26', material: MAT.SmoothPlastic }) +
    partXml({ name: 'NeonTrim', x: ax, y: 27.5, z: az - 4, sx: 78, sy: 1.5, sz: 56, color: '#ffbd2e', material: MAT.Neon }) +
    partXml({ name: 'EntryPortal', x: ax, y: 7, z: az + 26, sx: 22, sy: 13, sz: 4, color: '#193545', material: MAT.Neon, children: promptXml('Enter Battle Arena', 'Battle Arena', 18) })
  ),
  modelXml(
    'BattleArena_LiveZone',
    partXml({ name: 'LiveBlueZoneRing', x: toX(1170), y: 24, z: toZ(428), sx: 50, sy: 620, sz: 620, color: '#1fa2ff', material: MAT.Neon, transparency: 0.78, canCollide: false, shape: 2 }) +
    partXml({ name: 'CoverRed', x: toX(1220), y: 2.6, z: toZ(392), sx: 14, sy: 5.2, sz: 4.2, color: '#a83c32', material: MAT.SmoothPlastic }) +
    partXml({ name: 'CoverBlue', x: toX(1255), y: 2.6, z: toZ(392), sx: 14, sy: 5.2, sz: 4.2, color: '#2d5c8a', material: MAT.SmoothPlastic }) +
    partXml({ name: 'CoverSand', x: toX(1202), y: 2.6, z: toZ(412), sx: 9, sy: 5.2, sz: 4.5, color: '#8f7e63', material: MAT.Concrete }) +
    partXml({ name: 'CoverGreen', x: toX(1238), y: 2.6, z: toZ(444), sx: 12, sy: 5.2, sz: 5.0, color: '#4a6b49', material: MAT.SmoothPlastic })
  ),
];

// Hangout Clubs: UNO Club (1190, 260), Ludo Club (1175, 850), Hide & Seek Club (1248, 270)
const clubModels = [
  modelXml(
    'UNO_Club',
    partXml({ name: 'Plinth', x: toX(1190), y: 0.4, z: toZ(260), sx: 54, sy: 0.8, sz: 42, color: '#2a2628', material: MAT.Concrete }) +
    partXml({ name: 'Hall', x: toX(1190), y: 8, z: toZ(260) - 4, sx: 44, sy: 15, sz: 30, color: '#1e2228', material: MAT.SmoothPlastic, children: promptXml('Play UNO', 'UNO Club', 16) }) +
    partXml({ name: 'RoofRed', x: toX(1190) - 16, y: 16.5, z: toZ(260) - 4, sx: 11, sy: 1.8, sz: 32, color: '#e74c3c', material: MAT.Neon }) +
    partXml({ name: 'RoofYellow', x: toX(1190) - 5.5, y: 16.5, z: toZ(260) - 4, sx: 11, sy: 1.8, sz: 32, color: '#f1c40f', material: MAT.Neon }) +
    partXml({ name: 'RoofGreen', x: toX(1190) + 5.5, y: 16.5, z: toZ(260) - 4, sx: 11, sy: 1.8, sz: 32, color: '#2ecc71', material: MAT.Neon }) +
    partXml({ name: 'RoofBlue', x: toX(1190) + 16, y: 16.5, z: toZ(260) - 4, sx: 11, sy: 1.8, sz: 32, color: '#3498db', material: MAT.Neon })
  ),
  modelXml(
    'Ludo_Club',
    partXml({ name: 'Plinth', x: toX(1175), y: 0.4, z: toZ(850), sx: 54, sy: 0.8, sz: 42, color: '#ded5c3', material: MAT.Concrete }) +
    partXml({ name: 'Hall', x: toX(1175), y: 8, z: toZ(850) - 4, sx: 44, sy: 15, sz: 30, color: '#f5efe3', material: MAT.SmoothPlastic, children: promptXml('Play Ludo', 'Ludo Club', 16) }) +
    partXml({ name: 'CornerRed', x: toX(1175) - 11, y: 16.5, z: toZ(850) - 11, sx: 22, sy: 2, sz: 16, color: '#e74c3c', material: MAT.SmoothPlastic }) +
    partXml({ name: 'CornerGreen', x: toX(1175) + 11, y: 16.5, z: toZ(850) - 11, sx: 22, sy: 2, sz: 16, color: '#2ecc71', material: MAT.SmoothPlastic }) +
    partXml({ name: 'CornerYellow', x: toX(1175) - 11, y: 16.5, z: toZ(850) + 3, sx: 22, sy: 2, sz: 16, color: '#f1c40f', material: MAT.SmoothPlastic }) +
    partXml({ name: 'CornerBlue', x: toX(1175) + 11, y: 16.5, z: toZ(850) + 3, sx: 22, sy: 2, sz: 16, color: '#3498db', material: MAT.SmoothPlastic })
  ),
  modelXml(
    'HideAndSeek_Club',
    partXml({ name: 'Plinth', x: toX(1248), y: 0.4, z: toZ(270), sx: 48, sy: 0.8, sz: 40, color: '#c7d4c0', material: MAT.Concrete }) +
    partXml({ name: 'Hall', x: toX(1248), y: 7.5, z: toZ(270) - 3, sx: 38, sy: 14, sz: 26, color: '#2e5948', material: MAT.SmoothPlastic, children: promptXml('Hide & Seek', 'Hide & Seek Club', 16) }) +
    partXml({ name: 'Roof', x: toX(1248), y: 15.5, z: toZ(270) - 3, sx: 41, sy: 1.8, sz: 29, color: '#e89d3c', material: MAT.SmoothPlastic })
  ),
];

const workspaceChildren = [
  groundXml,
  spawnXml,
  folderXml(
    'Township',
    bucketNames.map((k) => folderXml(k, familyBuckets[k].join('\n'))).join('\n')
  ),
  folderXml('Roads', roadParts.join('\n')),
  folderXml('PondAndBridge', pondParts.join('\n')),
  folderXml('CGateMarketComplex', marketParts.join('\n')),
  folderXml('BattleArena', arenaModels.join('\n')),
  folderXml('HangoutClubs', clubModels.join('\n')),
  folderXml('Shops', shopModels.join('\n')),
  folderXml('Vehicles', vehicleModels.join('\n')),
  folderXml('PetsAndWildlife', wildlifeModels.join('\n')),
  folderXml('Dustbins', binModels.join('\n')),
  folderXml('CleaningStaff', cleanerModels.join('\n')),
  folderXml('GardenStars', starParts.join('\n')),
  folderXml('StreetLamps', lampModels.join('\n')),
  folderXml('Trees', treeModels.join('\n')),
].join('\n');

const lightingXml = `<Item class="Lighting" referent="${nextRef()}"><Properties>
<string name="Name">Lighting</string>
<float name="Brightness">2.2</float>
<float name="ClockTime">14.2</float>
<float name="ExposureCompensation">0.05</float>
<float name="EnvironmentDiffuseScale">0.65</float>
<float name="EnvironmentSpecularScale">0.75</float>
<float name="ShadowSoftness">0.35</float>
<bool name="GlobalShadows">true</bool>
<bool name="PrioritizeLightingQuality">true</bool>
<Color3 name="Ambient"><R>0.518</R><G>0.596</G><B>0.682</B></Color3>
<Color3 name="OutdoorAmbient"><R>0.659</R><G>0.761</G><B>0.878</B></Color3>
<Color3 name="ColorShift_Top"><R>1.0</R><G>0.965</G><B>0.886</B></Color3>
<Color3 name="ColorShift_Bottom"><R>0.46</R><G>0.52</G><B>0.50</B></Color3>
</Properties>
<Item class="Sky" referent="${nextRef()}"><Properties>
<string name="Name">Sky</string>
<bool name="CelestialBodiesShown">true</bool>
<float name="SunAngularSize">14</float>
<float name="MoonAngularSize">10</float>
<int name="StarCount">2800</int>
</Properties></Item>
<Item class="Atmosphere" referent="${nextRef()}"><Properties>
<string name="Name">Atmosphere</string>
<float name="Density">0.18</float>
<float name="Offset">0.08</float>
<float name="Glare">0.08</float>
<float name="Haze">0.65</float>
<float name="StartDistance">120</float>
<Color3 name="Color"><R>0.729</R><G>0.863</G><B>0.973</B></Color3>
<Color3 name="Decay"><R>0.878</R><G>0.831</G><B>0.776</B></Color3>
</Properties></Item>
<Item class="BloomEffect" referent="${nextRef()}"><Properties>
<string name="Name">Bloom</string>
<float name="Intensity">0.22</float>
<float name="Size">10</float>
<float name="Threshold">2.0</float>
</Properties></Item>
<Item class="ColorCorrectionEffect" referent="${nextRef()}"><Properties>
<string name="Name">ColorGrade</string>
<float name="Saturation">0.14</float>
<float name="Contrast">0.04</float>
<Color3 name="TintColor"><R>1.0</R><G>0.984</G><B>0.957</B></Color3>
</Properties></Item>
<Item class="SunRaysEffect" referent="${nextRef()}"><Properties>
<string name="Name">SunRays</string>
<float name="Intensity">0.06</float>
<float name="Spread">0.45</float>
</Properties></Item>
</Item>`;

const rbxlx = `<?xml version="1.0" encoding="utf-8"?>
<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="http://www.roblox.com/roblox.xsd" version="4">
<Item class="Workspace" referent="${nextRef()}"><Properties>
<string name="Name">Workspace</string>
<float name="Gravity">196.2</float>
</Properties>
${workspaceChildren}
</Item>
${lightingXml}
<Item class="ReplicatedStorage" referent="${nextRef()}"><Properties><string name="Name">ReplicatedStorage</string></Properties>
${scriptXml('ModuleScript', 'TownshipConfig', configLuau)}
</Item>
<Item class="ServerScriptService" referent="${nextRef()}"><Properties><string name="Name">ServerScriptService</string></Properties>
${scriptXml('Script', 'WorldSetup', worldSetupLuau)}
${scriptXml('Script', 'FlatInterior', flatInteriorLuau)}
</Item>
<Item class="StarterPlayer" referent="${nextRef()}"><Properties><string name="Name">StarterPlayer</string></Properties>
<Item class="StarterPlayerScripts" referent="${nextRef()}"><Properties><string name="Name">StarterPlayerScripts</string></Properties>
${scriptXml('LocalScript', 'RobloxClient', clientHudLuau)}
</Item>
</Item>
<Item class="StarterGui" referent="${nextRef()}"><Properties><string name="Name">StarterGui</string></Properties></Item>
</roblox>
`;

const readme = `# Shukhobrishti — Roblox Studio Package

## Open in Roblox Studio
1. Open **Roblox Studio**.
2. Choose **File → Open from File…** and select \`Shukhobrishti.rbxlx\`.
3. Press **Play** (F5) to walk around Garden Walk, explore all **${buildings.length} buildings**, collect the **6 golden stars** along Island Bridge, grab free snacks from the stalls, and enter any building lobby to visit the furnished flat interior!

## What's Inside
- **\`Shukhobrishti.rbxlx\`** — Full playable Roblox Studio place file scaled at 1 unit = ${SCALE} studs, centered on Garden Walk.
  - \`Workspace/Township/\` — Organized into **Spandan**, **Sparsh**, **Spriha**, **Recreation**, and **Market** (${buildings.length} buildings with ground plinths, facades, roof parapets, metadata Values, and entrance \`ProximityPrompt\`s).
  - \`Workspace/Roads/\` — Main roads, minor lanes, and pedestrian footways.
  - \`Workspace/PondAndBridge/\` — Pond water, central island, and wooden bridge.
  - \`Workspace/Shops/\` — Interactive chai, juice, singara, and cake stalls that hand out equippable Roblox \`Tool\`s.
  - \`Workspace/Vehicles/\` — Starter bicycles, scooter, and cars.
  - \`Workspace/GardenStars/\` — 6 collectible neon stars wired to \`leaderstats.Stars\`.
  - \`Lighting/\` — Crisp Roblox daylight with \`Atmosphere\`, \`BloomEffect\`, and \`ColorCorrectionEffect\`.
- **\`scripts/\`** — Standalone copies of all embedded Luau scripts:
  - \`TownshipConfig.luau\`
  - \`WorldSetup.server.luau\`
  - \`FlatInterior.server.luau\`
  - \`RobloxClient.client.luau\`

## Controls in Roblox Studio
- **WASD / Arrows**: Move
- **Shift**: Sprint (WalkSpeed 28)
- **Space (x2)**: Double jump
- **E**: Interact with building entrances & snack stalls
- **Topbar Pills**: Cycle **Day / Sunset / Night**, jump to **Garden**, or jump to **Pond**
`;

await mkdir(scriptsDir, { recursive: true });
await writeFile(path.join(outDir, 'Shukhobrishti.rbxlx'), rbxlx, 'utf8');
await writeFile(path.join(scriptsDir, 'TownshipConfig.luau'), configLuau, 'utf8');
await writeFile(path.join(scriptsDir, 'WorldSetup.server.luau'), worldSetupLuau, 'utf8');
await writeFile(path.join(scriptsDir, 'FlatInterior.server.luau'), flatInteriorLuau, 'utf8');
await writeFile(path.join(scriptsDir, 'RobloxClient.client.luau'), clientHudLuau, 'utf8');
await writeFile(path.join(outDir, 'ROBLOX-STUDIO-README.md'), readme, 'utf8');

console.log(`EXPORTED Roblox/Shukhobrishti.rbxlx (${(rbxlx.length / 1024 / 1024).toFixed(2)} MB)`);
console.log(`Buildings: ${buildings.length} | Road segments: ${roadParts.length} | Shops: ${shopModels.length} | Vehicles: ${vehicleModels.length} | Trees: ${treeModels.length}`);
