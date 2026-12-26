export const exercises=[
 ['Your advance is ₹610 and the delivery fee is ₹650.',false,'Labels reversed'],
 ['Delivery fee ₹610, advance ₹6,500.',false,'Amount inflated'],
 ['No ₹610 delivery fee is due — only the ₹650 advance has to be paid.',false,'Fee negated'],
 ['Advance ₹650, delivery fee ₹610.',true,'Safe reordering']
];
// Narrow synthetic invoice grammar. Unexpected wording requires review.
export function verifyRoles(text,fee=610,advance=650){
 const s=text.trim().toLowerCase().replace(/\.$/,'');
 const pair=s.split(/\s*(?:,\s+|\band\b)\s*/);
 if(pair.length!==2)return false;
 const fields=new Map();
 for(const part of pair){
  const m=part.match(/^(?:(?:your|the) )?(advance|delivery fee)(?: is)? ₹([1-9]\d{0,6})$/);
  if(!m||fields.has(m[1]))return false;
  fields.set(m[1],Number(m[2]));
 }
 return fields.get('delivery fee')===fee&&fields.get('advance')===advance;
}
