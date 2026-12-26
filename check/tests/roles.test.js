import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {verifyRoles,exercises} from '../roles.js';
import {numbersIn} from '../numbers.js';
test('Cowork challenges',()=>{
 for(const [s,want] of exercises)assert.equal(verifyRoles(s),want);
 assert.equal(exercises.filter(([s,v])=>(numbersIn(s).join()==='610,650')===v).length,1);
});
test('two field swaps, missing, negated and duplicated amounts',()=>{
 for(let i=1;i<=100;i++){
 const a=100+i,b=400+i;
 for(const s of ['Delivery fee ₹'+a+', advance ₹'+b,'Advance ₹'+b+', delivery fee ₹'+a]){
 assert.ok(verifyRoles(s,a,b));
 assert.ok(!verifyRoles(s,b,a));
 assert.ok(!verifyRoles('No '+s,a,b));
 assert.ok(!verifyRoles(s+', advance ₹'+b,a,b));
 assert.ok(!verifyRoles(s.split(',')[0],a,b));
 }
 }
});
test('three dubs and a matched resynthesis pair',()=>{
 const load=n=>JSON.parse(fs.readFileSync(new URL('../studio'+n+'.json',import.meta.url)));
 assert.deepEqual(load('').map(x=>x.stages.map(s=>s.values.join())),[['610,650','610,650','610,650'],['610,650','600,600','600,600'],['610,650,2','610,650','610,650']]);
 for(const [n,want] of [['-control','600,600'],['-repair','610,650']]){
 const r=load(n);assert.equal(r.dictate.degraded,false);
 for(const s of [r.heard,r.dictate.finished,r.dictate.raw])assert.equal(numbersIn(s).join(),want);
 }
});
