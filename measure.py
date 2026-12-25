import study as s
import hashlib, io, json, sys
from concurrent.futures import ThreadPoolExecutor
from scipy.io.wavfile import write
from study import p, root


def measure(job):
    key, text, target = job
    dest = root / (key + ".json")
    if dest.exists():
        return
    f = root / (key + ".wav")
    x = p.load(f)
    row = dict(
        id=key,
        script=text,
        target=target,
        seconds=round(len(x) / 16000, 3),
        sha256=p.digest(f),
        warnings=len(
            json.loads(f.with_suffix(".meta").read_text(encoding="utf8"))["warnings"]
            or []
        ),
    )
    for c in p.CHANNELS:
        a = p.channel(x, c, 9511 + int(key[0]))
        row[c] = p.extract(p.recognize(a))
        if c in ("clean", "noise4"):
            b = io.BytesIO()
            write(b, 16000, a)
            raw = b.getvalue()
            cache = root / (hashlib.sha256(raw).hexdigest() + ".asr")
            if not cache.exists():
                if "--send" not in sys.argv:
                    raise RuntimeError("Missing ASR file")
                result = s.call(
                    20,
                    files={"file": ("audio.wav", raw, "audio/wav")},
                    data={
                        "language_code": "hi-IN",
                        "mode": "transcribe",
                        "model": "saaras:v4",
                    },
                )
                s.save(cache, result["transcript"])
            row["audit_" + c] = p.extract(json.loads(cache.read_text(encoding="utf8")))
    s.save(dest, row)
    print(key, flush=True)


if __name__ == "__main__":
    p.recognizer()
    jobs = list(s.jobs())
    with ThreadPoolExecutor(3) as pool:
        for i in range(0, len(jobs), 3):
            list(pool.map(measure, jobs[i : i + 3]))
    s.save(
        s.Path("results.json"),
        [
            json.loads((root / (k + ".json")).read_text(encoding="utf8"))
            for k, _, _ in jobs
        ],
    )
