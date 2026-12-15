import{drawTiming,drawBeat,isDetailedDraw,drawArrival,isDetailedInsert,insertTiming,transferTiming,transferArrival,transferEndpoints,transferCard}from"./draw-timing.mjs";
import {PRESENTATION_VERSION,catDealTiming} from "../tabletop-presence-timing.mjs";
import {futureBeat} from "./future.mjs";
// Public/own-only presentation data; engine state is never delayed or rewound.
export const CAT_PRESENCE=PRESENTATION_VERSION;
export function catBefore(s){return{players:s.players.map(p=>({id:p.id,alive:p.alive,handCount:p.hand.length})),hands:Object.fromEntries(s.players.map(p=>[p.id,[...p.hand]])),knowledge:structuredClone(s.knowledge),deckCount:s.deck.length,discard:[...s.discard],publicPlays:structuredClone(s.publicPlays??[]),turnCount:s.turnCount,active:s.active,turnsDue:s.turnsDue,direction:s.direction??1};}
export function privateCatBefore(p,id){if(!p)return null;return{...p,hands:undefined,knowledge:p.knowledge?.[id]??{top:[],bombIndex:null},ownHand:[...(p.hands?.[id]??[])]};}
export function catPresenceView(input,id,now){
 const p=input.presence;if(!p?.before||now>=p.endsAt)return input;
 const v=structuredClone(input),before=p.before,motions=(v.tableMotions??[]).filter(m=>m.seq>=p.firstSeq&&m.seq<=p.lastSeq),primary=motions[0],last=motions.at(-1);
 if(!primary)return v;const old=before.players.find(x=>x.id===id),my=v.players.find(x=>x.id===id),take=primary.startedAt+primary.duration*.24;
 const effect=motions.find(m=>['swap','steal','give'].includes(m.kind)||isDetailedDraw(m))??primary,
 drop=isDetailedDraw(effect)?effect.startedAt+drawArrival(effect,id):isDetailedInsert(effect)?effect.startedAt+insertTiming(effect).landAt:['give','steal'].includes(effect.kind)?effect.startedAt+transferArrival(effect,id):effect.startedAt+effect.duration*(['draw','steal'].includes(effect.kind)?.82:.76);
 if(primary.kind==='deal'){
  const count=v.players.length,rounds=primary.cardsPerPlayer??8,{lead,step,flight,revealLead}=catDealTiming(primary);
  for(const [seat,x]of v.players.entries()){
   let n=0;for(let round=0;round<rounds;round++)if(now>=primary.startedAt+lead+(round*count+seat)*step+flight)n++;
   x.handCount=n;if(x.id===id)x.hand=x.hand.slice(0,n);
  }
  const received=v.players.reduce((n,x)=>n+x.handCount,0);let departed=0;for(let i=0;i<count*rounds;i++)if(now>=primary.startedAt+lead+i*step)departed++;v.deckCount=input.deckCount+input.players.reduce((n,x)=>n+x.handCount,0)-departed;v.presenceInFlight=departed-received;
  v.presenceMasked=now<primary.endsAt-revealLead;return v;
 }
 if(now<drop&&!['future','seer'].includes(primary.kind)){
  for(const x of v.players){const b=before.players.find(b=>b.id===x.id);x.handCount=b.handCount;x.alive=b.alive;}
  my.hand=[...before.ownHand];v.knowledge=structuredClone(before.knowledge);v.privateEvent=null;v.deckCount=before.deckCount;v.discard=[...before.discard];v.publicPlays=structuredClone(before.publicPlays);v.turnCount=before.turnCount;v.active=before.active;v.turnsDue=before.turnsDue;v.direction=before.direction??1;
  const pendingDraw=isDetailedDraw(effect);
  if(pendingDraw){
   if(effect.drawOutcome==='bomb')v.bombsInDeck=input.bombsInDeck+1;
   const result=v.log.findLastIndex(entry=>entry.seq<=effect.resultSeq&&
    (effect.drawOutcome==='bomb'?entry.kind==='explode'||entry.kind==='defuse':entry.kind==='draw'));
   if(result>=0)v.log=v.log.slice(0,result);
  }
  if(['play','nope'].includes(primary.kind)&&now>=take){
   const actor=v.players.find(x=>x.id===primary.actor);actor.handCount-=primary.cards.length;
   if(primary.actor===id)my.hand=my.hand.filter(c=>!primary.cards.includes(c));
  }
  if(['draw','steal'].includes(effect.kind)){
   const pickup=effect.startedAt+(isDetailedDraw(effect)?drawTiming(effect).takeAt:transferTiming(effect).takeAt);
   if(now>=pickup){if(effect.kind==='draw')v.deckCount--;
    else{const target=v.players.find(x=>x.id===effect.target);target.handCount--;if(target.id===id)my.hand=my.hand.filter(c=>(input.players.find(x=>x.id===id)?.hand??[]).includes(c));}}
  }
  if(effect.kind==='give'&&now>=effect.startedAt+transferTiming(effect).takeAt){const source=v.players.find(x=>x.id===effect.actor);source.handCount--;if(source.id===id)my.hand=my.hand.filter(c=>(input.players.find(x=>x.id===id)?.hand??[]).includes(c));}
  if(effect.kind==='swap'&&now>=effect.startedAt+effect.duration*.24){for(const who of [effect.actor,effect.target]){const source=v.players.find(x=>x.id===who);source.handCount=0;if(who===id)my.hand=[];}}
  if(primary.kind==='insert'&&now>=take){/* Hidden bomb is in flight, not yet in the deck. */}
  // A played card becomes public on the felt at the same moment it is released.
  const playDrop=primary.startedAt+primary.duration*.76;
  if(now>=playDrop){
   v.publicPlays=input.publicPlays;
   if(pendingDraw){
    if(primary.kind==='play'||primary.kind==='nope')v.discard.push(...primary.cards);
   }else v.discard=primary.discardOnly?[...before.discard,...primary.cards]:input.discard;
   if(primary.kind==='play'&&primary.actor===id)my.hand=my.hand.filter(c=>!primary.cards.includes(c));
  }
 }
 const peek=motions.find(m=>m.kind==='future'&&now>=m.startedAt&&now<m.endsAt);
 if(peek&&futureBeat(peek,now).out){v.deckCount-=peek.count;v.presencePeekOut=peek.count;}
 const draw=motions.find(m=>isDetailedDraw(m)&&now>=m.startedAt&&now<m.endsAt);if(draw){const beat=drawBeat(draw,now),own=draw.actor===id,inputCard=own&&input.privateEvent?.kind==='draw'&&input.privateEvent.seq===draw.resultSeq?input.privateEvent.card:null;v.drawPresentation={seq:draw.seq,actor:draw.actor,outcome:draw.drawOutcome,card:inputCard,stage:beat.stage};}const transfer=motions.find(m=>['give','steal'].includes(m.kind)&&now>=m.startedAt&&now<m.endsAt);
 if(transfer&&transferEndpoints(transfer).to===id){const c=transferTiming(transfer),card=transferCard(input,id,transfer),t=now-transfer.startedAt;if(card&&t>=c.fanAt&&t<c.landAt)v.transferPresentation={card,actor:id,stage:'insert',outcome:'card'};}
 v.presenceMasked=primary.kind==='swap'&&now<drop;v.presenceArrival=drop;return v;
}

