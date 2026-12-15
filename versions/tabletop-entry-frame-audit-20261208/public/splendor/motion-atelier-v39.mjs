import {chipStack} from "./tokens.mjs?v=home-kittens-effects-v23-20261117";
import {remainingMotion} from "./motion-contract.mjs?v=home-kittens-effects-v23-20261117";
import {choreography,phaseAt} from "./choreography.mjs?v=home-kittens-effects-v23-20261117";
import {noblePortrait} from './noble-art-atelier-v39.mjs';
import {LABELS,NOBLES} from './data.mjs';
function viewport(){let top=0,bottom=innerHeight,left=0,right=innerWidth;try{const f=window.frameElement?.getBoundingClientRect();if(f){top=Math.max(0,-f.top);bottom=Math.min(innerHeight,window.parent.innerHeight-f.top);left=Math.max(0,-f.left);right=Math.min(innerWidth,window.parent.innerWidth-f.left);}}catch{}return{top,bottom,left,right};}
function point(node,fallback){if(!node)return fallback;const r=node.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};}
function stagedPoint(node,fallback,view){
 const center=point(node,null);
 if(!center)return fallback;
 const margin=Math.min(72,(view.bottom-view.top)/4),side=Math.min(45,(view.right-view.left)/4);
 return {x:Math.max(view.left+side,Math.min(view.right-side,center.x)),
         y:Math.max(view.top+margin,Math.min(view.bottom-margin,center.y))};
}
const mix=(a,b,t)=>a+(b-a)*Math.max(0,Math.min(1,t));
const smooth=t=>{const p=Math.max(0,Math.min(1,t));return p*p*(3-2*p);};
function glide(from,to,t,maxLift){
 const arc=Math.sin(Math.PI*t);
 const distance=Math.hypot(to.x-from.x,to.y-from.y);
 const nativeLift=Math.min(maxLift,distance*.12);
 // Two anchors can collapse onto the same visible edge in a scrolled iframe.
 const shortFlightLift=Math.min(maxLift,28)*Math.max(0,1-distance/36);
 return {x:mix(from.x,to.x,t),y:mix(from.y,to.y,t)-arc*Math.max(nativeLift,shortFlightLift),arc};
}
const LANDING_MS=200;
function nearbyLanding(node,original,view){
 const target=point(node,null);
 if(!target||target.x<view.left||target.x>view.right||target.y<view.top||target.y>view.bottom)return original;
 return Math.hypot(target.x-original.x,target.y-original.y)<=90?target:original;
}
function settlePosition(position,from,to,arrival,elapsed){
 if(elapsed<=arrival-LANDING_MS)return position;
 const progress=smooth((elapsed-arrival+LANDING_MS)/LANDING_MS);
 return {...position,x:position.x+(to.x-from.x)*progress,y:position.y+(to.y-from.y)*progress};
}
function back(tier){return '<div class="motion-card-back"><span>◇</span><b>'+('I'.repeat(tier||1))+'</b></div>';}
function showFace(node,front,backFace,face,progress,blind=false){
 if(node.dataset.face!==face||!front.style.display){
  node.dataset.face=face;
  front.style.display=face==='front'?'block':'none';
  backFace.style.display=face==='back'?'block':'none';
 }
 const folded=progress<.5?progress*180:(progress-1)*180;
 const turn=front.parentElement;
 turn.style.transform=`perspective(420px) rotateY(${blind?Math.sin(progress*Math.PI)*24:folded}deg)`;
 turn.style.setProperty('--flip-sheen',String(Math.max(0,1-Math.abs(progress-.5)*6)*(blind?.17:.42)));
}
function describeStep(event,step){
 if(event.kind==='take'||event.kind==='double'){
  const color=step.anchor.startsWith('bank:')?step.anchor.slice(5):null;
  return color?'领取'+LABELS[color]:'宝石入库';
 }
 if(step.type.startsWith('refill-')||step.anchor==='deck')return '同层补牌';
 if(step.type==='card-flip'||step.type==='gold-on-back')return event.kind==='reserveBlind'?'封存牌背':'翻面封存';
 if(step.anchor==='card'||step.anchor==='seat-card')return event.kind==='buy'?'拿取发展牌':'拿起预留牌';
 return {buy:'支付宝石',reserve:'领取黄金',reserveBlind:'盲预留',return:'退回宝石'}[event.kind]??'入账';
}

