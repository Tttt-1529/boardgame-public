import {handBack,handFront} from './grip-art.mjs';
import {chipStack} from './tokens.mjs';
import {remainingMotion} from './motion-contract.mjs';
import {choreography,sampleHand} from './choreography.mjs';
const escape=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sleeves=['#608979','#9d7caa','#c18e63','#6689ac'];
// Right hand from above: visible nails, a thumb/index grip and curled fingers.
function viewport(){let top=0,bottom=innerHeight,left=0,right=innerWidth;try{const f=window.frameElement?.getBoundingClientRect();if(f){top=Math.max(0,-f.top);bottom=Math.min(innerHeight,window.parent.innerHeight-f.top);left=Math.max(0,-f.left);right=Math.min(innerWidth,window.parent.innerWidth-f.left);}}catch{}return{top,bottom,left,right};}
// The overlay and these DOM rectangles share the iframe's viewport space.
// Never clamp real anchors to the visible parent window: that makes pieces
// detach from the table as the outer page scrolls past them.
function point(node,fallback){if(!node)return fallback;const r=node.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};}
const mix=(a,b,t)=>a+(b-a)*Math.max(0,Math.min(1,t));
const smooth=t=>{const p=Math.max(0,Math.min(1,t));return p*p*(3-2*p);};
function back(tier){return '<div class="motion-card-back"><span>◇</span><b>'+('I'.repeat(tier||1))+'</b></div>';}
export function createMotionPlayer(){let current=null;return{cancel(){current?.cancel();},play(event,{serverNow,myId,players,cardHTML,onDone,show=true}){
 current?.cancel();const remaining=remainingMotion(event,serverNow);if(!remaining){onDone();return;}
 // Old in-flight envelopes retain their original deadline across an update.
 const plan=choreography(event),scale=plan.duration/event.duration,baseElapsed=Math.max(0,serverNow-event.startedAt),began=performance.now(),reduced=false;
 let done=false,timer,raf;const layer=document.createElement('div');layer.className='splendor-motion-layer';Object.assign(layer.dataset,{motion:event.id,kind:event.kind,actor:event.actor});layer.setAttribute('aria-hidden','true');
 const source=event.card?document.querySelector(`.market [data-card="${CSS.escape(event.card)}"],.reserve-rail [data-card="${CSS.escape(event.card)}"]`):event.kind==='reserveBlind'?document.querySelector(`[data-deck="${event.tier}"]`):null;
 const actorNode=document.querySelector(`${event.actor===myId?'.guild-panel':'.opponent'}[data-seat="${CSS.escape(event.actor)}"]`),actor=players.find(p=>p.id===event.actor),index=Math.max(0,players.findIndex(p=>p.id===event.actor));
 // Re-read every anchor together on each frame, including the seat, lifted
 // card and refill slot. Scroll, resize and sidebar reflow all stay aligned.
 let seat,bank,cardPoint,targetSeat;
 const measure=()=>{const v=viewport();seat=point(actorNode,{x:event.actor===myId?v.right-80:v.left+70+(index*75)%Math.max(1,v.right-v.left-140),y:event.actor===myId?v.bottom-100:v.top+65});bank=point(document.querySelector('.bank-panel'),{x:v.right-70,y:v.top+170});cardPoint=point(source,seat);targetSeat=point(actorNode?.querySelector(event.kind==='buy'?'[data-inventory]':'.reserve-rail'),seat);};
 const anchors=name=>{if(name==='seat')return seat;if(name==='seat-card')return{x:targetSeat.x+32,y:targetSeat.y-25};if(name==='card')return{x:cardPoint.x+32,y:cardPoint.y-25};if(name==='bank')return bank;if(name==='deck')return point(document.querySelector(`[data-deck="${event.refill?.tier??event.tier}"]`),bank);if(name==='refill')return cardPoint;if(name==='market')return point(document.querySelector('.market'),bank);if(name.startsWith('bank:'))return point(document.querySelector(`[data-gem="${name.slice(5)}"]`),bank);if(name.startsWith('own:'))return point(actorNode?.querySelector(`[data-owned-gem="${name.slice(4)}"]`),seat);return seat;};
 const restored=new Map();
 const remember=node=>{if(node&&!restored.has(node))restored.set(node,{html:node.innerHTML,style:node.getAttribute('style'),className:node.className,aria:node.getAttribute('aria-label')});};
 const clean=()=>{clearTimeout(timer);cancelAnimationFrame(raf);source?.classList.remove('motion-lifted-source');actorNode?.classList.remove('motion-actor');for(const [node,s]of restored){node.innerHTML=s.html;node.className=s.className;if(s.style===null)node.removeAttribute('style');else node.setAttribute('style',s.style);if(s.aria===null)node.removeAttribute('aria-label');else node.setAttribute('aria-label',s.aria);}layer.remove();if(current===handle)current=null;};
 const finish=()=>{if(done)return;done=true;clean();onDone();},handle={cancel(){if(done)return;done=true;clean();}};current=handle;
 if(show){
  document.body.append(layer);actorNode?.classList.add('motion-actor');
  const hand=document.createElement('div');hand.className='splendor-cartoon-hand topdown-hand';hand.style.setProperty('--sleeve',sleeves[index%sleeves.length]);hand.innerHTML=handBack+`<span class="motion-name">${escape(actor?.name??'玩家')}</span>`;layer.append(hand);const fingers=hand.cloneNode(false);fingers.classList.add('grip-occlusion');fingers.innerHTML=handFront;layer.append(fingers);
  hand.dataset.opening='lower-left';fingers.dataset.opening='lower-left';
  const flying=plan.tokens.map(token=>{const node=document.createElement('div');node.className='splendor-flying-chip';Object.assign(node.dataset,{token:String(token.id),color:token.color,count:String(token.count)});node.innerHTML=chipStack(token.color,token.count)+(token.count>1?`<b>${token.count}</b>`:'');node.hidden=true;layer.append(node);return node;});
  let card,flipFront,flipBack,refill; if(plan.refill){refill=document.createElement('div');refill.className='splendor-flying-card splendor-refill-card';refill.dataset.refill=event.refill.card;refill.innerHTML='<div class="motion-card-turn"><div class="motion-card-front">'+cardHTML(event.refill.card)+'</div><div class="motion-card-reverse">'+back(event.refill.tier)+'</div></div>';refill.hidden=true;layer.append(refill);}
  if(plan.card){card=document.createElement('div');card.className='splendor-flying-card';card.dataset.face=event.kind==='reserveBlind'?'back':'front';card.innerHTML='<div class="motion-card-turn"><div class="motion-card-front">'+(event.card?cardHTML(event.card):back(event.tier))+'</div><div class="motion-card-reverse">'+back(event.tier)+'</div></div>';card.hidden=true;layer.append(card);flipFront=card.querySelector('.motion-card-front');flipBack=card.querySelector('.motion-card-reverse');}
  let lastMilestone='';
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
   if(done)return;measure();const elapsed=Math.min(plan.duration,(baseElapsed+performance.now()-began)*scale),h=sampleHand(plan,elapsed,anchors);if(!h)return;
   Object.assign(layer.dataset,{phase:h.phase.type,step:String(plan.steps.indexOf(h.phase)),elapsed:String(Math.round(elapsed))});
   const hx=h.x,hy=h.y-h.lift,angle=h.angle;
   hand.style.transform=`translate(${hx-64}px,${hy-67}px) rotate(${angle}deg) scale(${1+h.lift*.002})`;fingers.style.transform=hand.style.transform;hand.style.opacity=String(h.opacity);hand.dataset.pose=h.cardGrip?'card':h.grip>.7?'pinch':'open';
   fingers.style.opacity=hand.style.opacity;fingers.dataset.pose=hand.dataset.pose;
   const cs=plan.card;let cardX=cardPoint.x,cardY=cardPoint.y,flip=0;
   if(cs&&elapsed>=cs.pickAt&&elapsed<cs.releaseAt){card.hidden=false;cardX=hx-32;cardY=hy+25;flip=cs.flipStart===null?0:Math.max(0,Math.min(1,(elapsed-cs.flipStart)/(cs.flipEnd-cs.flipStart)));const blind=event.kind==='reserveBlind',face=flip>=.5||blind?'back':'front';card.dataset.face=face;
    const flipScale=blind?1-Math.sin(flip*Math.PI)*.16:Math.max(.035,Math.abs(Math.cos(flip*Math.PI)));flipFront.style.display=face==='front'?'block':'none';flipBack.style.display=face==='back'?'block':'none';
    card.style.transform=`translate(${cardX-48}px,${cardY-70}px) rotate(${angle*.6-4*Math.sin(flip*Math.PI)}deg) scaleX(${flipScale})`;card.style.opacity='1';source?.classList.add('motion-lifted-source');
   }else if(card){card.hidden=elapsed<cs.pickAt;if(elapsed>=cs.releaseAt){const landed=anchors('seat-card');cardX=landed.x-32;cardY=landed.y+25;card.style.transform=`translate(${cardX-48}px,${cardY-70}px)`;source?.classList.add('motion-lifted-source');}}
   for(const t of plan.tokens){const node=flying[t.id];if(elapsed<t.pickAt||elapsed>=t.releaseAt&&!t.cardAt){node.hidden=true;continue;}node.hidden=false;
    const lift=smooth((elapsed-t.pickAt)/120),from=anchors(t.from),others=plan.tokens.filter(z=>z.id<t.id&&elapsed>=z.pickAt&&elapsed<z.releaseAt).reduce((n,z)=>n+z.count,0);
    let x=mix(from.x,hx,lift),y=mix(from.y,hy-others*4,lift),onCard=false;
    if(t.cardStart!==undefined&&elapsed>=t.cardStart){const p=smooth((elapsed-t.cardStart)/(t.cardAt-t.cardStart));x=mix(x,cardX,p);y=mix(y,cardY-5,p);onCard=p===1;}
    if(elapsed>=t.dropStart){const p=smooth((elapsed-t.dropStart)/(t.releaseAt-t.dropStart)),to=anchors(t.to);if(!t.cardAt){x=mix(x,to.x,p);y=mix(y,to.y,p);}}
    node.dataset.carry=onCard?'card-back':'hand';node.dataset.stackLevel=String(others);node.style.zIndex=String(onCard?5:5);node.style.transform=`translate(${x-22}px,${y-25}px) rotate(${onCard?angle*.6:angle-8}deg) scale(${onCard?0.76:0.82})`;node.style.opacity=String(reduced?0.8:1);
   }
   if(refill){const r=plan.refill;refill.hidden=elapsed<r.pickAt;if(elapsed>=r.pickAt){const q=smooth((elapsed-r.pickAt)/(r.arriveAt-r.pickAt)),a=anchors('deck'),b=anchors('refill'),flip=smooth((elapsed-r.flipStart)/(r.flipEnd-r.flipStart)),face=flip>=.5?'front':'back';refill.dataset.face=face;refill.querySelector('.motion-card-front').style.display=face==='front'?'block':'none';refill.querySelector('.motion-card-reverse').style.display=face==='back'?'block':'none';refill.style.transform=`translate(${mix(a.x,b.x,q)-48}px,${mix(a.y,b.y,q)-70-Math.sin(q*Math.PI)*20}px) rotate(${(1-q)*-12}deg) scaleX(${Math.max(.035,Math.abs(Math.cos(flip*Math.PI)))})`;refill.style.opacity='1';}}
   renderPiles(elapsed);
   if(reduced){hand.style.opacity='0';fingers.style.opacity='0';if(card)card.style.opacity='.8';for(const node of flying)node.style.opacity='0';}
   raf=requestAnimationFrame(render);
  };render();
 }
 let announcer=document.getElementById('splendor-action-announcer');if(!announcer){announcer=document.createElement('div');announcer.id='splendor-action-announcer';announcer.className='motion-sr-only';announcer.setAttribute('aria-live','polite');document.body.append(announcer);}announcer.textContent=(actor?.name??'玩家')+({take:'逐枚拿取宝石',double:'逐枚拿取同色宝石',buy:'归还宝石后购买发展牌',reserve:'拿黄金后翻面预留发展牌',reserveBlind:'拿黄金后盲预留发展牌',return:'退回宝石',noble:'获得贵族'}[event.kind]??'完成行动');
 timer=setTimeout(finish,remaining);return handle;
 }};}
