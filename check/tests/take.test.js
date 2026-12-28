import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {auditTake} from '../take.js';
const load=name=>JSON.parse(fs.readFileSync(new URL('../studio'+name+'.json',import.meta.url)));
const rows=load(''), repaired=load('-repair'),code='kn-IN';
test('all five stored takes use field checks, including the raw dictation',()=>{
 assert.deepEqual(rows.map(r=>auditTake(r,r.code).pass),[true,false,true]);
 assert.equal(auditTake(load('-control'),code).pass,false);
 assert.equal(auditTake(repaired,code).pass,true);
 for(const k of ['finished','raw'])assert.equal(auditTake({...repaired,dictate:{...repaired.dictate,[k]:load('-control').heard}},code).pass,false);
});
test('missing, extra, duplicate, degraded and unparseable evidence fails closed',()=>{
 for(const row of rows){
  const [a,b,c]=row.stages;
  for(const stages of [[a,b],[a,b,c,b],[a,b,b],[a,b,null],[a,b,{...c,text:c.text+' 42'}]]){
   assert.equal(auditTake({...row,stages},row.code).pass,false);
  }
  assert.equal(auditTake({...row,degraded:true},row.code).pass,false);
 }
 assert.equal(auditTake(null,code).pass,false);
});
