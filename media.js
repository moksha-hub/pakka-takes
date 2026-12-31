export const el=id=>document.getElementById(id);
export const money=n=>n?'₹'+n.toLocaleString('en-IN'):'—';
export function save(name,data){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([typeof data==='string'?data:JSON.stringify(data,null,2)],{type:typeof data==='string'?'text/plain':'application/json'}));
 a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
export function recorder(change,lock){
 let clip=null,rec;
 const msg=text=>el('message').textContent=text;
 function set(file){
  const player=el('audio');
  player.pause();
  if(player.src)URL.revokeObjectURL(player.src);
  player.removeAttribute('src');player.load();
  clip=file;
  if(file)player.src=URL.createObjectURL(file);
  el('remove').hidden=player.hidden=!file;
  msg('');change(file);
 }
 el('audio').onerror=()=>{if(clip)msg('Cannot play this file. Choose a WAV or MP3 recording.')};
 el('open').onclick=()=>el('file').click();
 el('file').onchange=e=>{
  const f=e.target.files[0];e.target.value='';
  if(!f)return;
  set(null);
  if(!f.size||f.size>4900000)return msg('Choose a nonempty audio file under 4.9 MB.');
  set(f);
 };
 el('remove').onclick=()=>set(null);
 const mic=el('mic');
 mic.onclick=async()=>{
  if(rec?.state==='recording'){rec.stop();mic.disabled=true;return}
  let stream,timer;
  lock(true);set(null);msg('Allow microphone access to begin.');
  function finish(){
   clearInterval(timer);stream?.getTracks().forEach(t=>t.stop());rec=null;
   mic.textContent='● Record';lock(false);
  }
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:true});
   rec=new MediaRecorder(stream);
   const chunks=[];
   rec.ondataavailable=e=>chunks.push(e.data);
   rec.onstop=()=>{
    const type=rec.mimeType||chunks[0]?.type||'audio/webm';
    const blob=new File(chunks,'take.'+type.split('/')[1].split(';')[0],{type});
    finish();
    if(blob.size)set(blob);else msg('Empty recording. Try again.');
   };
   rec.start();mic.disabled=false;msg('');
   let left=18;mic.textContent='Stop · 18s';
   timer=setInterval(()=>{mic.textContent='Stop · '+(--left)+'s';if(!left&&rec?.state==='recording')rec.stop()},1000);
  }catch{finish();msg('Microphone unavailable. Allow access or choose a file.')}
 };
 return {set,get file(){return clip}};
}
export function lock(active){
 document.querySelectorAll('input,select,button,textarea').forEach(x=>x.disabled=active);
}

// Chromium can report Infinity for microphone WebM. Decode actual samples
// before billing and send a bounded, mono PCM file with a real WAV header.
export async function speechFile(blob){
 const ctx=new AudioContext({sampleRate:16000});
 try{
  const decoded=await ctx.decodeAudioData(await blob.arrayBuffer());
  if(decoded.duration>20||decoded.duration<0.25)throw Error('Choose a clip between 0.25 and 20 seconds.');
  const buffer=new ArrayBuffer(44+2*decoded.length),d=new DataView(buffer);
  const word=(o,s)=>[...s].forEach((c,i)=>d.setUint8(o+i,c.charCodeAt(0)));
  word(0,'RIFF');word(8,'WAVEfmt ');word(36,'data');
  for(const [o,v] of [[4,buffer.byteLength-8],[16,16],[24,decoded.sampleRate],[28,2*decoded.sampleRate],[40,buffer.byteLength-44]])d.setUint32(o,v,true);
  for(const [o,v] of [[20,1],[22,1],[32,2],[34,16]])d.setUint16(o,v,true);
  const channels=Array.from({length:decoded.numberOfChannels},(_,i)=>decoded.getChannelData(i));
  let peak=0;
  for(let i=0;i<decoded.length;i++){
   let v=0;
   for(const channel of channels)v+=channel[i]/channels.length;
   peak=Math.max(peak,Math.abs(v));
   d.setInt16(44+i*2,Math.max(-32768,Math.min(32767,Math.round(v*32768))),true);
  }
  if(peak<.001)throw Error('No audible signal. Check your microphone.');
  return new File([buffer],'take.wav',{type:'audio/wav'});
 }finally{await ctx.close()}
}
