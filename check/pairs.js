import {pairRows} from './pairing.js';
const $=id=>document.getElementById(id);
const langs={kn:'Kannada',ml:'Malayalam',bn:'Bengali',hi:'Hindi',te:'Telugu',ta:'Tamil',od:'Odia',pa:'Punjabi',mr:'Marathi',gu:'Gujarati'};
function add(parent,tag,text){
  const el=document.createElement(tag);
  el.textContent=text;
  parent.append(el);
  return el;
}
function render(p){
  $('pair').replaceChildren();
  for(const model of ['latest','flash']){
    const r=p[model],card=add($('pair'),'article','');
    add(card,'header',model==='latest'?'Sarvam’s latest TTS model':'Bulbul v4 Flash');
    for(const [label,run] of [['First take',r.first],['Retry',r.repair]]){
      if(!run) continue;
      const line=add(card,'p',label+' · ');
      add(line,'b',run.pass?'PASS':'HOLD').className=run.pass?'':'hold';
      add(card,'small','Script · '+run.script);
      for(const reading of run.readings) add(card,'p',reading.label+' → '+(reading.numbers.join(', ')||'no number extracted'));
      const more=add(card,'details','');
      add(more,'summary','Transcripts and reasons');
      for(const x of run.readings) add(more,'p',x.label+' · '+x.text);
      for(const reason of run.reasons) add(more,'p',reason);
    }
  }
  $('note').textContent=p.group===0?'Both held the first take. Check whether the retry resolved each mismatch.':p.group===3?'Both passed the automated checks.':'Only one model’s pipeline held this prompt. An extraction error can cause this difference.';
}
try{
  const pairs=pairRows(await (await fetch('stress.json')).json());
  if(pairs.length!==80) throw Error('Incomplete study');
  const menu=$('prompt');
  for(const [i,title] of ['Both held','Latest held only','Flash held only','Both passed'].entries()){
    const group=pairs.filter(p=>p.group===i).sort((a,b)=>Number(b.latest.variant==='odd_hundred')-Number(a.latest.variant==='odd_hundred'));
    const btn=add($('groups'),'button','');
    add(btn,'strong',group.length);
    btn.append(title);
    btn.onclick=()=>{
      for(const b of $('groups').children)b.setAttribute('aria-pressed',String(b===btn));
      menu.replaceChildren();
      for(const {latest:r} of group)add(menu,'option',langs[r.code.slice(0,2)]+' · '+r.announcement);
      menu.onchange=()=>render(group[menu.selectedIndex]);
      render(group[0]);
    };
  }
  $('groups').firstChild.click();
}catch(e){$('note').textContent='Could not verify all 80 pairs. Reload or inspect the raw measurements.';}
