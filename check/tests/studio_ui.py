from pathlib import Path
import tempfile,http.server,threading,json
from playwright.sync_api import sync_playwright
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(channel='chromium')
 for width in [375,1280]:
  t=b.new_page(viewport={'width':width,'height':800})
  t.set_default_timeout(6000)
  errors=[]
  t.on('pageerror',lambda error:errors.append(str(error)))
  t.goto('http://127.0.0.1:%s/check/studio.html'%server.server_port)
  t.wait_for_selector('#result a')
  for key,decision in [('kn-IN','HOLD'),('repair','PASS'),('control','HOLD'),('te-IN','PASS'),('hi-IN','PASS')]:
   t.select_option('#lang',key)
   with t.expect_download() as download:t.click('#result a')
   data=json.loads(download.value.path().read_text(encoding='utf8'))
   assert data['decision']==decision and data['source']==key
   assert t.inner_text('#result').startswith(decision)
  for lang in ['hi-IN','kn-IN','te-IN']:
   t.select_option('#locale',lang)
   for i in range(8):
    t.select_option('#scenario',index=i)
    assert t.inner_text('#comparison').startswith('PASS' if i<2 else 'HOLD')
    assert t.evaluate('document.body.scrollWidth<=innerWidth')
  t.select_option('#scenario',index=0)
  orig=t.input_value('#paste')
  t.fill('#paste',orig+' 55')
  assert t.inner_text('#comparison').startswith('HOLD')
  t.fill('#paste',orig)
  t.fill('#fee','855')
  assert t.input_value('#paste')==orig and t.inner_text('#comparison').startswith('HOLD')
  assert not errors,errors
  print(width,'passed')
  t.close()
 b.close()
