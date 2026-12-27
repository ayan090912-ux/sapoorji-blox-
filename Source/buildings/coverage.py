"""Plot the active cells and preview locations on the local OSM-derived game layer."""

from pathlib import Path
import json, csv
from PIL import Image, ImageDraw, ImageFont
from pyproj import Transformer

here = Path(__file__).resolve().parent
data = json.loads((here.parent / "src/newtownData.json").read_text())
roads = json.loads((here.parent / "src/cityExpansion.json").read_text())
cells = list(csv.DictReader((here / "coverage.csv").open()))
active = [c for c in cells if int(c["active"])]
project = Transformer.from_crs(4326, 32645, always_xy=True)
S = 2
img = Image.new("RGB", (S * 1320, S * 858), "#10282b")
d = ImageDraw.Draw(img)


def label(x, y, txt, sz, col="#faf2df", bold=False):
    try:
        f = ImageFont.truetype(
            "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf", S * sz
        )
    except OSError:
        f = ImageFont.load_default(size=S * sz)
    d.text((x * S, y * S), txt, font=f, fill=col)


def pt(e, n):
    return ((24 + (e - 645000) * 0.076) * S, (815 - (n - 2494000) * 0.076) * S)


def game(x, z):
    a, b, c, m = 109185.17, -39264.13, -36506.13, -117419.33
    x -= 634.86
    z -= 556.03
    return pt(
        *project.transform(
            88.51 + (m * x - b * z) / (a * m - b * c),
            22.57 + (a * z - c * x) / (a * m - b * c),
        )
    )


def path(r):
    return [game(x, z) for x, z in zip(r[::2], r[1::2])]


for layer, colour in [
    (data["waters"] + roads["water"], "#225464"),
    (data["parks"] + roads["parks"], "#255145"),
]:
    for ring, *_ in layer:
        if len(ring) >= 6:
            d.polygon(path(ring), fill=colour)
for tier, ring, *_ in data["roads"] + roads["roads"]:
    if tier < 4 and len(ring) >= 4:
        d.line(
            path(ring),
            fill=["#91a09a", "#667976", "#3c5855", "#2d4946"][tier],
            width=max(1, 4 - tier),
        )
highlight = []
for row in active:
    e, n = int(row["E"]), int(row["N"])
    d.rectangle(
        [pt(e, n + 250), pt(e + 250, n)],
        fill="#75e7bf" if int(row["active"]) == 1 else "#24ada1",
        outline="#0c3335",
        width=2,
    )
    if row["sample_sources"]:
        highlight.append((e, n, row["sample_sources"]))
d.rectangle((0, 0, 1320 * S, 84 * S), "#10282b")
d.rectangle((870 * S, 84 * S, 1320 * S, 858 * S), "#183639")
label(30, 18, "New Town    /    Street elevations", 34, bold=True)
label(934, 34, "04     •     BROWSER EDITION", 16, "#87d4be", True)
label(904, 119, "Active coverage", 25, bold=True)
label(
    904,
    165,
    f"{sum(int(r['active']) for r in cells)} building fronts in {len(active)} cells",
    19,
)
label(904, 197, "250 m grid   /   UTM 45N   /   North up", 16, "#b8cec1")
for i, (c, t) in enumerate(
    [
        ("#75e7bf", "One elevation"),
        ("#24ada1", "Multiple elevations"),
        ("#ffb55b", "Editable sample model"),
    ]
):
    y = 260 + i * 39
    d.rectangle((906 * S, S * y, 925 * S, S * (y + 19)), fill=c)
    label(942, y - 2, t, 17)
label(904, 410, "Blender + GLB samples", 22, bold=True)
names = {
    "OSM:w514278915": ("UEM", 1),
    "OSM:r5341867": ("Techno International", 2),
    "OSM:w619517024": ("Horizon Tower 7", 3),
    "OSM:w1336790558": ("Webel IT Park", 4),
    "OSM:w1009069514": ("Rosedale · Tower 3", 5),
}
for e, n, ref in highlight:
    name, i = names[ref]
    x, y = pt(e + 125, n + 125)
    assert 0 < x < 870 * S and 84 * S < y < 858 * S
    d.ellipse(
        (x - 12 * S, y - 12 * S, x + 12 * S, y + 12 * S),
        fill="#ffb55b",
        outline="#122a2f",
        width=3,
    )
    label(x / S - 5, y / S - 10, str(i), 15, "#162f31", True)
    label(906, 426 + i * 39, f"{i}    {name}", 17)
label(905, 701, "Cell ownership uses the building centre.", 15, "#b8cec1")
label(905, 728, "Not a survey or an administrative map.", 15, "#b8cec1")
label(905, 787, "© OpenStreetMap contributors", 15, "#b8cec1")
label(905, 813, "ODbL 1.0    •    27 Dec 2026 snapshot", 15, "#b8cec1")
d.rectangle((30 * S, 790 * S, 106 * S, 795 * S), fill="#ffffff")
label(30, 800, "1 km", 15)
img.resize((1320, 858), Image.Resampling.LANCZOS).save(here / "coverage.png")
print(
    "extent",
    min(int(r["E"]) for r in active),
    max(int(r["E"]) for r in active),
    min(int(r["N"]) for r in active),
    max(int(r["N"]) for r in active),
)
