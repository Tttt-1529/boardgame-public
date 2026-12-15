'use client';
import { useEffect, useRef } from 'react';

export const newerRoom=(old:any,data:any)=>old&&(old.version>data.version||(old.version===data.version&&(old.aiRevision??0)>(data.aiRevision??0)))?old:data;

export function useAIJobs(room:any,session:any,setRoom:any,setError:any){
 const latest=useRef(room);latest.current=room;
 useEffect(()=>{
  if(!session||room?.aiManaged)return;
  let stopped=false,timer:ReturnType<typeof setTimeout>;const running=new Set<string>(),controller=new AbortController();
  const pump=()=>{
   if(stopped)return;
   const current=latest.current,limit=current?.game?.phase==='restructure'?4:1;
   for(const task of current?.aiTasks??[]){
    if(task.speculative||task.ready||running.has(task.playerId)||running.size>=limit)continue;
    running.add(task.playerId);
    void fetch(`/api/rooms/${session.code}/tick`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${session.token}`},body:JSON.stringify({playerId:task.playerId}),signal:controller.signal})
     .then(async response=>{const data:any=await response.json();if(!response.ok)throw new Error(data.error);if(stopped)return;latest.current=newerRoom(latest.current,data);setRoom((old:any)=>newerRoom(old,data));setError((old:string)=>old==='电脑推演暂时中断，正在重试。'?'':old);})
     .catch(()=>{if(!stopped)setError('电脑推演暂时中断，正在重试。');})
     .finally(()=>running.delete(task.playerId));
   }
   timer=setTimeout(pump,running.size?100:350);
  };
  pump();return ()=>{stopped=true;clearTimeout(timer);controller.abort();};
 },[session?.code,session?.token,room?.aiManaged,setRoom,setError]);
}

export default function AIThinking({room}:any){
 const tasks=(room.aiTasks??[]).filter((t:any)=>!t.speculative);if(!tasks.length)return null;
 return <section className="ai-thinking" aria-label="电脑推演进度"><b>{room.game.phase==='restructure'&&tasks.length>1?`${tasks.length} 台电脑同时重组`:'电脑推演'}</b>{tasks.map((t:any)=><div className="ai-task" key={t.playerId}>
  <div><b>{room.game.players.find((p:any)=>p.id===t.playerId)?.name}</b><span>{t.scope==='work-turn'?'整段营业规划':'当前决策'}</span></div>
  <progress aria-label={`${room.game.players.find((p:any)=>p.id===t.playerId)?.name}推演进度`} max="100" value={t.percent??0}/>
  {t.nodes>0&&<small>抽样 {t.rollouts} 条短期走法 · 合计模拟 {t.nodes} 个动作（并非预见同样多的回合）</small>}
  {t.scope==='work-turn'&&<small>{t.stage} · 已规划 {t.plannedActions} 个动作{t.reused>0?` · 复用 ${t.reused} 项结果`:''}</small>}
 </div>)}</section>;
}
