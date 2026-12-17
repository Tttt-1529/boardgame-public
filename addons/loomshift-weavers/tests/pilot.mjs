import {SIDE,TILES,KNOT,placement} from '../public/loomshift-weavers/engine.mjs';
export function pilot(game,{firstTwist=false}={}){
 const i=game.active,p=game.players[i];
 const candidates=[...game.market,...(p.knot?[]:['knot'])];
 let best=null;
 for(const id of candidates){
  const t=id==='knot'?KNOT:TILES[id];
  for(let turn=firstTwist?5:0;turn<8;turn++)for(let y=0;y<SIDE;y++)for(let x=0;x<SIDE;x++){
   const got=placement(game,i,id,turn,x,y);if(!got)continue;
   const value=got.cells.length*3+t.income*Math.min(3,Math.floor((32-p.time)/7))+2*got.rebate-t.pay-t.time*.82-(id==='knot'&&p.time<20?9:0)-(x+y)*.14;
   if(!best||value>best.value)best={value,op:{kind:'weave',id,turn,x,y}};
  }
 }
 return best&&(best.value>0||p.time>19)?best.op:{kind:'wind'};
}
