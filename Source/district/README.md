# New Town • district expansion 03

**Browser edition.** Use the Play.html in this revision or run the Source client. The old localhost pilot and the separate Unreal project do not automatically load this layer. These are provisional exterior models for exploration, not a cadastral survey or a real-world route guide.

![St. Xavier’s, rendered by the game](xavier.jpg)

[Uniworld City, mobile viewport](uniworld-mobile.jpg) · [Webel IT Park, desktop](webel.jpg)

## Explore

- **Spawn → St. Xavier’s** faces a study of the academic block. The university’s street stamp is a separate destination. The previous generic centrepiece and floating title no longer render. The mapped campus now contains 28 footprint records (8 previous + 20 in this batch), not a verified count of named academic buildings.
- **Spawn → Uniworld City** and **Webel IT Park** start at street stops. Press E or tap Stamp nearby. Use **Map → Homes / Offices / Schools** to find residential estates, work sites or campuses. The directory includes 440 total game stops: 112 home, 66 work, 34 campus, 228 other. Some represent towers, branches or co-located businesses; they are not a count of unique institutions. The game includes neighbouring places outside the administrative area.
- **Map → All**: zoom in and tap an expansion footprint. Where there is a clear approach, the panel shows its database ID, date and height status. **Route** guides; only the separate **Go here** action jumps. A clear endpoint does not guarantee an unobstructed walk or identify a real entrance.
- Under **Games**, the illustration switch hides the custom academic façade, wayfinding, site surfaces and perimeter planting. It is not a global survey mode: it does not remove estimated heights, conventional building finishes, street furniture or older decorative assets.

![New building centres in 250 m UTM cells over existing roads](coverage.png)

## What the numbers mean

| Feature | Batch 03 | Evidence and limits |
|---|---:|---|
| Additional footprint polygons | 18,220 | Overture Buildings, not field-verified. All lack vertical data. 46,564 descriptors total across the three layers; not all are drawn, including hero/pilot exclusions. |
| Indexed 250 m cells | 1,171 | Centre ownership, not complete coverage. See [coverage.csv](coverage.csv). The WebGL edition streams geometry in the existing 360-game-unit chunks and retains its in-memory index. |
| Added stops | 183 | OSM nodes, ways and relations; 112 residential, 66 work, 5 campus/research. Occupancy, tenant names and storefronts may have changed. |
| Parcel overlays | 132 | OSM outlines simplified for the map. Membership and façade style are spatial approximations, not legal associations. |
| Point records | 1,780 | 873 trees, 856 lamps, 35 bus stops, 11 traffic signals, 5 benches. A stop does not prove a shelter. Draw distance, pooling and obstruction checks limit what is displayed. |
| Paths & surfaces | 399 + 103 | Selected walk/cycle/step alignments and sports, pool, play and parking surfaces. Flat game art; not additional route graph edges. |
| Blender + GLB kits | 10 | Selected expansion footprints only. Not exports of all original base buildings or all game assets. |

### Sources and rights

- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), snapshots 2026-12-27 from Overpass. Individual IDs use n, w or r. The .ql files here contain the queries; xavier.ql is a visual alignment cross-check, not a licence to access private service roads.
- [Overture Maps Foundation](https://docs.overturemaps.org/attribution/), Buildings release 2026-12-16.0. Same single shard and seven row groups as batch 02; providers credited on the attribution page. Some outlines are machine-detected. Close outlines can still split or merge real structures. No claim of independent verification.
- The derived geographic database and geographic extracts are available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Keep the credits. [Base art rights](../../ART.md). No Google data or downloaded satellite imagery was incorporated.
- [St. Xavier’s University, Kolkata – academic block](https://sxuk.edu.in/academic_block): [exterior](https://sxuk.edu.in/img/administrative_building1.jpg), [portico](https://sxuk.edu.in/img/administrative_building2.jpg), consulted 2026-12-27, capture date unknown. Reference only; images remain with their rights holders, no photos or logos embedded. Independently constructed bands, window slots, rose-coloured columns, diamond cladding, canopy, doors and railings. The choice of wing cf345215… inside OSM w511546889, rotation, façade extent, steps, floor count and heights are provisional. The landscaping is illustrative. No interior model is asserted for this wing.
- Each added building has a stable source key and dataset date in [districtData.json](../src/districtData.json), with the [batch 02 schema](../city/README.md). Source confidence refers to the horizontal outline, not the materials or height. Batched meshes share materials; per-feature records remain in the data, not individual scene nodes. Footprint IDs, fixture IDs and style gaps are in [gaps.csv](gaps.csv). The list is not exhaustive: excluded candidates, the pre-existing base and unmapped real places are not inventoried there.

### Reproduce and collaborate

From **Source**, Node 24, plus an optional Python venv with city/requirements.txt and Blender for GIS export:

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 8000
# Separate terminal, in Source:
node tests/district.mjs
node tests/city.mjs
node tests/physics.mjs
node tests/world-api.mjs
node tests/all-routes.mjs
npm run build
node build-offline.mjs
```

Open the local address Vite prints. If 8000 already serves the old pilot, use another port. The standalone Play.html is solo. The production worker still needs its own backend configuration. Do not mix different landmark ID lists in one room.

To refresh data, use a new untracked cache outside the repo. Existing snapshots are reused. Live results can change; inspect counts, anomalous names, tag classifications and shard availability before replacing the committed dataset.

```sh
python district/capture.py ../../cache-03
python district/build.py ../../cache-03
python city/coverage.py --district
for tile in T_-8_-5 T_-8_-6 T_-9_-5 T_-9_-6 T_-5_-5 T_-7_-5 T_-12_3 T_-15_11 T_-17_21 T_-31_0; do
  python city/tile.py "$tile" district --district
done
```

The game uses a legacy rotated affine grid, not literal metre coordinates. Tile export inverts it into EPSG:32645, origin (655000, 2497000), local metric axes, flat Z datum. [T_-8_-5.blend](T_-8_-5.blend) and [T_-8_-5.glb](T_-8_-5.glb) include the façade (text signs are browser-only). Other kits are development massing. Use the same command for further cells. Do not commit cache files, private pins or credentials.

For parallel work: refresh from the shared branch first. Edit src/xavier.js for the academic block, src/district.js for material/fixture rules, district/build.py for deduplication and source handling. Regenerate rather than hand-edit Play.html, JSON or GLB. Keep earlier IDs stable. Overture gap fill excludes known overlap, roads, water, reserved hero areas, Amity, the society and very small structures; selection is deliberately incomplete. Re-audit before replacing the base map. Tests check finite geometry, interactions and endpoint logic, not architectural accuracy or real travel safety.

### Next review from public pavements where permitted

1. St. Xavier’s, Action Area III B: a straight-on view of the signed wing with adjacent wings in frame, then a side view showing its position relative to the public road. Confirm which elevation faces the street, storeys, pavement and boundary treatment.
2. Uniworld City and Rosedale Garden Complex: wide exterior, tower lettering, podium line and ground-floor treatment. Verify the number and spacing of repeated towers.
3. Webel IT Park and Synthesis Business Park: primary frontage, sign spelling, glazing bays, building corners and skyline. Note whether mapped tenants are still present.
4. Include direction and date. Avoid identifiable faces, licence plates, private interiors and personal addresses. K-28 is still not positioned from a verified source.
