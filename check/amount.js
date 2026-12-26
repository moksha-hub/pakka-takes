import {predicted, words} from './trial-plan.js';
// Preserve the original six forms. Extend to risky round tens in Kannada rupee scripts only.
const spoken = new Map([
 [120,'ನೂರ ಇಪ್ಪತ್ತು'],[150,'ನೂರ ಐವತ್ತು'],[250,'ಇನ್ನೂರ ಐವತ್ತು'],
 [350,'ಮುನ್ನೂರ ಐವತ್ತು'],[450,'ನಾನೂರ ಐವತ್ತು'],[750,'ಏಳುನೂರ ಐವತ್ತು']
]);
export function amountScript(source, translation, code) {
 if(/\b(code|pin|otp|id)\b/i.test(source)||code!=='kn-IN')return translation;
 const groups=source.match(/\p{Nd}+/gu);
 if(groups?.length!==1||!/^\d{3}$/.test(groups[0]))return translation;
 const n=groups[0];
 const phrase=spoken.get(Number(n)) || (predicted(Number(n)) && words(Number(n)));
 if(!phrase || /(?:[$€£%]|\b(?:usd|eur|dollars?|euros?|account|phone|reference|serial)\b)/i.test(source)
   || /(?:[$€£%]|ಡಾಲರ್|ಯೂರೋ|ಸಾವಿರ|ಲಕ್ಷ|ಕೋಟಿ)/u.test(translation))return translation;
 if(!new RegExp('(?:^|\\s)(?:(?:₹|Rs\\.?|INR)\\s*'+n+'|'+n+'\\s+rupees?)(?=[.!?]?$|\\s)','i').test(source))return translation;
 if(translation.match(/\p{Nd}+/gu)?.join('|')!==n)return translation;
 const pattern=new RegExp('(^|\\s)'+n+'(?=\\s+ರೂಪಾಯಿ(?:ಗಳು|ಗಳ)?(?:[.!?]|\\s|$))','u');
 return translation.replace(pattern,(_,space)=>space+phrase);
}

// Narrow currency check. Silence or unsupported phrasing goes to review.
export function currencyReasons(source,code,readings){
 if(code!=='kn-IN'||!/(?:₹|\b(?:INR|Rs|rupees?)\b)/i.test(source))return [];
 return readings.filter(r=>!/(?:₹|ರೂಪಾಯಿ|ರೂಪಾಯ|ರೂ\.|\b(?:INR|Rs|rupees?)\b)/iu.test(r.text)
   || /[$€£]|ಡಾಲರ್|ಯೂರೋ|\b(?:USD|EUR|dollars?)\b/iu.test(r.text))
   .map(r=>r.label+': Kannada rupee unit missing or conflicting');
}
