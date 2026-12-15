import {athleteWordmarks,gameAtmosphere} from './room-entry-theme.mjs';
import {findGame} from './lobby-catalog.mjs';
import {roomGame} from './room-hub-catalog.mjs';
import {isSeatReady,seatReadiness} from './room-readiness.mjs';

export function waitingRoomModel(game,room){
 const catalog=roomGame(game),seats=room.seats,host=room.host===room.myId;
 const variantMinimum=game==='werewords'?room.catalog?.variantMinimums?.[room.preset?.variant]:undefined;
 const min=room.preset?.count||(variantMinimum??catalog.min);
 const capacity=Math.max(seats.length,room.preset?.count||catalog.max);
 const waiting=seats.filter(seat=>seat.id!==room.host&&!isSeatReady(room,seat)).length;
 const missing=Math.max(0,min-seats.length);
 const status=missing?'还差 '+missing+' 人开局':waiting?'等待 '+waiting+' 人准备':host?'玩家已就绪':'等待房主开局';
 return {name:findGame(game)?.name??catalog.name,palette:gameAtmosphere(game),seats,host,status,capacity,
  columns:capacity<=4?capacity:Math.min(4,Math.ceil(capacity/2))};
}

export function waitingSeatModel(room,seat){
 const ai=Boolean(seat.ai&&!seat.human),self=seat.id===room.myId;
 const state=seatReadiness(room,seat);
 return {ai,self,state,label:{host:'房主',ready:'准备',waiting:'未准备'}[state],
  initial:ai?'▦':Array.from(seat.name.trim())[0]??'·'};
}

export function installWaitingRoomStyles(){
 if(document.head.querySelector('[data-room-waiting-style]'))return;
 const css=document.createElement('link');
 css.rel='stylesheet';css.href='/room-waiting.css?v=55';css.dataset.roomWaitingStyle='';
 document.head.append(css);
}

const escapeText=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function renderWaitingRoom(game,room,{settings='',seatActions=()=>'',seatArt=()=>'',seatDetail=()=>'',head='开局'}={}){
 const view=waitingRoomModel(game,room),{accent,ink,focus,art}=view.palette;
 const title=game==='magical-athlete'?athleteWordmarks.lobby:escapeText(view.name);
 const tiles=view.seats.map(seat=>{
  const info=waitingSeatModel(room,seat),portrait=seatArt(seat),detail=seatDetail(seat)||(info.ai?'电脑':'');
  return `<li class="waiting-seat" data-waiting-seat="${escapeText(seat.id)}" data-self="${info.self}"><div class="waiting-seat-identity"><div class="waiting-avatar" aria-hidden="true">${portrait||escapeText(info.initial)}</div><span class="seat-ready-badge" data-state="${info.state}">${info.label}</span></div><div class="waiting-seat-copy"><b>${escapeText(seat.name)}${info.self?'<small> · 你</small>':''}</b>${detail?`<small>${escapeText(detail)}</small>`:''}</div>${seatActions(seat)}</li>`;
 });
 while(tiles.length<view.capacity)tiles.push('<li class="waiting-seat waiting-empty"><span aria-hidden="true">+</span>空位</li>');
 return `<section class="waiting-room" data-waiting-game="${game}" style="--wait-accent:${accent};--wait-ink:${ink};--wait-focus:${focus};--wait-cols:${view.columns}"><header class="waiting-hero"><img src="${art}" alt=""><div><h1>${title}</h1><p>等候室</p></div></header><div class="waiting-body"><section class="waiting-table" aria-label="玩家席位"><header><h2>玩家席位</h2><p class="waiting-count"><strong>${view.seats.length}</strong> / ${view.capacity} 人</p></header><ul class="waiting-seats">${tiles.join('')}</ul></section><aside class="waiting-options"><h2>${escapeText(head)}</h2><p class="waiting-status" role="status">${escapeText(view.status)}</p><div class="waiting-form">${settings}</div></aside></div></section>`;
}
