"""Offline paired evaluation. No API calls or third-party dependencies."""

from itertools import product
from pathlib import Path
import json

pairs = [(7, 60), (15, 50), (20, 30), (12, 22)]
styles = ["plain", "whisper"]
stress = ["noise10", "noise4", "echo", "bursts"]
audit = ["audit_clean", "audit_echo"]


def evaluate(rows):
    index = {(r["frame"], r["style"], r["target"]): r for r in rows}
    assert len(index) == len(rows) == 48
    assert len({r["sha256"] for r in rows}) == 48

    def hit(i, s, p, c):
        return all(index[i, s, n][c] == n for n in p)

    def totals(cs, ss=styles, ps=pairs):
        return [
            sum(hit(i, s, p, c) for s, p, c in product(ss, ps, cs)) for i in range(3)
        ]

    for c in ["clean", "phone"] + stress + audit:
        print(c, totals([c]))
    print("stress", totals(stress))
    for s in styles:
        print(s, totals(stress, [s]))
    deltas = []
    for p in pairs:
        values = totals(stress, ps=[p])
        deltas.append(values[1] - values[0])
        print(p, values)
    wins = losses = 0
    for s, p, c in product(styles, pairs, stress):
        a, b = [hit(i, s, p, c) for i in [0, 1]]
        wins += b and not a
        losses += a and not b
    assert sum(deltas) == wins - losses
    scores = [
        sum(d * t for d, t in zip(deltas, signs))
        for signs in product([-1, 1], repeat=4)
    ]
    print(
        "middle gains",
        wins,
        "losses",
        losses,
        "two-sided sign flip by pair",
        sum(abs(x) >= abs(sum(deltas)) for x in scores) / len(scores),
    )
    return totals(stress)


if __name__ == "__main__":
    evaluate(json.loads(Path("position.json").read_text(encoding="utf8")))
