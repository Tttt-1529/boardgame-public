import {cardGrip,placeGrip,cardGeometry,poseBetween,clamp,ease,mix,visibleRevealPoint} from './card-grip.mjs';
import {catPaw} from './paws.mjs';
import {catArt} from './art.mjs';
import {CARDS,TYPES} from './engine.mjs';
import {transferTiming,transferArrival,transferEndpoints,transferCard,observedTransferTiming} from './draw-timing.mjs';

export function transferView(view,id,motion){
 const {from,to}=transferEndpoints(motion),c=transferTiming(motion);
 return{from,to,pickup:c.takeAt/motion.duration,arrival:transferArrival(motion,id)/motion.duration,card:transferCard(view,id,motion),steal:motion.kind==='steal'};
}
const center=el=>{const b=el?.getBoundingClientRect();return b?.width?{x:b.left+b.width/2,y:b.top+b.height/2}:null;};
const findCard=(root,id)=>id&&[...root.querySelectorAll('[data-hand-card]')].find(el=>el.dataset.handCard===id);
const sized=(p,w,h,angle=0)=>({...p,w,h,angle});
const ownSize=()=>innerWidth<650?{w:89,h:133}:{w:110,h:157};
export function transferPose(motion,now,source,peek,target,recipient){
 const c=transferTiming(motion),t=clamp((now-motion.startedAt)/motion.duration)*motion.duration;
 if(!recipient){
  const {takeAt,stopAt,insertAt}=observedTransferTiming(motion);
  const stage=t<takeAt?'reach':t<stopAt?'lift':t<insertAt?'look':t<motion.duration?'insert':'land';
  let pose=peek;
  if(t<stopAt)pose=poseBetween(source,peek,(t-takeAt)/(stopAt-takeAt),20);
  if(t>=insertAt)pose=poseBetween(peek,target,(t-insertAt)/(motion.duration-insertAt),8);
  return {
   ...pose,
   t,
   stage,
   face:0,
   visible:t>=takeAt&&t<motion.duration,
   release:0
  };
 }
 const stage=t<c.takeAt?'reach':t<c.inspectAt?'lift':t<c.faceAt?'turn':t<c.fanAt?'look':t<c.landAt?'insert':'land';
 let pose=source;
 if(t>=c.takeAt&&t<c.inspectAt)pose=poseBetween(source,peek,(t-c.takeAt)/(c.inspectAt-c.takeAt),22);
 else if(t>=c.inspectAt&&t<c.fanAt)pose=peek;
 else if(t>=c.fanAt)pose=poseBetween(peek,target,(t-c.fanAt)/Math.max(1,c.landAt-c.fanAt),13);
 const face=recipient?ease((t-c.flipAt)/(c.faceAt-c.flipAt)):0;
 return{...pose,t,stage,face,visible:t>=c.takeAt&&t<c.landAt,release:ease((t-c.landAt)/Math.max(1,motion.duration-c.landAt))};
}
export function createTransferPresenter(clock){
 let data,raf=0,layer,card,paw,front,badge,rotor,key='',origin=null,marked=[],lastTarget=null;
 function clear(){
  cancelAnimationFrame(raf);raf=0;layer?.remove();layer=null;key='';origin=null;lastTarget=null;
  for(const el of marked)delete el.dataset.transferEnd;marked=[];
 }
 function frame(){
  raf=0;if(!data)return;
  const {view,id,root,previous}=data,now=clock();
  const motion=view.tableMotions?.find(m=>['give','steal'].includes(m.kind)&&now>=m.startedAt&&now<m.endsAt);
  if(!motion){clear();if((view.tableMotions??[]).some(m=>['give','steal'].includes(m.kind)&&m.startedAt>now))raf=requestAnimationFrame(frame);return;}
  const info=transferView(view,id,motion),{from,to,steal}=info,c=transferTiming(motion),recipient=id===to;
  const scene=root.querySelector('.cat-physical-scene');if(!scene)return clear();
  const seat=who=>[...scene.querySelectorAll('[data-seat-id]')].find(el=>el.dataset.seatId===who);
  const sourceSeat=seat(from),targetSeat=seat(to),localCard=findCard(root,info.card),sceneCenter=center(scene);
  const fanAnchor=who=>{
   const own=who===id,fan=own?scene.querySelector('.cat-hand-fan'):seat(who)?.querySelector('.opponent-card-fan'),avatar=center(seat(who)?.querySelector('.physical-cat-avatar'))??sceneCenter;
   if(own&&localCard)return cardGeometry(localCard);
   if(!own){const nodes=[...fan?.querySelectorAll('i')??[]],cards=nodes.map(cardGeometry).filter(Boolean);if(cards.length){
    const mid=cards.reduce((n,p)=>({x:n.x+p.x/cards.length,y:n.y+p.y/cards.length}),{x:0,y:0});
    const p=cards[Math.floor(cards.length/2)];return sized(mid,p.w,p.h,0);
   }}
   const b=fan?.getBoundingClientRect(),point=own&&b?.height?{x:b.x+b.width/2,y:b.y+b.height*.65}:{x:avatar.x,y:avatar.y+34};
   return sized(point,own?ownSize().w:24,own?ownSize().h:34);
  };
  const elapsed=now-motion.startedAt,nextKey=id+':'+motion.startedAt+':'+motion.seq;
  if(nextKey!==key){
   clear();key=nextKey;
   origin=from===id?previous.get(info.card)??fanAnchor(from):fanAnchor(from);
   layer=document.createElement('div');layer.className='cat-transfer-layer';layer.dataset.transfer=steal?'steal':'give';
   badge=document.createElement('div');badge.className='cat-transfer-route';badge.setAttribute('role','status');
   const name=who=>view.players.find(p=>p.id===who)?.name??'';
   badge.textContent=name(from)+(steal?' → 抽走 → ':' → 递给 → ')+name(to);
   card=document.createElement('div');card.className='cat-transfer-card';card.setAttribute('aria-hidden','true');
   rotor=document.createElement('div');rotor.className='cat-transfer-rotor';
   const back=document.createElement('div');back.className='cat-transfer-back';
   front=document.createElement('div');front.className='cat-transfer-face';
   if(info.card&&recipient){
    const type=CARDS[info.card]?.type;
    if(type){front.innerHTML=catArt(type,false,info.card);const text=document.createElement('b');text.textContent=TYPES[type].name;front.append(text);}
   }
   rotor.append(back,front);card.append(rotor);
   paw=document.createElement('div');paw.className='cat-transfer-paw';paw.setAttribute('aria-hidden','true');paw.innerHTML=catPaw();
   layer.append(badge,card,paw);document.body.append(layer);
  }
  // Reacquire the exact outgoing card on every render until the pickup beat.
  if(elapsed<c.takeAt&&from===id&&localCard)origin=cardGeometry(localCard)??origin;
  for(const el of marked)delete el.dataset.transferEnd;
  marked=[sourceSeat,targetSeat].filter(Boolean);
  if(sourceSeat)sourceSeat.dataset.transferEnd='source';if(targetSeat)targetSeat.dataset.transferEnd='target';
  if(localCard&&(id===from&&elapsed<c.takeAt||id===to&&elapsed>=c.landAt)){
   localCard.dataset.transferEnd=id===from?'source-card':'target-card';marked.push(localCard);
  }
  const source=origin??fanAnchor(from),target=fanAnchor(to);
  if(elapsed>=c.fanAt&&localCard&&recipient)lastTarget=cardGeometry(localCard)??target;
  const rect=scene.getBoundingClientRect();
  const peek=recipient
   ? sized({x:rect.x+rect.width*.5,y:rect.y+rect.height*.49},innerWidth<650?107:124,innerWidth<650?153:177)
   : sized(visibleRevealPoint({x:mix(source.x,target.x,.75),y:mix(source.y,target.y,.75)-12}),innerWidth<650?55:73,innerWidth<650?79:104);
  const pose=transferPose(motion,now,source,peek,lastTarget??target,recipient);
  layer.dataset.transferStage=pose.stage;
  card.style.cssText='left:'+pose.x+'px;top:'+pose.y+'px;width:'+pose.w+'px;height:'+pose.h+'px;--tilt:'+pose.angle+'deg';
  card.hidden=!pose.visible;
  rotor.style.transform='rotateY('+(info.card?pose.face*180:0)+'deg)';
  const grip=cardGrip(pose.x,pose.y,pose.w,pose.h,pose.angle,{side:0,bottom:.49});
  const reach=ease(elapsed/c.takeAt),start=steal?(center(targetSeat?.querySelector('.physical-cat-avatar'))??target):{x:source.x,y:source.y+36};
  placeGrip(paw,{x:mix(start.x,grip.x,reach),y:mix(start.y,grip.y,reach)+27*pose.release},Math.max(44,Math.min(86,pose.w*.82)),pose.angle);
  paw.style.opacity=String(1-pose.release);paw.hidden=pose.release>=1;
  badge.style.left=peek.x+'px';
  badge.style.top=Math.max(42,Math.min(innerHeight-42,peek.y-peek.h/2-22))+'px';
  raf=requestAnimationFrame(frame);
 }
 return{notePick(){/* Blind choice chooses identity; animation originates from the opposing fan center. */},update(view,id,root,previous){data={view,id,root,previous};if(!raf)frame();},clear(){data=null;clear();}};
}
