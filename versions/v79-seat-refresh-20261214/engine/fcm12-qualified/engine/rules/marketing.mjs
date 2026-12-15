import { CARDS, PRODUCTS } from '../catalog.mjs';
import { campaignShape, adjacent, road, emptyArea, chainDistance, campaignHouses } from '../board.mjs';
import { requireRule, int, has, active, log } from './support.mjs';
import { award } from './milestones.mjs';

export function startCampaign(g,p,a){
  const e=active(p,a.employee),c=CARDS[e.kind],m=g.marketingSupply.find(m=>m.id===a.tileId);
  requireRule(m&&!g.campaigns.some(x=>x.id===m.id),'广告片不存在或已被使用');requireRule(c.marketing>=({billboard:1,mailbox:2,airplane:3,radio:4})[m.kind],'营销人员等级不足');requireRule(PRODUCTS.includes(a.product),'请选择商品');requireRule(int(a.duration,1,c.duration),'广告时长超出能力');
  let campaign={id:m.id,kind:m.kind,owner:p.id,employee:e.id,product:a.product,remaining:a.duration};
  if(m.kind==='airplane'){requireRule(['row','column'].includes(a.axis)&&int(a.start,0,(a.axis==='row'?g.board.height:g.board.width)-m.w),'飞机必须完整覆盖地图内行列');Object.assign(campaign,{axis:a.axis,start:a.start,width:m.w});}
  else{requireRule(int(a.x)&&int(a.y),'广告坐标无效');const cells=campaignShape(m,a).cells;requireRule(emptyArea(g,cells),'广告须放在空地');requireRule(cells.some(x=>adjacent(x).some(y=>road(g.board,y))),'广告须相邻道路');requireRule(c.range===Infinity||chainDistance(g,p,cells)<=c.range,'广告超出沿道路的板块射程');campaign.cells=cells;}
  if(m.kind==='billboard')award(g,p,'billboard');if(['radio','airplane'].includes(m.kind))award(g,p,m.kind);award(g,p,['burger','pizza'].includes(a.product)?`${a.product}_marketed`:'drink_marketed');
  campaign.eternal=has(p,'billboard');if(campaign.eternal)campaign.remaining=null;e.status='busy';g.campaigns.push(campaign);log(g,`${p.name} 发起 ${m.id} 号${campaign.eternal?'永久':''}广告`);
}

export function marketing(g){
  for(const m of [...g.campaigns].sort((a,b)=>a.id-b.id)){
    const p=g.players.find(p=>p.id===m.owner),n=m.kind==='radio'&&has(p,'radio')?2:1;
    for(const h of campaignHouses(g.board,m)){for(let i=0;i<n&&h.demand.length<(h.garden?5:3);i++)h.demand.push(m.product);}
    if(!m.eternal)m.remaining--;
    if(m.remaining===0&&!m.eternal){g.campaigns=g.campaigns.filter(c=>c.id!==m.id);const e=p.employees.find(e=>e.id===m.employee);if(e)e.status='beach';log(g,`广告 ${m.id} 结束，营销人员返回`);}
  }
  g.phase='cleanup';g.ready=[];log(g,'营销执行完毕，新增需求将在以后晚餐消费');
}
