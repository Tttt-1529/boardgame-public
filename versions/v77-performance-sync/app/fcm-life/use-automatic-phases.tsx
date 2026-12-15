import{useEffect,useRef}from'react';import{automaticPhaseAction}from'./automatic-phases.mjs';
export function useAutomaticPhases({room,life,busy,paused,act}:any){
 const latest=useRef<any>(null),attempted=useRef('');latest.current={room,life,busy,paused,act};
 useEffect(()=>{
  const value=latest.current,action=automaticPhaseAction(value.room,{playing:value.life.playing,catchingUp:value.life.catchingUp,busy:value.busy,paused:value.paused,hidden:document.visibilityState!=='visible'});
  if(!action)return;const key=room.code+':'+room.version;if(attempted.current===key)return;
  const timer=setTimeout(()=>{const v=latest.current,a=automaticPhaseAction(v.room,{playing:v.life.playing,catchingUp:v.life.catchingUp,busy:v.busy,paused:v.paused,hidden:document.visibilityState!=='visible'});if(!a||v.room.code+':'+v.room.version!==key)return;attempted.current=key;void v.act(a);},180);
  return()=>clearTimeout(timer);
 },[room?.code,room?.version,life.playing,life.catchingUp,busy,paused]);
}
