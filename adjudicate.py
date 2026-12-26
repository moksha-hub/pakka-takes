"""Join two private listener exports by clip ID. Never treat disagreement as a label."""

import csv, json, sys
from pathlib import Path


def load(file):
    rows = json.loads(Path(file).read_text(encoding="utf8"))
    values = {r["id"]: r["heard"] for r in rows}
    if len(values) != len(rows) or any(
        v is not None and (type(v) != int or not 0 <= v < 10**8)
        for v in values.values()
    ):
        raise ValueError("Duplicate ID or invalid amount")
    return values


def join(folder, a, b):
    left, right = load(a), load(b)
    if a.resolve() == b.resolve():
        raise ValueError("Two separate listener exports required")
    keys = sorted(folder.glob("key-*.json"))
    if not keys:
        raise ValueError("Missing private key files")
    clips = {
        r["id"]: r["source"] for r in json.loads(keys[-1].read_text(encoding="utf8"))
    }
    if not (left.keys() | right.keys()) <= clips.keys():
        raise ValueError("Unknown recording")
    for uid, src in clips.items():
        x, y = left.get(uid), right.get(uid)
        status = (
            "missing"
            if uid not in left or uid not in right
            else "unclear"
            if None in (x, y)
            else "agree"
            if x == y
            else "disagree"
        )
        yield [uid, src, x, y, status, x if status == "agree" else ""]


if __name__ == "__main__":
    folder = Path("private/native-review")
    rows = list(join(folder, Path(sys.argv[1]), Path(sys.argv[2])))
    with (folder / "adjudication.csv").open("w", newline="", encoding="utf8") as out:
        w = csv.writer(out)
        w.writerow(["id", "clip", "first", "second", "status", "agreed_amount"])
        w.writerows(rows)
    print(sum(r[4] == "agree" for r in rows), "agreements among", len(rows), "clips")
