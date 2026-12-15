import './diner-look.css';
import{useEffect,useRef,useState,useMemo}from'react';import{planFrame,visualGame,visualAfter,sceneGame}from'./data.mjs';
export function useCityLife(room:any,token?:string){
 const[,setFeedTick]=useState(0);
 const[queue,setQueue]=useState<any[]>([]),[progress,setProgress]=useState(0),[feedError,setFeedError]=useState(false);
 const latest=useRef(room),cursor=useRef(0),base=useRef<any>(null),identity=useRef(''),running=useRef(false),abort=useRef<AbortController|null>(null),seen=useRef(new Set<number>());latest.current=room;
 const code=room?.code??'',target=room?.replay?.recordedActions??0;
 const roomIdentity=code&&token?code+':'+token:'';
 useEffect(()=>{identity.current=roomIdentity;cursor.current=target;base.current=room?.game?visualGame(room.game):null;seen.current=new Set();running.current=false;setQueue([]);setProgress(0);setFeedError(false);abort.current?.abort();abort.current=new AbortController();return()=>abort.current?.abort();},[roomIdentity]);
 useEffect(()=>{if(!room?.game||!token)return;if(!base.current||target<cursor.current){base.current=visualGame(room.game);cursor.current=target;setQueue([]);return;}if(target<=cursor.current||running.current)return;const owner=roomIdentity,signal=abort.current?.signal;running.current=true;
  async function read(){let retries=0;try{let pages=0;while(!signal?.aborted&&identity.current===owner&&pages++<4){const through=latest.current?.replay?.recordedActions??cursor.current;if(through<=cursor.current)break;let frames:any[]=[];
   try{
    const url='/api/rooms/'+encodeURIComponent(code)+'/presentation?after='+cursor.current;
    const res=await fetch(url,{signal,cache:'no-store',headers:{Authorization:'Bearer '+token}});
    if(!res.ok)throw Error('Action stream unavailable');
    const payload=await res.json() as {events?: any[],reset?: boolean};
    if(signal?.aborted||identity.current!==owner)return;
    if(payload.reset){
     base.current=visualGame(latest.current?.game);
     cursor.current=latest.current?.replay?.recordedActions??cursor.current;
     break;
    }
    frames=(payload.events??[]).filter((e:any)=>Number.isSafeInteger(e.seq)&&e.seq>cursor.current&&e.seq<=through).sort((a:any,b:any)=>a.seq-b.seq);
    if(!frames.length||frames.some((event,i)=>event.seq!==cursor.current+i+1))throw Error('Action stream not ready');
   }catch(error){
    if(signal?.aborted||identity.current!==owner)return;
    if(retries>=2)throw error;
    await new Promise(resolve=>setTimeout(resolve,[180,420][retries++]));
    pages--;continue;
   }
   retries=0;const planned:any[]=[];for(const frame of frames){if(frame.seq!==cursor.current+1)throw Error('Action stream gap');const after=visualAfter(base.current,frame.changes),scene=planFrame(base.current,after,frame);base.current=after;cursor.current=frame.seq;if(scene&&!seen.current.has(frame.seq)){seen.current.add(frame.seq);planned.push(scene);}}if(planned.length)setQueue(old=>[...old,...planned]);}setFeedError(false);
   }catch(e){if(!signal?.aborted&&identity.current===owner){base.current=visualGame(latest.current?.game);cursor.current=latest.current?.replay?.recordedActions??cursor.current;setFeedError(true);}}
   finally{if(identity.current===owner){running.current=false;setFeedTick(n=>n+1);if(!signal?.aborted&&cursor.current<(latest.current?.replay?.recordedActions??0)){running.current=true;void read();}}}}
  void read();
 },[roomIdentity,target]);
 const active=queue[0]??null,progressIdentity=useRef('');const shownProgress=progressIdentity.current===active?.id?progress:0;
 const checkpoint=active?.kind==='dinner'?active.rows.filter((r:any)=>shownProgress>=(r.settle??r.start+r.travel*.56)).length+(shownProgress>=(active.summaryAt??.88)?1000:0)+(shownProgress>=1?2000:0):shownProgress>=(active?.deliveredAt??((['campaign','build','garden'].includes(active?.kind))?.73:.88))?1:0;
 const settledDisplay=useMemo(()=>active?sceneGame(active,shownProgress):null,[active,checkpoint]);
 const cashTick=active&&['dinner','payday'].includes(active.kind)?Math.floor(shownProgress*active.duration/50):0;
 const displayed=useMemo(()=>{if(!active||!settledDisplay||!['dinner','payday'].includes(active.kind))return settledDisplay;const money=sceneGame(active,shownProgress);return{...settledDisplay,bank:money.bank,breaks:money.breaks,nextCeoSlots:money.nextCeoSlots,players:settledDisplay.players.map((p:any)=>({...p,cash:money.players.find((q:any)=>q.id===p.id).cash}))};},[active,settledDisplay,cashTick]);
 const clock=useRef({id:'',value:0});
 useEffect(()=>{
  const startValue=clock.current.id===active?.id?clock.current.value:0;
  clock.current={id:active?.id??'',value:startValue};
  progressIdentity.current=active?.id??'';
  setProgress(startValue);
  if(!active)return;
  let frame=0,last:number|undefined;
  const duration=active.duration;
  function animate(now:number){
   const value=Math.min(1,clock.current.value+(last===undefined?0:Math.min(100,now-last))/duration);
   last=now;clock.current.value=value;setProgress(value);
   if(value<1)frame=requestAnimationFrame(animate);
   else setQueue(rows=>rows[0]?.id===active.id?rows.slice(1):rows);
  }
  function visibility(){
   cancelAnimationFrame(frame);last=undefined;
   if(document.visibilityState!=='hidden')frame=requestAnimationFrame(animate);
  }
  document.addEventListener('visibilitychange',visibility);
  visibility();
  return ()=>{cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',visibility);};
 },[active?.id]);
 return{scene:active,progress:shownProgress,playing:!!active,catchingUp:roomIdentity===identity.current&&(running.current||target>cursor.current),game:displayed??(roomIdentity===identity.current&&(running.current||target>cursor.current)&&base.current?base.current:room?.game),waiting:queue.length,feedError};
}
export function CityLifeControls({life}:any){return <div className="fcm-life-controls" aria-label="街区动画" data-service={life.scene?.kind??'idle'}><span className="life-status"><i className={life.playing?'working':''}/>{life.playing?<>{life.scene.actorName&&life.scene.kind!=='dinner'?life.scene.actorName+' · ':''}{life.scene.title}</>:life.feedError?'已同步 · 演出暂不可用':'街区生活'}</span></div>;}
