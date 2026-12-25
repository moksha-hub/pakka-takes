"""Browser checks for the announcement checker. Sarvam responses are simulated.

Run from the project root: python check/tests/e2e.py
"""
import base64
import functools
import io
import json
import threading
import wave
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]


class Quiet(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}

    def log_message(self, *args):
        pass


def silent_wav():
    out = io.BytesIO()
    with wave.open(out, "wb") as clip:
        clip.setparams((1, 2, 16000, 0, "NONE", ""))
        clip.writeframes(bytes(3200))
    return base64.b64encode(out.getvalue()).decode()


def fake_sarvam(route, heard):
    request = route.request
    path = request.url.split("api.sarvam.ai/")[1]
    cors = {"access-control-allow-origin": "*", "access-control-allow-headers": "*"}
    if request.method == "OPTIONS":
        return route.fulfill(status=204, headers=cors)
    if heard is None:
        return route.fulfill(status=403, headers=cors, json={})
    if callable(heard):
        heard = heard(path)
    body = {
        "translate": {"translated_text": "केवल 15 टिकट बचे हैं।"},
        "text-to-speech": {"audios": [silent_wav()]},
        "speech-to-text": {"transcript": heard},
        "v2/dictate": {"transcript": heard, "text": heard, "degraded": None},
        "v1/chat/completions": {"choices": [{"message": {"content": "spelled out"}}]},
        "v2/systemone": {"answers": {"same": {"type": "noul", "noul": 0.97}}},
    }[path]
    return route.fulfill(status=200, headers=cors, body=json.dumps(body), content_type="application/json")


def open_page(browser, url, heard="15", width=1100):
    page = browser.new_page(viewport={"width": width, "height": 900})
    errors, calls = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda m: m.type == "error" and "Content Security" in m.text and errors.append(m.text))
    page.on("request", lambda r: "api.sarvam.ai" in r.url and calls.append(r.url))
    page.route("https://api.sarvam.ai/**", lambda route: fake_sarvam(route, heard))
    page.goto(url)
    expect(page.locator("#run")).to_be_enabled()
    return page, errors, calls


def check(browser, url):
    verdict = "#verdict strong"

    page, errors, calls = open_page(browser, url)
    page.select_option("#lang", "te-IN")
    page.click("#run")
    expect(page.locator(verdict)).to_contain_text("PASS")
    expect(page.locator("#player")).to_be_hidden()
    page.check("#plant")
    expect(page.locator("#verdict")).to_be_hidden()
    page.click("#run")
    expect(page.locator(verdict)).to_contain_text("HOLD")
    page.screenshot(path=str(ROOT / "private" / "check-desktop.png"), full_page=True)
    page.fill("#announcement", "Only 20 seats are left.")
    page.click("#run")
    expect(page.locator("#status")).to_contain_text("Add an API key")
    expect(page.locator("#verdict")).to_be_hidden()
    assert not calls and not errors, (calls, errors)

    page, errors, calls = open_page(browser, url)
    page.click("#runall")
    expect(page.locator("#summary")).to_contain_text("10 of 10 passed")
    page.check("#plant")
    page.click("#runall")
    expect(page.locator("#summary")).to_contain_text("0 of 10 passed")
    with page.expect_download() as report:
        page.click("#report a")
    assert "Saaras read 50" in Path(report.value.path()).read_text(encoding="utf-8-sig")
    assert not calls and not errors, (calls, errors)

    page, errors, _ = open_page(browser, url + "?text=Only%2015%20seats%20%3Cb%3Eleft%3C%2Fb%3E")
    expect(page.locator("#announcement")).to_have_value("Only 15 seats <b>left</b>")
    page.fill("#key", "test-key")
    page.click("#runall")
    expect(page.locator("#summary")).to_contain_text("10 of 10 passed")
    expect(page.locator("#rows a")).to_have_count(10)
    assert not errors, errors

    page, errors, _ = open_page(browser, url)
    sent = []
    page.on("request", lambda r: r.method == "POST" and r.url.endswith("text-to-speech") and sent.append(r.post_data_json))
    page.fill("#key", "test-key")
    page.click("text=Voice options")
    page.fill("#model", "some-model")
    page.select_option("#delivery", "whisper")
    page.click("#run")
    expect(page.locator(verdict)).to_contain_text("PASS")
    assert sent[-1]["model"] == "some-model" and sent[-1]["text"].startswith("<whisper>"), sent
    assert not errors, errors

    page, errors, calls = open_page(browser, url, heard="50")
    page.fill("#key", "test-key")
    page.click("#run")
    expect(page.locator(verdict)).to_contain_text("HOLD")
    expect(page.locator("#verdict ul")).to_contain_text("Saaras read 50, expected 15")
    expect(page.locator("#player")).to_be_visible()
    expect(page.locator("#verdict")).to_contain_text("97% same meaning")
    assert len(calls) >= 4 and not errors, (calls, errors)

    page, errors, _ = open_page(browser, url, heard="15", width=375)
    page.fill("#key", "test-key")
    page.click("#run")
    expect(page.locator(verdict)).to_contain_text("PASS")
    assert page.evaluate("document.documentElement.scrollWidth") <= 375, "page scrolls sideways on mobile"
    page.screenshot(path=str(ROOT / "private" / "check-mobile.png"), full_page=True)
    assert not errors, errors

    spelled = []

    def misheard_until_spelled(path):
        if path == "v1/chat/completions":
            spelled.append(path)
        return "15" if spelled else "10"

    page, errors, _ = open_page(browser, url, heard=misheard_until_spelled)
    page.fill("#key", "test-key")
    page.click("#run")
    expect(page.locator(verdict)).to_contain_text("PASS")
    expect(page.locator("#verdict")).to_contain_text("First clip held")
    assert not errors, errors

    page, _, _ = open_page(browser, url, heard=None)
    page.fill("#key", "bad-key")
    page.click("#run")
    expect(page.locator("#status")).to_contain_text("key was rejected")
    expect(page.locator("#run")).to_be_enabled()
    page.click("#runall")
    expect(page.locator("#status")).to_contain_text("Some languages were not checked")
    expect(page.locator("#rows tr")).to_have_count(1)


def main():
    handler = functools.partial(Quiet, directory=str(ROOT))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            check(browser, f"http://127.0.0.1:{server.server_port}/check/")
            browser.close()
        print("Browser checks passed")
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
