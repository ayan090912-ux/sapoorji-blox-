# Browser game art and sources

The game bundles its meshes, textures and character studio views with the source. Run `node build-offline.mjs` in Source to rebuild the standalone file from those assets. Play uses no external asset requests. The credits under Games link back to the original car and its licence.

## Characters

The adult base mesh, proportion targets and fitted assets come from the [MakeHuman project](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md) and the [MakeHuman system asset pack](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html). The assets used here are [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The game uses three fitted body shapes, brown eyes, eyebrow009, short01–03, bob01, afro01, ponytail01, shoes04 and garments from casual suits 02, 03, 05 and 06. Only exposed skin regions are included. The game supplies its own skeleton, skin weights, expression offsets, accessories and animations.

[people.json](Source/src/people.json) stores each mesh as a vertex count followed by a base64 buffer. The little-endian sections contain signed 16-bit XYZ in 0.1 mm units, unsigned normalized 16-bit UVs, four bytes per vertex for two bone numbers, their blend and padding, then unsigned 16-bit triangle indices. [person.js](Source/src/person.js) caches geometry across actors and gives each actor a separate skeleton and materials. The creator backgrounds in [portraitSet.json](Source/src/portraitSet.json) are three in-engine renders of Spriha walk. The player and companion remain live 3D models.

## Vehicles

[CarConcept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept) © 2024 Darmstadt Graphics Group GmbH. Model and textures by Eric Chadwick, released under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). The source credits Unity Fan’s [Free Concept Car 004](https://sketchfab.com/3d-models/free-concept-car-004-public-domain-cc0-4cba124633eb494eadc3bb0c4660ad7e). The game uses an adapted exterior with simplified geometry, new materials, lights and animated wheels. Source branding and the original cabin are omitted.

[coupe.json](Source/src/coupe.json) stores a material slot, wheel flag, vertex count and base64 buffer per part. The buffer holds little-endian signed 16-bit positions at 0.1 mm precision, normalized signed 8-bit normals, padding to an even byte offset and unsigned 16-bit indices. One wheel is reused at four independently placed hubs. The two-wheelers use original frame, wheel and powertrain geometry built in [transport.js](Source/src/transport.js). Traffic and parked vehicles use lighter models for performance.

## Materials and architecture

The following assets from [Poly Haven](https://polyhaven.com/license) are CC0. The game uses compressed WebP copies with its own colour, lighting and weather treatment.

| Asset | Creator |
| --- | --- |
| [Asphalt 02](https://polyhaven.com/a/asphalt_02), [Grey Plaster](https://polyhaven.com/a/grey_plaster), [Marble 01](https://polyhaven.com/a/marble_01) | Rob Tuytel |
| [Grass Ground](https://polyhaven.com/a/grass_ground) | Charlotte Baglioni |
| [Anti Skid Tiles](https://polyhaven.com/a/anti_skid_tiles) | Amal Kumar |
| [Wood Table 001](https://polyhaven.com/a/wood_table_001) | Dimitrios Savva and Rico Cilliers |
| [Spruit Sunrise](https://polyhaven.com/a/spruit_sunrise) | Greg Zaal |

[Shapoorji Pallonji’s project gallery and three typical floor plans](https://shapoorjirealestate.com/residential/shukhobrishti) informed the elevation colours, balcony recesses and room arrangements. The game uses newly built geometry. The developer’s photographs and drawings are reference material only. See [map notes](ROAD-NOTES.md) for the limitations of the layouts.

The WebGL renderer shows the detailed models. The software renderer retains low-detail substitutes. Use `node tests/realism.mjs` for geometry, wheel, rig and apartment checks, and `node tests/tours.mjs` to test every address.
