"""Make a Blender working tile from this batch's in-game outlines. No network access."""

from pathlib import Path
import json, sys, subprocess
from pyproj import Transformer
from shapely import constrained_delaunay_triangles, orient_polygons
from shapely.geometry import Polygon, box

here = Path(__file__).resolve().parent
data = json.loads((here.parent / "src/cityExpansion.json").read_text())
district_mode = "--district" in sys.argv[3:]
if district_mode:
    sys.argv.remove("--district")
    district = json.loads((here.parent / "src/districtData.json").read_text())
    data["footprints"] += district["footprints"]
    data["dates"].update(district["dates"])
project = Transformer.from_crs(4326, 32645, always_xy=True)
name = sys.argv[1]
prefix, i, j = name.split("_")
assert prefix == "T"
e, n = 655000 + int(i) * 250, 2497000 + int(j) * 250
bounds = box(0, 0, 250, 250)


def local(x, z):
    # Inverse of the legacy authored game grid. Not a survey transform.
    a, b, c, d = 109185.17, -39264.13, -36506.13, -117419.33
    x -= 634.86
    z -= 556.03
    east, north = project.transform(
        88.51 + (d * x - b * z) / (a * d - b * c),
        22.57 + (a * z - c * x) / (a * d - b * c),
    )
    return east - e, north - n


def planar(poly):
    p = orient_polygons(poly)
    return {
        "loops": [list(r.coords)[:-1] for r in (p.exterior, *p.interiors)],
        "caps": [
            list(t.exterior.coords)[:3] for t in constrained_delaunay_triangles(p).geoms
        ],
    }


items = []
for uid, ref, x, z, poly, holes, floors, kind, site, h in data["footprints"]:
    u, v = local(x, z)
    if not (0 <= u < 250 and 0 <= v < 250):
        continue

    def ring(r):
        return [local(x + dx / 2, z + dz / 2) for dx, dz in zip(r[::2], r[1::2])]

    p = Polygon(ring(poly), [ring(loop) for loop in holes])
    assert p.is_valid and not p.is_empty
    items.append(
        dict(
            **planar(p),
            source=("Overture Buildings:" if ref == "overture" else "OSM:") + uid,
            source_date=data["dates"][ref],
            confidence="real-mapped",
            height_confidence="real-mapped" if h > 0 else "filler",
            height=h if h > 0 else max(4.8, floors * 3.1 + (1.8 if kind == 4 else 3.6)),
            floors=floors,
            levels_mapped=h < 0,
            site=site,
        )
    )
assert items, "This tile contains no expansion centres. See coverage.csv."
extra = {}
if district_mode:
    for rec in items:
        if rec["source"].endswith("cf345215-8c6f-4a29-b460-d947b9a4774f"):
            rec.update(height=24.65, floors=7, height_confidence="photo-estimated")
            study = json.loads(
                subprocess.check_output(
                    ["node", str(here.parent / "district/study.mjs")]
                )
            )
            # Local differential of the inverse game grid, evaluated at the facade.
            x, z = -1412, 2329
            o = local(x, z)
            dx = [v - u for u, v in zip(o, local(x + 1, z))]
            dz = [v - u for u, v in zip(o, local(x, z + 1))]
            extra = dict(
                study=study,
                transform=[[o[k] - x * dx[k] - z * dz[k] for k in range(2)], dx, dz],
            )
grounds = []
for s in data["sites"]:
    if s["id"] == 513994267:
        continue
    path = s["path"]
    p = (
        Polygon([local(x, z) for x, z in zip(path[::2], path[1::2])])
        .buffer(0)
        .intersection(bounds)
    )
    for fragment in getattr(p, "geoms", [p]):
        if fragment.area < 1:
            continue
        grounds.append(
            dict(
                **planar(fragment),
                source="OSM:w" + str(s["id"]),
                source_date=data["dates"]["eduapi"],
                confidence="real-mapped",
                label=s["name"],
            )
        )
out = Path(sys.argv[2]).resolve()
out.mkdir(exist_ok=True, parents=True)
path = out / (name + ".json")
path.write_text(
    json.dumps(
        dict(items=items, grounds=grounds, tile=name, e=e, n=n, **extra),
        separators=(",", ":"),
    )
)
subprocess.run(
    [
        sys.argv[3] if len(sys.argv) > 3 else "blender",
        "-b",
        "-t",
        "2",
        "--factory-startup",
        "--python-exit-code",
        "1",
        "-P",
        str(here / "massing.py"),
        "--",
        str(path),
    ],
    check=True,
)
