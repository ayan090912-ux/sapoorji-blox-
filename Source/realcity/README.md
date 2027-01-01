# New Town · street and geometry update 07

Download this revision’s **[Play.html](../../Play.html?raw=1)** and open the saved file in Chrome with hardware acceleration. Pick **Spawn → Biswa Bangla Gate**, enter a display name, and choose **Enter New Town**. Try the night setting, then start another visit at **Amity University**. The standalone file is for solo play. This change is for the browser game; it does not change the Unreal app or update an existing download.

## See the change

These are in-game captures, not concept renders. Both gate shots use the same named spawn. The camera position changed: you now arrive on the approach instead of underneath the ring. This is not a pixel-aligned comparison.

| Previous arrival | New arrival |
|---|---|
| ![Trees and lamp at the old spawn](before.jpg) | ![Twin arches and gallery from the new approach](gate.jpg) |

**Amity University Kolkata** — a forecourt arrival, leaf detail, and a temporary shell while the existing detailed model loads. The model is an architectural interpretation, not a new scan.

![Amity street view](amity.jpg)

**Biswa Bangla Gate at night** — touch viewport in Chromium, 844 × 390. Not a physical phone test.

![Gate on a mobile-sized display](night-mobile.jpg)

## What is real, and what isn't?

- **Third rotary:** the centre comes from the two rings of OSM relation 17304258. The original mesh uses [HIDCO’s published dimensions](https://www.biswabanglagatekolkata.in/gate.php): two 55 m arches, a 60 m diameter walkway at 25 m, three lifts and two staircases. The actual curve, angle, supports, access enclosures, lettering, glazing and lighting are estimated from references. The median, paths, railings and landscaping are illustrative. No accessible interior. The four supports block movement. The previous landmark is disabled, not stacked underneath.
- **Existing city blocks:** 18,677 eligible old boxes → 17,044 conservative Overture matches → **17,036 active replacements**, with eight reserved for existing landmark coverage. These are not new buildings. Of the active outlines, 17,002 are still four-sided. The new polygons inform the game mesh, hit tests, inspection and nearby façade system. They do not prove what the walls look like. The 1,633 unmatched candidates retain their previous representation.
- **Institutions:** parcel associations include 13 buildings at Aliah University, four at Delhi Public School Megacity and three at Tata Medical Centre. These are counts of corrected outlines, not a complete inventory or confirmation of each building’s use.
- **Street details:** residential windows no longer sit behind an office-glass overlay on the updated model path. Reworked road faces and surface shading, planting, overhead labels and the gate's day/night response. The existing “Show illustrated façades, signs and planting” switch also controls the gate dressing. It does not suppress every non-surveyed object in the legacy game.
- **Accuracy limits:** none of the 17,036 matched source records carried height or storey data. Existing heights, wall finishes and many signs are illustrative. Street photos, verified building numbers (including K-28), rooflines, terrain and current shop fronts remain incomplete. The game bounds include neighbouring areas. No administrative completeness claim, Google extraction, private pin, paid asset or new third-party city mesh.

## Geographic files

![Map of the occupied output cells with context roads and location markers](coverage.png)

| File | Scope |
|---|---|
| [NewTown-07.zip](NewTown-07.zip?raw=1) | 606 occupied 250 m cells of **only the corrected building shells**, GLB, LOD0. Includes manifest, credits, gaps and suppressed indices. Not a standalone game or full city. |
| [Gate.blend](Gate.blend?raw=1) · [Gate.glb](Gate.glb?raw=1) | Original landmark in metres, cell T_-15_2. Dynamic illumination, browser shader effects and canvas lettering are runtime features. |
| [T_-4_6.blend](T_-4_6.blend?raw=1) · [T_-10_7.blend](T_-10_7.blend?raw=1) · [T_-19_6.blend](T_-19_6.blend?raw=1) | Example cells near DPS Megacity, at Aliah, and a dense 188-building cell. |
| [tiles.csv](tiles.csv) | Active cell counts, southwest origin (EPSG:32645) and SHA-256 for each GLB. |
| [gaps.csv](gaps.csv) · [coverage.csv](coverage.csv) | Matched candidate locations and their outstanding checks, including the eight inactive indices. Not a census of unmatched city features. |
| [RIGHTS.md](RIGHTS.md) | ODbL geographic data, image credits, snapshot dates and references. |

**Coordinate convention:** GLB +X east, +Y up, −Z north, metres. Add the cell origin to X and −Z to recover projected east and north. Blender imports +Z up. The minimum grid reference is not an administrative boundary: T_0_0 starts at E 655000, N 2497000. Ownership follows the old building centre, so a footprint can extend across a cell edge. Replace the corresponding old index, do not append duplicates. The browser runs the same outlines in its existing rotated and scaled game system (including 1.115 visual scale for the gate) and its own chunk manager. It does **not** download 606 GLBs during play.

## Check and reproduce

From **Source** with Node 24, npm and the committed data:

```sh
npm ci
node tests/realcity.mjs
node build-offline.mjs
npm run build
npm run dev -- --host 127.0.0.1 --port 8000 --strictPort
```

Open http://127.0.0.1:8000/ while the dev server runs. The production build warns about the large JS bundle. No target phone frame rate has been measured.

The committed JSON is sufficient to recreate the GLBs. Run in a working copy: tiles.py replaces the archive and manifest. Use a fresh output folder; blend.py saves beside each GLB and replaces any .blend of that name.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r city/requirements.txt
OUT=$(mktemp -d)
node realcity/export.mjs "$OUT"
python realcity/tiles.py "$OUT"
blender -b --factory-startup --python-exit-code 1 --python realcity/blend.py -- \
  "$OUT/Gate.glb" "$OUT/T_-4_6.glb" "$OUT/T_-10_7.glb" "$OUT/T_-19_6.glb"
python realcity/coverage.py
```

On Mac, substitute /Applications/Blender.app/Contents/MacOS/Blender if needed. For the optional coverage plot, set REGULAR and BOLD to local TrueType paths if DejaVu Sans is not installed. Use Shapely 2.1+ with GEOS 3.10+ for triangulation.

**Optional raw-data audit:** use the untracked district cache (b97, b99, b102, b105, b107, b108 and b110 Parquet files from Overture Buildings 2026-12-16.0, and names.json from OSM 2026-12-27). See [district/capture.py](../district/capture.py) and [city/capture.py](../city/capture.py) for retrieval. The archive may expire and a fresh Overpass response is not the same historical snapshot. Do not relabel a different release with these dates. The build used the project cache, not fresh imagery.

- Run `python realcity/check.py /path/to/cache` against the supplied ZIP. It checks every base and roof, index and source, converts the GLB vertices back to game coordinates, and measures projected boundary differences against the original WKB.
- To refresh the matches in a working copy, run `python realcity/reconcile.py /path/to/cache` **before** export and rebuild both browser bundles. This replaces source JSON and CSVs. Review the changed IDs, dates, exclusions and count assertions before publishing. Minimum intersection-over-union 0.81; maximum legacy outline distance 2.15 game units. Reject invalid geometry, ambiguous IDs, holes, protected zones and existing detailed assignments.
- The raw comparison across 17,036 exported outlines returned a median of 0.0441 m and maximum of 0.0629 m (densified Hausdorff distance). This measures conversion loss **relative to the cached outlines only**. It is not GPS accuracy or a ground survey. No surveyed height check was possible.
- Build checks included the existing 19 test scripts and the new geometry regression test, archive integrity and unique IDs, and opening the gate and three sample .blend files after saving. The other 603 building files were checked programmatically, not individually inspected in Blender.

## Field checklist

Only take permitted views from public space; avoid faces, plates, student information and private interiors.

| Where | What would improve the next model |
|---|---|
| Third rotary, T_-15_2 | Approach from two different public footpaths. Include the four feet, stair colours, lift cladding and median edges. One evening shot for the light pattern. |
| Amity University, T_-9_10 | Public frontage straight on and at 45°, with ground and roof visible in one shot. Check glazing divisions and the canopy. |
| Aliah University, T_-10_7, T_-9_7, T_-10_8 | Public road-facing elevations, floor count, parapet line and main entry sign. |
| DPS Megacity, T_-4_6 and T_-4_7 | Street-facing wall colour, entrance canopy and visible roofline; avoid pupils and drop-off times. |
| Tata Medical Centre, T_-11_1 and T_-11_2 | Exterior massing and visible floor count from a public road, excluding patients and vehicles. |
