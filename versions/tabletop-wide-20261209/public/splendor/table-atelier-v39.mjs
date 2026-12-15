import {noblePortrait} from "./noble-art-atelier-v39.mjs";
import {gem,stoneArt,ownedChip,discountBadge,seatStones,gemsMissing as remaining,cardStockHint} from "./tokens.mjs?v=home-kittens-effects-v23-20261117";
import {bankHTML} from "./bank.mjs?v=home-kittens-effects-v23-20261117";
import {handHTML} from "./guild.mjs?v=home-kittens-effects-v23-20261117";
export {gem,handHTML,ownedChip,discountBadge};
import {developmentArt} from "./art-atelier-v39.mjs";
import * as G from "./engine.mjs?v=home-kittens-effects-v23-20261117";
export const VERSION='atelier-1.2';

// Presentation only: costs and forecasts never change the engine or the saved game.
const HUMAN='p0';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const costs=t=>G.COLORS.filter(c=>t[c]>0).map(c=>gem(c,t[c],true)).join('')||'<span class="free-label">无需宝石</span>';
const me=(s,id=HUMAN)=>G.player(s,id);
const own=(s,id=HUMAN)=>s.phase==='playing'&&G.actorId(s)===id&&!s.pending;
const visible=(s,id)=>s.decks?G.viewFor(s,id):s;
const deckCount=(s,t)=>s.decks?.[t]?.length??s.deckCounts?.[t]??0;

function tableBanner(s,ui,current){
  const pending=s.pending?.id===ui.myId?s.pending:null, receipt=ui.receipt, event=ui.event;
  const heading=ui.motionBusy
    ? ui.actionName
    : s.phase==='finished'?'本局已结算'
    : pending?pending.kind==='return'?'轮到你退回宝石':'轮到你选择贵族'
    : own(s,ui.myId)?'轮到你了':(current?.name??'玩家')+'的回合';
  const note=ui.motionBusy&&!ui.revealed?(current?.name??'玩家')+'正在行动'
    : receipt?receipt.name+' · '+(receipt.details.join(' · ')||'已完成行动')
    : '';
  return `<section class="atelier-banner ${s.finalRound?'last-round':''}" aria-label="回合进度">
    <div class="atelier-round"><b>第 ${s.round} 轮</b><span>${s.phase==='finished'?'已结束':s.finalRound?'末轮 · 补齐本轮':'声望目标 15'}</span></div>
    <div class="atelier-turn" role="status" aria-live="polite"><strong>${esc(heading)}</strong>
    ${note?`<span class="${receipt?.visit?'atelier-visit':''}">${esc(note)}</span>`:''}</div>
    <div class="atelier-controls">
      ${ui.motionBusy&&!ui.revealed&&event?'<button id="skip-atelier">略过本次</button>':''}
      <button id="atelier-sound-setting" aria-pressed="${ui.sound}">音效${ui.sound?'开':'关'}</button>
    </div>
  </section>`;
}

function seatHTML(x,index,activeId,viewer){
  const active=activeId===x.id, self=x.id===viewer;
  return `<article class="opponent atelier-seat ${active?'active':''} ${self?'self-seat':''}" data-seat="${x.id}" ${active?'aria-current="step"':''} data-turn-order="${index+1}">
    <div class="opponent-heading"><i class="table-seat-order" aria-label="第 ${index+1} 顺位">${index+1}</i>
      <span><b>${esc(x.name)}${self?'<em class="self-seat-label">你</em>':''}</b><small>${active?'当前行动':x.cards.length+' 发展牌 · '+x.reserved.length+' 预留'}</small></span>
      <strong>${x.score}<small> 分</small></strong></div>
    <div class="atelier-score-track" aria-hidden="true"><i style="width:${Math.min(100,x.score/15*100)}%"></i></div>
    <div class="atelier-seat-wallet" role="group" aria-label="持有宝石">${seatStones(x.tokens)}</div>
    <div class="atelier-seat-assets"><span>折扣</span>${G.COLORS.map(c=>discountBadge(c,x.bonuses[c])).join('')}
    <button data-inventory="${x.id}" class="text-button" aria-label="查看 ${esc(x.name)} 的商会">商会 ↗</button></div>
  </article>`;
}

