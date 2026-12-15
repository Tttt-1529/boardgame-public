import {useCallback,useLayoutEffect,useRef,useState,type CSSProperties} from 'react';
import {createPortal} from 'react-dom';
import {privateVisions,VISION_FACES} from '../../social/identity-visions.mjs';
import {ROLE_FLIP_MS,ROLE_LIFT_MS,ROLE_READ_MS,ROLE_RETURN_MS} from '../../social/role-deal.mjs';
import {preparedArt} from './entry-assets';
import {RoleArt,ROLE_NAMES} from './role-art-v6';
import './identity-visions.css';

type Vision={key:string;target:string;type:string;role?:string;text?:string};
type Batch={id:string;keys:string[]};
const exact=(role?:string)=>({title:ROLE_NAMES[role??'']??'已查验身份',tone:'gold',text:'这次查验揭示了具体身份。'});
export function visionFace(card:Vision){
 return card.type==='exact'?exact(card.role):VISION_FACES[card.type];
}

export function useIdentityVisions(room:any){
 const game=room?.game;
 const dealId=game?.createdAt??game?.actionEpoch?.split(':')[0];
 const scope=game&&room.myId?[room.code,room.myId,dealId].join(':'):'';
 const cards:Vision[]=privateVisions(game,room?.myId);
 const signature=cards.map(card=>card.key).join('|');
 const observed=useRef({scope:'',keys:new Set<string>()});
 const [queue,setQueue]=useState<{scope:string;batches:Batch[]}>({scope:'',batches:[]});
 const [flipped,setFlipped]=useState({scope:'',keys:new Set<string>()});
 useLayoutEffect(()=>{
  if(observed.current.scope!==scope){
   observed.current={scope,keys:new Set(cards.map(card=>card.key))};
   return;
  }
  const keys=cards.map(card=>card.key).filter(key=>!observed.current.keys.has(key));
  if(!keys.length)return;
  for(const key of keys)observed.current.keys.add(key);
  setQueue(queue=>({scope,batches:[...(queue.scope===scope?queue.batches:[]),{id:keys.join('|'),keys}]}));
 },[scope,signature]);
 const batch=queue.scope===scope?queue.batches[0]:undefined;
 const playing=batch?batch.keys.flatMap(key=>cards.find(card=>card.key===key)??[]):[];
 const done=useCallback(()=>{
  if(!batch)return;
  setQueue(queue=>queue.scope===scope&&queue.batches[0]?.id===batch.id
   ?{scope,batches:queue.batches.slice(1)}:queue);
 },[scope,batch]);
 useLayoutEffect(()=>{if(batch&&!playing.length)done();},[batch,playing.length,done]);
 const blocked=new Set(queue.scope===scope?queue.batches.flatMap(batch=>batch.keys):[]);
 return {
  cards:new Map(cards.map(card=>[card.target,card])),
  playing,batchId:batch?.id,done,
  lifted:(card:Vision)=>playing.some(revealed=>revealed.key===card.key),
  opened:(card:Vision)=>!blocked.has(card.key)&&flipped.scope===scope&&flipped.keys.has(card.key),
  toggle:(card:Vision)=>{
   if(blocked.has(card.key))return;
   setFlipped(current=>{
    const keys=new Set(current.scope===scope?current.keys:undefined);
    if(!keys.delete(card.key))keys.add(card.key);
    return {scope,keys};
   });
  },
  busy:(card:Vision)=>blocked.has(card.key),
 };
}

function VisionFront({kind,card,small=false}:{kind:string;card:Vision;small?:boolean}){
 const face=visionFace(card);
 const [failed,setFailed]=useState(false);
 return <span className="vision-front" data-vision-tone={face.tone}>
  {card.type==='exact'?<RoleArt kind={kind} small={small} role={card.role} eager/>:
   failed?<span className="vision-art-fallback" aria-hidden="true">{face.tone==='red'?'◆':face.tone==='blue'?'✦':'◈'}</span>:
   <img src={preparedArt(face.art)} alt="" onError={()=>setFailed(true)} draggable={false}/>}
  <strong>{face.title}</strong>
 </span>;
}

