import {seatReadiness} from '../public/room-readiness.mjs';
import{replayModel}from'../public/room-replay.mjs';
import {useState} from 'react';
import './room-membership.css';
type Props={room:any;session:any;endpoint:string;onRoom:(r:any)=>void;onLeave?:()=>void;separateRematch?:boolean};
function useMembershipCommand({room,session,endpoint,onRoom,onLeave}:Props){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 async function send(op:string,body:any={}){if(busy||!room||!session)return;setBusy(true);setError('');try{
  const r=await fetch(endpoint+'/'+room.code+'/'+op,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.token},body:JSON.stringify({...body,version:room.version,requestId:crypto.randomUUID()})}),data:any=await r.json();
  if(!r.ok){if(r.status===409){const fresh=await fetch(endpoint+'/'+room.code,{headers:{Authorization:'Bearer '+session.token}});if(fresh.ok)onRoom(await fresh.json());}throw Error(data.error||'操作未完成');}
  if(op==='leave'){onLeave?.();return;}onRoom(data);
 }catch(e:any){setError(e.message);}finally{setBusy(false);}}
 return{send,busy,error};
}
/** This control belongs to one visible player-name row, not to a target selector. */
export function RoomSeatActions(props:Props&{seat:any;disabled?:boolean}){
 const {room,session,seat,disabled}=props,{send,busy,error}=useMembershipCommand(props);
 if(!room?.membership||!session||!seat)return null;
 const m=room.membership,canKick=m.canKick&&!room.game&&seat.id!==room.myId,canReady=m.lobby&&!room.game&&seat.id===room.myId&&room.host!==room.myId&&!m.away;
 if(!canKick&&!canReady)return null;
 return <span className="member-seat-actions" data-member-seat={seat.id} onClick={e=>e.stopPropagation()}>
  {canKick&&<button type="button" className="member-remove" aria-label={'移除'+seat.name} disabled={busy||disabled} data-member-action="kick" onClick={()=>send('kick',{playerId:seat.id})}>移除</button>}
  {canReady&&<button type="button" className={seat.ready?'member-ready':''} disabled={busy||disabled} data-member-action="ready" onClick={()=>send('ready',{ready:!seat.ready})}>{seat.ready?'取消准备':'准备'}</button>}
  {error&&<small className="member-error" role="alert">{error}</small>}
 </span>;
}
export default function RoomMembership(props:Props){
 const{room,session,onRoom}=props,{send,busy,error}=useMembershipCommand(props);
 if(!room?.membership||!session)return null;
 const m=room.membership;
 return <section className="room-membership" data-away={m.away?'true':'false'} aria-label="房间管理">
  {m.lobby&&room.game&&!props.separateRematch&&<div className="member-finished-seats">{room.seats.map((seat:any)=><div className="member-seat-row" key={seat.id}><b>{seat.name}</b><span className="seat-ready-badge" data-state={seatReadiness(room,seat)}>{seat.id===room.host?'房主':seat.ready||seat.ai&&!seat.human?'准备':'未准备'}</span></div>)}</div>}
  {m.away&&<><span role="status">{m.takeover==='computer'?'电脑正在托管你的席位':'你的席位已保留'}</span><button disabled={busy} onClick={()=>send('resume')}>接回操作</button></>}
  <button disabled={busy} onClick={()=>send('leave')}>退出房间</button>{error&&<span className="member-error" role="alert">{error}</span>}
 </section>;
}

export function TableReplayControls(props:Props&{onStart:()=>void;starting?:boolean;startLabel?:string}){const m=replayModel(props.room),{send,busy,error}=useMembershipCommand(props);if(!m)return null;return <div className="room-replay-center" role="group" aria-label="下一局">{m.host?<button className="table-start" disabled={busy||props.starting||!m.canStart} onClick={props.onStart}>{props.startLabel??'开始'}</button>:<button className={m.ready?'ready active':'ready'} disabled={busy||props.starting} onClick={()=>send('ready',{ready:!m.ready})}>{m.ready?'取消准备':'准备'}</button>}{m.host&&m.waiting>0&&<small>等 {m.waiting} 人准备</small>}{error&&<small role="alert">{error}</small>}</div>;}
