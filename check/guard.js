import {scenarios,simulate} from './regressions.js';
import {LANGUAGES} from './pipeline.js';
const $=id=>document.getElementById(id);
const list=$('scenario');
const results=await Promise.all(scenarios.map(async s=>({...s,actual:await simulate(s)})));
for(const [i,s] of results.entries())list.add(new Option(LANGUAGES[s.code]+' · '+s.title,i));
function show(){
 const s=results[list.selectedIndex];
 $('source').textContent=s.source;
 $('heard').textContent=s.text;
 $('heard').lang=s.code;
 $('verdict').textContent=s.actual.pass?'PASS':'HOLD';
 $('verdict').dataset.pass=s.actual.pass;
 $('why').textContent=s.actual.reasons[0]??'All simulated readings passed the applicable rules.';
}
list.onchange=show;
list.selectedIndex=3;
$('next').onclick=()=>{list.selectedIndex=(list.selectedIndex+1)%results.length;show()};
$('total').textContent=results.filter(r=>r.actual.pass===r.pass).length+' of '+results.length+' decisions matched their expected result.';
$('download').href=URL.createObjectURL(new Blob([JSON.stringify({simulated:true,similarity:0.95,results},null,2)],{type:'application/json'}));
show();
