import fs from 'node:fs';
import {runCheck} from './pipeline.js';
import {createClient} from './sarvam.js';
const key=process.env.SARVAM_API_KEY;
if(!key||!process.argv.includes('--send'))throw Error('Needs key and --send');
const client=createClient({key});
const dir='private/transfer/';
const rows=JSON.parse(fs.readFileSync(dir+'scored.json'));
async function worker(){
 while(rows.length){
 const row=rows.shift(), file=dir+row.id+'.audit';
 if(fs.existsSync(file))continue;
 const announcement=row.frame==='delivery'?'The delivery fee is '+row.n+' rupees.':'Pay '+row.n+' rupees in advance.';
 const audio=new Blob([fs.readFileSync(dir+row.id+'.wav')],{type:'audio/wav'});
 const {verdict,readings,meaning}=await runCheck({client:{...client,transcribe:async()=>row.heard},announcement,code:'kn-IN',audio});
 fs.writeFileSync(file,JSON.stringify({announcement,verdict,readings,meaning}));
 }
}
await worker();

