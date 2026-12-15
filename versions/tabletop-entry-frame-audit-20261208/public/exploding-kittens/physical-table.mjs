import {targetChoices} from "./hand-interaction.mjs";
import {catMotionHTML} from "./paws.mjs";
import {publicCardPose} from "./card-facing.mjs";
import * as G from "./engine.mjs";
import {catArt,COLORS} from "./art.mjs";
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const type=c=>G.CARDS[c]?.type;
const art=(t,card)=>catArt(t,false,card??0);
const color=t=>COLORS[t]??'#5b9890';
const white=t=>['taco','melon','potato','rainbow','beard'].includes(t);
export function pickHand(v,id,current,card){
 const hand=G.player(v,id).hand,t=type(card);if(!hand.includes(card))return null;
 if(v.pending?.kind==='give'&&v.pending.id===id)return{cards:[card],confirm:current?.cards?.[0]===card};
 const same=hand.filter(c=>type(c)===t);
 if(current?.cards?.includes(card))return {...current,confirm:true};
 if(current?.cards?.length===1&&type(current.cards[0])===t)return{cards:[current.cards[0],card],confirm:false};
 return{cards:white(t)&&same.length>=2?[card,...same.filter(c=>c!==card).slice(0,1)]:[card],confirm:false};
}
export function fanHandHTML(v,id,pick,reactionCards=null){
 const actual=G.player(v,id).hand??[],d=v.transferPresentation??v.drawPresentation,ghost=d?.actor===id&&d.stage==='insert'&&d.outcome==='card'&&d.card&&!actual.includes(d.card),raw=ghost?[...actual,d.card]:actual,order=Object.keys(G.TYPES),hand=[...raw].sort((a,b)=>order.indexOf(type(a))-order.indexOf(type(b))),chosen=pick?.cards??[],t=type(chosen[0]),info=G.TYPES[t],pair=chosen.length===2;
 const counters=hand.filter(card=>reactionCards?.has(card));
 return `<div class="cat-hand-fan" style="--hand-count:${Math.max(1,hand.length)}" aria-label="我的扇形手牌 · 仅你可见">${hand.map((card,i)=>{
  const t=type(card),relative=i-(hand.length-1)/2,selected=chosen.includes(card),paired=pair&&selected;
  const counter=reactionCards?.has(card),dimmed=reactionCards!==null&&!counter;
  const reactionAttr=counter?`data-nope="${card}"`:dimmed?'disabled':'';
  const interaction=counter?'点击反制':dimmed?'反制期间不可出牌':selected?'已抽出，再点出牌':'单击出牌';
  const counterPosition=counter?'--counter-index:'+(counters.indexOf(card)-(counters.length-1)/2)+';':'';
  const help=counter||dimmed?interaction:interaction+'；Shift＋单击可作为同名对子。';
  return `<button type="button" class="fan-card ${selected?'is-selected':''} ${paired?'is-pair pair-'+chosen.indexOf(card):''} ${counter?'can-counter':dimmed?'counter-unavailable':''}" data-hand-card="${card}" ${reactionAttr} ${ghost&&card===d.card?(v.transferPresentation?'data-transfer-slot="true"':'data-draw-slot="true"')+' aria-hidden="true" tabindex="-1"':''} aria-label="${G.TYPES[t].name}，${interaction}" aria-pressed="${selected}" title="${esc(G.TYPES[t].name+'：'+G.TYPES[t].help+' · '+help)}" style="${counterPosition}--fan-index:${relative};--fan-max:${Math.min(28,480/Math.max(1,hand.length-1))}px;--hand-count:${hand.length};--fan-angle:${relative*Math.min(5,44/Math.max(1,hand.length-1))}deg;--fan-y:${Math.abs(relative)*Math.min(3,18/Math.max(1,hand.length/2))}px;--accent:${color(t)};--fan-z:${i+1}"><span class="fan-corner">${G.TYPES[t].name}</span>${art(t,card)}<b>${G.TYPES[t].name}</b><small>${t==='defuse'?'自动保命':t==='nope'?'反制':white(t)?'同名组合':t==='swap'?'交换整手':'技能牌'}</small></button>`;
 }).join('')}</div>${info?`<section class="hand-inspector" role="status"><div>${pair?'<span class="pair-peek">2张同名牌</span>':''}<h3>${pair?'对子 · 顺手牵羊':info.name}</h3><p>${pair?'不发动单牌原技能。出牌并通过反制后，选择对手的一张暗牌盲抽。':info.help}</p><b>${pair?'点击高亮头像选择对手，或点击另一张手牌取消。':white(t)?'只有1张，不能单独打出。再点其他牌可收回。':t==='defuse'?'抽到炸弹时自动使用，无需主动打出。':'再点这张牌即可出牌；其他牌保持原来的叠放层级。'}</b></div><button type="button" id="fold-hand-choice">收回</button></section>`:''}`;
}
export function physicalSceneHTML(v,id,fresh=[],fx=null,{hand='',controls='',threat=null,blocked=false,selection=null,now=Date.now(),result='',deadline=null,effect=null}={}){
 const choices=targetChoices(v,id,selection),selecting=!!selection&&choices.length>0,selectable=new Set(choices.map(p=>p.id));
 const targetLabel=selection?.mode==='play'?(type(selection.card)==='swap'?'交换整手牌':type(selection.card)==='redirect'?'甩锅 · 选择承受攻击的玩家':'索取一张牌'):selection?.mode==='pair'?'顺手牵羊':'三张点名索取';
 const targetPrompt=selecting?`<section class="cat-target-prompt" role="status" aria-label="选择对象"><b>${targetLabel}</b><span>点一个高亮头像${selection?.mode==='play'&&type(selection.card)==='favor'?' · 对方选择给你的牌':''}</span>${selection?.mode==='triple'?`<label>索取牌名 <select id="ask-type">${G.cardTypes(v).filter(t=>t!=='explode').map(t=>[t,G.TYPES[t]]).map(([t,x])=>`<option value="${t}" ${t==='defuse'?'selected':''}>${x.name}</option>`).join('')}</select></label>`:''}<button type="button" id="cancel-choice" aria-label="取消选择">取消</button><small>点其他手牌：取消选人，仅抽出新牌，再点一次出牌。</small></section>`:'';
 const mine=v.players.findIndex(p=>p.id===id),count=v.players.length,busy=now<(v.motionUntil??0),finished=v.phase==='finished'&&!busy,winners=new Set(finished?v.winners:[]),canDraw=G.legalActions(v,id).some(a=>a.type==='draw')&&!busy&&!blocked,drawLabel='摸1张牌';
 const plays=(v.publicPlays??[]).filter(e=>e.turn===v.turnCount),freshSeq=new Set(fresh.map(e=>e.seq)),cards=plays.flatMap(e=>e.cards.map((card,n)=>({e,card,n})));
 const paper=({e,card,n})=>{const pose=publicCardPose(e,n,v.players,id),t=type(card);return `<article class="table-play-card" style="--drop-x:${pose.x}px;--drop-y:${pose.y}px;--drop-angle:${pose.angle}deg;--accent:${color(t)};--card-z:${e.seq*3+n}" aria-label="${esc(G.player(v,e.actor).name)}打出${G.TYPES[t].name}"><small>${esc(G.player(v,e.actor).name)}</small>${art(t,card)}<b>${G.TYPES[t].name}</b></article>`;};
 const reaction=v.pending?.kind==='reaction'?v.pending:null;
 const clock=reaction
  ? deadline&&{deadline,duration:G.REACTION_MS}
  : v.turnClock;
 const excluded=new Set(reaction?[reaction.lastResponder??reaction.actor,...(reaction.skipped??[])]:[]);
 const remaining=clock?Math.max(0,clock.deadline-Math.max(now,clock.startedAt??now)):0;
 const fraction=clock?Math.min(1,remaining/clock.duration):0;
 const seconds=Math.ceil(remaining/1000);
 const avatarTimer=clock&&!busy&&remaining>0
  ? `<span class="cat-avatar-countdown ${fraction<=.25?'is-urgent':''}" data-cat-countdown data-deadline="${clock.deadline}" data-duration="${clock.duration}" style="--cat-clock-sweep:${fraction*360}deg"><span class="cat-seat-clock" role="timer" aria-label="剩余 ${seconds} 秒">${seconds}</span></span>`
  : '';
 return `<section class="cat-physical-scene cinematic-cat-table ${v.pending?.kind==='give'&&v.pending.id===id&&!busy?'cat-picking-gift':''} ${busy?'cat-motion-busy':''} ${finished?'cat-game-finished':''} ${selecting?'cat-selecting-target':''}" aria-label="猫咪围坐牌桌"><div class="cat-felt-rim"><svg class="cat-mat-decoration" viewBox="0 0 600 440" preserveAspectRatio="none" aria-hidden="true"><path class="mat-ear" d="M58 85Q10 8 40 12L132 49M468 49 560 12Q590 8 542 85"/><path class="mat-ear-inner" d="M62 67 43 29 103 50M497 50 557 29 538 67"/><path class="mat-whiskers" d="m29 170 35 9m-37 13 35-2m511-20-35 9m37 13-35-2"/><g class="mat-paw" transform="translate(300 114)"><ellipse cx="0" cy="11" rx="22" ry="17"/><ellipse cx="-25" cy="-7" rx="9" ry="12" transform="rotate(-30 -25 -7)"/><ellipse cx="-9" cy="-22" rx="9" ry="12"/><ellipse cx="12" cy="-22" rx="9" ry="12"/><ellipse cx="29" cy="-6" rx="9" ry="12" transform="rotate(30 29 -6)"/></g><g class="mat-yarn" transform="translate(447 310)"><circle r="24"/><path d="M-20-13q28 3 33 33M-6-23q-16 29 18 44M-23 4q28-17 44-9M-19 15q20-12 41-3M19 17q34 37 51 10"/></g></svg><div class="cat-felt-inside"><div class="cat-draw-station">
 <button type="button" id="physical-deck" class="physical-draw-pile" aria-label="点击牌堆摸1张" ${canDraw?'':'disabled'}><b>${v.deckCount}</b></button>
 <button id="draw" class="cat-table-draw-button" aria-label="${busy?'动作进行中':drawLabel}" ${canDraw?'':'disabled'}>${busy?'…':canDraw?drawLabel:'等待行动'}</button><div class="cat-draw-debt">本次还需摸 <b>${v.turnsDue}</b> 张</div><div class="cat-decision-clock"><span id="cat-action-clock">${busy?'…':reaction?'':clock?seconds+'秒':'等待行动'}</span></div>
 </div><div class="current-turn-pile" aria-label="当前回合出牌">${cards.length?cards.map(paper).join(''):''}</div>
 <div class="physical-risk"><span class="cat-table-stat cat-turn-direction" aria-label="行动方向：${v.direction===-1?'逆时针':'顺时针'}" title="行动方向">${v.direction===-1?'↺':'↻'}</span><span class="cat-table-stat" aria-label="牌堆剩余${v.bombsInDeck}张炸弹" title="牌堆剩余炸弹"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8" cy="12" r="5.5"/><path d="M11 8q4-2 3-5m0 0 1-2m-1 2 3 1"/></svg><b>${v.bombsInDeck}</b></span><span class="cat-table-stat" aria-label="第${v.turnCount+1}次行动" title="行动轮次"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h7m3 0h4M3 10h4m3 0h7M3 15h9m3 0h2"/></svg><b>${v.turnCount+1}</b></span></div><button id="show-discard" class="physical-discard-button" type="button">完整弃牌 ${v.discard.length}张 ↗</button>${result}</div></div>
 ${selecting?'<button type="button" class="cat-target-shade" id="cancel-target-backdrop" aria-label="取消头像选择"></button>':''}${targetPrompt}
 ${v.players.map((p,i)=>{const rel=(i-mine+count)%count,a=Math.PI/2+2*Math.PI*rel/count,x=50+43*Math.cos(a),y=48+42*Math.sin(a),backs=Math.min(10,p.handCount),timed=reaction?p.alive&&!excluded.has(p.id):clock?.id===p.id,role=p.id===effect?.actor?'source':p.id===effect?.target?'target':null;return `<article data-seat-id="${p.id}"${role?` data-effect-role="${role}"`:''} class="physical-cat-seat ${p.id===id?'own-seat':''} ${timed&&!busy&&!reaction?'active':''} ${!p.alive?'eliminated':''} ${winners.has(p.id)?'is-game-winner':''} ${selectable.has(p.id)?'is-targetable':''}" style="left:${x}%;top:${y}%"><${selectable.has(p.id)?'button type="button" data-target="'+p.id+'" aria-label="选择'+esc(p.name)+'的头像" title="'+esc(targetLabel+'：'+p.name)+'"':'div'} class="physical-cat-avatar">${art(['taco','melon','potato','rainbow','beard'][i%5])}${timed?avatarTimer:''}</${selectable.has(p.id)?'button':'div'}><b>${esc(p.name)}${p.id===id?' · 你':''}</b><small>${winners.has(p.id)?'♛ 本局赢家':p.alive?p.handCount+'张手牌':'已出局'}</small>${p.id!==id&&p.alive?`<div class="opponent-card-fan" aria-label="${esc(p.name)}的${p.handCount}张暗牌">${Array.from({length:backs},(_,n)=>`<i style="--back-angle:${(n-(backs-1)/2)*8}deg;--back-x:${(n-(backs-1)/2)*8}px">✦</i>`).join('')}</div>`:''}</article>`;}).join('')}
 ${threat?`<div class="cat-negative-flash" data-threat-seq="${threat.seq}" style="--threat-delay:${-threat.elapsed}ms"></div>`:''}${controls?`<div class="cat-table-choices">${controls}</div>`:''}<div class="cat-own-hand-zone">${hand}</div>${catMotionHTML(v,id,now)}</section>`;
}
export function blindTakeHTML(v,id){const q=v.pending;if(q?.kind!=='steal'||q.id!==id)return'';return `<section class="blind-take-panel" role="dialog" aria-modal="true" aria-label="盲抽对方手牌"><span class="eyebrow">顺手牵羊 · 只看牌背</span><h2>从${esc(G.player(v,q.target).name)}的手中，抽一张。</h2><p>点一张暗牌拿走。</p><span class="blind-take-clock" id="blind-take-clock"></span><div class="blind-take-fan">${Array.from({length:q.count},(_,i)=>`<button type="button" data-take-position="${i}" aria-label="抽取第${i+1}张暗牌" style="--take-angle:${(i-(q.count-1)/2)*Math.min(5,42/Math.max(1,q.count-1))}deg;--take-x:${(i-(q.count-1)/2)*Math.min(44,550/Math.max(1,q.count-1))}px"><small>第${i+1}张</small></button>`).join('')}</div></section>`;}
