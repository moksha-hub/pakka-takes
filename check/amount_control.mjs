import {createClient} from './sarvam.js';
import {amountScript} from './amount.js';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
if(!process.argv.includes('--send')||!process.env.SARVAM_API_KEY)throw Error('Requires --send and SARVAM_API_KEY');
const root=new URL('../private/amount/',import.meta.url);
await mkdir(root,{recursive:true});
const client=createClient({key:process.env.SARVAM_API_KEY});
const rows=[];
for(const amount of [120,150,250,350,450,750]){
 for(const [context,start] of [['instalment','ಈ ತಿಂಗಳ ಕಂತು'],['balance','ಬಾಕಿ ಮೊತ್ತ']]){
 const source='Pay '+amount+' rupees.';
 const digits=start+' '+amount+' ರೂಪಾಯಿ ಆಗಿದೆ.';
 const words=amountScript(source,digits,'kn-IN');
 if(words===digits)throw Error('No rewrite');
 for(const [form,script] of Object.entries({digits,words})){
 const id=context+'-'+amount+'-'+form;
 const path=new URL(id+'.wav',root),memo=new URL(id+'.txt',root);
 if(!existsSync(path))await writeFile(path,new Uint8Array(await (await client.speak(script,'kn-IN')).arrayBuffer()));
 const wav=await readFile(path);
 if(!existsSync(memo))await writeFile(memo,await client.transcribe(new Blob([wav],{type:'audio/wav'}),'kn-IN'));
 const heard=await readFile(memo,'utf8');
 rows.push({id,amount,context,form,script,heard,sha256:createHash('sha256').update(wav).digest('hex')});
 console.log(id,heard);
 }
 }
}
await writeFile(new URL('amount.json',import.meta.url),JSON.stringify(rows,null,2));
