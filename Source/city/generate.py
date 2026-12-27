"""City expansion 02. Python 3.12 / Shapely 2 / pyproj. Regenerate from the documented snapshots."""

from pathlib import Path
import json, sys, math, csv, re
from collections import Counter
from shapely import STRtree
from shapely.geometry import Point, LineString, Polygon, shape, box
from shapely.ops import transform, polygonize, unary_union, nearest_points
from pyproj import Transformer

HERE = Path(__file__).resolve().parent
SRC = HERE.parent / "src"
cache = Path(sys.argv[1])


def load(name):
    return json.loads((cache / (name + ".json")).read_text())


def write(p, data):
    p.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n")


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


def lines(g):
    if g.geom_type == "LineString" and g.length > 1:
        yield g
    elif hasattr(g, "geoms"):
        for p in g.geoms:
            yield from lines(p)


nt = json.loads((SRC / "newtownData.json").read_text())
assert nt["bounds"] == [-8600, 2200, -4100, 3400], (
    "Reconcile with updated game bounds first"
)
north = box(-8600, -6200, 2200, -4100)
world = box(-8600, -6200, 2200, 3400)
district = box(25, 20, 1360, 1060)
snapshots = {}


def features(k):
    j = load(k)
    snapshots[k] = j.get("osm3s", {}).get(
        "timestamp_osm_base", j.get("retrieved", "2026-12-27")
    )[:10]
    return j["elements"]


campus = {}
for e in features("eduapi"):
    t = e["tags"]
    if not t.get("name") or t["amenity"] not in [
        "school",
        "university",
        "college",
        "hospital",
        "police",
        "library",
    ]:
        continue
    for p in unroll(e):
        if world.contains(p.centroid) and e["id"] not in (193660281, 238285654):
            campus[e["id"]] = (p, t["name"], t["amenity"])
# Include polygonal campuses as sites, not giant invented building outlines.
cities = list(campus)
campTree = STRtree([campus[k][0] for k in cities])


def siteAt(p):
    for i in sorted(campTree.query(p, predicate="within")):
        return cities[i]
    return 0


roads = []
water = []
parks = []
roadids = []
wetids = []
greenids = []
for e in features("northroads"):
    name = e["tags"].get("highway", "")
    if name not in (
        "motorway",
        "trunk",
        "primary",
        "secondary",
        "tertiary",
        "trunk_link",
        "primary_link",
        "secondary_link",
        "tertiary_link",
        "unclassified",
        "residential",
        "service",
        "living_street",
    ):
        continue
    tier = (
        0
        if name in ("trunk", "motorway", "primary")
        else 1
        if name in ("secondary", "trunk_link", "primary_link")
        else 2
        if name in ("tertiary", "secondary_link", "unclassified")
        else 3
    )
    for p in lines(LineString(points(e)).intersection(north)):
        coords = list(p.simplify(0.32).coords)
        roads.append([tier, flat(coords), e["tags"].get("name", "")])
        roadids.append(osm(e))
for inputfile, kind, target, ids in [
    ("northparks", "leisure", parks, greenids),
    ("context", "natural", water, wetids),
]:
    for e in features(inputfile):
        if kind not in e["tags"] or "geometry" not in e:
            continue
        for poly in unroll(e):
            for part in parts(poly.intersection(north)):
                if part.area < 50:
                    continue
                part = part.simplify(0.55)
                target.append(
                    [
                        flat(list(part.exterior.coords)[:-1]),
                        [flat(list(h.coords)[:-1]) for h in part.interiors],
                        e["tags"].get("name", ""),
                    ]
                )
                ids.append(osm(e))
records = []
issues = []
sourceBuildings = {}
tiles = Counter()
additional = []
for file in ["core", "extra2", "west2"]:
    for e in features(file):
        sourceBuildings[osm(e)] = (e, file)
base = nt["buildings"]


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


oldTree = STRtree([Point(b[0], b[1]) for b in base])


def overlaps(g, others):
    return any(
        g.intersection(h).area > min(g.area, h.area) * 0.18
        for h in others
        if not h.is_empty
    )


def clashes(g):
    return overlaps(g, (oldPoly(i) for i in oldTree.query(g.buffer(110))))


amity = Polygon(json.loads((SRC / "amityPilotData.json").read_text())["tilePoly"])


