import {plan} from './trial-plan.js';
import {createClient} from './sarvam.js';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
const folder='private/transfer/';
fs.mkdirSync(folder,{recursive:true});
const {TTS_MODEL:model,SARVAM_API_KEY:key}=process.env;
if(!key||!model||!process.argv.includes('--send')||plan.length!==108)throw Error('Explicit model, key and --send required');
const c=createClient({key,model});
const queue=plan.slice(), rows=[];
let abort=false;
async function worker(){
 while(queue.length&&!abort){
 const row=queue.shift(),base=folder+row.id;
 try{
 if(!fs.existsSync(base+'.wav'))fs.writeFileSync(base+'.wav',new Uint8Array(await(await c.speak(row.script,'kn-IN')).arrayBuffer()));
 const audio=fs.readFileSync(base+'.wav');
 if(!fs.existsSync(base+'.txt'))fs.writeFileSync(base+'.txt',await c.transcribe(new Blob([audio],{type:'audio/wav'}),'kn-IN'));
 rows.push({...row,heard:fs.readFileSync(base+'.txt','utf8'),sha256:createHash('sha256').update(audio).digest('hex')});
 if(rows.length%10===0)console.log(rows.length);
 }catch(e){abort=true; console.log(row.id,e.message.slice(0,100));process.exitCode=1;}
 }
}
await Promise.all([worker(),worker(),worker()]);
if(!abort)fs.writeFileSync(folder+'results.json',JSON.stringify(rows.sort((a,b)=>a.id.localeCompare(b.id)),null,2));
