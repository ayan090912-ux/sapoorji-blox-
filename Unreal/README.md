# Shukhobrishti · Unreal Engine 5.9

[Watch the 20-second in-engine tour](Previews/NewTown.mp4) · [Open the Unreal project](Shukhobrishti.uproject) · [Play the browser edition](../README.md)

![Approaching the C Gate shops in the running game](Previews/01Market.jpg)

Start at C Gate in New Town, Kolkata. Press **Tab** to see the controls, tune exposure and shadow detail, set the camera distance, switch characters and choose a car. Use the arrow keys and Enter or click a row. Press Tab again to resume.

## District map

Press **N** for a map of the streets, footpaths and residential blocks. The plan puts north toward the upper left. The gold ring marks your position and viewing direction. **4** follows your car. In an apartment the ring marks your building entrance. The map highlights your next tea stop and shows straight-line distances. Choose a destination with the arrow keys and **Enter**, press **1–7** or click a row to travel. Press **N** again to close the map without moving.

![Map of the district with seven travel destinations](Previews/District.jpg)

## Tea run

Follow the gold distance marker and press **E** when the name of the counter appears. Press **M** to hide or restore the guide.

1. Start at **C Gate**. Walk up to Amrit Sudha for sweets, then to the green Nitu Grocery counter for tea leaves.
2. Head to **Spencer’s** for milk. The car can meet you at the nearest marked bay with **B**. Walk up to it and press **E** to drive. Brake to a stop and press **E** to get out.
3. At **Jahangir Tea Stall**, press **E** to start brewing. Press **E** again when the white marker enters the green band. If your tea is too weak or hot, try again on the next pass. Walking away resets the kettle.
4. Deliver at **J Gate**. Open **Tab** and choose **Tea run** to start over.

For a quick Explorer run, use **1** for the market, **6** for the plaza, **7** for the stall and **5** for J Gate. Walk the last few metres at each stop. Complete the route on foot or by car without fast travel or starting a sprint to save your best time. [Location notes](LOCATION-NOTES.md) explain the shop references and which placements are approximate.

| Spencer’s plaza | Brewing at Jahangir |
| --- | --- |
| ![Plaza from the pavement](Previews/Plaza.jpg) | ![Tea timing challenge](Previews/TeaStall.jpg) |
| **J Gate approach** | **Options and controls** |
| ![Approach to the final delivery](Previews/JGate.jpg) | ![In-game options](Previews/Controls.jpg) |

## Boulevard sprint

Press **4**, then **E** to sit in the car. Choose a finish with **G** while stationary. Press **R** and drive through nine gates on the boulevard. Use **W** to accelerate, **A** and **D** to steer and **S** to slow down or reverse. Press **R** again to cancel. The game saves your best sprint time separately from your tea run time. Check both in **Tab**.

## Play on an Apple silicon Mac

