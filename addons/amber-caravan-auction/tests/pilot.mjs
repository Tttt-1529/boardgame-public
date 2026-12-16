import {crate,strength} from '../public/amber-caravan-auction/engine.mjs';
export function pilot(g,seat,s=0){
 const offers=g.legal.filter(a=>a.kind==='bid');
 if(g.phase==='auction'){
  const diff=crate(g.market[1]).quality-crate(g.market[0]).quality,mood=(s+seat+g.round)%3;
  const budget=Math.min(g.players[seat].cash,2+Math.floor(diff/2)+mood);
  return offers.find(a=>a.coins>=Math.min(budget,g.high+1+mood)&&a.coins<=budget)
    ??offers.find(a=>a.coins<=budget)??g.legal.find(a=>a.kind==='drop');
 }
 if(g.phase==='dispatch'){
  return g.legal.slice().sort((a,b)=>
   (strength(b.id,g.port)+(g.port.high-g.port.low>=5?0:crate(b.id).tag===g.port.tag?2:0))-
   (strength(a.id,g.port)+(g.port.high-g.port.low>=5?0:crate(a.id).tag===g.port.tag?2:0)))[0];
 }
 return null;
}
