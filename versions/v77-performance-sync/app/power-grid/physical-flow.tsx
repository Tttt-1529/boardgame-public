'use client';
import{useEffect,useRef,useState}from'react';import{createPortal}from'react-dom';import{publicGridCues}from'./physical-events.mjs';import{fuelStage,fuelTimes,fuelTransit}from'./presence-v12.mjs';import{Plant,FuelIcon}from'./board-visuals';import{NAMES}from'../../engine/power-grid/data.mjs';
const palette=['#c34632','#2176bd','#ad7710','#8360b0','#25845d','#454952'];
export function usePhysicalGrid(incoming:any){
 const[shown,setShown]=useState<any>(incoming),[cue,setCue]=useState<any>(null),active=useRef<any>(null),queue=useRef<any[]>([]),last=useRef<any>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null),raf=useRef(0),mounted=useRef(true);
 const skip=()=>{if(timer.current)clearTimeout(timer.current);cancelAnimationFrame(raf.current);active.current=null;queue.current=[];setCue(null);setShown(incoming);last.current=incoming;};
 const pump=()=>{if(!mounted.current||active.current||!queue.current.length)return;const item=queue.current[0],raw=item.events.shift();if(!raw){queue.current.shift();setShown(item.target);pump();return;}const event={...raw,startedAt:performance.now()};item.visual??=structuredClone(item.before);if(event.kind==='bid'&&!item.events.length)setShown(item.target);active.current=event;setCue(event);
  const finish=()=>{if(!mounted.current)return;active.current=null;setCue(null);if(!item.events.length){queue.current.shift();setShown(item.target);}pump();};
  if(event.kind==='fuel'){let previous='';const base=item.visual;const frame=(now:number)=>{if(!mounted.current||active.current?.id!==event.id)return;const progress=Math.min(1,(now-event.startedAt)/event.duration),state=fuelTransit(event,progress),key=state.picked+':'+state.landed;if(key!==previous){previous=key;item.visual=fuelStage(base,event,state.picked,state.landed);setShown(item.visual);}if(progress<1)raf.current=requestAnimationFrame(frame);else finish();};raf.current=requestAnimationFrame(frame);}
  else timer.current=setTimeout(()=>{const g=item.visual.game,p=g.players.find((p:any)=>p.id===event.actor);if(event.kind==='plant'&&p&&!p.plants.includes(event.plant)){p.plants.push(event.plant);g.market=g.market.filter((id:number)=>id!==event.plant);if(event.amount!==null)p.cash-=event.amount;}if(event.kind==='build'&&p&&!p.cities.includes(event.city))p.cities.push(event.city);if(event.kind==='power'&&p){p.powered=event.cities;p.cash+=event.amount;}finish();},event.duration);
 };
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;if(timer.current)clearTimeout(timer.current);cancelAnimationFrame(raf.current);};},[]);
 useEffect(()=>{if(!incoming||!last.current||last.current.code!==incoming.code||!last.current.game||!incoming.game){skip();return;}if(incoming.version<=last.current.version)return;const before=last.current,events=publicGridCues(before,incoming);last.current=incoming;if(document.hidden||queue.current.length>8||(incoming.auctionClock?.playerId===incoming.myId&&active.current?.kind!=='bid'&&queue.current.length)){skip();return;}if(!events.length&&!active.current&&!queue.current.length){setShown(incoming);return;}queue.current.push({before,target:incoming,events});pump();},[incoming]);
 return{displayRoom:incoming?.code===shown?.code?shown:incoming,cue,skip,animating:!!cue||!!(incoming&&shown&&incoming.code===shown.code&&incoming.version>shown.version)};
}
export function GridPhysicalMotion({cue,myId}:{cue:any;myId:string}){
 const ref=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(!cue)return;const node=ref.current;if(!node)return;let raf=0;const start=cue.startedAt??performance.now(),select=(s:string)=>document.querySelector(s),center=(n:Element|null,f:{x:number;y:number})=>{if(!n)return f;const r=n.getBoundingClientRect();return{x:Math.max(53,Math.min(innerWidth-53,r.x+r.width/2)),y:Math.max(86,Math.min(innerHeight-67,r.y+r.height/2))};};
  if(cue.kind==='build'&&cue.actor===myId)select(`[data-city-id="${CSS.escape(cue.city)}"]`)?.scrollIntoView({block:'nearest',behavior:'instant'});
  const source=cue.kind==='plant'?select(`.pg-market [data-pg-plant="${cue.plant}"]`):null;source?.classList.add('pg-in-transit');
  const pieces=Array.from(node.querySelectorAll<HTMLElement>('.pg-moving-piece'));
  const caption=node.querySelector<HTMLElement>('.pg-studio-cue');
  if(caption){caption.dataset.stage='opening';caption.textContent=opening;}
  const ring=node.querySelector<HTMLElement>('.pg-arrival-ring');
  const seatSelector=`[data-pg-seat="${CSS.escape(cue.actor)}"]`;
  const ease=(t:number)=>{const q=Math.max(0,Math.min(1,t));return q*q*(3-2*q);};
  const frame=()=>{
   const progress=Math.min(1,(performance.now()-start)/cue.duration);
   const fallback={x:innerWidth/2,y:innerHeight/2};
   const seat=center(select(seatSelector),center(select('.pg-summary'),fallback));
   let from=seat,to=seat;
   if(cue.kind==='bid')to=center(select(`[data-pg-plant="${cue.plant}"]`),center(select('.pg-auction-status'),fallback));
   if(cue.kind==='plant'){
    from=center(source,fallback);
    to=center(select(seatSelector+' .pg-player-plants'),seat);
   }
   if(cue.kind==='fuel'){
    from=center(select(`[data-pg-resource="${cue.resource}"]`),fallback);
    to=center(select(seatSelector+' .pg-fuel'),seat);
   }
   if(cue.kind==='power')from=center(select('.pg-income-track'),fallback);

   node.dataset.progress=String(progress);
   const resultAt=cue.kind==='fuel'?fuelTimes(cue.quantity,cue.quantity-1).land:
    cue.kind==='build'?.72:cue.kind==='power'?.63:.81;
   if(caption&&progress>=resultAt&&caption.dataset.stage!=='result'){
    caption.dataset.stage='result';
    caption.textContent=title;
   }
   let contact=0;
   for(const [i,piece] of pieces.entries()){
    let begin=cue.kind==='power'?.29:.06,end=cue.kind==='bid'?.62:.84,origin=from;
    if(cue.kind==='fuel'){
     const time=fuelTimes(cue.quantity,i),slot=cue.sourceSlots[i];
     origin=center(select('[data-resource-slot="'+cue.resource+':'+slot+'"]'),from);
     begin=time.pick;end=time.land;
     piece.dataset.sourceSlot=String(slot);
     piece.dataset.inFlight=String(progress>=begin&&progress<end);
    }
    if(cue.kind==='bid')origin=to;
    const q=ease((progress-begin)/(end-begin));
    const arc=Math.sin(q*Math.PI);
    const lift=Math.min(cue.kind==='fuel'?25:32,Math.hypot(to.x-origin.x,to.y-origin.y)*.15)*arc;
    const x=origin.x+(to.x-origin.x)*q;
    const y=origin.y+(to.y-origin.y)*q-lift-(cue.kind==='bid'?24*(1-q):0);
    const scale=cue.kind==='plant'?.76+arc*.20-q*.08:cue.kind==='fuel'?.67+arc*.24:.92+arc*.06;
    const contactAge=progress-end;
    const fadeIn=cue.kind==='fuel'?1:ease((progress-begin+.04)/.07);
    const fadeOut=1-ease(contactAge/.15);
    piece.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%) rotate(${arc*-5}deg) scale(${scale})`;
    piece.style.opacity=String(progress<begin?0:fadeIn*fadeOut);
    if(contactAge>=0)contact=Math.max(contact,1-ease(contactAge/.17));
   }
   if(ring){
    ring.style.left=to.x+'px';ring.style.top=to.y+'px';
    ring.style.opacity=String(contact*.78);
    ring.style.transform=`translate(-50%,-50%) scale(${.75+(1-contact)*.55})`;
   }
   if(progress<1)raf=requestAnimationFrame(frame);
  };frame();return()=>{cancelAnimationFrame(raf);source?.classList.remove('pg-in-transit');};
 },[cue?.id,myId]);
 if(!cue||typeof document==='undefined')return null;
 const color=palette[cue.company%6];
 const title=cue.kind==='bid'?`${cue.name} 出价 ${cue.amount}`:cue.kind==='plant'?`${cue.name} 拍得 ${cue.plant} 号电厂${cue.amount==null?'':' · 成交 '+cue.amount}`:cue.kind==='fuel'?`${cue.name} 购入 ${cue.quantity} 份${(NAMES as Record<string,string>)[cue.resource]}`:cue.kind==='build'?`${cue.name} 接入${cue.cityName??'新城'}${cue.amount===null?'':' · 支付 '+cue.amount}`:`${cue.name} 供电 ${cue.cities} / ${cue.connected} 城 · 收入 ${cue.amount}`;
 const opening=cue.kind==='plant'?`${cue.plant} 号电厂交接`:cue.kind==='fuel'?'燃料出库':
  cue.kind==='build'?`接入${cue.cityName??'新城'}`:cue.kind==='power'?'电网调度':title;
 return createPortal(<div ref={ref} className={'pg-physical-layer motion-'+cue.kind} data-cue-id={cue.id} data-cue-kind={cue.kind} aria-hidden="true" style={{'--company':color} as React.CSSProperties}>
  {Array.from({length:cue.kind==='build'?0:cue.kind==='fuel'?cue.quantity:1},(_,i)=><div className={'pg-moving-piece piece-'+cue.kind} key={i}>
   {cue.kind==='plant'?<div className="pg-moving-plant"><Plant id={cue.plant}/></div>:cue.kind==='bid'?<div className="pg-bid-paddle"><b>{cue.amount}</b><span>Elektro</span><i/></div>:cue.kind==='fuel'?<div className={'pg-cargo '+cue.resource}><FuelIcon type={cue.resource}/></div>:<div className="pg-income-money"><b>+{cue.amount}</b><span>⚡ {cue.cities} 城</span></div>}
  </div>)}{cue.kind!=='build'&&<span className="pg-arrival-ring"/>}<span className="pg-studio-cue" data-stage="opening">{opening}</span>
 </div>,document.body);
}
