import {wholeRupees,compareFields} from './invoice.js';
import {examples,forms} from './challenge.js';

export const invoiceHeader=['order_id','language','fee','advance'];
export const takeHeader=['order_id','transcript'];
export function csv(rows){
 return rows.map(row=>row.map(value=>'"'+String(value).replaceAll('"','""')+'"').join(',')).join('\r\n');
}

// Strict CSV with quoted commas, escaped quotes and multiline fields.
function read(input,header,label){
 const fail=why=>{throw Error(label+' — '+why)};
 if(typeof input!=='string'||input.length>4000000)fail('Maximum 4 million characters.');
 const s=input.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
 if(s.includes('\0')||s.includes('\uFFFD'))fail('Use UTF-8 CSV.');
 const rows=[];
 let row=[],field='',quoted=false,closed=false;
 for(let i=0;i<=s.length;i++){
  const c=s[i]??'\n';
  if(quoted){
   if(c!=='"')field+=c;
   else if(s[i+1]==='"'){field+='"';i++}
   else{quoted=false;closed=true}
  }else if(c===','||c==='\n'){
   row.push(field.trim());field='';closed=false;
   if(row.length>header.length)fail('Too many columns. Quote values containing commas.');
   if(c==='\n'){
    if(row.length>1||row[0])rows.push(row);
    row=[];
   }
  }else if(closed)fail('Unexpected text after a closing quote.');
  else if(c==='"'){
   if(field)fail('Unexpected quote.');
   quoted=true;
  }else field+=c;
  if(field.length>2000||rows.length>5001)fail('Limit each file to 5,000 records and each field to 2,000 characters.');
 }
 if(quoted)fail('Unclosed quote.');
 const head=rows.shift();
 if(head?.length!==header.length||header.some((h,i)=>head[i]!==h))fail('Expected '+header.join(','));
 const index=new Map();
 for(const [i,r] of rows.entries()){
  if(r.length!==header.length||!/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(r[0]))fail('Check columns and order ID in record '+(i+1)+'.');
  if(index.has(r[0]))fail('Duplicate order ID '+r[0]+'. Resolve before comparing.');
  index.set(r[0],r);
 }
 return index;
}

export function reconcile(source,transcripts){
 const orders=read(source,invoiceHeader,'Invoices'),takes=read(transcripts,takeHeader,'Transcripts');
 if(!orders.size)throw Error('Add at least one invoice.');
 const signatures=new Map(),results=[],edges=new Map();
 const key=(lang,f,a)=>[lang,f,a].join('/');
 for(const [id,language,f,a] of orders.values()){
  const fee=wholeRupees(f),advance=wholeRupees(a);
  if(!fee||!advance||!Object.hasOwn(forms,language))throw Error('Check language or whole rupees for '+id+'.');
  const k=key(language,fee,advance);
  if(!signatures.has(k))signatures.set(k,[]);
  signatures.get(k).push(id);
  results.push({id,language,fee,advance});
 }
 for(const r of results){
  const {id,language,fee,advance}=r;
  const text=takes.get(id)?.[1];
  const {fields,pass,reason}=compareFields(text,language,fee,advance);
  r.read=fields;r.match=pass;r.reason=text?reason:'Missing transcript';
  r.script=pass?'':examples(language,fee,advance)[0][1];
  if(!pass&&fields){
   const candidates=signatures.get(key(language,...fields))||[];
   if(candidates.length===1){
    r.reason+=' · Amounts match '+candidates[0];
    if(signatures.get(key(language,fee,advance)).length===1)edges.set(id,candidates[0]);
   }else if(candidates.length>1)r.reason+=' · Matches '+candidates.length+' invoices';
  }
 }
 // Each edge points to a unique invoice. Only a closed loop suggests a permutation.
 const byId=new Map(results.map(r=>[r.id,r])),seen=new Set();
 let loops=0;
 for(const start of edges.keys()){
  const path=new Map();
  let id=start;
  while(edges.has(id)&&!seen.has(id)){
   seen.add(id);path.set(id,path.size);id=edges.get(id);
  }
  if(!path.has(id))continue;
  loops++;
  for(const member of [...path.keys()].slice(path.get(id))){
   const r=byId.get(member);
   r.loop=loops;r.reason='Possible swap group '+loops+' · Amounts match '+edges.get(member);
  }
 }
 for(const id of takes.keys())if(!orders.has(id))results.push({id,match:false,reason:'No invoice for this transcript',script:''});
 return {rows:results,loops,holds:results.filter(r=>!r.match).length};
}

export function repairCsv(rows){
 return csv([['order_id','language','fee','advance','read_fee','read_advance','review_reason','expected_script'],
 ...rows.filter(r=>!r.match).map(r=>[r.id,r.language??'',r.fee??'',r.advance??'',r.read?.[0]??'',r.read?.[1]??'',r.reason,r.script])]);
}
