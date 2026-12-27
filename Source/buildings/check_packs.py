"""Offline integrity and coverage test, standard library only, no file extraction."""

from pathlib import Path
from collections import defaultdict
import csv, hashlib, json, struct, zipfile

here = Path(__file__).resolve().parent


def rows(path):
    with path.open(encoding="utf8") as f:
        return list(csv.DictReader(f))


cells = {r["cell"]: r for r in rows(here / "coverage.csv") if int(r["active"])}
sources = {r["osm"]: r["tile"] for r in rows(here / "gaps.csv")}
man = rows(here / "packs/manifest.csv")
assert len(man) == len(cells) == len({r["tile"] for r in man})
grouped = defaultdict(list)
for r in man:
    grouped[r["archive"]].append(r)
seen = set()
obj_count = 0
for file, entries in grouped.items():
    with zipfile.ZipFile(here / "packs" / file) as archive:
        assert archive.testzip() is None
        assert len(archive.namelist()) == len(entries) * 2 + 1
        for r in entries:
            k = r["tile"]
            c = cells[k]
            assert c["E"] == r["E"] and c["N"] == r["N"]
            refs = set(r["osm_ids"].split(";"))
            assert all(uid.startswith("OSM:") and sources[uid[4:]] == k for uid in refs)
            assert not seen.intersection(refs)
            seen.update(refs)
            assert len(refs) == int(r["building_count"]) == int(c["active"])
            for ext in ["blend", "glb"]:
                data = archive.read(k + "." + ext)
                assert hashlib.sha256(data).hexdigest() == r[ext + "_sha256"], k
            magic, version, size, json_size = struct.unpack_from("<4sIII", data)
            assert magic == b"glTF" and version == 2 and size == len(data)
            gltf = json.loads(data[20 : 20 + json_size])
            mapped = set()
            fronts = set()
            for n in gltf["nodes"]:
                if "mesh" not in n:
                    continue
                meta = n["extras"]
                assert meta["source_date"] and meta["source"] and meta["tile"] == k
                assert meta["utm_origin"] == [int(r["E"]), int(r["N"])]
                assert meta["confidence"] in (
                    "filler",
                    "real-mapped",
                    "photo-estimated",
                )
                if meta["confidence"] == "real-mapped":
                    mapped.add(meta["source"])
                if "footprint" in meta:
                    fronts.add(meta["footprint"])
                obj_count += 1
            assert mapped == fronts == refs, (k, refs, mapped, fronts)
print(
    "PASS",
    len(grouped),
    "packs,",
    len(man),
    "cells,",
    len(seen),
    "unique IDs,",
    obj_count,
    "GLB mesh nodes, both file hashes per cell",
)