export function cardCosts(card,net,originalOnly=false){
  return G.COLORS.filter(c=>card.cost[c]>0).map(c=>{
    const original=card.cost[c],actual=net[c],discounted=!originalOnly&&actual<original;
    const label=G.LABELS[c]+'，原价'+original+(discounted?'，折扣'+(original-actual)+'，实付'+actual:'');
    return `<span class="price-item ${discounted?'discounted':''}" data-price-color="${c}" role="img" aria-label="${label}" title="${label}"><span class="gem carved-gem small" data-color="${c}" aria-hidden="true">${stoneArt(c)}${discounted?`<s class="price-original">${original}</s>`:`<span class="price-original">${original}</span>`}</span>${discounted?`<span class="price-actual"><small>实付</small><b>${actual}</b></span>`:''}</span>`;
  }).join('')||'<span class="free-label">原价免费</span>';
}

export function cardHTML(s,id,ui={},options={}){
  const {enabled=true,reserved=false,inspect=false}=options,c=G.CARDS[id],p=me(s,ui.myId),net=G.netCost(p,c),afford=G.canBuy(p,c),chosen=ui.selected?.card===id;
  const originalOnly=inspect||ui.showOriginal,gap=remaining(p,c,net),priceLabel=G.COLORS.filter(k=>c.cost[k]>0).map(k=>G.LABELS[k]+'原价'+c.cost[k]+(!originalOnly&&net[k]<c.cost[k]?'，实付'+net[k]:'')).join('；');
  return `<button class="dev-card ${chosen?'selected':''} ${ui.plan===id?'pinned-card':''} ${ui.flash?.dealt?.includes(id)?'just-dealt':''} ${!inspect&&afford?'can-buy':''} ${!inspect&&ui.highlightBuyable&&!afford?'deemphasized':''}" data-color="${c.color}" ${inspect?`data-inspect="${id}"`:`data-card="${id}"`} aria-pressed="${chosen}" aria-label="${G.LABELS[c.color]}发展牌，${c.points}声望，${id}，${priceLabel||'原价免费'}，${inspect?'公开信息展示，此处不能购买':afford?'当前可购买':'还缺'+gap+'枚宝石'}" ${enabled?'':'disabled'}>
    <span class="card-top"><span class="prestige">${c.points}<small>分</small></span><span class="card-bonus">${gem(c.color,'+1')}<small>永久折扣</small></span></span>
    <span class="card-art" aria-hidden="true">${developmentArt(c)}<span>${['','矿场','商路','珠宝行会'][c.tier]}</span></span>
    <span class="costs card-prices" aria-label="${priceLabel}">${cardCosts(c,net,originalOnly)}</span>
    <span class="card-bottom"><small data-card-stock-hint>${inspect?'第'+c.tier+'层':cardStockHint(p,c,{net})}${reserved?' · 已预留':''}</small><span aria-hidden="true">${afford&&!inspect?'✓':'↗'}</span></span>
  </button>`;
}

