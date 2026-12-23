# Shukhobrishti game map

The browser edition follows the orientation of the [developer’s master plan](https://www.shukhobrishti.com/plans). North points toward the upper left. This is a playable reconstruction for exploring New Town. It does not establish present-day gates, addresses, traffic permissions, survey distances or actual flat interiors.

## Road data

[Source/src/streets.json](Source/src/streets.json) contains 15 main polylines and 102 lane polylines. A polyline may represent part of a road or several connected streets. Coordinates are pairs of horizontal game units in the order x, z. [layout.js](Source/src/layout.js) adds the divided boulevard, the median openings and the island. The world, atlas, address preview, walking planner and Block guide consume this shared network.

Road data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The adapted street database is available in [machine-readable form](https://github.com/ayan090912-ux/sapoorji-blox-/blob/main/Source/src/streets.json) under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

We used public highway geometry in [the township area](https://www.openstreetmap.org/way/317129003), rotated it into the game’s plan orientation and aligned junctions and curves to the existing residential rows. The source area spans 88.502–88.520° E and 22.561–22.579° N. Examples include the [southern crescent](https://www.openstreetmap.org/way/656958800), [southern branch](https://www.openstreetmap.org/way/215512126), [island](https://www.openstreetmap.org/way/514009457), [market approach](https://www.openstreetmap.org/way/514009458), [western service road](https://www.openstreetmap.org/way/719355593) and two [western](https://www.openstreetmap.org/way/1022557739) and [eastern](https://www.openstreetmap.org/way/1022557740) groups of service lanes. The [master drawing](https://www.shukhobrishti.com/static/images/template/shukhobrishti/plans/MASTER%20PLAN_181119.jpg) informs connections where mapping is incomplete. Short court links, bends, road widths, crossings and the perimeter are approximate. Where the drawing and street centre lines disagree, the game keeps the paving clear of its building footprints and pond paths.

## Apartments and gardens

[Shapoorji Pallonji’s published typical floor plans](https://shapoorjirealestate.com/residential/shukhobrishti) informed the three game layouts in [flats.js](Source/src/flats.js). Each type has a mirrored version for paired entries.

| Home | Arrangement in the game |
| --- | --- |
| [Spandan, 1 BHK](https://shapoorjirealestate.com/files/assets/jpegs/Floor-Plans/Shukobrishti/Shukobrishti-%5B1-BHK%5D.jpg) | Offset kitchenette beside the landing, a bathroom beside the bedroom and an inset balcony off the living area |
| [Sparsh, 2 BHK](https://shapoorjirealestate.com/files/assets/jpegs/Floor-Plans/Shukobrishti/Shukobrishti-%5B2-BHK%5D.jpg) | Separate WC and shower, staggered bedrooms and a balcony at the end of the hall |
| [Spriha, 3 BHK](https://shapoorjirealestate.com/files/assets/jpegs/Floor-Plans/Shukobrishti/Shukobrishti-%5B3-BHK%5D.jpg) | Two baths, a kitchen projecting beyond the bath wall, dining space and a balcony between bedrooms |

The walkable rooms, address preview and in-flat map share a single plan. Room sizes and openings allow space for the camera and character. Mirroring alternates by game unit number. Actual flats and block-specific variations can differ. Floor counts and block labels retain the assumptions in [the research notes](Source/SHUKHOBRISHTI-RESEARCH.md).

The central pond, brick walks and island crossing remain. Rose Court, Lotus Grove, Lantern Garden and Marigold Square are fictional play spaces. Their passport and scores are saved locally in the browser when storage is available.

## Verification

From Source, use Node 24 after installing the project dependencies. Run `node tests/streets.mjs` for rotated footprint clearance and `node tests/garden-routes.mjs` for street centre lines, crossing access, garden visits, club routes and the light puzzle. Run `node tests/park.mjs`, `node tests/garden.mjs`, `node tests/all-routes.mjs`, `node tests/inhabit.mjs` and `node tests/tours.mjs` for the waterfront, building entrances, flats and terraces. Regenerate the browser game with `node build-offline.mjs` and the offline Block guide with `node build-index.mjs`.
