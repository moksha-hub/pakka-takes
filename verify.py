from score import *

data = json.loads(Path("results.json").read_text(encoding="utf8"))
cases = list(summarize(data))
assert len({r["sha256"] for r in data}) == 64
assert len(cases) == 16
for r in cases:
    for a, b in r["sides"]:
        assert safe(a) or safe(b)
    r["picks"] = [1 - choice(b, a) for a, b in r["sides"]]
print("Reversed", [sum(passed(r, c, 2) for r in cases) for c in channels])
for r in cases:
    r["picks"] = [choice(a, b) for a, b in r["sides"]]
assert [
    sum(passed(r, c, m) for r in cases for c in channels[2:6]) for m in range(3)
] == [47, 56, 51]
assert all(passed(r, c, m) for r in cases for c in channels[6:] for m in range(3))
