const el=id=>document.getElementById(id);
const labels={noise10:'IndicConformer · +10 dB',noise4:'IndicConformer · +4 dB',echo:'IndicConformer · Echo',bursts:'IndicConformer · Bursts',audit_clean:'Saaras · Clean',audit_noise4:'Saaras · +4 dB',clean:'Selection check · Clean',phone:'Selection check · 8 kHz'};
const names=['plain','whisper','shout','happy'];
let focus=9, rows, rev=0;
const pass=r=>r.clean===r.target && r.phone===r.target;
for(const [value,label] of Object.entries(labels))el('channel').add(new Option(label,value));
function render(){
 const c=el('channel').value, totals=[0,0,0];
 const grid=el('grid');
 grid.innerHTML='<span>Pair</span>'+names.map(n=>'<span>'+n+'</span>').join('');
 for(let i=0;i<4;i++){
  for(const [j,style] of names.entries()){
   const id=4*i+j;
   const sides=[0,1].map(side=>[1,2].map(t=>rows[i+'-'+style+'-'+side+'-'+t]));
   const picks=sides.map(s=>!pass(s[rev]) && pass(s[1-rev]) ? 1-rev:rev);
   const pair=sides.map(s=>s[0].target).join(' / ');
   if(!j)grid.insertAdjacentHTML('beforeend','<span>'+pair+'</span>');
   const ok=[0,1,2].map(m=>sides.every((s,k)=>s[m===2?picks[k]:m][c]===s[0].target));
   ok.forEach((v,k)=>totals[k]+=Number(v));
   const kind=ok[rev]?(ok[2]?'ok':'loss'):(ok[2]?'gain':'miss');
   const b=document.createElement('button');
   b.className=kind;b.textContent={ok:'✓',gain:'+',loss:'−',miss:'×'}[kind];
   b.setAttribute('aria-label',pair+' '+style+' '+kind);b.setAttribute('aria-pressed',id===focus);
   b.onclick=()=>{focus=id;render();el('grid').querySelector('[aria-pressed=true]').focus({preventScroll:true})};grid.append(b);
   if(id===focus){
    el('detail').innerHTML='<small>'+style+' · '+pair+'</small><h2 lang="hi"></h2><table><thead><tr><th>Target</th><th>Take 1</th><th>Take 2</th><th>Pick</th></tr></thead><tbody>'+
    sides.map((s,k)=>'<tr><td>'+s[0].target+'</td>'+s.map(r=>'<td>'+(r[c]??'—')+'</td>').join('')+'<td>T'+(1+picks[k])+'</td></tr>').join('')+'</tbody></table><p id="why"></p><p>— No single number parsed. Numbers are machine readings.</p>';
    el('detail').querySelector('h2').textContent=sides.map(s=>s[0].script.replace(/^<[^>]+>/,'')).join(' / ');
    el('why').textContent=sides.map((s,k)=>s[0].target+' → '+(picks[k]===rev?'kept':'switched')+' (clean '+(s[rev].clean??'—')+', phone '+(s[rev].phone??'—')+')').join(' · ');
   }
  }
 }
 el('stats').innerHTML=totals.map((v,i)=>'<div><small>'+['Take 1','Take 2','Selected'][i]+'</small><b>'+v+'/16</b></div>').join('');
 el('legend').nextSibling.textContent=' Choose a cell. Symbols compare take '+(1+rev)+' with the selection.';
}
el('channel').value='echo';el('channel').onchange=render;
el('flip').onchange=e=>{rev=+e.target.checked;render()};
fetch('results.json').then(r=>r.json()).then(data=>{rows=Object.fromEntries(data.map(r=>[r.id,r]));render()}).catch(()=>el('detail').textContent='Could not load results. Serve the folder over HTTP and reload.');

