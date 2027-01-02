"""Report what is in each source, not how many buildings exist in reality. No game writes."""

import argparse, csv, sys, os
from sources import *

args = argparse.ArgumentParser()
args.add_argument(
    "--boundary", help="optional, licensed Polygon or MultiPolygon GeoJSON in WGS84"
)
args.add_argument("--out", default="report")
cfg = args.parse_args()
R = Path(cfg.out)
R.mkdir(exist_ok=True, parents=True)


def save(name, obj):
    (R / name).write_text(
        json.dumps(obj, ensure_ascii=False, indent=2, allow_nan=False) + "\n"
    )


def csvfile(name, cols, rows):
    with open(R / name, "w", newline="") as fh:
        f = csv.writer(fh, lineterminator="\n")
        f.writerow(cols.split())
        f.writerows(rows)


def numeric(value):
    m = re.fullmatch(
        r"\s*(\d+(?:\.\d+)?)\s*(?:m|meters?|metres?)?\s*", str(value), re.I
    )
    return float(m[1]) if m and 0 < float(m[1]) <= 500 else np.nan


def footprint_match(test, ref):
    # Maximum IoU across individual candidates; intentionally not an assignment.
    out = np.zeros(len(test))
    tree = s.STRtree(ref)
    for start in range(0, len(test), 5000):
        part = test[start : start + 5000]
        a, b = tree.query(part, predicate="intersects")
        m = s.area(s.intersection(part[a], ref[b]))
        np.maximum.at(
            out, start + a, m / np.maximum(0.0001, s.area(part[a]) + s.area(ref[b]) - m)
        )
    return out


def isolated(test, refs, d=2):
    a, _ = s.STRtree(refs).query(test, predicate="dwithin", distance=d)
    ok = np.ones(len(test), bool)
    ok[a] = False
    return ok


def unpack(p):
    return json.loads(s.to_geojson(wgs(p)))


def feature(p, **meta):
    return {"type": "Feature", "geometry": unpack(p), "properties": meta}


def writefc(name, items):
    data = {"type": "FeatureCollection", "features": items}
    raw = json.dumps(
        data, ensure_ascii=False, allow_nan=False, separators=(",", ":")
    ).encode()
    (R / name).write_bytes(gzip.compress(raw, compresslevel=6, mtime=0))


def mask(t):
    return np.fromiter(t, dtype=bool)


def buildings(g):
    return (s.area(g) > 0) & np.isin(s.get_type_id(g), [3, 6])


def select(g):
    return s.covers(area, s.point_on_surface(g))


ids, tags, geo = osm()
byid = dict(zip(ids, geo))
marks = {
    "Action Area I": "n10792425144",
    "Action Area II": "n10792425143",
    "Action Area III": "n10792425142",
    "New Town CBD 2": "n3320436569",
    "Biswa Bangla Gate": "r17304258",
    "Amity University": "w513994267",
    "St Xavier's University": "w511546889",
    "Aliah University": "w511546893",
    "DPS Megacity": "w514438512",
    "Shukhobrishti": "w317129003",
    "Eco Park": "r9365696",
    "Axis Mall": "w636823925",
    "Tata Medical Centre": "w514421523",
}
zones = {}
for name, k in marks.items():
    u = byid[k]
    if k[0] == "n" or name == "Biswa Bangla Gate":
        u = s.buffer(s.centroid(u), 300, quad_segs=64)
    if name == "Eco Park":
        u = s.union_all([u, byid["r7072029"]])
    zones[name] = u
focus = s.union_all(list(zones.values()))
bounds = s.box(88.413, 22.530, 88.543, 22.652)
if cfg.boundary:
    b = read(cfg.boundary)
    if b["type"] == "Feature":
        b = b["geometry"]
    assert b["type"] in ("Polygon", "MultiPolygon")
    poly = s.from_geojson(json.dumps(b))
    assert poly.is_valid and bounds.covers(poly)
    zones["User boundary"] = metric(poly)
