import {tableChatTheme} from './table-chat-theme.mjs';

const emojis={
 'magical-athlete':['🏁','🎲','🏆','💨'],'sports':['🏁','🎲','🏆','💨'], 'cheese-thief':['🧀','🐭','🐾','🌙'],
 werewolf:['🌙','🐺','🔮','🧪'],avalon:['⚔️','🛡️','👑','✨'],werewords:['📜','🔮','💡','🌙'],
 'exploding-kittens':['🐾','😼','💣','🧶'],holdem:['♠️','♥️','💰','😎'],splendor:['💎','👑','🪙','✨'],
 'power-grid':['⚡','🔌','🏭','💡'],'food-chain':['🍔','🍕','🥤','🍟'],'island-trade':['⛵','🧭','🏝️','⚓'],
 'guild-workshop':['⚒️','🪙','🧰','✨'],'valley-rail':['🚂','🚉','⛏️','⛰️'],'card-chaos':['🃏','💥','🎯','✨'],
 'sichuan-mahjong':['🀄','🍵','💰','👏'],richman:['💰','🏠','🎲','🤝']
};
export const node=(tag,text='',className='')=>{
 const el=document.createElement(tag);
 el.textContent=text;el.className=className;
 return el;
};
export function button(text,click){
 const el=node('button',text);el.type='button';el.onclick=click;return el;
}
export const watchStorage=number=>'room-audience:'+number;
export function enterSpectator({number,token}){
 if(!/^\d{6,9}$/.test(number)||!/^[a-f0-9]{48,64}$/.test(token))return;
 sessionStorage.setItem(watchStorage(number),token);
 window.top.location.assign('/room-watch.html?room='+number);
}
export async function roomAudience(fetcher,number,token,op='',body,query=''){
 const response=await fetcher('/api/room-hub/audience'+(op?'/'+op:'')+'?number='+number+query,{
  headers:{Authorization:'Bearer '+token,...(body&&{'Content-Type':'application/json'})},
  ...(body&&{method:'POST',body:JSON.stringify(body)}),
 });
 const packet=await response.json();
 if(!response.ok)throw Object.assign(Error(packet.error??'房间操作失败'),{status:response.status});
 return packet;
}
export function createLobbyChat(send,theme=null){
 const section=node('section','','audience-chat'),title=node('h3','房间聊天'),list=node('ol','','audience-messages');
 list.setAttribute('aria-label','聊天消息');
 list.setAttribute('role','log');list.tabIndex=0;
 const form=node('form','','audience-chat-form'),field=node('input'),error=node('p','','audience-error');
 const emojiMenu=node('details','','audience-emoji-menu'),emojiToggle=node('summary','☺'),icons=node('div','','audience-emojis');
 emojiToggle.setAttribute('aria-label','表情');
 emojiMenu.append(emojiToggle,icons);
 error.setAttribute('role','status');field.maxLength=180;field.placeholder='输入消息';field.setAttribute('aria-label','输入消息');
 field.autocomplete='off';field.enterKeyHint='send';
 const submit=node('button','发送');submit.type='submit';
 form.append(emojiMenu,field,submit);
 if(!theme)section.append(title);
 section.append(list,form,error);
 const replies=node('div','','table-chat-replies'),readOnly=node('p','等待发言','table-chat-listen');
 if(theme){
  for(const text of theme.replies)replies.append(button(text,()=>{field.value=text;field.focus();}));
  section.append(replies,readOnly);
 }
 let game='',signature='';
 form.onsubmit=async event=>{
  event.preventDefault();
  const message=field.value.trim();
  if(!message||submit.disabled)return;
  error.textContent='';submit.disabled=true;
  try{await send(message);field.value='';}
  catch(e){error.textContent=e.message;}
  finally{submit.disabled=false;}
 };
 function update(kind,messages){
  if(kind!==game){game=kind;icons.replaceChildren(...(theme?.emojis??emojis[game]??['👏','🎲','✨','🤝']).map(emoji=>button(emoji,()=>{
   if(field.value.length+emoji.length<=field.maxLength)field.value+=emoji;
   emojiMenu.open=false;field.focus();
  })));}
  const next=messages.map(m=>m.id).join(':');
  if(signature===next)return;signature=next;
  const following=list.scrollHeight-list.clientHeight-list.scrollTop<24,previousTop=list.scrollTop;
  list.replaceChildren(...messages.map(m=>{
   const line=node('li'),name=node('b',m.name);line.append(name,node('span',m.text));return line;
  }));
  if(following)list.scrollTop=list.scrollHeight;
  else list.scrollTop=previousTop;
 }
 function writeState(canSend){
  if(form.hidden===canSend)form.hidden=!canSend;
  if(replies.hidden===canSend)replies.hidden=!canSend;
  if(readOnly.hidden!==canSend)readOnly.hidden=canSend;
  if(!canSend){emojiMenu.open=false;field.value='';error.textContent='';}
 }
 return {section,update,writeState};
}
function createTableChat(fetcher){
 let details,composer,ctx=null,seen=null,cursor=null,lastMetaId=null,request=null,timer=null;
 let tick;
 function reset(){
  clearTimeout(tick);clearInterval(timer);
  timer=null;ctx=null;seen=null;cursor=null;lastMetaId=null;request=null;
  details?.remove();details=null;composer=null;
 }
 function same(state){return ctx?.number===state.number&&ctx?.key===state.key&&ctx?.auth===state.auth;}
 function badge(){
  const unread=!!cursor&&cursor!==seen;
  if(details&&details.dataset.unread!==String(unread))details.dataset.unread=String(unread);
 }
 function apply(state,packet){
  if(!same(state)||packet.access.key!==state.key)return;
  cursor=packet.access.lastId;
  if(details.open)seen=cursor;
  composer.update(state.game,packet.chat);
  badge();
 }
 async function load(){
  if(!ctx||!details.open||request)return;
  const state=ctx;
  const work=roomAudience(fetcher,state.number,state.auth,'tablechat');
  request=work;
  try{apply(state,await work);}catch{}
  finally{if(request===work)request=null;}
 }
 function openPanel(theme,game){
  details=node('details','','table-chat');
  details.dataset.pattern=theme.pattern;
  for(const name of ['ink','surface','accent'])details.style.setProperty('--chat-'+name,theme[name]);
  const summary=node('summary');
  const mark=node('span',theme.mark,'table-chat-mark');
  mark.setAttribute('aria-hidden','true');
  summary.append(mark,node('span',theme.title,'table-chat-title'),node('span','','table-chat-unread'));
  composer=createLobbyChat(async text=>{
   const state=ctx;
   const packet=await roomAudience(fetcher,state.number,state.auth,'tablechat',{text,key:state.key});
   apply(state,packet);
  },theme);
  composer.update(game,[]);
  details.append(summary,composer.section);
  details.ontoggle=()=>{
   if(details?.open){seen=cursor;badge();void load();}
  };
  details.onkeydown=event=>{
   if(event.target.closest('input,button,summary'))event.stopPropagation();
   if(event.key==='Escape'&&details.open){event.stopPropagation();details.open=false;summary.focus();}
  };
  timer=setInterval(load,2300);
 }
 function update(table,auth,target){
  const access=table?.tableChat,theme=tableChatTheme(table?.game);
  if(!target||!auth||!theme||!access||access.until&&access.until<=Date.now()){
   if(ctx)reset();
   return;
  }
  if(!same({...access,number:table.number,auth})){
   reset();
   ctx={number:table.number,game:table.game,auth,key:access.key};
   openPanel(theme,table.game);
  }
  if(details.parentElement!==target)target.prepend(details);
  const changed=lastMetaId!==access.lastId;
  if(changed)cursor=lastMetaId=access.lastId;
  composer.writeState(access.canSend);
  badge();
  if(changed&&details.open)void load();
  if(access.until){
   clearTimeout(tick);
   tick=setTimeout(reset,Math.max(0,access.until-Date.now()));
  }
 }
 return {update,reset};
}
function createSeatBubbles(){
 const active=new Map();
 let latest=null,board,timer;
 function paint(nextBoard=board){
  if(nextBoard!==board)board?.querySelectorAll('.waiting-chat-bubble').forEach(bubble=>bubble.remove());
  board=nextBoard;
  clearTimeout(timer);
  const now=performance.now();
  for(const [id,bubble] of active)if(bubble.expires<=now)active.delete(id);
  for(const tile of board?.querySelectorAll('.waiting-seat[data-waiting-seat]')??[]){
   const current=tile.querySelector('.waiting-chat-bubble'),next=active.get(tile.dataset.waitingSeat);
   if(current?.dataset.messageId===next?.id)continue;
   current?.remove();
   if(!next)continue;
   const bubble=node('div','','waiting-chat-bubble');
   bubble.dataset.messageId=next.id;bubble.setAttribute('aria-hidden','true');
   bubble.append(node('span',next.text));
   tile.append(bubble);
  }
  if(active.size){
   const expires=Math.min(...Array.from(active.values(),bubble=>bubble.expires));
   timer=setTimeout(paint,Math.max(0,expires-now));
  }
 }
 function update(messages,sent=false){
  const newMessages=latest?messages.filter(m=>m.at>latest.at||m.at===latest.at&&!latest.ids.has(m.id)):sent?messages.slice(-1):[];
  const expires=performance.now()+5000;
  for(const m of newMessages)active.set(m.sender,{id:m.id,text:m.text,expires});
  const at=Math.max(latest?.at??0,...messages.map(m=>m.at));
  const ids=at===latest?.at?latest.ids:new Set();
  for(const m of messages)if(m.at===at)ids.add(m.id);
  latest={at,ids};
 }
 function reset(){
  latest=null;active.clear();paint(null);
 }
 return {update,paint,reset};
}
export function createAudienceControls(fetcher){
 let table,auth,nativeModel,section,settings,status,list,roster,rosterLabel,rosterNames,seatRoster,seatNames,chat,message,clock,busy=false,last='',chatEpoch=0,audienceEpoch=0;
 const bubbles=createSeatBubbles();
 const playingChat=createTableChat(fetcher);
 let seatChange=null;
 const refreshNative=doc=>{
  const frame=doc?.defaultView??window;
  frame.dispatchEvent(new frame.Event('board-room-seat-refresh'));
 };
 const waitingTable=()=>documents().map(findWaitingTable).find(Boolean);
 const supportedModes=[['blind','闭眼视角'],['god','上帝视角']];
 function releaseSeatSettings(node){
  if(!node?.hasAttribute('data-seat-sync'))return;
  node.removeAttribute('data-seat-sync');
  node.inert=false;
 }
 function lockSeatSettings(node){
  if(!node||node.inert)return;
  node.setAttribute('data-seat-sync','');
  node.inert=true;
 }
 function finishSeatChange(change){
  if(!change||change!==seatChange)return;
  clearTimeout(change.timer);
  for(const node of change.controls??[])releaseSeatSettings(node);
  seatChange=null;
  if(message?.hasAttribute('data-seat-progress')){delete message.dataset.seatProgress;message.textContent='';}
  change.target?.removeAttribute('data-seat-pending');
 }
 function syncSeatSettings(waiting){
  const change=seatChange;
  if(!change)return;
  const controls=new Set([
   waiting?.closest('.waiting-room')?.querySelector('.waiting-form'),
   ...waiting?.querySelectorAll('.waiting-seats > [data-waiting-seat]')??[],
  ].filter(Boolean));
  for(const node of change.controls??[])if(!controls.has(node))releaseSeatSettings(node);
  for(const node of controls)lockSeatSettings(node);
  change.controls=controls;
  if(change.confirmedVersion!=null&&!change.releasing&&nativeModel?.version>=change.confirmedVersion){
   change.releasing=true;
   // The fetch observer runs before the game's own render commits its handlers.
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(change!==seatChange)return;
    finishSeatChange(change);
    repaint();
   }));
  }
 }
 function action(op,data){
  if(busy||!table||!auth||(op==='seat'&&seatChange))return;
  const {number,game,code,revision}=table,credential=auth;
  const change=op==='seat'?{version:nativeModel?.version,index:data.slot-1}:null;
  const sameRoom=()=>table?.number===number&&table.game===game&&table.code===code&&table.revision===revision&&auth===credential;
  busy=true;audienceEpoch++;message.textContent='';
  if(change){
   seatChange=change;
   message.dataset.seatProgress='';
   message.textContent='换座中';
   const waiting=waitingTable();
   if(waiting){assignWaitingSeats(waiting);syncSeatSettings(waiting);}
  }
  void roomAudience(fetcher,number,credential,op,data).then(packet=>{
   if(!sameRoom())return;
   if(packet.spectator){enterSpectator(packet.spectator);return;}
   if(change&&seatChange===change){
    if(packet.code!==code||!Number.isSafeInteger(packet.version))throw Error('已提交换座，正在同步房间');
    change.confirmedVersion=packet.version;
    if(nativeModel.version<packet.version){
     if(packet.stableSeats&&packet.previousVersion===change.version&&nativeModel.version===change.version&&
       packet.audience.lobby===nativeModel.audience?.lobby&&packet.audience.settled===nativeModel.audience?.settled){
      change.seating=packet.audience;
      table={...table,audience:packet.audience};
     }
     refreshNative(waitingTable()?.ownerDocument);
    }
    change.timer=setTimeout(()=>{
     if(change===seatChange)message.textContent='已换座，等待房间同步';
    },6500);
   }else if(packet.audience)table={...table,audience:packet.audience};
   repaint();
  }).catch(error=>{
   finishSeatChange(change);
   if(sameRoom()){message.textContent=error.message;repaint();}
  }).finally(()=>{busy=false;});
 }
 function mount(){
  if(section)return section;
  section=node('section','','audience-panel');
  settings=node('div','','audience-settings');
  status=node('div','','audience-status');
  list=node('div','','audience-vacancies');
  message=node('p','','audience-error');message.setAttribute('role','status');
  chat=createLobbyChat(async text=>{
   const {number,game}=table,credential=auth;
   const items=await roomAudience(fetcher,number,credential,'chat',{text});
   if(table?.number!==number||table.game!==game||auth!==credential||!table.audience.lobby)return;
   chatEpoch++;
   chat.update(table.game,items.chat);
   bubbles.update(items.chat,true);
   repaint();
  });
  roster=node('details','','audience-roster');
  rosterLabel=node('summary');
  rosterNames=node('ul','','audience-roster-names');
  roster.append(rosterLabel,rosterNames);
  seatRoster=node('details','','audience-roster');
  seatNames=node('ul','','audience-roster-names');
  seatRoster.append(node('summary','在座玩家'),seatNames);
  section.append(roster,seatRoster,settings,status,list,message,chat.section);
  return section;
 }
 function documents(){
  const frames=[...document.querySelectorAll('iframe')].flatMap(frame=>{
   try{return frame.getClientRects().length&&frame.contentDocument?.body?[frame.contentDocument]:[];}
   catch{return [];}
  });
  return [...frames,document];
 }
 function visible(doc,selector){
  return [...doc.querySelectorAll(selector)].find(element=>element.getClientRects().length);
 }
 function findWaitingTable(doc){
  if(!table)return;
  return visible(doc,'.waiting-room[data-waiting-game="'+CSS.escape(table.game)+'"] .waiting-table');
 }
 function assignWaitingSeats(waiting){
  // Only an exact, identity-preserving move can place the existing cards early.
  const change=seatChange;
  const seating=change?.seating&&nativeModel?.version<change.confirmedVersion
   ? change.seating : nativeModel?.audience;
  if(!seating?.lobby)return;
  const children=[...waiting.querySelectorAll('.waiting-seats > li')];
  const occupied=children.filter(tile=>tile.hasAttribute('data-waiting-seat'));
  const positions=new Map(seating.slots.flatMap((person,index)=>person?[[String(person.id),index]]:[]));
  const own=occupied.find(tile=>tile.dataset.self==='true');
  const ownIndex=positions.get(String(seating.myId));
  const inSync=children.length===seating.slots.length&&occupied.length===positions.size&&
   (!own||own.dataset.waitingSeat===String(seating.myId))&&occupied.every(tile=>positions.has(tile.dataset.waitingSeat));
  const allocated=new Map();
  const used=new Set();
  const reserve=(tile,index)=>{
   if(tile&&index!==undefined&&index<children.length&&!used.has(index)){
    allocated.set(tile,index);used.add(index);
   }
  };
  // Preserve the viewer's position when an indexed game reassigns its IDs.
  reserve(own,ownIndex);
  for(const tile of occupied)if(tile!==own)reserve(tile,positions.get(tile.dataset.waitingSeat));
  // Keep every card in a distinct position even during a native DOM replacement.
  const open=children.map((_,index)=>index).filter(index=>!used.has(index));
  for(const tile of children)if(!allocated.has(tile))allocated.set(tile,open.shift());
  for(const tile of children){
   const index=allocated.get(tile);
   if(tile.style.order!==String(index))tile.style.order=String(index);
   if(!tile.classList.contains('waiting-empty'))continue;
   const vacancy=inSync&&!seating.slots[index];
   const pending=Boolean(vacancy&&change?.index===index&&change.confirmedVersion==null);
   if(tile.hasAttribute('data-seat-pending')!==pending)tile.toggleAttribute('data-seat-pending',pending);
   if(pending)change.target=tile;
   const canMove=vacancy&&seating.canMove&&!change;
   tile.classList.toggle('audience-take-target',canMove);
   if(vacancy){const label=(index+1)+'号空位'+(pending?'，换座中':'');if(tile.getAttribute('aria-label')!==label)tile.setAttribute('aria-label',label);}
   else tile.removeAttribute('aria-label');
   if(canMove){
    const move=()=>{if(table.audience.canMove&&!table.audience.slots[index])action('seat',{slot:index+1});};
    tile.tabIndex=0;tile.setAttribute('role','button');
    tile.onclick=move;
    tile.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();move();}};
   }else{tile.removeAttribute('tabindex');tile.removeAttribute('role');tile.onclick=null;tile.onkeydown=null;}
  }
 }
 function syncWaitingSeats(doc){
  const waiting=findWaitingTable(doc);
  if(waiting){
   assignWaitingSeats(waiting);
   syncSeatSettings(waiting);
  }
 }
 function layoutSeats(){
  const docs=documents(),slots=table.audience.slots;
  if(table.game==='food-chain'&&!table.audience.lobby){
   const rivals=visible(document,'.game-shell .workspace > .info-panel:has(.fcm-rivals-title)');
   if(rivals)return {target:rivals,after:true,unused:[],dock:'board'};
  }
  if(table.game==='splendor'&&!table.audience.lobby){
   const tableRoot=docs.map(doc=>visible(doc,'#app:has(.atelier-workspace)')).find(Boolean);
   if(tableRoot)return {target:tableRoot,after:true,unused:[],dock:'gems'};
  }
  if(table.game==='exploding-kittens'&&!table.audience.lobby){
   const catTools=docs.map(doc=>visible(doc,'.cat-table-tools')).find(Boolean);
   if(catTools)return {target:catTools,after:false,unused:[],dock:'cats'};
  }
  const waiting=docs.map(findWaitingTable).find(Boolean);
  if(waiting&&table.audience.lobby){
   assignWaitingSeats(waiting);
   syncSeatSettings(waiting);
   return {target:waiting,after:false,unused:[]};
  }
  const anchors=[
   ['.social-voice-rail','voice'],['.arena #scores','athletics'],
   ['.cat-physical-scene','cats'],['.poker-table','board'],
   ['.presence-network-board','board'],['.board-panel,.board-shell','board'],
   ['.it-board,.island-board,.euro-board,.mj-table','board'],
  ];
  const board=docs.flatMap(doc=>anchors.map(([selector,dock])=>({target:visible(doc,selector),dock}))).find(item=>item.target);
  const main=docs.map(doc=>visible(doc,'.eu-page,.mj-page,.it-page,main,[role="main"],#app')).find(Boolean);
  return {target:board?.target??main,after:!!board,dock:board?.dock??'board',unused:slots.flatMap((p,i)=>p?[]:[i])};
 }
 function place(target,after){
  if(after?target.nextElementSibling===section:section.parentElement===target)return;
  const doc=target.ownerDocument;
  if(doc!==document&&!doc.head.querySelector('link[href^="/room-audience.css"]')){
   const sheet=doc.createElement('link');sheet.rel='stylesheet';sheet.href='/room-audience.css';doc.head.append(sheet);
  }
  if(after)target.after(section);else target.append(section);
 }
 function moderationRows(people,op,label){
  return people.map(person=>{
   const row=node('li');row.append(node('span',person.name));
   if(table.host){
    const remove=button('踢出',()=>action(op,{playerId:person.id}));
    remove.setAttribute('aria-label',label+' '+person.name);
    row.append(remove);
   }
   return row;
  });
 }
 function repaint(){
  if(!table?.audience||!auth||!mount())return;
  const a=table.audience,{target,after,unused,dock}=layoutSeats();
  if(!target)return;
  place(target,after);
  if(dock)section.dataset.tableDock=dock;
  playingChat.update(table,auth,table.audience.lobby?null:section);
  const waiting=target.matches('.waiting-table')?target:null;
  waiting?.classList.add('waiting-social-tools');
  const chatSlot=waiting?.closest('.waiting-body')??section;
  if(chat.section.parentElement!==chatSlot)chatSlot.append(chat.section);
  bubbles.paint(waiting);
  section.classList.toggle('audience-playing',!a.lobby);
  if(chat.section.hidden===a.lobby)chat.section.hidden=!a.lobby;
  const otherSeats=a.settled&&table.host?a.slots.filter(person=>person&&!person.host):[];
  const next=JSON.stringify({number:table.number,host:table.host,mode:a.mode,names:a.watchers,otherSeats,canMove:a.canMove,lobby:a.lobby,unused});
  if(next===last)return;last=next;
  settings.replaceChildren();
  list.replaceChildren();
  roster.hidden=a.lobby&&!a.watchers.length;
  rosterLabel.textContent='观战 '+a.watchers.length;
  rosterNames.replaceChildren(...(a.watchers.length?moderationRows(a.watchers,'kick-watch','踢出观众'):[node('li','暂无观众')]));
  seatRoster.hidden=!otherSeats.length;
  seatNames.replaceChildren(...moderationRows(otherSeats,'kick-seat','踢出在座玩家'));
  const privacy=a.mode==='god'?'观战：上帝视角 · 可见手牌、身份及私密语音':'观战：闭眼视角 · 仅公开内容';
  status.textContent=privacy;
  if(!a.lobby){message.textContent='';return;}
  settings.append(node('strong','观战席'));
  if(table.host){
   const picker=node('select');picker.setAttribute('aria-label','观战权限');
   for(const [value,text] of supportedModes){const opt=node('option',text);opt.value=value;picker.append(opt);}
   picker.value=a.mode;picker.onchange=()=>action('mode',{mode:picker.value});settings.append(picker);
  }
  if(a.canMove)settings.append(button('进入观战席',()=>action('watch',{})));
  list.replaceChildren(...unused.map(i=>{
   const b=button((i+1)+'号空位',()=>action('seat',{slot:i+1}));b.disabled=!a.canMove;return b;
  }));
 }
 async function poll(){
  if(!table?.audience?.lobby||!auth||busy)return;
  const {number,game}=table,credential=auth,epoch=chatEpoch,viewEpoch=audienceEpoch;
  try{
   const packet=await roomAudience(fetcher,number,credential);
   if(number!==table?.number||game!==table.game||credential!==auth||!table.audience.lobby||viewEpoch!==audienceEpoch||
    packet.code!==table.code||packet.version<Math.max(nativeModel?.version??0,seatChange?.confirmedVersion??0))return;
   table={...table,audience:packet.audience};
   if(epoch===chatEpoch){
    chat.update(game,packet.chat);
    bubbles.update(packet.chat);
   }
   repaint();
  }catch{}
 }
 function update(model,token){
  if(model?.number!==table?.number||model?.game!==table?.game||model?.code!==table?.code||model?.revision!==table?.revision||token!==auth){
   finishSeatChange(seatChange);
   last='';clearInterval(clock);clock=null;chatEpoch++;bubbles.reset();
   if(chat)chat.update(model?.game??'',[]);
  }else if(table?.audience?.lobby&&!model?.audience?.lobby){bubbles.reset();finishSeatChange(seatChange);}
  // A DOM mutation can redraw the header with the same room response. Keep
  // the newer audience snapshot from the successful move or poll in that case.
  if(model!==nativeModel||token!==auth){
   if(model?.version!==nativeModel?.version||model?.number!==nativeModel?.number||token!==auth)audienceEpoch++;
   nativeModel=model;table=model;auth=token;
  }
  if(!table?.audience||!auth){section?.remove();chat?.section.remove();playingChat.reset();return;}
  repaint();
  if(!clock&&table.audience&&auth){void poll();clock=setInterval(poll,1800);}
 }
 return {update,syncWaitingSeats};
}
