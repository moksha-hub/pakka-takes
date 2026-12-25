"""Trace ticket quantities across five Sarvam APIs. All network calls require --send."""

from pathlib import Path
import base64, hashlib, io, json, os, re, sys, wave
import requests

languages = dict(
    hi="Hindi",
    te="Telugu",
    ta="Tamil",
    kn="Kannada",
    ml="Malayalam",
    bn="Bengali",
    mr="Marathi",
    gu="Gujarati",
    pa="Punjabi",
    od="Odia",
)
cache = Path("private/relay")


def api(endpoint, body=None, audio=None):
    raw = audio or b""
    key = hashlib.sha256(
        endpoint.encode() + json.dumps(body, sort_keys=True).encode() + raw
    ).hexdigest()
    dst = cache / (key + ".json")
    if not dst.exists():
        if "--send" not in sys.argv:
            raise RuntimeError("Missing cache, no requests sent")
        log = cache / "calls"
        if log.exists() and len(log.read_text().splitlines()) >= 166:
            raise RuntimeError("Request cap")
        with log.open("a") as f:
            print(endpoint, file=f)
        kw = (
            dict(files={"file": ("clip.wav", raw, "audio/wav")}, data=body)
            if audio
            else dict(json=body)
        )
        r = requests.post(
            "https://api.sarvam.ai/" + endpoint,
            headers={"api-subscription-key": os.environ["SARVAM_API_KEY"]},
            timeout=100,
            allow_redirects=False,
            **kw,
        )
        if r.status_code != 200:
            raise RuntimeError(f"{endpoint} HTTP {r.status_code}")
        tmp = dst.with_suffix(".tmp")
        tmp.write_bytes(r.content)
        tmp.replace(dst)
    return json.loads(dst.read_bytes())


def number(text):
    answer = api(
        "v1/chat/completions",
        dict(
            model="sarvam-105b",
            temperature=0,
            reasoning_effort=None,
            max_tokens=24,
            messages=[
                dict(
                    role="system",
                    content="Read the single explicit ticket count in this sentence. Convert number words to decimal digits. Output only the integer with ASCII digits. If missing, ambiguous, or multiple quantities, return null. Never infer a missing count.",
                ),
                dict(role="user", content=text),
            ],
        ),
    )["choices"][0]["message"]["content"]
    return (
        int(answer.strip())
        if answer and re.fullmatch("[0-9]{1,6}", answer.strip())
        else None
    )


def run(code, n):
    lang = code + "-IN"
    source = f"Only {n} tickets are left."
    text = api(
        "translate",
        dict(
            input=source,
            source_language_code="en-IN",
            target_language_code=lang,
            model="sarvam-translate:v1",
        ),
    )["translated_text"]
    if not 1 <= len(text) <= 100:
        raise ValueError("Unexpected translation length")
    result = api(
        "text-to-speech",
        dict(
            model=os.environ["TTS_MODEL"],
            speaker="shubh_hi_ads",
            text=text,
            target_language_code=lang,
            speech_sample_rate=16000,
            output_audio_codec="wav",
        ),
    )
    wav = base64.b64decode(result["audios"][0], validate=True)
    with wave.open(io.BytesIO(wav)) as w:
        assert w.getframerate() == 16000 and 3200 < w.getnframes() < 240000
    asr = api(
        "speech-to-text",
        dict(language_code=lang, model="saaras:v4", mode="transcribe"),
        wav,
    )["transcript"]
    d = api("v2/dictate", dict(language_code="or-IN" if code == "od" else lang), wav)
    texts = dict(translation=text, saaras=asr, raw=d["transcript"], finished=d["text"])
    values = {k: number(v) if v.strip() else None for k, v in texts.items()}
    row = dict(
        language=languages[code],
        code=code,
        target=n,
        source=source,
        texts=texts,
        values=values,
        degraded=bool(d.get("degraded")),
        sha256=hashlib.sha256(wav).hexdigest(),
    )
    (cache / f"{code}-{n}.row").write_text(
        json.dumps(row, ensure_ascii=False), encoding="utf8"
    )
    print(code, n, values, row["degraded"], flush=True)
    return row


if __name__ == "__main__":
    cache.mkdir(parents=True, exist_ok=True)
    if "--smoke" in sys.argv:
        run("hi", 15)
    else:
        rows = [run(code, n) for code in languages for n in (15, 50)]
        Path("relay.json").write_text(
            json.dumps(rows, ensure_ascii=False, indent=2), encoding="utf8"
        )

