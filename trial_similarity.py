"""Token Factory negative control: how similar do changed amounts look?"""
import os,json,requests,sys
if '--send' not in sys.argv:
    raise SystemExit('Requires --send and SARVAM_API_KEY')
from pathlib import Path
root=Path('private/transfer')
rows=json.loads((root/'results.json').read_text(encoding='utf8'))
texts=sorted({x[k] for x in rows for k in ['script','heard']})
vectors={}
for i in range(0,len(texts),24):
 batch=texts[i:i+24]
 path=root/f'vectors{i}.json'
 if not path.exists():
  reply=requests.post('https://api.sarvam.ai/v2/embeddings',headers={'api-subscription-key':os.environ['SARVAM_API_KEY']},json={'model':'embeddinggemma-2','input':['task: sentence similarity | query: '+s for s in batch]},timeout=60,allow_redirects=False)
  print('embedding batch',i,reply.status_code)
  reply.raise_for_status()
  data={batch[x['index']]:x['embedding'] for x in reply.json()['data']}
  path.write_text(json.dumps(data))
 vectors.update(json.loads(path.read_text()))
for row in rows:
 a,b=[vectors[row[k]] for k in ['script','heard']]
 assert len(a)==len(b)==768
 row['similarity']=round(sum(x*y for x,y in zip(a,b))/(sum(x*x for x in a)*sum(x*x for x in b))**.5,6)
(root/'scored.json').write_text(json.dumps(rows))
