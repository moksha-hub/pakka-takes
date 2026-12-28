import {compareFields} from './invoice.js';

// The stored script and each recognition must stand on their own.
export function auditTake(take,code){
 const dub=Array.isArray(take?.stages);
 const stages=dub?take.stages:[
  {label:'captions',text:take?.script},
  {label:'transcript',text:take?.heard},
  {label:'dictation',text:take?.dictate?.raw},
  {label:'finished',text:take?.dictate?.finished}
 ];
 const labels=['captions','transcript','dictation'];
 if(!dub)labels.push('finished');
 const checks=labels.map(label=>{
  const found=stages.filter(x=>x?.label===label);
  return {label,...compareFields(found.length===1?found[0].text:null,code,610,650)};
 });
 const complete=stages.length===labels.length&&(dub?take.code===code&&take.degraded===false:code==='kn-IN'&&take?.dictate?.degraded===false);
 return {complete,checks,pass:complete&&checks.every(x=>x.pass)};
}
