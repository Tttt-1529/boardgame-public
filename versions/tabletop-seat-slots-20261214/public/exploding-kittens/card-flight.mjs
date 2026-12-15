import {cardGeometry,cardGrip,placeGrip,clamp,ease,mix,poseBetween,observedDrawStop} from './card-grip.mjs';
import {catPaw} from './paws.mjs';
import {catArt,COLORS} from './art.mjs';
import {CARDS,TYPES} from './engine.mjs';
import {publicCardPose} from './card-facing.mjs';
import {observedDrawTiming,isDetailedDraw,drawArrival} from './draw-timing.mjs';

const backURL=new URL('./deck-back.svg',import.meta.url).href;
const size=(p,w,h,angle=0)=>({...p,w,h,angle});
const center=el=>{const b=el?.getBoundingClientRect();return b?.width?{x:b.left+b.width/2,y:b.top+b.height/2}:null;};
const avg=points=>points.length?{x:points.reduce((s,p)=>s+p.x,0)/points.length,y:points.reduce((s,p)=>s+p.y,0)/points.length}:null;
const findSeat=(root,id)=>[...root.querySelectorAll('[data-seat-id]')].find(el=>el.dataset.seatId===id);
export function captureHands(root,id){
 const snap={cards:new Map(),seats:new Map()};
 for(const el of root.querySelectorAll('[data-seat-id]')){
  const who=el.dataset.seatId,own=who===id;
  const nodes=own?[...root.querySelectorAll('[data-hand-card]')]:[...el.querySelectorAll('.opponent-card-fan i')];
  const cards=nodes.map(cardGeometry).filter(Boolean);
  if(own)for(const node of nodes){const p=cardGeometry(node);if(p)snap.cards.set(node.dataset.handCard,p);}
  const fan=own?root.querySelector('.cat-hand-fan'):el.querySelector('.opponent-card-fan');
  const avatar=center(el.querySelector('.physical-cat-avatar'))??center(el);
  const b=fan?.getBoundingClientRect();
  // Keep the landing area stable even when the fan briefly contains zero cards.
  const anchor=avg(cards)??(own&&b?.height?{x:b.left+b.width/2,y:b.top+b.height*.65}:avatar&&{x:avatar.x,y:avatar.y+28});
  if(anchor&&avatar)snap.seats.set(who,{anchor,avatar,cards});
 }
 return snap;
}
// A resolved swap's post-action public counts are exactly the opposite outgoing counts.
// It includes no card ids and therefore handles immediate and reaction-resolved swaps alike.
export function swapCargo(view,motion){
 return [[motion.actor,motion.target],[motion.target,motion.actor]].map(([from,to])=>({from,to,count:view.players.find(p=>p.id===to)?.handCount??0})).filter(c=>c.count>0);
}
function mountCard(parent,{face=null}={}){
 const el=document.createElement('div');el.className='cat-flight-card';
 if(face&&CARDS[face]){
  const t=CARDS[face].type;el.classList.add('cat-flight-front');el.style.setProperty('--accent',COLORS[t]);el.innerHTML=catArt(t,false,face)+'<b></b>';el.querySelector('b').textContent=TYPES[t].name;
 }else{const img=document.createElement('img');img.src=backURL;img.alt='';img.draggable=false;el.append(img);}
 parent.append(el);return el;
}
function mountObservedDraw(parent){
 const card=mountCard(parent);
 card.classList.add('cat-transfer-card','cat-observed-draw-card');
 const rotor=document.createElement('div');
 rotor.className='cat-transfer-rotor';
 const back=document.createElement('div');
 back.className='cat-transfer-back';
 back.append(card.firstElementChild);
 const front=document.createElement('div');
 front.className='cat-transfer-face';
 rotor.append(back,front);
 card.append(rotor);
 return card;
}
export function observedDrawPose(motion,elapsed,source,stop,target){
 const {takeAt,stopAt,faceAt,insertAt}=observedDrawTiming(motion);
 if(elapsed<takeAt)return {...source,stage:'reach',flip:0};
 if(elapsed<stopAt){
  const lifted=poseBetween(source,stop,(elapsed-takeAt)/(stopAt-takeAt),20);
  return {...lifted,stage:'lift',flip:0};
 }
 if(motion.drawOutcome==='bomb'){
  const flip=180*ease((elapsed-stopAt)/(faceAt-stopAt));
  return {...stop,stage:'flip',flip};
 }
 if(elapsed<insertAt)return {...stop,stage:'look',flip:0};
 const landed=poseBetween(stop,target,(elapsed-insertAt)/Math.max(1,motion.duration-insertAt),7);
 return {...landed,stage:'insert',flip:0};
}
const setPose=(el,p)=>{el.style.left=p.x+'px';el.style.top=p.y+'px';el.style.width=p.w+'px';el.style.height=p.h+'px';el.style.transform='translate(-50%,-50%) rotate('+p.angle+'deg)';};
const makePaw=layer=>{const p=document.createElement('div');p.className='cat-flight-paw';p.innerHTML=catPaw();layer.append(p);return p;};
const ownSize=()=>innerWidth<650?{w:89,h:133}:{w:110,h:157};
const handPose=(hand,own)=>size(hand.anchor,own?ownSize().w:24,own?ownSize().h:34);
const compact=()=>innerWidth<650?55:72;
export function createCardFlightPresenter(clock){
 let data=null,layer=null,key='',raf=0,groups=[],history=new Map(),lastSnapshot=null;
 function clearLayer(){layer?.remove();layer=null;key='';groups=[];}
 function clear(){cancelAnimationFrame(raf);raf=0;clearLayer();data=null;history.clear();lastSnapshot=null;}
 function update(view,id,root,previous){
  data={view,id,root,previous};
  for(const m of view.tableMotions??[]){
   if(m.endsAt<=clock())continue;
   const k=m.startedAt+':'+m.seq;
   if(!history.has(k))history.set(k,previous);
  }
  while(history.size>50)history.delete(history.keys().next().value);
  cancelAnimationFrame(raf);raf=0;frame();
 }
 function frame(){
  raf=0;if(!data)return;
  const{view,id,root}=data,now=clock(),scene=root.querySelector('.cat-physical-scene');
  const motion=(view.tableMotions??[]).find(m=>now>=m.startedAt&&now<m.endsAt&&(['swap','play','nope'].includes(m.kind)||(isDetailedDraw(m)&&m.actor!==id)));
  if(!scene){clearLayer();return;}
  const snap=captureHands(root,id);
  if(!motion){clearLayer();lastSnapshot=snap;if(now<(view.motionUntil??0))raf=requestAnimationFrame(frame);return;}
  const k=motion.startedAt+':'+motion.seq,old=history.get(k)??lastSnapshot??snap,kind=motion.kind,progress=clamp((now-motion.startedAt)/motion.duration);
  const currentSeat=who=>snap.seats.get(who)??old.seats.get(who);
  const oldSeat=who=>old.seats.get(who)??currentSeat(who);
  if(k!==key){
   clearLayer();key=k;
   layer=document.createElement('div');layer.className='cat-flight-layer';layer.dataset.flight=kind;layer.setAttribute('aria-hidden','true');document.body.append(layer);
   if(kind==='swap'){
    groups=swapCargo(view,motion).map(c=>{
     const bag=document.createElement('div');bag.className='cat-flight-bundle';bag.dataset.from=c.from;bag.dataset.to=c.to;bag.dataset.count=String(c.count);layer.append(bag);
     const cards=Array.from({length:Math.min(c.count,10)},()=>mountCard(bag));
     const count=document.createElement('b');count.className='cat-flight-count';count.textContent=c.count+'张';bag.append(count);
     return{...c,bag,cards,countLabel:count,paw:makePaw(layer),source:null};
    });
   }else{
    const bag=document.createElement('div');bag.className='cat-flight-bundle';layer.append(bag);
    const cards=kind==='draw'?[mountObservedDraw(bag)]:motion.cards.map(face=>mountCard(bag,{face}));
    groups=[{from:motion.actor,to:motion.actor,bag,cards,paw:makePaw(layer),source:null}];
   }
  }
  const elapsed=now-motion.startedAt;
  const pickupProgress=kind==='draw'?observedDrawTiming(motion).takeAt/motion.duration:.24;
  const arrivalProgress=kind==='draw'?drawArrival(motion,id)/motion.duration:.76;
  layer.dataset.flightStage=progress<pickupProgress?'reach':progress<arrivalProgress?'carry':'release';
  const deck=cardGeometry(scene.querySelector('#physical-deck')),pile=center(scene.querySelector('.current-turn-pile'));
  for(const [index,g]of groups.entries()){
   const from=currentSeat(g.from),to=currentSeat(g.to),prior=oldSeat(g.from);
   if(!from||!to||!prior){g.bag.hidden=true;g.paw.hidden=true;continue;}
   const pickup=pickupProgress,arrival=arrivalProgress,baseW=compact();
   let source,target,drawTrack;
   if(kind==='swap'){
    // Capture physical source before the masked game clears its fan, not afterwards.
    if(progress<pickup&&from.cards.length)g.source=handPose(from,g.from===id);
    source=g.source??handPose(prior,g.from===id);
    target=handPose(to,g.to===id);
   }else if(kind==='draw'){
    if(!deck)continue;
    source={...deck,x:deck.x+(motion.drawFrom==='bottom'?10:0),y:deck.y+(motion.drawFrom==='bottom'?9:0),angle:-7};
    target=handPose(to,false);
    const stop=size(observedDrawStop(deck,to.avatar,motion.drawFrom),baseW,baseW*1.43);
    drawTrack=observedDrawPose(motion,elapsed,source,stop,target);
    layer.dataset.flightStage=drawTrack.stage;
    const rotor=g.cards[0].firstElementChild;
    const front=rotor.lastElementChild;
    if(drawTrack.stage==='flip'&&!front.firstElementChild){
     front.innerHTML=catArt('explode',false,'observer-bomb-'+motion.seq);
     const label=document.createElement('b');
     label.textContent=TYPES.explode.name;
     front.append(label);
    }
    rotor.style.transform='rotateY('+drawTrack.flip+'deg)';
   }else{
    const c=motion.cards[0],e=(view.publicPlays??[]).find(x=>x.cards.includes(c)),pos=e?publicCardPose(e,0,view.players,id):{x:0,y:0,angle:0};
    const cur=motion.actor===id?snap.cards.get(c):null;
    if(progress<pickup&&cur)g.source=cur;
    source=g.source??old.cards.get(c)??handPose(prior,motion.actor===id);
    target=size({x:(pile?.x??source.x)+pos.x,y:(pile?.y??source.y)+pos.y},innerWidth<750?70:86,innerWidth<750?103:123,pos.angle);
   }
   if(!source||!target)continue;
   const q=clamp((progress-pickup)/Math.max(.01,arrival-pickup)),release=ease((progress-arrival)/Math.max(.01,1-arrival));

   const carry=drawTrack??poseBetween(source,target,q,kind==='swap'?9:24);
   if(kind==='swap'&&groups.length>1){const dx=target.x-source.x,dy=target.y-source.y,dist=Math.hypot(dx,dy)||1,offset=(innerWidth<650?41:62)*Math.sin(Math.PI*q);carry.x-=dy/dist*offset;carry.y+=dx/dist*offset;}
   // Keep a compact packet in the air and spread it back into the destination.
   if(kind==='swap'){
    carry.w=mix(mix(source.w,baseW,Math.sin(Math.PI*q)),target.w,ease(Math.max(0,(q-.80)/.20)));
    carry.h=carry.w*1.43;carry.angle=(index===0?1:-1)*Math.sin(Math.PI*q)*13;
   }
   let gripPose=carry;
   for(let i=0;i<g.cards.length;i++){
    let p={...carry};
    if(kind==='swap'){
     const delta=i-(g.cards.length-1)/2,fanStep=Math.min(9,46/Math.max(1,g.cards.length-1));
     p.x+=delta*fanStep;p.y+=Math.abs(delta)*1.2;p.angle+=delta*4;
     // Grip the bottom center of the whole packet, not one of its side edges.

    }else if(kind!=='draw'&&i){
     const e=(view.publicPlays??[]).find(x=>x.cards.includes(motion.cards[i])),pose=e?publicCardPose(e,i,view.players,id):null,first=e?publicCardPose(e,0,view.players,id):null;
     if(pose&&first){p.x+=mix(i*5,pose.x-first.x,ease(q));p.y+=mix(-i*4,pose.y-first.y,ease(q));p.angle+=mix(i*4,pose.angle-first.angle,ease(q));}
    }
    setPose(g.cards[i],p);
   }
   g.bag.hidden=progress<pickup||progress>=arrival;g.paw.hidden=release>=1;
   if(g.countLabel){g.countLabel.style.left=carry.x+'px';g.countLabel.style.top=(carry.y-carry.h/2-12)+'px';}
   const contact=cardGrip(gripPose.x,gripPose.y,gripPose.w,gripPose.h,gripPose.angle,{side:0,bottom:.49});
   const reach=ease(progress/Math.max(.01,pickup)),a=kind==='draw'?from.avatar:source;
   const reachFrom={x:a.x,y:a.y+34};
   const at={x:mix(reachFrom.x,contact.x,reach),y:mix(reachFrom.y,contact.y,reach)+24*release};
   placeGrip(g.paw,at,Math.max(49,Math.min(94,gripPose.w*1.15)),gripPose.angle);
   g.paw.style.opacity=String(1-release);
  }
  lastSnapshot=snap;raf=requestAnimationFrame(frame);
 }
 return{update,clear};
}
