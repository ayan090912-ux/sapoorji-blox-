"""Fetch only the column chunks with intersecting bounding boxes, not a world dump."""

import subprocess, json, io, struct
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import pyarrow.parquet as pq
import shapely as s
import numpy as np

url = "https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/release/2026-12-16.0/theme=buildings/type=building/part-00313-5480ab3d-52e8-52f4-931e-2fd0a58dfd1d-c000.zstd.parquet"
cache = Path("cache/ov")
cache.mkdir(exist_ok=True, parents=True)


def get(r):
    dest = cache / (r + ".bin")
    if not dest.exists():
        subprocess.run(
            [
                "curl",
                "--fail",
                "-sSL",
                "--retry",
                "2",
                "--max-time",
                "160",
                "--range",
                r,
                "-D",
                str(dest) + ".hdr",
                "-o",
                str(dest) + ".part",
                url,
            ],
            check=True,
        )
        h = Path(str(dest) + ".hdr").read_text().lower()
        got = h.split("content-range: bytes ")[-1].split("/")[0]
        if not r.startswith("-") and got != r:
            raise ValueError((r, got))
        Path(str(dest) + ".part").replace(dest)
    return dest.read_bytes()


# Read the footer first; only materialize required byte ranges in a sparse local file.
last = get("-8")
length = int(
    Path(str(cache / "-8.bin") + ".hdr")
    .read_text()
    .lower()
    .split("content-range: bytes ")[-1]
    .split("/")[1]
    .split()[0]
)
assert last[4:] == b"PAR1"
tail = get("-" + str(max(65536, struct.unpack("<I", last[:4])[0] + 8)))
scratch = cache / "sparse.tmp"
with scratch.open("wb") as f:
    f.write(b"PAR1")
    f.seek(length - len(tail))
    f.write(tail)
meta = pq.read_metadata(scratch)
fields = [meta.schema.column(i).path for i in range(meta.num_columns)]
box = [88.402, 22.53, 88.543, 22.659]
groups = []
spans = []
for i in range(meta.num_row_groups):
    group = meta.row_group(i)

    def stats(k):
        return group.column(fields.index("bbox." + k)).statistics

    if (
        stats("xmax").max < box[0]
        or stats("xmin").min > box[2]
        or stats("ymax").max < box[1]
        or stats("ymin").min > box[3]
    ):
        continue
    groups.append(i)
    for field in ("id", "geometry", "height", "num_floors"):
        c = group.column(fields.index(field))
        start = (
            c.dictionary_page_offset if c.has_dictionary_page else c.data_page_offset
        )
        spans.append((start, start + c.total_compressed_size))
print("row groups", groups, "bytes", sum(b - a for a, b in spans), flush=True)
assert 0 < len(groups) <= 22


def piece(pair):
    a, b = pair
    r = get(f"{a}-{b-1}")
    if len(r) != b - a:
        raise ValueError(pair)
    return a, r


with ThreadPoolExecutor(5) as pool, scratch.open("r+b") as f:
    for offset, chunk in pool.map(piece, spans):
        f.seek(offset)
        f.write(chunk)
file = pq.ParquetFile(scratch)
for i in groups:
    table = file.read_row_group(i, columns=["id", "geometry", "height", "num_floors"])
    b = s.bounds(s.from_wkb(table["geometry"].to_pylist()))
    ix = np.flatnonzero(
        (b[:, 0] <= box[2])
        & (b[:, 2] >= box[0])
        & (b[:, 1] <= box[3])
        & (b[:, 3] >= box[1])
    )
    pq.write_table(table.take(ix), cache / f"b{i}.parquet")
    print(i, len(ix), flush=True)
(cache / "groups.json").write_text(json.dumps(groups))
file.close()
scratch.unlink()
