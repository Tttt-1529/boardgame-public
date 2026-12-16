'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {createRoomSession} from '../public/room-session.mjs';
import {roomGame} from '../public/room-hub-catalog.mjs';
import {usePlayerProfile} from './player-profile';
import {RoomEntranceFields} from './room-entrance';
import RoomMembership,{TableReplayControls} from './room-membership';
import {WaitingRoom} from './room-waiting';
import './quick-room.css';

export function useQuickRoom(kind:string){
 const {name:profile}=usePlayerProfile();
 const [snapshot,setSnapshot]=useState<any>({room:null,session:null,busy:false,error:''});
 const [name,setName]=useState(profile),[code,setCode]=useState(''),[invite,setInvite]=useState(false);
 const client=useRef<any>(null);
 useEffect(()=>{
  const next=createRoomSession(kind,setSnapshot);
  client.current=next;setCode(next.target);setInvite(Boolean(next.target));next.restore();
  return ()=>{next.dispose();client.current=null;};
 },[kind]);
 const join=(create:boolean)=>client.current?.join(create?'':code,name);
 const write=(op:string,extra?:object)=>client.current?.write(op,extra);
 return {kind,...snapshot,name,setName,code,setCode,invite,join,write,
  onRoom:(next:any)=>client.current?.accept(next),onLeave:()=>client.current?.exit()};
}
export function QuickRoomControls({state,guide}: {state:any,guide?:ReactNode}){
 const {kind,room,session,busy,error,onRoom,onLeave,write}=state;
 const cfg=roomGame(kind)!;
 return <>
  <RoomMembership room={room} session={session} endpoint={cfg.endpoint} onRoom={onRoom} onLeave={onLeave}/>
  {error&&<p role="alert">{error}</p>}
  {room?.game?.phase==='finished'&&<TableReplayControls room={room} session={session} endpoint={cfg.endpoint} onRoom={onRoom} onStart={()=>write('rematch')} starting={busy}/>}
  {!room?<section className="quick-entry">
   <RoomEntranceFields name={state.name} setName={state.setName} nameLabel="玩家昵称" code={state.code} setCode={state.setCode} prefix="" gameName={cfg.name} busy={busy} revealInvite={state.invite} onCreate={()=>state.join(true)} onJoin={()=>state.join(false)}/>
   {guide}
  </section>:!room.game?<WaitingRoom game={kind} room={room} session={session} endpoint={cfg.endpoint} onRoom={onRoom} busy={busy}>
   {room.host===room.myId&&<>
    <button disabled={busy||room.seats.length>=cfg.max} onClick={()=>write('configure',{addAI:true})}>添加电脑</button>
    <button className="waiting-primary" disabled={busy||room.seats.length<cfg.min||room.membership?.canStart===false} onClick={()=>write('start')}>开始对局</button>
   </>}
   {guide}
  </WaitingRoom>:null}
 </>;
}
