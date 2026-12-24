# Shukhobrishti · Unreal Engine 5.9

[Watch the 20-second in-engine tour](Previews/NewTown.mp4) · [Open the Unreal project](Shukhobrishti.uproject) · [Play the browser edition](../README.md)

![Spriha Walk in the running game](Previews/02Avenue.jpg)

This single-player C++ prototype opens at C Gate in New Town, Kolkata. Walk up to the tea stall, grocer and pharmacy to collect three stamps. Visit an apartment, cross the island bridge or take the sports car down the boulevard.

## Play on an Apple silicon Mac

Use **Play Shukhobrishti.command** to play in a 1280 × 720 window. Use **Open Shukhobrishti.command** to edit the level. Both launchers run from this directory. In Terminal you can also run the following commands individually.

```zsh
./"Play Shukhobrishti.command"
./"Open Shukhobrishti.command"
```

The launchers use Epic's installed UE 5.9 with Templates and Feature Packs, Xcode and its Metal toolchain, and Python 3. They look for the engine at `/Users/Shared/Epic Games/UE_5.9`. Set the `UE` environment variable if your install lives elsewhere. The first start copies missing local template dependencies, compiles the game module and prepares shaders. Allow extra time for this on a 16 GB Mac. Subsequent launches reuse the build and engine caches.

This is a development project that launches through Unreal Editor. The editor and compiler are required. No server credentials are needed to play.

| Control | Action |
| --- | --- |
| WASD, mouse, Shift, Space | Walk, look, run and jump |
| E | Visit a shop, enter a block, return outside or get in and out of the sports car |
| 1 / 2 / 3 / 4 | Travel to C Gate, Spriha Walk, the bridge or the car |
| V | Cycle two resident models and eight model and outfit combinations on foot |
| T | Switch between afternoon and golden hour |
| C | Start or stop the four-camera tour |
| WASD, Space in the car | Accelerate, brake or reverse, steer and use the handbrake |
| R in the car | Start the nine-gate sprint while stopped or cancel it |

In the market, stand in front of each sign until its **E** prompt appears. At a block, approach the central entrance. The block determines whether the flat has one, two or three bedrooms. The three interiors are shared sets. Brake before exiting or travelling from the car.

| C Gate | Island Bridge |
| --- | --- |
| ![C Gate shops](Previews/01Market.jpg) | ![Bridge with reflected apartments](Previews/04Lake.jpg) |
| **Spriha apartment** | **Boulevard sprint** |
| ![Interior at the entrance](Previews/03Flat.jpg) | ![Golden hour at the first gate](Previews/08Sprint.jpg) |

## What is in the project

- The saved level is `/Game/NewTown/Shukhobrishti`. The district has 662 Spandan, 48 Sparsh and 72 Spriha residential blocks, five club buildings, six shopfronts, 306 trees, 164 lamps and 48 benches. The road and footprint coordinates come from the existing game. The shops, apartment details and street dressing are interpretations.
- The player and pedestrians use two fitted character meshes, Unreal's local third-person animation assets and dynamic clothing colours. Nine pedestrians follow short routes. Shopkeepers stay at the counters.
- The playable car uses Chaos Vehicles. Sixteen parked coupés are scenery. Four moving camera shots use Unreal Cine Camera. Lighting uses Sky Atmosphere, real-time sky capture, Lumen, virtual shadow maps and local lights.
- The browser edition retains its character studio, companion animals, additional vehicles, arena and other mini-games. These systems have not yet been ported to Unreal. This build has no online service, persistent profile or standalone installer.
- Current limits include repeated facades, visible distant scenery transitions, a simple lake surface without swimming, and occasional first-load shader or shadow hitches. The modular mesh review flagged possible coplanar surfaces on shop fittings, flats, the club and parked car. It also flagged separate trim, props and furnishings. Tiled materials deliberately reuse UV space. Some seams, lighting and clothing deformation still need work.

## Editing and tests

The editable map, meshes, two residents and materials live in `Content/NewTown`. `Tools/provision.py` copies only missing Unreal template dependencies from your local installation. Those dependencies, generated binaries, caches and extracted reference poses stay out of Git.

The authored art is under `SourceArt`. The map build reads `plan.json` from the browser layout exported by `Tools/layout.mjs`. Blender scripts create the modular kit, roads, water and residents. To refit a resident, run `Tools/export_rig.py` in Unreal Editor Python, then run `Tools/resident.py` in Blender background mode with the optional `-- --neighbour` argument for the second character. The local reference file stays in `Saved/Art`. The plant converter expects original glTF downloads in `PH_MODELS`. The import and level scripts are authoring tools. The level generator refuses to overwrite an existing level.

Run each test from this folder. Close the editor before a rebuild.

```zsh
python3 Tools/check_project.py
mkdir -p Saved
./"Play Shukhobrishti.command" -TownAudit -RenderOffscreen -NoSound -unattended -stdout -FullStdOutLogOutput > Saved/audit.log 2>&1
python3 Tools/check_project.py Saved/audit.log
./"Play Shukhobrishti.command" -TownRoadCheck -RenderOffscreen -NoSound -unattended
```

The audit writes eight gameplay screenshots under `Saved/Screenshots`. The separate road check drives the car and logs gate crossings. The local Mac run crossed all nine gates in 18.58 seconds of game time. To record a fresh silent preview, use a new output filename. Add `-TownShot=1` through `-TownShot=4` to refresh an individual shot.

```zsh
./"Play Shukhobrishti.command" -TownFilm -UseFixedTimeStep -FPS=24 -RenderOffscreen -NoSound -unattended
xcrun swiftc Tools/encode.swift -o Saved/encode
Saved/encode Saved/Tour Saved/NewTown.mp4
```

## Sources and credits

The street geometry uses © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), with the [adapted street data](../Source/src/streets.json) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See the [road notes](../ROAD-NOTES.md) for the map alignment, project plans and accuracy limits.

The fitted residents adapt [MakeHuman system assets](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) under CC0. The red parked car uses a reduced exterior, new materials and a Blender conversion of [CarConcept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept) © 2024 Darmstadt Graphics Group GmbH, by Eric Chadwick, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [art credits](../ART.md) for the original asset lineage.

[Poly Haven](https://polyhaven.com/license) supplies CC0 assets. The scene uses [Tree Small 02](https://polyhaven.com/a/tree_small_02), [Shrub 01](https://polyhaven.com/a/shrub_01), [Street Lamp 01](https://polyhaven.com/a/street_lamp_01), [Grey Plaster](https://polyhaven.com/a/grey_plaster), [Asphalt 02](https://polyhaven.com/a/asphalt_02), [Grass Ground](https://polyhaven.com/a/grass_ground), [Anti Skid Tiles](https://polyhaven.com/a/anti_skid_tiles), [Marble 01](https://polyhaven.com/a/marble_01) and [Wood Table 001](https://polyhaven.com/a/wood_table_001). The meshes are converted and optimised for use in the level.

Epic's engine, third-person templates and drivable vehicle dependencies come from the local Unreal installation and remain subject to Epic's terms.
