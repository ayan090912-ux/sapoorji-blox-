"""Match existing game descriptors with the named-building OSM snapshot.
Usage: python match.py /path/to/names.json  (Overpass: ../district/names.ql).
Never infer the identity of a detached wing from the enclosing parcel.
"""

import math, json, sys, csv, re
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
records = {}
# Wall choice, floor counts without tags, and the look of the buildings are
# deliberately kept outside of the mapped layer (see architecture.js).
special = {
    "w514278915": "uem",
    "w619517024": "horizon",
    "r5341867": "tint",
    "w1336790558": "office",
}
for e in raw["elements"]:
    t = e.get("tags", {})
    if e["type"] == "node" or t.get("building") not in {
        "apartments",
        "commercial",
        "college",
        "university",
        "school",
        "office",
        "yes",
        "hospital",
        "retail",
    }:
        continue
    polygons = list(unroll(e))
    if len(polygons) != 1:
        continue
    p = polygons[0]
    if p.area < 70:
        continue
    scores = sorted(
        [
            (p.intersection(old[i]).area / p.union(old[i]).area, int(i))
            for i in tree.query(p)
            if p.intersects(old[i])
        ],
        reverse=True,
    )
    if not scores or scores[0][0] < 0.83 or (len(scores) > 1 and scores[1][0] > 0.80):
        continue
    score, i = scores[0]
    x, z, w, d, a, f, k, n = base[i]
    if k > 3:
        continue
    key = osm(e)
    name = t.get("name", "")
    style = special.get(key, ["home", "work", "retail", "education"][k])
    if key not in special:
        if (
            re.fullmatch(r"Horizon Tower \d+", name)
            and -1030 < x < -440
            and 1600 < z < 2300
        ):
            style = "horizons"
        if re.fullmatch(r"Tower \d+", name) and -1260 < x < -930 and 1940 < z < 2200:
            style = "rose"
    if str(i) in records:
        raise ValueError("Repeat descriptor " + str(i))
    levels = t.get("building:levels", "")
    height = t.get("height", "").removesuffix("m").strip()
    rec = dict(
        key=key,
        x=x,
        z=z,
        style=style,
        levels=int(levels) if levels.isdigit() and 1 <= int(levels) <= 90 else 0,
        height=float(height)
        if re.fullmatch(r"\d+(?:\.\d+)?", height) and 3 < float(height) < 350
        else 0,
    )
    # The rectangular envelopes at these two sites don't match the survey outlines.
    if style in ("uem", "office"):
        assert not p.interiors
        rec["ring"] = [
            round((v - c) * 2, 3)
            for pt in list(p.exterior.coords)[:-1]
            for v, c in zip(pt, (x, z))
        ]
    if style in ("horizons", "horizon", "rose", "uem", "tint", "office") or (
        k in (1, 2, 3) and t["building"] != "yes"
    ):
        rec["title"] = name
    records[str(i)] = rec
assert {r["key"] for r in records.values()} >= special.keys()
rows = sorted(records.items(), key=lambda a: int(a[0]))
(src / "frontages.json").write_text(
    json.dumps(dict(date=date, records=dict(rows)), indent=1, ensure_ascii=False) + "\n"
)
with open(here / "gaps.csv", "w", newline="") as f:
    w = csv.writer(f, lineterminator="\n")
    w.writerow(
        [
            "legacy_id",
            "osm",
            "source_date",
            "tile",
            "lat",
            "lon",
            "family",
            "mapped_levels",
            "mapped_height_m",
            "needs_verification",
        ]
    )
    for i, r in rows:
        x, z = r["x"], r["z"]
        lon, lat = inv(x, z)
        w.writerow(
            [
                i,
                r["key"],
                date,
                tile(x, z),
                round(lat, 6),
                round(lon, 6),
                r["style"],
                r["levels"] or "",
                r["height"] or "",
                ("height; " if not r["height"] else "")
                + ("floor count; " if not r["levels"] else "")
                + "orientation; facade and signs; grade; pedestrian entrance",
            ]
        )
from collections import Counter

print(len(records), Counter(r["style"] for r in records.values()))
