'use strict';
const el=id=>document.getElementById(id);
const fields={translation:'01 · Translation',saaras:'02 · Saaras',raw:'03 · Dictate raw',finished:'04 · Dictate finished'};
let swapped=false,rows;
function compare(original,swap){
 const audio=swap?rows.find(r=>r.code===original.code&&r.target!==original.target):original;
 const stages=Object.keys(fields).map(id=>{
  const r=id==='translation'?original:audio;
  return {id,text:r.texts[id],value:r.values[id],ok:r.values[id]===original.target};
 });
 const match=!audio.degraded&&stages.every(s=>s.ok);
 const speech=stages.slice(1).map(s=>s.value);
 return {stages,match,agree:speech[0]!=null&&new Set(speech).size===1,degraded:audio.degraded};
}
function render(){
 const original=rows.find(r=>r.code===el('lang').value&&r.target===Number(el('target').value));
 const check=compare(original,swapped);
 const box=el('result');
 box.classList.toggle('warn',!check.match);
 const title=document.createElement('strong'),caption=document.createElement('p');
 title.textContent=(swapped?'Simulated swap':'Original clip')+' / '+(check.match?'Counts match':'Hold for review');
 caption.textContent=original.source+' '+(check.agree?'All three speech readings give '+check.stages[1].value+'.':'Speech readings disagree or are incomplete.')+(check.degraded?' Dictate reported degraded output.':'');
 box.replaceChildren(title,caption);
 el('trace').replaceChildren();
 for(const {id,text,value,ok} of check.stages){
  const card=document.createElement('section'),tag=document.createElement('small'),body=document.createElement('p'),num=document.createElement('b');
  card.className=ok?'stage':'stage warn';tag.textContent=fields[id];
  body.textContent=text||'Empty output';body.lang=original.code==='od'?'or':original.code;
  num.textContent=(value??'—')+(ok?' ✓':' !');
  card.append(num,tag,body);el('trace').append(card);
 }
 el('swap').textContent=swapped?'Restore original clip':'Simulate wrong clip ⇄';
 el('swap').setAttribute('aria-pressed',String(swapped));
 el('note').textContent=swapped?'This mismatch was deliberately introduced. The original recording remains unchanged.':'The three speech readings can share underlying errors. Use the listening room for a human check.';
}
function tableRow(id,values,correct){
 const tr=el(id).insertRow();
 values.forEach((v,i)=>{const cell=tr.insertCell();cell.textContent=v??'—';if(i===values.length-1)cell.className=correct?'ok':'miss'});
}
async function load(){
 const [records,controls]=await Promise.all(['relay.json','reader.json'].map(async name=>{
  const res=await fetch(name);if(!res.ok)throw Error('Data unavailable');return res.json();
 }));
 rows=records;
 let original=0,flagged=0,agree=0;
 for(const code of new Set(rows.map(r=>r.code))){
  const group=rows.filter(r=>r.code===code);
  el('lang').add(new Option(group[0].language,code));
  const good=group.filter(r=>compare(r,false).match).length;
  const caught=group.filter(r=>!compare(r,true).match).length;
  original+=good;flagged+=caught;agree+=group.filter(r=>compare(r,true).agree).length;
  tableRow('totals',[group[0].language,good+'/2',caught+'/2'],caught===2);
 }
 el('overall').textContent=original+'/'+rows.length+' originals matched. The inventory check flagged '+flagged+'/'+rows.length+' simulated swaps. In '+agree+' swapped cases all three speech readings agreed with each other.';
 for(const r of controls)tableRow('controls',[r.text,r.expected,r.read],r.expected===r.read);
 el('lang').onchange=el('target').onchange=render;
 el('swap').onclick=()=>{swapped=!swapped;render()};
 el('swap').disabled=false;render();
}
load().catch(()=>el('result').textContent='Could not load the audit. Reload this page to retry.');
