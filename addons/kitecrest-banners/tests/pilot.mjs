import {IDS,WEIGHTS,rank} from '../public/kitecrest-banners/engine.mjs';

export function pilot(v){
 const i=v.active,p=v.players[i];
 // Cover the one-time offer on a genuine open lane, then prioritize strong current formations.
 const strategy=v.turn>=4&&!p.shift?v.legal.filter(a=>a.kind==='shift'):v.legal.filter(a=>a.kind==='launch');
 const list=strategy.length?strategy:v.legal;
 let best=null;
 for(const a of list){
  const lane=v.lanes[a.lane], cards=[...lane.sides[i],a.id], opp=lane.sides[1-i];
  const heights=cards.map(id=>IDS[id]), same=heights.every(c=>c.f===heights[0].f), equal=heights.every(c=>c.n===heights[0].n);
  const nums=heights.map(c=>c.n).sort((a,b)=>a-b),near=nums.at(-1)-nums[0]===nums.length-1;
  const pivot=a.kind==='shift'?.6:0;
  let val=(cards.length===3?rank(cards).kind*2+3:same?4:equal?4:near?3:1)+WEIGHTS[a.lane]+cards.length*.82+nums.reduce((a,b)=>a+b,0)*.15-pivot;
  if(cards.length===3&&opp.length===3){
   const rr=rank(cards),x=rank(opp);val+=rr.kind>x.kind||rr.kind===x.kind&&rr.sum>x.sum?5:-5;
  }
  if(!best||best.val<val)best={val,a};
 }
 return best?.a;
}
