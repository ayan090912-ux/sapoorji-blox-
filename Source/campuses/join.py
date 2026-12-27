"""Collect polygonal, non-named matches for near-field street relief.
Pass the path to a JSON Overpass building geometry extract. No private labels retained.
"""

import math, json, sys, csv
from pathlib import Path
from shapely import STRtree
from shapely.geometry import Polygon, LineString
from shapely.ops import polygonize, unary_union
from pyproj import Transformer

here = Path(__file__).resolve().parent
src = here.parent / "src"
nt = json.loads((src / "newtownData.json").read_text())
base = nt["buildings"]
raw = json.loads(Path(sys.argv[1]).read_text())
date = raw["osm3s"]["timestamp_osm_base"][:10]


def xy(lon, lat):
    # Robust affine fit to matching named buildings in the authored game; not a UTM model.
    u = lon - 88.51
    v = lat - 22.57
    return (
        634.86 + 109185.17 * u - 39264.13 * v,
        556.03 - 36506.13 * u - 117419.33 * v,
    )


def inv(x, y):
    a, b, c, d = 109185.17, -39264.13, -36506.13, -117419.33
    x -= 634.86
    y -= 556.03
    return 88.51 + (d * x - b * y) / (a * d - b * c), 22.57 + (a * y - c * x) / (
        a * d - b * c
    )


utm = Transformer.from_crs(4326, 32645, always_xy=True)


def tile(x, z):
    e, n = utm.transform(*inv(x, z))
    return "T_%s_%s" % (math.floor((e - 655000) / 250), math.floor((n - 2497000) / 250))


def points(e):
    return [xy(g["lon"], g["lat"]) for g in e["geometry"] if g]


def parts(g):
    if g.geom_type == "Polygon":
        if not g.is_empty and g.area > 1:
            yield g
    elif hasattr(g, "geoms"):
        for p in g.geoms:
            yield from parts(p)


def unroll(e):
    if e["type"] == "way":
        pts = points(e)
        if len(pts) >= 4 and pts[0] == pts[-1]:
            yield from parts(Polygon(pts).buffer(0))
    else:

        def rings(role):
            return list(
                polygonize(
                    [
                        LineString(points(m))
                        for m in e["members"]
                        if m.get("geometry") and (m.get("role") or "outer") == role
                    ]
                )
            )

        inner = unary_union(rings("inner"))
        for poly in rings("outer"):
            yield from parts(poly.difference(inner))


def flat(pts):
    return [round(k) for p in pts for k in p]


def centre(g):
    a, b, c, d = g.bounds
    return (round((a + c) / 2), round((b + d) / 2))


def osm(e):
    return e["type"][0] + str(e["id"])


def oldPoly(i):
    x, z, w, d, a, *_ = base[i]
    u = math.cos(a / 100)
    v = math.sin(a / 100)
    if str(i) in nt["polys"]:

        def ring(f):
            return [(x + j / 2, z + k / 2) for j, k in zip(f[::2], f[1::2])]

        return Polygon(
            ring(nt["polys"][str(i)]), [ring(h) for h in nt["holes"].get(str(i), [])]
        ).buffer(0)
    return Polygon(
        [
            (x + j * w * u / 2 - k * d * v / 2, z + j * w * v / 2 + k * d * u / 2)
            for j, k in [(1, 1), (-1, 1), (-1, -1), (1, -1)]
        ]
    )


old = [oldPoly(i) for i in range(len(base))]
tree = STRtree(old)
known = json.loads((src / "frontages.json").read_text())["records"]
matches = {}
for e in raw["elements"]:
    t = e.get("tags", {})
    if (
        t.get("building")
        not in [
            "yes",
            "apartments",
            "residential",
            "house",
            "college",
            "school",
            "university",
            "commercial",
            "office",
            "retail",
            "public",
            "hospital",
            "hotel",
            "dormitory",
        ]
        or e["type"] == "node"
    ):
        continue
    parts_of_building = list(unroll(e))
    if len(parts_of_building) != 1:
        continue
    p = parts_of_building[0]
    if p.area < 85:
        continue
    options = []
    for ix in tree.query(p):
        i = int(ix)
        if str(i) not in nt["polys"] or str(i) in known:
            continue
        if base[i][6] > 4 or base[i][5] < 2:
            continue
        if not old[i].intersects(p):
            continue
        score = old[i].intersection(p).area / old[i].union(p).area
        if score >= 0.84:
            options.append((score, i))
    if len(options) != 1:
        continue
    score, i = options[0]
    x, z = base[i][:2]
    if i in matches:
        matches[i] = None
        continue
    levels = t.get("building:levels", "")
    matches[i] = [
        x,
        z,
        osm(e),
        int(levels) if levels.isdigit() and 0 < int(levels) < 80 else 0,
        round(score, 3),
    ]
matches = {i: matches[i] for i in sorted(matches) if matches[i]}
assert matches[16973][2] == "w892866489"
(src / "streetMatches.json").write_text(
    json.dumps(dict(date=date, records=matches), separators=(",", ":")) + "\n"
)
print(date, len(matches), "matches")
