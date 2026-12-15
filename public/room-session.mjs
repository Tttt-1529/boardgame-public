import {gameRoomCode} from './room-entry-code.mjs';
import {roomGame} from './room-hub-catalog.mjs';

export function createRoomSession(kind,onChange){
 const endpoint=roomGame(kind).endpoint;
 const key='social-'+kind+'-sessions';
 let session=null,room=null,error='',busy=false,online=false,closed=false,timer=null,last=null;
 function notify(){
  if(last?.room===room&&last.error===error&&last.busy===busy&&last.online===online&&last.session===session)return;
  last={room,session,error,busy,online};
  onChange(last);
 }
 function stored(){
  try{return JSON.parse(localStorage.getItem(key)??'{}');}catch{return {};}
 }
 function remember(value){
  session=value;
  try{localStorage.setItem(key,JSON.stringify({...stored(),[value.code]:value}));}catch{}
 }
 async function request(path,body,token=session?.token){
  const response=await fetch(endpoint+path,{cache:'no-store',method:body?'POST':'GET',
   headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},
   ...(body?{body:JSON.stringify(body)}:{})});
  const result=await response.json();
  if(!response.ok)throw Object.assign(Error(result.error??'暂时无法连接房间'),{status:response.status});
  return result;
 }
 function accept(next){
  online=true;
  if(!room||next.version>room.version)room={...next,clockOffset:next.serverTime?next.serverTime-Date.now():0};
 }
 function reset(clearURL){
  clearTimeout(timer);session=null;room=null;online=false;
  if(clearURL){const url=new URL(location.href);url.searchParams.delete('room');history.replaceState(null,'',url);}
 }
 function schedule(){
  clearTimeout(timer);
  if(session&&!closed)timer=setTimeout(poll,room?.game?300:1200);
 }
 async function poll(){
  const current=session;
  if(!current||busy||closed){schedule();return;}
  try{
   const next=await request('/'+current.code,undefined,current.token);
   if(session!==current||closed)return;
   accept(next);if(error==='连接中断，正在重连')error='';
  }catch(e){
   if(session!==current||closed)return;
   online=false;
   if([401,403,404].includes(e.status)){reset(true);error=e.message;}
   else if(!error)error='连接中断，正在重连';
  }finally{if(!closed){notify();schedule();}}
 }
 async function join(code,name){
  if(busy||closed)return;
  busy=true;error='';notify();
  try{
   const target=code?await gameRoomCode(code,kind):'',saved=stored()[target];
   const next=saved?await request('/'+target,undefined,saved.token):
    await request(target?'/'+target+'/join':'',{name},null);
   if(closed)return;
   remember(saved??{code:next.code,token:next.token});
   const url=new URL(location.href);url.searchParams.set('room',session.code);history.replaceState(null,'',url);
   accept(next);
  }catch(e){if(!closed)error=e.message;}
  finally{if(!closed){busy=false;notify();schedule();}}
 }
 async function write(op,extra={}){
  if(busy||!room||!session||closed)return;
  busy=true;error='';notify();
  try{
   const next=await request('/'+session.code+'/'+op,{...extra,version:room.version,requestId:crypto.randomUUID()});
   if(closed)return;
   if(op==='leave')reset(true);else accept(next);
  }catch(e){
   if(!closed)error=e.message;
   if(e.status===409&&session&&!closed){
    try{const next=await request('/'+session.code);if(!closed)accept(next);}catch{}
   }
  }finally{if(!closed){busy=false;notify();schedule();}}
 }
 window.addEventListener('board-room-seat-refresh',poll);
 const target=new URLSearchParams(location.search).get('room')??'';
 return {target,endpoint,join,write,restore(){if(stored()[target])void join(target);},
  accept(next){accept(next);notify();},exit(){reset(true);error='';notify();},
  dispose(){closed=true;window.removeEventListener('board-room-seat-refresh',poll);clearTimeout(timer);}};
}
