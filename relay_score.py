"""Recompute the public audit with no dependencies or API access."""

import json
import re
from pathlib import Path


def load(name):
    return json.loads(Path(name + ".json").read_text(encoding="utf8"))


def compare(expected, clip):
    counts = [clip["values"][k] for k in ("saaras", "raw", "finished")]
    agree = None not in counts and len(set(counts)) == 1
    match = not clip["degraded"] and all(
        n == expected["target"] for n in counts + [expected["values"]["translation"]]
    )
    return match, agree


def main():
    rows = load("relay")
    index = {(r["code"], r["target"]): r for r in rows}
    assert len(rows) == len(index) == len({r["sha256"] for r in rows}) == 20
    assert all(
        set(r)
        == set("language code target source texts values degraded sha256".split())
        for r in rows
    )
    assert all(
        set(r["texts"])
        == set(r["values"])
        == set("translation saaras raw finished".split())
        for r in rows
    )
    assert len(set(r["code"] for r in rows)) == 10
    assert all(
        r["target"] in (15, 50) and re.fullmatch("[a-f0-9]{64}", r["sha256"])
        for r in rows
    )
    swapped = [compare(r, index[r["code"], 65 - r["target"]]) for r in rows]
    print("Match on originals", sum(compare(r, r)[0] for r in rows))
    print(
        "Swaps flagged",
        sum(not m for m, _ in swapped),
        "speech agreement on swaps",
        sum(a for _, a in swapped),
    )
    for key in rows[0]["texts"]:
        print(
            key,
            "105B",
            sum(r["values"][key] == r["target"] for r in rows),
            "one decimal token",
            sum(
                [int(x) for x in re.findall(r"\d+", r["texts"][key])] == [r["target"]]
                for r in rows
            ),
        )
    controls = load("reader")
    print(
        "English controls",
        sum(r["read"] == r["expected"] for r in controls),
        "/",
        len(controls),
    )
    print("Degraded", sum(r["degraded"] for r in rows))
    print("Unique text inputs", len({v for r in rows for v in r["texts"].values()}))


if __name__ == "__main__":
    main()
