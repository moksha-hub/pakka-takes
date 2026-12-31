import {examples} from './check/challenge.js';
import {compareFields} from './check/invoice.js';
import {createClient} from './check/sarvam.js';
import {el,save,recorder,lock,money,speechFile} from './media.js';

const heard=el('heard'),language=el('lang');
let report,script,source='Example',busy=false;
function amount(id){
 const s=el(id).value.trim();
 return /^[1-9]\d{0,6}$/.test(s)?Number(s):null;
}
function render(){
 const fee=amount('fee'),advance=amount('advance'),code=language.value;
 const text=heard.value.trim(),valid=!!(fee&&advance);
 const {pass,reason,fields}=compareFields(text,code,fee,advance);
 script=valid?examples(code,fee,advance)[0][1]:'';
 el('source').textContent=source;
 el('script').textContent=script||'Enter two valid amounts.';
 el('copy').textContent='Copy script';
 el('replacement').textContent=script;
 el('fix').hidden=!valid||!text||pass;
 const state=!valid||!text?'pending':pass?'ok':'hold';
 el('output').dataset.state=state;
 el('status').textContent=!valid?'Check the invoice':!text?'Awaiting transcript':pass?'Both amounts match':fields?'Hold for correction':'Needs review';
 el('why').textContent=!valid?'Use positive whole rupees with up to seven digits.':!text?'Enter the words from your recording.':pass?'Each charge matches its expected amount.':!fields?'Could not verify two distinct labels. Check for missing charges or unfamiliar wording.':reason==='Prices swapped'?'The delivery fee and advance are reversed.':reason;
 el('jump').textContent=el('status').textContent+' ↓';
 el('results').replaceChildren(...['Delivery fee','Advance'].map((name,i)=>{
  const tr=document.createElement('tr'),n=[fee,advance][i];
  for(const v of [name,money(n),money(fields?.[i])])tr.insertCell().textContent=v;
  if(fields&&fields[i]!==n)tr.lastChild.className='bad';
  return tr;
 }));
 report={language:code,source,transcript:text,expected:{fee,advance},read:fields?{fee:fields[0],advance:fields[1]}:null,
  decision:el('status').textContent,reason:el('why').textContent,scope:'Transcript only. Audio fidelity unverified.',suggestedScript:pass?null:script};
 el('export').disabled=busy||state==='pending';
 el('tts').disabled=el('copy').disabled=busy||!valid;
 el('asr').disabled=busy||!audio.file;
}
function freeze(flag){busy=flag;lock(flag);render()}
const audio=recorder(file=>{
 const link=el('saveAudio');
 link.hidden=!file;
 if(file){
  link.href=el('audio').src;
  const ext={'audio/wav':'wav','audio/x-wav':'wav','audio/webm':'webm','audio/mp4':'m4a','audio/mpeg':'mp3','audio/ogg':'ogg'}[file.type.split(';')[0]]||'audio';
  link.download='pakka-take.'+ext;
 }else link.removeAttribute('href');
 source='';heard.value='';render();
},freeze);
function example(i){
 if(!amount('fee')||!amount('advance')){el('fee').value='610';el('advance').value='650'}
 audio.set(null);
 heard.value=examples(language.value,amount('fee'),amount('advance'))[i][1];
 source='Example';render();
}
document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>example(+b.dataset.s));
for(const id of ['fee','advance'])el(id).oninput=render;
language.onchange=()=>{
 if(source==='Example')example(2);
 else{heard.value='';source='';render()}
};
heard.oninput=()=>{source='Manual';render()};
el('reset').onclick=()=>{
 for(const id of ['fee','advance','key'])el(id).value='';
 audio.set(null);el('cloud').open=false;el('fee').focus();
};
el('forget').onclick=()=>el('key').value='';
el('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(script);el('copy').textContent='Copied'}
 catch{save('payment-script.txt',script)}
};
el('download').onclick=()=>save('payment-script.txt',script);
el('export').onclick=async()=>{
 const snapshot={...report,checkedAt:new Date().toISOString()};
 const clip=audio.file;
 if(clip&&globalThis.crypto?.subtle){
  const hash=await crypto.subtle.digest('SHA-256',await clip.arrayBuffer());
  snapshot.attachment={sha256:Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join(''),bytes:clip.size};
 }
 save('pakka-review.json',snapshot);
};
for(const id of ['tts','asr'])el(id).onclick=async()=>{
 const key=el('key').value.trim();
 if(!key){el('key').focus();el('message').textContent='Enter a Sarvam key first.';return}
 const client=createClient({key});
 freeze(true);
 if(id==='tts')audio.set(null);
 else{heard.value='';source='';render()}
 el('message').textContent='Waiting for Sarvam…';
 try{
  if(id==='tts')audio.set(await client.speak(script,language.value));
  else{
   const wav=await speechFile(audio.file);
   heard.value=await client.transcribe(wav,language.value);
   source='Sarvam ASR';render();
  }
  el('message').textContent='';
 }catch(e){el('message').textContent=e.message||'Request failed. Try manual review.'}
 finally{freeze(false)}
};
example(2);


