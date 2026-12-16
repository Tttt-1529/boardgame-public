// Deterministic evaluation for exercising the actual browser UI, not an AI opponent.
import {isPool,move,plays} from '../public/avian-tide-mirrors/engine.mjs';
const CORNERS=[0,5,30,35];
export function pilot(g,salt=17){
 const i=g.active;
 const ranked=g.legal.map(a=>({a,rank:a.flips.length+(CORNERS.includes(a.at)?12:0)+(isPool(a.at)?3:0)+a.flips.filter(x=>isPool(x)).length*1.5+(((g.n*11+a.at*67)*salt)%81)/81}));
 ranked.sort((a,b)=>b.rank-a.rank);
 const a=ranked[0]?.a;if(!a)return null;
 let shield=null;
 if(!g.players[i].spent){
  const candidates=a.flips.map(at=>{
   const next=move(g,i,{kind:'reflect',at:a.at,shield:at});
   return {at,n:next.phase==='playing'?plays(next,1-i).length:0};
  }).sort((a,b)=>a.n-b.n);
  shield=candidates[0]?.at??null;
 }
 return {kind:'reflect',at:a.at,shield};
}
