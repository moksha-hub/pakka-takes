import {readFileSync} from 'node:fs';
const read=file=>JSON.parse(readFileSync(new URL(file,import.meta.url),'utf8'));
const tokens=t=>t.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)??[];
export function wer(script,heard){
 const a=tokens(script),b=tokens(heard);
 let costs=Array.from({length:b.length+1},(_,i)=>i);
 for(const [i,x] of a.entries()){
  const next=[i+1];
  for(const [j,y] of b.entries())next.push(Math.min(next[j]+1,costs[j+1]+1,costs[j]+Number(x!==y)));
  costs=next;
 }
 return costs.at(-1)/Math.max(1,a.length);
}
const rows=read('live.json');
for(const [label,hold] of Object.entries({
 'WER > 0%':r=>r.wer>0,'WER > 10%':r=>r.wer>.1,'WER > 20%':r=>r.wer>.2,
 'Prism < 0.5':r=>r.meaning<.5,'Stored Pakka':r=>!r.pass
})){
 const tests=rows.map(r=>({...r,wer:wer(r.readings.find(x=>x.label==='Translation').text,r.readings.find(x=>x.label==='Saaras').text)}));
 console.log(label,...[true,false].map(flag=>tests.filter(r=>r.planted===flag&&hold(r)).length));
}
const indep=read('independent.json'),stress=read('stress.json');
for(const job of stress.filter(j=>j.id.includes('c0_kn-IN'))){
 for(const stage of ['first','repair']){
  const r=indep.find(x=>x.id===job.id+(stage==='repair'?'-repair':''));
  if(!r.text.includes(stage==='repair'?'ನೂರ ಐವತ್ತು':'ನೂರು')||job[stage].readings[0].numbers[0]!== (stage==='repair'?150:100))throw Error(job.id);
 }
}
for(const form of ['digits','words']){
 const subset=read('amount.json').filter(r=>r.form===form);
 console.log(form,subset.length,subset.filter(r=>r.heard.includes(String(r.amount))).length);
}