export function nobleHTML(s,id,choice=false,viewer=HUMAN){
  const n=G.NOBLES[id],b=G.bonuses(me(s,viewer)),colors=G.COLORS.filter(c=>n.need[c]>0),gap=colors.reduce((sum,c)=>sum+Math.max(0,n.need[c]-b[c]),0),have=colors.reduce((sum,c)=>sum+Math.min(n.need[c],b[c]),0),all=colors.reduce((sum,c)=>sum+n.need[c],0);
  return `<${choice?'button':'article'} class="noble ${gap===0?'eligible':''}" ${choice?`data-noble="${id}"`:`data-noble-display="${id}"`} aria-label="${n.name}，3分，还差${gap}张永久折扣"><div class="noble-heading"><svg class="noble-seal" viewBox="0 0 30 34" aria-hidden="true"><path d="M4 6 8 12 15 3 22 12 26 6 24 22 15 31 6 22Z" fill="#c3a363" opacity=".3"/><path d="M7 16h16M10 21h10M15 8v17" stroke="#a17d3e" stroke-width="1.5"/></svg><strong>${n.name}</strong><b>3<small>分</small></b></div>${noblePortrait(id)}<div class="noble-needs">${colors.map(c=>`<span class="${b[c]>=n.need[c]?'met':''}">${gem(c,Math.min(b[c],n.need[c])+'/'+n.need[c],true)}</span>`).join('')}</div><div class="noble-progress" role="progressbar" aria-label="${n.name}所需折扣" aria-valuemin="0" aria-valuemax="${all}" aria-valuenow="${have}"><i style="width:${have/all*100}%"></i></div><small>${choice?'选择这位贵族':gap?'还差 '+gap+' 张折扣':'已满足 · 回合末可获得'}</small></${choice?'button':'article'}>`;
}