export function VisionSeatCard({kind,card,opened,lifted}:{kind:string;card:Vision;opened:boolean;lifted:boolean}){
 const face=visionFace(card);
 return <span className="vision-seat-card" data-vision-anchor={card.target} data-vision-face={opened?'front':'back'} data-lifted={lifted}
  title={opened?(card.text??face.text):'翻看你的私密线索'}>
  <span className="vision-seat-rotor">
   <span className="vision-seat-side vision-seat-back" aria-hidden={opened}><RoleArt kind={kind} small/></span>
   <span className="vision-seat-side vision-seat-front" aria-hidden={!opened}>
    <VisionFront key={card.key} kind={kind} card={card} small/>
   </span>
  </span>
  {!opened&&!lifted&&<span className="vision-seat-seal" aria-hidden="true">◈</span>}
 </span>;
}

const fraction=(value:number)=>Math.max(0,Math.min(1,value));
const ease=(value:number)=>value*value*(3-2*value);

export function IdentityVisionScene({kind,cards,seatNo,onDone}:{kind:string;cards:Vision[];seatNo:(id:string)=>number;onDone:()=>void}){
 const root=useRef<HTMLDivElement>(null),finish=useRef(onDone);
 finish.current=onDone;
 const signature=cards.map(card=>card.key).join('|');
 const [readable,setReadable]=useState(false);
 useLayoutEffect(()=>{
  const layer=root.current;
  if(!layer)return;
  const tracks=[...layer.querySelectorAll<HTMLElement>('.vision-flight')];
  const origins=cards.map(card=>document.querySelector<HTMLElement>('[data-vision-anchor="'+CSS.escape(card.target)+'"]'));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  layer.dataset.visionReduced=String(reduced);
  const lift=reduced?130:ROLE_LIFT_MS,flip=reduced?110:ROLE_FLIP_MS,home=reduced?150:ROLE_RETURN_MS;
  const readAt=lift+flip,closeAt=readAt+ROLE_READ_MS,returnAt=closeAt+flip,end=returnAt+home;
  let last='',frame=0,started=performance.now();
  function draw(now:number){
   if(!layer)return;
   const age=Math.max(0,now-started);
   const step=age<lift?'lift':age<readAt?'flip':age<closeAt?'read':age<returnAt?'close':'return';
   if(step!==last){
    layer.dataset.visionStep=step;
    setReadable(step==='read');
    last=step;
   }
   const originWeight=age<lift?1-ease(fraction(age/lift)):ease(fraction((age-returnAt)/home));
   const turn=age<closeAt?ease(fraction((age-lift)/flip)):1-ease(fraction((age-closeAt)/flip));
   for(const [index,track] of tracks.entries()){
    const slot=track.parentElement!.getBoundingClientRect(),seat=origins[index]?.getBoundingClientRect();
    const dx=seat?seat.x+seat.width/2-slot.x-slot.width/2:0;
    const dy=seat?seat.y+seat.height/2-slot.y-slot.height/2:0;
    const scale=seat&&slot.width?Math.min(1,Math.max(.22,seat.width/slot.width)):.4;
    track.style.transform=reduced?'none':`translate(${dx*originWeight}px,${dy*originWeight-10*Math.sin(originWeight*Math.PI)}px) scale(${1+(scale-1)*originWeight})`;
    track.style.opacity=String(reduced?1-originWeight*.7:1);
    track.dataset.visibleSide=turn>.5?'front':'back';
    track.style.setProperty('--vision-turn',reduced?'0deg':turn*180+'deg');
   }
   if(age<end)frame=requestAnimationFrame(draw);
   else finish.current();
  }
  draw(started);
  return()=>cancelAnimationFrame(frame);
 },[signature]);
 return createPortal(<div ref={root} className="identity-vision-layer" data-identity-vision aria-label="私密查验">
  <div className="vision-reading" style={{'--vision-columns':Math.min(4,cards.length)} as CSSProperties}>
   <div className="vision-card-row">{cards.map(card=><div className="vision-card-slot" key={card.key} data-private-target={card.target}>
    <div className="vision-flight" aria-hidden="true"><div className="vision-flight-rotor">
     <div className="vision-flight-side vision-flight-back"><RoleArt kind={kind}/></div>
     <div className="vision-flight-side vision-flight-front"><VisionFront kind={kind} card={card}/></div>
    </div></div>
    <span className="vision-seat-name">{seatNo(card.target)} 号</span>
   </div>)}</div>
   <div className="vision-description" role="status">
    {readable&&[...new Set(cards.map(card=>card.text??visionFace(card).text))].map(text=><p key={text}>{text}</p>)}
   </div>
  </div>
 </div>,document.body);
}
