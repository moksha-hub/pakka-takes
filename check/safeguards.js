import {compareFields} from './invoice.js';
import {numbersIn,toAsciiDigits} from './numbers.js';

// Full month names. Avoid reading the verb "may" as a date.
const names=[
 'January जनवरी जानेवारी జనవరి ஜனவரி ಜನವರಿ ജനുവരി জানুয়ারি જાન્યુઆરી ਜਨਵਰੀ ଜାନୁଆରୀ',
 'February फरवरी फ़रवरी फेब्रुवारी ఫిబ్రవరి பிப்ரவரி ಫೆಬ್ರವರಿ ഫെബ്രുവരി ফেব্রুয়ারি ફેબ્રુઆરી ਫਰਵਰੀ ଫେବୃଆରୀ',
 'March मार्च మార్చి மார்ச் ಮಾರ್ಚ್ മാർച്ച് মার্চ માર્ચ ਮਾਰਚ ମାର୍ଚ୍ଚ',
 'April अप्रैल एप्रिल ఏప్రిల్ ஏப்ரல் ಏಪ್ರಿಲ್ ഏപ്രിൽ এপ্রিল એપ્રિલ ਅਪ੍ਰੈਲ ଏପ୍ରିଲ',
 'May मई मे మే மே ಮೇ മേയ് মে મે ਮਈ ମେ',
 'June जून జూన్ ஜூன் ಜೂನ್ ജൂൺ জুন જૂન ਜੂਨ ଜୁନ',
 'July जुलाई जुलै జూలై ஜூலை ಜುಲೈ ജൂലൈ জুলাই જુલાઈ ਜੁਲਾਈ ଜୁଲାଇ',
 'August अगस्त ऑगस्ट ఆగస్టు ஆகஸ்ட் ಆಗಸ್ಟ್ ഓഗസ്റ്റ് আগস্ট ઓગસ્ટ ਅਗਸਤ ଅଗଷ୍ଟ',
 'September सितंबर सितम्बर सप्टेंबर సెప్టెంబర్ செப்டம்பர் ಸೆಪ್ಟೆಂಬರ್ സെപ്റ്റംബർ সেপ্টেম্বর સપ્ટેમ્બર ਸਤੰਬਰ ସେପ୍ଟେମ୍ବର',
 'October अक्टूबर ऑक्टोबर అక్టోబర్ அக்டோபர் ಅಕ್ಟೋಬರ್ ഒക്ടോബർ অক্টোবর ઑક્ટોબર ਅਕਤੂਬਰ ଅକ୍ଟୋବର',
 'November नवंबर नवम्बर नोव्हेंबर నవంబర్ நவம்பர் ನವೆಂಬರ್ നവംബർ নভেম্বর નવેમ્બર ਨਵੰਬਰ ନଭେମ୍ବର',
 'December दिसंबर दिसम्बर डिसेंबर డిసెంబర్ டிசம்பர் ಡಿಸೆಂಬರ್ ഡിസംബർ ডিসেম্বর ડિસેમ્બર ਦਸੰਬਰ ଡିସେମ୍ବର'
];
const months=new Map(names.flatMap((row,i)=>row.normalize('NFC').toLowerCase().split(' ').map(word=>[word,i])));
function calendar(text){
 const tokens=text.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}]+/gu)??[];
 return tokens.filter(x=>months.has(x)).map(x=>months.get(x));
}
export function monthMismatch(source,text){
 const expected=calendar(source.replace(/\bmay\b(?!\s+\d)/gi,(word,i,s)=>/\d\s+$/.test(s.slice(0,i))?word:''));
 return expected.length>0 && (expected.length!==1 || calendar(text).join()!==expected.join());
}

// Parse both labels from the English reference, without assuming which price comes first.
const field=/^(?:the |your )?(delivery fee|advance(?: payment)?)\s+(?:is\s+)?(?:((?:₹|rs\.?|inr)\s*)?([1-9]\d{0,6})(\s+rupees?)?)$/i;
export const isInvoice=source=>/\bdelivery fee\b/i.test(source)&&/\badvance\b/i.test(source);
export function invoiceReasons(source,code,readings){
 if(!isInvoice(source))return [];
 const parts=source.trim().replace(/[.!]$/,'').split(/\s*(?:[.,;]|\band\b)\s*/i);
 const values=new Map();
 for(const part of parts){
  const hit=field.exec(part);
  if(hit && (hit[2]||hit[4]))values.set(hit[1].toLowerCase().split(' ')[0],Number(hit[3]));
 }
 if(parts.length!==2||values.size!==2)return ['Unsupported delivery fee and advance wording. Check both charges manually.'];
 return readings.flatMap(r=>{
  const result=compareFields(r.text,code,values.get('delivery'),values.get('advance'));
  return result.pass?[]:[r.label+': '+result.reason];
 });
}

const rupee=/₹|\b(?:INR|Rs|rupees?)\b|रुप[यएै]|रूप[यएै]|रु\.|रुपीज़?|रूपीज़?|రూపాయ|ரூபா|ರೂಪಾಯ|ರೂ\.|രൂപ|রুপি|રૂપિય|ਰੁਪ[ਏੈਿ]|ଟଙ୍କା|ଟଂକା/giu;
const foreign=/[$€£¥%]|\b(?:USD|EUR|GBP|dollars?|euros?|pounds?|percent)\b|डॉलर|डालर|यूरो|पाउंड|డాలర్|యూరో|டாலர்|யூரோ|ಡಾಲರ್|ಯೂರೋ|ഡോളർ|യൂറോ|ডলার|ইউরো|ડોલર|યુરો|ਡਾਲਰ|ਯੂਰੋ|ଡଲାର|ୟୁରୋ/iu;
const extra=/\b(?:extra|additional|plus|minus|another|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand)\b|अतिरिक्त|अलग से|बीस|तीस|चालीस|पचास|साठ|सत्तर|अस्सी|नब्बे|अधिक शुल्क|ಹೆಚ್ಚುವರಿ|అదనంగా|கூடுதல்|കൂടുതൽ|অতিরিক্ত|વધારાના|ਵਾਧੂ|ଅତିରିକ୍ତ/iu;
export function currencyReasons(source,code,readings){
 if(!source.match(rupee))return [];
 if(foreign.test(source)||/[−-]\s*₹?\s*\d/u.test(source))return ['Mixed units or signed prices require review.'];
 const count=numbersIn(source).length;
 return readings.flatMap(r=>{
  const t=toAsciiDigits(r.text.normalize('NFC'));
  const units=t.match(rupee)?.length??0;
  if(!units||foreign.test(t)||/[−-]\s*₹?\s*\d/u.test(t))return [r.label+': rupee unit missing or conflicting'];
  if(units>count || (count===1 && /\d/.test(t) && extra.test(t)))
   return [r.label+': possible extra charge or mixed amount'];
  return [];
 });
}
