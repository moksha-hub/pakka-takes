import {criticalReasons} from './critical.js';
import {numbersIn} from './numbers.js';
import {LANGUAGES} from './pipeline.js';
const el=id=>document.getElementById(id);
const [stress,amounts,independent,review]=await Promise.all(['stress','amount','independent','review'].map(async n=>(await fetch(n+'.json')).json()));
function add(parent,tag,text){
 const child=document.createElement(tag);child.textContent=text;parent.append(child);return child;
}
function selectContext(){
 const id=el('context').value;
 const values=id.includes('kn-IN')?[150]:[120,150,250,350,450,750];
 const last=Number(el('amount').value);
 el('amount').replaceChildren(...values.map(v=>new Option('₹'+v,v)));
 el('amount').value=String(values.includes(last)?last:150);
 el('amount').disabled=values.length===1;
 draw();
}
function draw(){
 const id=el('context').value,n=el('amount').value;
 const test=stress.find(r=>r.id===id);
 const cards=el('cards');cards.replaceChildren();
 for(const form of ['digits','words']){
  const original=form==='digits';
  const key=test?id+(original?'':'-repair'):[id,n,form].join('-');
  const d=test?test[original?'first':'repair']:amounts.find(r=>r.id===key);
  const card=add(cards,'article','');
  add(card,'b',original?'Digits':'Words');
  for(const [label,value] of [['Script',d.script],['Saaras',test?d.readings[0].text:d.heard],['IndicConformer',independent.find(r=>r.id===key).text]]){
   add(card,'small',label);add(card,'p',value).lang='kn';
  }
 }
 el('detail').textContent=test?'ನೂರು means 100. ನೂರ ಐವತ್ತು means 150. Both columns use the same requested voice and playback settings.':'These are new, single-take payment templates. The checker can write six Kannada rupee amounts as words before calling TTS.';
}
for(const [code,name] of Object.entries(LANGUAGES))el('lang').add(new Option(name,code));
const swaps={date:'month',month:'date',written:'month',code:'code2',code2:'code',paid:'unpaid',unpaid:'paid'};
for(const r of review.filter(r=>r.code==='hi-IN'))el('prompt').add(new Option(r.source,r.kind));
el('lang').value='gu-IN';
function show(){
 const find=k=>review.find(r=>r.code===el('lang').value&&r.kind===k);
 const r=find(el('prompt').value),source=el('fault').checked?find(swaps[r.kind]).source:r.source;
 const messages=criticalReasons(source,[{label:'Saaras',text:r.heard}]);
 if(numbersIn(source.replace('fifteenth of','15')).join()!==numbersIn(r.heard).join())messages.push('Different number');
 const trace=el('trace');trace.replaceChildren();
 add(trace,'strong',messages.join(' · ')||'No mismatch detected by this limited rule');
 add(trace,'p','Expected · '+source);
 add(trace,'p','Recorded script · '+r.script);
 add(trace,'p','Saaras · '+r.heard);
}
el('context').onchange=selectContext;el('amount').onchange=draw;
for(const id of ['lang','prompt','fault'])el(id).onchange=show;
selectContext();show();
