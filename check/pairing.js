export function pairRows(rows){
  const pairs=new Map();
  for(const r of rows.filter(r=>r.group==='numbers')){
    const key=JSON.stringify([r.code,r.variant,r.announcement]);
    if(!pairs.has(key)) pairs.set(key,{});
    const pair=pairs.get(key);
    if(!['latest','flash'].includes(r.model)||pair[r.model]||typeof r.first?.pass!=='boolean') throw Error('Invalid or duplicate result');
    pair[r.model]=r;
  }
  return Array.from(pairs.values(),p=>{
    if(!p.latest||!p.flash) throw Error('Missing counterpart');
    p.group=Number(p.latest.first.pass)*2+Number(p.flash.first.pass);
    return p;
  });
}
