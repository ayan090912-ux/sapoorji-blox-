# New Town • Amity University | Batch 01

**T_-9_10 is a review model, not a survey or a finished photoreal city.** Download [Walk.html](Walk.html) using **Download raw file**, then open it locally in a WebGL 2 browser. The model is embedded; no server or install is required. For editing, download the [Blender scene](results/T_-9_10.blend) or [GLB](results/T_-9_10.glb). The live game is unchanged.

![Amity campus, interpretation of west elevation](preview.jpg)

- Walk: drag to look, WASD/arrows, Shift to run. R resets. Aerial: orbit and wheel/pinch. Mobile: right-side drag, left joystick while walking. The four top controls are scenery, confidence, lighting and help. The clock is not live; night is an illustrative preview, not an observed lamp inventory. Collision checks cover the three building footprints, not small props. Only the 250 m cell is walkable. Campus access in the physical world can be private.
- Blender: Solid shading → Color → Object for evidence colours; toggle collection **03 FILLER** via the eye in the Outliner. Teal = real-mapped, amber = photo-estimated, violet = filler. No real-surveyed objects yet. Presentation lights and backdrop live in 04, outside the geographic model. Objects store source, source_date, confidence, tile and licence. A mapped feature tag authenticates its plan or point, not a notional width or height.
- Controls and scene tested in a Linux workspace, not on an M5 Mac or physical phone. Keep one tile open. The viewer batches linked trees and simplifies distant leaf detail; it is not yet a city streaming engine.

## Data audit and plan

Grid: UTM 45N (EPSG:32645), east/north/up, 1 m per unit. SW = (655000 + 250i, 2497000 + 250j) m. This tile spans E 652750–653000, N 2499500–2499750. Z zero is 2.25 m EGM2008. GLB exports Y up, Z points south. DTM unavailable: 30 m Copernicus **surface** data resampled at 25 m, with levelled courts and simplified road profiles. No inference of survey-grade ground levels.

**Coverage.png** plots the planning extent, the processed cell, and the Blender ortho under vector OSM footprints and centrelines. **tiles.csv** is a queue, not an official count. 53 × 65 candidate cells include land outside New Town. The search rectangle and snapped grid differ slightly at their edges. No authoritative AA I, II, III or CBD polygon has been adopted. OSM ways can extend beyond their search window; road hits count ways with a vertex, not all intersections.

In the broad rectangular OSM audit: 93,523 building records; 17 height tags and 408 level tags. 1,367 major-road ways, 106 rail ways, 1,958 water ways, 907 street-lamp and 12 traffic-signal records, 216 shop records. These **are not city totals**. See checks/inventory.json. Overture, terrain and photographic checks are limited to the pilot. Mapillary coverage and official plan rights remain unverified. No private pins or real resident data are used.

Pilot: 3 OSM footprints, 15 distinct road ways and 5 gate points plus a university parcel. Two buildings cross edges; retained whole, not additional completed tiles. Overture matches all 3 outlines but may use the same upstream source. 14 additional building candidates and 19 POI records at 6 positions await corroboration. No unverified named businesses, signals or street lamps placed. Gaps include assumptions, not just omissions: see gaps.csv, checks/overture.json and field.md. Estimated roof heights: 11.2 / 23.8 / 42.3 m for the curved, east and north elements respectively. These are adjustable visual estimates, not observations. Roof services, PV arrangements, tree species, location, dimensions and fine details approximate. The older aerial is not evidence of current occupancy.

## Resume

Run `python3 src/checkpoint.py` from this directory after checkout or extraction. Verify progress.json before working. The hashes are for this specific delivery, not equivalent re-exports (Blender files can vary). Do not blindly advance the queue or run the campus generator on other tiles.

1. Secure authorised reference geometry for the planning area. Continue the three Amity edge cells in progress.json one at a time; use shared source IDs to avoid double-counting. The fourth campus footprint lies outside this pilot.
2. Next priority: Shukhobrishti K-28 when independently identifiable. Keep local pin and any private evidence outside the repo.
3. Then principal road and transit corridors, followed by the remaining neighbourhoods within confirmed boundaries. Check POIs before modelling names.
4. Run QA and compare field photos per tile, then persist a new batch checkpoint. No background jobs are running.

## Rebuild in a separate copy

Tested Blender 4.3.2, Python 3.12, Node 24. With these already available, use these project-local commands from this folder. The supplied viewer and exports do not require rebuilding.

    python3 -m venv .venv
    .venv/bin/python -m pip install -r requirements.txt
    npm --prefix viewer install
    PY="$PWD/.venv/bin/python" bash rebuild.sh --renders

Default Mac Blender path is /Applications/Blender.app/Contents/MacOS/Blender. Set BLENDER to override. The build reads the frozen inputs; it does not need the large raster, live APIs or git credentials. Rebuilding rewrites results and Walk.html in that copy. Inspect checks/qa.json: vertex deviations test transfer from OSM, not geodetic error. The 0.5 m surveyed-height test is **not evaluable**.

Optional connected jobs, **in a working copy only**: run src/freeze.py with the same Python to refresh the tile from Overpass plus Copernicus (about 50 MB raster). Run src/crosscheck.py to reproduce the pinned Overture query by selected Parquet ranges. Run src/coverage.py after the top render to refresh the regional OSM counts and diagram. The two OSM jobs cache downloads under cache/. For a genuine refresh use an empty cache directory. Review version and date mismatches instead of silently replacing the source snapshot. Update this batch with src/checkpoint.py --write only after QA and inspection. See LICENSES.md before redistribution.
