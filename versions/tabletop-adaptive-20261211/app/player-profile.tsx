'use client';
import {createContext,useContext,useEffect,useState} from 'react';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {isTableGame,tableSessions,rememberTableSession,forgetTableSession,tableRoomEndpoint} from '../public/table-entry.mjs';
type Session={code:string;token:string};
type Profile={name:string;setName:(name:string)=>void;openSettings:()=>void};
const Context=createContext<Profile>({name:'',setName:()=>{},openSettings:()=>{}});
export const usePlayerProfile=()=>useContext(Context);
const socialGames=['werewolf','avalon','cheese-thief','werewords'];
export const sessionKey=(game:string)=>socialGames.includes(game)?'social-'+game:isTableGame(game)?game:game==='power-grid'?'pg':game==='holdem'?'th':game==='island-trade'?'it':'fcm';
export const roomEndpoint=(game:string)=>socialGames.includes(game)?'/api/social':isTableGame(game)?tableRoomEndpoint(game):game==='power-grid'?'/api/power-grid':game==='holdem'?'/api/holdem':game==='island-trade'?'/api/island-trade':'/api/rooms';
export function savedSessions(game:string):Session[]{if(isTableGame(game))return tableSessions(game);try{const key=sessionKey(game),all=JSON.parse(localStorage.getItem(key+'-sessions')??'{}'),current=JSON.parse(localStorage.getItem(key+'-session')??'null');if(current?.code)all[current.code]=current;return Object.values(all).filter((s:any)=>s&&typeof s.code==='string'&&typeof s.token==='string') as Session[];}catch{return [];}}
export function rememberSession(game:string,s:Session){if(isTableGame(game)){rememberTableSession(game,s);return;}const key=sessionKey(game),all=Object.fromEntries(savedSessions(game).map(s=>[s.code,s]));all[s.code]=s;localStorage.setItem(key+'-sessions',JSON.stringify(all));}
export function forgetSession(game:string,code:string){if(isTableGame(game)){forgetTableSession(game,code);return;}const key=sessionKey(game),all=Object.fromEntries(savedSessions(game).filter(s=>s.code!==code).map(s=>[s.code,s]));localStorage.setItem(key+'-sessions',JSON.stringify(all));try{if(JSON.parse(localStorage.getItem(key+'-session')??'null')?.code===code)localStorage.removeItem(key+'-session');}catch{}}
export function PlayerProfile({children}:{children:React.ReactNode}){
 const [name,changeName]=useState(''),[draft,setDraft]=useState(''),[ready,setReady]=useState(false),[open,setOpen]=useState(false),[message,setMessage]=useState('');
 useEffect(()=>{
  const load=()=>{try{const n=localStorage.getItem('board-player-name')??'';changeName(n);setDraft(n);}catch{}};
  load();setReady(true);
  window.addEventListener('board:profile-changed',load);
  return()=>window.removeEventListener('board:profile-changed',load);
 },[]);
 function setName(value:string){
  const next=value.trim();
  if(!next||next.length>24)return;
  try{
   localStorage.setItem('board-player-name',next);changeName(next);setDraft(next);
   window.dispatchEvent(new Event('board:profile-changed'));setOpen(false);setMessage('');
  }catch{setMessage('无法保存用户名，请重试。');}
 }
 const openSettings=()=>{setDraft(name);setOpen(true);};
 const form=<form onSubmit={e=>{e.preventDefault();setName(draft);}}><label>用户名<input autoFocus maxLength={24} value={draft} onChange={e=>setDraft(e.target.value)} placeholder="输入用户名"/></label><button className="profile-primary" disabled={!draft.trim()}>保存用户名</button>{message&&<p role="alert">{message}</p>}</form>;
 if(!ready)return null;
 return <Context.Provider value={{name,setName,openSettings}}>{!name?<main className="profile-welcome"><h1>欢迎来到桌游大全</h1>{form}</main>:<>{children}<Dialog open={open} onOpenChange={setOpen}><DialogContent className="profile-dialog"><DialogTitle>更改用户名</DialogTitle><DialogDescription>用于新加入的房间。</DialogDescription>{form}</DialogContent></Dialog></>}</Context.Provider>;
}
