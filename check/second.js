import {words,frames} from './trial-plan.js';
import {amountScript} from './amount.js';
const dictionary=new Map();
for(let n=210;n<=990;n+=10)if(words(n))dictionary.set(words(n),n);

// Decode the whole template without looking at the requested amount.
export function decode(text,frame){
 if(typeof text!=='string'||!Object.hasOwn(frames,frame))return null;
 const [start,end]=frames[frame].slice(0,-1).split('#');
 const s=text.normalize('NFC').trim().replace(/\s+/gu,' ').replace(/[.।]$/u,'');
 if(!s.startsWith(start)||!s.endsWith(end))return null;
 const token=s.slice(start.length,-end.length);
 if(/^[1-9][0-9]{2}$/.test(token))return Number(token);
 return dictionary.get(token)??null;
}
export function review(r){
 const value=decode(r.independent,r.frame);
 const primary=r.verdict?.pass===true;
 const status=!primary?'primary hold':value===null?'unresolved':value===r.n?'agreement':'conflict';
 return {id:r.id,expected:r.n,value,status};
}
export function selectPairs(rows){
 const digits=rows.filter(r=>r.form==='digits');
 return digits.map(r=>{
  const script=amountScript(r.announcement,r.script,'kn-IN');
  const matches=rows.filter(x=>x.frame===r.frame&&x.n===r.n&&x.script===script);
  if(matches.length!==1)throw Error('Missing or duplicate recording');
  return matches[0];
 });
}

// Try the other stored take only when the first passed the primary check
// but its independent transcript could not be parsed. Never override conflicts.
export function auditPairs(rows, strategy='selective'){
 if(!['selective','words'].includes(strategy))throw Error('Unknown selection strategy');
 const selected=selectPairs(rows);
 return selected.map(chosen=>{
  const first=strategy==='selective'?chosen:rows.find(r=>r.form==='words'&&r.frame===chosen.frame&&r.n===chosen.n);
  if(!first)throw Error('Missing word recording');
  const before=review(first);
  const alternatives=rows.filter(x=>x.frame===first.frame&&x.n===first.n&&x.form!==first.form);
  if(alternatives.length!==1)throw Error('Missing or duplicate alternative');
  const retry=before.status==='unresolved';
  const other=retry?review(alternatives[0]):null;
  const after=other&&['agreement','conflict'].includes(other.status)?other:before;
  return {before,other,after};
 });
}
