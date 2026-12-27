"""Batch 03: conservative gap-fill from Overture and public OSM features. See README."""

from pathlib import Path
import json, sys, math, csv, re
from collections import Counter
from shapely import STRtree
from shapely.geometry import Point, LineString, Polygon, box
from shapely.ops import polygonize, unary_union, nearest_points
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


import shapely as S
import pyarrow.parquet as pq
import numpy as np

nt = json.loads((SRC / "newtownData.json").read_text())
prev = json.loads((SRC / "cityExpansion.json").read_text())
base = nt["buildings"]
dates = {"overture": "2026-12-16"}


def features(file):
    d = load(file)
    assert "remark" not in d
    dates[file] = d["osm3s"]["timestamp_osm_base"][:10]
    return sorted(d["elements"], key=osm)


def ring(a, x=0, z=0, scale=1):
    return [(x + u * scale, z + v * scale) for u, v in zip(a[::2], a[1::2])]


world = box(-8600, -6200, 2200, 3400)
society = box(20, 20, 1365, 1060)
pilot = Polygon(json.loads((SRC / "amityPilotData.json").read_text())["tilePoly"])
reserved = [pilot, society]
for x, z, r in re.findall(
    r"x:\s*(-?\d+),\s*z:\s*(-?\d+),\s*ry:[^,]+,\s*clearR:\s*(\d+)",
    (SRC / "newtown.js").read_text(),
):
    if int(x) != -1403:
        reserved.append(Point(int(x), int(z)).buffer(int(r) + 1))
assert len(reserved) > 30
reserved = unary_union(reserved)
territory = world.difference(reserved)
roads = []
tiers = []
for tier, a, *_ in nt["roads"] + prev["roads"]:
    line = LineString(ring(a))
    if line.length > 4:
        roads.append(line)
        tiers.append(tier)
roadtree = STRtree(roads)


def facing(p):
    i = roadtree.nearest(p)
    line = roads[i]
    s = line.project(p)
    a, b = line.interpolate(max(0, s - 1)), line.interpolate(s + 1)
    return math.atan2(b.y - a.y, b.x - a.x)


def approach(p):
    i = roadtree.nearest(p)
    line = roads[i]
    q = nearest_points(p, line)[1]
    if p.distance(q) > 230:
        return
    a = math.atan2(
        line.interpolate(line.project(q) + 1).y
        - line.interpolate(max(0, line.project(q) - 1)).y,
        line.interpolate(line.project(q) + 1).x
        - line.interpolate(max(0, line.project(q) - 1)).x,
    )
    dx, dz = -math.sin(a), math.cos(a)
    if dx * (p.x - q.x) + dz * (p.y - q.y) < 0:
        dx, dz = -dx, -dz
    d = [11.5, 6.5, 4.8, 3.5][tiers[i]] + 0.72
    return (
        round(q.x + d * dx, 1),
        round(q.y + d * dz, 1),
        round(math.atan2(-dx, -dz), 4),
    )


parcels = []
stops = []
gaps = []
seen = {p["key"] for p in prev["places"]}


def identify(t, name):
    a, b, u = t.get("amenity"), t.get("building"), t.get("landuse")
    # Explicit use overrides for ambiguous building=yes polygons flagged during review.
    if name in (
        "Eiffel Tower",
        "Ghosh Bari",
        "Mukherjee Villa",
        "Glamstay",
        "The Westin",
        "Banglasesh visa office",
        "Indian Institute Of Hotel Manahement",
        "IHR Tech olutions",
        "Oxford University Press",
        "Tata Eden Court",
    ) or re.fullmatch(r"Tower \d+", name):
        return None
    if re.search(
        r"Casadona|Wipro|software|Kredent Tower|sidco global|Advantage Tower|Executive Tower",
        name,
        re.I,
    ):
        return "work", "business_centre"
    if a in (
        "college",
        "school",
        "university",
        "research_institute",
        "kindergarten",
        "library",
        "music_school",
        "language_school",
    ):
        return "campus", a
    if a:
        return None
    if u == "residential" and not re.fullmatch(
        r"(?:[A-Z]{1,3} Block|Phase \d+)", name, re.I
    ):
        return "home", "residential_estate"
    if b in ("apartments", "residential", "yes") and re.search(
        r"housing|apartment|residenc|enclave|heights|towers?|complex|garden|condominium|co[- ]?operative|society|abasan",
        name,
        re.I,
    ):
        return "home", "apartment_complex"
    if t.get("office") and t["office"] not in (
        "estate_agent",
        "lawyer",
        "physician",
        "therapist",
    ):
        return "work", "office"
    if (
        u in ("commercial", "industrial")
        or b in ("office", "commercial")
        or re.search(r"\b(?:IT Park|IT Hub|business park|tech park)\b", name, re.I)
    ):
        return "work", "business_centre"


