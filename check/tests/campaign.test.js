import test from 'node:test';
import assert from 'node:assert/strict';
import {reconcile,invoiceHeader,takeHeader,csv,repairCsv} from '../campaign.js';
import {examples} from '../challenge.js';

const order=(i,n=i,lang='hi-IN')=>['ID'+i,lang,n,50];
const take=(i,n=i,lang='hi-IN')=>['ID'+i,examples(lang,n,50)[0][1]];
const run=(o,t)=>reconcile(csv([invoiceHeader,...o]),csv([takeHeader,...t]));

test('a closed three-way permutation and one correct order',()=>{
 const r=run([order(1),order(2),order(3),order(4)],[take(4),take(1,2),take(2,3),take(3,1)]);
 assert.equal(r.loops,1);assert.equal(r.holds,3);
 assert.deepEqual(r.rows.map(x=>x.loop),[1,1,1,undefined]);
 assert.ok(!repairCsv(r.rows).includes('ID4'));
});
test('no inferred swap from repeated prices or different languages',()=>{
 const r=run([order(1),order(2),order(3,2),order(4,1,'te-IN')],[take(1,2),take(2,1),take(3),take(4,2,'te-IN')]);
 assert.equal(r.loops,0);assert.match(r.rows[0].reason,/Matches 2/);
 assert.doesNotMatch(r.rows[3].reason,/match/i);
});
test('one-way matches, missing and extra transcripts are held',()=>{
 const r=run([order(1),order(2)],[take(1,2),take(3)]);
 assert.equal(r.holds,3);assert.equal(r.loops,0);
 assert.equal(r.rows[2].script,'');
});
test('reject duplicate IDs, formula IDs, malformed files and invalid invoices',()=>{
 for(const bad of [order(1),order(2,0),order(2,2,'xx'),['=cmd','hi-IN',1,3]])assert.throws(()=>run([order(1),bad],[]));
 assert.throws(()=>run([order(1)],[take(1),take(1)]));
 assert.throws(()=>reconcile(csv([invoiceHeader,order(1)]),'order_id,transcript\nID1,"oops'));
});
test('quoted commas and localized amounts survive CSV, unknown text stays private',()=>{
 const r=run([order(1,'₹1,25,000'),order(2)],[take(1,125000),['ID2','="private"\nsecret']]);
 assert.equal(r.holds,1);assert.doesNotMatch(repairCsv(r.rows),/private|secret/);
});
test('5000 orders with 2500 disjoint pairs',()=>{
 const ids=Array.from({length:5000},(_,i)=>i+1);
 const r=run(ids.map(i=>order(i)),ids.map(i=>take(i,i%2?i+1:i-1)));
 assert.equal(r.loops,2500);assert.equal(r.holds,5000);
});
