"""Plot coverage from the two game layers in UTM. This is not a basemap download."""

from pathlib import Path
import csv, json, math, sys
from PIL import Image, ImageDraw, ImageFont
from pyproj import Transformer

base = Path(__file__).resolve().parent
data = json.loads((base.parent / "src/cityExpansion.json").read_text())
old = json.loads((base.parent / "src/newtownData.json").read_text())
district = "--district" in sys.argv
if district:
    base = base.parent / "district"
    layer = json.loads((base.parent / "src/districtData.json").read_text())
    data["footprints"] = layer["footprints"]
    data["places"].extend(layer["places"])
r = 2
im = Image.new("RGB", (r * 1450, r * 1020), "#f5f3ee")
d = ImageDraw.Draw(im)


def label(x, y, s, size=18, c="#112a2e", bold=False):
    file = "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"
    try:
        font = ImageFont.truetype(file, r * size)
    except OSError:
        font = ImageFont.load_default(size=r * size)
    d.text((x * r, y * r), s, font=font, fill=c)


project = Transformer.from_crs(4326, 32645, always_xy=True)


def geo(x, z):
    a, b, c, d = 109185.17, -39264.13, -36506.13, -117419.33
    x -= 634.86
    z -= 556.03
    return project.transform(
        88.51 + (d * x - b * z) / (a * d - b * c),
        22.57 + (a * z - c * x) / (a * d - b * c),
    )


bounds = [geo(x, z) for x in [-8600, 2200] for z in [data["north"], 3400]]
xmin = min(x for x, y in bounds)
ymax = max(y for x, y in bounds)
scale = min(
    932 / (max(x for x, y in bounds) - xmin), 818 / (ymax - min(y for x, y in bounds))
)


def pixel(e, n):
    return (r * (43 + (e - xmin) * scale), r * (114 + (ymax - n) * scale))


def pt(x, z):
    return pixel(*geo(x, z))


def path(f):
    return [pt(x, z) for x, z in zip(f[::2], f[1::2])]


d.rectangle((32 * r, 101 * r, 988 * r, 940 * r), fill="#10292c")
d.polygon(
    [
        pt(x, z)
        for x, z in [
            (-8600, 3400),
            (2200, 3400),
            (2200, data["north"]),
            (-8600, data["north"]),
        ]
    ],
    fill="#19383b",
)
for zones, colour in [
    (old["waters"] + data["water"], "#245560"),
    (old["parks"] + data["parks"], "#2b5245"),
]:
    for poly, holes, *_ in zones:
        if len(poly) >= 6:
            d.polygon(path(poly), colour)
for tier, road, *_ in old["roads"] + data["roads"]:
    if tier < 3 and len(road) > 3:
        d.line(
            path(road),
            fill="#426360" if tier > 0 else "#6e8581",
            width=1 if tier else 2,
        )
with open(base / "coverage.csv") as f:
    cells = list(csv.DictReader(f))
for cell in cells:
    _, i, j = cell["utm_tile" if district else "tile_utm45n"].split("_")
    e = 655000 + 250 * int(i)
    n = 2497000 + 250 * int(j)
    d.rectangle([pixel(e, n + 250), pixel(e + 250, n)], outline="#467a70", width=1)
for uid, ref, x, z, ring, *_ in data["footprints"]:
    vertices = [pt(x + a / 2, z + b / 2) for a, b in zip(ring[::2], ring[1::2])]
    d.polygon(vertices, fill="#72e6bc")
for p in sorted(data["places"], key=lambda p: p["group"] == "campus"):
    x, y = pt(p["mx"], p["mz"])
    campus = p["group"] == "campus"
    rad = (5 if campus else 2.4) * r
    d.ellipse(
        (x - rad, y - rad, x + rad, y + rad),
        fill="#ffcb73"
        if campus
        else {"home": "#ff9b7a", "work": "#9fcaff"}.get(p["group"], "#f6f0e1"),
        outline="#0c272d",
        width=2,
    )
for stop, txt, dx, dy in [
    (511546889, "St. Xavier’s University", -225, 40)
    if district
    else (515064892, "The New Town School", -220, 20),
    (514006645, "DPS New Town", -173, 22),
    (514438512, "DPS Megacity", 48, -9),
    (513994267, "Amity", -88, -48),
]:
    obj = next(p for p in data["places"] if p["site"] == stop)
    x, y = pt(obj["mx"], obj["mz"])
    u, v = x + dx * r, y + dy * r
    w = (len(txt) * 9.7 + 17) * r
    d.line((x, y, u + w if dx < 0 else u, v + 15 * r), fill="#ffcb73", width=2)
    d.rounded_rectangle((u, v, u + w, v + 31 * r), radius=4 * r, fill="#112327")
    label(u / r + 8, v / r + 5, txt, 15, "#ffdc97", True)
# Mask road continuations from the upstream game which exceed the viewport.
d.rectangle((988 * r, 0, 1450 * r, 1020 * r), fill="#f5f3ee")
d.rectangle((0, 0, 32 * r, 1020 * r), fill="#f5f3ee")
d.rectangle((0, 0, 1450 * r, 101 * r), fill="#f5f3ee")
label(33, 25, "New Town   /   City expansion", 36, bold=True)
label(
    1030,
    43,
    "BROWSER EDITION     •     BATCH " + ("03" if district else "02"),
    15,
    "#266358",
    True,
)
label(55, 120, "N ↑", 19, "white", True)
d.line((55 * r, 899 * r, (55 + 1000 * scale) * r, 899 * r), "#fff", 4)
label(55, 905, "1 km", 14, "white")
for y, number, caption in [
    (112, len(data["footprints"]), "additional building footprints"),
    (238, len(cells), "250 m cells with new massing"),
    (
        364,
        len(data["places"]),
        "game stops, including 34 campuses"
        if district
        else "game stops, including 29 campuses",
    ),
]:
    label(1030, y, format(number, ","), 50, "#1b6053", True)
    label(1031, y + 66, caption, 18)
for i, (col, key) in enumerate(
    [
        ("#72e6bc", "New footprints"),
        ("#ffcb73", "Education"),
        ("#f6f0e1", "Other destinations"),
        ("#467a70", "Indexed tile"),
        *([("#ff9b7a", "Homes"), ("#9fcaff", "Offices")] if district else []),
    ]
):
    y = 510 + (34 if district else 45) * i
    d.rounded_rectangle(
        (1030 * r, y * r, 1056 * r, (y + 26) * r),
        radius=6,
        fill=col,
        outline="#1b6053",
        width=2,
    )
    label(1073, y + 1, key, 18)
for i, t in enumerate(
    [
        "Scope, not completeness",
        "The rotated edge is the game extent,",
        "not a municipal boundary. The map",
        "shows this batch over existing roads.",
        "Cells are indexed by building centre;",
        "they are not surveyed or certified.",
    ]
):
    label(1030, 728 + 31 * i, t, 18 if not i else 17, "#152e31", not i)
d.rectangle((0, 944 * r, 1450 * r, 1020 * r), fill="#f5f3ee")
label(
    33,
    965,
    "© OpenStreetMap contributors · Overture Maps Foundation · ODbL 1.0     /     EPSG:32645 · game-derived positions",
    16,
    "#345653",
)
im.resize((1450, 1020), Image.Resampling.LANCZOS).save(base / "coverage.png")
