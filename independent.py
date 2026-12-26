"""Offline second transcription. Run from repo root, with local consented/synthetic files."""

import json
from pathlib import Path
import probe as p

p.MODELS = Path("private/independent")


def read(path):
    return json.loads(Path(path).read_text(encoding="utf-8-sig"))


def transcribe(path):
    key = p.digest(path)
    dest = p.MODELS / (key + ".txt")
    if not dest.exists():
        text = p.recognize(p.channel(p.load(path), "clean", 0))
        dest.write_text(text, encoding="utf8")
    return dict(sha256=key, text=dest.read_text(encoding="utf8"))


def main():
    for file, sha in [
        (
            "model.int8.onnx",
            "b226ce7e4ea35b0dd66991964bd00e011b6b14b0fcdf4f7d1cccd777781c94dc",
        ),
        (
            "tokens.txt",
            "ee60967630213f31951817ac8b402b92ec18cce80718a24a49b388e56672dfb2",
        ),
    ]:
        if p.digest(p.MODELS / file) != sha:
            raise ValueError("Check " + file)
    rows = []
    for r in read("check/amount.json"):
        out = transcribe(Path("private/amount") / (r["id"] + ".wav"))
        if out["sha256"] != r["sha256"]:
            raise ValueError("Recording mismatch")
        rows.append(dict(id=r["id"], group="reminder", **out))
    for folder, pattern in [("stress", "*kn-IN*.wav"), ("kn-voices", "*.wav")]:
        for path in sorted(Path("private", folder).glob(pattern)):
            rows.append(dict(id=path.stem, group=folder, **transcribe(path)))
    Path("check/independent.json").write_text(
        json.dumps(rows, ensure_ascii=False, indent=2), encoding="utf8"
    )


if __name__ == "__main__":
    main()
