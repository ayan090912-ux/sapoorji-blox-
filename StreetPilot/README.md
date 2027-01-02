# Spandan street benchmark
Source-only overlay on the standalone game at commit cd3564f22bc97bda18b1dfedf4a6d36d79f82872. Leave the original Play.html intact. From StreetPilot:

    python3 prepare.py ../Play.html
    python3 -m http.server 8000 --directory dist

Open http://localhost:8000/ or street-report.html. No install, CDN or media API. Use current Chrome/Safari with WebGL2. Canvas fallback is slow; avoid assessing GPU playability from it. Private solo distribution; no backend added.

- prepare.py checks the Git blob identity; hooks.py asserts unique version-specific anchors. No generated game binary is needed in this branch.
- dist/district.js: seeded shared material/foliage textures; photo-inspired front modules on archived cores, linked to the original width, depth, rotation and storey count. GPU batches split every 42 m, detail tiers by proximity. Initial build on approach; hidden outside the pilot. Does not alter the base geographic data. Street extras are illustrative.
- dist/street.js: inputs, views, quality, route, and instrumentation. Pilot road 14, path (196,401.35) → (325,401.35). x,z are local game units, not geographic coordinates. Capture with ?view=1, keys 1/2/3. Add &before=1 to disable the new geometry. Eyes at y=1.8, target points in views. ?bench=1&quality=medium or mobile.html runs the test. ?city=1 uses the prior spawn flow; ?create=1 is the character creator. ?nofiller=1 hides added ambient objects only.
- dist/street-report.html: evidence, reference gaps, measured results, screenshot comparisons and field checklist. No physical GPU/device verification. Original asset and data notes in ART.md and RIGHTS.md.
