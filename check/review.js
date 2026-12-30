import {auditPairs} from './second.js';
const $=id=>document.getElementById(id);
const set=(id,v)=>$(id).textContent=v;
const data=await fetch('transfer.json').then(r=>r.json());
const audit=auditPairs(data);
if(audit.length!==54||new Set(audit.map(x=>x.before.id)).size!==54)throw Error('Incomplete set');
const get=id=>data.find(x=>x.id===id);
const priority={conflict:0,unresolved:1,agreement:2};
audit.sort((a,b)=>priority[a.after.status]-priority[b.after.status]||a.after.expected-b.after.expected);
const total=(key,status)=>audit.filter(x=>x[key].status===status).length;
for(const status of Object.keys(priority))set(status,total('after',status));
set('counts',total('before','agreement')+' of 54 agreed on the first take. Checking the alternate recordings for '+audit.filter(x=>x.other).length+' unresolved cases added '+(total('after','agreement')-total('before','agreement'))+' matches. No new audio was generated.');

const wordsFirst=auditPairs(data,'words');
set('baseline','Starting with words every time gives '+wordsFirst.filter(x=>x.after.status==='agreement').length+
 ' agreements after '+wordsFirst.filter(x=>x.other).length+' alternate checks. Selective spelling uses '+
 audit.filter(x=>x.other).length+' alternate checks. Both methods use stored clips. No cost or speed advantage was measured.');

function show(){
 const entry=audit[Number($('case').value)];
 const {after,before,other}=entry;
 const r=get(after.id);

 set('verdict',after.status==='agreement'?'MATCH · Both checks agree':after.status==='conflict'?'HOLD · Different amounts':'HOLD · Needs a listener');
 $('card').dataset.match=after.status==='agreement';
 set('source',r.announcement);
 set('script',r.script);
 set('intent','₹'+r.n);
 set('primary','₹'+r.readings[0].numbers[0]);
 set('second',after.value===null?'Unclear':'₹'+after.value);

 set('explanation',after.status==='conflict'?'The two recognizers disagree by ₹'+Math.abs(r.n-after.value)+'. A native listener should check the actual recording before release.':after.status==='agreement'?'Both checks match the intended price. This does not establish what a customer heard.':'The independent transcript falls outside the supported wording. A spelling variation can cause this.');
 set('path',other?'First take ('+get(before.id).form+') · '+before.status+' → alternate ('+get(other.id).form+') · '+other.status:'First take ('+r.form+') · '+before.status+'. No retry.');
 const peer=audit.findIndex(x=>x.before.expected===before.expected&&x!==entry);
 $('peer').textContent='Compare ₹'+r.n+' in the other sentence';
 $('peer').onclick=()=>{$('case').value=String(peer);show()};
 $('evidence').replaceChildren();
 for(const line of [...r.readings.map(x=>x.label+' · '+x.text),'IndicConformer · '+r.independent,'Prism score · '+r.meaning.toFixed(3),'Recording ID · '+r.id]){
  const p=document.createElement('p');p.textContent=line;$('evidence').append(p);
 }
}
for(const [i,{after}] of audit.entries())$('case').add(new Option('₹'+after.expected+' · '+(get(after.id).frame==='deposit'?'Advance':'Delivery')+' · '+after.status,i));
$('case').onchange=show;
$('next').onclick=()=>{$('case').selectedIndex=($('case').selectedIndex+1)%audit.length;show()};
const queue=audit.filter(x=>x.after.status!=='agreement');
$('export').href='data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify({scope:'Stored recognizer outputs. No human labels.',queue},null,2));
set('export','Download '+queue.length+' review cases (JSON)');
show();

