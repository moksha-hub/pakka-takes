import json
from pathlib import Path

channels = [
    "clean",
    "phone",
    "noise10",
    "noise4",
    "echo",
    "bursts",
    "audit_clean",
    "audit_noise4",
]


def safe(x):
    return x["clean"] == x["phone"] == x["target"]


def choice(a, b):
    if safe(a):
        return 0
    if safe(b):
        return 1
    return 0


def summarize(rows):
    lookup = {r["id"]: r for r in rows}
    assert len(lookup) == len(rows) == 64
    for style in ["plain", "whisper", "shout", "happy"]:
        for i in range(4):
            sides = [
                [lookup[f"{i}-{style}-{j}-{take}"] for take in [1, 2]] for j in range(2)
            ]
            for a, b in sides:
                assert a["target"] == b["target"] and a["script"] == b["script"]
            yield dict(
                style=style,
                i=i,
                sides=sides,
                picks=[choice(*s) for s in sides],
                review=[not any(map(safe, s)) for s in sides],
            )


def passed(r, c, method):
    return all(
        s[j][c] == s[0]["target"]
        for s, j in zip(r["sides"], r["picks"] if method == 2 else [method] * 2)
    )


if __name__ == "__main__":
    rows = json.loads(Path("results.json").read_text(encoding="utf8"))
    cases = list(summarize(rows))
    print(
        "Unique files",
        len(set(r["sha256"] for r in rows)),
        "Warnings",
        sum(r["warnings"] for r in rows),
    )
    print(
        "Switches",
        sum(sum(r["picks"]) for r in cases),
        "Review",
        sum(sum(r["review"]) for r in cases),
    )
    for c in channels:
        print(
            c,
            *[sum(passed(r, c, m) for r in cases) for m in range(3)],
            "wins/losses",
            *[
                sum(passed(r, c, m) and not passed(r, c, 2 - m) for r in cases)
                for m in [2, 0]
            ],
        )
    for r in cases:
        print(
            r["style"],
            r["i"],
            r["picks"],
            *[sum(passed(r, c, m) for c in channels[2:6]) for m in range(3)],
            *[sum(passed(r, c, m) for c in channels[6:]) for m in range(3)],
        )
