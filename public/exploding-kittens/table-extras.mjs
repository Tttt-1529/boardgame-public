import{paintToy}from'./fun-effects.mjs';
import{replayModel}from'../room-replay.mjs';
import{seatReadiness,setSeatReadiness}from'../room-readiness.mjs';
const phrases=['放心摸','666','给我等着','这锅我不背','喵？','好活！'],toys=[['tomato','番茄'],['bucket','水桶'],['brick','砖头'],['flower','鲜花']],emotes=[['laugh','大笑'],['cry','哭哭'],['angry','炸毛'],['wow','震惊'],['cheer','庆祝'],['sleep','困了']];
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function funArt(kind){const shape=kind==='tomato'?'<circle cx="30" cy="34" r="22" fill="#ea6a57"/><path d="m30 18-5-12 8 5 10-4-6 12-8-1-9 4 5-9" fill="#639966"/><path d="M18 29q-5 9 0 15" stroke="#ffb1a0" fill="none" stroke-width="4"/>':kind==='bucket'?'<path d="M14 19h34l-5 34H20Z" fill="#85b7c4" stroke="#447d91" stroke-width="3"/><ellipse cx="31" cy="19" rx="17" ry="7" fill="#d6eff1"/><path d="M15 28q-5-26 16-26 21 0 16 26" fill="none" stroke="#ceceba" stroke-width="3"/>':kind==='brick'?'<path d="m9 26 29-13 18 12-28 15Z" fill="#d39777"/><path d="m9 26 19 14v17L9 44Z" fill="#a96e58"/><path d="m28 40 28-15v19L28 57Z" fill="#bc7b60"/><path d="m17 27 17-8m-7 16 17-8" stroke="#ac735c" stroke-width="3"/>':kind==='flower'?'<path d="M30 30v28m0-13q20-22 24-12-2 13-24 12m0-6Q7 15 7 31q0 11 23 8" fill="#76a576" stroke="#548a61" stroke-width="3"/><g fill="#ed9c9c"><circle cx="29" cy="11" r="10"/><circle cx="19" cy="21" r="10"/><circle cx="39" cy="21" r="10"/><circle cx="30" cy="29" r="10"/></g><circle cx="30" cy="20" r="7" fill="#ffe198"/>':catFace(kind);return'<svg class="fun-art fun-'+kind+'" viewBox="0 0 64 64" aria-hidden="true">'+shape+'</svg>';}
function catFace(k){const eyes=k==='laugh'?'<path d="m15 26 8-4 5 5m8 0 5-5 8 4"/>':k==='cry'?'<path d="m15 24 12 5m10 0 12-5"/><path class="fun-tears" d="M18 31v16m28-16v16" stroke="#79bacd" stroke-width="6"/>':k==='angry'?'<path d="m15 22 12 7m10 0 12-7m-32 3v4m28-4v4"/>':k==='sleep'?'<path d="m15 29 13 0m9 0h13m-30 11q12 5 23 0"/>':k==='wow'?'<circle cx="21" cy="27" r="4"/><circle cx="43" cy="27" r="4"/><ellipse cx="32" cy="41" rx="6" ry="9"/>':'<path d="m15 28 6 5 7-9m8 0 7 9 6-5"/>';const mouth=['wow','sleep'].includes(k)?'':k==='laugh'?'<path d="M21 38h22q-3 19-11 17-8 2-11-17Z" fill="#975953" stroke="none"/><path d="M27 49h11" stroke="#efb0a2" stroke-width="5"/>':k==='angry'?'<path d="m25 43 7-5 7 5"/>':'<path d="M24 41q8 11 16 0"/>';return'<path d="m11 19-1-15 17 10h10L54 4l-1 15q10 9 5 27-5 14-26 14S6 60 5 46q-4-18 6-27Z" fill="'+(k==='angry'?'#e8b187':'#f2cf91')+'" stroke="#a67c54" stroke-width="2"/><g stroke="#765644" stroke-width="3" fill="none" stroke-linecap="round">'+eyes+mouth+'</g><path d="m9 38-7-1m7 7-7 2m53-8 7-1m-7 7 7 2" stroke="#b08a64" stroke-width="2"/>';}
export function createCatExtras({clock,online,notify}){if(typeof document==='undefined'||typeof document.createElement!=='function')return{update(){},clear(){}};let v=null,id=null,room=null,root=null,layer=null,chat=null,dock=null,menu=null,raf=0,events=[],localSeq=0,localLast=-Infinity,roomKey='',lastFocus=null,lastChatId=0;const reduced=false;
 const center=x=>{const e=root?.querySelector('[data-seat-id="'+x+'"] .physical-cat-avatar');if(!e)return null;const b=e.getBoundingClientRect();return{x:b.x+b.width/2,y:b.y+b.height/2,w:b.width,h:b.height};};
 function make(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;}
 function closeMenus(){menu?.remove();menu=null;}
 async function send(body){closeMenus();if(online.opened){await online.write('fun',body);return;}const now=clock();if(now-localLast<1200)return notify('歇一会儿，再来喵');localLast=now;events.push({id:++localSeq,epoch:'local',actor:id,actorName:v.players.find(p=>p.id===id)?.name,at:now,target:body.target??null,kind:body.kind,text:body.kind==='phrase'?phrases[body.phrase]:body.text??''});if(!raf)raf=requestAnimationFrame(frame);}
 function buttons(target){const box=make('div','cat-fun-buttons');for(const[k,label]of toys){const b=make('button',null);b.type='button';b.title=label;b.setAttribute('aria-label','扔'+label);b.innerHTML=funArt(k);b.onclick=()=>send({kind:k,target});box.append(b);}return box;}
 function emojis(){const box=make('div','cat-fun-emojis');for(const[k,label]of emotes){const b=make('button');b.type='button';b.title=label;b.setAttribute('aria-label','表情'+label);b.innerHTML=funArt(k);b.onclick=()=>send({kind:k});box.append(b);}return box;}
 function context(e){const seat=e.target.closest?.('.physical-cat-seat');if(!seat||seat.dataset.seatId===id)return;e.preventDefault();closeMenus();const target=seat.dataset.seatId;if(!v.players.some(p=>p.id===target))return;menu=make('div','cat-fun-menu');menu.setAttribute('role','menu');menu.setAttribute('aria-label','玩家趣味互动');menu.style.left=Math.max(8,Math.min(e.clientX,innerWidth-250))+'px';menu.style.top=Math.max(8,Math.min(e.clientY,innerHeight-225))+'px';menu.append(make('b',null,v.players.find(p=>p.id===target).name),buttons(target),emojis());if(room?.game?.phase==='finished'&&room.host===room.myId&&room.membership?.canKick&&room.seats.some(p=>p.id===target)){const kick=make('button','cat-fun-kick','移除玩家');kick.type='button';kick.onclick=()=>{closeMenus();void online.write('kick',{playerId:target});};menu.append(kick);}document.body.append(menu);}
 function ensureChat(){
  if(chat)return;
  dock=make('div','cat-table-tools');
  chat=make('details','cat-chat-dock');dock.append(chat);
  const toggle=make('summary','cat-chat-summary','🐾 猫窝聊天');
  const panel=make('div','cat-chat-panel'),history=make('ol','cat-chat-history');
  history.setAttribute('aria-label','聊天消息');
  history.setAttribute('role','log');history.tabIndex=0;
  const form=make('form','cat-fun-chat');
  form.setAttribute('aria-label','拆弹猫桌边聊天');
  const quick=make('details','cat-chat-quick'),face=make('summary','fun-open','☺');
  face.setAttribute('aria-label','快捷语与动态表情');
  const phrasesBox=make('div','cat-fun-phrases');
  phrases.forEach((text,i)=>{
   const btn=make('button',null,text);btn.type='button';
   btn.onclick=()=>{quick.open=false;void send({kind:'phrase',phrase:i});};
   phrasesBox.append(btn);
  });
  const quickPanel=make('div','cat-chat-quick-panel');
  quickPanel.append(phrasesBox,emojis());
  quickPanel.addEventListener('click',event=>{if(event.target.closest('.cat-fun-emojis button'))quick.open=false;});
  quick.append(face,quickPanel);
  const input=make('input');input.placeholder='聊两句';input.maxLength=50;input.enterKeyHint='send';
  input.setAttribute('aria-label','桌边消息');
  const go=make('button','fun-send','发送');go.type='submit';go.setAttribute('aria-label','发送消息');
  form.onsubmit=event=>{
   event.preventDefault();
   const value=input.value.trim();
   if(value){void send({kind:'text',text:value});input.value='';}
  };
  chat.ontoggle=()=>{
   if(chat.open){history.scrollTop=history.scrollHeight;chat.removeAttribute('data-unread');}
  };
  chat.onkeydown=event=>{
   if(event.target.closest('input,button,summary'))event.stopPropagation();
   if(event.key==='Escape'&&chat.open){
    event.stopPropagation();
    if(quick.open){quick.open=false;face.focus();}
    else{chat.open=false;toggle.focus();}
   }
  };
  form.append(quick,input,go);
  panel.append(history,form);chat.append(toggle,panel);
 }
 function updateChatHistory(){
  const pending=events.filter(event=>['text','phrase'].includes(event.kind)&&event.id>lastChatId);
  if(!pending.length)return;
  const list=chat.querySelector('.cat-chat-history');
  const following=list.scrollHeight-list.clientHeight-list.scrollTop<24;
  for(const event of pending){
   lastChatId=event.id;
   const row=make('li');
   row.append(make('b',null,event.actorName),make('span',null,event.text));
   list.append(row);
   if(list.children.length>36)list.firstElementChild.remove();
   if(!chat.open)chat.dataset.unread='true';
  }
  if(following)list.scrollTop=list.scrollHeight;
 }
 function frame(){raf=0;const scene=root?.querySelector('.cat-physical-scene');if(!v||!scene)return clear();const now=clock();ensureChat();updateChatHistory();const moved=dock.parentElement!==scene.parentElement;if(moved){scene.parentElement.append(dock);if(lastFocus){const input=chat.querySelector('input');input.focus({preventScroll:true});input.setSelectionRange(lastFocus.start,lastFocus.end);lastFocus=null;}}const finished=room?.game?.phase==='finished';if(dock.hidden!==finished)dock.hidden=finished;if(!layer){layer=make('div','cat-fun-layer');layer.setAttribute('aria-live','polite');document.body.append(layer);}const alive=events.filter(e=>now-e.at>=0&&now-e.at<6500),current=alive.filter(e=>toys.some(([k])=>k===e.kind)||!alive.some(n=>n.actor===e.actor&&n.id>e.id&&!toys.some(([k])=>k===n.kind)));for(const old of [...layer.children])if(!current.some(e=>String(e.id)===old.dataset.event))old.remove();for(const e of current){let el=layer.querySelector('[data-event="'+e.id+'"]');if(!el){el=make('div','cat-fun-event');el.dataset.event=String(e.id);el.dataset.kind=e.kind;el.setAttribute('aria-label',e.actorName+(e.targetName?' 向'+e.targetName:'')+' '+(e.text||e.kind));layer.append(el);}const a=center(e.actor),b=center(e.target);if(!a)continue;const age=now-e.at;if(toys.some(([k])=>k===e.kind)){paintToy(el,e,age,a,b,{reduced,art:funArt});}else{const speech=e.kind==='text'||e.kind==='phrase';el.className='cat-fun-event '+(speech?'fun-speech':'fun-emoji '+e.kind);el.dataset.emotePlacement=speech?'above':'avatar';el.style.cssText='left:'+(speech?Math.max(60,Math.min(innerWidth-60,a.x)):a.x)+'px;top:'+(speech?a.y-65:a.y)+'px;opacity:'+Math.min(1,(6500-age)/900)+(speech?'':';width:'+(a.w+10)+'px;height:'+(a.h+10)+'px');if(e.text){if(el.textContent!==e.text)el.textContent=e.text;}else if(!el.firstChild)el.innerHTML=funArt(e.kind);}}events=current;if(events.length)raf=requestAnimationFrame(frame);}
 function replay(){
  const scene=root.querySelector('.cat-physical-scene.cat-game-finished');
  if(!scene||!room?.membership?.lobby)return;
  const seats=new Map(room.seats.map(seat=>[seat.id,seat]));
  for(const el of scene.querySelectorAll('.physical-cat-seat[data-seat-id]')){
   const seat=seats.get(el.dataset.seatId);
   if(seat)setSeatReadiness(el.querySelector('.physical-cat-avatar'),seatReadiness(room,seat));
  }
  const m=replayModel(room);
  if(!m)return;
  const bar=make('div','cat-table-replay');
  bar.setAttribute('role','group');
  bar.setAttribute('aria-label','下一局');
  const btn=make('button',null,m.host?'开始':m.ready?'取消准备':'准备');
  btn.type='button';
  btn.disabled=m.host&&!m.canStart;
  if(!m.host)btn.setAttribute('aria-pressed',String(m.ready));
  btn.onclick=()=>online.write(m.host?'rematch':'ready',m.host?{}:{ready:!m.ready});
  bar.append(btn);
  scene.append(bar);
 }
 function clear(){cancelAnimationFrame(raf);raf=0;layer?.remove();layer=null;dock?.remove();dock=null;chat=null;lastChatId=0;closeMenus();events=[];roomKey='';}
 document.addEventListener('pointerdown',e=>{if(menu&&!menu.contains(e.target))closeMenus();});document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenus();});
 return{beforeRender(){const input=chat?.querySelector('input');lastFocus=input&&document.activeElement===input?{start:input.selectionStart,end:input.selectionEnd}:null;},update(view,myId,clientRoot){v=view;id=myId;root=clientRoot;room=online.opened?online.room:null;const nextKey=room?room.code+':'+(room.fun?.epoch??''):'local';if(roomKey!==nextKey){clear();roomKey=nextKey;}if(room)events=room.fun?.events??[];root.oncontextmenu=context;replay();if(room?.game?.phase==='finished')for(const seat of root.querySelectorAll('[data-seat-id]'))if(!room.seats.some(p=>p.id===seat.dataset.seatId))seat.style.visibility='hidden';if(raf)cancelAnimationFrame(raf);frame();},clear};}
