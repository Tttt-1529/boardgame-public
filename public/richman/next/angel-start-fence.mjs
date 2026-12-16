// Bound work at startup, not wall time. Software WebGL can request a new
// animation frame every 16ms while finalizing the previous one takes 180ms.
// Only probe nonblocking fences. Never flush, finish, read pixels or delay
// a room operation. No speculative poses live in this queue.
const WINDOW=15000,MAX_AGE=1400,FAST_STREAK=8;
export function createAngelStartFence(gl){
 let first=true,renewed=false,pending=null,enqueued=0,since=null,held=0,clean=0,missed=false;
 let reason=gl&&['fenceSync','deleteSync','clientWaitSync'].every(k=>typeof gl[k]==='function')?'armed':'unsupported';
 function discard(){
  if(!pending)return;
  try{gl.deleteSync(pending);}catch{}
  pending=null;
 }
 function retire(state){
  discard();reason=state;return true;
 }
 function ready(now,enabled,idle=false){
  if(reason!=='armed')return true;
  if(!enabled){discard();clean=0;return true;}
  if(since===null)since=now;
  if(now-since>=WINDOW)return retire('elapsed');
  if(!pending)return true;
  let status;
  try{status=gl.clientWaitSync(pending,0,0);}catch{return retire('unsupported');}
  if(status===gl.TIMEOUT_EXPIRED){
   if(now-enqueued>=MAX_AGE){
    // Very first render may still be paying the terrain's one-time cost.
    // Allow this frame through immediately. Only when still idle, check
    // one fresh fence rather than permanently disabling at the first spike.
    if(first&&idle){discard();first=false;renewed=true;return true;}
    return retire('timeout');
   }
   missed=true;held++;return false;
  }
  if(status!==gl.ALREADY_SIGNALED&&status!==gl.CONDITION_SATISFIED)return retire('failed');
  discard();
  first=false;clean=missed?0:clean+1;
  if(clean>=FAST_STREAK)return retire('fast');
  return true;
 }
 function submit(now){
  if(reason!=='armed'||pending||since===null)return;
  try{pending=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);}catch{retire('unsupported');return;}
  if(!pending){retire('unsupported');return;}
  missed=false;enqueued=now;
 }
 return {ready,submit,discard,get renewed(){return renewed;},get held(){return held;},get reason(){return reason;}};
}
