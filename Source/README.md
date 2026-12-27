# Neighbourhood · Shukhobrishti

Open [Play.html](../Play.html) directly in Chrome to play solo. The file includes Three.js and the game assets. [Block guide](../Block%20guide.html) is a separate, searchable plan with links to evidence. Internet access is only needed to open the external references.

[Indoor controls, transport, gym and cars](PLAYING-INSIDE.md) · [Gameplay gallery](../Comparison.html)

## New Town districts

**Spawn → St. Xavier’s**, **Uniworld City** and **Webel IT Park** are quick starts. Use **Map → Homes / Offices / Schools** for the directory. [See the latest district batch](district/README.md) for the geographic scope, changing the façade, provenance, Blender export and next field checks.

## Find a home

1. Enter a nickname and open **My flat**. Type a game address such as `M/86/1406`, then choose **Find**. You can also select a block, staircase, floor and unit. Save the choice and press **Play**.
2. At the plaque press **E**. Walk to a staircase or lift and press **E** again, or use the destination strip. Pick a level, then a flat. Walk with WASD, drag to look, or select a room. Use **Landing** to go back. Select stairs for **Terrace**, then stairs again for **G** and **Outside**. **Back outside** returns directly. Ride in the cabin or climb with W and S. Selecting a floor on the stairs guides the climb. See the indoor controls for details. The [interior research](INTERIORS-AND-TERRACES.md) explains the three illustrative floor plans, sky garden and roof access.
3. During play press **B** for **My flat**. **Walk home** draws a route and **Go to entrance** takes you there. **Forget flat** removes the saved choice. **M** opens the map. Select a residential footprint, then **Choose a flat here**.
4. For an unknown letter, search the staircase number and check the plan. **Low** and **Tower** distinguish overlapping number series. The map's local sign override changes signage and search on this browser. Submit an empty sign to undo it. Aliases leave the underlying staircase and capacity unchanged.

The game stores an optional flat by browser profile and nickname. Anyone using that profile can access it. A nickname is not proof of identity. Use a fictional choice on a shared device. Saving a flat does not reserve it, establish occupancy or transmit an address field. In the networked build, player locations and public chat can reveal places you visit. Browser storage for local HTML files can vary with path and browser.

## Controls and places

Use WASD or arrows, drag to orbit, scroll to zoom, Shift to run, Space to jump, E to interact, F to wave, C to consume, P for first person, V for overhead view and H to hide the interface. Escape closes panels or opens the menu. On touchscreens use the on-screen controls. The menu includes the garden trail, time overrides, weather and sound.

Try **Spriha walk** for the pedestrian promenade, **Access Lane Number 4** for a curbed drive, **Cake counter** for chocolate cake and **Island bridge** for the pond. Pedestrians, vehicles, menus and activities are simulated. The clock estimates daylight at New Town. Weather and wind are artistic effects.

## What the plan means

[Research](SHUKHOBRISHTI-RESEARCH.md) lists citations, confidence, conflicts and unresolved questions. [Building index](BUILDING-INDEX.json) gives approximate game coordinates and sources for individual labels. The model has 782 residential staircases in two number series. Adjacent staircases can belong to a shared structure. Of these, 68 have evidence for a letter and 714 retain an unknown letter. Spandan, Sparsh and Spriha are families.

The game offers 20,700 possible choices across 120 modeled towers and 662 low-rise staircases. It uses 14 floors with six flats for its 2 and 3 BHK models, four floors with five flats for its seven labeled E staircases, and four floors with four flats for other low-rise models. These are design rules. Real heights, occupancy, unit distribution and access are unresolved. The map uses plan orientation and arbitrary game units.

## Graphics and checks

[Street update, source notes and measured rendering costs](STREET-PASS.md)

[Earlier street comparison](../Street-comparison.html) from the prior and current build. The same cameras, field of view and time presets are used with the interface and player hidden. The images are direct WebGL renders. The real photos informed the pale stepped elevations, larger areas of shade, slender balcony rails, sunshades and darker lanes. Repeated motifs, generic props and simplified figures remain visible. Height, block placement, glazing variation, courtyard drives and landscaping are artistic approximations.

