'use client';
import {useEffect,useState} from 'react';
import {usePathname} from 'next/navigation';
import {Eye,History} from 'lucide-react';
import {sessionKey} from './player-profile';
import './replay/replay.css';
export function ReplayEntry(){
 const path=usePathname(),[code,setCode]=useState('');
 useEffect(()=>{
  const sync=()=>{let next=new URLSearchParams(location.search).get('room')?.toUpperCase()??'';if(!next&&['/food-chain','/power-grid','/holdem','/island-trade'].includes(path??''))try{next=JSON.parse(localStorage.getItem(sessionKey(path!.slice(1))+'-session')??'null')?.code??'';}catch{}setCode(/^(?:[A-F0-9]{8}|PG[A-F0-9]{6}|TH[A-F0-9]{6}|IS[A-F0-9]{6})$/.test(next)?next:'');};
  sync();const timer=setInterval(sync,2000);return()=>clearInterval(timer);
 },[path]);
 if(path==='/replay')return null;
 return <a className="nav-replay" href={'/replay'+(code?'?room='+code:'')} aria-label="观战与复盘"><Eye size={16}/><span>复盘</span></a>;
}
