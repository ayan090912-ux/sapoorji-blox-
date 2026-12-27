# New Town / school & northern expansion

This is a **browser game layer**, not a replacement for the Unreal project, the residential block plan or the Amity survey pilot. No survey pins, private residents, MyGate login, crowdsourced imagery or Google map assets are used here. Modelled boundaries, names and category tags may be out of date. Do not use the game for real directions.

![Coverage of this batch, not completeness](coverage.png)

## Play and review

- For solo play, open the **Play.html from this revision**, not an old Amity Walk.html or a cached localhost copy. Use a recent browser with WebGL 2 and gzip DecompressionStream. No API keys or live GIS downloads.
- Choose **Spawn → New Town School** or **DPS New Town**. Press **E** or tap **Stamp** at the marker. Try **Games → City passport** for the next unvisited stop. Stamps use stable source keys and local browser storage, not GPS. **Games** also has a switch for the new illustrative stop signs, campus surfaces and planting. It does not hide the base game's decorative assets or turn assumed heights into verified ones.
- In **Map → Schools**, search for DPS, Amity, Aliah or a college. **City** lists retail, offices, travel, care, civic and food points. Selecting a row previews directions. **Route** follows the street graph; the separate existing **Go here** button explicitly jumps. The route ends near the street, not inside a campus. A graph connection is not proof of a safe or accessible entrance. The original Amity landmark and the Amity street stamp have different functions.
- The separate multiplayer build needs the existing backend and DB. The same wider coordinate limits now apply to player updates and nearby-chat filtering. Never mix clients with different landmark indices in one room.

![School marker and illustrative architecture in WebGL during development](school-street.jpg)

| DPS street stop | School routes |
| --- | --- |
| ![DPS stop in mobile emulation](dps-mobile.jpg) | ![School map in mobile emulation](school-map.jpg) |

## What the numbers mean

- **7,656** additional centre-owned exterior footprints (7,612 OSM in the northern band, 44 Overture at education and health sites). The game array now contains 28,344 descriptors, including the 20,688 prior records. Hero exclusions and detailed tiles can replace descriptors. This is **not** a count of surveyed buildings in New Town. The playable rectangle includes parts of neighbouring areas, including Rajarhat and Sector V. Its new north edge is -6200 on the existing rotated game grid, not an administrative boundary.
- **17** mapped parcels, **46** legacy footprints associated by spatial overlap. Campus buildings get perimeter fins, glazing and sunshades, not copied institutional logos or real interiors. The original GIS tile owns Amity; one overlapping candidate was rejected. Grounds with no matching model remain grounds. 1,395 clipped street lines, 55 water polygons and 17 park polygons extend the north. Connectivity across the seam, small unnamed schools, courtyards, transport routes, boundaries and shops still need review.
- **257** named stops: 11 school, 9 university and 9 college tags, plus 20 health/civic, 56 food, 45 travel and 107 market/office points. These are **mapped places**, not 257 surveyed structures. A plaza can serve multiple stops. Some do not have a known building at all. The street boards and planters are game wayfinding props; constrained frontages use a ground ring. The games do not grant access to real private spaces.
- Ten additional outlines have a numeric height, nine more only levels. All remaining heights, floor detail, road widths, signs, exterior colours, paving and planting are illustrative. No surveyed elevation or façade photographs were added. [Gaps](gaps.csv) covers this import: height status, skipped conflicts and approach verification. It is not an exhaustive inventory of real-world omissions.

## Editing alongside Antigravity

Keep authored GIS tiles and landmarks separate from the compiled game. Work on a branch from the same commit, fetch before publishing and never force-push over the other editor. Use the following ownership split:

| Path | Edit here |
| --- | --- |
| Blender/NewTown and Source/src/amityPilot* | Integrated Amity pilot, original model and audit; pilot wins on overlap |
| Source/src/newtownData.json and newtownLandmarks.json | Existing base data and bespoke models. If reordered, regenerate the overlay and review spatial matches |
| Source/city | Python capture, modelling, source audit, [tile inventory](coverage.csv), six initial school kits |
| Source/src/cityExpansion.json | Generated, compact source layer; never hand-edit |
| Source/src/city.js, newtown.js, map3d.js | Streams, signage, map, collision and exterior geometry |
| Source/src/passport.js, atlas.js, main.js | Local progress, controls, routed discovery and search |
| Play.html | Generated solo bundle. Resolve source conflicts first, then rebuild instead of merging minified lines |

