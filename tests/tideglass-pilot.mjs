// An acceptance pilot using public player state only; not a gameplay feature.
import {CARDS,CHARTERS,HUES,TYPES,GOALS} from '../public/tideglass/engine.mjs';
function costLeft(c,p,add={}){
 let n=0;for(const k of [...HUES,'pearl'])n+=Math.max(0,(c.cost[k]??0)-(p.discounts[k]??0)-p.tokens[k]-(add[k]??0));
 return Math.max(0,n-p.tokens.gold-(add.gold??0));
}
export function pilot(g,seat,bias=seat===0?'seal':'signature'){
 const p=g.players[seat],others=g.players[1-seat],law=g.legal;
 const kind=k=>law.filter(a=>a.kind===k);
 const ownCards=[...Object.values(g.available).flat(),...p.reserved.map(x=>x.id)];
 const potential=c=>6+c.points*(bias==='renown'?4:2.8)+c.seals*(bias==='seal'?5:2)+
  (c.hue&&bias==='signature'?2*p.work.byColor[c.hue]+2:0)+(c.ability==='again'?3:c.ability==='favor'?1:0);
 const alive=ownCards.map(id=>CARDS[id]).filter(c=>c.hue||p.built.length);
 function target(add={}){
  return Math.max(...alive.map(c=>potential(c)/(costLeft(c,p,add)+1)),0);
 }
 if(!law.length)return null;
 if(g.pending){
  const options=law.map(a=>{
   let value=0;
   if(a.kind==='trim')value=-(a.hue==='gold'?999:(alive.filter(c=>c.cost[a.hue]).length+((a.hue==='pearl')?5:0))/(p.tokens[a.hue]**2));
   if(a.kind==='mirror')value=p.work.byColor[a.hue]+p.discounts[a.hue]/6;
   if(a.kind==='charter')value=CHARTERS[a.id].points*2+(CHARTERS[a.id].ability==='again'?3:0);
   if(a.kind==='snatch')value=target({[a.hue]:1})+others.tokens[a.hue]/6;
   return [value,a];
  });return options.sort((a,b)=>b[0]-a[0])[0][1];
 }
 function net(c){
  if((p.work.seal+c.seals>=GOALS.seal)||(p.work.renown+c.points>=GOALS.renown)||(c.hue&&p.work.byColor[c.hue]+c.points>=GOALS.signature))return 10000;
  return potential(c);
 }
 const buy=kind('buy').sort((a,b)=>net(CARDS[b.id])-net(CARDS[a.id]))[0];
 if(buy)return buy;
 const favors=kind('favor').sort((a,b)=>target({[g.grid[b.cell]]:1})-target({[g.grid[a.cell]]:1}));
 if(favors[0]&&target({[g.grid[favors[0].cell]]:1})>target()+.8)return favors[0];
 const takes=kind('take').map(a=>{const add={};for(const i of a.cells)add[g.grid[i]]=(add[g.grid[i]]??0)+1;
  return [target(add)+.55*a.cells.length-(add.pearl>=2||Object.values(add).includes(3)?0.6:0),a];
 }).sort((a,b)=>b[0]-a[0]);
 const reserve=kind('reserve').map(a=>[target({gold:1})+(costLeft(CARDS[a.id],p)===1?3:0)+potential(CARDS[a.id])/25,a]).sort((a,b)=>b[0]-a[0]);
 if(reserve[0]?.[0]>(takes[0]?.[0]??-1)+.7)return reserve[0][1];
 if(kind('refill').length&&(!takes[0]||takes[0][1].cells.length===1&&g.bagCount>=5))return kind('refill')[0];
 return takes[0]?.[1]??reserve[0]?.[1]??law[0];
}
