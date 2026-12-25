"""Cross the same eight Hindi quantities with three announcement phrasings."""

import io
import json
import sys
import hashlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from scipy.io.wavfile import write
import study as s
import probe as p

FRAMES = ["{} टिकट आज बचे हैं।", "आज {} टिकट बचे हैं।", "आज बचे टिकटों की संख्या है {}।"]
ROOT = Path("private/position")


def plan():
    for i, template in enumerate(FRAMES):
        for style, prefix in [("plain", ""), ("whisper", "<whisper>")]:
            for n, word in zip(p.VALUES, p.WORDS):
                yield f"{i}-{style}-{n}", prefix + template.format(word), n


def recognize(a):
    b = io.BytesIO()
    write(b, 16000, a)
    raw = b.getvalue()
    cache = ROOT / (hashlib.sha256(raw).hexdigest() + ".asr")
    if not cache.exists():
        if "--send" not in sys.argv:
            raise RuntimeError("Missing cached transcript")
        data = s.call(
            20,
            files={"file": ("sample.wav", raw, "audio/wav")},
            data={"language_code": "hi-IN", "mode": "transcribe", "model": "saaras:v4"},
        )
        s.save(cache, data["transcript"])
    return p.extract(json.loads(cache.read_text(encoding="utf8")))


def run(job):
    key, text, target = job
    where, style, _ = key.split("-")
    f = ROOT / (key + ".wav")
    if not f.exists():
        if "--send" not in sys.argv:
            raise RuntimeError("Missing cached recording")
        s.gen(job)
    x = p.load(f)
    row = dict(
        id=key,
        frame=int(where),
        style=style,
        target=target,
        script=text,
        sha256=p.digest(f),
        seconds=round(len(x) / 16000, 3),
    )
    for c in p.CHANNELS:
        a = p.channel(x, c, 21851)
        row[c] = p.extract(p.recognize(a))
        if c in ("clean", "echo"):
            row["audit_" + c] = recognize(a)
    s.save(ROOT / (key + ".json"), row)
    print("measured", key, flush=True)
    return row


if __name__ == "__main__":
    ROOT.mkdir(exist_ok=True, parents=True)
    s.root = ROOT
    jobs = list(plan())
    assert len(jobs) == 48
    print("characters", sum(len(j[1]) for j in jobs))
    p.recognizer()
    rows = []
    with ThreadPoolExecutor(3) as pool:
        for i in range(0, len(jobs), 3):
            rows.extend(pool.map(run, jobs[i : i + 3]))
    s.save(Path("position.json"), rows)
