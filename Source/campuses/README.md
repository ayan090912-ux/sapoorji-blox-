# Campus walk · New Town 05

**[Play the browser game](../../Play.html?raw=1)** or **[inspect just the three studies](Campuses.html?raw=1)**. Download a fresh copy of the HTML, then open it in a current browser with WebGL enabled. Both files work offline. The review page has orbit, zoom, reset and day/night controls. It deliberately hides the rest of the city and uses plain massing behind the feature sides.

![The Newtown School from the game, with the Collect prompt](walk.jpg)

## Try it

1. In the game, choose **Spawn → Newtown School** (the patterned screen), **DPS rotunda** or **Aliah University** and enter the city.
2. At the viewpoint, press **E** or tap **Collect**. You can also start elsewhere and choose **Games → Campus walk** to get directions. Selecting a route does not teleport you.
3. Collect all six views in any order. The other three are St. Xavier’s University, UEM Kolkata and Techno International New Town. Collection is local to this browser and origin, independent of the existing 440 street stamps. No account, private pin, or device GPS is used by the walk.

The illustrated façades switch under Games controls this art layer. It does not remove base massing, its estimated heights, or every legacy decoration. These routes are for play, not real-world directions or permission to enter a property. A route endpoint test does not guarantee every segment is clear.

## Three new exterior studies

Model review screenshots (isolated, not gameplay): [The Newtown School](review-nts.jpg) · [Aliah arch court](review-aliah.jpg) · [DPS rotunda](review-dps.jpg) · [Night](review-night.jpg) · [Mobile layout](review-mobile.jpg)

Each file below contains the selected building only, including its shell and study, not a claim to cover the whole campus or cell. The new DPS study replaces the generic front on that block in the game. Do **not** stack its mesh over the previous DPS shell. Other existing location and passport IDs are unchanged.

| Study | Editable scene | GLB | What needs a new photograph |
| --- | --- | --- | --- |
| The Newtown School · patterned white lattice | [T_-16_-1.blend](T_-16_-1.blend?raw=1) | [T_-16_-1.glb](T_-16_-1.glb?raw=1) | From an allowed street viewpoint, confirm which wing has the screen, its return at the corners and number of rows. |
| DPS Newtown · curved glass corner | [T_-12_3.blend](T_-12_3.blend?raw=1) | [T_-12_3.glb](T_-12_3.glb?raw=1) | Check the corner radius, sign, adjoining wing heights and paving from the public side. |
| Aliah University · arch court | [T_-9_7.blend](T_-9_7.blend?raw=1) | [T_-9_7.glb](T_-9_7.glb?raw=1) | Confirm the triple arches’ orientation, roofline and window spacing from outside the campus. |

Approximate model centres, not entrances: Newtown School 22.570788, 88.469363; DPS 22.581770, 88.478936; Aliah 22.589625, 88.486487. Record date and direction. No people, vehicle plates, private spaces or identifying details of children are needed.

**Accuracy:** mapped footprints with photo-estimated architecture. Wing assignments, heights, floor counts, material colours, sign typography and spacing are not independently verified. Rendering assumptions: 24.8 / 15.7 / 33.5 game units respectively. The game retains its historical scaled, rotated grid. The Blender files use EPSG:32645, local 1 m units, a fixed grid origin (655000 E, 2497000 N), and centre-owned 250 m cells. The coordinate conversion is approximate. Ground is illustrative, with no new terrain model or survey tolerance claim. The GLB and Blender files contain the same batched study transforms as the game but not canvas text, animated emissive windows or all browser shell finishes. Object extras separate mapped, photo-estimated and filler data.

## City detail

[Coverage by cell](coverage.csv) · [Full source and gaps register (CSV inside ZIP)](gaps.zip?raw=1) · [Three study model origins](models.csv)

![Street detail eligibility by cell](coverage.png)

