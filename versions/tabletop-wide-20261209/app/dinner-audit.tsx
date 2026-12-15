'use client';
import { PRODUCT_NAMES } from '../engine/catalog.mjs';
const names:any=PRODUCT_NAMES;
const items=(inventory:any)=>Object.entries(inventory??{}).filter(([,n]:any)=>n>0).map(([k,n])=>`${names[k]} ×${n}`).join('、')||'无';
const reasons:any={only:'唯一能买齐且道路连通的餐厅','price-distance':'单价＋距离最低',waitresses:'单价＋距离相同，在岗服务员更多','turn-order':'单价＋距离和服务员数相同，行动顺位更靠前',unserved:'没有餐厅能完整供应并通过道路到达'};
export default function DinnerAudit({game}:any){
 const audit=game.lastDinnerAudit;
 if(!audit)return null;
 return <details className="dinner-audit"><summary>T{audit.round} 晚餐明细</summary>
  <p className="muted">按住宅编号依次结算。库存为轮到该住宅时的实际余量；收入包含营销奖励，选店分数不含奖励。</p>
  {audit.players.map((p:any)=><div className="dinner-total" key={p.id}><b>{p.name}：收入 ${p.total}</b><p>销售 ${p.sales} ＋ 小费 ${p.tips} ＋ 财务奖励 ${p.cfo}</p><p>现金 ${p.cashBefore} → ${p.cashAfter}（发薪前）</p>{p.unusedCooks.length>0&&<p>本轮未执行生产：{p.unusedCooks.map((e:any)=>e.name).join('、')}</p>}</div>)}
  {audit.houses.map((h:any)=><details key={h.houseId} className="dinner-house"><summary>住宅 {h.houseId} · {h.winner?audit.players.find((p:any)=>p.id===h.winner)?.name:'未消费'}{h.winner?` · $${h.income}`:''}</summary>
   <p>需求：{items(h.demand.reduce((o:any,k:string)=>({...o,[k]:(o[k]??0)+1}),{}))}{h.garden?' · 花园':''}</p><p>{reasons[h.reason]}</p>
   {h.offers.map((o:any)=><div className={`dinner-offer ${h.winner===o.playerId?'selected':''}`} key={o.playerId}><b>{o.name}{h.winner===o.playerId?' ✓':''}</b><p>单价 ${o.unitPrice} ＋ 距离 {o.distance??'不通'}{o.total!==null?` ＝ ${o.total}`:''}</p><p>当时库存：{items(o.inventory)}</p><p>{Object.keys(o.missing).length?`缺少：${items(o.missing)}`:o.distance===null?'道路不连通':`可买齐 · 服务员 ${o.waitresses} · 顺位 ${o.order}`}</p></div>)}
  </details>)}
 </details>;
}
