"""Decode only existing geographic records into EPSG:32645. No game code is executed."""

import gzip, json, struct, re, math
from pathlib import Path
import numpy as np, shapely as s
import pyarrow.parquet as pq
from pyproj import Transformer

C = Path("cache")
ROOT = C / "game/Source/src"


def read(p):
    return json.loads(Path(p).read_text())


def game(name):
    return read(ROOT / (name + ".json"))


tx = Transformer.from_crs(4326, 32645, always_xy=True)


def metric(arr):
    return s.transform(arr, tx.transform, interleaved=False)


def wgs(arr):
    return s.transform(
        arr, lambda a, b: tx.transform(a, b, direction="INVERSE"), interleaved=False
    )


def local(arr):
    a, b, c, d = 109185.17, -39264.13, -36506.13, -117419.33

    def convert(x, z):
        x = x - 634.86
        z = z - 556.03
        return tx.transform(
            88.51 + (d * x - b * z) / (a * d - b * c),
            22.57 + (a * z - c * x) / (a * d - b * c),
        )

    return s.transform(arr, convert, interleaved=False)


def fix(arr):
    arr = np.array(arr, dtype=object)
    ix = ~s.is_valid(arr)
    arr[ix] = s.make_valid(arr[ix])
    return arr


def osm():
    rows = [json.loads(line) for line in open(C / "osm.ndjson")]
    keys, t, w = zip(*rows)
    assert len(keys) == len(set(keys))
    return np.array(keys), np.array(t, dtype=object), fix(metric(s.from_wkb(w)))


def ov():
    d = pq.read_table([str(C / f"ov/b{i}.parquet") for i in read(C / "ov/groups.json")])
    ids = np.array(d["id"].to_pylist())
    assert len(set(ids)) == len(ids)
    return (
        ids,
        fix(metric(s.from_wkb(d["geometry"].to_pylist()))),
        d["height"].to_numpy(),
        d["num_floors"].to_numpy(),
    )


def kolkata():
    """Inverse of the delta encoding documented in geo.js. Never use random levels."""
    p = C / "ksrc/public"
    core = read(p / "city.json")
    out = read(p / "outer.json")
    lat, lon, sx, sy = core["o"]

    def unpack(a):
        return np.cumsum(np.reshape(a, (-1, 2)), axis=0) / [10 * sx, -10 * sy] + [
            lon,
            lat,
        ]

    nodes = np.vstack([unpack(f["nodes"]) for f in (core, out)])
    roads = []
    rows = []
    for i, r in enumerate(out["roads"]):
        ids = np.cumsum(r[5:])
        assert ids.min() >= 0 and ids.max() < len(nodes)
        roads.append(s.LineString(nodes[ids]))
    for x, y, n in out["tiles"]:
        if not n:
            continue
        source = f"{x}_{y}"
        bl = read(p / "outer" / (source + ".json"))
        assert len(bl) == n
        rows.extend(
            (f"{source}:{i}", s.Polygon(unpack(r[3:]))) for i, r in enumerate(bl)
        )
    assert len([a for a in out["tiles"] if a[2]]) == len(
        list((p / "outer").glob("*.json"))
    )
    ids, g = zip(*rows)
    metro = [
        (m["n"], bool(m["open"]), len(m["st"]), metric(s.LineString(unpack(m["xz"]))))
        for m in out["metro"]
    ]

    def extent(b):
        x, y, X, Y = b
        return [lon + x / sx, lat - Y / sy, lon + X / sx, lat - y / sy]

    md = {
        "core_bounds": extent(core["b"]),
        "outer_bounds": extent(out["b"]),
        "tile_slots": len(out["tiles"]),
        "nonempty_tiles": sum(t[2] > 0 for t in out["tiles"]),
        "core_buildings": len(core["bl"]),
        "core_roads": len(core["roads"]),
        "outer_buildings": len(rows),
        "outer_roads": len(roads),
    }
    return np.array(ids), fix(metric(g)), metric(roads), metro, md


