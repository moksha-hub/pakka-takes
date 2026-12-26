import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {plan,amounts,words,predicted} from '../trial-plan.js';
import {amountScript,currencyReasons} from '../amount.js';
import {judge} from '../numbers.js';
const rows=JSON.parse(fs.readFileSync(new URL('../transfer.json',import.meta.url)));
test('every recorded pair has both arms, unique audio and a reproducible verdict',()=>{
 assert.equal(new Set(rows.map(r=>r.sha256)).size,108);
 assert.equal(rows.length,plan.length);
 for(const p of plan){
  const r=rows.find(x=>x.id===p.id);
  assert.equal(r.script,p.script);
  assert.equal(r.heard,r.readings[0].text);
  assert.equal(r.readings.length,3);
  assert.ok(r.independent.length);
  assert.equal(judge({expected:[r.n],readings:r.readings,meaning:r.meaning,degraded:false}).pass&&!currencyReasons(r.announcement,'kn-IN',r.readings).length,r.verdict.pass);
 }
});
test('unseen amounts, paired counts and independent spelling coverage',()=>{
 const digits=rows.filter(r=>r.form==='digits');
 assert.equal(new Set(amounts).size,27);
 assert.equal(digits.filter(x=>x.verdict.pass).length,12);
 assert.equal(digits.filter(x=>!x.verdict.pass&&x.similarity>=.9).length,41);
 assert.equal(rows.filter(x=>x.form==='words'&&x.independent.includes(words(x.n))).length,38);
 for(const r of digits){
  const script=amountScript(r.announcement,r.script,'kn-IN');
  assert.equal(script!==r.script,predicted(r.n));
  assert.ok(rows.find(x=>x.script===script&&x.frame===r.frame&&x.n===r.n).verdict.pass);
 }
});
test('only change the target amount in eligible single currency templates',()=>{
 for(let n=100;n<1000;n++){
  const t=n+' ರೂಪಾಯಿ';
  for(const s of ['OTP '+n+' rupees','Pay '+n+'.50 rupees','Account ₹'+n,'Pay ₹'+n+' on 7 June','USD '+n+' rupees','Pay ₹0'+n]){
   assert.equal(amountScript(s,t,'kn-IN'),t);
  }
  for(const invalid of [t+' 3',t+' ಡಾಲರ್',t+' ಲಕ್ಷ',n+' ಡಾಲರ್']){
   assert.equal(amountScript('Pay ₹'+n,invalid,'kn-IN'),invalid);
  }
 }
});
