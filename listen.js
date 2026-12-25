'use strict';
const $=id=>document.getElementById(id);
const player=$('audio');
let deck=[],responses=[],url,played=false;
async function read(file){
 if(file.size>5000000) throw Error('Choose files under 5 MB.');
 const ctx=new OfflineAudioContext(1,16000,16000);
 const b=await ctx.decodeAudioData(await file.arrayBuffer());
 if(b.duration>15||b.duration<0.2)throw Error('Each recording must last 0.2 to 15 seconds.');
 const x=new Float32Array(b.length);
 for(let c=0;c<b.numberOfChannels;c++){
  const y=b.getChannelData(c);
  for(let i=0;i<x.length;i++)x[i]+=y[i]/b.numberOfChannels;
 }
 if(!x.some(v=>Math.abs(v)>0.0001))throw Error('One recording is silent.');
 return x;
}
function mix(x,mode){
 const y=x.slice();
 if(mode==='Echo')for(let i=1440;i<x.length;i++)y[i]+=0.46*x[i-1440];
 if(mode==='Noise'){
  let state=20261225;
  const rand=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)+1)/4294967297;
  const z=x.map(()=>Math.sqrt(-2*Math.log(rand()))*Math.cos(2*Math.PI*rand()));
  const power=a=>a.reduce((s,v)=>s+v*v,0);
  const scale=Math.sqrt(power(x)/power(z))*10**(-4/20);
  for(let i=0;i<x.length;i++)y[i]+=scale*z[i];
 }
 const peak=y.reduce((m,v)=>Math.max(m,Math.abs(v)),1);
 return y.map(v=>v/peak);
}
function wav(x){
 const buf=new ArrayBuffer(44+2*x.length),v=new DataView(buf);
 const str=(i,s)=>[...s].forEach((c,k)=>v.setUint8(i+k,c.charCodeAt(0)));
 str(0,'RIFF');str(8,'WAVEfmt ');str(36,'data');
 for(const [i,n] of [[4,buf.byteLength-8],[16,16],[24,16000],[28,32000],[40,x.length*2]])v.setUint32(i,n,true);
 for(const [i,n] of [[20,1],[22,1],[32,2],[34,16]])v.setUint16(i,n,true);
 x.forEach((n,i)=>v.setInt16(44+i*2,Math.round(n*32767),true));
 return new Blob([buf],{type:'audio/wav'});
}
$('files').onsubmit=async e=>{
 e.preventDefault();$('error').textContent='';
 const button=e.submitter||$('files').querySelector('button');
 button.disabled=true;
 try{
  const nums=['na','nb'].map(k=>Number($(k).value));
  if(nums[0]===nums[1])throw Error('Use two different numbers.');
  const clips=await Promise.all(['a','b'].map(k=>read($(k).files[0])));
  if(clips[0].length===clips[1].length&&clips[0].every((x,i)=>x===clips[1][i]))throw Error('Choose two distinct recordings.');
  deck=clips.flatMap((x,i)=>['Clean','Echo','Noise'].map(channel=>({channel,target:nums[i],audio:wav(mix(x,channel))})));
  for(let i=deck.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];
  }
  $('files').reset();$('setup').hidden=true;$('reset').hidden=false;$('test').hidden=false;
  advance();
 }catch(err){$('error').textContent=err.name==='EncodingError'?'Cannot decode this audio. Try WAV.':err.message}
 finally{button.disabled=false}
};
function advance(){
 player.pause();if(url)URL.revokeObjectURL(url);
 played=false;$('save').disabled=$('skip').disabled=true;$('heard').value='';
 if(responses.length===deck.length){
  player.removeAttribute('src');player.load();deck=[];
  $('test').hidden=true;$('report').hidden=false;
  $('score').textContent=responses.filter(r=>r.target===r.heard).length+' of 6 correct';
  responses.forEach((r,i)=>{
   const row=$('body').insertRow();
   for(const x of [i+1,r.channel,r.target,r.heard??'Unclear'])row.insertCell().textContent=x;
   row.lastChild.className=r.target===r.heard?'ok':'miss';
  });return;
 }
 $('counter').textContent='Clip '+(responses.length+1)+' of 6';
 url=URL.createObjectURL(deck[responses.length].audio);player.src=url;
}
player.onended=()=>{
 const ranges=player.played;
 if(ranges.length!==1||ranges.start(0)>.05||ranges.end(0)<player.duration-.05){
  $('error').textContent='Replay from the beginning without skipping.';return;
 }
 $('error').textContent='';played=true;$('save').disabled=$('skip').disabled=false;
};
function record(heard){
 if(!played)return;
 const {target,channel}=deck[responses.length];responses.push({target,channel,heard});advance();
}
$('answer').onsubmit=e=>{e.preventDefault();record(Number($('heard').value))};
$('skip').onclick=()=>record(null);
$('download').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(responses)],{type:'application/json'}));
 a.download='listening-trials.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
$('reset').onclick=()=>location.reload();
