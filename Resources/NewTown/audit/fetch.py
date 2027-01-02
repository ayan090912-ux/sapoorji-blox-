"""Fetch public, version-checked inputs to an untracked cache. No third-party code execution."""

import hashlib, json, tarfile, subprocess, csv, struct
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import sys

here = Path(__file__).resolve().parent
C = Path("cache")
C.mkdir(exist_ok=True)
R = Path("report")
R.mkdir(exist_ok=True)


def load(f):
    return json.loads((here / f).read_text())


game = load("game-lock.json")


def retrieve(p, u, sha, git=False):
    p.parent.mkdir(parents=True, exist_ok=True)
    fresh = not p.exists()
    f = p.with_name(p.name + ".part") if fresh else p
    if fresh:
        subprocess.run(
            [
                "curl",
                "--proto",
                "=https",
                "--proto-redir",
                "=https",
                "--retry",
                "2",
                "--max-time",
                "1200",
                "-fsSL",
                u,
                "-o",
                str(f),
            ],
            check=True,
        )
    if git:
        data = f.read_bytes()
        got = hashlib.sha1(
            b"blob " + str(len(data)).encode() + b"\0" + data
        ).hexdigest()
    else:
        with f.open("rb") as h:
            got = hashlib.file_digest(h, "sha256").hexdigest()
    if got != sha:
        raise ValueError(
            f"Snapshot mismatch {p}; restore the pinned copy. Do not silently accept a new release."
        )
    if fresh:
        f.replace(p)


def getgame(k):
    retrieve(
        C / "game" / k,
        "https://raw.githubusercontent.com/"
        + game["repo"]
        + "/"
        + game["sha"]
        + "/"
        + k,
        game["files"][k],
        True,
    )


def getinput(item):
    key, src = item
    retrieve(C / key, src["url"], src["sha256"])
    if key not in ("k", "m", "data"):
        return
    dest = C / (key + "src")
    with tarfile.open(C / key) as t:
        for entry in t:
            if not entry.isfile():
                continue
            path = Path(entry.name)
            assert ".." not in path.parts and not path.is_absolute()
            if key != "data":
                path = Path(*path.parts[1:])
            if key == "k" and not (
                str(path).startswith(("public/", "src/", "tools/"))
                or path.name in ["README.md", "LICENSE", "package.json"]
            ):
                continue
            if key == "m" and not (
                str(path).startswith("tools/") or path.name in ["README.md", "LICENSE"]
            ):
                continue
            f = dest / path
            f.parent.mkdir(parents=True, exist_ok=True)
            f.write_bytes(t.extractfile(entry).read())


with ThreadPoolExecutor(5) as pool:
    list(pool.map(getinput, load("inputs.json").items()))
    list(pool.map(getgame, game["files"]))
rows = []
for f, (sha, size) in load("archived.json").items():
    p = C / "game" / f
    entry = [f, size, sha, "index only", "", "", "", ""]
    if f.endswith(".glb"):
        b = p.read_bytes()
        magic, v, n, count, tag = struct.unpack_from("<4sIII4s", b)
        assert magic == b"glTF" and n == len(b) == size and v == 2 and tag == b"JSON"
        d = json.loads(b[20 : 20 + count])
        entry[3:] = ["GLB container checked"] + [
            len(d.get(k, [])) for k in ["meshes", "nodes", "materials", "images"]
        ]
    rows.append(entry)
with (R / "game-assets.csv").open("w", newline="") as fp:
    w = csv.writer(fp, lineterminator="\n")
    w.writerow("path bytes git_blob inspected meshes nodes materials images".split())
    w.writerows(rows)
print(
    "Pinned project inputs:",
    len(game["files"]),
    "GLB containers:",
    sum(r[0].endswith(".glb") for r in rows),
)
