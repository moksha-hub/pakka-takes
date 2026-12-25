import base64
import io
import json
import os
import sys
import threading
import wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import requests


import probe as p

root = Path("private")
root.mkdir(exist_ok=True)
lock = threading.Lock()


def save(path, obj):
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(obj, ensure_ascii=False), encoding="utf8")
    tmp.replace(path)


def call(cost, **kw):
    with lock:
        f = root / "spent"
        spent = sum(map(int, f.read_text().split())) if f.exists() else 0
        if spent + cost > 4800:
            raise Exception("cap")
        with f.open("a") as out:
            print(cost, file=out)
    r = requests.post(
        "https://api.sarvam.ai/"
        + ("text-to-speech" if "json" in kw else "speech-to-text"),
        headers={"api-subscription-key": os.environ["SARVAM_API_KEY"]},
        timeout=100,
        allow_redirects=False,
        **kw,
    )
    if r.status_code != 200:
        print(r.status_code)
        raise Exception("stopped")
    return r.json()


texts = ["{} टिकट बचे हैं!", "बस {} मिनट बाकी हैं!", "आज {} लोग आए!", "हमें {} अंक मिले!"]


def jobs():
    for take in [1, 2]:
        for style in ["plain", "whisper", "shout", "happy"]:
            for i, t in enumerate(texts[:4]):
                for j in [0, 1]:
                    k = (i % 4) * 2 + j
                    yield (
                        f"{i}-{style}-{j}-{take}",
                        ("" if style == "plain" else "<" + style + ">")
                        + t.format(p.WORDS[k]),
                        p.VALUES[k],
                    )


def gen(job):
    key, text, _ = job
    f = root / (key + ".wav")
    if f.exists():
        return
    r = call(
        len(text),
        json=dict(
            model=os.environ["TTS_MODEL"],
            speaker="shubh_hi_ads",
            text=text,
            target_language_code="hi-IN",
            speech_sample_rate=16000,
            output_audio_codec="wav",
        ),
    )
    audio = base64.b64decode(r["audios"][0], validate=True)
    with wave.open(io.BytesIO(audio)) as w:
        assert w.getframerate() == 16000 and w.getnframes() > 3200
    save(f.with_suffix(".meta"), {k: r.get(k) for k in ["warnings", "request_id"]})
    f.write_bytes(audio)
    print(key, len(audio), flush=True)


if __name__ == "__main__" and sys.argv[1:2] == ["gen"] and "--send" in sys.argv:
    tasks = list(jobs())[: int(sys.argv[2])]
    print(len(tasks), sum(len(j[1]) for j in tasks))
    with ThreadPoolExecutor(4) as pool:
        for i in range(0, len(tasks), 4):
            list(pool.map(gen, tasks[i : i + 4]))
