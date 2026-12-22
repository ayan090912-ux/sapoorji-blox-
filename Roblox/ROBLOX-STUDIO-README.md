# Shukhobrishti — Roblox Studio Package

## Open in Roblox Studio
1. Open **Roblox Studio**.
2. Choose **File → Open from File…** and select `Shukhobrishti.rbxlx`.
3. Press **Play** (F5) to walk around Garden Walk, explore all **787 buildings**, collect the **6 golden stars** along Island Bridge, grab free snacks from the stalls, and enter any building lobby to visit the furnished flat interior!

## What's Inside
- **`Shukhobrishti.rbxlx`** — Full playable Roblox Studio place file scaled at 1 unit = 2.8 studs, centered on Garden Walk.
  - `Workspace/Township/` — Organized into **Spandan**, **Sparsh**, **Spriha**, **Recreation**, and **Market** (787 buildings with ground plinths, facades, roof parapets, metadata Values, and entrance `ProximityPrompt`s).
  - `Workspace/Roads/` — Main roads, minor lanes, and pedestrian footways.
  - `Workspace/PondAndBridge/` — Pond water, central island, and wooden bridge.
  - `Workspace/Shops/` — Interactive chai, juice, singara, and cake stalls that hand out equippable Roblox `Tool`s.
  - `Workspace/Vehicles/` — Starter bicycles, scooter, and cars.
  - `Workspace/GardenStars/` — 6 collectible neon stars wired to `leaderstats.Stars`.
  - `Lighting/` — Crisp Roblox daylight with `Atmosphere`, `BloomEffect`, and `ColorCorrectionEffect`.
- **`scripts/`** — Standalone copies of all embedded Luau scripts:
  - `TownshipConfig.luau`
  - `WorldSetup.server.luau`
  - `FlatInterior.server.luau`
  - `RobloxClient.client.luau`

## Controls in Roblox Studio
- **WASD / Arrows**: Move
- **Shift**: Sprint (WalkSpeed 28)
- **Space (x2)**: Double jump
- **E**: Interact with building entrances & snack stalls
- **Topbar Pills**: Cycle **Day / Sunset / Night**, jump to **Garden**, or jump to **Pond**
