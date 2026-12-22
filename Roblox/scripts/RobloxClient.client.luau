-- StarterPlayer/StarterPlayerScripts/RobloxClient.client.luau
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
	if hrp then hrp.CFrame = CFrame.new(0.0, 6, 103.3) end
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
