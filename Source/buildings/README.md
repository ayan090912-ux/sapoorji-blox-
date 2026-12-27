# New Town • Street elevations 04

This is an exterior art pass on the browser game, not 162 newly discovered buildings. The map includes some adjoining districts. It is neither a survey nor a complete inventory of New Town.

![University of Engineering and Management in the browser game](uem.jpg)

[Techno International New Town](techno.jpg) · [Webel IT Park — illustrative finish](webel.jpg)

## Play

Download **[Play.html](../../Play.html?raw=1)** from this revision, save it and open it in a current WebGL browser. It is the offline solo edition. Create your character, open **Spawn**, then choose **UEM Kolkata**, **Techno International**, **Horizon Tower 7** or **Webel façade**. The new choices face the model; the old passport stops remain separate. Use the map to route to the same views. The illustrated façades switch in **Games** hides this pass and the previous illustrated details without removing the underlying buildings.

To run on a Mac from the repository root, with the repo's dependencies installed:

```sh
cd Source
npm ci
npm run dev -- --host 127.0.0.1 --port 8000 --strictPort
```

Stop an older pilot occupying that port first or choose a different port. The dev client is not a deployed multiplayer server. This branch does not automatically update a previously downloaded copy, the old pilot, a hosted site, or the separate Unreal edition.

## Assets

The **[manifest](packs/manifest.csv)** maps each centre-owned cell to its pack, OSM IDs, projected origin and SHA-256 checksums. Download and extract one or more independent packs. Each contains one editable Blender file and one GLB per cell for **this façade layer only**. Do not import the individual samples on top of the corresponding pack.

| Complete packs | Cells | Examples |
| --- | ---: | --- |
| [Streets-01.zip](packs/Streets-01.zip?raw=1) | 27 | Webel IT Park |
| [Streets-02.zip](packs/Streets-02.zip?raw=1) | 29 | Techno International New Town |
| [Streets-03.zip](packs/Streets-03.zip?raw=1) | 7 | UEM, Horizon Tower 7, Rosedale Tower 3 |
| [Streets-04.zip](packs/Streets-04.zip?raw=1) | 6 | Remaining southern cells |

Individual studies below contain **one** building each even when the full cell has more. Browser and Blender share geometry generators. Canvas sign text, live window glow, avatar, traffic and roads are game-only. The offline tiles have static materials and simplified non-feature walls. The sample labels are not surveyed entrance names.

| Focus | Footprint | Single model | Status and next reference needed |
| --- | --- | --- | --- |
| UEM Kolkata | w514278915 | [BLEND](T_-8_-6.blend?raw=1) · [GLB](T_-8_-6.glb?raw=1) | Teal bands, railings, window bays and lettering interpreted from photos. Verify the selected east-facing wing, floor count and both ends. |
| Techno International New Town | r5341867 | [BLEND](T_-14_2.blend?raw=1) · [GLB](T_-14_2.glb?raw=1) | Buff/terracotta bands and glazed stair bay. Check which façade faces the lawn and location of stairs and sign. |
| Horizon Tower 7 | w619517024 | [BLEND](T_-6_-5.blend?raw=1) · [GLB](T_-6_-5.glb?raw=1) | 11 mapped levels; estate-inspired balconies. Confirm balcony stacks, podium and actual number panel. |
| Webel IT Park | w1336790558 | [BLEND](T_-12_3.blend?raw=1) · [GLB](T_-12_3.glb?raw=1) | The name and outline are mapped. The blue glazing, fins and sign design are filler. Need full exterior and roofline to replace the legacy height estimate. |
| Rosedale Tower 3 | w1009069514 | [BLEND](T_-7_-5.blend?raw=1) · [GLB](T_-7_-5.glb?raw=1) | 26 mapped levels. Confirm balcony curvature, exact tower ID, overlap with older component shells and ground treatment. |

[Field checklist with approximate centre coordinates](gaps.csv) · [Cell counts](coverage.csv). For each site: photograph from a permitted public viewpoint, straight on and from both corners; include the roof and ground in one shot. Record date and viewing direction, avoid faces, plates and private interiors. No home location is needed.

![Active coverage, shown over the existing game road network](coverage.png)

## What changed

