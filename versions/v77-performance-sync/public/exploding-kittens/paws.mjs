import{isDetailedDraw,isDetailedInsert}from"./draw-timing.mjs";
import {catDealTiming} from "../tabletop-presence-timing.mjs";
import {catArt,COLORS} from "./art.mjs";
import {CARDS,TYPES} from "./engine.mjs";
import {publicCardPose} from "./card-facing.mjs";
import {futureSchedule} from "./future.mjs";
import {observedDrawStop} from "./card-grip.mjs";
export function catPaw({held=false,mirror=false}={}){
 return `<svg class="cat-paw-art ${mirror?'mirror-paw':''}" viewBox="0 0 130 200" aria-hidden="true"><path d="M28 199 32 111Q14 88 26 63Q31 53 42 57Q43 39 56 38Q69 37 73 53Q86 40 97 50Q110 61 105 81Q117 91 108 108L94 127 104 199Z" fill="#dfa163" stroke="#a97248" stroke-width="2.5"/><path d="M29 145 48 151 29 161M99 143 81 152 101 164M29 182 47 186M101 183 86 189" stroke="#a96d3f" stroke-width="7" stroke-linecap="round" fill="none"/><g class="paw-beans"><ellipse cx="38" cy="73" rx="9" ry="12" fill="#e8b4a4"/><ellipse cx="59" cy="58" rx="9" ry="12" fill="#efbeaa"/><ellipse cx="88" cy="65" rx="9" ry="12" fill="#efbeaa"/><path d="M46 101Q40 85 53 80Q65 76 71 86Q85 78 91 92Q97 107 81 112L58 113Z" fill="#e9b1a1"/></g>${held?'<g class="paw-held-card"><rect x="32" y="15" width="65" height="91" rx="7" fill="#f8ebce"/><rect x="37" y="20" width="55" height="81" rx="4" fill="#315366"/><path d="M64 38 79 60 64 83 49 60Z" fill="none" stroke="#e7cd8d" stroke-width="2"/><text x="64" y="67" fill="#e7cd8d" text-anchor="middle" font-size="19">✦</text></g>':''}</svg>`;
}

