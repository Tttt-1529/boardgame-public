import {placement,ROWS,COLS} from '../public/celadon-cabinet/engine.mjs';

export function pilot(v){
 const p=v.players[v.active];
 if(v.step==='gift'){
  let best=null;
  for(const a of v.legal){
   const shadow={...v,step:'place',held:a.id};
   let max=-1;
   for(let i=0;i<ROWS*COLS;i++){
    const p=placement(shadow,i);if(p)max=Math.max(p.points*3+Number(p.seal),max);
   }
   if(!best||max<best.max)best={a,max};
  }
  return best?.a;
 }
 if(!p.swapped){
  const a=v.legal.find(x=>x.kind==='swap');if(a)return a;
 }
 let best=null;
 for(const a of v.legal)if(a.kind==='place'){
  const m=placement(v,a.at),value=m.points*6+Number(m.seal)*2-((a.at%COLS===0||a.at%COLS===COLS-1)?0:.1);
  if(!best||value>best.value)best={a,value};
 }
 return best?.a;
}
