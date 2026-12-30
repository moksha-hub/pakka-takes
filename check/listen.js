import {toAsciiDigits} from './numbers.js';

const $=id=>document.getElementById(id);
let clips=[], url, listenId, ready=false;
const answers=[];
const sha=async file=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),
 b=>b.toString(16).padStart(2,'0')).join('');

$('files').onchange=async e=>{
 const files=[...e.target.files];
 e.target.value='';
 if(!files.length)return;
 $('files').disabled=true;
 try{
  if(files.length>108||files.some(f=>f.size>2000000))throw Error('Choose up to 108 trial WAV files, each under 2 MB.');
  const trial=await (await fetch('transfer.json')).json();
  const allowed=new Set(trial.map(r=>r.sha256)), picked=new Map();
  for(const file of files){
   const hash=await sha(file);
   if(!allowed.has(hash)||picked.has(hash))throw Error('Unknown or repeated recording. Check the selection and try again.');
   picked.set(hash,file);
  }
  clips=[...picked];
  for(let i=clips.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [clips[i],clips[j]]=[clips[j],clips[i]];
  }
  listenId=crypto.randomUUID();
  $('setup').hidden=true;
  $('review').hidden=false;
  show();
 }catch(err){$('status').textContent=err.message}
 finally{$('files').disabled=false}
};
function show(){
 ready=false;
 $('save').disabled=$('skip').disabled=true;
 $('price').value='';
 const n=answers.length;
 const player=$('audio');
 if(url)URL.revokeObjectURL(url);
 if(n===clips.length){
  player.removeAttribute('src');
  $('review').hidden=true;
  $('done').hidden=false;
  $('export').focus();
  return;
 }
 $('count').textContent='Clip '+(n+1)+' of '+clips.length;
 $('progress').max=clips.length;
 $('progress').value=n;
 $('hint').textContent='Listen to the whole recording first. Replay if needed.';
 url=URL.createObjectURL(new Blob([clips[n][1]],{type:'audio/wav'}));
 player.src=url;
 player.focus();
}
$('audio').onended=()=>{
 if($('audio').currentSrc!==url)return;
 ready=true;
 $('save').disabled=$('skip').disabled=false;
 $('hint').textContent='Enter digits or choose Unclear. Do not guess.';
 $('price').focus();
};
$('audio').onerror=()=>{$('hint').textContent='Playback failed. Export any completed answers and check the file.'};
function save(amount){
 if(!ready)return;
 answers.push({sha256:clips[answers.length][0],amount});
 const out=$('export');
 if(out.href)URL.revokeObjectURL(out.href);
 out.href=URL.createObjectURL(new Blob([JSON.stringify({listenId,total:clips.length,answers})],{type:'application/json'}));
 out.hidden=false;
 out.textContent='Download '+answers.length+' answers';
 show();
}
$('answer').onsubmit=e=>{e.preventDefault();save(Number(toAsciiDigits($('price').value)))};
$('skip').onclick=()=>save(null);
