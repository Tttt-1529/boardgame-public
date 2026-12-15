import {planningCheckpoint,rethrowPlanningBudget} from './ai-planning-budget.mjs';
import { CARDS, PRODUCTS, WORK_STEPS } from './catalog.mjs';
import { price, wages, applyAction } from './game.mjs';
import { chainDistance, campaignHouses, campaignShape, rect, entrances, roadDistance } from './board.mjs';
import { has, working, owns, projectedCapacity, demandFor, staffPriority, lateIdleCook } from './ai-actions.mjs';

import { distance, marketAssetValue, foodInvestmentScore, campaignRivalCost } from './ai-market.mjs';
import {learnedValue} from './learning/value.mjs';
import {forecast} from './ai-sales.mjs';
import {cashFlowTrouble,payrollIncome} from './ai-payroll.mjs';
import {trainingTrajectoryValue} from './ai-development.mjs';
import {economicCycle,economicActionBonus,economicOrganizationScore} from './ai-economy.mjs';
import {jointEconomicActionScore} from './ai-joint-economy.mjs';
export {forecast} from './ai-sales.mjs';
export { distance } from './ai-market.mjs';
const finite=x=>Number.isFinite(x)?x:20;
const cap=(x,a,b)=>Math.max(a,Math.min(b,x));

export function assetValue(g,p,kind){planningCheckpoint();
 const c=CARDS[kind],early=Math.max(0,7-g.round),supply=projectedCapacity(p,{all:true});
 if(c.slots){const staff=p.employees.filter(e=>!CARDS[e.kind].slots&&e.status!=='busy').length;return Math.min(c.slots,Math.max(1,staff-2))*2.3;}
 if(c.train)return (kind==='guru'?25:kind==='coach'?17:11)+(has(p,'train')?0:7)+early;
 if(c.recruit)return Math.max(2,early*2)+c.recruit*3;
 if(c.produce){const used=Math.min(c.produce,Math.max(3,demandFor(g,c.product??'burger')));return 5+used*2+(c.produce-used)*.7;}
 if(c.marketing)return p.employees.filter(e=>CARDS[e.kind].marketing).length>2?3:9+c.marketing*2;
 if(c.drinks)return 4+c.drinks*3+(['beer','soda','lemonade'].some(k=>demandFor(g,k))?8:0);
 if(c.price<0)return g.board.houses.some(h=>h.demand.length)?7:2;
 if(c.price>0)return 6;
 if(kind==='waitress')return has(p,'waitress')?11:8;
 if(kind==='cfo')return Math.max(3,(p.lastIncome??0)*.4);
 if(c.restaurant)return 9;
 if(c.develop)return 5;
 return 1;
}

// Fast competitive estimate; actual search outcomes use the authoritative dinner.
export function evaluate(g,id,style='balanced',valueModel=null,{revenueLeaf=false,development:developmentPolicy=false,economy=false,conversion=false}={}){planningCheckpoint();
 const p=g.players.find(p=>p.id===id),rivals=g.players.filter(p=>p.id!==id);
 if(g.phase==='finished')return (g.winner===id?10000:-10000)+p.cash-Math.max(...rivals.map(o=>o.cash));
 // A horizon may cut a multiplayer rollout before dinner. Estimate a feasible
 // complete menu for the current organization, not imaginary stock or a second
 // batch from a used cook. This is a heuristic leaf estimate, NOT a settlement,
 // reward label, mutation of cash, or claim about unknown future organizations.
 const projected=revenueLeaf&&g.phase==='work'?forecast(g):null;
 const roundHorizon=cap((Math.max(0,g.bank)+(g.breaks===0?g.players.length*180:0))/(g.players.reduce((n,p)=>n+(p.lastIncome??10),0)+15),.2,3);
 const value=o=>{
  const count={};let assets=0;
  const managers=o.employees.filter(e=>CARDS[e.kind].slots).sort((a,b)=>CARDS[b.kind].slots-CARDS[a.kind].slots).slice(0,g.ceoSlots);
  const usableSlots=g.ceoSlots+managers.reduce((n,e)=>n+CARDS[e.kind].slots-1,0);
  const staff=o.employees.filter(e=>!CARDS[e.kind].slots&&e.status!=='busy').sort((a,b)=>assetValue(g,o,b.kind)-assetValue(g,o,a.kind));
  for(const [index,e] of staff.entries()){const n=count[e.kind]=(count[e.kind]??0)+1;assets+=assetValue(g,o,e.kind)*(index<usableSlots?1:.12)/(n>2?Math.sqrt(n):1);}
  assets+=managers.reduce((n,e)=>n+assetValue(g,o,e.kind),0);
  let milestones=(has(o,'train')?14:0)+(has(o,'cash100')?22:0)+(has(o,'freezer')?4:0)+['burger_marketed','pizza_marketed','drink_marketed'].filter(k=>has(o,k)).length*10;
  let campaigns=0;const supply=projectedCapacity(o,{all:true});for(const m of g.campaigns.filter(m=>m.owner===o.id))if(supply[m.product])campaigns+=campaignHouses(g.board,m).reduce((n,h)=>n+3/(1+finite(distance(g,o,h.cells))),0);
  const income=projected?projected[o.id]:o.lastIncome??0,liability=Math.max(0,wages(g,o)-income-o.cash*.15);
  const inventory=PRODUCTS.reduce((n,k)=>n+Math.min(o.inventory[k],demandFor(g,k))*1.2,0);
  const development=o.id===id&&['training','recruit_train','balanced'].includes(style)?o.employees.reduce((n,e)=>n+(CARDS[e.kind].train?9:CARDS[e.kind].slots?5:0),0)*Math.max(0,8-g.round)/8:0;
  if(economy)return o.cash+economicCycle(g,o.id,{advertise:false,...(conversion?{horizonAware:true}: {})}).score+(conversion?0:development+(developmentPolicy?trainingTrajectoryValue(g,o):0))+(assets*.12+milestones*.4)*roundHorizon+inventory;
  return o.cash+(projected?projected[o.id]:0)+development+(developmentPolicy?trainingTrajectoryValue(g,o):0)+marketAssetValue(g,o)*.45+(assets*.55+milestones+campaigns+Math.max(0,income-wages(g,o))*.4-wages(g,o))*roundHorizon+inventory-liability*2.5;
 };
 return value(p)-Math.max(...rivals.map(value))*.9+(valueModel?learnedValue('fcm',g,id,valueModel)*24:0);
}

