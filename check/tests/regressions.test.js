import {test} from 'node:test';
import assert from 'node:assert/strict';
import {scenarios,simulate} from '../regressions.js';

for(const s of scenarios)test(s.code+' / '+s.title,async()=>{
 const result=await simulate(s);
 assert.equal(result.pass,s.pass,result.reasons.join(' | '));
});
test('one swapped reading overrides three correct ones',async()=>{
 const [original,,,swap]=scenarios;
 const result=await simulate(original,{transcribe:async()=>swap.text});
 assert.equal(result.pass,false);
 assert.match(result.reasons.join(' '),/Saaras.*swapped/i);
});
test('unrecognized invoice wording and unsupported locales require review',async()=>{
 for(const code of ['hi-IN','ta-IN']){
  assert.equal((await simulate({...scenarios[0],text:'₹610, ₹650',code})).pass,false);
 }
});
test('single named months handle Hindi readings and reject substitutions',async()=>{
 const names='January February March April May June July August September October November December'.split(' ');
 const months='जनवरी फरवरी मार्च अप्रैल मई जून जुलाई अगस्त सितंबर अक्टूबर नवंबर दिसंबर'.split(' ');
 for(const [i,name] of names.entries()){
  for(const j of [i,(i+1)%12]){
   const v=await simulate({source:'Pay by 15 '+name,text:'15 '+months[j],code:'hi-IN'});
   assert.equal(v.pass,i===j,name);
  }
 }
});
test('check order from English labels, including uploaded clips',async()=>{
 const [example]=scenarios;
 for(const audio of [undefined,new Blob(['sample'])]){
  const s={...example,source:'Advance ₹650, delivery fee ₹610.'};
  assert.equal((await simulate(s,{audio})).pass,true);
  assert.equal((await simulate({...s,source:'Advance ₹610, delivery fee ₹650.'},{audio})).pass,false);
 }
});
test('hold signed prices and conflicting units',async()=>{
 for(const text of ['−150 रुपये','₹150 USD','150 रुपये + पचास','150 रुपये और 50 रुपये']){
  assert.equal((await simulate({source:'Pay ₹150.',text,code:'hi-IN'})).pass,false);
 }
});
