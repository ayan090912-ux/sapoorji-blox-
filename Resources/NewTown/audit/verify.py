"""Independent sanity checks for the pinned, default report. Not a field validation."""

import csv, json, gzip, hashlib
from pathlib import Path
import shapely as s
from collections import Counter

D = Path("report")


def read(name):
    return json.loads((D / name).read_text())


def tab(name):
    return list(csv.DictReader((D / name).open()))


def features(name):
    return json.loads(gzip.decompress((D / name).read_bytes()))["features"]


a = read("coverage.json")
p = a["Priority union"]
assert len(a) == 15 and len(tab("coverage.csv")) == 15
for k, v in a.items():
    assert v["game_iou60"] + v["game_disjoint_2m"] <= v["osm_buildings"]
    assert v["road_segments"] >= v["road_not_near_game"]
    assert v["named_pois"] >= v["not_in_place_index"]
    assert v["osm_tree_nodes"] >= v["no_game_tree_3m"]
assert p["osm_buildings"] == 525 == len(tab("buildings.csv"))
assert p["outer_buildings"] == p["outer_iou60_osm"] == 249
assert p["mohanagar"] == 0 and p["osm_metric_height"] == 0
assert (
    len(set(r["outer_tile_and_row"] for r in tab("kolkata-joins.csv")))
    == p["outer_buildings"]
)
assert all(r["decision"] == "reject-duplicate" for r in tab("kolkata-joins.csv"))
assert len(tab("gaps.csv")) == read("checks.json")["gaps"]
assert (
    len(
        [k for k in tab("game-assets.csv") if k["inspected"] == "GLB container checked"]
    )
    == 27
)
cand = features("review-only.geojson.gz")
assert (
    len(cand)
    == len({f["properties"]["key"] for f in cand})
    == p["game_disjoint_2m"] + p["overture_isolated20m2"]
)
assert all(s.geometry.shape(f["geometry"]).is_valid for f in cand)
assert all(f["properties"]["action"] == "review only" for f in cand)
assert not any(
    f["properties"]["service_confirmed"] for f in features("metro-reference.geojson.gz")
)
assert len(list(Path("cache/ov").glob("*.parquet"))) == 11
assert len(list(Path("cache").glob("temporal*.npz"))) == 6
print(
    "PASS: 13 priority zones,",
    len(cand),
    "distinct review IDs, gap totals, 27 model containers, duplicate and service guards.",
)