export function playNobleVisit({id,actor,duration,onDone}){
 const noble=NOBLES[id];
 if(!noble||duration<=0){onDone();return;}
 const layer=document.createElement('div');
 layer.className='splendor-motion-layer noble-visit-layer';
 layer.dataset.nobleVisit=id;
 layer.setAttribute('aria-hidden','true');
 const scene=document.createElement('div');
 scene.className='noble-arrival';
 scene.style.setProperty('--visit-duration',duration+'ms');
 scene.innerHTML=noblePortrait(id)+'<div><small>贵族到访</small><strong></strong><span></span></div><b>+3<small> 声望</small></b>';
 scene.querySelector('strong').textContent=noble.name;
 scene.querySelector(':scope > div > span').textContent=actor;
 layer.append(scene);
 document.body.append(layer);
 let ended=false, raf;
 function position(){
  const v=viewport();
  scene.style.left=(v.left+v.right)/2+'px';
  scene.style.top=(v.top+v.bottom)/2+'px';
  raf=requestAnimationFrame(position);
 }
 position();
 function cancel(){if(ended)return;ended=true;clearTimeout(timer);cancelAnimationFrame(raf);layer.remove();}
 const timer=setTimeout(()=>{cancel();onDone();},duration);
 return {cancel};
}

export function createMotionPlayer(){let current=null;return{cancel(){current?.cancel();},play(event,{serverNow,myId,players,cardHTML,onDone,show=true,reduced=false}){
 current?.cancel();const remaining=remainingMotion(event,serverNow);if(!remaining){onDone();return;}
 // Old in-flight envelopes retain their original deadline across an update.
 const plan=choreography(event),scale=plan.duration/event.duration,baseElapsed=Math.max(0,serverNow-event.startedAt),began=performance.now();
 let done=false,timer,raf;const layer=document.createElement('div');layer.className='splendor-motion-layer';Object.assign(layer.dataset,{motion:event.id,kind:event.kind,actor:event.actor,reduced:String(reduced)});layer.setAttribute('aria-hidden','true');
 const travelPoint=(from,to,t,lift)=>reduced?{...(t<.5?from:to),arc:0}:glide(from,to,t,lift);
 const source=event.card?document.querySelector(`.market [data-card="${CSS.escape(event.card)}"],.reserve-rail [data-card="${CSS.escape(event.card)}"]`):event.kind==='reserveBlind'?document.querySelector(`[data-deck="${event.tier}"]`):null;
 const actorNode=document.querySelector(`${event.actor===myId?'.guild-panel':'.opponent'}[data-seat="${CSS.escape(event.actor)}"]`),actor=players.find(p=>p.id===event.actor);
 const actorSeat=document.querySelector(`.atelier-seat[data-seat="${CSS.escape(event.actor)}"]`);
 // Re-read every anchor together on each frame, including the seat, lifted
 // card and refill slot. Scroll, resize and sidebar reflow all stay aligned.
 let view,seat,bank,cardPoint,targetSeat;
 const bankNode=document.querySelector('.bank-panel'),marketNode=document.querySelector('.market');
 const deckNode=document.querySelector(`[data-deck="${event.refill?.tier??event.tier}"]`);
 const seatNode=actorNode?.querySelector('.guild-heading,.opponent-heading')??actorNode;
 const cardDestination=actorNode?.querySelector(event.kind==='buy'?'[data-inventory]':'.reserve-rail');
 const liftedSource=source?.matches('.tier-deck')?null:source;
 const measure=()=>{
  view=viewport();
  seat=stagedPoint(seatNode,{x:view.right-80,y:view.bottom-100},view);
  bank=stagedPoint(bankNode,{x:view.right-70,y:view.top+140},view);
  cardPoint=stagedPoint(source,seat,view);
  targetSeat=stagedPoint(cardDestination,seat,view);
 };
 const targetFor=name=>name.startsWith('bank:')?bankNode?.querySelector('[data-gem="'+name.slice(5)+'"]'):
  name.startsWith('own:')?actorNode?.querySelector('[data-owned-gem="'+name.slice(4)+'"]'):
  name==='card'?source:name==='deck'?deckNode:null;
 const anchors=name=>{
  if(name==='seat-card')return targetSeat;
  if(name==='card'||name==='refill')return cardPoint;
  if(name==='bank')return bank;
  if(name==='deck')return stagedPoint(deckNode,bank,view);
  if(name==='market')return stagedPoint(marketNode,bank,view);
  if(name.startsWith('bank:'))return stagedPoint(targetFor(name),bank,view);
  if(name.startsWith('own:'))return stagedPoint(targetFor(name),seat,view);
  return seat;
 };
 let focusNode=null;
 const focus=next=>{
  if(next===focusNode)return;
  focusNode?.classList.remove('motion-pickup');
  focusNode=next;
  focusNode?.classList.add('motion-pickup');
 };
 const restored=new Map();
 const remember=node=>{if(node&&!restored.has(node))restored.set(node,{html:node.innerHTML,style:node.getAttribute('style'),className:node.className,aria:node.getAttribute('aria-label')});};
 const clean=()=>{clearTimeout(timer);cancelAnimationFrame(raf);focus(null);liftedSource?.classList.remove('motion-lifted-source');actorNode?.classList.remove('motion-actor');for(const [node,s]of restored){node.innerHTML=s.html;node.className=s.className;if(s.style===null)node.removeAttribute('style');else node.setAttribute('style',s.style);if(s.aria===null)node.removeAttribute('aria-label');else node.setAttribute('aria-label',s.aria);}layer.remove();if(current===handle)current=null;};
 const finish=()=>{if(done)return;done=true;clean();onDone();},handle={finish,cancel(){if(done)return;done=true;clean();}};current=handle;
 if(show){
  document.body.append(layer);actorNode?.classList.add('motion-actor');
  const cue=document.createElement('div');
  cue.className='motion-cue';
  const cueActor=document.createElement('span'),cueAction=document.createElement('b');
  cueActor.className='motion-cue-actor';
  cueActor.textContent=actor?.name??'玩家';
  cue.append(cueActor,cueAction);
  layer.append(cue);
  const contact=document.createElement('span');
  contact.className='motion-contact';
  layer.append(contact);
  const flying=plan.tokens.map(token=>{const node=document.createElement('div');node.className='splendor-flying-chip';Object.assign(node.dataset,{token:String(token.id),color:token.color,count:String(token.count)});node.innerHTML=chipStack(token.color,token.count)+(token.count>1?`<b>${token.count}</b>`:'');node.hidden=true;layer.append(node);return node;});
  let card,flipFront,flipBack,refill,refillFront,refillBack; if(plan.refill){refill=document.createElement('div');refill.className='splendor-flying-card splendor-refill-card';refill.dataset.refill=event.refill.card;refill.innerHTML='<div class="motion-card-turn"><div class="motion-card-front">'+cardHTML(event.refill.card)+'</div><div class="motion-card-reverse">'+back(event.refill.tier)+'</div></div>';refill.hidden=true;layer.append(refill);refillFront=refill.querySelector('.motion-card-front');refillBack=refill.querySelector('.motion-card-reverse');}
  if(plan.card){card=document.createElement('div');card.className='splendor-flying-card';card.dataset.face=event.kind==='reserveBlind'?'back':'front';card.innerHTML='<div class="motion-card-turn"><div class="motion-card-front">'+(event.card?cardHTML(event.card):back(event.tier))+'</div><div class="motion-card-reverse">'+back(event.tier)+'</div></div>';card.hidden=true;layer.append(card);flipFront=card.querySelector('.motion-card-front');flipBack=card.querySelector('.motion-card-reverse');}
  let lastMilestone='',lastStep;
  const renderPiles=elapsed=>{
   const picked=plan.tokens.filter(t=>elapsed>=t.pickAt),released=plan.tokens.filter(t=>elapsed>=t.releaseAt&&!t.cardAt),key=picked.length+':'+released.length;if(key===lastMilestone)return;lastMilestone=key;
   const changes=new Map();for(const t of picked)changes.set(t.from,(changes.get(t.from)??0)-t.count);for(const t of released)changes.set(t.to,(changes.get(t.to)??0)+t.count);
   for(const [name,delta]of changes){
    const color=name.split(':')[1],nodes=name.startsWith('bank:')?[document.querySelector(`[data-gem="${color}"]`)]:[...document.querySelectorAll(`[data-seat="${CSS.escape(event.actor)}"] [data-owned-gem="${color}"]`)];for(const node of nodes){if(!node)continue;remember(node);
    const parsed=document.createElement('div');parsed.innerHTML=restored.get(node).html;
    const counter=parsed.querySelector('.owned-chip-count,.bank-count')??parsed.querySelector('strong'),n=Number(counter?.textContent?.trim());if(!Number.isFinite(n))continue;
    const next=Math.max(0,n+delta),stack=node.querySelector('.gem-chip-stack');if(stack)stack.outerHTML=chipStack(color,next);
    const liveCounter=node.querySelector('.owned-chip-count,.bank-count')??node.querySelector('strong');if(liveCounter)liveCounter.textContent=String(next);node.classList.toggle('no-chips',!next);}
   }
  };
  const render=()=>{
   if(done)return;
   measure();
   const elapsed=Math.min(plan.duration,(baseElapsed+performance.now()-began)*scale),phase=phaseAt(plan,elapsed);
   if(!phase)return;
   cue.style.top=Math.max(12,view.top+14)+'px';
   cue.style.left=(view.left+view.right)/2+'px';
   if(phase!==lastStep){
    lastStep=phase;
    cueAction.textContent=describeStep(event,phase);
    focus(['pinch','card-grip','refill-grip'].includes(phase.type)?targetFor(phase.anchor):null);
   }
   Object.assign(layer.dataset,{phase:phase.type,step:String(plan.steps.indexOf(phase)),elapsed:String(Math.round(elapsed))});
   let landing=null;
   function setContact(point,age){
    if(age>=0&&age<200&&(!landing||age<landing.age))landing={point,age};
   }
   const cs=plan.card;
   let cardPosition=cardPoint;
   if(cs&&elapsed>=cs.pickAt){
    const travelStart=cs.goldAt??cs.flipEnd??(cs.pickAt+140);
    const travel=smooth((elapsed-travelStart)/(cs.releaseAt-travelStart));
    const lift=reduced?0:smooth((elapsed-cs.pickAt)/140);
    const flip=cs.flipStart===null?0:smooth((elapsed-cs.flipStart)/(cs.flipEnd-cs.flipStart));
    const blind=event.kind==='reserveBlind';
    cardPosition=travelPoint(cardPoint,targetSeat,travel,25);
    cardPosition.y-=lift*(1-travel)*9;
    const dock=elapsed>cs.releaseAt-LANDING_MS?nearbyLanding(cardDestination??seatNode,targetSeat,view):targetSeat;
    cardPosition=settlePosition(cardPosition,targetSeat,dock,cs.releaseAt,elapsed);
    card.hidden=false;
    showFace(card,flipFront,flipBack,flip>=.5||blind?'back':'front',flip,blind);
    if(reduced)flipFront.parentElement.style.transform='none';
    const size=1+lift*.055*(1-travel)-travel*.09;
    card.style.transform=`translate(${cardPosition.x-48}px,${cardPosition.y-70}px) rotate(${cardPosition.arc*-4}deg) scale(${size})`;
    card.style.opacity=String(1-smooth((elapsed-cs.releaseAt)/165));
    liftedSource?.classList.add('motion-lifted-source');
    setContact(dock,elapsed-cs.releaseAt);
   }

   for(const t of plan.tokens){
    const node=flying[t.id],age=elapsed-t.pickAt;
    node.hidden=age<0||elapsed>t.releaseAt+125;
    if(node.hidden)continue;
    const from=anchors(t.from),to=anchors(t.to);
    let pos=travelPoint(from,to,smooth(age/(t.releaseAt-t.pickAt)),36),onCard=false;
    if(t.cardStart!==undefined){
     const goldDock={x:cardPoint.x,y:cardPoint.y+11};
     pos=travelPoint(from,goldDock,smooth(age/(t.cardAt-t.pickAt)),26);
     if(elapsed>=t.cardAt){
      onCard=elapsed<t.dropStart;
      pos=travelPoint({x:cardPosition.x,y:cardPosition.y+11},to,smooth((elapsed-t.dropStart)/(t.releaseAt-t.dropStart)),12);
     }
    }
    const slot=elapsed>t.releaseAt-LANDING_MS&&t.to.startsWith('own:')?(event.actor===myId
     ?targetFor(t.to)?.querySelector('.chip-face')
     :actorSeat?.querySelector(`.seat-stone[data-stone="${t.color}"] i`)):null;
    const dock=nearbyLanding(slot,to,view);
    pos=settlePosition(pos,to,dock,t.releaseAt,elapsed);
    const landingAge=elapsed-t.releaseAt;
    const size=onCard?.70:.72+.18*pos.arc;
    node.dataset.carry=onCard?'card-back':'transit';
    node.style.transform=`translate(${pos.x-24}px,${pos.y-27}px) rotate(${pos.arc*-7}deg) scale(${size})`;
    node.style.opacity=String(smooth((age+24)/54)*(1-smooth(landingAge/125)));
    setContact(dock,landingAge);
   }

   if(refill){
    const r=plan.refill;
    refill.hidden=elapsed<r.pickAt;
    if(!refill.hidden){
     const travel=smooth((elapsed-r.pickAt)/(r.arriveAt-r.pickAt));
     const pos=travelPoint(anchors('deck'),anchors('refill'),travel,23);
     const turn=smooth((elapsed-r.flipStart)/(r.flipEnd-r.flipStart));
     showFace(refill,refillFront,refillBack,turn>=.5?'front':'back',turn);
     if(reduced)refillFront.parentElement.style.transform='none';
     refill.style.transform=`translate(${pos.x-48}px,${pos.y-70}px) rotate(${pos.arc*-5}deg) scale(${.93+travel*.07})`;
     setContact(cardPoint,elapsed-r.flipEnd);
    }
   }
   contact.hidden=!landing;
   if(landing){
    const p=smooth(landing.age/200);
    contact.style.transform=`translate(${landing.point.x-22}px,${landing.point.y-22}px) scale(${.66+p*.48})`;
    contact.style.opacity=String((1-p)*.72);
   }
   renderPiles(elapsed);
   raf=requestAnimationFrame(render);
  };render();
 }
 let announcer=document.getElementById('splendor-action-announcer');if(!announcer){announcer=document.createElement('div');announcer.id='splendor-action-announcer';announcer.className='motion-sr-only';announcer.setAttribute('aria-live','polite');document.body.append(announcer);}announcer.textContent=(actor?.name??'玩家')+({take:'逐枚拿取宝石',double:'逐枚拿取同色宝石',buy:'归还宝石后购买发展牌',reserve:'拿黄金后翻面预留发展牌',reserveBlind:'拿黄金后盲预留发展牌',return:'退回宝石',noble:'获得贵族'}[event.kind]??'完成行动');
 timer=setTimeout(finish,remaining);return handle;
 }};}
