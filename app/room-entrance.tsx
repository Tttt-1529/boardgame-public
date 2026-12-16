'use client';
import {useEffect,useRef} from 'react';
import {validRoomCode} from '../public/room-entry-code.mjs';
// The same create/join controls are used by Power Grid and the two card games.
type Props={name:string;setName:(v:string)=>void;nameLabel:string;code:string;setCode:(v:string)=>void;prefix:string;gameName:string;busy:boolean;restoring?:boolean;revealInvite?:boolean;onCreate:()=>void;onJoin:()=>void};
export function RoomEntranceFields({name,setName,nameLabel,code,setCode,gameName,busy,restoring=false,revealInvite=false,onCreate,onJoin}:Props){
 const join=useRef<HTMLDetailsElement>(null);
 useEffect(()=>{if(revealInvite&&join.current)join.current.open=true;},[revealInvite]);
 return <><label>{nameLabel}<input maxLength={24} value={name} onChange={e=>setName(e.target.value)}/></label><button className="pg-primary" disabled={busy||restoring||!name.trim()} onClick={onCreate}>创建房间</button><details className="room-join" ref={join}><summary>加入房间</summary><form className="pg-join" onSubmit={e=>{e.preventDefault();onJoin();}}><input aria-label={gameName+'房间码'} placeholder="六位数字房号" value={code} maxLength={10} onChange={e=>setCode(e.target.value.toUpperCase())}/><button disabled={busy||restoring||!validRoomCode(code)||!name.trim()} >确认加入</button></form></details></>;
}
