"""Content Studio round-trip test. Only synthetic inputs. No voice cloning."""
import requests,os,sys,time,base64,json
from pathlib import Path
if '--send' not in sys.argv:sys.exit('Requires --send and SARVAM_API_KEY. Consumes credits.')
root=Path('private/studio')
root.mkdir(exist_ok=True,parents=True)
headers={'api-subscription-key':os.environ['SARVAM_API_KEY']}
source='Your delivery fee is six hundred and ten rupees. Your advance payment is six hundred and fifty rupees. Please verify both amounts before you pay.'
def api(method,path,**kw):
 r=requests.request(method,'https://api.sarvam.ai/'+path,headers=headers,allow_redirects=False,timeout=80,**kw)
 if not r.ok:
  print(path.split('/')[0],r.status_code,r.text[:150].replace(os.environ['SARVAM_API_KEY'],'***'))
  sys.exit(1)
 return r.json()
wav=root/'input.wav'
if not wav.exists():
 data=api('POST','text-to-speech',json=dict(text=source,language_code='en-IN',model='bulbul:v4-flash',speaker='shubh_hi_ads',speech_sample_rate=16000,output_audio_codec='wav'))
 wav.write_bytes(base64.b64decode(data['audios'][0]))
langs=['kn-IN','hi-IN','te-IN']
job=root/'job'
if not job.exists():
 d=api('POST','dubbing/jobs',json=dict(src_lang='en-IN',target_langs=langs,voice_cloning=False,voice_id='ishita',num_speakers=1,export_options=['audio','srt'],job_name='Pakka fee and advance audit'))['data']
 assert not d['voice_cloning'] and d['upload_url'].startswith('https://')
 r=requests.put(d['upload_url'],headers={'Content-Type':'audio/wav','x-ms-blob-type':'BlockBlob'},data=wav.read_bytes(),timeout=45,allow_redirects=False)
 if not r.ok:sys.exit('Upload failed '+str(r.status_code))
 job.write_text(d['job_id'])
path='dubbing/jobs/'+job.read_text()
if not (root/'started').exists():
 api('POST',path+'/start')
 (root/'started').touch()
for _ in range(50):
 d=api('GET',path+'/live-status')['data']
 print(d['status'],d['progress'],flush=True)
 if 'fail' in d['status'].lower():sys.exit(str(d.get('error_message'))[:140])
 exports=api('GET',path+'/export-status')['data']['exports']
 for x in exports:
  dest=root/(x['target_language']+'.'+x['export_type'])
  if x.get('download_url') and not dest.exists() and not x['is_stale']:
   r=requests.get(x['download_url'],timeout=50)
   if r.ok:dest.write_bytes(r.content)
 if len(list(root.glob('*.srt')))>=3 and len(list(root.glob('*.audio')))>=3:break
 time.sleep(6)