def norm(n):
    return re.sub(r"[\W_]+", "", n.casefold())


for f in ("parcels", "names"):
    for e in features(f):
        t = e["tags"]
        name = " ".join(t.get("name", "").split())
        key = osm(e)
        if (
            key in seen
            or not 3 <= len(name) <= 94
            or re.search(r"https?:|[<>@]|\d{7,}|^[\d _,-]+$|^[+=-]", name, re.I)
        ):
            continue
        cat = identify(t, name)
        if not cat:
            continue
        group, kind = cat
        if e["type"] == "node":
            p = Point(xy(e["lon"], e["lat"]))
            g = None
        else:
            g = max(unroll(e), key=lambda h: h.area, default=None)
            if not g:
                continue
            p = g.centroid
        if not world.contains(p) or society.contains(p) or pilot.contains(p):
            continue
        seen.add(key)
        if any(
            norm(pl["name"]) == norm(name)
            and math.hypot(p.x - pl["mx"], p.y - pl["mz"]) < 160
            for pl in prev["places"] + stops
        ):
            continue
        pos = approach(p)
        if not pos or not world.contains(Point(pos[:2])):
            gaps.append((key, "no approach"))
            continue
        x, z, yaw = pos
        if (
            g
            and g.area > 220
            and group != "campus"
            and world.contains(g)
            and not g.interiors
        ):
            parcels.append(
                (
                    g,
                    dict(
                        key=key,
                        group=group,
                        path=flat(list(g.simplify(0.4).exterior.coords)[:-1]),
                    ),
                )
            )
        stops.append(
            dict(
                key=key,
                ref=f,
                name=name,
                group=group,
                category=kind,
                x=x,
                z=z,
                mx=round(p.x),
                mz=round(p.y),
                yaw=yaw,
                site=0,
            )
        )
stops.sort(key=lambda t: (t["group"], t["name"], t["key"]))
sites = [(Polygon(ring(s["path"])).buffer(0), s["id"]) for s in prev["sites"]]
zones = STRtree([p for p, _ in sites + parcels])


def zone(p):
    for i in sorted(zones.query(p, predicate="within")):
        if i < len(sites):
            return sites[i][1], 3
        return 0, 1 if parcels[i - len(sites)][1]["group"] == "work" else 0
    return 0, 4


# Only take non-overlapping additions. Check actual polygons, not just centres.
old = [oldPoly(i) for i in range(len(base))]
for uid, _, x, z, a, holes, *rest in prev["footprints"]:
    old.append(
        Polygon(ring(a, x, z, 0.5), [ring(h, x, z, 0.5) for h in holes]).buffer(0)
    )
wat = [
    Polygon(ring(a), [ring(h) for h in holes]).buffer(0)
    for a, holes, *_ in nt["waters"] + prev["water"]
]
blockers = STRtree(old + wat)
known = {row[0] for row in prev["footprints"]}
candidates = []
for file in sorted(cache.glob("b*.parquet")):
    d = pq.read_table(file)
    geom = S.from_wkb(d["geometry"].to_pylist())

    def project(a, b):
        u = a - 88.51
        v = b - 22.57
        return (
            634.86 + 109185.17 * u - 39264.13 * v,
            556.03 - 36506.13 * u - 117419.33 * v,
        )

    gs = S.transform(geom, project, interleaved=False)
    ok = (
        (S.area(gs) >= 44)
        & (S.get_type_id(gs) == 3)
        & S.is_valid(gs)
        & S.within(gs, territory)
    )
    idx = np.flatnonzero(ok)
    selected = S.set_precision(S.simplify(gs[idx], 0.16), 0.5)
    good = (S.get_type_id(selected) == 3) & (S.area(selected) >= 44)
    bad = set()
    for tree in [blockers, roadtree]:
        ii, jj = tree.query(selected, predicate="intersects")
        if tree == roadtree:
            bad.update(ii)
            continue
        overlaps = S.area(S.intersection(selected[ii], tree.geometries[jj]))
        bad.update(ii[overlaps > 1])
    for j in np.flatnonzero(good):
        if j in bad:
            continue
        i = idx[j]
        uid = d["id"][i].as_py()
        if uid in known:
            continue
        p = selected[j]
        site, k = zone(p.centroid)
        if not site and k == 4 and p.area < 85:
            continue
        known.add(uid)
        h = d["height"][i].as_py() or 0
        lev = d["num_floors"][i].as_py() or 0
        candidates.append(
            (0 if site else 1 if k != 4 else 2, -p.area, uid, p, site, k, h, lev)
        )
