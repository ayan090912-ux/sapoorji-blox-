"""Single regional input. Build a bounded, low-field cache for the coverage audit."""

import osmium as o, json, re, hashlib, collections
from pathlib import Path

p = Path("cache/east.pbf")
assert hashlib.md5(p.read_bytes()).hexdigest() == "7f6ee8472889549e1257cc57e7ba8d66"
keys = "building building:part amenity leisure shop office tourism highway natural railway public_transport landuse boundary place man_made historic construction".split()
retain = set(
    keys
    + " name name:en height building:levels building:height proposed station access area disused".split()
)
g = o.geom.WKBFactory()
pbf = (
    o.FileProcessor(str(p))
    .with_areas(o.filter.KeyFilter(*keys))
    .with_filter(o.filter.KeyFilter(*keys))
)
print(pbf.header.get("osmosis_replication_timestamp"), flush=True)


def near(a):
    return a.valid() and 88.38 < a.lon < 88.57 and 22.50 < a.lat < 22.69


counter = collections.Counter()
with open("cache/osm.tmp", "w") as out:
    for x in pbf:
        if x.is_relation():
            continue
        if x.is_node():
            if not near(x.location):
                continue
            geom = g.create_point(x)
            key = "n" + str(x.id)
        elif x.is_way():
            if len(x.nodes) < 2 or not near(x.nodes[0].location):
                continue
            if (
                x.is_closed()
                and x.tags.get("area") != "no"
                and not x.tags.get("highway")
                and not x.tags.get("railway")
            ):
                continue
            try:
                geom = g.create_linestring(x)
            except (RuntimeError, o.InvalidLocationError):
                counter["skipped_line"] += 1
                continue
            key = "w" + str(x.id)
        else:
            ring = next(x.outer_rings(), None)
            if not ring or not near(ring[0].location):
                continue
            if x.tags.get("area") == "no" or (
                x.from_way() and (x.tags.get("highway") or x.tags.get("railway"))
            ):
                continue
            try:
                geom = g.create_multipolygon(x)
            except (RuntimeError, o.InvalidLocationError):
                counter["skipped_area"] += 1
                continue
            key = ("w" if x.from_way() else "r") + str(x.orig_id())
        tags = {k: v for k, v in x.tags if k in retain}
        name = tags.get("name:en", tags.get("name", ""))
        if (x.is_area() or x.is_node()) and (
            ("boundary" in tags and x.is_area())
            or (
                re.search("new ?town|action area|nkda", name, re.I)
                and ("place" in tags or "landuse" in tags)
            )
        ):
            print(
                key,
                name,
                tags.get("place"),
                tags.get("boundary"),
                tags.get("landuse"),
                flush=True,
            )
        counter[key[0]] += 1
        out.write(json.dumps([key, tags, geom], separators=(",", ":")) + "\n")
print(counter)
Path("cache/osm.tmp").replace("cache/osm.ndjson")