The browser preserves its existing 360-game-unit streaming chunks. **180** indexed 250 m cells in EPSG:32645 contain new building centres, not 180 finished survey tiles. The metre-based export uses the fixed [grid](../../Blender/NewTown/grid.json) at E=655000, N=2497000. The inverse affine conversion from the game's rotated, rounded coordinates is approximate. Vertical origin in these kits is a flat local plane; no DEM adjustment. Do not load these GLBs alongside the procedural layer without suppressing the corresponding source keys.

### Blender starter tiles

These are **additional wings only**, not full scenes. Each has an editable intermediate JSON, .blend and .glb. Adjacent tiles own whole buildings by centre; grounds are clipped. Source key, source date, geometry confidence and height confidence are in mesh extras. Turn off the Illustrative façade details collection to inspect simple massing. A parcel label describes the plot, not the use of each building.

| Parcel | Tile keys | New outlines |
| --- | --- | ---: |
| The New Town School | T_-16_-1 | 6 |
| Delhi Public School, New Town | T_-13_3, T_-12_3, T_-13_4 | 6 |
| Delhi Public School, Megacity | T_-4_6, T_-4_7 | 6 |

From Source, with the project dependencies installed, Node 24 and Blender 4.3+:

```sh
node tests/city.mjs
node tests/world-api.mjs
node tests/physics.mjs
npm run build
node build-offline.mjs
cd ..
python3 -m http.server 8000 --bind 127.0.0.1
# Open http://localhost:8000/Play.html
```

To work with GIS from **Source** (a local Python virtual environment, not required to play):

```sh
python3 -m venv /tmp/nt-gis
. /tmp/nt-gis/bin/activate
pip install -r city/requirements.txt
python city/coverage.py
python city/tile.py T_-16_-1 /tmp/nt-school /Applications/Blender.app/Contents/MacOS/Blender
# To refresh the raw data deliberately, in a new cache:
python city/capture.py /tmp/nt-inputs
python city/generate.py /tmp/nt-inputs
```

Rebuild the kits, the map, the tests and both game builds after a refresh. The generator uses dated snapshots. Live Overpass may rate-limit and results change. The initial site geometries came from OSM API way/node batches; refresh uses equivalent Overpass geometry by tag, not a fixed historical replay. The Overture reader selects seven row groups from a **single** December release shard. It is not exhaustive; re-audit the shard and row groups for a new release. Do not publish raw snapshots, contributor metadata, auth files or local data directories.

### Source schema and rights

- [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. Base/extension context snapshots 2026-12-20 to 2026-12-27 via Overpass and OSM API. Dates are data timestamps or retrieval dates, not observation dates.
- [Overture Maps Foundation, Buildings](https://docs.overturemaps.org/attribution/), 2026-12-16.0, ODbL 1.0. Supplements can be derived from shared or machine-detected sources, not independent verification. Spatial overlap is not proof of identity. Original geometry providers are credited through the Overture attribution page.
- The derived city database and geographic extracts in this folder are offered under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Original procedural art and code are not an assertion of ownership of the source data. Existing game asset licences remain as in [ART.md](../../ART.md).
- Footprint records are [source key, snapshot, x, z, outer ring, holes, visual floors, kind, site id or 0, height evidence]. Relative rings are half-game-unit offsets. Height evidence: positive mapped metres, negative mapped level count, zero unknown. OSM prefixes n/w/r mean node/way/relation. Source IDs for roads, water and parks are parallel arrays in sourceIds. A place keeps its mapped centre (mx,mz) distinct from the schematic game stop (x,z). Renderer batches are not individual survey records; provenance is stored per descriptor or data row.

## Next field checks

From public pavements where photography is permitted, avoid faces, children, vehicles' plates and private interiors. For each school above: capture one wide façade from across the street, a side view to establish floor count and setbacks, the public sign and a footpath/kerb view. Record direction and date. Verify Jadavpur University New Town Campus and HCG EKO boundaries before drawing any missing volumes. On the north seam, confirm street connections and water crossings. The K-28 position remains unverified; no private home pin is in this batch.
