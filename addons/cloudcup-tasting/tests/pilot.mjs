import {CARDS,score} from '../public/cloudcup-tasting/engine.mjs';

export function pilot(v,i,forceWarm=false){
 const p=v.players[i];
 if(v.phase==='interlude')return {kind:'next',stage:v.stage};
 let best=null;
 const options=p.hand.flatMap(id=>[{id,warm:false},...(!p.used?[{id,warm:true}]:[])]);
 for(const card of options){
  if(forceWarm&&!card.warm)continue;
  const spread=p.spread.concat(card),s=score(spread,v.round),x=CARDS[card.id];
  let val=s.basic+s.pairs+s.flavor+s.temp*(spread.length/5)+((x.k===0||x.k===1)&&spread.length<4?.55:0);
  if(card.warm&&spread.length<5)val-=.6;
  if(!best||best.val<val)best={val,card};
 }
 return {kind:'choose',stage:v.stage,...best?.card};
}