area = metric(bounds)
s.prepare(area)
oi = select(geo)
i = oi & buildings(geo) & mask(t.get("building", "no") != "no" for t in tags)
ob = geo[i]
oid = ids[i]
ot = tags[i]
oc = s.point_on_surface(ob)
oh = np.array([numeric(t.get("height") or t.get("building:height")) for t in ot])
ol = np.array([numeric(t.get("building:levels")) for t in ot])
ispart = oi & buildings(geo) & mask(t.get("building:part", "no") != "no" for t in tags)
parts = s.point_on_surface(geo[ispart])
trees = oi & (s.get_type_id(geo) == 0) & mask(t.get("natural") == "tree" for t in tags)
tree = geo[trees]
treeids = ids[trees]
poi = oi & mask(
    ("name" in t or "name:en" in t)
    and any(k in t for k in ("amenity", "shop", "office", "tourism", "leisure"))
    for t in tags
)
pt = s.point_on_surface(geo[poi])
pi = ids[poi]
kind = np.array(
    [
        t.get("amenity")
        or next(
            k for k in ("shop", "office", "tourism", "leisure", "amenity") if k in t
        )
        for t in tags[poi]
    ]
)
education = np.isin(kind, ["school", "university", "college"])
# Existing road classes only. A segment is one consecutive pair of way nodes.
roadclass = set(
    "motorway motorway_link trunk trunk_link primary primary_link secondary secondary_link tertiary tertiary_link unclassified residential living_street service road".split()
)
segments = []
ss = []
for key, t, g in zip(ids, tags, geo):
    if (
        t.get("highway") not in roadclass
        or g.geom_type != "LineString"
        or not g.intersects(area)
        or t.get("area") == "yes"
    ):
        continue
    p = np.array(g.coords)
    pairs = np.stack([p[:-1], p[1:]], axis=1)
    segments.extend(pairs)
    ss.extend(f"{key}:{n}" for n in range(len(pairs)))
segments = np.array(segments)
valid = s.covers(area, s.points(segments.mean(axis=1))) & (
    np.linalg.norm(segments[:, 1] - segments[:, 0], axis=1) > 0.01
)
seg = segments[valid]
sid = np.array(ss)[valid]
middle = s.points(seg.mean(axis=1))
planned = oi & mask(t.get("highway") in ("construction", "proposed") for t in tags)
planned_points = s.point_on_surface(geo[planned])
print("OSM", len(ob), len(tree), len(pt), len(seg), flush=True)
stored, ways, foliage, placeids = current()
has_tree = ~isolated(tree, foliage, 3)
has_poi = mask(k in placeids for k in pi)


def roadcheck(lines):
    index = s.STRtree(lines)
    checks = []
    for f in [0.1, 0.5, 0.9]:
        p = s.points(seg[:, 0] * (1 - f) + seg[:, 1] * f)
        ix, dist = index.query_nearest(p, return_distance=True, all_matches=False)
        assert np.array_equal(ix[0], np.arange(len(p)))
        checks.append(dist)
        assert len(dist) == len(seg)
    return np.max(checks, axis=0) <= 5


near_way = roadcheck(ways)
kid, kb, kr, metro, md = kolkata()
assert not s.intersects(s.box(*md["core_bounds"]), bounds)
ix = select(kb) & buildings(kb)
kb = kb[ix]
kid = kid[ix]
kc = s.point_on_surface(kb)
kr = kr[s.intersects(area, kr)]
near_outer = roadcheck(kr)
mb, mmd = mohanagar(bounds)
mc = s.point_on_surface(mb[select(mb)])
vi, vb, vh, vl = ov()
ix = select(vb) & buildings(vb)
vi, vb, vh, vl = [a[ix] for a in (vi, vb, vh, vl)]
vc = s.point_on_surface(vb)
print("outer, Mohanagar, Overture", len(kb), len(mc), len(vb), flush=True)
before = footprint_match(ob, stored)
outerfit = footprint_match(kb, stored)
outer_osm = footprint_match(kb, ob)
extra_osm = isolated(ob, stored)
extra_k = isolated(kb, np.concatenate([stored, ob]))
# Overture is a supplemental index, not an independent survey.
allpriv = np.concatenate([stored, ob, kb, geo[ispart]])
extra_v = isolated(vb, allpriv)
oldids = {r[5] for r in game("reconciled")["records"].values()}
oldids.update(
    r[0]
    for k in ("cityExpansion", "districtData")
    for r in game(k)["footprints"]
    if r[1] == "overture"
)
extra_v &= (~np.isin(vi, list(oldids))) & (s.area(vb) >= 20)
temp, conf = heights(oc)
use = np.isfinite(temp) & (temp > 0) & (conf >= 0.75)
check = use & np.isfinite(oh)
print("temporal", use.sum(), check.sum(), flush=True)


# Distinguish the encoded station list from actual trains in operation.
def length(lines, p):
    sel = lines[s.intersects(p, lines)]
    return (
        round(float(s.length(s.intersection(sel, p)).sum()) / 1000, 3)
        if len(sel)
        else 0
    )


