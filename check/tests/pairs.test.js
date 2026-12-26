import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pairRows} from '../pairing.js';
const rows=JSON.parse(readFileSync(new URL('../stress.json',import.meta.url)));
test('paired outcomes independent of file order',()=>{
 const pairs=pairRows([...rows].reverse());
 assert.deepEqual([0,1,2,3].map(g=>pairs.filter(p=>p.group===g).length),[4,1,1,74]);
 for(const k of ['latest','flash'])assert.equal(pairs.filter(p=>!p[k].first.pass&&p[k].repair?.pass).length,3);
});
test('reject duplicate or missing sides',()=>{
 const row=rows.find(r=>r.group==='numbers');
 assert.throws(()=>pairRows([row]),/Missing/);
 assert.throws(()=>pairRows([row,row]),/duplicate/);
});
