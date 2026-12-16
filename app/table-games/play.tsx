'use client';
import {gameRoomCode} from '../../public/room-entry-code.mjs';
import RoomMembership from '../room-membership';
import {WaitingRoom} from "../room-waiting";
import GameFrame from '../game-frame';
import {useEffect,useRef,useState} from 'react';
import {Gem,Cat,Copy,Check} from 'lucide-react';
import {usePlayerProfile,savedSessions,rememberSession} from '../player-profile';
import {RoomEntranceFields} from '../room-entrance';
import {tableRoomEndpoint} from '../../public/table-entry.mjs';
import '../power-grid/power-grid.css';
import './table-games.css';
type Room=any;
const info={splendor:{name:'璀璨宝石',en:'SPLENDOR / CLASSIC',prefix:'SP',max:4,Icon:Gem,title:'建立你的宝石商会',steps:[['收集宝石','拿3种不同颜色，或符合条件时拿同色2枚。'],['购买 / 预留','发展牌留下永久折扣；预留可拿黄金。'],['争夺声望','15分触发最后一轮，完成同等回合后结算。']]},'exploding-kittens':{name:'拆弹猫',en:'EXPLODING KITTENS / HOUSE RULES',prefix:'EK',max:5,Icon:Cat,title:'和朋友坐到同一桌',steps:[['先出牌，再抽牌','出牌不限次，抽1张才结束1次行动。'],['组合与反制','同名对子盲抽一张；索取由对方选给，可用不许出反制。'],['拆弹保命','抽到炸弹自动用拆弹，再秘密选择放回位置。']]}} as const;
export default function TableGame({game}:{game:keyof typeof info}){
 const cfg=info[game],Icon=cfg.Icon,{name:profileName}=usePlayerProfile();
 const [name,setName]=useState(profileName||'你'),[code,setCode]=useState(''),[room,setRoom]=useState<Room>(null),[busy,setBusy]=useState(false),[ready,setReady]=useState(false),[error,setError]=useState(''),[copied,setCopied]=useState(false),[retryRestore,setRetryRestore]=useState(0),[restoreFailed,setRestoreFailed]=useState(false);
 const session=useRef<{code:string;token:string}|null>(null),serial=useRef(0),inFlight=useRef(false),frame=useRef<HTMLIFrameElement>(null);
 const endpoint=tableRoomEndpoint(game),playing=!!room?.game,host=room?.myId===room?.host;
 useEffect(()=>()=>{serial.current++;},[]);
 function entrance(){setRestoreFailed(false);serial.current++;session.current=null;setRoom(null);setError('');setBusy(false);inFlight.current=false;history.replaceState(null,'','/'+game+'?new=1');}
 async function request(path:string,body?:object,token?:string){const r=await fetch(endpoint+path,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store'});let data:Room;try{data=await r.json();}catch{throw Error('房间服务暂时不可用，请稍后重试。');}if(!r.ok)throw Error(data.error||'请求失败');return data;}
 useEffect(()=>{
  setRestoreFailed(false);setReady(false);
  const generation=++serial.current,params=new URLSearchParams(location.search),wanted=params.get('room')?.trim().toUpperCase();
  if(wanted){setCode(wanted);const s=savedSessions(game).find(s=>s.code===wanted);if(s){session.current=s;void request('/'+wanted,undefined,s.token).then(data=>{if(serial.current===generation)setRoom(data);}).catch(e=>{if(serial.current===generation){session.current=null;setRestoreFailed(true);setError(e.message);}}).finally(()=>{if(serial.current===generation)setReady(true);});return;}}
  setReady(true);return()=>{serial.current++;};
 },[game,retryRestore]);
 useEffect(()=>{if(!room||playing)return;const generation=serial.current;let cancelled=false;const poll=()=>{const s=session.current;if(!s||inFlight.current)return;void request('/'+s.code,undefined,s.token).then(data=>{if(!cancelled&&serial.current===generation){setRoom((old:Room)=>!old||data.version>=old.version?data:old);setError('');}}).catch(e=>{if(!cancelled)setError(e.message);});};const timer=setInterval(poll,1800);window.addEventListener('board-room-seat-refresh',poll);return()=>{cancelled=true;window.removeEventListener('board-room-seat-refresh',poll);clearInterval(timer);};},[room?.code,playing]);
 useEffect(()=>{function message(e:MessageEvent){if(e.origin!==location.origin||e.source!==frame.current?.contentWindow||e.data?.game!==game)return;if(e.data?.type==='table-room-exit')entrance();}window.addEventListener('message',message);return()=>window.removeEventListener('message',message);},[game]);
 async function join(create:boolean){
  if(inFlight.current)return;inFlight.current=true;setBusy(true);setError('');const generation=serial.current;
  try{const target=create?'':await gameRoomCode(code,game);const old=!create?savedSessions(game).find(s=>s.code===target):null,data=old?await request('/'+target,undefined,old.token):await request(create?'':'/'+target+'/join',{name});
   if(generation!==serial.current)return;const s=old||{code:data.code,token:data.token};session.current=s;rememberSession(game,s);setRoom(data);history.replaceState(null,'','/'+game+'?room='+encodeURIComponent(s.code));
  }catch(e:any){if(generation===serial.current)setError(e.message);}finally{if(generation===serial.current){setBusy(false);inFlight.current=false;}}
 }
 async function operation(op:string,extra:object={}){
  const s=session.current;if(!s||!room||inFlight.current)return;inFlight.current=true;setBusy(true);setError('');const generation=serial.current;
  try{const data=await request('/'+s.code+'/'+op,{...extra,version:room.version,requestId:crypto.randomUUID()},s.token);if(generation===serial.current)setRoom(data);}
  catch(e:any){if(generation===serial.current){setError(e.message);try{const data=await request('/'+s.code,undefined,s.token);if(generation===serial.current)setRoom(data);}catch{}}}
  finally{if(generation===serial.current){inFlight.current=false;setBusy(false);}}
 }
 async function copy(){try{await navigator.clipboard.writeText(location.origin+'/?room='+(room.roomHub?.number??room.code));setCopied(true);setTimeout(()=>setCopied(false),1800);}catch{setError('请手动复制房间码 '+room.code);}}
 const guide=<details className="entry-guide"><summary>玩法</summary><div className="pg-guide"><ol>{cfg.steps.map(([title,text])=><li key={title}><b>{title}</b><p>{text}</p></li>)}</ol></div></details>;
 const src='/'+game+'/table.html?embed=1&room='+encodeURIComponent(room?.code||'');
 return <div className={'pg-shell table-game-shell '+game}>{!(playing)&&<header className="pg-header"><div>{!(game==='exploding-kittens'&&(playing))&&<span className="eyebrow">{cfg.en}</span>}<h1><Icon/>{cfg.name}</h1></div><div className="pg-header-right">{room&&<button onClick={copy} aria-label="复制邀请链接">{copied?<Check size={17}/>:<Copy size={17}/>} {room.roomHub?.number??room.code}</button>}</div></header>}{!playing&&<RoomMembership room={room} session={session.current} endpoint={endpoint} onRoom={setRoom} onLeave={entrance}/>} {error&&<div className="pg-error" role="alert">{error}{restoreFailed&&<button type="button" onClick={()=>{setError('');setRetryRestore(n=>n+1);}}>重试原席位</button>}</div>}
 {!ready?<main className="pg-setup"><p>正在恢复原席位…</p></main>:playing?<GameFrame ref={frame} className="table-game-frame" title={cfg.name+'牌桌'} src={src}/>:room?<WaitingRoom game={game} room={room} session={session.current} endpoint={endpoint} onRoom={setRoom} busy={busy}>{host?<><button disabled={busy||room.seats.length>=cfg.max} onClick={()=>void operation('configure',{addAI:true})}>添加电脑</button><button className="pg-primary" disabled={busy||room.membership?.canStart===false||room.seats.length<2} onClick={()=>void operation('start')}>开始对局</button></>:null}{guide}</WaitingRoom>:<main className="pg-setup"><section className="pg-panel"><RoomEntranceFields name={name} setName={setName} nameLabel="玩家昵称" code={code} setCode={setCode} prefix={cfg.prefix} gameName={cfg.name} busy={busy} onCreate={()=>void join(true)} onJoin={()=>void join(false)}/></section>{guide}</main>}</div>;
}