def stats(zone):
    s.prepare(zone)
    inside = lambda arr: s.covers(zone, arr)
    a, b, c, d, e, f = map(inside, [oc, kc, vc, middle, tree, pt])
    N = lambda x: int(np.sum(x))
    return dict(
        area_km2=round(float(s.area(zone)) / 1e6, 4),
        osm_buildings=N(a),
        osm_building_parts=N(inside(parts)),
        osm_metric_height=N(a & np.isfinite(oh)),
        osm_levels=N(a & np.isfinite(ol)),
        neither=N(a & ~np.isfinite(ol) & ~np.isfinite(oh)),
        game_iou60=N(a & (before >= 0.6)),
        game_disjoint_2m=N(a & extra_osm),
        temporal_valid=N(a & np.isfinite(temp)),
        temporal_presence75_no_mapped_height=N(a & use & ~np.isfinite(oh)),
        outer_buildings=N(b),
        outer_iou60_game=N(b & (outerfit >= 0.6)),
        outer_iou60_osm=N(b & (outer_osm >= 0.6)),
        outer_isolated=N(b & extra_k),
        outer_road_km=length(kr, zone),
        mohanagar=N(inside(mc)),
        overture_buildings=N(c),
        overture_height=N(c & (vh > 0)),
        overture_levels=N(c & (vl > 0)),
        overture_isolated20m2=N(c & extra_v),
        road_segments=N(d),
        road_not_near_game=N(d & ~near_way),
        road_not_near_outer=N(d & ~near_outer),
        construction_or_proposed_ways=N(inside(planned_points)),
        osm_tree_nodes=N(e),
        no_game_tree_3m=N(e & ~has_tree),
        named_pois=N(f),
        not_in_place_index=N(f & ~has_poi),
        education=N(f & education),
        education_not_in_index=N(f & education & ~has_poi),
    )


summary = {
    k: stats(z)
    for k, z in [("Research window", area), ("Priority union", focus), *zones.items()]
}
save("coverage.json", summary)
csvfile(
    "coverage.csv",
    "scope " + " ".join(summary["Priority union"]),
    [[k, *v.values()] for k, v in summary.items()],
)
mdata = [
    {
        "name": n,
        "source_open_flag": flag,
        "source_station_count_full_route": nstop,
        "window_km": length(np.array([g]), area),
        "priority_km": length(np.array([g]), focus),
    }
    for n, flag, nstop, g in metro
]
save(
    "decoding.json",
    dict(
        kolkata=md,
        metro=mdata,
        mohanagar=mmd,
        game_stored={
            "shapes": len(stored),
            "ways_paths": len(ways),
            "trees": len(foliage),
            "place_ids": len(placeids),
        },
        reference_bbox=list(bounds.bounds),
        temporal_check={
            "n": int(check.sum()),
            "median_abs_difference_m": (
                round(float(np.median(abs(temp[check] - oh[check]))), 2)
                if check.any()
                else None
            ),
        },
    ),
)
print("measured", flush=True)

# Auditable geographic staging, not gameplay. Publish only priority records, never complete mixed-licence archives.
target = zones.get("User boundary", focus)
s.prepare(target)


def keep(a):
    return s.covers(target, a)


def tile(p):
    return "T_%d_%d" % (
        math.floor((p.x - 655000) / 250),
        math.floor((p.y - 2497000) / 250),
    )


def scopes(p):
    return ";".join(n for n, g in zones.items() if g.covers(p))


def fmt(a):
    return round(float(a), 3) if np.isfinite(a) else ""


def coord(p):
    xy = wgs(p)
    return [round(xy.x, 7), round(xy.y, 7)]


fill = []
for j in np.flatnonzero(keep(kc)):
    fill.append(
        [
            kid[j],
            scopes(kc[j]),
            tile(kc[j]),
            round(outer_osm[j], 4),
            round(outerfit[j], 4),
            "reject-duplicate" if not extra_k[j] else "review",
        ]
    )
csvfile(
    "kolkata-joins.csv",
    "outer_tile_and_row areas cell best_osm_iou best_stored_iou decision",
    fill,
)
# Stage transit as a reference line only; no normals, models, simulated heights or open-state inference.
reference = []
for n, flag, _, g in metro:
    if g.intersects(area):
        reference.append(
            feature(
                g.intersection(area),
                name=n,
                source="Kolkata Open City/public/outer.json",
                revision="c45f61c3ef2210a9396319b608e0ff0e2a3b6b7e",
                commit_date="2026-12-29",
                source_open_flag=flag,
                service_confirmed=False,
                confidence="mixed: mapped and interpreted",
                licence="ODbL-1.0",
                action="reference only",
            )
        )
writefc("metro-reference.geojson.gz", reference)
# The KOC source does not carry the original OSM building IDs: link by geometry, never by its synthetic floor count.
gaps = []
audit = []
candidates = []


def gap(p, kind, key, reason, follow):
    gaps.append([scopes(p), tile(p), kind, key, *coord(p), reason, follow])


