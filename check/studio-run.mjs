import {createClient} from './sarvam.js';
import {createReader} from './reader.js';
import fs from 'node:fs';
const key=process.env.SARVAM_API_KEY;
if(!key||!process.argv.includes('--send'))throw Error('Requires --send and API key');
const client=createClient({key});
const root='private/studio/';
const rows=[];
for(const code of ['hi-IN','kn-IN','te-IN']){
 const path=root+code;
 if(!fs.existsSync(path+'.json')){
  const audio=new Blob([fs.readFileSync(path+'.audio')],{type:'audio/wav'});
  const captions=fs.readFileSync(path+'.srt','utf8').split(/\r?\n/).filter(s=>s.trim()&&!s.includes('-->')&&!/^\d+$/.test(s)).join(' ');
  const transcript=await client.transcribe(audio,code);
  const dictation=await client.dictate(audio,code);
  const read=createReader(client,2);
  const stages=[];
  for(const [label,text] of Object.entries({captions,transcript,dictation:dictation.finished})){
    stages.push({label,text,values:await read(text)});
  }
  fs.writeFileSync(path+'.json',JSON.stringify({code,stages,degraded:dictation.degraded}));
 }
 rows.push(JSON.parse(fs.readFileSync(path+'.json')));
}
fs.writeFileSync('check/studio.json',JSON.stringify(rows,null,2));
