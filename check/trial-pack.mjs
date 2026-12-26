import fs from 'node:fs';
import {plan} from './trial-plan.js';

import {createHash} from 'node:crypto';
const dir='private/transfer/';
const rows=JSON.parse(fs.readFileSync(dir+'scored.json'));
if(new Set(rows.map(x=>x.sha256)).size!==108||rows.length!==108)throw Error('Invalid recordings');
const data=plan.map(p=>{
 const row=rows.find(x=>x.id===p.id);
 if(row.script!==p.script||createHash('sha256').update(fs.readFileSync(dir+p.id+'.wav')).digest('hex')!==row.sha256)throw Error(p.id);
 const audit=JSON.parse(fs.readFileSync(dir+p.id+'.audit'));
 return {...row,...audit,independent:fs.readFileSync('private/independent/'+row.sha256+'.txt','utf8').trim()};
});
fs.writeFileSync('check/transfer.json',JSON.stringify(data,null,2));