for j in np.flatnonzero(keep(oc)):
    p = oc[j]
    status = (
        "clear >2m"
        if extra_osm[j]
        else "strong match" if before[j] >= 0.6 else "ambiguous"
    )
    audit.append(
        [
            scopes(p),
            tile(p),
            oid[j],
            *coord(p),
            round(before[j], 4),
            status,
            fmt(oh[j]),
            fmt(ol[j]),
            fmt(temp[j]) if use[j] else "",
            fmt(conf[j]),
            "estimate only" if use[j] else "unknown",
        ]
    )
    if not np.isfinite(oh[j]):
        gap(
            p,
            "height",
            oid[j],
            "no numeric metre tag",
            "check levels; survey; 2023 raster is an estimate only",
        )
    if before[j] < 0.6:
        gap(
            p,
            "building",
            oid[j],
            status,
            "inspect split/merged blocks or custom model; do not blindly append",
        )
    if extra_osm[j]:
        candidates.append(
            feature(
                ob[j],
                key=oid[j],
                source="OpenStreetMap",
                source_date="2027-01-01",
                confidence="mapped",
                height_m=fmt(oh[j]) or None,
                levels=fmt(ol[j]) or None,
                cell=tile(p),
                licence="ODbL-1.0",
                action="review only",
            )
        )
for j in np.flatnonzero(keep(vc) & extra_v):
    p = vc[j]
    gap(
        p,
        "supplemental",
        vi[j],
        "Overture only, area >=20 m2",
        "verify footprint, age, land use and road clearance",
    )
    candidates.append(
        feature(
            vb[j],
            key=vi[j],
            source="Overture Buildings",
            source_date="2026-12-16",
            confidence="mapped; may be machine-detected",
            height_m=fmt(vh[j]) or None,
            levels=fmt(vl[j]) or None,
            cell=tile(p),
            licence="ODbL-1.0",
            action="review only",
        )
    )
for j in np.flatnonzero(keep(middle) & ~near_way):
    gap(
        middle[j],
        "street",
        sid[j],
        "one or more samples >5m from compared lines",
        "review centreline; service/access not inferred",
    )
for j in np.flatnonzero(keep(tree) & ~has_tree):
    gap(
        tree[j],
        "tree",
        treeids[j],
        "no stored tree within 3m",
        "check current public imagery",
    )
for j in np.flatnonzero(keep(pt) & ~has_poi):
    gap(
        pt[j],
        "place",
        pi[j],
        "not in place index: " + kind[j],
        "check other game POIs by name and position",
    )
for name, k in marks.items():
    z = zones[name]
    if not target.intersects(z):
        continue
    if name in ("Eco Park", "Shukhobrishti") or k.startswith("n"):
        gap(
            z.representative_point(),
            "survey",
            k,
            "tree and street furniture completeness unknown",
            "no infill without evidence",
        )
    if k[0] != "n":
        gap(
            z.representative_point(),
            "landmark",
            k,
            "facade, storeys and signs not verified here",
            "licensed reference or survey; check existing asset first",
        )
csvfile("gaps.csv", "areas cell kind source_id lon lat gap next_check", gaps)
csvfile(
    "buildings.csv",
    "areas cell osm_id lon lat stored_iou match mapped_height_m mapped_levels satellite_2023_m presence_2023 satellite_class",
    audit,
)
save(
    "anchors.json",
    {
        name: {
            "id": key,
            "extent": (
                "300m radius around mapped centroid"
                if key[0] == "n" or key == "r17304258"
                else "OSM polygon" if name != "Eco Park" else "park plus water r7072029"
            ),
            "centroid_lon_lat": coord(byid[key].centroid),
        }
        for name, key in marks.items()
    },
)
print(
    len(gaps),
    "checks;",
    len(candidates),
    "review-only polygons;",
    len(fill),
    "KOC joins.",
)

# Measure conflicts before integration. Touching edges alone do not count as overlaps.
shapes = metric([s.geometry.shape(f["geometry"]) for f in candidates])
assert s.is_valid(shapes).all()
assert len(set(f["properties"]["key"] for f in candidates)) == len(candidates)
roads = s.STRtree(s.linestrings(seg))
peer = s.STRtree(shapes)


def flags(i, g):
    a = []
    if len(roads.query(g, predicate="intersects")):
        a.append("intersects road centreline")
    if any(i != j and g.intersection(shapes[j]).area > 0.1 for j in peer.query(g)):
        a.append("overlapping candidate")
    return a


for i, (f, g) in enumerate(zip(candidates, shapes)):
    f["properties"]["flags"] = flags(i, g)
writefc("review-only.geojson.gz", candidates)
# These are geographic work items, not counts of missing architecture.
save(
    "checks.json",
    {
        "candidates": len(shapes),
        "review_flags": sum(bool(f["properties"]["flags"]) for f in candidates),
        "road_conflict": sum(
            "intersects road centreline" in f["properties"]["flags"] for f in candidates
        ),
        "overlap_conflict": sum(
            "overlapping candidate" in f["properties"]["flags"] for f in candidates
        ),
        "gaps": len(gaps),
        "osm_source_date": "2027-01-01T21:22:00Z",
        "crs": "EPSG:32645",
        "approved_for_game": 0,
    },
)