Blender 5.3.0 was installed. The enabled 5.2+ Blender guidance was applicable to these meshes. The work used modular dimensions, solid Principled finishes, directional light, separate near and far detail, GLB reimport and mesh checks, plus SVG & 3D Design guidance for silhouette and multi-view review. The [editable facade](blender/scenes/facade.blend), [export](blender/models/facade.glb) and [mesh checks](blender/QA.json) cover the balcony, sliding reveal and stair shelter. The game uses compact instance data in `src/facade.json` with `src/township.js`. [Texture credits](INTERIORS-AND-TERRACES.md) cover the two 512 px CC0 samples embedded in `src/tiles.json`. No external texture requests. The skill bundles' helper scripts were skipped.

The old entry preview only showed a shared room for a selected home. The new browser routes were tested offline in Chrome in WebGL and fallback mode with E/402/0405, M/86/1406 and H/99/1404. Each covered entrance, top floor, apartment, all room destinations, balcony, roof, return to ground, exit and re-entry. High-rise tests also used the simulated garden at level 7. The route planner checked all 787 entrances from Spriha walk. Collision tests checked all 5,129 ground and upper landings, 20,700 flats, 28 nonresidential spaces and 787 roofs, reusing results for 80 distinct geometries. This checks paths through the model. Only the three sample addresses received browser tours. No frame-rate guarantee, mobile hardware test or online deployment.

## Build and check

Use Node 24 in this directory. Run `npm ci` to restore package dependencies and `npm run dev -- --host 127.0.0.1` for local development. Run `node build-offline.mjs` to update Play.html. Run `node build-index.mjs` to regenerate the JSON and offline guide. The latter checks the evidence list against the game directory.

Run the checks with `for t in tests/*.mjs; do node "$t" || break; done`. These exercise address ranges, aliases, entrance positions, building signage, parks, roads, collision, lamp and tree budgets, avatars, clock, representative routes, and the local Worker API. Run `node tests/all-routes.mjs` separately for the long route sweep if using the short test set.

- `src/residences.js` defines approximate plan rows. `src/layout.js` adds game streets and places. `src/address.js` resolves addresses and walkable entrances. `src/home.js` , `src/plans.js`, `src/visit.js` and `src/interior.js` manage home selection, movement, room geometry and the terrace. One interior loads at a time.
- `src/world.js`, `src/porches.js`, `src/surface.js` and `src/streetscape.js` build the facades, pavement and fittings. `src/verge.js` decodes and instances the Blender objects. The near canopy in `src/canopy.js` uses instanced branches and leaf sprays. The middle distance uses up to four detailed Blender trees, or two on the mobile preset. `src/edges.js` supplies ground detail. Distant trees use a cheaper silhouette. Geometry is reused across a moving window. The compatibility renderer simplifies greenery, lights and materials and shows interiors as movable floor plans.
- [Blender scene](blender/scenes/verge.blend) contains the three editable meshes. [GLB](blender/models/verge.glb) and [preview](blender/verge.png) show the set. Apply mesh rotation and scale, keep the three names and use solid Principled base colours. With Blender 5.3, run `blender -b blender/scenes/verge.blend --python-exit-code 1 -P blender/export.py`. The script exports the GLB, verifies bounds on reimport and writes local geometry to `src/verge.json`. Rebuild the game after exporting.
- `src/avatar.js` and `src/life.js` handle joint animation, people, birds and traffic. `src/garden.js`, `src/pond.js`, `src/parks.js` and `src/avenue.js` hold landscaped areas.

## Online build

The offline file disables server synchronization. Local passersby and their responses are simulations. The separate experimental Cloudflare Worker uses D1 for player presence, text chat and signalling. Use `npm run build` for the Worker bundle. Online hosting requires a hosting project, the DB binding and migrations in drizzle. Nothing was deployed. This prototype uses local credentials, client-reported movement and polling. Restrict hosting to trusted testers. Voice uses WebRTC with STUN and has no TURN fallback. There is no connection to an estate directory.

Three.js is provided under its [MIT licence](../Three-LICENSE.txt). No external map tiles or developer photographs are embedded in the game.
