import {test} from 'node:test';
import assert from 'node:assert/strict';
import {amountScript,currencyReasons} from '../amount.js';
import {runCheck} from '../pipeline.js';
const code='kn-IN', original='ಬಾಕಿ ಮೊತ್ತ 150 ರೂಪಾಯಿ ಆಗಿದೆ.', announcement='Pay 150 rupees.';
test('only allowlisted individual rupee values are changed',()=>{
 for(const [source,text,lang] of [
 ['Code 150',original,code],['Pay 0150 rupees.',original,code],['Pay 150.50 rupees.',original,code],
 ['Pay ₹150 on 15 June',original,code],[announcement,original,'hi-IN'],
 [announcement,'150 ಡಾಲರ್',code],[announcement,'250 ರೂಪಾಯಿ',code],
 [announcement,'150 ರೂಪಾಯಿ 2',code],[announcement,'150 ರೂಪಾಯಿ ೨',code],
 ['Pay 125 rupees.','125 ರೂಪಾಯಿ',code]]){
 assert.equal(amountScript(source,text,lang),text);
 }
 for(const n of [120,150,250,350,450,750]){
 const text=original.replace('150',n);
 assert.doesNotMatch(amountScript('Pay ₹'+n,text,code),/\d/);
 }
});
test('Kannada currency is required even if the number matches',()=>{
 for(const text of ['150','150 ಡಾಲರ್','150 ರೂಪಾಯಿ $','150 USD']){
 assert.equal(currencyReasons(announcement,code,[{label:'test',text}]).length,1);
 }
});
test('rewrite before first synthesis, and never auto-pass or retry a failed prewrite',async()=>{
 for(const heard of [original,'150 ಡಾಲರ್','100 ರೂಪಾಯಿ']){
 const spoken=[];
 const client={translate:async()=>original,speak:async s=>{spoken.push(s);return new Blob([s])},
 transcribe:async()=>heard,dictate:async()=>({raw:heard,finished:heard,degraded:false}),sameMeaning:async()=>1};
 const out=await runCheck({client,announcement,code});
 assert.deepEqual(spoken,['ಬಾಕಿ ಮೊತ್ತ ನೂರ ಐವತ್ತು ರೂಪಾಯಿ ಆಗಿದೆ.']);
 assert.equal(out.verdict.pass,heard===original);
 }
});
import {criticalReasons} from '../critical.js';
test('leading zero, calendar and receipt checks reject changes that numeric equality misses',()=>{
 const reason=(s,text)=>criticalReasons(s,[{label:'test',text}]).length;
 assert.equal(reason('Your pickup code is 0482.','Code 482'),1);
 assert.equal(reason('Your pickup code is 0482.','कोड ०४८२'),0);
 assert.equal(reason('Due on 15 June','15 जुलाई'),1);
 assert.equal(reason('Due on 15 June','15 जून'),0);
 assert.equal(reason('The payment of 150 rupees was not received.','150 ರೂಪಾಯಿಗಳ ಪಾವತಿ ಸ್ವೀಕರಿಸಲ್ಪಟ್ಟಿತು.'),1);
 assert.equal(reason('The payment of 150 rupees was received.','150 ರೂಪಾಯಿಗಳ ಪಾವತಿ ಸ್ವೀಕರಿಸಲ್ಪಟ್ಟಿಲ್ಲ.'),1);
});
test('normalizes the supported written date before calling the translator',async()=>{
 let sent;
 const client={translate:async s=>{sent=s;return '15 ಜೂನ್'},speak:async()=>new Blob(['ok']),
 transcribe:async()=> '15 ಜೂನ್',dictate:async()=>({raw:'15 ಜೂನ್',finished:'15 ಜೂನ್'}),sameMeaning:async()=>1};
 const result=await runCheck({client,code,announcement:'Payment due on the fifteenth of June.'});
 assert.equal(sent,'Payment due on 15 June.');
 assert.equal(result.verdict.pass,true);
});
