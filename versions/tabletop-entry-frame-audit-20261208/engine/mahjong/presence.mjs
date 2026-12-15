import {mahjongDealTiming} from '../../public/tabletop-presence-timing.mjs';
// View-only physical ownership stages for the local Sichuan table.
const clone=x=>structuredClone(x);
const remove=(hand,tiles)=>{for(const t of tiles){const i=hand.indexOf(t);if(i>=0)hand.splice(i,1);}};
export function mahjongPresence(g,now){
 const p=g?.presentation;if(!p||now>=p.until)return g;
 const events=p.events??[],first=events[0],last=events.at(-1),before=p.before,action=p.action;
 let v=clone(g);if(!first)return v;
 const pickup=e=>e.startedAt+e.duration*.24,land=e=>e.startedAt+e.duration*.76;
 if(first.kind==='deal'){
  const {lead,step,flight,revealAt}=mahjongDealTiming(first);
  for(const [seat,x]of v.players.entries()){let n=0;for(let i=0;i<13;i++)if(now>=first.startedAt+lead+(i*4+seat)*step+flight)n++;x.hand=x.hand.slice(0,n);}
  let departed=0;for(let i=0;i<52;i++)if(now>=first.startedAt+lead+i*step)departed++;v.wall=Array(108-departed).fill('?');v.inFlight=departed-v.players.reduce((n,p)=>n+p.hand.length,0);v.maskOwnHand=now<first.startedAt+revealAt;return v;
 }
 if(before&&now<land(first)){
  v=clone(before);v.presentation=p;
  if(now>=pickup(first)){
   const actor=v.players.find(x=>x.id===first.actor);
   if(first.kind==='discard')remove(actor.hand,[action.tile]);
   if(first.kind==='exchange'){remove(actor.hand,action.tiles);v.inFlightExchange={actor:first.actor,count:3};}
   if(['pong','kong','win'].includes(first.kind)){
    if(before.phase==='claim'&&g.lastDiscard?.from!==first.actor){const owner=v.players.find(x=>x.id===v.lastDiscard?.from);if(owner&&v.lastDiscard&&!v.lastDiscard.claimed)remove(owner.discards,[v.lastDiscard.tile]);}
    if(first.kind!=='win'){const tile=action.tile??before.lastDiscard?.tile;remove(actor.hand,Array(first.kind==='pong'?2:before.phase==='claim'?3:4).fill(tile));}
   }
  }
 }
 if(before&&first.kind==='exchange'&&last.kind==='receive'&&now>=land(first)&&now<land(last)){
  v=clone(before);v.presentation=p;v.exchange[first.actor]=[...action.tiles];
  if(now>=pickup(last))v.exchangeInFlight=true;
 }
 const draw=events.find(e=>e.kind==='draw');
 if(draw&&now>=land(first)&&now<land(draw)){
  v=clone(g);const receiver=v.players[g.turn];remove(receiver.hand,[g.lastDraw]);v.lastDraw=null;
  if(now<pickup(draw))v.wall.push('?');
 }
 if(draw&&first.kind==='draw'&&now<land(draw)){
  v=clone(before??g);v.presentation=p;
  if(now>=pickup(draw)&&v.wall.length>g.wall.length)v.wall.pop();
 }
 v.exchangePackets={};
 if(v.phase==='exchange'){
  for(const x of v.players){const chosen=v.exchange?.[x.id];if(chosen){remove(x.hand,chosen);v.exchangePackets[x.id]=v.exchangeInFlight?0:3;}}
 }
 if(v.inFlightExchange)v.exchangePackets[v.inFlightExchange.actor]=0;
 return v;
}

