"""Turn a printed notice into announcements for the checker, using Sarvam Document AI.

    python check/notice.py notice.pdf --send

Document AI does not accept calls from web pages, so this step runs on your computer.
It reads SARVAM_API_KEY from the environment and spends credits only with --send.
"""
import argparse
import json
import os
import re
import sys
import time
from pathlib import Path
from urllib.parse import urlencode

import requests

API = "https://api.sarvam.ai/doc-ai/v1/job/"
CHECKER = "https://moksha-hub.github.io/pakka-takes/check/"
TYPES = {".pdf": "application/pdf", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg"}
MAX_BYTES = 20 * 1024 * 1024
MAX_CHARS = 200
MAX_POLLS = 60
POLL_SECONDS = 3
SCHEMA = {
    "type": "object",
    "properties": {
        "announcements": {
            "type": "array",
            "items": {"type": "string"},
            "description": "One short English announcement for each fact in the document that states a "
            "number a customer needs, such as a price, count, date or time. Copy digits exactly.",
        }
    },
}


def call(session, method, path, key, **kwargs):
    reply = session.request(
        method, API + path, headers={"api-subscription-key": key},
        timeout=60, allow_redirects=False, **kwargs,
    )
    if reply.status_code not in (200, 201):
        raise RuntimeError(f"Sarvam Document AI returned HTTP {reply.status_code}.")
    return reply.json()


def submit(path, key, session, language):
    if path.suffix.lower() not in TYPES:
        raise ValueError("Use a PDF, PNG or JPEG file.")
    if not path.is_file():
        raise ValueError(f"File not found: {path}")
    if path.stat().st_size > MAX_BYTES:
        raise ValueError("Use a file under 20 MB.")
    with path.open("rb") as handle:
        return call(
            session, "POST", "extract", key,
            files={"file": (path.name, handle.read(), TYPES[path.suffix.lower()])},
            data={"schema": json.dumps(SCHEMA), "language": language},
        )["job_id"]


def wait_for(job, key, session, wait):
    for _ in range(MAX_POLLS):
        status = call(session, "GET", f"{job}/status", key)["status"]
        if status in ("completed", "partially_completed"):
            return
        if status in ("failed", "rejected"):
            raise RuntimeError(f"Document AI job {status}.")
        wait(POLL_SECONDS)
    raise RuntimeError("Timed out waiting for Document AI.")


def checkable(items):
    """Keep unique lines the checker accepts: short and containing a digit."""
    lines = (item.strip() for item in items if isinstance(item, str))
    return list(dict.fromkeys(x for x in lines if len(x) <= MAX_CHARS and re.search(r"\d", x)))


def read_notice(path, key, session=None, language="en-IN", wait=time.sleep):
    session = session or requests.Session()
    job = submit(Path(path), key, session, language)
    wait_for(job, key, session, wait)
    result = call(session, "GET", f"{job}/results", key).get("result") or {}
    return checkable(result.get("announcements") or [])


def checker_link(text):
    return f"{CHECKER}?{urlencode({'text': text})}"


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("file", type=Path)
    parser.add_argument("--language", default="en-IN", help="language of the document")
    parser.add_argument("--send", action="store_true", help="call the API and spend credits")
    args = parser.parse_args(argv)
    key = os.environ.get("SARVAM_API_KEY", "")
    if not args.send or not key:
        print("Set SARVAM_API_KEY and add --send. Nothing was sent.", file=sys.stderr)
        return 2
    try:
        lines = read_notice(args.file, key, language=args.language)
    except (ValueError, RuntimeError, requests.RequestException) as error:
        print(f"Could not read the notice: {error}", file=sys.stderr)
        return 1
    if not lines:
        print("No announcements with numbers were found.")
    for line in lines:
        print(f"{line}\n  {checker_link(line)}")
    if lines:
        print("Compare each line with the document before you use it.")
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
