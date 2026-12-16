// Render recovery is local only. It cannot replay actions, renew a seat,
// restart a round or alter a server-side clock. The timer belongs to a ticket.
export function createSceneRecovery({start,drop,change=()=>{},after=setTimeout,cancel=clearTimeout,visible=()=>true,timeout=18000,pause=650}){
 let state={phase:'idle',attempts:0,message:''},serial=0,timer;
 const clear=()=>{cancel(timer);timer=undefined;};
 const say=(phase,message='')=>{state={...state,phase,message};change({...state});};
 function wait(ticket){
  timer=after(()=>{
   if(ticket!==serial||state.phase!=='loading')return;
   if(!visible()){wait(ticket);return;}
   fail(ticket,'首帧等待超时');
  },timeout);
 }
 function begin(){
  const ticket=++serial;clear();say('loading');wait(ticket);
  try{start(ticket);}catch(e){fail(ticket,e?.message||'无法创建 3D 场景');}
 }
 function ready(ticket){
  if(ticket!==serial||state.phase!=='loading')return false;
  clear();say('ready');return true;
 }
 function fail(ticket,message='3D 图形连接中断'){
  if(ticket!==serial||!['loading','ready'].includes(state.phase))return false;
  const next=++serial;clear();
  if(state.attempts<1){
   state={...state,attempts:state.attempts+1};say('retry',message);
   drop();timer=after(()=>{if(next===serial&&state.phase==='retry')begin();},pause);
  }else{say('blocked',message);drop();}
  return true;
 }
 function reset(){
  serial++;clear();drop();state={phase:'idle',attempts:0,message:''};change({...state});
 }
 return {ensure(){if(state.phase==='idle')begin();},ready,fail,currentFailure:msg=>fail(serial,msg),reset,get:()=>({...state}),isReady:()=>state.phase==='ready',pending:()=>state.phase!=='ready'};
}