1. [Download the whole project](https://github.com/ayan090912-ux/sapoorji-blox-/archive/refs/heads/main.zip) and extract the ZIP. The GitHub file preview cannot run an Unreal game.
2. Open the **Unreal** folder in Finder. Double-click **Play New Town.app**. Leave the app beside the other files. A small startup window checks the engine, prepares local assets and waits for the player to load.
3. Click inside the game window. Use **WASD** to walk. Press **4** followed by **E** to drive. If the game is behind another window, use **Command + Tab** to switch to UnrealEditor.

The shortcut is a local Apple silicon launcher. Its Swift source is included. Downloaded copies are not notarized. If the shortcut is unavailable, open Terminal in the extracted **Unreal** folder and run the commands below one at a time. The first checks the installation and the second starts the game.

```zsh
/bin/zsh "Play Shukhobrishti.command" --check
/bin/zsh "Play Shukhobrishti.command"
```

Use **Open Shukhobrishti.command** for the level editor. To rebuild the Finder shortcut from source, run `/bin/zsh Tools/build-launcher.sh`. The shortcut writes progress to `Saved/Logs/Launcher.log` and Unreal writes to `Saved/Logs/Play.log`. These logs stay on your computer.

The launchers use Epic's installed UE 5.9 with Templates and Feature Packs, Xcode and its Metal toolchain, and Python 3. They look for the engine at `/Users/Shared/Epic Games/UE_5.9`. Set the `UE` environment variable if your install lives elsewhere. The first start copies missing local template dependencies, compiles the game module and prepares shaders. Allow extra time for this on a 16 GB Mac. Subsequent launches reuse the build and engine caches.

This is a development project that launches through Unreal Editor. The editor and compiler are required. No server credentials are needed to play.

| Control | Action |
| --- | --- |
| WASD, mouse, Shift, Space | Walk, look, run and jump |
| E | Visit a shop, enter a block, return outside or get in and out of the sports car |
| 1 / 2 / 3 / 4 | Travel to C Gate, Spriha Walk, the bridge or the car |
| 5 / 6 / 7 | J Gate, Spencer’s, Jahangir Tea Stall |
| Tab / P / F1 | Options and controls |
| B / G | Call your car to a nearby bay / change cars while stopped |
| N | Open or close the district map |
| M | Show or hide the tea run guide |
| Arrow keys | Walk and turn without using a mouse |
| V | Cycle three resident models and eight model and outfit combinations on foot |
| T | Switch between afternoon and golden hour |
| C | Start or stop the five-camera tour |
| WASD, Space in the car | Accelerate, brake or reverse, steer and use the handbrake |
| R in the car | Start the nine-gate sprint while stopped or cancel it |

Walk up to a counter until the **E** prompt appears. At a block, approach the central entrance. The block determines whether the flat has one, two or three bedrooms. The three interiors are shared sets. Brake before exiting or travelling from the car.

| Spriha Walk | Island Bridge |
| --- | --- |
| ![Apartment blocks on Spriha Walk](Previews/02Avenue.jpg) | ![Bridge with reflected apartments](Previews/04Lake.jpg) |
| **Spriha apartment** | **Boulevard sprint** |
| ![Interior at the entrance](Previews/03Flat.jpg) | ![Sprint gate and dashboard](Previews/08Sprint.jpg) |

| GT on the boulevard | V8 in pearl |
| --- | --- |
| ![GT beside the starting line](Previews/Coupe.jpg) | ![View from behind the V8](Previews/V8.jpg) |

## What is in the project

- The saved level is `/Game/NewTown/Shukhobrishti`. The district has 662 Spandan, 48 Sparsh and 72 Spriha residential blocks, five club buildings, four named shops, 426 trees, 187 lamps and 60 benches. The road and footprint coordinates come from the existing game. The shops, apartment details and street dressing are interpretations.
- The player and pedestrians use three fitted character meshes, Unreal's local third-person animation assets and dynamic clothing colours. Thirteen pedestrians follow short routes. Shopkeepers stay at the counters.
- The playable car uses Chaos Vehicles. Two car bodies are selectable in four finishes. Twenty-four parked coupés are scenery. Five moving camera shots use Unreal Cine Camera. Lighting uses Sky Atmosphere, real-time sky capture, Lumen, virtual shadow maps and local lights.
- The browser edition retains its character studio, companion animals, additional vehicles, arena and other mini-games. These systems have not yet been ported to Unreal. This build has no online service, persistent profile or standalone installer.
- Current limits include repeated facades, visible distant scenery transitions, a simple lake surface without swimming, and occasional first-load shader or shadow hitches. The modular mesh review flagged possible coplanar surfaces on shop fittings, flats, the club and parked car. It also flagged separate trim, props and furnishings. Tiled materials deliberately reuse UV space. Some seams, lighting and clothing deformation still need work.

## Editing and tests

The editable map, meshes, three residents and materials live in `Content/NewTown`. `Tools/provision.py` copies only missing Unreal template dependencies from your local installation. Those dependencies, game module binaries, caches and extracted reference poses stay out of Git. The small Finder launcher is included with its build script.

Run `python3 Tools/map_data.py` after a layout change to regenerate the compiled street lines. The authored art is under `SourceArt`. The map build reads `plan.json` from the browser layout exported by `Tools/layout.mjs`. Blender scripts create the modular kit, roads, water and residents. To refit a resident, run `Tools/export_rig.py` in Unreal Editor Python, then run `Tools/resident.py` in Blender background mode with the optional `-- --neighbour` argument for the second character. The local reference file stays in `Saved/Art`. The plant converter expects original glTF downloads in `PH_MODELS`. The import and level scripts are authoring tools. The level generator refuses to overwrite an existing level.

Run each test from this folder. Close the editor before a rebuild.

```zsh
python3 Tools/check_project.py
python3 Tools/map_data.py --check
mkdir -p Saved
./"Play Shukhobrishti.command" -TownAudit -RenderOffscreen -NoSound -unattended -stdout -FullStdOutLogOutput > Saved/audit.log 2>&1
python3 Tools/check_project.py Saved/audit.log
./"Play Shukhobrishti.command" -TownRouteCheck -RenderOffscreen -NoSound -unattended -stdout -FullStdOutLogOutput > Saved/route.log 2>&1
python3 Tools/check_route.py Saved/route.log
./"Play Shukhobrishti.command" -TownRoadCheck -RenderOffscreen -NoSound -unattended
```

The audit writes nine gameplay screenshots under `Saved/Screenshots`. The route check captures 16 views, opens the map, selects a destination, tests a failed and successful brew, switches vehicles and sends N, Enter, W and B through the player controller to check the map, travel, walking and calling your car. The separate road check drives the car and logs gate crossings. To record a fresh silent preview, use a new output filename. Add `-TownShot=1` through `-TownShot=5` to refresh an individual shot.

```zsh
./"Play Shukhobrishti.command" -TownFilm -UseFixedTimeStep -FPS=24 -RenderOffscreen -NoSound -unattended
xcrun swiftc Tools/encode.swift -o Saved/encode
Saved/encode Saved/Tour Saved/NewTown.mp4
```

## Sources and credits

The street geometry uses © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), with the [adapted street data](../Source/src/streets.json) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See the [road notes](../ROAD-NOTES.md) for the map alignment, project plans and accuracy limits.

The fitted residents adapt [MakeHuman system assets](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) under CC0. The drivable GT and parked coupés use modified bodywork, wheels, materials and a Blender conversion of [CarConcept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept) © 2024 Darmstadt Graphics Group GmbH, by Eric Chadwick, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [art credits](../ART.md) for the original asset lineage.

[Poly Haven](https://polyhaven.com/license) supplies CC0 assets. The scene uses [Tree Small 02](https://polyhaven.com/a/tree_small_02), [Shrub 01](https://polyhaven.com/a/shrub_01), [Street Lamp 01](https://polyhaven.com/a/street_lamp_01), [Grey Plaster](https://polyhaven.com/a/grey_plaster), [Asphalt 02](https://polyhaven.com/a/asphalt_02), [Grass Ground](https://polyhaven.com/a/grass_ground), [Anti Skid Tiles](https://polyhaven.com/a/anti_skid_tiles), [Marble 01](https://polyhaven.com/a/marble_01) and [Wood Table 001](https://polyhaven.com/a/wood_table_001). The meshes are converted and optimised for use in the level.

Epic's engine, third-person templates and drivable vehicle dependencies come from the local Unreal installation and remain subject to Epic's terms.
