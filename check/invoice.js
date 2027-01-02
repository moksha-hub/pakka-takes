import {toAsciiDigits} from './numbers.js';
// Strictly bounded patterns for the recorded fee/advance templates.
const templates={
 'te-IN':{
 labels:['మీ డెలివరీ ఫీ','మీ అడ్వాన్స్ పేమెంట్'],units:['రూపాయలు'],
 words:['ఆరు-వందల-పది','ఆరు-వందల-యాభై'],
 closing:['మీరు పేమెంట్ చేసే ముందు దయచేసి రెండు మొత్తాలను సరిచూసుకోండి']},
 'hi-IN':{
 labels:['आपका डिलीवरी फ़ी','आपकी एडवांस पेमेंट'],units:['रूपीज़ है','रुपीज़ है'],
 words:['छह-सौ-दस','छह-सौ-पचास'],
 closing:['अदायगी करने से पहले, दोनों रक़म की ठीक से जाँच कर लें','अदायगी करने से पहले दोनों रकम की ठीक से जाँच कर लें']},
 'kn-IN':{
 labels:['ನಿಮ್ಮ ಡೆಲಿವರಿ ಫೀ','ಅಡ್ವಾನ್ಸ್ ಪೇಮೆಂಟ್'],units:['ರೂಪಾಯಿ'],
 words:['ಆರುನೂರ ಹತ್ತು','ಆರುನೂರ ಐವತ್ತು'],
 closing:['ಪಾವತಿಸುವ ಮುನ್ನ ದಯವಿಟ್ಟು ಪರಿಶೀಲಿಸಿ']}
};
const clean=s=>toAsciiDigits(s.normalize('NFC')).trim().replace(/\s+/gu,' ');
// Validate grouping before stripping separators so a typo cannot change the charge.
export function wholeRupees(input){
 if(typeof input!=='string'||input.length>32)return null;
 const digits=toAsciiDigits(input.trim()).replace(/^₹[ \u00a0]?/u,'');
 if(!/^(?:[1-9]\d{0,6}|[1-9]\d{0,2},\d{3}|[1-9]\d?,\d{2},\d{3}|[1-9],\d{3},\d{3})$/.test(digits))return null;
 return Number(digits.replaceAll(',',''));
}
export function parseInvoice(text,code){
 if(typeof text!=='string'||!Object.hasOwn(templates,code))return null;
 const t=templates[code];
 let body=clean(text).replace(/[।.]$/u,'');
 for(const ending of t.closing.map(clean)){
  if(body.endsWith(' '+ending)){
   body=body.slice(0,-ending.length).trim().replace(/[।.,]$/u,'');
   break;
  }
 }
 const parts=body.split(/[।.,] +/u);
 if(parts.length!==2)return null;
 const fields=[];
 for(const part of parts){
  const i=t.labels.map(clean).findIndex(l=>part.startsWith(l+' '));
  if(i<0||fields[i]!==undefined)return null;
  let token=part.slice(clean(t.labels[i]).length+1);
  if(token.startsWith('₹')){
   fields[i]=wholeRupees(token);
   if(fields[i]===null)return null;
   continue;
  }
  else{
   const unit=t.units.map(clean).find(u=>token.endsWith(' '+u));
   if(!unit)return null;
   token=token.slice(0,-unit.length-1);
  }
  const j=t.words.map(clean).indexOf(token);
  fields[i]=j<0?wholeRupees(token):[610,650][j];
  if(fields[i]===null)return null;
 }
 return fields;
}
export function checkInvoice(row){
 const readings=['captions','transcript','dictation'].map(label=>{
  const hits=row.stages.filter(s=>s.label===label);
  return hits.length===1?parseInvoice(hits[0].text,row.code):null;
 });
 return {readings,pass:row.degraded===false&&row.stages.length===3&&readings.every(x=>x?.[0]===610&&x[1]===650)};
}

export function compareFields(text,code,fee,advance){
 const fields=parseInvoice(text,code);
 const valid=[fee,advance].every(n=>Number.isSafeInteger(n)&&n>0&&n<=9999999);
 const pass=valid&&fields?.[0]===fee&&fields[1]===advance;
 return {pass,fields,reason:!valid?'Invalid invoice':!fields?'Unrecognized template':pass?'Both labels match':
 fields[0]===advance&&fields[1]===fee?'Prices swapped':
 ['Fee','Advance'].flatMap((name,i)=>fields[i]===[fee,advance][i]?[]:[name+' expected ₹'+[fee,advance][i]+', read ₹'+fields[i]]).join(' · ')};
}
