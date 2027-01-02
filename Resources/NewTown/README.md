# New Town, Kolkata · resource audit
2 January 2027 · **Research only. Nothing was added to the playable world.** Compared to [the review build in PR 4](https://github.com/ayan090912-ux/sapoorji-blox-/tree/cd3564f22bc97bda18b1dfedf4a6d36d79f82872), not the older default branch, Unreal runtime or a live server.

**Do not merge another city on top.** All 249 Kolkata Open City footprints in the priority areas match OSM. Already 248 have a strong match to stored game outlines. Its best contribution here is a comparison network and a metro alignment, not new buildings. Mohanagar’s ward-based release has **zero** building representatives in the priority areas, despite its 340,711 citywide records. No freely reusable full, textured New Town city model was verified.

[38-source manifest](report/resources.json) · [Downloaded files and SHA-256](report/downloads.csv) · [Existing game assets](report/game-assets.csv) · [Coverage by location](report/coverage.csv) · [Work list](report/gaps.csv) · [Credits and licence gates](CREDITS.md)

## What was measured

No reusable, authoritative current jurisdiction polygon was verified. The [NKDA map](https://nkdamar.org/storage/files/map-new.pdf) is a 2018 zone drawing, not a ready-to-import boundary. The regional OSM data gives named place points, not a confirmed NKDA perimeter. Do not use Rajarhat’s limits instead. **None of these numbers is a completion percentage for New Town.**

- **Priority union, 3.7369 km²:** eight mapped sites (Shukhobrishti, Amity, St Xavier's, Aliah, DPS Megacity, Axis Mall, Eco Park including water, Tata Medical Centre) plus five 300 m circles centred on the mapped points for Action Areas I, II, III, New Town CBD 2 and the centroid of Biswa Bangla Gate. CBD 2 is not the entire CBD. [Anchor IDs](report/anchors.json). These are study areas, not property surveys.
- **Research window, 180.5578 km²:** the project's pre-existing district query, [88.413, 22.530, 88.543, 22.652] west/south/east/north, including other localities. It is a search envelope only. The 1,708 Mohanagar records in this window are not evidence of New Town coverage.
- Counts use one interior representative per footprint, the midpoint of each node-pair for roads, and clipped length for Kolkata Open City lines. They are not area-weighted counts. The original sources overlap; never add their totals.

| Check | Priority union | Wider window |
|---|---:|---:|
| OpenStreetMap building polygons | 525 | 73,698 |
| With numeric height / with levels (can overlap) | 0 / 10 | 15 / 390 |
| Strong stored-game outline matches | 314 | 28,174 |
| OSM outlines more than 2 m from any compared shape | 27 | 45,144 |
| Overture records in sampled shard | 1,637 | 166,971 |
| Filtered Overture candidates | 447 | 54,311 |
| Street segments / failed game proximity check | 2,627 / 261 | 91,073 / 44,177 |
| Individually mapped tree nodes / no game tree within 3 m | 2 / 0 | 947 / 64 |
| Named POIs / absent by ID from the two game place indexes | 82 / 47 | 889 / 624 |
| Named education POIs / absent by ID | 4 / 0 | 61 / 35 |
| Kolkata Open City footprints / clipped roads | 249 / 33.573 km | 9,466 / 346.346 km |

**First place to check: Shukhobrishti.** In its OSM polygon, 24 of the 27 isolated OSM outlines, 118 of the 447 supplementary candidates and 211 of the 261 road checks occur here. The game splits towers and staircases differently from OSM. Compare connected buildings and the local alignment first; don't replace blocks with generic boxes. The [developer’s master plan](https://www.shukhobrishti.com/plans) shows the boulevard, landscaped centre and block families but cannot verify present-day K-28 positioning. The game’s annotated 665 residential modules are not 665 independent mapped footprints.

**Campuses:** Amity has 4 OSM outlines and 15 Overture records; St Xavier's has a university polygon but zero building polygons in this OSM test versus 50 Overture records. Aliah has 23 vs 48, DPS Megacity 7 vs 34. A gap in OSM is not a missing campus. The [HIDCO layout](https://www.wbhidcoltd.com/upload_file/maps/7ad29913b423a994d98d1cb6631ad563.pdf) labels St Xavier's and Bengal Shapoorji; the [combined sheets](https://www.wbhidcoltd.com/assets/frontend/pdf/LocationMaps.pdf) label Aliah and show proposed works. These are name and planning cross-checks only. No planning geometry or photographs were copied into game assets.

## What to reuse

1. **Building geometry:** Geofabrik OSM first, then Overture only for gaps. [Review layer](report/review-only.geojson.gz) contains 474 original candidate polygons in WGS84, not generated meshes. Unzip with gzip and inspect in QGIS. All are unapproved. 35 have overlapping candidate geometry; two of those also intersect street centrelines. Check stale detections, roads, water, site access and all hidden/custom models before integration. [Per-building ledger](report/buildings.csv) and [Kolkata duplicate checks](report/kolkata-joins.csv).
2. **Height:** prefer surveyed values, then explicit mapped height; retain levels separately. Six Google Open Buildings Temporal 2023 height/presence overview pairs were read at 4 m. At 253 priority OSM representative points, the pixel has presence ≥0.75 and a positive estimated height. This is a triage threshold, not a probability of accuracy. Only six comparison pairs met the criteria in the wider window, with a 3.51 m median absolute difference from OSM; insufficient for calibration. No estimates applied. GLO-30 is a surface model, not a source of building heights or pavement grades.
3. **Transport:** use OSM as the canonical network. The [metro reference layer](report/metro-reference.geojson.gz) is the clipped 2D centreline from Kolkata Open City. Its 17.977 km unfinished Orange Line section **in the wider window** is marked not open by that source. Tracks in the file are not proof of passenger service. The [24 September 2026 Ministry bulletin](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2314574&lang=2&reg=48) lists the commissioned Orange section through Belaghata. The operator site failed direct checks. Verify a later official station list and timetable before enabling trains. SUMO can later simulate left-hand traffic; no simulation was run.
4. **Visuals:** check the 27 GLB containers already in the repository before modelling. Also indexed 31 Blender files, seven ZIPs and Unreal assets by path and Git ID; identical tile filenames across folders can be different revisions. Existing licences are not automatically transferable. Keep OSM2World as an optional batch exporter; the QGIS tool and Mapforge are alternatives, not layers to stack. Use existing CC0 materials first. Reserve COLMAP for permission-cleared photo sets. No local Mapillary API credential was available, so its coverage is unknown.
5. **Field priorities:** public views of Shukhobrishti's frontage and junctions, signs and storeys; roofline and scale controls at St Xavier's and Amity; tree and lighting survey around Eco Park and the society. Only two tagged trees in the priority union signals inadequate inventory, not sparse vegetation. No private home pin is needed.

## Reading the tests

- A strong match means best individual intersection-over-union ≥0.60. More than 2 m clear is a screening rule, not ground truth. The remaining 184 OSM footprints are ambiguous. Stored index includes outlines, legacy boxes, local residential modules, Amity and reserved/hidden records. A stored shape may not render. Unindexed custom meshes can still exist. The test never assigns a new identity or replaces a model.
- Overture: one pinned building shard, all 11 bbox-matching row groups. Candidates are at least 20 m², not already known by Overture ID and over 2 m clear of stored shapes, OSM buildings/parts and Kolkata Open City. This is not a complete global release scan. Building parts are not counted as buildings. OSM numeric height accepts plain positive metric values and m/metres suffixes, not ambiguous feet or mixed units.
- Street checks cover consecutive nodes on vehicular OSM highway classes, including service ways, not a verified drivable graph. A segment fails if any of its 10%, 50% or 90% samples lies over 5 m from the compared linework (which also includes game paths). No inference about access, direction, topology or lane count. Tagged proposed/construction highway records are separate. POIs are named amenity, shop, office, tourism or leisure features. ID misses can still be present as landmark or shop logic. No real-world total for missing trees, shops or buildings is known.
- [1,506 gap records](report/gaps.csv) include multiple checks per object. They are not 1,506 new structures. Tree, façade, sign and site checks remain open. [Machine results](report/coverage.json) · [Snapshot and transit metadata](report/decoding.json) · [Conflict checks](report/checks.json).

## Reproduce without running anyone's game

Use a fresh directory containing this folder, Python 3.12, curl and several GB free. This downloads open input files, not any game engine. Cache paths are relative to this directory. Do not push the raw cache.

```sh
python3.12 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python audit/fetch.py
python audit/osm.py
python audit/overture.py
python audit/temporal.py
python audit/audit.py
python audit/verify.py
```

The first four scripts materialize the pinned sources and reusable caches. On a warm cache only rerun the last two. Do not use Python -O (assertions are integrity checks). The pinned game commit is fetched separately so this review can live on a branch without PR 4. The manifest, downloads ledger, and documentation are research snapshots, not rewritten by the counting code. The mutable Mohanagar data-latest release, dated PBF and Overture shard can move or expire. A hash mismatch must stop the run; never replace the input silently. No promise of future snapshot availability. Source data dates refer to releases or commits, not field dates.

For a licensed authoritative WGS84 Polygon or MultiPolygon inside the research window, use `python audit/audit.py --boundary boundary.geojson --out custom`. Read the **User boundary** row and custom extracts. The default verifier only covers the frozen report. Projected measurements use EPSG:32645; 250 m cell T_0_0 starts at E 655000, N 2497000. Original 2D game coordinates use the project's affine approximation. All results are research estimates, not navigation data.
