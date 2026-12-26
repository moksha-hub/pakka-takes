import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {comparePrices} from '../collisions.js';
const load=name=>JSON.parse(fs.readFileSync(new URL('../'+name+'.json',import.meta.url),'utf8'));
const views=load('views');
for(const [name,form,clean,total,labels,hits,extra] of [
 ['transfer','digits',true,351,19,17,0],['transfer','digits',false,351,19,19,0],
 ['transfer','words',false,351,0,0,0],['amount','digits',false,15,1,1,0],['amount','words',false,15,0,0,1]
])test([name,form,clean?'clean':'all'].join(' '),()=>{
 const rows=comparePrices(load(name),views,form,clean);
 assert.equal(rows.length,total);
 assert.equal(rows.filter(x=>x.label).length,labels);
 assert.equal(rows.filter(x=>x.label&&x.matches.length).length,hits);
 assert.equal(rows.filter(x=>!x.label&&x.matches.length).length,extra);
});