def add(p, key, ref, site, tags):
    if p.intersects(amity):
        issues.append([key, "pilot", "reserved for integrated Amity model"])
        return
    p = p.simplify(0.19)
    x, z = centre(p)
    if not world.contains(Point(x, z)):
        return

    def ring(r):
        return [
            round(2 * (c - q))
            for a, b in list(r.coords)[:-1]
            for c, q in [(a, x), (b, z)]
        ]

    outer = ring(p.exterior)
    holes = [ring(h) for h in p.interiors]

    def decode(v):
        return list(zip(v[::2], v[1::2]))

    check = Polygon(decode(outer), [decode(h) for h in holes])
    if not check.is_valid or check.area < 5:
        issues.append(
            [key, "quantization", "geometry too small or invalid on game grid"]
        )
        return
    try:
        level = int(tags.get("building:levels", 0))
    except ValueError:
        level = 0
    try:
        hm = float(str(tags.get("height", "0")).strip(" m"))
    except ValueError:
        hm = 0
    what = tags.get("building", "yes")
    if not (0 < level < 100):
        level = 0
    if not (1 < hm < 320):
        hm = 0
    k = (
        3
        if site or what in ["school", "university", "hospital", "college"]
        else 1
        if what in ["commercial", "office"]
        else 2
        if what == "retail"
        else 0
        if what == "apartments"
        else 4
    )
    assumed = 1 if p.area < 100 else 2 if p.area < 580 else 4 if site else 3
    floors = level or (max(1, round(hm / 3.1)) if hm else assumed)
    tileId = tile(x, z)
    tiles[tileId] += 1
    # key / source / centre / half-unit polygon and holes / floors / type / campus / height source
    records.append(
        [
            key,
            ref,
            x,
            z,
            outer,
            holes,
            floors,
            k,
            site,
            hm if hm else -level if level else 0,
        ]
    )


for key, (e, file) in sourceBuildings.items():
    coords = points(e) if e["type"] == "way" else []
    kind = e["tags"].get("building")
    if kind in (
        "university",
        "school",
        "college",
        "hospital",
        "train_station",
        "retail",
        "office",
        "commercial",
    ) and e["tags"].get("name"):
        p = max(unroll(e), key=lambda q: q.area, default=None)
        if p and not siteAt(p.representative_point()) and world.contains(p.centroid):
            lon, lat = inv(*centre(p))
            additional.append(
                dict(
                    e,
                    center=dict(lon=lon, lat=lat),
                    tags=dict(e["tags"], amenity=kind),
                    dataset=file,
                )
            )
    if coords and max(y for x, y in coords) > -4060:
        if min(y for x, y in coords) < -4100:
            issues.append([key, "seam", "crosses north join; check against base"])
        continue
    for p in unroll(e):
        x, z = centre(p)
        if not north.contains(Point(x, z)):
            continue
        if z > -4160 and clashes(p):
            issues.append([key, "seam", "existing footprint near north join"])
            continue
        add(p, key, file, siteAt(p.representative_point()), e["tags"])
# Overture is used only to supplement educational and health sites; never use a place point to invent a footprint.
matched = {}
extra = []
taken = set()
if not all(
    (cache / f"ovc{i}.json").exists() for i in (97, 99, 102, 105, 107, 108, 110)
):
    raise ValueError("Missing Overture cross-check files (see README)")
for file in sorted(cache.glob("ovc*.json")):
    for site, uid, geo, h, levels in json.loads(file.read_text()):
        if site not in campus or uid in taken:
            continue
        taken.add(uid)
        for p in parts(transform(xy, shape(geo)).buffer(0)):
            if (
                not world.contains(p.centroid)
                or p.area < 95
                or p.intersection(campus[site][0]).area / p.area < 0.8
            ):
                continue
            if any(
                math.hypot(p.centroid.x - hh[1], p.centroid.y - hh[2]) < 115
                for hh in nt["heroes"]
            ):
                issues.append([uid, "landmark", "retained bespoke site instead"])
                continue
            if clashes(p) or overlaps(p, extra):
                issues.append([uid, "existing", "overlaps a modelled outline"])
                continue
            if p.area < 150:
                continue
            add(
                p,
                uid,
                "overture",
                site,
                {"height": h or 0, "building:levels": levels or 0},
            )
            extra.append(p)
# Only assign an existing game footprint to a campus when most of its plan lies inside.
for i, b in enumerate(base):
    site = siteAt(Point(b[:2]))
    if site:
        p = oldPoly(i)
        if p.area and p.intersection(campus[site][0]).area / p.area > 0.60:
            matched[i] = [b[0], b[1], site]
# Waypoints belong on the streets, not the middle of private buildings.
roadLines = []
tiers = []
for tier, arr, *_ in nt["roads"] + roads:
    l = LineString(zip(arr[::2], arr[1::2]))
    if l.length > 4:
        roadLines.append(l)
        tiers.append(tier)
