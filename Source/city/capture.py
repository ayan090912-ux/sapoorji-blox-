"""Fetch open data into an untracked cache. Existing snapshots are not replaced."""

from pathlib import Path
import json, sys, ssl, time, urllib.request, urllib.parse
from shapely.geometry import Polygon, mapping
import numpy as np
import pyarrow.parquet as pq
from shapely import from_wkb, bounds
import io, struct

cache = Path(sys.argv[1])
cache.mkdir(parents=True, exist_ok=True)
agent = "NewTown-Game/0.3 (github.com/ayan090912-ux/sapoorji-blox-)"
ctx = ssl.create_default_context()
try:
    import certifi

    ctx.load_verify_locations(cafile=certifi.where())
except ImportError:
    pass
bb = "(22.530,88.410,22.676,88.543);"
points = "nwr[shop];nwr[amenity];nwr[highway=traffic_signals];nwr[highway=street_lamp];nwr[highway=bus_stop];nwr[railway=station];nwr[man_made=bridge];nwr[leisure=park];nwr[natural=tree];nwr[traffic_sign];"
queries = {
    "poi": "(" + points.replace(";", bb) + ");out tags center;",
    "context": '(way["highway"~"^(motorway|trunk|primary|secondary|tertiary)$"]'
    + bb
    + 'way["natural"="water"]'
    + bb
    + 'way["railway"]'
    + bb
    + ");out geom;",
    "core": "(way[building](22.544,88.425,22.597,88.536);relation[building](22.544,88.425,22.597,88.536););out geom qt;",
    "extra2": "(way[building](22.597,88.440,22.655,88.535);relation[building](22.597,88.440,22.655,88.535););out geom qt;",
    "west2": 'way["building"](22.597,88.430,22.652,88.440);out geom;',
    "northparks": "way[leisure=park](22.597,88.435,22.655,88.53);out geom qt;",
    "northroads": 'way["highway"](22.596,88.435,22.651,88.531);out geom qt;',
    "eduapi": 'way[amenity~"^(university|school|college|kindergarten|hospital|police|library|clinic)$"](22.530,88.422,22.676,88.543);out geom;',
}


def overpass():
    for name, q in queries.items():
        dest = cache / (name + ".json")
        if dest.exists():
            continue
        api = (
            "overpass-api.de"
            if name in ("core", "poi", "context")
            else "overpass.kumi.systems"
        )
        req = urllib.request.Request(
            "https://" + api + "/api/interpreter",
            data=urllib.parse.urlencode(
                {"data": "[out:json][timeout:160];" + q}
            ).encode(),
            headers={"User-Agent": agent},
        )
        with urllib.request.urlopen(req, timeout=190, context=ctx) as stream:
            result = json.load(stream)
        if result.get("remark") or not result.get("elements"):
            raise ValueError(result.get("remark", "Empty snapshot"))
        dest.write_text(json.dumps(result))
        print(
            name,
            len(result["elements"]),
            result.get("osm3s", {}).get("timestamp_osm_base"),
            flush=True,
        )
        time.sleep(4)


# Read only the spatially relevant row groups from this dated release, not a
# world file. If the release expires, re-audit the shard path AND group indices.
release = "https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/release/2026-12-16.0/theme=buildings/type=building/part-00313-5480ab3d-52e8-52f4-931e-2fd0a58dfd1d-c000.zstd.parquet"


def fetch(a, n=0):
    req = urllib.request.Request(
        release,
        headers={
            "User-Agent": agent,
            "Range": ("bytes=%s-%s" % (a, a + n - 1)) if a >= 0 else "bytes=%s" % a,
        },
    )
    with urllib.request.urlopen(req, context=ctx, timeout=90) as r:
        if r.status != 206:
            raise ValueError("Range read not supported")
        return int(r.headers["Content-Range"].split("/")[-1]), r.read()


class Remote(io.RawIOBase):
    def __init__(self):
        self.length, b = fetch(-8)
        self.end = struct.unpack("<I", b[:4])[0] + 8
        self.pos = 0
        self.tail = fetch(-max(self.end, 65536))[1]

    def seek(self, n, w=0):
        self.pos = [0, self.pos, self.length][w] + n
        return self.pos

    def tell(self):
        return self.pos

    def readable(self):
        return True

    def seekable(self):
        return True

    def read(self, n=-1):
        if n < 0:
            n = self.length - self.pos
        if not n:
            return b""
        if self.pos >= self.length - len(self.tail):
            d = self.tail[self.pos - self.length :][:n]
        else:
            if n > 60000000:
                raise ValueError(n)
            d = fetch(self.pos, n)[1]
        self.pos += len(d)
        return d


def campuses():
    polys = [
        (w["id"], Polygon([(v["lon"], v["lat"]) for v in w["geometry"]]))
        for w in json.loads((cache / "eduapi.json").read_text())["elements"]
        if w["tags"].get("amenity")
        in ["university", "school", "college", "hospital", "library"]
    ]
    f = None
    for i in [97, 99, 102, 105, 107, 108, 110]:
        dest = cache / ("ovc" + str(i) + ".json")
        if dest.exists():
            continue
        if f is None:
            f = pq.ParquetFile(Remote())
        a = f.read_row_group(
            i, columns=["id", "geometry", "height", "num_floors"], use_threads=False
        )
        geos = from_wkb(a.column("geometry").to_pylist())
        bb = bounds(geos)
        result = []
        for j in np.flatnonzero(
            (bb[:, 0] >= 88.425)
            & (bb[:, 2] <= 88.536)
            & (bb[:, 1] >= 22.544)
            & (bb[:, 3] <= 22.645)
        ):
            g = geos[j]
            p = g.representative_point()
            for key, poly in polys:
                if poly.contains(p) and g.is_valid:
                    result.append(
                        [
                            key,
                            a["id"][int(j)].as_py(),
                            mapping(g),
                            a["height"][int(j)].as_py(),
                            a["num_floors"][int(j)].as_py(),
                        ]
                    )
                    break
        dest.write_text(json.dumps(result))
        print(i, len(result), flush=True)


if __name__ == "__main__":
    overpass()
    campuses()
