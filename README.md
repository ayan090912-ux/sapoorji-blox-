# Shukhobrishti · New Town

**[Unreal Engine 5.9 edition for Apple silicon Macs](Unreal/README.md)** · [Download ZIP](https://github.com/ayan090912-ux/sapoorji-blox-/archive/refs/heads/main.zip) · [Watch the in-engine tour](Unreal/Previews/NewTown.mp4)

Extract the full ZIP, open **Unreal** in Finder and double-click **Play New Town.app**. The game uses your local Unreal Engine 5.9, Xcode and Metal installation. See the [startup checks and controls](Unreal/README.md#play-on-an-apple-silicon-mac).

[![C Gate market in Unreal Engine](Unreal/Previews/01Market.jpg)](Unreal/README.md#tea-run)

Open the [district map](Unreal/README.md#district-map) with **N**. Press **Tab** in Unreal to adjust exposure, shadow detail, camera or character. Collect the ingredients, time your brew and deliver chai to J Gate in the [tea run](Unreal/README.md#tea-run). Press **4**, **E**, then **R** to try the [nine-gate sprint](Unreal/README.md#boulevard-sprint).

## Play in your browser

[Download the standalone game](Play.html?raw=1). Save **Play.html** and open it in Chrome with hardware acceleration enabled. The standalone file includes the game assets and works offline.

Start with a look, enter a display name, and choose **Enter New Town**. Open **Games** in the top bar to play.

## Biswa Bangla Gate and Amity · browser edition

Download **[Play.html](Play.html?raw=1)** from this revision. Choose **Spawn → Biswa Bangla Gate** or **Amity University**, enter a name and select **Enter New Town**. The new gate uses mapped placement and published dimensions. This update also corrects 17,036 existing outlines in the wider game map; heights and façades are not surveyed. It does not modify Unreal.

[![Biswa Bangla Gate in the browser game](Source/realcity/gate.jpg)](Source/realcity/README.md)

[Before and after, coverage map, Blender files, licences and field checklist](Source/realcity/README.md) · [606 incremental GLB tiles](Source/realcity/NewTown-07.zip?raw=1)

## Street walk · browser edition

Use this branch’s **[Play.html](Play.html?raw=1) → Spawn → Mishti Hub**. Press **E** or tap **Collect**, then open **Games → Street walk** for the 11 viewpoints. New exteriors include Ohio Hospital, Karigari Bhawan, Rosedale Plaza, Mishti Hub, Downtown Mall A–C and Downtown Towers 1–4. They replace generic details on mapped buildings; heights and specific façades are estimates. [View the models](Source/boulevard/Street.html?raw=1) · [Screenshots, Blender files and accuracy notes](Source/boulevard/README.md)

## Campus walk · browser edition

[Open the model review](Source/campuses/Campuses.html?raw=1) or use this revision’s **Play.html → Spawn → Newtown School**. Tap **Collect** or press **E** and visit **Games → Campus walk** for six routes. New studies: the Newtown School screen, DPS Newtown rotunda and Aliah University arch court. The new procedural street layer adds detail to existing footprints, not surveyed replicas. [In-game screenshot, Blender/GLB files, coverage and limits](Source/campuses/README.md).

## New Town street elevations · browser edition

Choose **Spawn → UEM Kolkata**, **Techno International**, **Horizon Tower 7** or **Webel façade** in this revision’s **Play.html**. There are 162 new close-up façades on existing buildings in 69 cells, with illustrative heights and finishes. See the [game preview, model downloads and field checklist](Source/buildings/README.md) and [full Blender / GLB tile manifest](Source/buildings/packs/manifest.csv). This is not a complete city survey.

[![UEM Kolkata, in-game view](Source/buildings/uem.jpg)](Source/buildings/README.md)

## New Town districts · browser edition

Choose **Spawn → St. Xavier’s** for the new academic façade, **Uniworld City** for a residential stop, or **Webel IT Park** for an office stop. In **Map** use Homes, Offices or Schools. With All selected, zoom in and tap an expansion footprint for its source, height status and an approach point. See the [coverage map](Source/district/coverage.png), [editable models, provenance and remaining gaps](Source/district/README.md). Use this branch’s Play.html, not an earlier downloaded copy. The Unreal launcher above is a separate edition.

## Schools and city exploration

Use **Spawn → New Town School** or **DPS New Town**, then **E / Stamp**. **Map → Schools**, **Homes**, **Offices** and **City** list 440 mapped stops, including campuses, food and transport. Start a route from **Games → City passport**. Look for the new northern area and school buildings in the WebGL edition. See [coverage, assets, limitations and collaboration notes](Source/city/README.md).

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and [Overture Maps Foundation](https://docs.overturemaps.org/attribution/) · ODbL 1.0. Facades and heights are illustrative, not a survey.

## New in the browser edition

Choose a character model in **Looks**, try on outfits and switch between daylight, sunset and night. Drive the GT Coupé from **Games → Boulevard Sprint** or ride a bicycle, scooter or motorcycle around town. Open **My flat** to see the revised Spandan, Sparsh and Spriha layouts.

| Character creator | Boulevard Sprint | Sparsh flat |
| --- | --- | --- |
| ![Model selector on Spriha walk](Previews/city-creator.jpg) | ![Driving the GT Coupé](Previews/city-drive.jpg) | ![A two-bedroom flat with its floor plan](Previews/city-flat.jpg) |

The full visuals require WebGL. The compatibility renderer uses simpler models. See [art sources and credits](ART.md) for the character, vehicle and surface assets.

## Explore the township

Open **Games → Garden passport** and pick a route. Walk or ride to the arch, park with **E** if needed, then press **E** or tap **Play**. Finish each challenge for a stamp. You can also find Ludo Club, Hide & Seek Club and Battle Arena through **Map → Games**.

| Garden | Game | Goal |
| --- | --- | --- |
| Rose Court in the northwest | Petal Pairs | Match six pairs of flowers in as few turns as possible. |
| Lotus Grove in the northeast | Lily Echo | Repeat five sequences of lights and musical notes. |
| Lantern Garden in the southeast | Firefly Dash | Catch at least ten fireflies in 20 seconds. |
| Marigold Square in the southwest | Sun Tiles | Light all nine tiles. Each tap also switches the tiles immediately above, below and beside it. |

Choose **My flat → Preview floor plan** to see the selected game layout. Inside a flat, **Plan** shows the same rooms and your position.

The street layout uses [the Shukhobrishti master plan](https://www.shukhobrishti.com/plans) and road data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL. Current roads and actual apartments may differ. The four game gardens are fictional. See the [map sources and limits](ROAD-NOTES.md).

## Street games

| Game | How to play |
| --- | --- |
| Boulevard Sprint | Pick one of six vehicles. Clear nine gates in under 100 seconds. Each miss adds three seconds. Use W to accelerate, A and D to steer, S to brake or reverse and Space for the handbrake. Touch players can use the movement stick. E parks the vehicle and ends a run. |
| Fetch at Garden Walk | Pick Bruno or Milo. Press Space or tap Throw as the pointer passes through the green band. Aim for the centre of the ring. Five throws can earn 500 points. |
| Battle Arena | Play 4 vs 4 or solo against bots in six locations. The first team to 12 points wins, or the team ahead after three minutes. Solo ends when one fighter remains or time expires. Drag to aim. F or Enter fires, Q aims down sights and R reloads. Pick the football field for cargo barriers. |

You can rotate the character by dragging, switch lighting, undo changes, and preview your companion. Face and Hair open in close-up. Your look and personal bests are stored in this browser. In town, press E near a pet to follow or stay. Use the settings panel to enable ambient sound and engine audio.

[Neighbourhood controls, addresses and plans](Source/README.md) · [Roblox Studio edition](Roblox/ROBLOX-STUDIO-README.md)

The street games and character studio are part of the Three.js browser edition. The separate Roblox place has its own scripts.

## Development

From the Source directory with Node 24, install dependencies with `npm ci`. Run `npm run dev` for development or `node build-offline.mjs` to regenerate the standalone game in the parent directory. Run `node tests/street-games.mjs` to check gate crossings, acceleration and braking, model geometry, both companions, retries and field cover.

The game uses original procedural meshes. The [Three.js game workflow](https://github.com/jammyfu/open-game-skills/blob/main/skills/engines/threejs/SKILL.md) informed animation timing and cleanup. The field uses [instanced geometry](https://threejs.org/docs/pages/InstancedMesh.html) for repeated panels. Pets slow near their goals using [arrival steering](https://www.red3d.com/cwr/steer/Arrival.html).
