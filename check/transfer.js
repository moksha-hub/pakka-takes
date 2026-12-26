import {amounts} from './trial-plan.js';
import {amountScript} from './amount.js';
const $=id=>document.getElementById(id);
const put=(id,t)=>$(id).textContent=t;
let active=false;
async function init(){
 const rows=await (await fetch('transfer.json')).json();
 if(rows.length!==108)throw Error();
 const originals=rows.filter(r=>r.form==='digits');
 function pick(r){
  const script=amountScript(r.announcement,r.script,'kn-IN');
  const match=rows.find(x=>x.frame===r.frame&&x.n===r.n&&x.script===script);
  if(!match)throw Error('No matching recording');
  return match;
 }
 const count=a=>a.filter(r=>r.verdict.pass).length;
 put('totals',count(originals)+'/54 passed with digits. '+count(originals.map(pick))+'/54 passed with Pakka. '+originals.filter(r=>pick(r)!==r).length+' scripts changed.');
 for(const n of [...amounts].sort((a,b)=>a-b))$('amount').add(new Option('₹'+n,n));
 $('amount').value='610';
 function render(){
  const base=originals.find(x=>x.frame===$('frame').value&&x.n===Number($('amount').value));
  const selected=pick(base),r=active?selected:base;
  put('rewrite',active?'Show original digits':'Apply Pakka rewrite');
  put('source',r.announcement);
  put('script',(r===base?'Digits':'Words')+'  /  '+r.script);
  put('expected','₹'+r.n);
  for(const [i,id] of [[0,'heard'],[2,'final']]){
   const a=r.readings[i].numbers;
   put(id,a?.length===1?'₹'+a[0]:'Unclear');
  }
  put('sim',r.similarity.toFixed(3));
  put('decision',r.verdict.pass?'PASS':'HOLD');
  $('decision').className=r.verdict.pass?'ok':'';
  put('reason',r.verdict.pass?(selected===base?'Control amount. No rewrite needed.':'Amount matched across all three readings.'):r.verdict.reasons[0]);
  put('explain','Token Factory measures text similarity. Only the number, currency and meaning checks decide release.');
  $('trace').replaceChildren();
  for(const line of [...r.readings.map(x=>x.label+' · '+x.text),'Offline IndicConformer · '+r.independent,'Prism · '+r.meaning.toFixed(3),...r.verdict.reasons]){
   const p=document.createElement('p');p.textContent=line;$('trace').append(p);
  }
 }
 $('rewrite').onclick=()=>{active=!active;render()};
 $('frame').onchange=$('amount').onchange=()=>{active=false;render()};
 render();
}
init().catch(()=>put('source','Missing or inconsistent evidence. Reload to retry.'));
