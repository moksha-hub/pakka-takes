// Synthetic review corpus. No private customer data. Explicit online opt-in.
import {createClient} from './sarvam.js';
import {LANGUAGES} from './pipeline.js';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=new URL('../private/review/',import.meta.url);
const cases={
 date:'Your payment is due on 15 June.',
 month:'Your payment is due on 15 July.',
 written:'Your payment is due on the fifteenth of June.',
 code:'Your pickup code is 0482.',
 code2:'Your pickup code is 4082.',
 paid:'The payment of 150 rupees was received.',
 unpaid:'The payment of 150 rupees was not received.'
};
const client=createClient({key:process.env.SARVAM_API_KEY});
async function cached(path,fn){
 const f=new URL(path,root);
 if(!existsSync(f)){
  if(!process.argv.includes('--send'))throw Error('Missing file. Live generation needs --send.');
  await writeFile(f,await fn());
 }
 return readFile(f);
}
async function run([code,kind]){
 const id=code+'-'+kind,source=cases[kind];
 const script=String(await cached(id+'.script',()=>client.translate(source,code)));
 if(!script||script.length>160)throw Error('Unexpected translation');
 const audio=await cached(id+'.wav',async()=>new Uint8Array(await (await client.speak(script,code)).arrayBuffer()));
 const heard=String(await cached(id+'.txt',()=>client.transcribe(new Blob([audio],{type:'audio/wav'}),code)));
 console.log(id);
 return {id,kind,code,source,script,heard,sha256:createHash('sha256').update(audio).digest('hex')};
}
await mkdir(root,{recursive:true});
const jobs=Object.keys(LANGUAGES).flatMap(code=>Object.keys(cases).map(k=>[code,k]));
const rows=[];
for(let i=0;i<jobs.length;i+=3)rows.push(...await Promise.all(jobs.slice(i,i+3).map(run)));
await writeFile(new URL('review.json',import.meta.url),JSON.stringify(rows,null,2));