function stepper(c,value,max,attr){return `<div class="pay-row"><span>${gem(c,'',true)} ${G.LABELS[c]}</span><span class="stepper"><button ${attr}="${c}:-1" aria-label="减少${G.LABELS[c]}" ${value>0?'':'disabled'}>−</button><b>${value}</b><button ${attr}="${c}:1" aria-label="增加${G.LABELS[c]}" ${value<max?'':'disabled'}>＋</button></span></div>`;}
function panel(body,{open=false,response=false}={}){return `<section class="panel action-panel ${open?'is-open':''} ${response?'response':''}" id="action-panel" aria-label="当前行动" tabindex="-1">${body}</section>`;}
function purchaseForecast(s,card,viewer=HUMAN){
  const p=me(s,viewer),b=G.bonuses(p);b[card.color]++;
  const noble=s.nobles.some(id=>G.COLORS.every(c=>b[c]>=G.NOBLES[id].need[c])),gain=card.points+(noble?3:0),score=G.score(p)+gain;
  return `<div class="purchase-forecast"><span>本次可得 <b>+${gain}分</b>${noble?' <small>含贵族3分</small>':''}</span><span>你的声望 <b>${G.score(p)} → ${score}</b></span>${score>=15?'<small>将触发或进入末轮结算，不代表立即获胜。</small>':''}</div>`;
}
export function actionHTML(s,ui){
  const HUMAN=ui.myId||'p0',p=me(s,HUMAN),q=s.pending;
  if(s.phase==='finished')return panel('<button id="result" class="primary full">查看终局结算</button>');
  if(q?.id===HUMAN&&q.kind==='return'){
    const count=G.total(ui.returns);
    return panel(`<span class="eyebrow">宝石上限</span><h2>请退回${q.count}枚宝石</h2><p>持有${G.total(p.tokens)}枚，最多保留10枚。</p>${G.ALL_COLORS.filter(c=>p.tokens[c]>0).map(c=>stepper(c,ui.returns[c],Math.min(p.tokens[c],ui.returns[c]+q.count-count),'data-return')).join('')}<div class="selection-count">已选 <b>${count} / ${q.count}</b><span>还需 ${Math.max(0,q.count-count)} 枚</span></div><div class="action-cta"><button id="return-confirm" class="primary full" ${count===q.count?'':'disabled'}>确认退回</button><button id="return-suggest" class="full">退回建议</button></div>`,{open:true,response:true});
  }
  if(q?.id===HUMAN&&q.kind==='noble')return panel(`<span class="eyebrow">回合末 · 不占主行动</span><h2>选择贵族</h2><p>每回合最多获得1位贵族。</p><div class="noble-choices">${q.choices.map(id=>nobleHTML(s,id,true,HUMAN)).join('')}</div>`,{open:true,response:true});
  if(ui.takeMode==='reserve'&&ui.selected?.card){const c=G.CARDS[ui.selected.card];return panel(`<div class="action-title"><h2>预留发展牌</h2><button id="clear" class="icon-button" aria-label="取消选择">×</button></div><div class="reservation-preview">${developmentArt(c)}</div><p>${G.LABELS[c.color]}折扣 · ${c.points}分</p><button id="reserve" class="primary full" ${own(s,HUMAN)&&p.reserved.length<3?'':'disabled'}>确认预留${s.bank.gold?' ＋ 黄金1枚':''}</button>`,{open:true});}
  if(ui.selected?.card){
    const card=G.CARDS[ui.selected.card],reserved=p.reserved.some(r=>r.card===card.id),need=G.netCost(p,card),b=G.bonuses(p),afford=G.canBuy(p,card),pay=ui.pay;
    const valid=pay&&G.ALL_COLORS.every(c=>Number.isInteger(pay[c])&&pay[c]>=0&&pay[c]<=p.tokens[c])&&G.COLORS.every(c=>pay[c]<=need[c])&&pay.gold===G.COLORS.reduce((n,c)=>n+need[c]-pay[c],0);
    return panel(`<div class="action-title"><span class="eyebrow">${reserved?'你的预留牌':'第'+card.tier+'层 · 购买 / 预留'}</span><button id="clear" class="icon-button" aria-label="取消选择">×</button></div><h2>${G.LABELS[card.color]}折扣 <span>· ${card.points}分</span></h2><div class="cost-table"><div class="cost-table-head"><span>费用</span><span>原价</span><span>折扣</span><span>实付</span><span>持有</span></div>${G.COLORS.filter(c=>card.cost[c]>0).map(c=>`<div class="cost-table-row ${need[c]>p.tokens[c]?'short':''}"><span>${gem(c,'',true)}<small>${G.LABELS[c]}</small></span><span>${card.cost[c]}</span><span>−${Math.min(b[c],card.cost[c])}</span><strong>${need[c]}</strong><span>${p.tokens[c]}</span></div>`).join('')}</div>${afford?`${purchaseForecast(s,card,HUMAN)}<div class="pay-total">支付 ${G.COLORS.filter(c=>pay[c]>0).map(c=>G.LABELS[c]+pay[c]).join('、')||'彩色宝石0'} ＋ 黄金${pay.gold}（持有${p.tokens.gold}）</div><details class="payment-box" id="payment-details"><summary>调整支付 · 默认优先保留黄金</summary>${G.COLORS.filter(c=>need[c]>0).map(c=>stepper(c,pay[c],Math.min(p.tokens[c],need[c]),'data-pay')).join('')}</details>`:`<p class="shortage">还缺 <b>${remaining(p,card)}</b> 枚宝石 <small>已计入持有的黄金${p.tokens.gold}枚</small></p>`}<button id="pin-card" class="text-button pin-control">${ui.plan===card.id?'取消关注':'☆ 关注此牌'}</button><div class="action-cta"><button id="buy" class="primary full" ${own(s,HUMAN)&&afford&&valid?'':'disabled'}>${afford?'确认购买 · +'+card.points+'牌分':'宝石不足，暂不能购买'}</button>${!reserved?`<button id="reserve" class="secondary full" ${own(s,HUMAN)&&p.reserved.length<3?'':'disabled'}>预留此牌${s.bank.gold?' ＋ 黄金1枚':''}</button><small class="reserve-note">预留 ${p.reserved.length}/3${p.reserved.length>=3?' · 已满，请先买下预留牌':s.bank.gold?'':' · 黄金已空，仍可预留'}</small>`:''}${!own(s,HUMAN)?'':''}</div>`,{open:true});
  }
  if(ui.selected?.tier){const t=ui.selected.tier;return panel(`<div class="action-title"><span class="eyebrow">盲预留 · 第${t}层</span><button id="clear" class="icon-button" aria-label="取消选择">×</button></div><h2>盲预留</h2><p>预留该层牌堆顶1张，只有你能看。${s.bank.gold?'同时获得1枚黄金。':'黄金已空，仍可预留。'}预留只能购买，不能弃掉。</p><div class="action-cta"><button id="reserve-blind" class="primary full" ${own(s,HUMAN)&&p.reserved.length<3&&deckCount(s,t)?'':'disabled'}>确认盲预留 · 用1回合</button></div>`,{open:true});}
  if(G.legalActions(visible(s,HUMAN),HUMAN).some(a=>a.type==='pass'))return panel('<button id="pass" class="primary full">跳过</button>');
  return '';
}

