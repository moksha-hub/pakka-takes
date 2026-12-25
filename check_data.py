import json
from pathlib import Path
from position_score import evaluate
from score import summarize, passed, channels


def test_order():
    rows = json.loads(Path("results.json").read_text(encoding="utf8"))
    cases = list(summarize(rows))
    assert [
        sum(passed(r, c, m) for r in cases for c in channels[2:6]) for m in range(3)
    ] == [47, 56, 51]


def test_position():
    rows = json.loads(Path("position.json").read_text(encoding="utf8"))
    assert len(rows) == 48
    assert all(
        set(r)
        == set(
            "id frame style target script sha256 seconds clean phone noise10 noise4 echo bursts audit_clean audit_echo".split()
        )
        for r in rows
    )
    assert all(
        len(r["sha256"]) == 64
        and r["style"] in ["plain", "whisper"]
        and r["frame"] in range(3)
        for r in rows
    )
    assert evaluate(rows) == [19, 26, 28]


if __name__ == "__main__":
    test_order()
    test_position()
