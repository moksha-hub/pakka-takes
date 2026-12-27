import test from 'node:test';
import assert from 'node:assert/strict';
import {forms,examples,compare} from '../challenge.js';
test('paired text controls across three invoice templates',()=>{
 const stats={ordered:[0,0],pass:[0,0]};
 for(const code of Object.keys(forms))for(let i=0;i<100;i++){
  const a=113+i*17,b=2031+i*23;
  for(const [name,s,ok] of examples(code,a,b)){
   const r=compare(s,code,a,b);
   for(const key of Object.keys(stats))if(r[key]!==ok)stats[key][Number(ok)]++;
   assert.equal(r.pass,ok,code+name);
  }
 }
 console.log('False passes / false holds',stats);
});