def mohanagar(bounds):
    d = C / "datasrc"
    idx = read(d / "buildings.json")
    chunks = []
    counts = [0, 0, 0]
    total = 0
    for f in idx["chunks"]:
        b = gzip.decompress((d / (f["file"] + ".gz")).read_bytes())
        n, m = struct.unpack_from("<II", b)
        assert n == f["n"]
        total += n
        coords = np.frombuffer(b, "<f4", 2 * m, 8).reshape(-1, 2) + idx["origin"]
        ptr = np.frombuffer(b, "<u4", n + 1, 8 + m * 8)
        assert ptr[-1] == m and len(b) == 8 + 8 * m + 4 * (n + 1) + 26 * n
        counts = np.add(
            counts, np.bincount(np.frombuffer(b, "u1", n, len(b) - n), minlength=3)
        )
        if not s.intersects(bounds, s.box(*f["bbox"])):
            continue
        chunks.extend(
            s.Polygon(coords[i:j]) for i, j in zip(ptr[:-1], ptr[1:]) if j - i >= 3
        )
    md = {
        "total": total,
        "snapshot": read(d / "snapshot.json"),
        "chunks": len(idx["chunks"]),
        "height_sources_none_mapped_satellite": list(map(int, counts)),
        "index_bounds": s.total_bounds(
            [s.box(*f["bbox"]) for f in idx["chunks"]]
        ).tolist(),
    }
    return fix(metric(chunks)), md


def ring(x, z, offsets, scale=0.5):
    return np.array([x, z]) + np.reshape(offsets, (-1, 2)) * scale


def box(x, z, w, d, a):
    co, si = math.cos(a), math.sin(a)
    return s.Polygon(
        np.array([[-w, -d], [w, -d], [w, d], [-w, d]]) @ [[co, si], [-si, co]] * 0.5
        + [x, z]
    )


def current():
    """Compare stored records, not rendered meshes or assumed real-world identities."""
    raw, ex, di = map(game, ["newtownData", "cityExpansion", "districtData"])
    old = game("reconciled")["records"]
    polys = []
    for i, (x, z, w, h, a, *_) in enumerate(raw["buildings"]):
        k = str(i)
        if k in raw["polys"]:
            b = s.Polygon(
                ring(x, z, raw["polys"][k]),
                [ring(x, z, hole) for hole in raw["holes"].get(k, [])],
            )
        elif k in old:
            assert old[k][:5] == [x, z, w, h, a]
            b = s.Polygon(ring(x, z, old[k][6], 0.1))
        else:
            b = box(x, z, w, h, a / 100)
        polys.append(b)
    for _, _, x, z, p, holes, *_ in ex["footprints"] + di["footprints"]:
        polys.append(s.Polygon(ring(x, z, p), [ring(x, z, hole) for hole in holes]))
    pilot = game("amityPilotData")
    c = math.cos(pilot["ry"])
    sine = math.sin(pilot["ry"])
    for p in pilot["buildings"]:
        localring = np.asarray(p) * [1, -1]
        polys.append(
            s.Polygon(
                pilot["origin"] + pilot["scale"] * (localring @ [[c, -sine], [sine, c]])
            )
        )
    # Arrays already in the game; used privately for duplicate detection only.
    res = (ROOT / "residences.js").read_text()
    for key in ("TOWERS", "LOWS"):
        for row in json.loads(re.search("const " + key + r"=(\[.*?\]);", res)[1]):
            polys.append(box(*row[:5]))
    street = game("streets")
    ways = [
        s.LineString(np.reshape(r[1], (-1, 2)))
        for r in raw["roads"] + ex["roads"]
        if len(r[1]) >= 4
    ]
    ways.extend(
        s.LineString(np.reshape(r[2], (-1, 2)))
        for r in di["paths"]
        if r[1] in ("cycleway", "footway", "path", "steps", "pedestrian")
    )
    ways.extend(
        s.LineString(p)
        for p in street["arteries"] + street["lanes"] + [[[90, 420], [1332, 420]]]
    )
    trees = local(
        [s.Point(p[:2]) for p in raw["trees"]]
        + [s.Point(p[2:4]) for p in di["fixtures"] if p[1] == "tree"]
    )
    poi = {p["key"] for p in ex["places"] + di["places"]}
    return fix(local(polys)), local(ways), trees, poi


def heights(points):
    """Single 4 m cell at point-on-surface. Only record eligible estimates; no height substitution."""
    x, y = s.get_x(points), s.get_y(points)
    h = np.full(len(x), np.nan)
    p = np.full(len(x), np.nan)
    for i, t in enumerate(read(C / "temporal_tiles.json")):
        a, b, c, d = t["extent_utm"]
        j = np.where((x >= a) & (x < c) & (y <= d) & (y > b) & np.isnan(p))[0]
        if len(j) == 0:
            continue
        cells = ((d - y[j]) // 4).astype(int), ((x[j] - a) // 4).astype(int)
        with np.load(C / f"temporal{i}.npz") as r:
            q = r["presence"][cells]
            v = r["height"][cells]
            mask = (q >= 0) & (q <= 1) & (v >= 0) & (v <= 100)
            h[j[mask]] = v[mask]
            p[j[mask]] = q[mask]
    return h, p
