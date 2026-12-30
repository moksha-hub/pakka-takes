// Deterministic fixtures exercise the actual live decision path without any API calls.
import {examples} from './challenge.js';
import {runCheck} from './pipeline.js';

const bill='The delivery fee is 610 rupees. The advance payment is 650 rupees.';
const fee='The fee is 150 rupees.';
const cases=[
 ['Currency changed',fee,'शुल्क 150 डॉलर है।',false],
 ['Extra spoken charge',fee,'शुल्क 150 रुपये है और पचास रुपये अतिरिक्त।',false],
 ['Month changed','Pay by August 15.','15 सितंबर तक भुगतान करें।',false],
 ['Date preserved','Pay by August 15.','15 अगस्त तक भुगतान करें।',true],
 ['Leading zeros lost','Your code is 007.','आपका कोड 7 है।',false],
 ['Correct fee',fee,'शुल्क १५० रुपये है।',true],
 ['Wrong amount',fee,'शुल्क 100 रुपये है।',false],
 ['Missing unit',fee,'शुल्क 150 है।',false],
].map(([title,source,text,pass])=>({title,source,text,pass,code:'hi-IN'}));

export const scenarios=['hi-IN','te-IN','kn-IN'].flatMap(code=>
 examples(code,610,650).map(([title,text,pass])=>({code,title,source:bill,text,pass}))
).concat(cases);

export async function simulate({source,text,code},overrides={}){
 const {audio,...mock}=overrides;
 const client={
  translate:async()=>text, speak:async()=>null, transcribe:async()=>text,
  dictate:async()=>({raw:text,finished:text,degraded:false}),
  sameMeaning:async()=>0.95,spellNumbers:async()=>null,readNumbers:async()=>null,
  ...mock
 };
 return (await runCheck({client,announcement:source,code,audio})).verdict;
}
