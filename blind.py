"""Make a private, randomized Kannada listening session. No API calls."""

import base64, json, secrets, hashlib, random
from pathlib import Path


def build():
    root = Path("private")
    blind = root / "native-review"
    blind.mkdir(exist_ok=True)
    tasks = []
    for pattern in [
        "stress/*_c0_kn-IN*.wav",
        "stress/*_c1_kn-IN*.wav",
        "amount/*.wav",
        "kn-voices/*.wav",
    ]:
        tasks.extend(root.glob(pattern))
    assert len(tasks) == 70
    seed = secrets.token_hex(8)
    random.Random(seed).shuffle(tasks)
    key = []
    clips = []
    for file in tasks:
        data = file.read_bytes()
        uid = hashlib.sha256(data).hexdigest()[:16]
        key.append(dict(id=uid, source=str(file.relative_to(root))))
        clips.append(dict(id=uid, wav=base64.b64encode(data).decode()))
    out = blind / ("listen-" + seed + ".html")
    out.write_text(
        Path("check/blind.template")
        .read_text(encoding="utf-8-sig")
        .replace("/*DATA*/", json.dumps(clips)),
        encoding="utf8",
    )
    (blind / ("key-" + seed + ".json")).write_text(
        json.dumps(key, indent=2), encoding="utf8"
    )
    print(out)


if __name__ == "__main__":
    build()
