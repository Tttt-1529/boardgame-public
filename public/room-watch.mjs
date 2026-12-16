import {RACERS} from './magical-athlete/presentation-v49/roster.mjs';
import {button,createLobbyChat,node,roomAudience,watchStorage} from './room-audience-ui.mjs';
import {resumeAudienceSeat} from './room-hub-client.mjs';
const number=new URLSearchParams(location.search).get('room')??'',
 token=/^\d{6,9}$/.test(number)?sessionStorage.getItem(watchStorage(number)):null;
const fetcher=globalThis.fetch.bind(globalThis),root=document.getElementById('watch-room');
const header=node('header','','watch-header'),title=node('h1','观战席'),roomName=node('span'),message=node('p','','audience-error'),
 stage=node('section','','watch-stage'),seats=node('div','','watch-seats'),watchers=node('p','','audience-status'),
 visibility=node('p','','audience-status watch-visibility');
visibility.setAttribute('role','status');
const returnToLobby=()=>location.assign('/');
const leave=button('退出房间',async()=>{
 if(token)try{await roomAudience(fetcher,number,token,'leave',{});}catch(e){message.textContent=e.message;return;}
 sessionStorage.removeItem(watchStorage(number));returnToLobby();
});
const audio=button('开启观战声音',()=>{
 listening=!listening;audio.textContent=listening?'关闭观战声音':'开启观战声音';
 if(!listening)stopAudio();
});
const ready=button('准备',()=>void updateReady());
const chat=createLobbyChat(async text=>{
 const packet=await roomAudience(fetcher,number,token,'chat',{text});
 chat.update(table.game,packet.chat);
});
header.append(title,roomName,audio,ready,leave);root.append(header,message,visibility,stage,seats,watchers,chat.section);
let table=null,signature='',stateSignature='',listening=false,closed=false,cursor=Date.now(),using=null,queue=[],seen=new Set(),mode,media;
audio.hidden=true;ready.hidden=true;
function stopAudio(){
 queue=[];if(media){media.pause();URL.revokeObjectURL(media.src);media=null;}
}
function consume(){
 if(!listening||media||!queue.length)return;
 const chunk=queue.shift(),data=Uint8Array.from(atob(chunk.audio),char=>char.charCodeAt(0));
 const url=URL.createObjectURL(new Blob([data],{type:chunk.mime}));
 const sound=new Audio(url);media=sound;
 const clear=()=>{URL.revokeObjectURL(url);if(media===sound)media=null;consume();};
 sound.onended=clear;sound.onerror=clear;sound.play().catch(clear);
}
async function audioPoll(){
 if(!token||closed||!listening||using||!table?.watching)return;
 using=mode;
 try{
  if(using==null)using='blind';
  const packet=await roomAudience(fetcher,number,token,'audio',null,'&after='+Math.max(0,cursor-300));
  if(!listening||mode!==using)return;
  for(const c of packet.chunks){
   const key=c.key??(c.id+':'+c.seq);
   if(seen.has(key))continue;
   seen.add(key);cursor=Math.max(cursor,c.at);queue.push(c);
  }
  if(seen.size>300)seen=new Set([...seen].slice(-130));
  queue=queue.slice(-8);consume();
 }catch{stopAudio();}
 finally{using=null;}
}
function cardLabel(value){
 if(value&&typeof value==='object')return value.name??value.card??(value.rank?value.rank+(value.suit??''):value.tile??value.type??value.id??value.value??'');
 return String(value??'');
}
const roles={wolf:'狼人',wolfking:'狼王',whitewolf:'白狼王',villager:'平民',seer:'预言家',witch:'女巫',hunter:'猎人',guard:'守卫',idiot:'白痴',loyal:'忠臣',merlin:'梅林',percival:'派西维尔',mordred:'莫德雷德',morgana:'莫甘娜',assassin:'刺客',thief:'奶酪大盗',follower:'同伙',sleeper:'老鼠',trickster:'捣蛋鼠',mayor:'市长',wordseer:'先知',beholder:'观察者',wordminion:'爪牙'};
const phases={playing:'对局中',finished:'本局结束',reveal:'确认身份',draft:'招募',race:'竞速',select:'选择选手',speech:'发言',guess:'问答',build:'建设',auction:'竞拍'};
function draw(packet){
 table=packet;const a=packet.audience;
 const nextMode=a.mode==='god'?'god':'blind';if(mode&&mode!==nextMode){stopAudio();cursor=Date.now();}
 mode=nextMode;
 visibility.textContent=!packet.watching?'':mode==='god'?'上帝视角 · 包含非公开信息':'闭眼视角 · 仅公开内容';
 title.textContent=packet.watching?'观战席':'等待下一局';
 roomName.textContent=packet.name+' · '+packet.number;
 audio.hidden=!packet.watching||packet.noAudio===true;
 ready.hidden=!packet.nextSeat;
 const my=a.slots.find(p=>p?.id===packet.seat);
 if(my)ready.textContent=my.ready?'取消准备':'准备';
 chat.section.hidden=!a.lobby||packet.readOnly===true;chat.update(packet.game,packet.chat);
 watchers.textContent=a.watchers.length?'观战 '+a.watchers.length+' 人 · '+a.watchers.map(p=>p.name).join('、'):'';
 const next=JSON.stringify({slots:a.slots,lobby:a.lobby,watching:packet.watching,readonly:packet.readOnly});
 if(signature!==next){
  signature=next;seats.replaceChildren(...a.slots.map((p,i)=>{
   if(!p&&a.lobby&&packet.watching&&!packet.readOnly){
    const empty=button('',()=>void sit(i+1));
    empty.className='watch-seat';
    empty.setAttribute('aria-label',(i+1)+'号空位，入座');
    empty.append(node('span',String(i+1),'watch-seat-number'),node('b','入座'));
    return empty;
   }
   const row=node('article','','watch-seat');
   row.append(node('span',String(i+1),'watch-seat-number'));
   if(p)row.append(node('b',p.name),node('small',p.host?'房主':a.lobby?(p.ready?'准备':'未准备'):''));
   return row;
  }));
 }
 const nextState=JSON.stringify(packet.state);
 if(stateSignature!==nextState){
  stateSignature=nextState;stage.replaceChildren();
  const game=packet.state;
  if(game){
   stage.append(node('h2',phases[game.phase]??(a.lobby?'本局结束':'对局中')));
   if(game.race?.length){
    const track=node('div','','watch-track');track.setAttribute('aria-label','赛道位置');
    for(const runner of game.race){
     const role=RACERS.find(r=>r.id===runner.role);
     const line=node('div','','watch-track-row'),label=node('span',role?.name??runner.role),bar=node('progress');
     bar.max=30;bar.value=runner.cell;
     line.append(label,bar,node('b',runner.out?'出局':runner.place?runner.place+'名':runner.cell+'格'));track.append(line);
    }
    stage.append(track);
   }
   if(game.shared.length)stage.append(node('p',game.shared.map(cardLabel).join(' · '),'watch-card-list'));
   const players=node('div','','watch-player-grid');
   for(const p of game.players){
    const row=node('article','','watch-player');
    const score=p.score??p.stack;
    row.append(node('h3',p.name),node('small',score==null?(p.alive?'':'已出局'):String(score)));
    if(p.role){
     row.append(node('strong',roles[p.role]??p.role,'watch-role'));
     if(/^[a-z]+$/.test(p.role)){
      const portrait=node('img');portrait.alt='';portrait.loading='lazy';portrait.src='/social-art/v6/'+packet.game+'/'+p.role+'.webp';
      portrait.onerror=()=>portrait.remove();row.append(portrait);
     }
    }
    if(p.hand?.length){
     const hand=node('div','','watch-card-list');hand.append(...p.hand.map(c=>node('span',cardLabel(c))));row.append(hand);
    }
    if(!p.hand&&p.handCount>0)row.append(node('p',p.handCount+' 张牌'));
    if(p.dice?.length)row.append(node('p',p.dice.join('、')+' 点'));
    players.append(row);
   }
   stage.append(players);
  }else stage.append(node('h2','等待开局'));
 }
}
async function updateReady(){
 if(!table)return;
 try{
  const current=table.audience.slots.find(p=>p?.id===table.seat);
  await roomAudience(fetcher,number,token,'ready',{ready:!current?.ready});await poll();
 }catch(e){message.textContent=e.message;}
}
async function sit(slot){
 if(closed||!table)return;
 try{
  const result=await roomAudience(fetcher,number,token,'seat',{slot});
  if(result.playable){resumeAudienceSeat(table,token);return;}
  await poll();
 }catch(e){message.textContent=e.message;}
}
let fetching=false;
async function poll(){
 if(closed||!token||fetching)return;
 fetching=true;
 try{
  const packet=await roomAudience(fetcher,number,token);
  if(packet.playable&&packet.seat){resumeAudienceSeat(packet,token);closed=true;return;}
  message.textContent='';draw(packet);
 }catch(e){
  stopAudio();table=null;stateSignature='';signature='';message.textContent=e.message;
  visibility.textContent='';stage.replaceChildren();seats.replaceChildren();chat.section.hidden=true;audio.hidden=true;
  if([403,404].includes(e.status)){
   closed=true;
   sessionStorage.removeItem(watchStorage(number));
   returnToLobby();
  }
 }finally{fetching=false;}
}
if(token){await poll();setInterval(poll,900);setInterval(audioPoll,1000);}
else{message.textContent='请从游戏房间号进入观战席';leave.onclick=returnToLobby;}
