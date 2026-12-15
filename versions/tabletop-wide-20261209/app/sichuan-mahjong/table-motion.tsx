'use client';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {MahjongTile as Tile} from './tile-art';
import {mahjongDealTiming} from '../../public/tabletop-presence-timing.mjs';
type Any=any;
const mix=(a:number,b:number,t:number)=>a+(b-a)*t,ease=(t:number)=>t*t*(3-2*t),angles=[0,-90,180,90];
function Hand(){return <svg className="mj-hand-art" viewBox="0 0 100 155" aria-hidden="true"><path d="M23 155 27 110Q12 93 19 77L30 44Q34 34 42 39L46 62 64 59 74 35Q79 25 86 31Q94 36 89 48L85 88Q85 106 70 117L79 155Z" fill="#e9bb91" stroke="#b78061" strokeWidth="2"/><path d="M19 90Q15 77 26 73L44 67Q56 63 60 73Q63 82 53 87L39 94 35 108" fill="#f0c69d" stroke="#bd8a68" strokeWidth="2"/><path d="M17 132Q49 120 79 128L84 155H14Z" fill="#214f46" stroke="#d0ba7e" strokeWidth="2"/><path d="M75 41 80 38 80 48M26 79 38 77" stroke="#f9ddbb" strokeWidth="4" strokeLinecap="round"/></svg>;}
export function MahjongMotion({game,now}:{game:Any;now:number}){
 const root=useRef<HTMLDivElement>(null),[paint,setPaint]=useState(now),[points,setPoints]=useState<Any>({}),offset=useRef(0);offset.current=now-Date.now();
 const p=game.presentation;
 useEffect(()=>{let frame=0;const draw=()=>{const t=Date.now()+offset.current;setPaint(t);if(t<(p?.until??0))frame=requestAnimationFrame(draw);};draw();return()=>cancelAnimationFrame(frame);},[p?.serial,p?.until]);
 useLayoutEffect(()=>{
  const el=root.current,table=el?.parentElement;if(!el||!table)return;
  const measure=()=>{
   const box=el.getBoundingClientRect(),m:Any={},center=(node:Element|null)=>{if(!node)return null;const r=node.getBoundingClientRect();return{x:r.left-box.left+r.width/2,y:r.top-box.top+r.height/2,w:r.width,h:r.height};};
   for(const [i,pl]of game.players.entries()){
    const rack=table.querySelector('[data-hand-owner="'+pl.id+'"]'),first=rack?.querySelector('.mj-hand-slot');
    const base=center(first??rack??null);m['hand-'+pl.id]=center(rack??null);
    rack?.querySelectorAll('[data-hand-index]').forEach(n=>m['tile-'+pl.id+'-'+n.getAttribute('data-hand-index')]=center(n));
    m['draw-'+pl.id]=center(table.querySelector('[data-draw-owner="'+pl.id+'"] .mj-tile'));
    m['packet-'+pl.id]=center(table.querySelector('[data-packet-owner="'+pl.id+'"]'));
    const river=table.querySelector('[data-river-owner="'+pl.id+'"]');m['river-'+pl.id]=center(river?.querySelector('[data-river-next]')??river??null);
    river?.querySelectorAll('[data-river-index]').forEach(n=>m['river-'+pl.id+'-'+n.getAttribute('data-river-index')]=center(n));
    m['wall-'+pl.id]=center(table.querySelector('[data-wall="'+['bottom','right','top','left'][i]+'"]>i'));
    const meld=center(table.querySelector('[data-meld-next="'+pl.id+'"] .mj-tile')),anchor=m['hand-'+pl.id];
    m['meld-'+pl.id]=meld&&meld.w>10?{...meld}:anchor?{...anchor,x:anchor.x+(i===0?-80:0),y:anchor.y+(i===0?-90:0),w:30,h:44}:base;
   }setPoints(m);
  };measure();const observer=new ResizeObserver(measure);observer.observe(table);return()=>observer.disconnect();
 },[p?.serial,game.players.length]);
 const time=now<(p?.until??0)?Math.max(now-100,paint):now,objects:Any[]=[],hands:Any[]=[],seals:Any[]=[];
 const point=(k:string)=>points[k],seat=(id:string)=>game.players.findIndex((x:Any)=>x.id===id);
 function transfer(key:string,id:string,from:Any,to:Any,start:number,duration:number,values:(string|null)[],back=false,reach=true,initial=false){
  if(!from||!to||time<start||time>=start+duration)return;
  const f=(time-start)/duration,take=initial?0:.24,land=initial?1:.76,q=ease(Math.max(0,Math.min(1,(f-take)/(land-take)))),carry=f>=take&&f<land;
  const x=mix(from.x,to.x,q),y=mix(from.y,to.y,q)-Math.sin(q*Math.PI)*16,a=angles[seat(id)]??0;
  if(carry)objects.push({key,x,y,w:mix(Math.min(55,from.w||30),Math.min(55,to.w/(values.length>1?values.length:1)||30),q),h:mix(Math.min(84,from.h||44),Math.min(84,to.h||44),q),angle:mix(a,to.angle??a,q),values,back});
  if(reach){
   const origin=point('hand-'+id)??from,rest={x:origin.x,y:origin.y+(seat(id)===0?100:seat(id)===2?-90:0)};
   const h=f<take?{x:mix(rest.x,from.x,ease(f/take)),y:mix(rest.y,from.y,ease(f/take))}:f<land?{x,y}:{x:mix(to.x,rest.x,ease((f-land)/(1-land))),y:mix(to.y,rest.y,ease((f-land)/(1-land)))};
   hands.push({key,...h,angle:a,opacity:Math.min(1,f*9,(1-f)*9)});
  }
 }
 for(const e of p?.events??[]){
  if(time<e.startedAt||time>=e.endsAt)continue;
  const id=e.actor,si=seat(id),before=p.before,old=before?.players.find((x:Any)=>x.id===id);
  if(e.kind==='deal'){
   const timing=mahjongDealTiming(e);for(const [i,pl]of game.players.entries())for(let n=0;n<13;n++)transfer('deal-'+i+'-'+n,pl.id,point('wall-'+pl.id),point('tile-'+pl.id+'-'+n),e.startedAt+timing.lead+(n*4+i)*timing.step,timing.flight,[null],true,false,true);
  }else if(e.kind==='discard'){
   const index=old?.hand.indexOf(p.action.tile)??0,to=point('river-'+id);if(to)to.angle=angles[si];
   transfer('discard',id,point('tile-'+id+'-'+index)??point('hand-'+id),to,e.startedAt,e.duration,[e.tile]);
  }else if(e.kind==='draw'){
   transfer('draw',id,point('wall-'+id),point('draw-'+id)??point('hand-'+id),e.startedAt,e.duration,[game.lastDraw],true);
  }else if(e.kind==='exchange'){
   const index=old?.hand.indexOf(p.action.tiles[0])??0;
   transfer('exchange',id,point('tile-'+id+'-'+index)??point('hand-'+id),point('packet-'+id),e.startedAt,e.duration,[null,null,null],true);
  }else if(e.kind==='receive'){
   for(const [i,pl]of game.players.entries()){const receiver=game.players[(i+game.direction)%4];transfer('receive-'+i,receiver.id,point('packet-'+pl.id),point('hand-'+receiver.id),e.startedAt,e.duration,[null,null,null],true);}
  }else if(['pong','kong','win'].includes(e.kind)){
   if(e.kind!=='win'){
    const tile=p.action.tile??before?.lastDiscard?.tile,count=e.kind==='pong'?2:before?.phase==='claim'?3:4,indices=old?.hand.map((t:string,i:number)=>t===tile?i:-1).filter((i:number)=>i>=0).slice(0,count)??[];
    for(const [n,index]of indices.entries()){const target=point('meld-'+id);transfer('claim-'+n,id,point('tile-'+id+'-'+index)??point('hand-'+id),target?{...target,x:target.x+n*target.w}:null,e.startedAt,e.duration,[tile],false,n===0);}
    if(before?.phase==='claim'){const ld=before.lastDiscard,owner=before.players.find((x:Any)=>x.id===ld.from),target=point('meld-'+id);transfer('claimed',id,point('river-'+ld.from+'-'+(owner.discards.length-1)),target?{...target,x:target.x+count*target.w}:null,e.startedAt,e.duration,[tile],false,false);}
   }seals.push({key:e.seq,label:e.label,f:(time-e.startedAt)/e.duration});
  }else if(e.kind==='missing')seals.push({key:e.seq,label:'定缺',f:(time-e.startedAt)/e.duration});
 }
 return <div ref={root} className="mj-presence-layer" aria-hidden="true" data-presence-version="presence-v3.1">
 {hands.map(h=><div className="mj-presence-hand" key={h.key} style={{left:h.x,top:h.y,opacity:h.opacity,transform:'translate(-50%,-35%) rotate('+h.angle+'deg)'}}><Hand/></div>)}
 {objects.map(o=><div className="mj-presence-payload" data-transfer={o.key} key={o.key} style={{left:o.x,top:o.y,transform:'translate(-50%,-50%) rotate('+o.angle+'deg)'}}>{o.values.map((tile:string,n:number)=><span key={n} style={{width:o.w,height:o.h}}><Tile value={tile??undefined} back={o.back}/></span>)}</div>)}
 {seals.map(s=><b className="mj-presence-seal" key={s.key} style={{opacity:Math.min(1,s.f*5,(1-s.f)*5),transform:'translate(-50%,-50%) scale('+(1+Math.max(0,.3-s.f))+') rotate(-5deg)'}}>{s.label}</b>)}
 </div>;
}
