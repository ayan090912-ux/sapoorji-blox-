"""Refresh open data cache; recheck shard and groups for each release."""

from pathlib import Path
import json, urllib.request, urllib.parse, time
import numpy as np
import pyarrow.parquet as pq
from shapely import bounds, from_wkb
from importlib.util import spec_from_file_location, module_from_spec

folder = Path(__file__).resolve().parent
spec = spec_from_file_location("city_reader", folder.parent / "city/capture.py")
reader = module_from_spec(spec)
spec.loader.exec_module(reader)
cache = reader.cache
for q in sorted(folder.glob("*.ql")):
    out = cache / (q.stem + ".json")
    if out.exists():
        continue
    url = "https://overpass-api.de/api/interpreter"
    req = urllib.request.Request(
        url,
        data=urllib.parse.urlencode({"data": q.read_text()}).encode(),
        headers={"User-Agent": reader.agent},
    )
    with urllib.request.urlopen(req, timeout=175, context=reader.ctx) as stream:
        res = json.load(stream)
    if not res.get("elements") or res.get("remark"):
        raise ValueError(res.get("remark", "empty"))
    out.write_text(json.dumps(res))
    print(out, len(res["elements"]), flush=True)
    time.sleep(5)
file = None
for i in [97, 99, 102, 105, 107, 108, 110]:
    out = cache / f"b{i}.parquet"
    if out.exists():
        continue
    if file is None:
        file = pq.ParquetFile(reader.Remote())
    a = file.read_row_group(
        i, columns=["id", "geometry", "height", "num_floors"], use_threads=False
    )
    bb = bounds(from_wkb(a["geometry"].to_pylist()))
    ix = np.flatnonzero(
        (bb[:, 0] >= 88.402)
        & (bb[:, 2] <= 88.543)
        & (bb[:, 1] >= 22.53)
        & (bb[:, 3] <= 22.659)
    )
    pq.write_table(a.take(ix), out)
    print(out, len(ix), flush=True)
