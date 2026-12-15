import {planningCheckpoint,rethrowPlanningBudget} from './ai-planning-budget.mjs';
import { CARDS, PRODUCTS } from './catalog.mjs';
import { chainDistance, entrances } from './board.mjs';
import { marketing } from './rules/marketing.mjs';
import { price } from './rules/dinner.mjs';

const distances=new Map(),geometries=new WeakMap(),markets=new WeakMap(),sceneCache=new WeakMap();
export function distance(g,p,cells){planningCheckpoint();
 let geometry=geometries.get(g.board);if(!geometry){geometry=[g.board.width,g.board.height,g.board.roads.join(';'),g.board.bridges?.join(';'),JSON.stringify(g.board.tiles??[])].join('/');geometries.set(g.board,geometry);}
 const entry=p.restaurants.filter(r=>r.open).flatMap(r=>entrances(p,r)),key=geometry+'|'+JSON.stringify(entry)+'|'+JSON.stringify(cells);
 if(distances.has(key))return distances.get(key);const d=chainDistance(g,p,cells);if(distances.size>12000)distances.clear();distances.set(key,d);return d;
}
const zeros=()=>Object.fromEntries(PRODUCTS.map(k=>[k,0]));
const has=(p,k)=>p.milestones[k]!==undefined;
function capacity(p,employees){planningCheckpoint();
 const fixed=zeros();let food=0,drink=0;
 for(const e of employees){if(e.virtual||e.status==='busy')continue;const c=CARDS[e.kind];
  if(c.product)fixed[c.product]+=c.produce;else if(c.produce)food+=c.produce;
  else if(e.kind==='errand_boy')drink+=has(p,'errand')?2:1;
  else if(c.drinks)for(const k of ['beer','soda','lemonade'])fixed[k]+=c.drinks+(has(p,'errand')?1:0);
 }
 return {fixed,food,drink};
}
const needs=h=>{const n=zeros();for(const k of h.demand)n[k]++;return n;};
function covers(s,n){planningCheckpoint();return Math.max(0,n.burger-s.fixed.burger)+Math.max(0,n.pizza-s.fixed.pizza)<=s.food&&['beer','soda','lemonade'].reduce((v,k)=>v+Math.max(0,n[k]-s.fixed[k]),0)<=s.drink;}
function consume(s,n){planningCheckpoint();for(const k of PRODUCTS){const used=Math.min(n[k],s.fixed[k]);s.fixed[k]-=used;if(k==='burger'||k==='pizza')s.food-=n[k]-used;else s.drink-=n[k]-used;}}
function scenes(g){planningCheckpoint();
 if(sceneCache.has(g))return sceneCache.get(g);
 const result=[{houses:g.board.houses,weight:1}];
 // These are two evaluation scenarios, not game mutations: retained demand vs. demand cleared at dinner.
 // Both use the actual marketing rules, including numbered order, radio bonus and house capacity.
 if(g.campaigns.length&&!['cleanup','finished','setup','reserve'].includes(g.phase))for(const cleared of [false,true]){
  const copy=structuredClone(g);copy.log=[];if(cleared)copy.board.houses.forEach(h=>{h.demand=[];});marketing(copy);
  result.push({houses:copy.board.houses,weight:cleared?.65:.35});
 }
 sceneCache.set(g,result);return result;
}
function saleValue(p,h,unitPrice){planningCheckpoint();return h.demand.reduce((n,k)=>n+unitPrice*(h.garden?2:1)+(has(p,['burger','pizza'].includes(k)?`${k}_marketed`:'drink_marketed')?5:0),0);}
function rivalCost(g,p,h){planningCheckpoint();
 const n=needs(h);return Math.min(...g.players.filter(o=>o.id!==p.id&&covers(capacity(o,o.employees),n)).map(o=>distance(g,o,h.cells)+price(o)+(g.order.indexOf(o.id)<g.order.indexOf(p.id)?-.01:0)));
}
export function campaignRivalCost(g,p,h,product){planningCheckpoint();
 // Customer comparison includes only restaurants able to supply the whole menu.
 // A burger-only rival is not a competitor for a pizza-only household.
 const demand=h.demand.length<(h.garden?5:3)?[...h.demand,product]:h.demand;
 return rivalCost(g,p,{...h,demand});
}
export function foodInvestmentScore(g,p,product){planningCheckpoint();
 const marketed=`${product}_marketed`,produced=`${product}_produced`;
 const marketers=p.employees.filter(e=>CARDS[e.kind].marketing&&e.status!=='busy');
 const ownAds=g.campaigns.some(m=>m.owner===p.id&&m.product===product);
 let count=0,competition=0;
 for(const h of g.board.houses){
  const d=distance(g,p,h.cells);if(!Number.isFinite(d))continue;
  // Existing demand/advertising and deployable marketers justify an investment.
  if(!ownAds&&!h.demand.includes(product)&&!marketers.some(e=>d<=CARDS[e.kind].range))continue;
  count++;
  const menu={...h,demand:[...h.demand.slice(0,(h.garden?5:3)-1),product]},n=needs(menu);
  for(const o of g.players.filter(o=>o.id!==p.id)){
   const gap=price(o)+distance(g,o,h.cells)-price(p)-d;
   if(gap>1||!covers(capacity(o,o.employees),n))continue;
   // This is an investment risk adjustment, NOT a customer-price rule change.
   competition+=((gap<=0?8:3)+(has(o,marketed)&&!has(p,marketed)?6:0))/Math.max(1,g.players.length-1);
  }
 }
 if(!count)return 0;
 const marketingValue=has(p,marketed)?15:!g.closed[marketed]&&marketers.length?10:0;
 const productionValue=!has(p,produced)&&!g.closed[produced]&&g.stock[`${product}_cook`]>0?8:0;
 return marketingValue+productionValue-Math.min(24,competition/count);
}
export function marketContext(g,id){planningCheckpoint();
 let byPlayer=markets.get(g);if(!byPlayer){byPlayer=new Map();markets.set(g,byPlayer);}if(byPlayer.has(id))return byPlayer.get(id);
 const p=g.players.find(p=>p.id===id),supply=capacity(p,p.employees),demand=zeros(),rows=[];let blockedValue=0,menuGap=0;
 for(const scene of scenes(g)){const amounts=zeros(),houses=[];
  for(const h of scene.houses){if(!h.demand.length)continue;const d=distance(g,p,h.cells);if(!Number.isFinite(d))continue;
   const rival=rivalCost(g,p,h),gap=price(p)+d-rival;if(gap>3||saleValue(p,h,price(p))<=0)continue;
   const n=needs(h);for(const k of PRODUCTS)amounts[k]+=n[k];houses.push({h,n,d,rival});
   if(!covers(supply,n))menuGap=Math.max(menuGap,h.demand.length);
   else if(gap>0)blockedValue+=saleValue(p,h,price(p))*scene.weight;
  }
  for(const k of PRODUCTS)demand[k]=Math.max(demand[k],amounts[k]);rows.push({houses,weight:scene.weight});
 }
 const deficits=Object.fromEntries(PRODUCTS.map(k=>[k,Math.max(0,demand[k]-supply.fixed[k]-(['burger','pizza'].includes(k)?supply.food:supply.drink))]));
 menuGap=Math.max(menuGap,...Object.values(deficits));
 const context={demand,deficits,rows,menuGap,blockedValue};byPlayer.set(id,context);return context;
}
function opportunity(g,p,employees,ctx,unitPrice=price(p)){planningCheckpoint();
 let value=0,totalWeight=0;
 for(const scene of ctx.rows){const s=capacity(p,employees);let money=0;
  for(const row of scene.houses){if(!covers(s,row.n))continue;const gap=unitPrice+row.d-row.rival;
   const chance=gap<=0?1:gap<=3?Math.max(.1,.5-gap*.12):0;
   if(chance>0){money+=saleValue(p,row.h,unitPrice)*chance;consume(s,row.n);}
  }
  value+=money*scene.weight;totalWeight+=scene.weight;
 }
 return totalWeight?value/totalWeight:0;
}
export function marketAssetValue(g,p){planningCheckpoint();return opportunity(g,p,p.employees,marketContext(g,p.id));}
export function marketActionScore(g,p,a,ctx=marketContext(g,p.id)){planningCheckpoint();
 if(!ctx.rows.some(r=>r.houses.length))return 0;
 let after,delta=0,before=p.employees;
 if(a.type==='recruit'){after=[...before,{kind:a.kind,status:'beach'}];delta=CARDS[a.kind].price??0;}
 else if(a.type==='train'){const from=before.find(e=>e.id===a.employee);after=before.map(e=>e.id===a.employee?{...e,kind:a.path.at(-1)}:e);delta=(CARDS[a.path.at(-1)].price??0)-(CARDS[from.kind].price??0);}
 else if(a.type==='restructure'){
  before=p.employees.filter(e=>e.status==='work');const ids=new Set(a.org.map(x=>x.id));after=p.employees.filter(e=>ids.has(e.id));
  delta=10+(has(p,'lower')?-1:0)+after.reduce((n,e)=>n+(CARDS[e.kind].price??0),0)-price(p);
 }else return 0;
 const oldCap=capacity(p,before),newCap=capacity(p,after);
 let score=(opportunity(g,p,after,ctx,price(p)+delta)-opportunity(g,p,before,ctx))*1.6;
 for(const k of PRODUCTS){const old=oldCap.fixed[k]+(['burger','pizza'].includes(k)?oldCap.food:oldCap.drink),now=newCap.fixed[k]+(['burger','pizza'].includes(k)?newCap.food:newCap.drink);
  score+=(Math.min(ctx.demand[k],now)-Math.min(ctx.demand[k],old))*9;
  if(a.type!=='restructure'&&ctx.demand[k]>0&&old===0&&now>0)score+=70;
 }
 if(a.type==='restructure'&&ctx.menuGap>0){
  // Preserve a productive training option when the appropriate upgrade can be ready next round.
  const teachers=after.filter(e=>CARDS[e.kind].train);if(teachers.length)for(const e of p.employees.filter(e=>!after.includes(e)&&e.status!=='busy')){
   if(e.kind==='kitchen_trainee'&&(ctx.deficits.pizza||ctx.deficits.burger)||e.kind==='pizza_cook'&&ctx.deficits.pizza||e.kind==='burger_cook'&&ctx.deficits.burger)score+=25;
  }
 }
 if((a.type==='recruit'||a.type==='train')&&ctx.menuGap>0&&score<=0)score-=30;
 return score;
}
