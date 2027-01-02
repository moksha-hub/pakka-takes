import test from 'node:test';
import assert from 'node:assert/strict';
import {wholeRupees,compareFields} from '../invoice.js';
import {examples} from '../challenge.js';

test('accept whole rupees with validated Indian and international grouping',()=>{
 for(const text of ['125000','₹1,25,000','125,000','₹ १,२५,०००','೧,೨೫,೦೦೦','౧,౨౫,౦౦౦']){
  assert.equal(wholeRupees(text),125000,text);
 }
 for(const text of ['99,99,999','9,999,999'])assert.equal(wholeRupees(text),9999999);
});
test('hold malformed, fractional, negative and oversized values',()=>{
 for(const text of ['','0','01','₹₹12','-10','2,50','1,,000','1,000,00','1,00,00,000','1,000.50','12 000','10000000','10,000,000','1e3',null]){
  assert.equal(wholeRupees(text),null,text);
 }
});
for(const code of ['hi-IN','te-IN','kn-IN']){
 test(code+' grouped prices still require the correct labels',()=>{
  const rows=examples(code,'1,25,000','4,300');
  for(const [,text,expected] of rows)assert.equal(compareFields(text,code,125000,4300).pass,expected);
  const currency=examples(code,125000,4300)[0][1].split(', ').map(s=>s.replace(/(\d+).+$/,(_,n)=>n==='125000'?'₹1,25,000':'₹4,300')).join(', ');
  assert.equal(compareFields(currency,code,125000,4300).pass,true);
  assert.equal(compareFields(currency.replace('4,300','43,00'),code,125000,4300).pass,false);
 });
}