function placementScore(g,p,a){planningCheckpoint();
 const next={...p,restaurants:[...p.restaurants.filter(r=>r.id!==a.move),{...a,open:true}]};
 let score=0;for(const h of g.board.houses){const d=distance(g,next,h.cells),old=distance(g,p,h.cells),enemy=Math.min(...g.players.filter(o=>o.id!==p.id).map(o=>distance(g,o,h.cells)));if(!Number.isFinite(d))continue;score+=6/(1+d)+(h.demand.length?3:1)*cap(finite(enemy)-d,-3,3);if(a.type==='expand')score+=cap(finite(old)-d,0,5)*2;}
 return score;
}

export function actionScore(g,p,a,style='balanced',{economy=false,jointTraining=false,conversion=false,continuation=true}={}){planningCheckpoint();
 if(economy&&jointTraining){const score=jointEconomicActionScore(g,p,a,{conversion,continuation});if(score!==null)return score+(a.type==='restructure'||conversion?0:actionScore(g,p,a,style)*.1);}
 if(economy){if(a.type==='restructure')return economicOrganizationScore(g,p,a.org);return actionScore(g,p,a,style)*(a.type==='campaign'?.2:1)+economicActionBonus(g,p,a);}
 const count=k=>owns(p,k),supply=projectedCapacity(p,{all:true});
 if(a.type==='placeRestaurant'||a.type==='expand')return placementScore(g,p,a);
 if(a.type==='reserve')return 0;
 if(a.type==='restructure'){
  const copy={...p,employees:p.employees.map(e=>({...e,status:e.status==='busy'?'busy':a.org.some(x=>x.id===e.id)?'work':'beach'}))};
  const projected={...g,players:g.players.map(o=>o.id===p.id?copy:o)},income=forecast(projected),own=income[p.id],enemy=Math.max(0,...g.players.filter(o=>o.id!==p.id).map(o=>income[o.id]));
  const staff=working(copy).reduce((n,e)=>n+staffPriority(g,p,e,style)*.17,0);
  const trainable=copy.employees.some(e=>e.status==='beach'&&['management_trainee','junior_vp','vice_president','kitchen_trainee','burger_cook','pizza_cook'].includes(e.kind));
  return own-enemy*.5+staff+(trainable&&working(copy).some(e=>CARDS[e.kind].train)?22:0)-(price(copy)<0?80:0);
 }
 if(a.type==='order')return 8-a.position*2;
 if(a.type==='recruit'){
  let v=assetValue(g,p,a.kind)-count(a.kind)*4;
  if(a.kind==='recruiting_girl'&&!has(p,'hire3')&&count('recruiting_girl')<2&&g.round<=4)v+=count('recruiting_girl')===0?90:count('waitress')?95:65;
  if(a.kind==='waitress')v+=count('waitress')===0?75:Math.max(3,25-count('waitress')*3);
  if(a.kind==='trainer'&&!p.employees.some(e=>CARDS[e.kind].train))v+=p.employees.length>=3?86:45;
  if(a.kind==='kitchen_trainee'&&supply.burger+supply.pizza===0)v+=p.employees.some(e=>CARDS[e.kind].marketing)?100:g.round>=3?77:25;
  if(a.kind==='marketing_trainee'&&!p.employees.some(e=>CARDS[e.kind].marketing)&&!g.campaigns.some(m=>m.owner===p.id))v+=g.round>=3?92:20;
  if(a.kind==='management_trainee'&&!p.employees.some(e=>CARDS[e.kind].slots)&&p.employees.length>=4&&!(!has(p,'hire3')&&count('recruiting_girl')>=2))v+=80;
  if(a.kind==='errand_boy'&&p.employees.filter(e=>CARDS[e.kind].drinks).length<2)v+=['beer','soda','lemonade'].some(k=>demandFor(g,k)>supply[k])?85:count('errand_boy')?0:12;
  if(a.kind==='pricing_manager'&&!count(a.kind)&&g.board.houses.some(h=>h.demand.length)&&g.players.some(o=>o.id!==p.id&&price(o)<=price(p)))v+=60;
  return v;
 }
 if(a.type==='train'){
  const from=p.employees.find(e=>e.id===a.employee).kind,to=a.path.at(-1),c=CARDS[to];
  let v=(assetValue(g,p,to)-assetValue(g,p,from))*2+(has(p,'train')?0:35)+a.path.length*3;
  if(c.product){
   if(!p.employees.some(e=>CARDS[e.kind].product===c.product))v+=20;
   v+=foodInvestmentScore(g,p,c.product);
  }
  if(c.slots&&p.employees.length>g.ceoSlots+2)v+=c.slots*4;
  if(to==='guru'&&g.round<7)v+=25;if(to==='coach'&&!count('guru'))v+=8;
  if(c.price<0&&g.players.some(o=>o.id!==p.id&&price(o)<price(p)))v+=16;
  if(c.drinks&&['beer','soda','lemonade'].some(k=>demandFor(g,k)>supply[k]))v+=25;
  const nextPayroll=wages(g,p)+(CARDS[from].salary?0:5);if(p.cash+(p.lastIncome??0)<nextPayroll&&!has(p,'train')&&g.closed.train)v-=65;
  if(count(to)&&!c.slots&&!c.produce)v-=20;return v;
 }
 if(a.type==='produce'){
  // Demand is not revenue: a cheaper/closer rival can consume it first. Apply
  // this legal batch, then compare payable complete menus with stock depletion.
  let next;try{next=applyAction(g,p.id,a);}catch(error){rethrowPlanningBudget(error);return -10000;}
  const before=forecast(g,{produce:false}),after=forecast(next,{produce:false}),other=g.players.filter(o=>o.id!==p.id);
  let score=8+3*(after[p.id]-before[p.id])+other.reduce((n,o)=>n+before[o.id]-after[o.id],0);
  const own=next.players.find(o=>o.id===p.id);
  if(has(p,'freezer')&&p.milestones.freezer<g.round)for(const k of PRODUCTS)score+=Math.min(2,Math.max(0,own.inventory[k]-p.inventory[k]))*g.campaigns.filter(m=>m.product===k).length;
  return score;
 }
 if(a.type==='campaign'){
  const medium=g.marketingSupply.find(m=>m.id===a.tileId),m=campaignShape(medium,a),houses=campaignHouses(g.board,m);
  const milestone=['burger','pizza'].includes(a.product)?`${a.product}_marketed`:'drink_marketed';
  let score=has(p,milestone)?8:g.closed[milestone]?0:12;
  const stock=supply[a.product];if(!stock)return -40;
  for(const h of houses){const d=distance(g,p,h.cells),other=campaignRivalCost(g,p,h,a.product);if(!Number.isFinite(d))continue;const missing=h.demand.filter(k=>supply[k]===0).length;score+=Math.min(3,stock)*3/(1+d)+(price(p)+d<=other?8:-12)-missing*8-(h.demand.length>=(h.garden?5:3)?8:0);}
  if(medium.kind==='billboard'&&!has(p,'billboard'))score+=8;
  if(houses.length>stock*2)score-=houses.length-stock*2;
  return score;
 }
 if(a.type==='develop'){
  const h=a.houseId?g.board.houses.find(h=>h.id===a.houseId):{cells:rect(a.x,a.y,a.rotate?3:2,a.rotate?2:3),demand:[]};
  const d=distance(g,p,h.cells),enemy=Math.min(...g.players.filter(o=>o.id!==p.id).map(o=>distance(g,o,h.cells)));
  return Number.isFinite(d)?12+(finite(enemy)-d)*5+h.demand.length*2:-30;
 }
 if(a.type==='pay'){
  const remaining={...p,employees:p.employees.filter(e=>!a.fire.includes(e.id))},saving=wages(g,p)-wages(g,remaining);
  if(cashFlowTrouble(g,p)){
   const lostIncome=Math.max(0,payrollIncome(g,p)-payrollIncome(g,remaining));
   const assets=a.fire.reduce((n,id)=>n+assetValue(g,p,p.employees.find(e=>e.id===id).kind)*.25,0);
   return (saving-lostIncome)*3-assets;
  }
  const lost=a.fire.reduce((n,id)=>{const e=p.employees.find(e=>e.id===id);return n+(lateIdleCook(g,e)?0:assetValue(g,p,e.kind)*(g.breaks>0&&g.bank<=10?1:1.8));},0);
  return saving-lost;
 }
 if(a.type==='next')return 0;
 return 1;
}
