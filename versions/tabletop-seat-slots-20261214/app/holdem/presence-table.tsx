'use client';
import {RiffleShuffle} from './riffle-shuffle';
import {Fragment,useEffect,useLayoutEffect,useRef,useState} from 'react';
import {Card,Chips,HeldChips} from './table-art';
import type {CSSProperties} from 'react';
import {holdemSettlement} from '../../engine/holdem/settlement.mjs';
import {ALL_IN_LABEL, cardFlightPose, dealerDockPosition, foldCardPose, holdemHandName} from './presentation.mjs';
import {ActionClock} from './table-motion';
import {TableHand,DealerPaddle} from './dealer-art';
import {ChipGripMask} from './reference-grip';
import {handAxis,knockSpot,carryHandPose,knockHandPose,foldHandPose} from '../../engine/holdem/hand-motion.mjs';
import {bestFive} from '../../engine/holdem/game.mjs';
import {holdemPositions} from '../../engine/holdem/positions.mjs';
import {holdemPresence,settlementSchedule,ease,lerp,PRESENCE_VERSION} from '../../engine/holdem/presence.mjs';

import {pokerDealTiming,isBalanced} from '../../public/tabletop-presence-timing.mjs';
type Any=any;
const tableSeats: Record<number, number[][]> = {
 2: [[50,83],[50,17]],
 3: [[50,83],[21,22],[79,22]],
 4: [[50,83],[13,50],[50,17],[87,50]],
 5: [[50,83],[15,68],[20,19],[80,19],[85,68]],
 6: [[50,84],[17,75],[16,27],[50,15],[84,27],[83,75]],
 7: [[50,85],[16,78],[12,44],[32,16],[68,16],[88,44],[84,78]],
 8: [[50,85],[16,80],[12,50],[18,20],[50,14],[82,20],[88,50],[84,80]],
};
function seat(index: number, mine: number, count: number): CSSProperties {
 const relative = (index - mine + count) % count;
 const [x, y] = tableSeats[count]?.[relative] ?? [50, 50];
 const compactX = count === 7 && y === 16 ? (x < 50 ? 25 : 75) : x;
 const compactY = count === 4 && y === 50 ? 36
  : (count === 5 || count === 6) && x !== 50 && y >= 68 ? 78
  : y;
 return {
  '--th-seat-compact-x': compactX + '%',
  '--th-seat-compact-y': compactY + '%',
  left: `clamp(var(--th-seat-half, 0px), var(--th-seat-left, ${x}%), calc(100% - var(--th-seat-half, 0px)))`,
  top: `clamp(var(--th-seat-half-height, 0px), var(--th-seat-top, ${y}%), calc(100% - var(--th-seat-half-height, 0px)))`,
 } as CSSProperties;
}
export function TableCard({slot,label,highlight=false}:{slot:Any;label:string;highlight?:boolean}){
 const state = slot?.state ?? 'empty';
 const flip = slot?.flip ?? 0;
 const faceVisible = (state === 'face' || (state === 'flipping' && flip >= .5)) && slot?.value;
 return <span className={'presence-spot spot-'+state} data-physical-state={state} data-best-five={highlight || undefined} aria-label={state==='empty'?label+' · 空牌位':label}>
 {state!=='empty'&&<span className="presence-card-turn" style={{transform:'rotateY('+(state==='back'?0:180*flip)+'deg)'}}>
 <span className="presence-card-back" aria-hidden={!!faceVisible}><Card back/></span>
 {faceVisible&&<span className="presence-card-front"><Card value={slot.value}/></span>}</span>}
 </span>;
}
function usePaintTime(game:Any,now:number,enabled=true){
 const delta=useRef(0);delta.current=now-Date.now();const [paint,setPaint]=useState(now);
 useEffect(()=>{if(!enabled)return;let id=0,stopped=false;const frame=()=>{if(stopped)return;const t=Date.now()+delta.current;setPaint(t);if(t<(game.motionUntil??0)+80)id=requestAnimationFrame(frame);};frame();return()=>{stopped=true;cancelAnimationFrame(id);};},[game.hand,game.animationSeq,game.motionUntil,enabled]);
 return now<(game.motionUntil??0)+100?Math.max(paint,now-100):now;
}
export function PresenceTable({game,myId,now,fixedTime=false}:{game:Any;myId:string;now:number;fixedTime?:boolean}){
 const root=useRef<HTMLElement>(null),[anchors,setAnchors]=useState<Any>({}),animated=usePaintTime(game,now,!fixedTime),time=fixedTime?now:animated;
 const v:Any=holdemPresence({...game,viewerId:myId},time),myIndex=Math.max(0,game.players.findIndex((p:Any)=>p.id===myId)),positions:Any=holdemPositions(game);
 useLayoutEffect(()=>{
  const table = root.current;
  const station = table?.querySelector<HTMLElement>('.presence-dealer');
  const motion = table?.querySelector('.presence-motion');
  if (!table || !station || !motion) return;
  const measure = () => {
   let box = motion.getBoundingClientRect();
   if (table.closest('.th-club')) {
    const stationBox = station.getBoundingClientRect();
    const originX = stationBox.left + stationBox.width / 2;
    const originY = stationBox.top + stationBox.height / 2;
    const pieces = Array.from(station.querySelectorAll('.presence-deck, .presence-muck, .presence-muck > span'),
     element => element.getBoundingClientRect());
    const dock = {
     left: Math.min(...pieces.map(rect => rect.left)) - originX - 3,
     top: Math.min(...pieces.map(rect => rect.top)) - originY - 3,
     right: Math.max(...pieces.map(rect => rect.right)) - originX + 3,
     bottom: Math.max(...pieces.map(rect => rect.bottom)) - originY + 3,
    };
    const occupied = Array.from(table.querySelectorAll('.presence-seat, .presence-pot, .presence-community'), element => {
     const rect = element.getBoundingClientRect();
     return {left: rect.left - box.left - 4, right: rect.right - box.left + 6,
      top: rect.top - box.top - 4, bottom: rect.bottom - box.top + 4};
    });
    const position = dealerDockPosition(box, dock, occupied);
    table.toggleAttribute('data-dealer-outside', !position);
    station.style.setProperty('--dealer-x', (position?.x ?? box.width / 2) + 'px');
    station.style.setProperty('--dealer-y', (position?.y ?? -dock.bottom - 8) + 'px');
    box = motion.getBoundingClientRect();
   }
   const next: Any = {};
   for (const element of table.querySelectorAll<HTMLElement>('[data-anchor]')) {
    const rect = element.getBoundingClientRect();
    next[element.dataset.anchor!] = {
     x: rect.left - box.left + rect.width / 2, y: rect.top - box.top + rect.height / 2,
     w: rect.width, h: rect.height, cardWidth: element.offsetWidth, cardHeight: element.offsetHeight,
    };
   }
   setAnchors(next);
  };
  measure();
  const observer = new ResizeObserver(measure);
  observer.observe(table);
  observer.observe(station);
  const pot = table.querySelector('.presence-pot');
  if (pot) observer.observe(pot);
  return () => observer.disconnect();
 },[game.hand,game.players.map((p:Any)=>p.id).join(','),myId]);
 if(!v)return null;
 const settled=['between','finished'].includes(v.phase),point=(key:string)=>anchors[key],flights:Any[]=[],transfers:Any[]=[],hands:Any[]=[],rakes:Any[]=[];
 const showdown = (settled || v.winnerReady) && game.lastShowdown && v.boardSlots.length === 5
  && v.boardSlots.every((slot: Any) => slot.state === 'face');
 const showResults = settled || v.winnerReady;
 const winnings = new Map<string, number>(showResults ? holdemSettlement(game).winners.map((w: Any) => [w.id, w.amount]) : []);
 const revealedHands = new Map<string, ReturnType<typeof bestFive>>();
 if (showdown) for (const p of game.players) {
  if (!p.folded && p.hole?.length === 2 && [0, 1].every(i => v.holeSlots[p.id + '-' + i]?.state === 'face')) {
   revealedHands.set(p.id, bestFive([...p.hole, ...game.board]));
  }
 }
 const singleWinner = winnings.size === 1 ? winnings.keys().next().value : null;
 const boardBest = singleWinner ? revealedHands.get(singleWinner)?.cards : undefined;
 const landings: {key:string; amount:number}[] = [];
 const recentActions = new Map<string, Any>();
 const seatActions: Record<string, string> = {bet:'下注', call:'跟注', check:'过牌', allin:ALL_IN_LABEL, fold:'弃牌'};
 function potLanding(key: string, amount: number, at: number) {
  if (time >= at && time < at + 620) landings.push({key, amount});
 }

 const fly=(key:string,from:Any,to:Any,start:number,end:number,rotation=0)=>{if(!from||!to||time<start||time>=end)return;const t=(time-start)/(end-start);flights.push({key,...cardFlightPose(from,to,t,rotation)});};
 const move=(key:string,actor:string,amount:number,start:number,duration:number,from:Any,to:Any,allin=false)=>{
  if(!from||!to||time<start||time>=start+duration)return;
  const owner=point('stack-'+actor)??from,axis=handAxis(point('seat-'+actor)??owner,point('pot')??to);
  const pose=carryHandPose({owner,from,to,axis,f:(time-start)/duration});
  if(pose.carrying)transfers.push({key,actor,amount,...pose.position,allin,angle:pose.angle,grip:pose.grip});
  hands.push({key,actor,...pose.hand,opacity:pose.opacity,fist:false,angle:pose.angle,grip:pose.grip});
 };
 for(const e of v.active){
  if (seatActions[e.kind] && e.actor && time >= e.startedAt) recentActions.set(e.actor, e);
  if(e.kind==='deal'){
   const timing=pokerDealTiming(e);for(const [i,b]of(e.blinds??[]).entries()){
    const start = e.startedAt + i * timing.blindStep;
    move('blind-'+b.id,b.id,b.amount,start,timing.blindDuration,point('stack-'+b.id),point('pot'));
    potLanding('blind-'+b.id,b.amount,start+timing.blindDuration*.76);
   }
   for(const f of v.deal?.flights??[])fly(f.key,point('deck'),point(f.key),f.startedAt,f.arrivedAt,-9);
  }else if(e.kind==='board'){
   for(let i=e.from;i<e.count;i++){const s=v.boardSlots[i];fly('board-'+i,point('deck'),point('board-'+i),s.startedAt,s.arrivedAt,-8);}
  }else if(['bet','call','allin'].includes(e.kind)&&e.amount>0){
   move('bet-'+e.seq,e.actor,e.amount,e.startedAt,e.duration,point('stack-'+e.actor),point('pot'),e.kind==='allin');
   potLanding('bet-'+e.seq,e.amount,e.startedAt+e.duration*.76);
  }
  else if(e.kind==='settle'){
   if(isBalanced(e)){for(const p of settlementSchedule(e)){
    const from=point('pot'),to=point('stack-'+p.id);if(!from||!to||time<p.startedAt||time>=p.endsAt)continue;
    const f=(time-p.startedAt)/p.duration,q=ease(Math.max(0,Math.min(1,(f-.24)/.52))),angle=Math.atan2(to.y-from.y,to.x-from.x),direction={x:Math.cos(angle),y:Math.sin(angle)},x=lerp(from.x,to.x,q),y=lerp(from.y,to.y,q);
    if(f>=.24&&f<.76)transfers.push({key:'rake-pay-'+p.id,amount:p.amount,x,y,raked:true});
    const approach=ease(Math.min(1,f/.24)),retreat=ease(Math.max(0,(f-.76)/.24)),distance=f<.24?lerp(55,22,approach):lerp(22,80,retreat);
    rakes.push({key:'rake-'+p.id,x:x-direction.x*distance,y:y-direction.y*distance,angle:angle*180/Math.PI,opacity:Math.min(1,f*10,(1-f)*10)});
   }}else{for(const [i,p]of(e.payouts??[]).entries())move('pay-'+e.seq+'-'+i,p.id,p.amount,e.startedAt,e.duration,point('pot'),point('stack-'+p.id));}
  }
  else if(e.kind==='fold'){
   const first = point('hole-' + e.actor + '-0'), second = point('hole-' + e.actor + '-1');
   const target = point('muck'), owner = point('stack-' + e.actor), seat = point('seat-' + e.actor), pot = point('pot');
   if (first && second && target && owner && seat && pot && time >= e.startedAt) {
    const f = (time - e.startedAt) / e.duration, axis = handAxis(seat, pot);
    const center = {x: (first.x + second.x) / 2, y: (first.y + second.y) / 2};
    const pose = foldHandPose({owner, from: center, to: target, axis, f});
    const gripEdge = first.h * .2 * pose.grip;
    hands.push({key:'fold-' + e.seq, actor:e.actor, x:pose.hand.x - axis.x * gripEdge, y:pose.hand.y - axis.y * gripEdge,
     angle:pose.angle, opacity:pose.opacity, grip:pose.grip, fold:true});
    if (pose.inFlight) [first, second].forEach((source, i) => {
     flights.push({key:'fold-' + e.seq + '-' + i, ...foldCardPose(source, center, target, pose, f, i), held:pose.held});
    });
   }
  }else if(e.kind==='burn'){
   fly('burn-'+e.seq,point('deck'),point('muck'),e.startedAt+e.duration*.24,e.startedAt+e.duration*.76,-9);
  }else if(e.kind==='check'){
   const owner=point('stack-'+e.actor),seat=point('seat-'+e.actor);if(owner&&seat&&time>=e.startedAt){const axis=handAxis(seat,point('pot')),target=knockSpot(seat,axis),pose=knockHandPose({owner,target,axis,f:(time-e.startedAt)/e.duration});hands.push({key:'check',actor:e.actor,...pose,fist:true});}
  }
 }
 const dealEvent=v.active.find((e:Any)=>e.kind==='deal'),dt=dealEvent?time-dealEvent.startedAt:-1,timing=dealEvent?pokerDealTiming(dealEvent):null,shuffle=!!timing&&dt>=timing.shuffleStart&&dt<timing.shuffleEnd,cut=!!timing&&dt>=timing.shuffleEnd&&dt<timing.lead,deck=point('deck');
 const landing = landings.at(-1);
 const settleEvent = v.events.findLast((event: Any) => event.kind === 'settle');
 const payments = settleEvent && isBalanced(settleEvent) ? settlementSchedule(settleEvent) : [];
 const paid = (id: string) => settled || payments.some((payment: Any) => payment.id === id && time >= payment.landedAt);
 const visibleStreet = v.boardSlots.filter((slot: Any) => slot.state === 'face').length;

 const muckCount=(v.burnCount??0)+v.events.filter((e:Any)=>e.kind==='fold'&&time>=e.startedAt+e.duration*.76).length*2;
 return <section ref={root} className="th-table presence-table" data-seats={game.players.length} data-presence-version={PRESENCE_VERSION} data-scene-pot={v.pot} data-in-flight={v.inFlight} aria-label="德州牌桌">
 <div className="presence-dealer"><div className="presence-dealing-zone"><div className={'presence-deck '+(shuffle?'shuffling':cut?'cutting':'')} data-anchor="deck"><Card back/></div><div data-anchor="muck" className="presence-muck"><span>弃牌</span>{muckCount>0&&<i className="presence-muck-cards" data-muck-count={muckCount}>{Array.from({length:Math.min(8,muckCount)},(_,i)=><span key={i} className="presence-muck-sheet" style={{transform:'translate('+(i%3*2)+'px,'+(-i%4*1.2)+'px) rotate('+(i%2?5:-4)+'deg)'}}><Card back/></span>)}</i>}</div></div></div>
 <div className="presence-center">
  <div className="presence-pot">
   <div className="presence-pot-meter"><small>底池</small><strong>{v.pot}</strong></div>
   <div data-anchor="pot" className="presence-pot-chips">{v.pot>0&&<Chips amount={v.pot} compact/>}</div>
   {landing&&<span key={landing.key} className="presence-pot-credit" data-pot-credit={landing.amount} aria-hidden="true">+{landing.amount}</span>}
  </div>
  <div className="presence-community" data-community={visibleStreet}>
   {Array.from({length:5},(_,i)=><div key={i} data-anchor={'board-'+i}><TableCard slot={v.boardSlots[i]} label={'公共牌位 '+(i+1)} highlight={boardBest?.includes(v.boardSlots[i]?.value)}/></div>)}
  </div>
 </div>
 <div className="th-player-grid">{game.players.map((p:Any,index:number)=>{
  const visible=v.players.find((q:Any)=>q.id===p.id)??p,tag=positions[p.id];
  const action=recentActions.get(p.id),hand=revealedHands.get(p.id),winner=winnings.get(p.id),mine=p.id===myId;
  const acting=!v.busy&&v.turn===index;
  const allIn=visible.stack===0&&!visible.folded&&visible.contribution>0&&!transfers.some(t=>t.actor===p.id)&&!v.active.some((e:Any)=>e.kind==='allin'&&e.actor===p.id&&time<e.startedAt+e.duration*.76);
  return <article key={p.id} data-anchor={'seat-'+p.id} className={'presence-seat '+(mine?'mine ':'')+(visible.folded?'folded ':'')+(winner?'is-winner ':winnings.size?'settled-loser ':'')+(acting?'active':'')} style={seat(index,myIndex,game.players.length)}>
   <div className="th-player-name"><b title={p.name}>{p.name}</b>{mine&&<span className="presence-self">你</span>}</div>
   {tag&&<div className="th-position-row"><span className={'th-position-tag '+tag.tone}>{tag.label} <small>{tag.code}</small></span></div>}
   <div className="presence-hole">{[0,1].map(i=><div key={i} data-anchor={'hole-'+p.id+'-'+i}><TableCard slot={v.holeSlots[p.id+'-'+i]} label={p.name+'第'+(i+1)+'张底牌'} highlight={!!winner&&hand?.cards.includes(p.hole[i])}/></div>)}</div>
   <div className="presence-seat-bank" data-anchor={'stack-'+p.id} data-stack={visible.stack}>{visible.stack>0&&<Chips amount={visible.stack} compact/>}</div>
   <div className="presence-seat-meta"><b title="手边筹码">{visible.stack}</b>{!settled&&visible.contribution>0&&<small>入池 {visible.contribution}</small>}</div>
   {acting&&<ActionClock game={game} player={p} now={time}/>}
   {hand&&<span className="presence-showdown-rank">{holdemHandName(hand.score)}</span>}
   {winner&&paid(p.id)&&<b className="presence-win" aria-label={'赢得底池 '+winner}>+{winner}</b>}
   {allIn&&!showResults&&<b className="th-allin-badge">{ALL_IN_LABEL}</b>}
   {action&&!showResults&&!allIn&&<span key={action.seq} className="presence-action-mark">{seatActions[action.kind]}{action.amount>0?' '+action.amount:''}</span>}
  </article>;
 })}</div>
 <div className="presence-motion" aria-hidden="true">
 {flights.map(f=><div key={f.key} data-flight={f.key} data-held={f.held||undefined} className="presence-flying-card" style={{left:f.x,top:f.y,width:f.w,height:f.h,zIndex:f.held?3:5,transform:'translate(-50%,-50%) rotate('+f.angle+'deg)'}}><Card back/></div>)}
 {hands.map(h=><Fragment key={h.key}><div className="presence-gripping-hand" data-hand-actor={h.actor} data-hand-angle={h.angle} data-hand-action={h.fist?'check':h.fold?'fold':'carry'} data-hand-grip={h.grip} style={{left:h.x,top:h.y,opacity:h.opacity,transform:'translate(-50%,-38%) rotate('+h.angle+'deg)'}}><TableHand knock={h.fist} fold={h.fold} grip={h.grip} layer="back"/></div>{h.fold&&<div className="presence-gripping-hand grip-fingers" style={{left:h.x,top:h.y,opacity:h.opacity,transform:'translate(-50%,-38%) rotate('+h.angle+'deg)'}}><TableHand fold={h.fold} grip={h.grip} layer="front"/></div>}</Fragment>)}
 {transfers.map(t=><div key={t.key} data-transfer={t.key} className="presence-carried-chips" style={{left:t.x,top:t.y,transform:'translate(-50%,-50%)'}}>{t.raked?<Chips amount={t.amount} compact/>:<ChipGripMask angle={t.angle} grip={t.grip}><HeldChips amount={t.amount}/></ChipGripMask>} {t.allin&&<b className="presence-carry-allin">{ALL_IN_LABEL}</b>}</div>)}
 {rakes.map(r=><div className="presence-dealer-pusher" data-tool="chip-pusher" key={r.key} style={{left:r.x,top:r.y,opacity:r.opacity,transform:'rotate('+r.angle+'deg)'}}><DealerPaddle/></div>)}
 {shuffle&&deck&&timing&&<RiffleShuffle elapsed={dt-timing.shuffleStart} duration={timing.shuffleEnd-timing.shuffleStart} x={deck.x} y={deck.y} width={deck.cardWidth} height={deck.cardHeight}/>}
 </div>
 </section>;
}

