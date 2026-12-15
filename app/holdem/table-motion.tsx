'use client';
import {useId,useState} from 'react';

import {TableHand} from './dealer-art';
import {ALL_IN_LABEL} from './presentation.mjs';
export {TableHand} from './dealer-art';
function MotionScene({event,game,myIndex,now}:{event:any;game:any;myIndex:number;now:number}){
 const [elapsed]=useState(()=>Math.max(0,now-(event.startedAt??now)));
 const at=game.players.findIndex((p:any)=>p.id===event.actor),angle=Math.PI/2+2*Math.PI*((at-myIndex+game.players.length)%game.players.length)/game.players.length;
 const style:any={'--sx':`${50+35*Math.cos(angle)}%`,'--sy':`${50+36*Math.sin(angle)}%`,'--hand-angle':`${angle*180/Math.PI-90}deg`,'--motion-ms':`${event.duration}ms`,'--elapsed':`-${elapsed}ms`};
 if(['deal','board'].includes(event.kind)){
  const deal=event.kind==='deal',n=deal?(event.players?.length??game.players.length)*2:event.count-event.from;
  return <div className={'th-cinema-event th-dealer-cinema '+(deal?'opening':'street')} style={style}>
   <div className="th-dealer-arms"><span className="th-dealer-left"><TableHand shuffle side="left"/></span><span className="th-dealer-right"><TableHand shuffle/></span></div>
   <div className="th-shuffle-packets"><i/><i/><i/><i/></div><p>{deal?'洗牌 · 切牌 · 依次发牌':'切牌 · 发出公共牌'}</p>
   {Array.from({length:n},(_,i)=>{const seat=deal?game.players.findIndex((p:any)=>p.id===event.players?.[i%Math.max(1,event.players?.length??game.players.length)]):-1,a=deal?Math.PI/2+2*Math.PI*((seat-myIndex+game.players.length)%game.players.length)/game.players.length:0;return <i key={i} className="th-slow-deal-card" style={{'--tx':deal?`${50+35*Math.cos(a)}%`:`${42+i*8}%`,'--ty':deal?`${50+36*Math.sin(a)}%`:'48%','--deal-start':`${(deal?3000:1000)+i*(deal?270:380)-elapsed}ms`,'--deal-rot':`${deal?a*180/Math.PI:4-i*4}deg`} as any}/>;})}
  </div>;
 }
 if(event.kind==='timebank')return null;
 return <div className={'th-cinema-event th-action-cinema action-'+event.kind} style={style}><div className="th-natural-wrist"><TableHand knock={event.kind==='check'}/>{event.kind==='allin'&&<b className="th-held-allin">{ALL_IN_LABEL}</b>}</div>
 {['bet','call'].includes(event.kind)&&<div className="th-released-stack"><i/><i/><i/><b>{event.amount}</b></div>}
 {event.kind==='allin'&&<b className="th-flung-allin">{ALL_IN_LABEL}</b>}
 {event.kind==='check'&&<div className="th-soft-knock"><i/><i/></div>}
 {event.kind==='fold'&&<div className="th-fold-release">▧ ▧</div>}</div>;
}
export function HoldemMotion({game,myIndex,now=Date.now()}:{game:any;myIndex:number;now?:number}){
 const events=(game.tableEvents??[]).filter((e:any)=>e.startedAt<=now&&now<e.endsAt);
 return <div className="th-motion-layer" aria-hidden="true">{events.map((event:any)=><MotionScene key={event.seq} event={event} game={game} myIndex={myIndex} now={now}/>)}</div>;
}
export function ActionClock({ game, player, now, large = false }: {
    game: any;
    player: any;
    now: number;
    large?: boolean;
}) {
    const clock = game.actionClock, active = clock?.playerId === player.id, remaining = active ? Math.max(0, Math.ceil((clock.deadline - Math.max(now,clock.startedAt)) / 1000)) : null;
    const progress = active ? Math.max(0, Math.min(1, (clock.deadline - Math.max(now,clock.startedAt)) / (clock.duration || 60000))) : 0;
    return <div className={'th-seat-clock ' + (active ? 'ticking ' : '') + (active && remaining !== null && remaining <= 10 ? 'urgent ' : '') + (large ? 'large' : '')} role={active ? 'timer' : undefined} aria-label={`${player.name}${active ? '剩余' + remaining + '秒' : ''}，时间牌${player.timeCards ?? 0}张`}><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18"/><circle className="clock-progress" cx="22" cy="22" r="18" strokeDasharray={`${113.1 * progress} 113.1`}/><text x="22" y="27" textAnchor="middle">{active ? now<clock.startedAt?'…':remaining : '—'}</text></svg><span>{large && <b>{active ? '你的行动时间' : '等待行动'}</b>}<small>时间牌 <strong>{player.timeCards ?? 0}</strong> 张{large ? ` · 每张 +${game.tableOptions?.timeCardSeconds ?? 30}秒` : ''}</small></span></div>;
}
