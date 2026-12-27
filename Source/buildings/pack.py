"""Audit a complete --all export and pack independent Blender + glTF cells."""

from pathlib import Path
import csv, json, sys, struct, zipfile, zlib, hashlib

root = Path(sys.argv[1])
dest = Path(sys.argv[2])
dest.mkdir(exist_ok=True, parents=True)
coverage = list(csv.DictReader((root / "coverage.csv").open()))
records = []
for r in sorted(coverage, key=lambda r: (-int(r["N"]), int(r["E"]))):
    if int(r["active"]) == 0:
        continue
    k = r["cell"]
    glb = root / (k + ".glb")
    blend = root / (k + ".blend")
    assert blend.stat().st_size > 1024
    data = glb.read_bytes()
    magic, version, size, json_size = struct.unpack_from("<4sIII", data)
    assert magic == b"glTF" and version == 2 and size == len(data)
    d = json.loads(data[20 : 20 + json_size])
    ids, refs = set(), set()
    for obj in d["nodes"]:
        if "mesh" not in obj:
            continue
        tags = obj["extras"]
        assert tags["tile"] == k
        assert tags["utm_origin"] == [int(r["E"]), int(r["N"])]
        assert (
            tags["source_date"]
            and tags["source"]
            and tags["confidence"] in ["real-mapped", "photo-estimated", "filler"]
        )
        if tags["confidence"] == "real-mapped":
            ids.add(tags["source"])
        if "footprint" in tags:
            refs.add(tags["footprint"])
    assert len(ids) == int(r["active"]) and refs == ids, (k, ids, refs)
    records.append((r, blend, glb, sorted(ids)))
assert len(set(uid for _, _, _, sources in records for uid in sources)) == sum(
    int(r["active"]) for r in coverage
)
# Partition in north-to-south order so each pack opens and extracts independently.
packs = []
size = 0
for r, blend, glb, ids in records:
    n = blend.stat().st_size + len(zlib.compress(glb.read_bytes(), 2))
    if not packs or size + n > 8100000:
        size = 0
        packs.append([])
    packs[-1].append((r, blend, glb, ids))
    size += n
with open(dest / "manifest.csv", "w", newline="") as f:
    w = csv.writer(f, lineterminator="\n")
    w.writerow(
        [
            "archive",
            "tile",
            "E",
            "N",
            "building_count",
            "osm_ids",
            "blend_sha256",
            "glb_sha256",
        ]
    )
    for j, items in enumerate(packs, 1):
        name = "Streets-%02d.zip" % j
        with zipfile.ZipFile(
            dest / name, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=5
        ) as z:
            for r, blend, glb, ids in items:
                hashes = []
                for file in [blend, glb]:
                    z.write(file, file.name)
                    hashes.append(hashlib.sha256(file.read_bytes()).hexdigest())
                w.writerow(
                    [name, r["cell"], r["E"], r["N"], len(ids), ";".join(ids), *hashes]
                )
            z.writestr(
                "CREDITS.txt",
                "New Town · exterior game studies · batch 04\n© OpenStreetMap contributors https://www.openstreetmap.org/copyright · ODbL 1.0\nhttps://opendatacommons.org/licenses/odbl/1-0/\nOriginal game art and licence notes: https://github.com/ayan090912-ux/sapoorji-blox- · ART.md, Source/buildings/README.md\nPublic photos consulted as reference only. No photo textures. Footprint match is approximate. Facades, exact orientation, heights and finishes are NOT survey measurements.\nTile origin: EPSG:32645 easting 655000 + i*250, northing 2497000 + j*250. Z=0 illustrative.\n",
            )
        with zipfile.ZipFile(dest / name) as z:
            assert z.testzip() is None
        print(name, (dest / name).stat().st_size, len(items), "cells")
print(len(records), "tiles", sum(len(ids) for *_, ids in records), "buildings")
