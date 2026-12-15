'use client';

import {useEffect,type CSSProperties,type ReactNode,type Ref} from 'react';
import {installWaitingRoomStyles,waitingRoomModel,waitingSeatModel} from '../public/room-waiting.mjs';
import {RoomSeatActions} from './room-membership';

type Props={
 game:string;room:any;session:any;endpoint:string;onRoom:(room:any)=>void;busy?:boolean;
 heading?:string;children?:ReactNode;tableRef?:Ref<HTMLElement>;detail?:(seat:any)=>string;
};

export function WaitingRoom({game,room,session,endpoint,onRoom,busy,heading='开局',children,tableRef,detail}:Props){
 useEffect(installWaitingRoomStyles,[]);
 const view=waitingRoomModel(game,room),{accent,ink,focus,art}=view.palette;
 const theme={'--wait-accent':accent,'--wait-ink':ink,'--wait-focus':focus,'--wait-cols':view.columns} as CSSProperties;
 return <section className="waiting-room" data-waiting-game={game} style={theme}>
  <header className="waiting-hero"><img src={art} alt=""/><div><h1>{view.name}</h1><p>等候室</p></div></header>
  <div className="waiting-body">
   <section className="waiting-table" aria-label="玩家席位" ref={tableRef}>
    <header><h2>玩家席位</h2><p className="waiting-count"><strong>{view.seats.length}</strong> / {view.capacity} 人</p></header>
    <ul className="waiting-seats">
     {view.seats.map(seat=>{
      const info=waitingSeatModel(room,seat),caption=detail?.(seat)||(info.ai?'电脑':'');
      return <li key={seat.id} className="waiting-seat" data-waiting-seat={seat.id} data-self={info.self}>
       <div className="waiting-seat-identity"><div className="waiting-avatar" aria-hidden="true">{info.initial}</div><span className="seat-ready-badge" data-state={info.state}>{info.label}</span></div>
       <div className="waiting-seat-copy"><b title={seat.name}>{seat.name}{info.self&&<small> · 你</small>}</b>{caption&&<small>{caption}</small>}</div>
       <RoomSeatActions room={room} seat={seat} session={session} endpoint={endpoint} onRoom={onRoom} disabled={busy}/>
      </li>;
     })}
     {Array.from({length:view.capacity-view.seats.length},(_,i)=><li key={'empty-'+i} className="waiting-seat waiting-empty"><span aria-hidden="true">+</span>空位</li>)}
    </ul>
   </section>
   <aside className="waiting-options"><h2>{heading}</h2><p className="waiting-status" role="status">{view.status}</p>{children&&<div className="waiting-form">{children}</div>}</aside>
  </div>
 </section>;
}
