import {enterRoomCode} from '/room-hub-client.mjs';

const get=id=>document.getElementById(id);
const CODE=/^DS[A-F0-9]{8}$/;
const STORAGE='social-sports-sessions';
const API='/api/sports';
function recalls(){
  try{return JSON.parse(localStorage.getItem(STORAGE)||'{}');}
  catch{return {};}
}
function savedName(){
  try{return localStorage.getItem('board-player-name')||'';}
  catch{return '';}
}
export function openFriendRoom(onUpdate){
  const code=new URLSearchParams(location.search).get('room')?.toUpperCase();
  const active=!!code&&CODE.test(code);
  const narrator=get('sports-room-message'),nameField=get('sports-name');
  const lobby=get('sports-room-lobby'),controls=get('sports-room-controls');
  const form=get('sports-form');
  let token=active?recalls()[code]?.token:null,room=null,busy=false,stopped=false,offline=false;

  function report(message){
    narrator.hidden=!message;
    narrator.textContent=message;
  }
  async function request(path,body,credential=token){
    const headers={};
    if(credential)headers.Authorization='Bearer '+credential;
    if(body)headers['Content-Type']='application/json';
    const response=await fetch(path,{headers,method:body?'POST':'GET',...(body?{body:JSON.stringify(body)}:{})});
    const data=await response.json();
    if(data.roomRedirect){stopped=true;return null;}
    if(!response.ok)throw Object.assign(new Error(data.error||'房间暂时不可用'),{status:response.status});
    return data;
  }
  function draw(){
    get('sports-start-choice').hidden=active;
    form.hidden=!active||!!room;
    if(token)form.hidden=true;
    lobby.hidden=!room||room.status!=='lobby';
    controls.hidden=!room;
    if(!room)return;
    const me=room.seats.find(seat=>seat.id===room.myId),host=room.host===room.myId;
    get('room-resume-seat').hidden=!me?.away;
    get('room-leave').hidden=!me||me.away;
    get('room-rematch').hidden=room.status!=='finished';
    get('room-rematch').textContent=host?'开始':me?.ready?'取消准备':'准备';
    get('room-leave').disabled=busy;
    get('room-resume-seat').disabled=busy;
    get('room-rematch').disabled=busy||Boolean(host&&room.seats.some(s=>!s.ai&&!s.away&&s.id!==room.host&&!s.ready));
    if(lobby.hidden)return;

    installWaitingRoomStyles();
    const settings=host?`<button data-wait-sports="add-ai" ${busy||room.seats.length>=4?'disabled':''}>添加电脑</button><button class="waiting-primary" data-wait-sports="start" ${busy||room.seats.length<2||room.seats.some(s=>!s.ai&&s.id!==room.host&&!s.ready)?'disabled':''}>开始选队</button>`:'';
    const seatActions=seat=>host&&seat.id!==room.myId
      ?`<button data-wait-seat-action="kick" data-wait-sports="kick" data-index="${room.seats.indexOf(seat)}" ${busy?'disabled':''}>移除</button>`
      :!host&&seat.id===room.myId?`<button data-wait-seat-action="ready" data-wait-sports="ready" ${busy?'disabled':''}>${seat.ready?'取消准备':'准备'}</button>`:'';
    lobby.innerHTML=renderWaitingRoom('sports',room,{settings,seatActions});
  }
  function accept(candidate){
    if(!candidate||stopped||candidate.version<(room?.version??0))return;
    const changed=candidate.version!==room?.version;
    room=candidate;
    if(changed){draw();onUpdate(room);}
  }
  let pollTimer;
  async function poll(){
    clearTimeout(pollTimer);
    if(stopped)return;
    if(!busy){
      try{
        accept(await request(API+'/'+code));
        if(offline){offline=false;report('');}
      }catch(error){
        offline=true;
        if(error.status===403||error.status===404){
          room=null;token=null;stopped=true;draw();onUpdate(null);
          const saved=recalls();delete saved[code];
          try{localStorage.setItem(STORAGE,JSON.stringify(saved));}catch{}
        }
        report(error.message);
      }
    }
    clearTimeout(pollTimer);
    if(!stopped)pollTimer=setTimeout(poll,room?.status==='playing'?440:900);
  }
  async function send(op,fields={}){
    if(!room||busy||stopped)return;
    busy=true;draw();onUpdate(room);report('');
    try{
      const data=await request(API+'/'+code+'/'+op,{...fields,version:room.version,requestId:crypto.randomUUID()});
      if(!data)return;
      if(op==='leave'){
        stopped=true;
        // Keep the token for an active seat so an invitation can bring this player back.
        location.assign('/');
        return;
      }
      accept(data);
    }catch(error){
      report(error.message);
      if(error.status===409||error.status===403){
        try{accept(await request(API+'/'+code));}catch{}
      }
    }finally{busy=false;if(!stopped){draw();onUpdate(room);}}
  }
  async function enter(event,create){
    event?.preventDefault();
    if(busy)return;
    const input=create?get('sports-creator'):nameField, name=input.value.trim();
    if(!name){input.focus();report('请输入玩家昵称');return;}
    busy=true;report('');
    get('sports-create').disabled=true;get('sports-join').disabled=true;
    try{
      const data=await request(create?API:API+'/'+code+'/join',{name},null);
      const all=recalls();
      all[data.code]={code:data.code,token:data.token,number:data.roomHub?.number,at:Date.now()};
      localStorage.setItem(STORAGE,JSON.stringify(all));
      localStorage.setItem('board-player-name',name);
      location.assign('/sports?room='+data.code);
    }catch(error){report(error.message);}
    finally{
      busy=false;get('sports-create').disabled=false;get('sports-join').disabled=false;
    }
  }

  get('sports-start-choice').onsubmit=event=>void enter(event,true);
  form.onsubmit=event=>void enter(event,false);
  get('sports-creator').value=savedName();
  nameField.value=savedName();
  get('sports-find').onsubmit=async event=>{
    event.preventDefault();
    const submit=get('sports-find-submit');submit.disabled=true;
    try{await enterRoomCode(get('sports-find-code').value);}
    catch(error){report(error.message);submit.disabled=false;}
  };
  lobby.addEventListener('click',event=>{
    const control=event.target.closest('[data-wait-sports]:enabled');
    if(!control||!room)return;
    const op=control.dataset.waitSports,me=room.seats.find(s=>s.id===room.myId);
    void send(op,op==='ready'?{ready:!me.ready}:op==='kick'?{target:room.seats[Number(control.dataset.index)]?.id}:op==='start'?{expandedRoster:true,skillTiming:6}:{});
  });
  get('room-leave').onclick=()=>void send('leave');
  get('room-resume-seat').onclick=()=>void send('resume');
  get('room-rematch').onclick=()=>{const me=room?.seats.find(s=>s.id===room.myId);if(me)void send(room.host===room.myId?'rematch':'ready',{ready:!me.ready});};
  draw();
  if(active&&token){
    window.addEventListener('board-room-seat-refresh',poll);
    void poll();
  }
  return {
    active, action:(action,extra)=>send('action',{action,...extra}),
    rematch:()=>send('rematch'),
    get busy(){return busy;},
  };
}


import {installWaitingRoomStyles,renderWaitingRoom} from '/room-waiting.mjs';
