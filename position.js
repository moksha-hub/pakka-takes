const el=id=>document.getElementById(id);
const pairs=[[7,60],[15,50],[20,30],[12,22]],positions=['Start','Middle','End'];
for(const n of pairs.flat())el('number').add(new Option(n,n));
let data;
const row=(i,s,n)=>data.find(r=>r.frame===i&&r.style===s&&r.target===n);
function inspect(){
 const box=el('scripts');box.replaceChildren();
 for(const r of data.filter(r=>r.target===+el('number').value&&(el('style').value==='all'||r.style===el('style').value))){
  const card=document.createElement('article'),title=document.createElement('strong');
  title.textContent=positions[r.frame]+' · '+r.style+' · '+r.script.replace(/^<whisper>/,'');card.append(title);
  for(const [label,keys] of [['IndicConformer',['clean','echo']],['Saaras',['audit_clean','audit_echo']]]){
   const p=document.createElement('p');p.textContent=label+' · clean '+(r[keys[0]]??'—')+' / echo '+(r[keys[1]]??'—');card.append(p);
  }
  box.append(card);
 }
}
function render(){
 const test=el('test').value,style=el('style').value;
 const channels=test==='all'?['noise10','noise4','echo','bursts']:[test];
 const voices=style==='all'?['plain','whisper']:[style];
 const totals=[0,0,0],size=channels.length*voices.length;
 let gained=0,lost=0;el('scores').replaceChildren();
 for(const pair of pairs){
  const line=el('scores').insertRow();line.insertCell().textContent=pair.join(' / ');
  const scores=[0,0,0];
  for(const s of voices)for(const c of channels){
   const success=positions.map((_,i)=>pair.every(n=>row(i,s,n)[c]===n));
   if(success[1]&&!success[0])gained++;
   if(success[0]&&!success[1])lost++;
   success.forEach((ok,i)=>scores[i]+=Number(ok));
  }
  scores.forEach((n,i)=>{const cell=line.insertCell();cell.textContent=n+'/'+size;cell.className=n===size?'ok':'miss';totals[i]+=n});
 }
 el('summary').innerHTML='<strong>'+totals.map((n,i)=>positions[i]+' '+n+'/'+(size*4)).join(' &nbsp; · &nbsp; ')+'</strong><p>Moving from start to middle recovered '+gained+' and lost '+lost+' pair comparisons.</p>';
 inspect();
}
fetch('position.json').then(r=>r.json()).then(rows=>{
 data=rows;render();
 for(const id of ['test','style'])el(id).onchange=render;
 el('number').onchange=inspect;
}).catch(()=>el('summary').textContent='Unable to load measurements. Please reload.');
