"""Offline UI smoke test using two synthetic fixture files. Never writes listener data to the repo."""
import hashlib
import json
import threading
import wave
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright, expect

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

root = Path(__file__).resolve().parents[1]
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(root)))
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}/'
with TemporaryDirectory() as folder, sync_playwright() as p:
    clips, manifest = [], []
    for n in [610, 650]:
        path = Path(folder) / f'answer-{n}.wav'
        with wave.open(str(path), 'wb') as wav:
            wav.setparams((1, 2, 16000, 0, 'NONE', ''))
            wav.writeframes(bytes(n * 10))
        clips.append(path)
        manifest.append(dict(sha256=hashlib.sha256(path.read_bytes()).hexdigest()))
    browser = p.chromium.launch()
    for width in (375, 1280):
        t = browser.new_page(viewport=dict(width=width, height=800))
        t.set_default_timeout(6000)
        errors = []
        t.on('pageerror', lambda e: errors.append(str(e)))
        t.goto(base+'guard.html')
        expect(t.locator('#total')).to_contain_text('32 of 32')
        expect(t.locator('#why')).to_contain_text('swapped')
        t.click('#next')
        for i in range(32):
            t.select_option('#scenario', index=i)
            assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
        with t.expect_download() as download:
            t.click('#download')
        assert len(json.loads(download.value.path().read_bytes())['results']) == 32
        t.route('**/transfer.json', lambda route: route.fulfill(json=manifest))
        t.goto(base+'listen.html')
        t.set_input_files('#files', [clips[0], clips[0]])
        expect(t.locator('#status')).to_contain_text('repeated')
        t.set_input_files('#files', clips)
        expect(t.locator('#count')).to_contain_text('1 of 2')
        assert '610' not in t.inner_text('body') and '650' not in t.inner_text('body')
        for i in (0, 1):
            expect(t.locator('#skip')).to_be_disabled()
            t.locator('audio').evaluate('a=>{a.muted=true;return a.play()}')
            expect(t.locator('#skip')).to_be_enabled()
            if i:
                t.click('#skip')
            else:
                t.fill('#price','೬೧೦')
                t.click('#save')
        with t.expect_download() as download:
            t.click('#export')
        result = json.loads(download.value.path().read_bytes())
        assert [a['amount'] for a in result['answers']] == [610, None]
        assert all(set(a) == {'amount','sha256'} for a in result['answers'])
        assert not errors, errors
        print(width, 'passed')
        t.close()
    browser.close()
server.shutdown()