print("found", len(candidates), "candidates,", len(stops), "destinations", flush=True)
candidates.sort()
ctree = STRtree([c[3] for c in candidates])
records = []
used = set()
inventory = Counter()
for i, (_, negarea, uid, p, site, k, h, lev) in enumerate(candidates):
    if any(
        j in used and ctree.geometries[j].intersection(p).area > 1
        for j in ctree.query(p)
    ):
        continue
    used.add(i)
    x, z = centre(p)

    def rel(r):
        return [
            round(2 * (v - b))
            for u, w in list(r.coords)[:-1]
            for v, b in [(u, x), (w, z)]
        ]

    h = h if 1 < h < 320 else 0
    lev = int(lev) if 0 < lev < 90 else 0
    floors = lev or (
        max(1, round(h / 3.15))
        if h
        else 1
        if p.area < 105
        else 2
        if p.area < 440
        else 4
        if k == 3
        else 3
    )
    records.append(
        [
            uid,
            "overture",
            x,
            z,
            rel(p.exterior),
            [rel(r) for r in p.interiors],
            floors,
            k,
            site,
            h or -lev,
        ]
    )
    inventory[tile(x, z)] += 1
    gaps.append(
        (
            uid,
            "finish; " + ("height" if lev else "height and floors")
            if not h
            else "finish",
        )
    )
# Preserve observed point/line features with individual provenance. Discard private paths.
occupied = STRtree(old + wat + [ctree.geometries[j] for j in sorted(used)])
furniture = []
paths = []
surfaces = []
for e in features("fixtures"):
    t = e["tags"]
    key = osm(e)
    if e["type"] == "node":
        kind = t.get("highway") or t.get("natural") or t.get("amenity")
        if kind not in ("tree", "street_lamp", "traffic_signals", "bench", "bus_stop"):
            continue
        p = Point(xy(e["lon"], e["lat"]))
        if not territory.contains(p) or len(occupied.query(p, predicate="within")):
            continue
        h = t.get("height", "")
        furniture.append(
            [
                key,
                kind,
                round(p.x, 1),
                round(p.y, 1),
                round(facing(p), 3),
                float(h)
                if re.fullmatch(r"\d+(\.\d+)?", h) and 0 < float(h) < 50
                else 0,
            ]
        )
    elif e["type"] == "way":
        kind = t.get("leisure") or t.get("amenity")
        if kind not in ("pitch", "playground", "swimming_pool", "parking") or t.get(
            "parking"
        ) in ("underground", "multi-storey"):
            continue
        g = max(unroll(e), key=lambda p: p.area, default=None)
        if (
            not g
            or not territory.contains(g)
            or g.area < 35
            or any(
                g.intersection(occupied.geometries[i]).area > 2
                for i in occupied.query(g)
            )
        ):
            continue
        surfaces.append([key, kind, flat(list(g.simplify(0.25).exterior.coords)[:-1])])
for e in features("tracks"):
    t = e["tags"]
    if (
        not t.get("highway")
        or any(t.get(k) for k in ["bridge", "tunnel", "indoor", "layer", "level"])
        or t.get("access") in ["private", "no"]
    ):
        continue
    g = LineString(points(e))
    if (
        g.length > 2
        and territory.contains(g)
        and not len(occupied.query(g, predicate="crosses"))
    ):
        paths.append(
            [
                osm(e),
                t["highway"],
                [round(v, 1) for pt in g.simplify(0.15).coords for v in pt],
            ]
        )
for p in stops:
    gaps.append((p["key"], "street approach and sign; verify name"))
for key, kind, *_ in furniture + paths + surfaces:
    gaps.append((key, kind + " appearance, dimensions and alignment"))
for g, parcel in parcels:
    gaps.append((parcel["key"], "estate boundaries and use; check changes"))
gaps.append(
    (
        "cf345215-8c6f-4a29-b460-d947b9a4774f",
        "provisional facade match; verify wing, storeys, elevation, materials and entrance",
    )
)
with open(HERE / "gaps.csv", "w") as f:
    w = csv.writer(f, lineterminator="\n")
    w.writerow(["id", "verify"])
    w.writerows(gaps)
with open(HERE / "coverage.csv", "w") as f:
    w = csv.writer(f, lineterminator="\n")
    w.writerow(["utm_tile", "new_footprints"])
    w.writerows(sorted(inventory.items()))
write(
    SRC / "districtData.json",
    dict(
        dates=dates,
        places=stops,
        footprints=records,
        members={
            i: [*centre(p), parcels[j - len(sites)][1]["key"]]
            for i, p in enumerate(old)
            if p.area > 190
            for j in sorted(zones.query(p.centroid, predicate="within"))
            if j >= len(sites)
            and p.intersection(zones.geometries[j]).area > p.area * 0.7
        },
        parcels=[p for g, p in parcels],
        paths=paths,
        fixtures=furniture,
        surfaces=surfaces,
    ),
)
print(
    len(records),
    len(inventory),
    len(parcels),
    len(paths),
    len(surfaces),
    Counter(p["group"] for p in stops),
    Counter(p[1] for p in furniture),
)
