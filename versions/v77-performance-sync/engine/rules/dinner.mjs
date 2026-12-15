import { CARDS, PRODUCTS, emptyInventory } from '../catalog.mjs';
import { chainDistance } from '../board.mjs';
import { has, working, log } from './support.mjs';
import { award } from './milestones.mjs';

export function price(p){return 10+(has(p,'lower')?-1:0)+working(p).reduce((n,e)=>n+(CARDS[e.kind].price??0),0);}

export function payIncome(g,p,amount){
  // Negative unit prices can make the bank gain cash. No invented price floor.
  p.cash+=amount;g.bank-=amount;
  if(g.bank<0&&g.breaks===0){g.breaks=1;g.bank+=g.players.reduce((n,p)=>n+(p.reserve??100),0);const counts={2:0,3:0,4:0};for(const p of g.players)counts[(p.reserve??100)/100+1]++;g.nextCeoSlots=[2,3,4].sort((a,b)=>counts[b]-counts[a]||b-a)[0];log(g,`银行首次不足，揭开储备；下一轮 CEO ${g.nextCeoSlots} 槽`);}
  if(g.bank<0&&g.breaks===1){g.breaks=2;log(g,'银行第二次不足；本次晚餐结束后终局');}
  if(p.cash>=20)award(g,p,'cash20');
}

export function dinner(g){
  const earned=Object.fromEntries(g.players.map(p=>[p.id,0]));
  const audit={round:g.round,houses:[],players:g.players.map(p=>({id:p.id,name:p.name,cashBefore:p.cash,inventoryBefore:{...p.inventory},sales:0,tips:0,cfo:0,
    unusedCooks:working(p).filter(e=>CARDS[e.kind].produce&&!p.usage?.[e.id]).map(e=>({id:e.id,name:CARDS[e.kind].name}))}))};
  for(const h of [...g.board.houses].sort((a,b)=>a.id-b.id)){
    if(!h.demand.length)continue;const needed=emptyInventory();for(const k of h.demand)needed[k]++;
    const offers=g.players.map(p=>{const distance=chainDistance(g,p,h.cells),unitPrice=price(p);return {playerId:p.id,name:p.name,unitPrice,distance:Number.isFinite(distance)?distance:null,total:Number.isFinite(distance)?unitPrice+distance:null,
      waitresses:working(p).filter(e=>e.kind==='waitress').length,order:g.order.indexOf(p.id)+1,inventory:{...p.inventory},missing:Object.fromEntries(PRODUCTS.filter(k=>needed[k]>p.inventory[k]).map(k=>[k,needed[k]-p.inventory[k]]))};});
    const candidates=offers.filter(o=>!Object.keys(o.missing).length&&o.distance!==null).sort((a,b)=>a.total-b.total||b.waitresses-a.waitresses||a.order-b.order);
    const receipt={houseId:h.id,demand:[...h.demand],garden:!!h.garden,offers,winner:candidates[0]?.playerId??null,income:0,reason:'unserved'};audit.houses.push(receipt);
    if(!candidates.length){log(g,`住宅 ${h.id} 无法买齐，需求保留`);continue;}
    const first=candidates[0],second=candidates[1];receipt.reason=!second?'only':first.total!==second.total?'price-distance':first.waitresses!==second.waitresses?'waitresses':'turn-order';
    const p=g.players.find(p=>p.id===first.playerId);let income=0;for(const product of h.demand){p.inventory[product]--;income+=price(p)*(h.garden?2:1)+(has(p,['burger','pizza'].includes(product)?`${product}_marketed`:'drink_marketed')?5:0);}
    receipt.income=income;audit.players.find(x=>x.id===p.id).sales+=income;
    h.demand=[];earned[p.id]+=income;payIncome(g,p,income);log(g,`住宅 ${h.id} 在 ${p.name} 消费 $${income}`);
  }
  for(const id of g.order){const p=g.players.find(p=>p.id===id),tip=working(p).filter(e=>e.kind==='waitress').length*(has(p,'waitress')?5:3);earned[id]+=tip;payIncome(g,p,tip);audit.players.find(x=>x.id===id).tips=tip;}
  for(const id of g.order){const p=g.players.find(p=>p.id===id);if(working(p).some(e=>e.kind==='cfo')||(has(p,'cash100')&&p.milestones.cash100<g.round)){const bonus=Math.ceil(earned[id]*.5);payIncome(g,p,bonus);earned[id]+=bonus;audit.players.find(x=>x.id===id).cfo=bonus;}}
  for(const p of g.players){p.lastIncome=earned[p.id];if(p.cash>=100)award(g,p,'cash100');}
  g.lastDinner=earned;
  for(const row of audit.players){const p=g.players.find(p=>p.id===row.id);row.total=earned[p.id];row.cashAfter=p.cash;row.inventoryAfter={...p.inventory};}g.lastDinnerAudit=audit;
  if(g.breaks>=2){g.phase='finished';g.winner=[...g.players].sort((a,b)=>b.cash-a.cash||g.order.indexOf(a.id)-g.order.indexOf(b.id))[0].id;log(g,`${g.players.find(p=>p.id===g.winner).name} 获胜`);}else{g.phase='payday';g.ready=[];}
}