export function tableHTML(s,ui){
  const viewer=ui.myId||'p0',p=me(s,viewer),view=visible(s,viewer);
  const current=G.player(s,ui.event?.actor||G.actorId(s));
  const activeId=s.phase==='finished'?null:current?.id;
  const rows=[3,2,1].map(t=>`<div class="tier-row" data-tier-row="${t}">
    <button class="tier-deck" data-deck="${t}" aria-label="盲预留第${t}层牌，剩${deckCount(s,t)}张" ${own(s,viewer)&&p.reserved.length<3&&deckCount(s,t)?'':'disabled'}>
      <strong>${['','I','II','III'][t]}</strong><span>第${t}层</span><small>${deckCount(s,t)} 张</small><span class="deck-action">盲预留</span></button>
    ${s.market[t].map(id=>id?cardHTML(s,id,ui):'<div class="empty-card">空位</div>').join('')}</div>`).join('');
  const notice=ui.planNotice;
  const watch=notice?G.CARDS[notice.card]:null;
  return `${tableBanner(s,{...ui,myId:viewer},current)}
    ${watch?`<aside class="atelier-watch-notice" role="status">
      <span class="atelier-watch-art" aria-hidden="true">${developmentArt(watch)}</span>
      <div><b>${esc(notice.player)}预留了你关注的牌</b><small>第 ${watch.tier} 层已补牌</small></div>
      <button type="button" data-jump-tier="${watch.tier}">查看该层</button>
      <button type="button" id="clear-plan-notice" aria-label="关闭关注提示">×</button>
    </aside>`:''}
    <nav class="atelier-tier-jump" aria-label="快速查看发展牌">${[1,2,3].map(t=>`<button type="button" data-jump-tier="${t}">第${t}层</button>`).join('')}</nav>
    <section class="opponent-strip all-player-strip" style="--players:${view.players.length}" aria-label="玩家与行动顺序">${view.players.map((_,i)=>seatHTML(view.players[((s.first??0)+i)%view.players.length],i,activeId,viewer)).join('')}</section>
    <div class="workspace atelier-workspace">
      <section class="market atelier-market">
        <div class="section-head market-heading">
          <div><h2>发展牌市场</h2><small>买下发展牌，永久增加对应颜色的折扣</small></div>
          <div class="market-settings">
            <button id="cost-view" class="text-button" aria-pressed="${ui.showOriginal}">${ui.showOriginal?'仅看原价':'原价与实付'}</button>
            <button id="highlight" class="text-button" aria-pressed="${ui.highlightBuyable}">${ui.highlightBuyable?'✓ 突出可买':'突出可买'}</button>
          </div>
        </div>
        ${rows}
      </section>
      <aside class="right-sidebar"><div class="control-stack">${actionHTML(s,ui)}${bankHTML(s,ui)}${handHTML(s,ui)}</div></aside>
      <section class="panel nobles-panel atelier-nobles">
        <div class="section-head"><h2>贵族</h2><small>集齐永久折扣，回合末到访 · 每位 3 分</small></div>
        <div class="nobles">${s.nobles.map(id=>nobleHTML(s,id,false,viewer)).join('')||'<p class="muted">本局贵族均已拜访玩家。</p>'}</div>
      </section>
    </div>`;
}
