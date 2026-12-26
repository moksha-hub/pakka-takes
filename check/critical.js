// Template checks, not a general language parser.
import {toAsciiDigits} from './numbers.js';
const june=/June|जून|జూన్|ஜூன்|ಜೂನ್|ജൂൺ|জুন|જૂન|ਜੂਨ|ଜୁନ/i;
const july=/July|जुलाई|जुलै|జూలై|ஜூலை|ಜುಲೈ|ജൂലൈ|জুলাই|જુલાઈ|ਜੁਲਾਈ|ଜୁଲାଇ/i;
const negative=/\bnot\b|नहीं|नाही|లేదు|வில்லை|ಇಲ್ಲ|ಟ್ಟಿಲ್ಲ|ಲ್ಲ\b|ലില്ല|ച്ചില്ല|হয়নি|হয়নি|નથી|ਨਹੀਂ|ନାହିଁ/iu;
const affirmative=/\breceived\b|प्राप्त हुआ|प्राप्त झाले|అందింది|பெறப்பட்டது|ಟ್ಟಿತು|ലഭിച്ചു|হয়েছে|হয়েছে|મળી ગઈ|ਪ੍ਰਾਪਤ ਹੋਇਆ|କରାଗଲା/iu;
export function criticalReasons(source,readings){
 const issues=[];
 const id=source.match(/\b(?:code|otp|pin)\s*(?:is|:)?\s*([0-9]+)\b/i)?.[1];
 const due=source.match(/\b(June|July)\b/i)?.[1]?.toLowerCase();
 const receipt=/\bpayment\b.*\bwas (?:not )?received\b/i.test(source);
 for(const r of readings){
  const t=toAsciiDigits(r.text.normalize('NFC'));
  if(id && t.match(/\d+/g)?.join('|')!==id)issues.push(r.label+': code differs or is not a single digit string');
  if(due && (june.test(t)!==(due==='june')||july.test(t)!==(due==='july')))issues.push(r.label+': month differs or is missing');
  if(receipt && (negative.test(t)!==/\bnot\b/i.test(source)||(!negative.test(t)&&!affirmative.test(t))))issues.push(r.label+': receipt status differs or is unclear');
 }
 return issues;
}
