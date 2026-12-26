// Frozen before synthesis. Kannada round tens only, two new sentence frames.
const heads={2:'ಇನ್ನೂರ',3:'ಮುನ್ನೂರ',4:'ನಾನೂರ',5:'ಐನೂರ',6:'ಆರುನೂರ',7:'ಏಳುನೂರ',8:'ಎಂಟುನೂರ',9:'ಒಂಬೈನೂರ'};
const tails=['','ಹತ್ತು','ಇಪ್ಪತ್ತು','ಮೂವತ್ತು','ನಲವತ್ತು','ಐವತ್ತು','ಅರವತ್ತು','ಎಪ್ಪತ್ತು','ಎಂಬತ್ತು','ತೊಂಬತ್ತು'];
export function words(n){
 if(!Number.isInteger(n)||n%10||n%100===0||n<210||n>990)return null;
 return heads[Math.floor(n/100)]+' '+tails[n%100/10];
}
export function predicted(n){return !!words(n)&&![40,80].includes(n%100)}
export const amounts=[210,320,430,540,650,760,870,980,290,410,520,630,740,850,960,270,380,490,610,720,830,940,550,360,470,580,690];
export const frames={delivery:'ವಿತರಣಾ ಶುಲ್ಕ # ರೂಪಾಯಿ ಆಗಿದೆ.',deposit:'ಮುಂಗಡವಾಗಿ # ರೂಪಾಯಿ ಪಾವತಿಸಿ.'};
export const plan=amounts.flatMap(n=>Object.entries(frames).flatMap(([frame,t])=>['digits','words'].map(form=>({id:frame+'-'+n+'-'+form,frame,n,form,script:t.replace('#',form==='words'?words(n):String(n))}))));
