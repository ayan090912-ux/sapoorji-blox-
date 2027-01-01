"""Package the exact subset exported with --boulevard, never unrelated tiles."""

import csv
import hashlib
import json
import struct
import sys
import zipfile
from math import floor
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from pyproj import Transformer

here = Path(__file__).resolve().parent
src = Path(sys.argv[1])
items = json.loads((here / "selection.json").read_text())
project = Transformer.from_crs(4326, 32645, always_xy=True)


def point(x, z):
    # Undo the game's older rotation and scaling before going to UTM 45N.
    a, b, c, d = 109185.17, -39264.13, -36506.13, -117419.33
    x -= 634.86
    z -= 556.03
    lon, lat = (
        88.51 + (d * x - b * z) / (a * d - b * c),
        22.57 + (a * z - c * x) / (a * d - b * c),
    )
    return *project.transform(lon, lat), lat, lon


checks = {
    "ohio": "stair corner; roof sign position; visible storeys",
    "mishti": "arcade bay count; side facing road; pavilion height",
    "rosedale": "terrace versus mapped floor; louvers; stairs; storefront changes",
    "karigari": "main face bearing; panel count; actual wing depths",
    "mall": "portal position; block letter; storefronts; canopy",
    "tower": "tower identification; balcony arrangement; roofline",
}
by_tile = {}
for row in items:
    x, z = row["x"], row["z"]
    e, n, lat, lon = point(x, z)
    i, j = floor((e - 655000) / 250), floor((n - 2497000) / 250)
    tile = f"T_{i}_{j}"
    row.update(e=e, n=n, lat=lat, lon=lon, tile=tile)
    by_tile.setdefault(tile, []).append(row)
    row["outline"] = [
        point(x + u / 2, z + v / 2)[:2]
        for u, v in zip(row["poly"][::2], row["poly"][1::2])
    ]
assert len(items) == 11 and len(by_tile) == 8
with (here / "gaps.csv").open("w", newline="") as f:
    w = csv.writer(f, lineterminator="\n")
    w.writerow(
        [
            "tile",
            "building",
            "map_id",
            "snapshot",
            "approx_lat",
            "approx_lon",
            "levels",
            "level_source",
            "height_assumption_m",
            "confidence",
            "reference",
            "source_date",
            "check",
        ]
    )
    for row in items:
        key = row["key"]
        w.writerow(
            [
                row["tile"],
                row["label"],
                row["mapRef"],
                row["snapshot"],
                round(row["lat"], 6),
                round(row["lon"], 6),
                row["floors"],
                row["levelSource"],
                row["estimatedHeight"],
                row["confidence"],
                row["ref"],
                "unknown",
                checks[next(k for k in checks if key.startswith(k))],
            ]
        )
with (
    (here / "coverage.csv").open("w", newline="") as f,
    zipfile.ZipFile(here / "Street-06.zip", "w") as zf,
):
    w = csv.writer(f, lineterminator="\n")
    w.writerow(
        [
            "tile",
            "origin_e",
            "origin_n",
            "count",
            "osm_records",
            "blend_sha256",
            "glb_sha256",
        ]
    )
    for key, rows in sorted(by_tile.items()):
        records = sorted(r["mapRef"] for r in rows)
        data = json.loads((src / (key + ".json")).read_text())
        assert (
            data["tile"] == key
            and sorted(b["source"] for b in data["items"]) == records
        )
        hashes = []
        for ext in [".blend", ".glb"]:
            name = key + ext
            buf = (src / name).read_bytes()
            if ext == ".glb":
                assert (
                    buf[:4] == b"glTF"
                    and len(buf) == struct.unpack_from("<I", buf, 8)[0]
                )
                h = struct.unpack_from("<I", buf, 12)[0]
                glb = json.loads(buf[20 : 20 + h])
                nodes = [o["extras"] for o in glb["nodes"] if "mesh" in o]
                assert all(
                    o["confidence"] and o["source_date"] and o["source"] for o in nodes
                )
                assert (
                    sorted(
                        o["source"] for o in nodes if o["confidence"] == "real-mapped"
                    )
                    == records
                )
                assert all(
                    any(
                        o.get("footprint") == key
                        and o["confidence"] == "photo-estimated"
                        for o in nodes
                    )
                    for key in records
                )
            hashes.append(hashlib.sha256(buf).hexdigest())
            zf.writestr(
                zipfile.ZipInfo(name, (2026, 12, 27, 0, 0, 0)),
                buf,
                compress_type=zipfile.ZIP_DEFLATED,
            )
        w.writerow([key, data["e"], data["n"], len(rows), ";".join(records), *hashes])
    zf.writestr(
        "CREDITS.txt",
        "New Town / Street walk 06. Map: © OpenStreetMap contributors, ODbL 1.0 — https://www.openstreetmap.org/copyright. Geometry and signs are interpretations. See gaps.csv for source references.",
    )
    zf.writestr("gaps.csv", (here / "gaps.csv").read_bytes())
