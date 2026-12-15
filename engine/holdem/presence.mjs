// Presentation is a projection of authoritative public events, never a game mutation.
import {MOTION_PROFILE,PRESENTATION_VERSION,POKER_DEAL,POKER_STREET,POKER_ACTION,POKER_SHOWDOWN,pokerDealTiming,pokerStreetTiming,isBalanced} from '../../public/tabletop-presence-timing.mjs';
export const PRESENCE_VERSION=PRESENTATION_VERSION;
export const DEAL=POKER_DEAL;
export function dealSchedule(event){
 const timing=pokerDealTiming(event),players=event.players??[],count=players.length,flights=players.flatMap((id,seat)=>[0,1].map(round=>{
  const start=event.startedAt+timing.lead+(round*count+seat)*timing.step;
  return{key:'hole-'+id+'-'+round,id,index:round,startedAt:start,arrivedAt:start+timing.flight};
 })).sort((a,b)=>a.startedAt-b.startedAt);
 const allLanded=event.startedAt+timing.lead+2*count*timing.step,flipAt=allLanded+timing.rest;
 return{timing,flights,allLanded,flipAt,flippedAt:flipAt+timing.flip,endsAt:flipAt+timing.flip+timing.tail};
}
export function holdemMotionDuration(kind,d={}){
 if(kind==='deal')return POKER_DEAL.lead+2*(d.players?.length??2)*POKER_DEAL.step+POKER_DEAL.rest+POKER_DEAL.flip+POKER_DEAL.tail;
 if(kind==='board')return POKER_STREET.lead+(d.count-d.from)*POKER_STREET.step+POKER_STREET.rest+POKER_STREET.flip+POKER_STREET.tail;
 if(kind==='settle')return 1900+Math.max(0,new Set((d.payouts??[]).filter(p=>p.amount>0).map(p=>p.id)).size-1)*650;
 if(kind==='showdown')return POKER_SHOWDOWN.duration;
 return POKER_ACTION[kind]??0;
}
export function publicHoldemScene(g){
 return{phase:g.phase,turn:g.turn,currentBet:g.currentBet,minRaise:g.minRaise,boardCount:g.board?.length??0,burnCount:g.burned?.length??g.burnCount??0,
 pot:['between','finished'].includes(g.phase)?0:g.players.reduce((n,p)=>n+p.contribution,0),
 players:g.players.map(p=>({id:p.id,stack:p.stack,streetBet:p.streetBet,contribution:p.contribution,folded:p.folded,holeCount:p.holeCount??p.hole.length}))};
}
const clone=x=>structuredClone(x);
export function holdemPresence(g,now){
 if(!g)return null;const events=(g.tableEvents??[]).filter(e=>e.hand===g.hand&&e.before&&e.after&&e.duration>0),active=events.filter(e=>now<e.endsAt);
 let scene=publicHoldemScene(g),inFlight=0;
 for(const e of [...active].reverse()){
  const pickup=e.startedAt+e.duration*.24,land=e.startedAt+e.duration*.76;
  if(e.kind==='deal'){
   if(now<e.endsAt){scene=clone(e.before);let paid=0;
    for(const [i,b]of(e.blinds??[]).entries()){
     const timing=pokerDealTiming(e),take=e.startedAt+timing.blindDuration*.24+i*timing.blindStep,drop=e.startedAt+timing.blindDuration*.76+i*timing.blindStep,p=scene.players.find(p=>p.id===b.id);
     if(now>=take){p.stack-=b.amount;if(now>=drop){p.contribution+=b.amount;p.streetBet+=b.amount;paid+=b.amount;}else inFlight+=b.amount;}
    }scene.pot=paid;
   }
  }else if(['bet','call','allin'].includes(e.kind)&&e.amount>0){
   if(now<land){scene=clone(e.before);if(now>=pickup){scene.players.find(p=>p.id===e.actor).stack-=e.amount;inFlight+=e.amount;}}
   else scene=clone(e.after);
  }else if(e.kind==='showdown'){
   scene=clone(e.before);if(now>=e.startedAt)scene.phase='showdown';
  }else if(e.kind==='settle'){
   if(isBalanced(e)){
    scene=clone(e.before);const payouts=settlementSchedule(e);for(const payment of payouts){if(now>=payment.pickupAt){scene.pot-=payment.amount;if(now>=payment.landedAt)scene.players.find(p=>p.id===payment.id).stack+=payment.amount;else inFlight+=payment.amount;}}if(now>=(payouts.at(-1)?.landedAt??e.endsAt))scene=clone(e.after);
   }else if(now<land){scene=clone(e.before);if(now>=pickup){inFlight+=scene.pot;scene.pot=0;}}else scene=clone(e.after);
  }else scene=clone(now<land?e.before:e.after);
 }
 const deal=events.find(e=>e.kind==='deal'),schedule=deal?dealSchedule(deal):null;
 const showdown=events.find(e=>e.kind==='showdown'),showing=showdown&&now>=showdown.startedAt;
 const holeSlots={};for(const p of g.players)for(let i=0;i<2;i++){
  const flight=schedule?.flights.find(f=>f.id===p.id&&f.index===i),fold=events.findLast(e=>e.kind==='fold'&&e.actor===p.id),
  wasFolded=scene.players.find(x=>x.id===p.id)?.folded;
  const count=scene.players.find(x=>x.id===p.id)?.holeCount??p.hole.length;
  let state=!count&&!flight?'empty':flight&&now<flight.arrivedAt?'empty':'back',flip=0;
  if(state!=='empty'&&schedule&&now>=schedule.flipAt&&p.hole.length){flip=Math.min(1,(now-schedule.flipAt)/schedule.timing.flip);state=flip<1?'flipping':'face';}
  else if(state!=='empty'&&!schedule&&p.hole.length){state='face';flip=1;}
  if(p.id!==g.viewerId){
   if(showing&&!p.folded&&p.hole.length===2&&state!=='empty'){flip=Math.max(0,Math.min(1,(now-showdown.startedAt)/POKER_SHOWDOWN.flip));state=flip<1?'flipping':'face';}
   else if(!(g.lastShowdown&&['between','finished'].includes(scene.phase)))state=state==='empty'?'empty':'back';
  }
  if(fold&&now>=fold.startedAt+fold.duration*.24)state='empty';
  holeSlots[p.id+'-'+i]={state,flip,value:p.hole[i]};
 }
 const boardSlots=(g.board??[]).map((value,index)=>{
  const e=events.find(e=>e.kind==='board'&&index>=e.from&&index<e.count);if(!e)return{state:'face',value,flip:1};
  const timing=pokerStreetTiming(e),start=e.startedAt+timing.lead+(index-e.from)*timing.step,arrive=start+timing.flight,flipAt=e.startedAt+timing.lead+(e.count-e.from)*timing.step+timing.rest;
  return{state:now<arrive?'empty':now<flipAt?'back':now<flipAt+timing.flip?'flipping':'face',value,flip:Math.max(0,Math.min(1,(now-flipAt)/timing.flip)),startedAt:start,arrivedAt:arrive};
 });
 const winner=events.find(e=>e.kind==='winner'),winnerReady=winner&&now>=winner.startedAt;
 return{...scene,inFlight,holeSlots,boardSlots,deal:schedule,events,active,showdown:showing,winnerReady,busy:now<(g.motionUntil??0),version:PRESENCE_VERSION};
}
export function ease(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);}
export function lerp(a,b,t){return a+(b-a)*t;}
export function settlementSchedule(e){const groups=new Map();for(const p of e.payouts??[])if(p.amount>0)groups.set(p.id,(groups.get(p.id)??0)+p.amount);const duration=e.duration/Math.max(1,groups.size);return [...groups].map(([id,amount],i)=>{const startedAt=e.startedAt+i*duration;return{id,amount,startedAt,duration,pickupAt:startedAt+duration*.24,landedAt:startedAt+duration*.76,endsAt:startedAt+duration};});}


