'use client';
import {useEffect,useState} from 'react';
import {Search,Users,Mic,Monitor,ArrowUpRight,Gamepad2} from 'lucide-react';
import {gameCategories,games} from '../public/lobby-catalog.mjs';
import {usePlayerProfile} from './player-profile';
import RoomCodeEntry from './room-code-entry';
import {savedRoomSeats} from '../public/room-hub-client.mjs';

export default function GameLobby(){
 const {name}=usePlayerProfile(),[query,setQuery]=useState(''),[category,setCategory]=useState('all');
 const [rooms,setRooms]=useState<any[]>([]);
 useEffect(()=>{let active=true;const refresh=()=>{void savedRoomSeats().then(value=>{if(active)setRooms(value);});};
  refresh();window.addEventListener('pageshow',refresh);return()=>{active=false;window.removeEventListener('pageshow',refresh);};},[]);
 const seatFor=(game:string)=>rooms.find(room=>room.game===game);
 const term=query.trim().toLowerCase();
 const shown=games.filter(g=>(category==='all'||g.category===category)&&[g.name,g.terms,g.description].join(' ').toLowerCase().includes(term));
 return <main className="lobby modern-game-lobby">
  <header className="lobby-headline"><div><h1>{name}，挑一款开桌。</h1></div><RoomCodeEntry/></header>
  {!!rooms.length&&<div className="lobby-active-rooms" aria-label="我的房间">{rooms.map(room=><a key={room.number} href={room.path}>{room.name} · 房间 {room.number} · {room.count}/{room.capacity} 人</a>)}</div>}
  <section className="library-section" aria-label="游戏列表">
   <div className="library-tools"><h2>游戏库 <span>{games.length}</span></h2><div className="lobby-search"><Search size={18}/><input type="search" aria-label="搜索桌游" placeholder="搜索游戏名称" value={query} onChange={e=>setQuery(e.target.value)}/></div></div>
   <div className="library-filters"><div className="lobby-filters" role="group" aria-label="游戏分类">{[{id:'all',name:'全部游戏'},...gameCategories].map(item=><button key={item.id} type="button" aria-pressed={category===item.id} onClick={()=>setCategory(item.id)}>{item.name}<span>{item.id==='all'?games.length:games.filter(g=>g.category===item.id).length}</span></button>)}</div>
    </div>
   {gameCategories.map(section=>{const cards=shown.filter(g=>g.category===section.id);return cards.length?<section className="library-category" id={section.id} key={section.id}><div className="library-category-heading"><h3>{section.name} <span>{cards.length}</span></h3><p>{section.description}</p></div><div className="library-grid">{cards.map(g=><a key={g.id} className="library-card" href={seatFor(g.id)?.path??g.href} data-game-id={g.id}><div className="library-cover" aria-hidden="true" style={{backgroundPosition:((g.art%4)*100/3)+'% '+(Math.floor(g.art/4)*100/3)+'%'}}/><div className="library-card-content"><h4>{g.name}<ArrowUpRight size={17}/></h4><p>{g.description}</p>{seatFor(g.id)&&<span className="library-room-link">房间 {seatFor(g.id).number} · {seatFor(g.id).count}/{seatFor(g.id).capacity} 人</span>}<div className="library-card-details"><span><Users size={15}/>{g.players}</span>{g.voice?<span><Mic size={15}/>语音联机</span>:g.online?<span><Gamepad2 size={15}/>好友联机</span>:null}{g.local&&<span><Monitor size={15}/>人机</span>}</div></div></a>)}</div></section>:null})}
   {!shown.length&&<div className="library-empty"><Search size={26}/><h3>没有找到游戏</h3><button onClick={()=>{setQuery('');setCategory('all');}}>清除筛选</button></div>}
   <p className="library-result-count" aria-live="polite">显示 {shown.length} 款</p>
  </section>
 </main>;
}