with zipfile.ZipFile(here / "Street-06.zip") as zf:
    assert zf.testzip() is None
print("Checked 8 tiles / 11 footprint IDs, detail metadata and ZIP integrity")

# North-up overview of the selected tiles and a larger-scale Downtown inset.
S = 2
im = Image.new("RGB", (1280 * S, 795 * S), "#102833")
d = ImageDraw.Draw(im)


def label(x, y, t, sz=15, color="#eaf0ed", bold=False, anchor="la"):
    name = "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"
    try:
        font = ImageFont.truetype(name, sz * S)
    except OSError:
        font = ImageFont.load_default(size=sz * S)
    d.text((x * S, y * S), t, fill=color, font=font, anchor=anchor)


def panel(selection, x, y, w, h):
    es = [r["e"] for r in selection]
    ns = [r["n"] for r in selection]
    x0, y0 = 250 * (floor(min(es) / 250) - 1), 250 * (floor(min(ns) / 250) - 1)
    x1, y1 = 250 * (floor(max(es) / 250) + 2), 250 * (floor(max(ns) / 250) + 2)
    if len(selection) == 7:
        x0 += 250
        x1 -= 250
        y0 += 250
        y1 -= 250
        x += 70
    s = min(w / (x1 - x0), h / (y1 - y0))

    def to(e, n):
        return (x + s * (e - x0)) * S, (y + s * (y1 - n)) * S

    for e in range(x0, x1, 250):
        for n in range(y0, y1, 250):
            on = any(e <= r["e"] < e + 250 and n <= r["n"] < n + 250 for r in selection)
            d.rectangle(
                [to(e, n + 250), to(e + 250, n)],
                fill="#265861" if on else "#15343e",
                outline="#31505b",
                width=1,
            )
    for row in selection:
        a, b = to(row["e"], row["n"])
        shade = "#ffd491" if row["key"].startswith("tower") else "#80d9bd"
        d.polygon([to(e, n) for e, n in row["outline"]], fill=shade)
        if s < 0.2:
            if not row["label"].startswith("Downtown"):
                d.ellipse((a - 6 * S, b - 6 * S, a + 6 * S, b + 6 * S), fill=shade)
                if row["key"] in ("rosedale", "karigari"):
                    label(a / S - 13, b / S, row["label"], 14, anchor="rm")
                else:
                    label(a / S + 11, b / S - 10, row["label"], 14)
        else:
            code = row["label"].split()[-1]
            dx, dy = {"A": (7, 49), "B": (-5, 33), "C": (-76, -34)}.get(code, (16, -30))
            u, v = a + dx * S, b + dy * S
            d.line((a, b, u, v), fill=shade, width=S)
            d.ellipse(
                (u - 12 * S, v - 12 * S, u + 12 * S, v + 12 * S),
                fill="#102833",
                outline=shade,
                width=S,
            )
            label(u / S, v / S, code, 14, shade, True, "mm")
    if s < 0.2:
        u, v = to(items[6]["e"], items[6]["n"])
        d.line((u, v, u + 37 * S, v), fill="#ffd491", width=S)
        label(u / S + 42, v / S, "Downtown  →", 15, "#ffd491", True, "lm")


label(40, 29, "New Town   /   Street walk", 32, bold=True)
label(
    40,
    79,
    "11 updated exteriors   ·   8 selected 250 m cells   ·   North up   ·   EPSG:32645",
    17,
    "#b4d5d6",
)
panel(items, 42, 140, 582, 570)
label(643, 127, "Downtown   /   Uniworld City", 21, bold=True)
panel(items[4:], 642, 177, 594, 433)
label(643, 633, "A – C    Mall blocks", 17, "#80d9bd", True)
label(643, 666, "1 – 4    Residential towers", 17, "#ffd491", True)
label(
    41,
    744,
    "© OpenStreetMap contributors   ·   Approximate game outlines, not a survey. Empty cells are outside this selection.",
    15,
    "#bdd7d6",
)
im.resize((1280, 795), Image.Resampling.LANCZOS).save(here / "coverage.png")
