"""Create a centre-ownership index, coverage map and a gap row per study/shell."""

from pathlib import Path
import io, csv, json, zipfile, math, subprocess
from collections import Counter
from pyproj import Transformer
from PIL import Image, ImageDraw, ImageFont

here = Path(__file__).resolve().parent
project = Transformer.from_crs(4326, 32645, always_xy=True)


def convert(x, z):
    a, b, c, d = 109185.17, -39264.13, -36506.13, -117419.33
    x -= 634.86
    z -= 556.03
    lon, lat = (
        88.51 + (d * x - b * z) / (a * d - b * c),
        22.57 + (a * z - c * x) / (a * d - b * c),
    )
    e, n = project.transform(lon, lat)
    return e, n, lat, lon


text = io.StringIO()
w = csv.writer(text, lineterminator="\n")
w.writerow(
    [
        "tile",
        "index",
        "source",
        "snapshot",
        "style",
        "lat",
        "lon",
        "height_confidence",
        "check",
    ]
)
cells = Counter()
kinds = Counter()
ids = set()
pins = []
result = subprocess.check_output(
    ["node", str(here / "extract.mjs"), "--inventory"], text=True
)
for line in result.splitlines():
    b = json.loads(line)
    e, n, lat, lon = convert(b["x"], b["z"])
    i = math.floor((e - 655000) / 250)
    j = math.floor((n - 2497000) / 250)
    kind = b["style"]
    ref = b["ref"]
    assert ref not in ids
    ids.add(ref)
    cells[i, j] += 1
    kinds[kind] += 1
    if kind in ["nts", "dps", "aliah"]:
        pins.append((kind, e, n))
    w.writerow(
        [
            f"T_{i}_{j}",
            b["id"],
            ref,
            b["date"],
            kind,
            round(lat, 6),
            round(lon, 6),
            b["height_confidence"],
            "wing; orientation; height; materials; entrances"
            if kind in ["nts", "dps", "aliah"]
            else "usage; facade; height; current condition",
        ]
    )
assert len(pins) == 3
with zipfile.ZipFile(here / "gaps.zip", "w") as z:
    f = zipfile.ZipInfo("gaps.csv", date_time=(2026, 12, 27, 0, 0, 0))
    z.writestr(f, text.getvalue(), compress_type=zipfile.ZIP_DEFLATED)
with open(here / "coverage.csv", "w", newline="") as f:
    w = csv.writer(f, lineterminator="\n")
    w.writerow(["utm45n", "east", "north", "detail_candidates"])
    for (i, j), total in sorted(cells.items()):
        w.writerow([f"T_{i}_{j}", 655000 + 250 * i, 2497000 + 250 * j, total])
S = 2
img = Image.new("RGB", (S * 1280, S * 864), "#112a34")
d = ImageDraw.Draw(img)


def label(x, y, t, size=18, col="#faf4e7", bold=False):
    try:
        font = ImageFont.truetype(
            "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf", S * size
        )
    except OSError:
        font = ImageFont.load_default(size=S * size)
    d.text((S * x, S * y), t, fill=col, font=font)


xlo = min(x for x, y in cells)
yhi = max(y for x, y in cells) + 1
s = min(
    788 / (max(x for x, y in cells) + 1 - xlo), 704 / (yhi - min(y for x, y in cells))
)


def point(i, j):
    return (S * (41 + s * (i - xlo)), S * (108 + s * (yhi - j)))


colours = ["#275262", "#34757d", "#49a097", "#8dcaab", "#f3d9a3"]
for (i, j), n in cells.items():
    x, y = point(i, j + 1)
    d.rectangle(
        (x, y, x + s * S - 2, y + s * S - 2),
        fill=colours[sum(n >= t for t in [3, 8, 20, 50])],
    )
for kind, e, n in pins:
    x, y = point((e - 655000) / 250, (n - 2497000) / 250)
    d.ellipse(
        (x - 22, y - 22, x + 22, y + 22), fill="#fb7655", outline="#19262c", width=3
    )
    label(
        x / S - 5,
        y / S - 10,
        {"nts": "1", "dps": "2", "aliah": "3"}[kind],
        15,
        "#131a2a",
        True,
    )
d.rectangle((855 * S, 0, 1280 * S, 864 * S), fill="#193841")
label(38, 31, "New Town   /   Campus walk", 34, bold=True)
label(889, 44, "05    /    BROWSER EDITION", 17, "#8dcaab", True)
label(889, 123, "Street detail", 28, bold=True)
label(889, 175, f"{len(ids) - 3:,} procedural models", 21)
label(889, 212, f"{len(cells):,} cells including 3 studies", 19)
label(889, 265, "Building centres per 250 m cell", 16, "#c6dad4")
for i, n in enumerate(["1–2", "3–7", "8–19", "20–49", "50+"]):
    y = 311 + i * 37
    d.rectangle((890 * S, y * S, 911 * S, S * (y + 21)), fill=colours[i])
    label(931, y - 2, n)
label(889, 531, "Campus studies", 23, bold=True)
for i, n in enumerate(["The Newtown School", "DPS Newtown", "Aliah University"]):
    label(891, 578 + 39 * i, str(i + 1) + "     " + n)
label(889, 742, "UTM 45N   /   North up   /   Not surveyed", 15, "#bad1ce")
label(889, 775, "© OpenStreetMap contributors", 15, "#bad1ce")
label(889, 802, "Overture Maps Foundation   •   ODbL", 15, "#bad1ce")
img.resize((1280, 864), Image.Resampling.LANCZOS).save(here / "coverage.png")
print(len(ids), len(cells), kinds)
