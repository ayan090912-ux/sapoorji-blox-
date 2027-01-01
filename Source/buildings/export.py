"""Build centre-owned street layers one tile at a time. See README for CLI."""

import sys, subprocess, csv, json, argparse, math
from pathlib import Path
from collections import defaultdict
from pyproj import Transformer
from shapely import constrained_delaunay_triangles, orient_polygons
from shapely.geometry import Polygon

here = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("out", type=Path)
parser.add_argument("--blender", default="blender")
parser.add_argument(
    "--all",
    action="store_true",
    help="export all active elevations instead of the five sample tiles",
)
parser.add_argument("--tile", help="restrict --all to one cell, e.g. T_-7_-5")
parser.add_argument("--index-only", action="store_true")
parser.add_argument(
    "--campuses",
    action="store_true",
    help="Export batch 05 campus exteriors rather than batch 04",
)
parser.add_argument("--boulevard", action="store_true", help="Export the 11 batch 06 exteriors")
parser.add_argument(
    "--extra-id",
    type=int,
    action="append",
    default=[],
    help="Include a selected near-street model in a batch 05 export",
)
a = parser.parse_args()
if a.boulevard and (a.campuses or a.all or a.extra_id):
    parser.error("--boulevard is a separate selection")
if a.campuses and a.all:
    parser.error(
        "--all is only for batch 04. Add specific --extra-id values to --campuses."
    )
if a.extra_id and not a.campuses:
    parser.error("--extra-id requires --campuses")
a.out.mkdir(parents=True, exist_ok=True)
project = Transformer.from_crs(4326, 32645, always_xy=True)


def utm(x, z):
    a, b, c, d = 109185.17, -39264.13, -36506.13, -117419.33
    x -= 634.86
    z -= 556.03
    return project.transform(
        88.51 + (d * x - b * z) / (a * d - b * c),
        22.57 + (a * z - c * x) / (a * d - b * c),
    )


def centre(x, z):
    x, y = utm(x, z)
    i, j = math.floor((x - 655000) / 250), math.floor((y - 2497000) / 250)
    return f"T_{i}_{j}", 655000 + i * 250, 2497000 + j * 250


def shell(b):
    x, z = b["x"], b["z"]
    name, e, n = centre(x, z)

    def local(x, z):
        u, v = utm(x, z)
        return (u - e, v - n)

    def ring(r):
        return [local(x + j / 2, z + k / 2) for j, k in zip(r[::2], r[1::2])]

    poly = orient_polygons(Polygon(ring(b["poly"]), [ring(h) for h in b["holes"]]))
    if not poly.is_valid:
        raise ValueError((name, b["ref"], "Invalid footprint"))
    item = dict(
        source=b["ref"],
        source_date=b["date"],
        confidence="real-mapped",
        height=b["height"],
        height_confidence=b["height_confidence"],
        floors=b["floors"],
        levels_mapped=b["mapped"],
        loops=[list(l.coords)[:-1] for l in (poly.exterior, *poly.interiors)],
        caps=[
            list(t.exterior.coords)[:3]
            for t in constrained_delaunay_triangles(poly).geoms
        ],
    )
    # Three.js matrices are in global game coordinates. Use one Jacobian
    # per cell for instanced details; shell corners use the full inverse.
    o = local(x, z)
    dx = [v - u for u, v in zip(o, local(x + 1, z))]
    dz = [v - u for u, v in zip(o, local(x, z + 1))]
    transform = [[o[k] - x * dx[k] - z * dz[k] for k in range(2)], dx, dz]
    return item, transform


cmd = ["node", str(here / "extract.mjs")] + (["--all"] if a.all or a.tile else [])
if a.boulevard:
    cmd = ["node", str(here / "extract.mjs"), "--boulevard"]
if a.campuses:
    cmd = ["node", str(here.parent / "campuses/extract.mjs"), *map(str, a.extra_id)]
groups = defaultdict(list)
with subprocess.Popen(cmd, stdout=subprocess.PIPE, text=True) as p:
    for line in p.stdout:
        b = json.loads(line)
        name, e, n = centre(b["x"], b["z"])
        groups[(name, e, n)].append(b)
    if p.wait():
        sys.exit("Cannot load the game elevations")
missing = set(a.extra_id) - {r["id"] for rows in groups.values() for r in rows}
if missing:
    sys.exit(f"Unknown detail IDs: {sorted(missing)}")
with open(a.out / "coverage.csv", "w", newline="") as f:
    w = csv.writer(f, lineterminator="\n")
    w.writerow(
        [
            "cell",
            "E",
            "N",
            "matched",
            "active",
            "hero_exclusions",
            "short_walls",
            "sample_sources",
        ]
    )
    for (name, e, n), rows in sorted(groups.items()):
        w.writerow(
            [
                name,
                e,
                n,
                len(rows),
                sum(r["active"] for r in rows),
                sum(r["covered"] for r in rows),
                sum(not r["active"] and not r["covered"] for r in rows),
                ";".join(r["ref"] for r in rows if r["preview"]),
            ]
        )
if a.index_only:
    sys.exit(0)
if a.tile and not any(
    k[0] == a.tile and any(r["active"] for r in v) for k, v in groups.items()
):
    sys.exit("No active facade in requested tile")
for (name, e, n), rows in sorted(groups.items()):
    if a.tile and a.tile != name:
        continue
    selected = [b for b in rows if "batches" in b]
    if not selected:
        continue
    tile = dict(
        tile=name,
        e=e,
        n=n,
        items=[],
        grounds=[],
        study=[],
        study_label="Street elevations · provisional",
    )
    for b in selected:
        item, transform = shell(b)
        tile["items"].append(item)
        tile.setdefault("transform", transform)
        tile["study"] += b["batches"]
    path = a.out / (name + ".json")
    path.write_text(json.dumps(tile, separators=(",", ":")))
    subprocess.run(
        [
            a.blender,
            "-b",
            "-t",
            "2",
            "--factory-startup",
            "--python-exit-code",
            "1",
            "-P",
            str(here.parent / "city/massing.py"),
            "--",
            str(path.resolve()),
        ],
        check=True,
    )
