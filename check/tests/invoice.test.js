import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseInvoice,checkInvoice} from '../invoice.js';
const rows=JSON.parse(fs.readFileSync(new URL('../studio.json',import.meta.url)));
test('preserve the Kannada mismatch and isolate Telugu count word',()=>{
 assert.deepEqual(rows.map(r=>checkInvoice(r).pass),[true,false,true]);
 assert.deepEqual(checkInvoice(rows[1]).readings,[[610,650],[600,600],[600,600]]);
 for(const r of rows){
  assert.equal(checkInvoice({...r,degraded:true}).pass,false);
  assert.equal(checkInvoice({...r,stages:r.stages.slice(1)}).pass,false);
 }
});
for(const [code,fee,advance,unit] of [
 ['hi-IN','आपका डिलीवरी फ़ी','आपकी एडवांस पेमेंट','रुपीज़ है'],
 ['kn-IN','ನಿಮ್ಮ ಡೆಲಿವರಿ ಫೀ','ಅಡ್ವಾನ್ಸ್ ಪೇಮೆಂಟ್','ರೂಪಾಯಿ'],
 ['te-IN','మీ డెలివరీ ఫీ','మీ అడ్వాన్స్ పేమెంట్','రూపాయలు']
])test(code+' preserves roles under permutations',()=>{
 for(let i=0;i<100;i++){
  const a=610+i,b=810+i,x=fee+' '+a+' '+unit,y=advance+' '+b+' '+unit;
  for(const s of [x+', '+y,y+'. '+x])assert.deepEqual(parseInvoice(s,code),[a,b]);
  for(const s of [x+', '+x,x+', '+y+' 1',x+', '+y+' USD',x+', '+y.replace(String(b),b+'.50'),x+', '+y+', '+y])assert.equal(parseInvoice(s,code),null);
 }
});
