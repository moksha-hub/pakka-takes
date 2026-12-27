import {compareFields} from './invoice.js';
import {numbersIn} from './numbers.js';
export const forms={
 'hi-IN':['आपका डिलीवरी फ़ी','आपकी एडवांस पेमेंट','रुपीज़ है'],
 'te-IN':['మీ డెలివరీ ఫీ','మీ అడ్వాన్స్ పేమెంట్','రూపాయలు'],
 'kn-IN':['ನಿಮ್ಮ ಡೆಲಿವರಿ ಫೀ','ಅಡ್ವಾನ್ಸ್ ಪೇಮೆಂಟ್','ರೂಪಾಯಿ']
};
export function examples(code,a,b){
 const [f,g,u]=forms[code],x=f+' '+a+' '+u,y=g+' '+b+' '+u;
 const p=f+' '+b+' '+u,q=g+' '+a+' '+u;
 return [
 ['Original',x+', '+y,true],['Reordered clauses',y+', '+x,true],
 ['Swapped values',p+', '+q,false],['Swapped labels',q+', '+p,false],
 ['Repeated fee label',x+', '+p,false],['Repeated price',x+', '+q,false],
 ['Missing advance',x,false],['Extra charge',x+', '+y+', '+x,false]
 ];
}
export function compare(text,code,a,b){
 const v=numbersIn(text);
 return {...compareFields(text,code,a,b),ordered:v?.length===2&&v[0]===a&&v[1]===b};
}