const backURL=new URL('./deck-back.svg',import.meta.url).href;
const backArt='<img class="cat-back-image" src="'+backURL+'" alt="" draggable="false">';
const face=(card,actor,n)=>{const t=CARDS[card]?.type;return t?'<article class="table-play-card cat-travel-face" data-payload-index="'+n+'" style="--accent:'+COLORS[t]+'"><small>'+String(actor).replace(/[&<>"]/g,'')+'</small>'+catArt(t,false,card)+'<b>'+TYPES[t].name+'</b></article>':'<i class="cat-travel-back">✦</i>';};
export function catMotionHTML(v,myId,now=Date.now()){
 return '<div class="cat-action-layer cat-presence-layer" aria-hidden="true">'+(v.tableMotions??[]).filter(m=>m.endsAt>now).map(m=>{if(isDetailedInsert(m))return '<span class="cat-motion-anchor" data-new-insert="'+m.seq+'"></span>';if(isDetailedDraw(m)&&m.actor===myId)return '<span class="cat-motion-anchor" data-new-draw="'+m.seq+'" aria-hidden="true"></span>';
  const start='class="cat-cue cue-'+m.kind+'" data-motion="'+m.seq+'" data-start="'+m.startedAt+'" data-actor="'+m.actor+'" data-target="'+(m.target??'')+'" data-kind="'+m.kind+'" data-from="'+(m.drawFrom??'top')+'" data-draw-view="'+(m.kind==='draw'&&m.actor!==myId?'observer':'')+'" data-draw-v="'+(m.drawVersion??0)+'" data-bomb-v="'+(m.bombVersion??0)+'" style="--ms:'+m.duration+'ms;--delay:'+(m.startedAt-now)+'ms"';
  if(['seer','give','steal','swap','play','nope'].includes(m.kind)||(isDetailedDraw(m)))return ''; // Card flights use measured geometry.
  if(m.kind==='future'){
   if(now<m.startedAt)return '';
   const s=futureSchedule(m.count),pct=t=>(t/s.duration*100).toFixed(4)+'%',name='peek-'+m.seq+'-'+s.count;
   const own=m.actor===myId&&v.privateEvent?.kind==='future'&&v.privateEvent.seq===m.resultSeq,visible=own?v.privateEvent.cards:[];
   const travel=`@keyframes ${name}{0%,${pct(s.takeAt)}{left:var(--dx);top:var(--dy);opacity:0;transform:translate(-50%,-50%) rotate(-9deg)}${pct(s.takeAt+1)}{opacity:1}${pct(s.spreadAt)},${pct(s.returnAt)}{left:calc(var(--px) + var(--peek-offset));top:var(--py);opacity:1;transform:translate(-50%,-50%) rotate(0deg)}${pct(s.landedAt)}{left:var(--dx);top:var(--dy);opacity:0;transform:translate(-50%,-50%) rotate(-9deg)}100%{left:var(--dx);top:var(--dy);opacity:0}}`;
   const flips=Array.from({length:s.count},(_,i)=>`@keyframes ${name}-flip-${i}{0%,${pct(s.flipAt+i*s.flipStep)}{transform:rotateY(0deg)}${pct(s.flipAt+i*s.flipStep+s.flip)},${pct(s.returnAt)}{transform:rotateY(180deg)}${pct(s.returnAt+240)},100%{transform:rotateY(0deg)}}`).join('');
   return '<div '+start+'><style>'+travel+flips+'</style>'+Array.from({length:s.count},(_,i)=>'<div class="cat-peek-card" data-peek-index="'+i+'" style="animation-name:'+name+';--peek-offset:'+((i-(s.count-1)/2)*92)+'px"><small>第'+(i+1)+'张</small><div class="cat-peek-turn" style="'+(own?'animation-name:'+name+'-flip-'+i:'')+'"><i class="cat-peek-back">✦</i>'+(own&&visible[i]?'<div class="cat-peek-front">'+face(visible[i],'',i)+'</div>':'')+'</div></div>').join('')+'</div>';
  }
  if(m.kind==='deal'){const timing=catDealTiming(m);return '<div '+start+'>'+v.players.flatMap((p,seat)=>Array.from({length:m.cardsPerPlayer??8},(_,round)=>'<i class="cat-dealt-back" data-seat="'+p.id+'" style="--deal-delay:'+(m.startedAt+timing.lead+(round*v.players.length+seat)*timing.step-now)+'ms;--deal-flight:'+timing.flight+'ms">'+backArt+'</i>')).join('')+'<span class="cat-motion-caption">牌到手后，才进入手牌</span></div>';}
  if(m.kind==='shuffle'){
   if(now<m.startedAt)return '';
   const count=Math.max(0,Math.min(12,v.deckCount??12)),packet=Math.ceil(count/3),base=count-packet;
   const sheets=(n,offset)=>Array.from({length:n},(_,i)=>'<i class="cat-shuffle-sheet" data-shuffle-sheet="'+(offset+i)+'" style="--sheet:'+i+'"><span>✦</span></i>').join('');
   return '<div '+start+'><div class="cat-overhand-cards" data-shuffle-style="middle-to-top"><div class="cat-overhand-base">'+sheets(base,0)+'</div><div class="cat-overhand-packet">'+sheets(packet,base)+'</div></div><span class="cat-motion-caption">抽出一包 · 叠回顶部 · 归拢</span></div>';
  }
  if(['explode','defuse'].includes(m.kind)){
   if(now<m.startedAt)return ''; // No early bomb reveal, including reduced-motion mode.
   const safe=m.kind==='defuse';
   return '<div '+start+'><div class="cat-bomb-wash"></div><div class="cat-bomb-burst" data-bomb-actor="'+m.actor+'" data-bomb-beat="'+(now-m.startedAt<m.duration*.2?'onset':now-m.startedAt<m.duration*.6?'blast':'resolve')+'"><i class="cat-bomb-ring"></i><i class="cat-bomb-ring second"></i><div class="cat-bomb-flare"></div>'+Array.from({length:12},(_,i)=>'<i class="cat-bomb-ember" style="--ray:'+i*30+'deg;--reach:'+(76+i%3*15)+'px"></i>').join('')+'<div class="cat-bomb-icon">'+catArt('explode',false,m.seq)+'</div><span class="cat-bomb-outcome '+(safe?'saved':'out')+'">'+(safe?'<svg viewBox="0 0 48 52"><path d="M24 3 43 10V27Q39 43 24 49Q9 43 5 27V10Z"/><path d="m14 25 7 7 14-15"/></svg>':'<svg viewBox="0 0 48 52"><path d="m12 14 24 24M36 14 12 38"/></svg>')+'</span></div></div>';
  }
  const publicPlay=['play','nope'].includes(m.kind),payload=publicPlay?m.cards.map((c,n)=>face(c,v.players.find(p=>p.id===m.actor)?.name??'',n)).join(''):'<i class="cat-travel-back">✦</i>';
  return '<div '+start+'><div class="cat-presence-paw">'+catPaw()+'</div><div class="cat-transport-payload">'+payload+'</div><span class="cat-motion-caption">'+({play:'拿起 → 出牌 → 落桌',nope:'不许出！',draw:'',insert:'秘密放回牌堆'}[m.kind]??'')+'</span></div>';
 }).join('')+'</div>';
}
const geometry=new Map();
export function alignCatPresence(root,v,myId){
 if(!root?.querySelector||!root.getBoundingClientRect)return;
 const scene=root.querySelector('.cat-physical-scene');if(!scene)return;const box=(scene.querySelector('.cat-action-layer')??scene).getBoundingClientRect();
 const center=el=>{if(!el)return{x:box.width*.5,y:box.height*.85};const b=el.getBoundingClientRect();return{x:b.left-box.left+b.width/2,y:b.top-box.top+b.height/2};};
 const own=center(scene.querySelector('.cat-hand-fan')??scene.querySelector('.cat-own-hand-zone'));
 const hand=id=>id===myId?own:center(scene.querySelector('[data-seat-id="'+id+'"] .opponent-card-fan')??scene.querySelector('[data-seat-id="'+id+'"]'));
 const deck=center(scene.querySelector('#physical-deck')),pile=center(scene.querySelector('.current-turn-pile'));
 scene.querySelectorAll('[data-motion]').forEach(el=>{
  const seq=Number(el.dataset.motion),m=(v.tableMotions??[]).find(m=>m.seq===seq);if(!m)return;
  const key=m.startedAt+'-'+seq+'-'+myId+'-'+Math.round(box.width);let pos=geometry.get(key);
  if(!pos){
   const source=hand(m.actor),target=['play','nope'].includes(m.kind)?{...pile}:['draw','shuffle','insert','deal'].includes(m.kind)?deck:hand(m.target);
   if(['play','nope'].includes(m.kind)){
    const origin=scene.querySelector('[data-hand-card="'+m.cards[0]+'"]');if(m.actor===myId&&origin)Object.assign(source,center(origin));
    const e=(v.publicPlays??[]).find(e=>e.cards.includes(m.cards[0]));
    if(e){const pose=publicCardPose(e,0,v.players,myId);target.x+=pose.x;target.y+=pose.y;}
   }
   pos={source,target,deck};geometry.set(key,pos);if(geometry.size>250)geometry.delete(geometry.keys().next().value);
  }
  for(const [k,value]of Object.entries({sx:pos.source.x,sy:pos.source.y,tx:pos.target.x,ty:pos.target.y,dx:deck.x,dy:deck.y,px:box.width*.56,py:box.height*.48}))el.style.setProperty('--'+k,value+'px');
  if(m.kind==='shuffle'){const pile=scene.querySelector('#physical-deck');if(pile){el.style.setProperty('--shuffle-w',pile.offsetWidth+'px');el.style.setProperty('--shuffle-h',pile.offsetHeight+'px');}}
  el.style.setProperty('--land-angle',(pos.target.angle??0)+'deg');
  const play=(v.publicPlays??[]).find(e=>e.cards?.includes(m.cards?.[0]));
  if(play){const first=publicCardPose(play,0,v.players,myId);el.querySelectorAll('[data-payload-index]').forEach(card=>{const pose=publicCardPose(play,Number(card.dataset.payloadIndex),v.players,myId);card.style.setProperty('--face-x',(pose.x-first.x)+'px');card.style.setProperty('--face-y',(pose.y-first.y)+'px');card.style.setProperty('--face-angle',pose.angle+'deg');});}
  if(['defuse','explode'].includes(m.kind)){
   const avatar=center(scene.querySelector('[data-seat-id="'+m.actor+'"] .physical-cat-avatar'));
   const observed=m.actor!==myId&&(v.tableMotions??[]).find(draw=>
    isDetailedDraw(draw)&&draw.actor===m.actor&&draw.drawOutcome==='bomb'&&draw.endsAt===m.startedAt
   );
   const point=m.bombVersion===22&&m.actor===myId?{x:box.width*.5,y:box.height*.53}:avatar;
   const burst=observed?observedDrawStop(deck,avatar,observed.drawFrom,{x:box.left,y:box.top}):{
    x:Math.max(95,Math.min(box.width-95,point.x)),
    y:Math.max(130,Math.min(box.height-140,point.y))
   };
   el.style.setProperty('--bomb-x',burst.x+'px');
   el.style.setProperty('--bomb-y',burst.y+'px');
  }
  el.querySelectorAll('[data-seat]').forEach(card=>{const p=hand(card.dataset.seat);card.style.setProperty('--ex',p.x+'px');card.style.setProperty('--ey',p.y+'px');});
 });
}
