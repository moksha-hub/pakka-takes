"""Small separate English control set for the number reader, not TTS performance."""

import json
from pathlib import Path
import relay

cases = [
    ("Only fifteen tickets remain.", 15),
    ("There are fifty tickets left.", 50),
    ("No tickets are left.", 0),
    ("Tickets are still available.", None),
    ("Only 15 to 50 tickets remain.", None),
    ("15 people are waiting. Tickets are available.", None),
    ("Only 15 tickets are left. Only 50 tickets are left.", None),
    ("Only 50 tickets are left for ₹15 each.", 50),
]
if __name__ == "__main__":
    relay.cache = Path("private/controls")
    relay.cache.mkdir(parents=True, exist_ok=True)
    rows = [
        dict(text=text, expected=expected, read=relay.number(text))
        for text, expected in cases
    ]
    Path("reader.json").write_text(
        json.dumps(rows, ensure_ascii=False, indent=2), encoding="utf8"
    )
    print([r["read"] for r in rows])