rTree = STRtree(roadLines)
poi = []
ignored = []
seen = set()
places = features("poi")
poiIds = set(map(osm, places))
for e in places + [item for item in additional if osm(item) not in poiIds]:
    t = e["tags"]
    a = t.get("amenity")
    n = t.get("name", "").strip()
    z = e.get("center", e)
    x, y = xy(z["lon"], z["lat"])
    p = Point(x, y)
    if not world.contains(p) or district.contains(p):
        continue
    cat = (
        "campus"
        if a in ("university", "school", "college", "kindergarten", "library")
        else "care"
        if a in ("hospital", "clinic", "police", "pharmacy", "fire_station")
        else "food"
        if a in ("restaurant", "fast_food", "cafe", "ice_cream")
        else "travel"
        if a in ("bus_station", "train_station", "fuel", "charging_station")
        or t.get("highway") == "bus_stop"
        else "market"
        if "shop" in t
        or a
        in (
            "office",
            "commercial",
            "retail",
            "marketplace",
            "cinema",
            "theatre",
            "arts_centre",
        )
        else None
    )
    if not cat:
        continue
    key = osm(e)
    if not n or e["id"] in [10960407339, 2461308637, 193660281, 238285654, 11992634769]:
        if cat == "campus":
            issues.append(
                [key, "place", "unnamed, non-institution or duplicate record; inspect"]
            )
        continue
    if re.search(r"https?:|\d{9,}|[<>]", n, re.I) or len(n) > 94:
        continue
    if cat == "market" and t.get("shop") in [
        "alcohol",
        "tobacco",
        "e-cigarette",
        "cannabis",
        "weapons",
        "erotic",
        "lottery",
    ]:
        continue
    identity = (n.casefold(), round(x / 55), round(y / 55))
    if identity in seen or any(
        pl["name"].casefold() == n.casefold()
        and math.hypot(x - pl["mx"], y - pl["mz"]) < 55
        for pl in poi
    ):
        continue
    seen.add(identity)
    site = e["id"] if e["type"] == "way" and e["id"] in campus else 0
    border = campus[site][0] if site else p
    # Prefer points just outside the parcel, keeping the location centre separate.
    targets = []
    for i in rTree.query(border.buffer(360)):
        r = roadLines[i]
        a1, b1 = nearest_points(border, r)
        if site and border.contains(b1):
            continue
        perp = r.interpolate(r.project(b1))
        if site and border.distance(r) < 0.01:
            # use outside segment, not an internal lane
            continue
        dist = perp.distance(p)
        targets.append(
            (
                perp.distance(border) + dist * 0.18 + (7 if tiers[i] == 3 else 0),
                int(i),
                perp,
            )
        )
    if not targets:
        i = rTree.nearest(p)
        targets = [(0, int(i), nearest_points(p, roadLines[i])[1])]
    _, i, q = min(targets, key=lambda row: (round(row[0], 3), row[1]))
    if q.distance(border) > 220:
        issues.append([key, "place", "no nearby mapped street"])
        continue
    line = roadLines[i]
    s = line.project(q)
    l = line.interpolate(max(0, s - 1))
    r = line.interpolate(min(line.length, s + 1))
    ang = math.atan2(r.y - l.y, r.x - l.x)
    sign = 1 if (p.x - q.x) * -math.sin(ang) + (p.y - q.y) * math.cos(ang) >= 0 else -1
    dx = -math.sin(ang) * sign
    dz = math.cos(ang) * sign
    width = [11.5, 6.5, 4.8, 3.5][tiers[i]]
    px = q.x + dx * (width + 0.72)
    pz = q.y + dz * (width + 0.72)
    if not world.contains(Point(px, pz)):
        continue
    poi.append(
        dict(
            key=key,
            ref=e.get("dataset", "poi"),
            name=n,
            group=cat,
            category=a or t.get("shop") or t.get("highway"),
            x=round(px, 1),
            z=round(pz, 1),
            mx=round(x),
            mz=round(y),
            yaw=round(math.atan2(-dx, -dz), 4),
            site=site,
        )
    )
poi.sort(key=lambda t: (t["group"], t["name"], t["key"]))
sites = [
    dict(id=i, name=n, type=k, path=flat(list(p.exterior.coords)[:-1]))
    for i, (p, n, k) in campus.items()
]
snapshots["overture"] = "2026-12-16"
for s in sites:
    if not any(r[8] == s["id"] for r in records) and not any(
        row[2] == s["id"] for row in matched.values()
    ):
        issues.append(
            ["w" + str(s["id"]), "site", "boundary only; check for missing buildings"]
        )

out = dict(
    dates=snapshots,
    north=-6200,
    footprints=records,
    roads=roads,
    water=water,
    parks=parks,
    sourceIds=[roadids, wetids, greenids],
    sites=sites,
    assigned=matched,
    places=poi,
)
write(SRC / "cityExpansion.json", out)
with open(HERE / "coverage.csv", "w") as f:
    w = csv.writer(f, lineterminator="\n")
    w.writerow(["tile_utm45n", "added_footprint_centres"])
    w.writerows(sorted(tiles.items()))
with open(HERE / "gaps.csv", "w") as f:
    w = csv.writer(f, lineterminator="\n")
    w.writerow(["reference", "category", "reason"])
    w.writerows(issues)
    for row in records:
        if row[9] <= 0:
            w.writerow(
                [
                    row[0],
                    "height",
                    "mapped floors only" if row[9] < 0 else "illustrative massing",
                ]
            )
    for pl in poi:
        w.writerow(
            [
                pl["key"],
                "street marker",
                "schematic approach; no entrance or signage survey",
            ]
        )
print(
    "Additions",
    len(records),
    Counter(r[1] for r in records),
    len(roads),
    len(water),
    len(parks),
    "POIs",
    len(poi),
    Counter(k["group"] for k in poi),
    "existing",
    len(matched),
    "tiles",
    len(tiles),
)
