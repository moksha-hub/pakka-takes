export function comparePrices(rows,views,form,cleanOnly=false){
  const offers=new Map();
  for(const r of rows.filter(x=>x.form===form)){
    const n=r.n??r.amount, frame=r.frame??r.context;
    if(!offers.has(n))offers.set(n,new Map());
    const group=offers.get(n);
    if(group.has(frame)) throw Error('Duplicate reading');
    const numbers=r.heard.match(/[0-9]+/g)??[];
    group.set(frame,{id:r.id,num:numbers.length===1?Number(numbers[0]):null});
  }
  const keys=[...offers.keys()].sort((a,b)=>a-b),pairs=[];
  for(const a of keys)for(const b of keys){
    if(a>=b)continue;
    const matches=[],reference=[];
    if(offers.get(a).size!==2||offers.get(b).size!==2)throw Error('Incomplete pair');
    for(const [frame,x] of offers.get(a)){
      const y=offers.get(b).get(frame);
      reference.push([x.num,y.num]);
      for(const channel of cleanOnly?['clean']:['clean','phone','echo','noise10','noise4']){
        const l=views[channel][x.id].trim(),r=views[channel][y.id].trim();
        if(l&&l===r)matches.push({frame,channel,text:l});
      }
    }
    pairs.push({a,b,matches,reference,label:reference.every(([x,y])=>x!==null&&x===y)});
  }
  return pairs;
}
