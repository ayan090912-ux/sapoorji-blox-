# Street walk · New Town 06

**[Play.html](../../Play.html?raw=1)** — download a fresh copy for the offline, solo game. Choose **Spawn → Mishti Hub**, enter the world, and press **E** or tap **Collect**. Go to **Games → Street walk** for the other ten viewpoints. Use **Map** beside a stop to see its outline or tap its name for a route. Neither action moves your avatar. **Campus walk** remains a separate six-stop collection. Both collections save in local browser storage when permitted; a different file path or browser can have a separate save.

![In-game view at Mishti Hub with the Collect prompt](gameplay.jpg)

[In-game Street walk menu](menu.jpg)

**[Street.html](Street.html?raw=1)** — smaller, offline model viewer for inspecting each building. Drag to orbit, pinch or scroll to zoom, and switch between day and night. The 11 studies below are isolated model renders, **not** the full city or source photographs. [Portrait layout check](mobile.jpg).

![Eleven exterior studies; Mishti Hub is shown by day and night](exteriors.jpg)

## In the game

- Visit the three illustrative food counters by walking up to the middle of the new frontages at Mishti Hub, Rosedale Plaza or Downtown Mall B. Use the existing snack/drink menu. These are game interactions, not a list of actual tenants or products.
- The main map can also find every viewpoint by name. The original 440 passport stops are preserved, including the original spelling “Misti Hub”. Use **Street walk** to target the new viewpoint rather than the existing street marker.
- **Games → Show illustrated façades, signs and planting** controls this additional layer. The base map and collision remain. Overhead mode also hides the close-up detail. A maximum of three nearby studies load on coarse controls and seven on desktop, within 180 game units of the frontage. The near-street system frees instance buffers, textures and materials on eviction. The old generic elevations have been excluded for these IDs.
- These are exterior studies. Shopfront stairs, canopies, plants and seating are visual dressing, not additional colliders or a navigable interior. The menu only represents the game. Real-world access, entrances and road safety are not implied.

## Download and verify

**[Street-06.zip](Street-06.zip?raw=1)** contains eight editable Blender files and eight corresponding static GLBs. Each pair contains just this batch's buildings in that cell. Do not stack these models over the same OSM IDs in the older [04 street packs](../buildings/README.md). Keep other buildings in those packs. Browser-only details include dynamic light, canvas text, avatars and interactions.

[Coverage and file checksums](coverage.csv) · [Field checklist and approximate model centres](gaps.csv) · [Geometry inputs](selection.json)

![North-up overview and Downtown detail](coverage.png)

All eleven buildings were already represented in the game. This pass replaced generic exterior detail, not real-world footprints. The guard checks existing OSM IDs, indices, and oriented wall segments. The legacy map rotates and scales positions; the exporter reverses that transform approximately, then projects to EPSG:32645. Cells use a fixed 655000 E, 2497000 N origin, 250 m spacing and centre ownership. One Blender unit is one metre. Building heights are art assumptions, not survey measurements. Ohio and Mishti use the four-point polygons on the shared map. An extra Karigari shell is excluded when its name and corners match the OSM-linked building, so its approach is clear. No new terrain, site survey, or ground-level accuracy claim.

## Reference and field notes

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The map inputs come from existing [OSM joins](../src/frontages.json), snapshot 2026-12-27. Eight mapped floor counts were retained; the remaining three and **all heights** are estimates. Rosedale's upper screen is presented as an open terrace rather than changing its mapped count. Each view is a proposed sightline for play. The selected wall, number of bays, openings and signs need field verification. Coordinates in the CSV identify buildings, **not** doors.

| Study | Visual reference | What to check from a public viewpoint |
| --- | --- | --- |
| Mishti Hub | [WBHIDCO gallery](https://www.wbhidcoltd.com/gallery/misthi-hub) | Confirm arcade side, number of cast-iron bays, shopfronts and sign. |
| Rosedale Plaza | [Outlet photo](https://desishawrma.in/order-locations) | Confirm which side has the blue louvers and open stair. |
| Ohio Hospital | [Exterior reference](https://www.joonsquare.com/search/kolkata/hospitals) | Check the rounded stair, storey count and roof sign from the street. |
| Karigari Bhawan | [Directorate of Vocational Education and Training](https://dvet.wb.gov.in/) | Check the glass gallery, roof profile and entrance orientation. |
| Downtown Mall A, B, C | [Entrance B](https://www.tripopola.com/location/kolkata/uniworld-downtown-mall/15514) | B informed the portal; A and C extrapolate its motif. Verify each block separately. |
| Downtown towers 1–4 | [Developer reference](https://www.unitechgroup.com/residential-properties/kolkata/downtown.asp) | Match each number, roof frame and balcony pattern. The four models share a design family, not verified individual façades. |

Reference images viewed 2026-12-27; photo capture dates unknown. Observation only, with no photos, third-party brand artwork or map imagery copied. No Google source used. Geometry is authored for this project. Mapped shells, photo-estimated elements and filler have separate metadata. Record the date and camera direction if taking reference photos; avoid people, patients, number plates and private spaces.

## Rebuild

Use Node 24 with the locked npm dependencies, Python with [the project packages](../city/requirements.txt) and Blender (tested with 4.3.2). In **Source**:

~~~sh
node tests/boulevard.mjs
node tests/campuses.mjs
node tests/architecture.mjs
node tests/city.mjs
node tests/district.mjs
node tests/physics.mjs
node tests/world-api.mjs
node build-offline.mjs
npm run build
node boulevard/preview.mjs
python buildings/export.py /tmp/street06 --boulevard --blender /Applications/Blender.app/Contents/MacOS/Blender
python boulevard/pack.py /tmp/street06
~~~

The packer verifies tile ownership, source IDs, GLB metadata, lengths and ZIP integrity. Geometry, provisional wall choices and heights live in [boulevard.js](../src/boulevard.js). The review page and exporter use the same renderer. The exporter uses the Blender background worker, not your current scene. The game runs locally with `npm run dev -- --host 127.0.0.1 --port 8000 --strictPort` in **Source**. This update is for the browser edition only.