The 17,641 **existing** footprint descriptors in the new near-street layer get procedural windows, frames, rooftop trim and selected balconies, AC boxes, shutters or awnings. The styles are 16,683 low-rise, 783 housing, 91 office, 82 campus and 2 retail. These counts describe the renderer, not real land-use statistics. The register includes these plus the three individual studies: 17,644 IDs across 1,159 grid cells. Only ten of these rows carry a mapped height. An OSM level count is not the same as a surveyed height.

The renderer considers up to five exterior edges at least eight game units long. It draws up to four nearby shells on coarse controls, nine otherwise, separately from the earlier detail layer. A 128-unit spatial index, movement threshold and buffer disposal bound active geometry. The generated elements are visual, not interior plans or additional collision solids. No physical iPhone performance claim. Older base shells can overlap, and neighboring districts are included. This is not a full inventory of New Town.

## Rebuild and handoff

Run from **Source** with the locked npm dependencies, Node 24, the Python packages from [city/requirements.txt](../city/requirements.txt), and Blender (tested with 4.3.2). No map download is needed for a normal rebuild.

```sh
node tests/campuses.mjs
node tests/city.mjs
node tests/architecture.mjs
node tests/district.mjs
node build-offline.mjs
npm run build
node campuses/preview.mjs
python campuses/inventory.py
python buildings/export.py /tmp/campus05 --campuses --blender /Applications/Blender.app/Contents/MacOS/Blender
```

Use a separate export directory for this batch. To export a procedural building as well, append **--extra-id** and the numeric index from gaps.csv. The optional **--tile** filter applies to selected models only. The old **--all** flag is for batch 04, not for generating 17,641 models. For local play with the checkout, stop any previous pilot using the port and run `npm run dev -- --host 127.0.0.1 --port 8000 --strictPort`. This does not deploy the production multiplayer service.

- [campusWalk.js](../src/campusWalk.js) owns campus IDs, wall selection, height and detail. [campusTrail.js](../src/campusTrail.js) handles route selection and local progress. [streetLife.js](../src/streetLife.js) handles close-range city detail.
- [join.py](join.py) reconstructs the legacy polygon joins from the project's local December 20 Overpass full building geometry extract. Run `python campuses/join.py /path/to/core.json` only to refresh these joins. The compact result [streetMatches.json](../src/streetMatches.json) is committed. The source guard requires matching legacy centre and index. The overlap test requires at least 0.84 intersection over union among eligible polygon records. Regenerate and check IDs after replacing any source layer.
- [extract.mjs](extract.mjs) outputs the renderer's transforms for the Blender pipeline. Rebuild the HTML after editing JS. Do not overwrite current work with older versions of Play.html. The Unreal edition is a separate project.

## Sources and licences

- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), Overpass snapshots 2026-12-20 and 2026-12-27. Aliah w892866489 in w511546893; DPS r5341865 in w514006645; Newtown School campus w515064892. [Overture Maps Foundation Buildings](https://docs.overturemaps.org/attribution/) release 2026-12-16, including 48bf08bf-8a83-4c99-89e4-a9f319b3d888. See [previous source notes](../district/README.md) and [art credits](../../ART.md). The geographic database/extracts are [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- Reference photographs viewed 2026-12-27, capture dates unknown: [Newtown School / Abin Design Studio](https://www.archdaily.com/769463/the-newtown-school-abin-design-studio), [Newtown School courtyard](https://www.archilovers.com/projects/160162/the-newtown-school.html), [DPS exterior](https://school.careers360.com/schools/delhi-public-school-newtown-kolkata), [DPS aerial reference](https://ezyschooling.com/school/delhi-public-school-newtown-newtown-kolkata), [Aliah campus](https://findmycollege.com/colleges/aliah-university-kolkata-55246/gallery). Observation only; no third-party photos, textures or logos copied. The motifs, signs and landscaping are original interpretations. No Google imagery, street panoramas or 3D tiles were used for this work.
