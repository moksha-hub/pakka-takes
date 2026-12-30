import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {decode,review,auditPairs} from '../second.js';
import {words,frames} from '../trial-plan.js';
const rows=JSON.parse(fs.readFileSync(new URL('../transfer.json',import.meta.url)));
test('strict independent reader rejects extra text and changed circumstances',()=>{
 for(const [frame,template] of Object.entries(frames))for(let n=210;n<=990;n+=10){
  if(!words(n))continue;
  const text=template.replace('#',words(n));
  assert.equal(decode(text,frame),n);
  assert.equal(decode(template.replace('#',String(n)),frame),n);
  for(const malformed of [text+' 5','no '+text,text.replace(words(n),words(n)+' '+words(n)),text.replace('ರೂಪಾಯಿ','USD')])assert.equal(decode(malformed,frame),null);
 }
});
test('two explicit disputes and fifteen unreadable cases remain held',()=>{
 const a=auditPairs(rows);
 assert.equal(a.length,54);
 assert.equal(a.filter(x=>x.other).length,21);
 assert.equal(a.filter(x=>x.before.status==='agreement').length,31);
 assert.equal(a.filter(x=>x.after.status==='agreement').length,37);
 assert.equal(a.filter(x=>x.after.status==='unresolved').length,15);
 assert.deepEqual(a.filter(x=>x.after.status==='conflict').map(x=>[x.after.id,x.after.value,x.other]),[['deposit-320-words',370,null],['deposit-520-words',570,null]]);
 for(const x of a)if(x.after.status==='agreement')assert.equal(x.after.expected,x.after.value);
 assert.throws(()=>auditPairs([...rows,rows[0]]));
 assert.equal(review({...rows[1],verdict:{pass:false}}).status,'primary hold');
});
test('words first needs four fewer alternate checks on this set',()=>{
 const wordsOnly=auditPairs(rows,'words'), selective=auditPairs(rows);
 assert.equal(wordsOnly.filter(x=>x.other).length,17);
 assert.equal(wordsOnly.filter(x=>x.after.status==='agreement').length,37);
 assert.deepEqual(wordsOnly.map(x=>x.after.status),selective.map(x=>x.after.status));
});
