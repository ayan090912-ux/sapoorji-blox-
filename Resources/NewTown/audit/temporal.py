"""Locate 2023 Open Buildings rasters from public zone manifests; inspect headers and coverage."""

import json, subprocess
from pathlib import Path

cache = Path("cache")
bucket = "https://storage.googleapis.com/open-buildings-temporal-data/v1"
found = []
for m in ["39", "3b"]:
    loc = cache / f"google-{m}.json"
    if not loc.exists():
        subprocess.run(
            [
                "curl",
                "-fsSL",
                bucket + f"/manifests/{m}_EPSG_32645_2023_06_30.json",
                "-o",
                str(loc),
            ],
            check=True,
        )
    manifest = json.loads(loc.read_text())
    for group in manifest["tilesets"]:
        for row in group["sources"]:
            a = row["affineTransform"]
            x = a["translateX"]
            y = a["translateY"]
            w = row["dimensions"]["width"] * a["scaleX"]
            h = row["dimensions"]["height"] * a["scaleY"]
            if x < 660000 and x + w > 644000 and y > 2492500 and y + h < 2507000:
                u = (
                    manifest["uriPrefix"].replace(
                        "gs://open-buildings-temporal-data/v1", bucket
                    )
                    + row["uris"][0]
                )
                found.append(
                    dict(url=u, extent_utm=[x, y + h, x + w, y], pixel_m=a["scaleX"])
                )
(cache / "temporal_tiles.json").write_text(json.dumps(found, indent=2) + "\n")
# A few ranges per image, only the 4 m overview and only height and presence.
import numpy as np, tifffile, math
from concurrent.futures import ThreadPoolExecutor


def piece(url, a, b, file):
    if not file.exists():
        tmp = file.with_suffix(".partial")
        subprocess.run(
            [
                "curl",
                "-fsSL",
                "--retry",
                "2",
                "--range",
                f"{a}-{b-1}",
                url,
                "--max-time",
                "185",
                "-o",
                str(tmp),
            ],
            check=True,
        )
        assert tmp.stat().st_size == b - a
        tmp.replace(file)
    assert file.stat().st_size == b - a
    return file.read_bytes()


def read(arg):
    i, src = arg
    out = cache / f"temporal{i}.npz"
    if out.exists():
        return
    url = src["url"]
    piece(url, 0, 131072, cache / f"gt{i}")
    with tifffile.TiffFile(cache / f"gt{i}") as t:
        assert "building_height" in t.pages[0].tags[42112].value
        page = next(p for p in t.pages if p.shape == (3, 3125, 3125))
        assert page.nodata == -99 and page.tilewidth == 512 and page.tilelength == 512
        off, ln = page.dataoffsets, page.databytecounts
        arrays = []
        for band in (1, 2):
            image = np.full((3125, 3125), -99, np.float32)
            first = band * 49
            raw = piece(
                url,
                off[first],
                off[first + 48] + ln[first + 48],
                cache / f"gt{i}-{band}.bin",
            )
            for j in range(first, first + 49):
                start = off[j] - off[first]
                a, pos, _ = page.decode(raw[start : start + ln[j]], j)
                y, x = pos[2:4]
                image[y : y + 512, x : x + 512] = a[0, : 3125 - y, : 3125 - x, 0]
            arrays.append(image)
        assert arrays[0].max() <= 101 and arrays[1].max() <= 1.01
        np.savez_compressed(out, height=arrays[0], presence=arrays[1])
        print(i, "valid pixels", int((arrays[0] >= 0).sum()), flush=True)


with ThreadPoolExecutor(4) as pool:
    list(pool.map(read, enumerate(found)))
