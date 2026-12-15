export {handIntent} from "./hand-interaction.mjs";
import {catPresenceView} from "./presence.mjs";
import * as G from "./engine.mjs";
import {catArt,COLORS} from "./art.mjs";
import {fanHandHTML,physicalSceneHTML,blindTakeHTML} from "./physical-table.mjs";
export {pickHand} from "./physical-table.mjs";
export const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const type=id=>G.CARDS[id].type;
// Observe public outcomes only, never peek at a deck or another player's hand.
export function bombFeedback(previous,next,myId='p0'){
 const v=next.deck?G.viewFor(next,myId):next,old=previous?(previous.deck?G.viewFor(previous,myId):previous):null;
 if(old&&v.eventSeq<=old.eventSeq)return null;
 const events=v.log.filter(e=>e.seq>(old?.eventSeq??v.eventSeq));
 const event=events.filter(e=>['defuse','explode'].includes(e.kind)&&e.text.includes('抽到炸弹')).at(-1);
 const pending=v.pending?.kind==='insert'?v.pending:null;
 if(!event&&!(!old&&pending))return null;
 const who=event?event.text.slice(0,event.text.lastIndexOf('抽到炸弹')):G.player(v,pending.id).name,kind=event?.kind==='explode'?'exploded':'defused';
 const candidates=v.players.filter(p=>p.name===who),eliminated=old?candidates.find(p=>!p.alive&&old.players.find(q=>q.id===p.id)?.alive):null;
 const seat=kind==='defused'&&pending&&G.player(v,pending.id)?.name===who?G.player(v,pending.id):eliminated||(candidates.length===1?candidates[0]:null),own=seat?.id===myId;
 return {kind,seq:event?.seq??v.eventSeq,who,own,title:(own?'你':who)+'抽到了炸弹！',detail:kind==='defused'?(pending?.id===myId?'已自动使用1张拆弹。安全了，请秘密选择放回位置。':'已使用拆弹，正在或已经秘密放回。'):(own?'没有拆弹保护，你已出局。可以继续观战。':'没有拆弹保护，已出局。')};
}
export function bombHTML(notice,fresh=false){
 if(!notice)return '';
 return `<section class="bomb-event bomb-compact ${notice.kind} ${fresh?'bomb-fresh':''}" role="alert" aria-label="最近一次炸弹事件：${esc(notice.title)}${notice.kind==='defused'?'拆弹成功':'已出局'}" data-bomb-seq="${notice.seq}"><span class="bomb-mini-icon" aria-hidden="true">${catArt('explode')}</span><strong>${esc(notice.who)} · 抽到炸弹</strong><b class="bomb-mini-outcome">${notice.kind==='defused'?'✓ 拆弹成功':'× 已出局'}</b></section>`;
}
export function cardHTML(t,cards,{play=false,give=false,react=false,combo=false,fresh=false}={}){
 const info=G.TYPES[t],n=cards.length,category=t==='defuse'?'保命':t==='nope'?'反制':info.count===4&&['taco','melon','potato','rainbow','beard'].includes(t)?'组合':'行动';
 const actionable=['bottom','skip','attack','redirect','favor','swap','shuffle','future','seer','reverse'].includes(t),texts={bottom:'从底部抽1张',redirect:'选择甩锅对象',attack:'攻击下家',skip:'跳过1次',favor:'选择索要对象',swap:'交换整手牌',shuffle:'洗牌',future:'查看未来3张',seer:'查看下一张炸弹',reverse:'转向并结束1次行动'};
 return `<article class="kitten-card ${n>=2?'has-stack':''} ${n>=3?'stack-three':''} ${give?'giving':''} ${fresh?'newly-received':''}" data-type="${t}" style="--accent:${COLORS[t]}">${n>=2?'<span class="stack-sheet sheet-second" aria-hidden="true"></span>':''}${n>=3?'<span class="stack-sheet sheet-third" aria-hidden="true"></span>':''}<div class="kitten-card-face"><div class="card-heading"><small>${category}</small><span aria-label="同名${n}张">×${n}</span></div><h3>${info.name}</h3>${catArt(t,false,cards[0])}<p>${info.help}</p><div class="card-buttons">${give?`<button data-give="${cards[0]}" class="${t==='defuse'?'danger':''}">${t==='defuse'?'交出这张拆弹':'给出这张牌'}</button>`:t==='nope'?`<button data-nope="${cards[0]}" ${react?'':'disabled'}>${react?'反制当前效果':'反制窗口才可使用'}</button>`:actionable?`<button data-play-card="${cards[0]}" ${play?'':'disabled'}>${texts[t]}</button>`:`<span class="passive-card">${t==='defuse'?'遇到炸弹自动救命':n>=2?'下方可使用组合':'凑同名牌，可发动组合'}</span>`}${combo&&n>=2?`<div class="combo-buttons"><button data-combo="${t}:2" ${play?'':'disabled'}>对子 · 随机偷</button>${n>=3?`<button data-combo="${t}:3" ${play?'':'disabled'}>三张 · 点名要</button>`:''}</div>`:''}</div></div></article>`;
}
function choiceHTML(v,id){
 const q=v.pending;
 if(q?.kind==='insert'&&q.id===id)return `<section class="choice-panel insert-panel" aria-label="秘密放回炸弹"><b>拆弹成功 · 秘密放回</b><div class="insert-quick"><label for="bomb-position">顶部第 <strong id="position-label">1</strong> 张</label><input id="bomb-position" type="number" min="1" max="${v.deckCount+1}" value="1" step="1" aria-label="放回第几张（1为顶部）"><button id="confirm-position" class="primary">放回</button><button data-insert="${v.deckCount}">最底部</button><button data-insert="random">随机</button></div></section>`;
 if(q?.kind==='give'&&q.id===id)return `<section class="give-message"><strong>选一张手牌交给${esc(G.player(v,q.to).name)}</strong></section>`;
 return '';
}
export function activityHTML(v,id){
 const e=v.publicPlays?.at(-1),q=v.pending,active=v.players[v.active];
 const name=who=>{const p=G.player(v,who);return ` <b class="cat-player-name ${who===id&&e?.target===id&&e.actor!==id?'own-negative-name':''}">${esc(p?.name??'玩家')}</b> `;};
 if(!e)return `${name(active.id)}的回合`;
 const label=({pair:'顺手牵羊',triple:'三张点名'}[e.kind])??G.TYPES[type(e.cards[0])]?.name??'卡牌';
 return name(e.actor)+(e.target?'对'+name(e.target):'')+'打出了'+esc(label);
}
function targetedEffect(v){
 const q=v.pending;
 if(q?.kind==='give')return {actor:q.to,target:q.id,label:G.TYPES.favor.name};
 if(q?.kind==='steal')return {actor:q.id,target:q.target,label:'顺手牵羊'};
 if(q?.kind!=='reaction')return null;
 const effect=q.effect;
 const target=effect.kind==='attack'?v.players[G.nextIndex(v)].id
  :['favor','pair','triple','swap','redirect'].includes(effect.kind)?effect.target:null;
 if(!target)return null;
 return {actor:effect.actor,target,label:({pair:'顺手牵羊',triple:'三张点名'}[effect.kind])??G.TYPES[effect.kind].name};
}
function targetedEffectHTML(v,id,effect){
 const name=seat=>seat===id?'你':esc(G.player(v,seat).name);
 const {nopeCount}=v.pending;
 return `<p class="cat-effect-context" role="status"><b class="cat-effect-source">${name(effect.actor)}</b> 对 <b class="cat-effect-target">${name(effect.target)}</b> 使用 <strong>「${effect.label}」</strong>${nopeCount?` <span class="cat-effect-status">${nopeCount%2?'已反制':'反制被抵消'}</span>`:''}</p>`;
}
export function renderTable(v,{myId='p0',selection=null,deadline=null,fx=null,online=false,bomb=null,bombFresh=false,handPick=null,freshPlays=[],now=Date.now()}={}){
 v=catPresenceView(v,myId,now);
 const p=G.player(v,myId),q=v.pending,groups={};for(const c of p.hand??[])(groups[type(c)]??=[]).push(c);
 const busy=now<(v.motionUntil??0),actions=G.legalActions(v,myId),canDraw=actions.some(a=>a.type==='draw')&&!busy,give=q?.kind==='give'&&q.id===myId;
 const reactionOpen=q?.kind==='reaction'&&!busy;
 const reactionCards=reactionOpen?new Set(actions.filter(a=>a.type==='nope'&&(!deadline||now<deadline)).map(a=>a.card)):null;
 const canSkip=reactionOpen&&(!deadline||now<deadline)&&actions.some(a=>a.type==='pass');
 const effect=busy?null:targetedEffect(v);
 const e=v.publicPlays?.at(-1),adverse=e?.target===myId&&e.actor!==myId&&['attack','redirect','favor','swap','pair','triple','nope'].includes(e.kind);
 const cue=adverse?v.tableMotions?.findLast(m=>['play','nope'].includes(m.kind)&&m.cards?.includes(e.cards[0])):null;
 const elapsed=cue?now-(cue.startedAt+cue.duration*.76):Infinity,threat=elapsed>=0&&elapsed<900?{seq:e.seq,elapsed}:null;

 const handTitle=canSkip
  ? '<button type="button" id="pass-reaction" class="cat-pass-reaction" aria-label="跳过反制窗口">跳过</button>'
  : `<h2>${give?'选择给出的牌':'你的手牌'} <span>${p.handCount}张</span></h2>`;
 const hand=`<section class="hand-section ${v.presenceMasked?'hand-concealed':''}"><div class="section-title${canSkip||effect?' cat-reaction-heading':''}">${effect?targetedEffectHTML(v,myId,effect):''}${handTitle}</div>${fanHandHTML(v,myId,reactionOpen?null:handPick,reactionCards)}</section>`;
 const seer=(v.tableMotions??[]).findLast(m=>m.kind==='seer'&&m.actor===myId&&now>=m.startedAt&&now<m.endsAt&&v.privateEvent?.kind==='seer'&&m.resultSeq===v.privateEvent.seq);
 const controls=seer?`<aside class="cat-seer-panel" role="status" aria-label="先知结果，仅你可见" style="--seer-delay:${seer.startedAt-now}ms">${catArt('seer')}<div><small>先知 · 仅你可见</small><strong>${v.privateEvent.position==null?'牌堆中暂无炸弹':'下一张炸弹在顶部第 <b>'+v.privateEvent.position+'</b> 张'}</strong></div></aside>`:busy?'':choiceHTML(v,myId);
 const result=v.phase==='finished'&&!busy?`<section class="cat-table-result" role="status" aria-label="本局结果"><span class="cat-winner-crown" aria-hidden="true">♛</span><h2><b>${esc(G.player(v,v.winners[0]).name)}</b> 赢得本局</h2>${online?'':'<button id="play-again" class="primary">回到开局</button>'}</section>`:'';
 const log=v.log.at(-1);
 return `<section class="game-title"><h1>拆弹猫</h1><span>${v.players.filter(x=>x.alive).length}位存活</span></section>
 ${physicalSceneHTML(v,myId,freshPlays,fx,{hand,controls,threat,blocked:!!selection,selection,now,result,deadline,effect})}${busy?'':blindTakeHTML(v,myId)}
 ${reactionOpen?'':`<details class="legacy-card-controls"><summary>更多操作 / 三张点名</summary><div class="kitten-hand">${Object.entries(groups).map(([t,cards])=>cardHTML(t,cards,{play:canDraw,give:give&&!busy,combo:true})).join('')}</div></details>`}<details class="kitten-log"><summary>行动记录</summary><div>${[...v.log].reverse().map(x=>`<p><span>#${x.seq}</span>${esc(x.text)}</p>`).join('')}</div></details>`;
}

