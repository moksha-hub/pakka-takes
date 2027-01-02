import {reconcile,invoiceHeader,takeHeader,csv,repairCsv} from './check/campaign.js';
import {examples} from './check/challenge.js';
import {el,money,save} from './media.js';

const sample=[
 ['PK-101','hi-IN',610,650],['PK-102','hi-IN',710,900],
 ['PK-103','kn-IN',450,1200],['PK-104','te-IN',1250,300],['PK-105','hi-IN',550,200]
];
const invoices=csv([invoiceHeader,...sample]);
const transcripts=csv([takeHeader,...[1,0,2,3].map((j,i)=>{
 const [,language,fee,advance]=sample[j];
 return [sample[i][0],examples(language,fee,advance)[i===2?2:0][1]];
})]);
let result,page=0,version=0;
function clear(resetFiles=true){
 version++;result=null;page=0;el('panel').hidden=true;el('body').replaceChildren();el('error').textContent='';
 if(resetFiles)el('orders').value=el('takes').value='';
}
function display(){
 const filter=el('filter').value;
 const rows=result.rows.filter(r=>filter==='all'||(filter==='loop'?r.loop:!r.match));
 const start=page*25;
 const headings=[...document.querySelectorAll('th')];
 el('body').replaceChildren(...rows.slice(start,start+25).map(r=>{
  const tr=document.createElement('tr');
  const pair=(a,b)=>money(a)+' / '+money(b);
  [r.id+' '+(r.language||''),r.fee?pair(r.fee,r.advance):'—',r.read?pair(...r.read):'—',r.reason].forEach((v,i)=>{
   const td=tr.insertCell();td.dataset.title=headings[i].textContent;td.textContent=v;
  });
  if(!r.match)tr.lastChild.className='flag';
  return tr;
 }));
 el('pages').textContent=rows.length?(start+1)+'–'+Math.min(start+25,rows.length)+' of '+rows.length:'No records in this view';
 el('prev').disabled=!page;el('next').disabled=start+25>=rows.length;
}
function show(a,b,demo=false){
 result=reconcile(a,b);
 el('title').textContent=demo?'Sample batch':'Your batch';
 el('count').textContent=result.holds+' to review';
 el('loops').textContent=result.loops+' possible swap '+(result.loops===1?'group':'groups');
 el('total').textContent=result.rows.length+' records compared';
 el('hint').textContent=result.holds?'Check order IDs first. The repair list includes every flagged row and the expected wording when available.':'All supplied transcripts match their invoice amounts. Listen before release.';
 el('export').disabled=!result.holds;
 el('filter').value=result.holds?'hold':'all';
 el('panel').hidden=false;display();
}
function demo(){clear();show(invoices,transcripts,true)}
el('sample').onclick=demo;
el('templates').onclick=()=>save('invoices.csv',invoices);el('other').onclick=()=>save('transcripts.csv',transcripts);
el('clear').onclick=()=>clear();
el('filter').onchange=()=>{page=0;display()};
el('prev').onclick=()=>{page--;display()};
el('next').onclick=()=>{page++;display()};
el('export').onclick=()=>save('pakka-repairs.csv','\uFEFF'+repairCsv(result.rows));
for(const id of ['orders','takes'])el(id).onchange=async()=>{
 clear(false);
 const token=version,files=['orders','takes'].map(k=>el(k).files[0]);
 if(files.some(f=>!f)){el('error').textContent='Choose both files to compare.';return}
 try{
  if(files.some(f=>f.size>12000000))throw Error('Maximum file size is 12 MB.');
  const pair=await Promise.all(files.map(f=>f.text()));
  if(token===version)show(...pair);
 }catch(e){if(token===version)el('error').textContent=e.message}
};
demo();