- 186 single-polygon joins to legacy game buildings, using intersection over union ≥ 0.83 with ambiguity rejection. Two legacy boxes replaced with OSM rings (UEM and Webel). Other joins retain the old simplified polygons or rotated envelopes; a match score is not a positional accuracy guarantee. Some old hero/pilot models and overlapping base shells remain.
- 23 matches were skipped under existing hero or pilot exclusions and one lacked an edge of at least five game units. 162 active frontages in 69 UTM cells: 97 residential, 29 office-style, 17 education/civic and 19 retail-style. These are game styles, not verified uses. 94 active buildings have mapped floor counts and only one has a mapped height. The rest use estimated heights. Each new elevation covers **one** side. Other sides still use the base renderer.
- Near-detail limit: 6 buildings on coarse controls and 13 otherwise, rebuilt on a 7-game-unit movement threshold. LOD distance, culling and the illustration switch control visibility. The other city layers retain their old chunk sizes. Street props are visual; not every planter, step or door is independently solid. New lobbies are not real interior plans. No phone frame-rate target has been verified.
- Footprint provenance sits on each matched descriptor's evidence field; height and finish confidence are independent. Blender objects and glTF extras carry source, source_date, confidence and local origin. Unknown photo dates are marked unknown. Separate illustrative planting and façade batches can be hidden by their confidence. Changing the game illustration switch does not remove all other legacy art.

## Build and verify

From Source, use current Node (tested on 24), the locked npm dependencies, the Python packages in [city/requirements.txt](../city/requirements.txt) and Blender (tested on 4.3.2). Existing snapshots are bundled as compact descriptors. **No data download is needed** to play or export. To refresh the joins only, save the Overpass [named-building query](../district/names.ql) result and run `python buildings/match.py /path/to/names.json`. Review moved matches, counts, metadata and tests before committing.

```sh
python buildings/check_packs.py
node tests/architecture.mjs
node tests/district.mjs
node tests/city.mjs
node tests/physics.mjs
node tests/world-api.mjs
node tests/realism.mjs
node build-offline.mjs
npm run build
# Pick one. Default: five individual sample buildings. --tile: one complete cell.
python buildings/export.py /tmp/nt-samples --blender /Applications/Blender.app/Contents/MacOS/Blender
python buildings/export.py /tmp/nt-cell --tile T_-6_-5 --blender /Applications/Blender.app/Contents/MacOS/Blender
python buildings/export.py /tmp/nt-all --all --blender /Applications/Blender.app/Contents/MacOS/Blender
python buildings/pack.py /tmp/nt-all /tmp/nt-packs
python buildings/coverage.py
```

Use different output directories to keep samples and full cells separate. The full exporter indexes the descriptors, writes per-cell inputs and invokes headless Blender for each cell. Resume a failed cell using --tile. Use coverage.csv from the new export when regenerating the plot. Pack filenames can change if geometry changes. The Blender worker saves a compressed .blend, exports GLB with extras and re-imports it. Archive verification checks every building ID and embedded origin. No remote assets or API keys needed.

**Coordinates:** EPSG:32645, origin 655000 E / 2497000 N. For T_i_j the Blender scene origin is (655000 + 250i, 2497000 + 250j) metres. One Blender unit is one metre. The browser uses its historical rotated and scaled grid. The exporter inverts that approximate fit, uses a local differential for detail and projects shell corners separately. Z=0 is illustrative. No new terrain, surveyed heights, current orthophotos or 2 m accuracy guarantee.

## Sources and collaboration

- Geographic data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), Overpass snapshot 2026-12-27. Database and extracts [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Existing [district sources](../district/README.md) and [game art notes](../../ART.md) apply. No new Google map, imagery, Street View or 3D Tiles data. No fresh Overture or DEM claim for these façades.
- Exterior references consulted 2026-12-27, original capture dates unknown. Visual observation only; no photographic pixels, logos or third-party textures distributed. Rights remain with the respective publishers. Sources: [UEM](https://uem.edu.in/uem-kolkata/), [UEM photographs](https://www.collegedekho.com/colleges/university-of-engineering-and-management-kolkata), [Techno name history](https://tint.edu.in/tint-at-a-glance.html), [Techno campus](https://www.collegebatch.com/2397-techno-international-new-town-in-kolkata), [other campus views](https://www.collegebatch.com/2397-techno-international-new-town-campus-tour-kolkata), [Horizons](https://www.unitechgroup.com/residential-properties/kolkata/horizons.asp), [estate views](https://www.quikr.com/homes/project/unitech-uniworld-horizons%2Brajarhat%2Bkolkata%2B13833), [Rosedale architect](https://www.maniramkaarchitect.com/projects/rosedale-gardens). Family resemblance is not confirmation of a particular unit.
- **Antigravity handoff:** work on [architecture.js](../src/architecture.js) for the parametric art, [frontages.json](../src/frontages.json) via match.py for joins and [newtown.js](../src/newtown.js) for streaming. Preserve old IDs and append, rather than reordering, spawn points. Rebuild Play.html instead of overwriting it with an older local copy. Changes made only in Blender are not automatically imported by the browser.
