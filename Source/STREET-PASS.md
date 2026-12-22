# Street environment update

Open [Play](../Play.html) and pick Day, then Spawn → Access Lane Number 4. Press P for street level, drag to look, use WASD and hold Shift to run. [Compare ten camera pairs](../Street-comparison.html).

## Evidence and interpretation

- **High confidence for visible motifs**. The developer's [elevation photograph](https://shapoorjirealestate.com/files/assets/jpegs/all_projects/shukhobrishti/desktop/gallery/2.webp) shows branching, uneven trees and deep patches of shade along pale, open-based buildings. The [driveway photograph](https://shapoorjirealestate.com/files/assets/jpegs/all_projects/shukhobrishti/desktop/gallery/3.webp) shows grass, broadleaf trees, a dark unmarked drive, low edges and taller yellow-green hedges above shorter rust-coloured planting. The [gallery](https://shapoorjirealestate.com/residential/shukhobrishti/) supplies overall context. Neither photograph locates an individual lettered block.
- **Illustrative**. Forks, trunk lean, canopy height, individual leaves, planting gaps, grass tufts, wind, kerbstone profiles, gutter litter, road wear, concrete joints, shadow softness and sun direction are game choices. Exact species, colours, surface construction, kerb cuts and street dimensions are unknown. The existing game road centres and building locations remain approximate. See [map evidence](SHUKHOBRISHTI-RESEARCH.md).
- **Generic material inputs**. The offline game reuses 512 px samples from [Asphalt 02](https://polyhaven.com/a/asphalt_02) and [Concrete Floor Worn 001](https://polyhaven.com/a/concrete_floor_worn_001) under [Poly Haven CC0](https://polyhaven.com/license). They drive detail, reflection roughness and surface relief. They supply no site identification. Foliage is drawn procedurally. No software was installed or outside skill scripts run.

## Checks

Chrome rendered the two builds with identical [camera settings](../Previews/cameras.json). Each image is a direct game frame. Daylight, evening and night were checked. The light direction and material response changed as part of the update. These cameras are for comparison, independent of the game avatar. The following counters come from a subsequent stationary frame at 1440 × 900 with the cached shadow map, for five daylight cameras.

| View | Triangles before | Triangles after | Draw calls before | Draw calls after |
| --- | ---: | ---: | ---: | ---: |
| Low-rise court | 1,111,870 | 847,495 | 84 | 88 |
| Walk-up entrances | 1,039,298 | 720,410 | 76 | 73 |
| Access lane | 1,239,552 | 773,929 | 126 | 125 |
| M-86 approach | 1,557,816 | 1,169,012 | 455 | 458 |
| Spriha walk | 1,350,278 | 934,372 | 218 | 222 |

Across these views, triangles fell from 6,298,814 to 4,445,218 in total, a 29.4% reduction. Draw calls rose from 959 to 966 and textures from 9 to 10 per view. The smaller shadow region, distance-based vegetation and grouped window rendering reduce submitted geometry. Alpha-tested leaves and extra material sampling can still increase pixel cost. This headless Chrome check does not establish device frame rates.

Street checks covered spawning on Access Lane Number 4, first person, sprint input, dragging the camera, HUD, overhead view, map and time selector. Browser tests entered E/402/0405, M/86/1406 and H/99/1404, visited the room destinations and terrace, returned outside and re-entered. Automated checks covered the road footprints, lamp and tree budgets, park routes, 782 residential entrances, 20,700 game addresses and walkable targets on 787 roofs. The sample tours used WebGL. The fallback scene passed structural tests. Mobile hardware and live multiplayer were not tested in this pass.

Repeated buildings, simplified palms, low-detail distant crowns and occasional visible edges of the leaf planes remain. Shadows are cached and do not track every moving leaf. Ground contact is approximated. Close-up inspection can reveal repeated details, and distant vegetation can change as new detail loads. Game routes do not establish real-world access.
