# Playing inside Shukhobrishti

[Open game](../Play.html) · [In-game screenshots and matched car and grass views](../Comparison.html)

## Try a visit

1. Enter a nickname, choose **Day** and open **My flat**. Try `M/86/1406`, save the game address and press **Play**. Press **E** by the entrance.
2. Walk with WASD. Drag to turn, scroll to adjust camera distance and press **P** for first person. Shift runs, Space jumps and G waves indoors. Use E near a door, or select a destination for a guided walk. Keyboard movement resumes manual control. The arrows on a small screen provide touch movement.
3. Choose **Lift B** and **13**. Your character boards, the doors close, the floor indicator advances and the doors open at the destination. Drag to look around. Use **Skip ride** for an immediate arrival.
4. At the landing choose **Stairs B** and **Climb manually**. Hold **W** to ascend or **S** to descend. **A** and **D** move across the flight. The route follows the handrails and turns at the half landing. Use **E** or **Enter Floor 14** to step off. You can also select a floor for automatic climbing, pause and resume, or step off at an intermediate landing.
5. Walk to **1406**. Explore on foot or select a room. Use **Landing** to leave. Take the stairs to **Terrace**. Descend to **G** for the lobby or use **Back outside** at any point.
6. Choose **Gym** in a residential lobby. A treadmill starts a timed run. Press E to step off, then select **Lobby**. The weight benches are scenery.
7. For driving, choose **Spawn → Boulevard car**, press E to board, use WASD to drive, then E to park. The vehicle stays on drivable surfaces. The outdoor map opens with M.

Try `E/402/0405` for a four-floor walk-up or `H/99/1404` for a three-bedroom flat. With reduced motion enabled, guided trips skip the animation by default. Choose **Enable rides** to see them. Manual stairs remain available.

## Implementation and limits

The game reuses the outdoor character, outfit, skeleton and animation mixer in each active 3D space. A short collision-aware follow camera contracts near walls. In tight areas, parts of the character can fill the view. P switches to eye level. Selecting a room computes a route around walls and furniture. Selecting the same destination again requests a shortcut.

One landing, dwelling, gym or transport space loads at a time. The staircase generates the building’s full sequence of landings, using two flights per storey. Movement follows a guided path along the steps. Cabin travel simulates movement with boarding, sliding doors, passing levels and arrival. The scene changes at the exit. Exterior footprints and apartment walls do not form a single continuous physical model. Detailed stair geometry, lift dimensions and level timings are illustrative. The gym is fictional and accessible through every residential lobby. Its location and equipment are not site claims. See [building evidence](INTERIORS-AND-TERRACES.md).

The car bodies, lamps, glass, rotating wheels and trim are original approximations. The game does not simulate mechanical suspension or wheel steering. The rough grass surface and near-camera wind-driven blades are illustrative. The fallback renderer uses a simplified floor plan, travel indicators and older vehicle shapes. Use Chrome with WebGL for the full experience.

## Checks

- Chrome with WebGL, normal motion. M-86 gym and treadmill, Lift B to 13, manual stairs to 14, flat 1406, room walking, camera switching, jump, guided climb to the terrace and exit. E-402 guided climb, walk through flat 0102, manual descent and ground exit. Boulevard car boarding, driving input, parking and map.
- Chrome with reduced motion in WebGL and fallback mode. E-402, M-86 and H-99 top floors, all room destinations, balconies, terrace, return to ground and re-entry.
- `tests/inhabit.mjs` checks 376 guided routes across 80 collision layouts, shoulder-camera coordinates and stair continuity through 15 levels. `tests/tours.mjs` checks landing and room targets for 20,700 simulated flats and 787 rooftops. The additional address, park, signage, street and garden checks passed. These are automated checks, with browser tours at sample addresses only.
- At the access-lane comparison camera a 1440 × 900 WebGL frame with shadow refresh submitted 1,654,267 triangles in 163 calls, up from 1,493,889 triangles in 198 calls. The added geometry has a cost. Cached meshes, nearby grass limits and lazy-loaded interiors constrain it. No mobile hardware performance or live multiplayer test was made.

