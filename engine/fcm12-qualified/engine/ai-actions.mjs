import {planningCheckpoint,rethrowPlanningBudget} from './ai-planning-budget.mjs';
import { CARDS, PRODUCTS, WORK_STEPS } from './catalog.mjs';
import { applyAction, wages, validateOrg, price } from './game.mjs';
import { autoOrg, candidateActions, promotionPaths } from './ai-basic.mjs';
import { marketContext, distance as marketDistance } from './ai-market.mjs';
import { kitchenActions } from './ai-kitchen.mjs';
import {revenueOrganizations} from './ai-schedules.mjs';
import {retrenchmentGroups} from './ai-payroll.mjs';
import {economicOrganizations} from './ai-economy.mjs';
import { restaurantOptions, campaignOptions, campaignHouses, campaignShape, rect, emptyArea, adjacent, road, key, tile, crossing, entrances, roadNeighbors, roadTurnAllowed, chainDistance } from './board.mjs';

export const has=(p,k)=>p.milestones[k]!==undefined;
export const working=p=>p.employees.filter(e=>e.status==='work');
export const owns=(p,k)=>p.employees.filter(e=>e.kind===k).length;
export const counts=p=>Object.fromEntries(Object.keys(CARDS).map(k=>[k,owns(p,k)]));
export const demandFor=(g,k)=>g.board.houses.reduce((n,h)=>n+h.demand.filter(x=>x===k).length,0);
export const lateIdleCook=(g,e)=>g.breaks>0&&g.bank<=10&&CARDS[e.kind].produce&&
 (CARDS[e.kind].product?[CARDS[e.kind].product]:['burger','pizza']).every(k=>demandFor(g,k)===0&&!g.campaigns.some(m=>m.product===k));
const unique=items=>[...new Map(items.map(a=>[JSON.stringify(a),a])).values()];
const directions=[[0,-1],[1,0],[0,1],[-1,0]];
const economicCampaignCache=new Map();
export function economicCampaignOptions(g,p,e){planningCheckpoint();
 // Geometry/available tiles, not private plans or demand-dependent ranking.
 // Keys include every field used by occupancy, entrances and road traversal;
 // mutable simulations must not reuse stale placements after a board change.
 const b=g.board,signature=JSON.stringify([b.width,b.height,b.roads,b.bridges,b.roadPorts,
  b.drinks.map(d=>[d.x,d.y]),b.houses.map(h=>h.cells),
  g.players.map(o=>o.restaurants.map(r=>[r.id,r.x,r.y,r.door,r.open])),g.campaigns.map(m=>[m.id,m.kind,m.cells]),
  g.marketingSupply,p.restaurants,p.employees.some(x=>x.status==='work'&&CARDS[x.kind].restaurant),e.kind]);
 if(economicCampaignCache.has(signature))return economicCampaignCache.get(signature);
 const rows=Object.freeze(campaignOptions(g,p,e,{fast:true}).map(o=>Object.freeze(o)));
 if(economicCampaignCache.size>=64)economicCampaignCache.clear();economicCampaignCache.set(signature,rows);return rows;
}

// The observation is all this module accepts; no room records or credentials.
export function normalizeObservation(observation){planningCheckpoint();
 const g=structuredClone(observation);g.submissions={};g.log=[];delete g.lastDinnerAudit;
 for(const p of g.players){p.trained??={};p.usage??={};for(const e of p.employees)if(e.status==='available')e.status='beach';}
 return g;
}

export function projectedCapacity(p,{all=false}={}){planningCheckpoint();
 const v=Object.fromEntries(PRODUCTS.map(k=>[k,0]));
 for(const e of all?p.employees:working(p)){const c=CARDS[e.kind];if(c.product)v[c.product]+=c.produce;else if(c.produce){v.burger+=c.produce;v.pizza+=c.produce;}else if(c.drinks)for(const k of ['beer','soda','lemonade'])v[k]+=c.drinks+(has(p,'errand')?1:0);}
 return v;
}

export function staffPriority(g,p,e,style='balanced',context=null){planningCheckpoint();
 const c=CARDS[e.kind],cap=context?.capacity??projectedCapacity(p,{all:true}),market=context?.market??marketContext(g,p.id);
 const currentDemand=k=>context?context.demandByProduct[k]:demandFor(g,k),demand=context?.demand??PRODUCTS.reduce((n,k)=>n+Math.max(currentDemand(k),market.demand[k]),0);
 if(c.slots)return 30+c.slots;
 if(c.train)return (has(p,'train')?25:90)+c.train*9+(p.employees.some(x=>x.status!=='busy'&&promotionPaths(x.kind,1).length)?15:-70)+(style==='sales'?-45:style==='growth'?35:0);
 if(c.recruit)return Math.max(0,7-g.round)*8+c.recruit*8+(owns(p,'recruiting_girl')>=2&&!has(p,'hire3')?25:0)+(style==='sales'?-30:style==='growth'?20:0);
 if(c.produce)return 25+c.produce*3+Math.max(...(c.product?[c.product]:['burger','pizza']).map(k=>Math.max(currentDemand(k),market.demand[k])*9));
 if(c.drinks)return 18+c.drinks*3+['beer','soda','lemonade'].reduce((n,k)=>n+currentDemand(k)*7,0);
 if(c.marketing)return (!g.campaigns.some(m=>m.owner===p.id)?42:15)+(cap.burger+cap.pizza>0?14:0)+c.marketing*2;
 if(c.price<0)return demand?30+(style==='price'?30:0):style==='price'?8:-25;
 if(c.price>0)return style==='luxury'?75:-25;
 if(e.kind==='waitress')return 32+(has(p,'waitress')?8:0)+(demand===0?15:0);
 if(e.kind==='cfo')return (p.lastIncome??0)>20?90:15;
 if(c.restaurant)return style==='expansion'?85:20;
 if(c.develop)return style==='expansion'?60:8;return 10;
}

function organize(g,p,style='balanced',excluded=new Set(),scores=null,context=null){planningCheckpoint();
 const priority=e=>{if(!scores)return staffPriority(g,p,e,style);if(!scores.has(e.id))scores.set(e.id,staffPriority(g,p,e,style,context));return scores.get(e.id);};
 const available=p.employees.filter(e=>e.status!=='busy'&&!excluded.has(e.id));
 const managers=available.filter(e=>CARDS[e.kind].slots).sort((a,b)=>CARDS[b.kind].slots-CARDS[a.kind].slots);
 // A manager is useful only when it opens slots for staff actually worth playing.
 const staff=available.filter(e=>!CARDS[e.kind].slots).filter(e=>priority(e)>0).sort((a,b)=>priority(b)-priority(a)||a.id.localeCompare(b.id));
 const selected=[];let capacity=g.ceoSlots;
 for(const m of managers){if(selected.length>=g.ceoSlots||capacity>=staff.length+selected.length)break;selected.push(m);capacity+=CARDS[m.kind].slots;}
 const org=selected.map(e=>({id:e.id,parent:'ceo'})),slots=[...Array(g.ceoSlots-selected.length).fill('ceo')];
 for(const m of selected)slots.push(...Array(CARDS[m.kind].slots).fill(m.id));
 staff.slice(0,slots.length).forEach((e,i)=>org.push({id:e.id,parent:slots[i]}));return org;
}
export function organizationCandidates(g,p,{memoize=true}={}){planningCheckpoint();
 // Excluding a trainee changes available slots, not staffPriority(g,p,e,style).
 // Cache scores for this invocation only, across sort comparisons and the many
 // single/pair trainee exclusions. Never retain them across mutable positions.
 // The uncached path is kept for exact-result differential regression checks.
 const priorities=new Map(),market=marketContext(g,p.id),demandByProduct=Object.fromEntries(PRODUCTS.map(k=>[k,demandFor(g,k)]));
 const context=memoize?{market,demandByProduct,capacity:projectedCapacity(p,{all:true}),demand:PRODUCTS.reduce((n,k)=>n+Math.max(demandByProduct[k],market.demand[k]),0)}:null;
 const arrange=(style='balanced',excluded=new Set())=>{
  if(memoize&&!priorities.has(style))priorities.set(style,new Map());
  return organize(g,p,style,excluded,memoize?priorities.get(style):null,context);
 };
 const out=['balanced','price','luxury','expansion','sales','growth'].map(style=>({type:'restructure',org:arrange(style)}));
 // Deliberately leave promising trainees on the beach; active staff cannot train.
 const targetValue=e=>e.kind==='kitchen_trainee'?Math.max(market.deficits.burger,market.deficits.pizza)*6:CARDS[e.kind].product?(market.deficits[CARDS[e.kind].product]??0)*9:0;
 if(p.employees.some(e=>CARDS[e.kind].train))for(const e of p.employees.filter(e=>e.status!=='busy'&&promotionPaths(e.kind,1).length).sort((a,b)=>targetValue(b)-targetValue(a)).slice(0,10))out.push({type:'restructure',org:arrange('balanced',new Set([e.id]))});
 // Multiple teachers need multiple trainees on the beach, not just one excluded card.
 const teachers=p.employees.filter(e=>e.status!=='busy'&&CARDS[e.kind].train);
 if(teachers.length>=2){const trainees=p.employees.filter(e=>e.status!=='busy'&&!CARDS[e.kind].train&&promotionPaths(e.kind,1).length).sort((a,b)=>targetValue(b)-targetValue(a)).slice(0,6);
  for(let i=0;i<trainees.length;i++)for(let j=i+1;j<trainees.length;j++)out.push({type:'restructure',org:arrange('balanced',new Set([trainees[i].id,trainees[j].id]))});
 }
 out.push({type:'restructure',org:autoOrg(g,p)});
 const priceWorkers=p.employees.filter(e=>CARDS[e.kind].price<0);
 const base=arrange('balanced',new Set(priceWorkers.map(e=>e.id)));
 out.push({type:'restructure',org:base});
 for(const e of priceWorkers){const candidate=arrange('price',new Set(priceWorkers.filter(x=>x.id!==e.id).map(x=>x.id)));out.push({type:'restructure',org:candidate});}
 return unique(out).filter(a=>validateOrg(g,p,a.org).valid);
}

export function buyerRoutes(g,p,e,limit=24){planningCheckpoint();
 const c=CARDS[e.kind],range=c.range+(has(p,'cart')?1:0),out=[];
 for(const r of p.restaurants.filter(r=>r.open)){
  const starts=c.flight?unique(entrances(p,r).map(tile)):unique(entrances(p,r).flatMap(s=>adjacent(s).filter(q=>road(g.board,q))));
  const q=starts.map(pos=>({path:[pos],cost:c.flight?0:Math.min(...entrances(p,r).filter(s=>adjacent(s).some(q=>key(q)===key(pos))).map(s=>crossing(s,pos)))}));
  const seen=new Set();let expansions=0;
  while(q.length&&expansions++<1500){const {path,cost}=q.shift(),pos=path.at(-1),prev=path.at(-2),sources=g.board.drinks.filter(d=>path.some(z=>c.flight?key(tile([d.x,d.y]))===key(z):adjacent(z).some(a=>key(a)===key([d.x,d.y]))));
   if(sources.length){const signature=sources.map(d=>d.id).sort().join('|');if(!seen.has(signature)){seen.add(signature);out.push({type:'produce',employee:e.id,restaurant:r.id,route:path,routeValue:sources.reduce((n,d)=>n+1+demandFor(g,d.product),0)});}}
   if(path.length>(c.flight?range+1:40))continue;
   for(const next of c.flight?adjacent(pos).filter(([x,y])=>x>=0&&y>=0&&x<g.board.width/5&&y<g.board.height/5):roadNeighbors(g.board,pos)){
    if(path.some(z=>key(z)===key(next)))continue;if(!c.flight&&!roadTurnAllowed(g.board,prev,pos,next))continue;
    const nd=cost+(c.flight?1:crossing(pos,next));if(nd<=range)q.push({path:[...path,next],cost:nd});
   }
  }
 }
 return out.sort((a,b)=>b.routeValue-a.routeValue||a.route.length-b.route.length).slice(0,limit).map(({routeValue,...a})=>a);
}

function training(g,p){planningCheckpoint();
 const out=[],teachers=working(p).filter(e=>(CARDS[e.kind].train??0)>(p.usage[e.id]??0));
 for(const e of p.employees.filter(e=>e.status==='beach')){
  for(const t of teachers)for(const path of promotionPaths(e.kind,CARDS[t.kind].train-(p.usage[t.id]??0)))out.push({type:'train',employee:e.id,path,trainers:path.map(()=>t.id)});
  if(has(p,'salary20')){const points=teachers.flatMap(t=>Array(CARDS[t.kind].train-(p.usage[t.id]??0)).fill(t.id));for(const path of promotionPaths(e.kind,Math.min(8,points.length)))out.push({type:'train',employee:e.id,path,trainers:points.slice(0,path.length)});}
 }
 // With no competing trainee, stopping at a cook wastes otherwise unusable
 // training points when the same-product chef costs no extra salary or slot.
 // Keep both branches when another employee could use those training points.
 if(price(p)<=0||!out.some(a=>a.path.length>1&&CARDS[a.path.at(-1)].product))return out;
 const legal=out.filter(a=>isLegal(g,p.id,a)),targets=new Set(legal.map(a=>a.employee));
 if(targets.size!==1)return out;
 return out.filter(a=>!legal.some(b=>{
  const short=CARDS[a.path.at(-1)],long=CARDS[b.path.at(-1)];
  return a.employee===b.employee&&b.path.length>a.path.length&&a.path.every((k,i)=>b.path[i]===k)
   &&short.product&&short.product===long.product&&long.produce>short.produce&&long.salary<=short.salary;
 }));
}

export function tacticalCandidates(g,id,{wide=true,revenue=true,economy=false}={}){planningCheckpoint();
 const kitchen=kitchenActions(g,id);if(kitchen)return kitchen;
 const p=g.players.find(p=>p.id===id),out=[];
 if(g.phase==='restructure'){const seeds=organizationCandidates(g,p),base=revenue?unique([...seeds,...revenueOrganizations(g,p,seeds)]):seeds;return economy?economicOrganizations(g,p,base):base;}
 if(g.phase==='cleanup'){
  const keep={};let remaining=has(p,'freezer')&&p.milestones.freezer<g.round?10:0;
  for(const k of [...PRODUCTS].sort((a,b)=>demandFor(g,b)-demandFor(g,a))){keep[k]=Math.min(remaining,p.inventory[k]);remaining-=keep[k];}return[{type:'cleanup',keep}];
 }
 if(g.phase==='payday'){
  for(const style of ['balanced','price','expansion']){
   const copy=structuredClone(p),fire=[];
   const order=[...copy.employees].sort((a,b)=>(a.kind==='cfo'&&has(p,'cash100')?-1:0)-(b.kind==='cfo'&&has(p,'cash100')?-1:0)||Number(a.status==='busy')-Number(b.status==='busy')||staffPriority(g,p,a,style)-staffPriority(g,p,b,style));
   for(const e of order)if((e.kind==='cfo'&&has(p,'cash100'))||(wages(g,copy)>copy.cash&&CARDS[e.kind].salary)){fire.push(e.id);copy.employees=copy.employees.filter(x=>x.id!==e.id);}
   out.push({type:'pay',fire});
  }
  const bases=[...out],paid=p.employees.filter(e=>e.status!=='busy'&&CARDS[e.kind].salary>0).sort((a,b)=>Number(lateIdleCook(g,b))-Number(lateIdleCook(g,a))||staffPriority(g,p,a)-staffPriority(g,p,b)).slice(0,24);
  for(const base of bases){
   for(const e of paid)out.push({type:'pay',fire:[...new Set([...base.fire,e.id])]});
   const idle=paid.filter(e=>lateIdleCook(g,e));if(idle.length)out.push({type:'pay',fire:[...new Set([...base.fire,...idle.map(e=>e.id)])]});
   for(const group of retrenchmentGroups(g,p))out.push({type:'pay',fire:[...new Set([...base.fire,...group])]});
  }return unique(out);
 }
 if(g.phase!=='work')return candidateActions(g,id);
 const step=WORK_STEPS[g.workStep];
 if(step==='train')out.push(...training(g,p));
 else if(step==='campaign'){
  for(const e of working(p).filter(e=>CARDS[e.kind].marketing)){
   const options=(economy?economicCampaignOptions(g,p,e):campaignOptions(g,p,e)).map(o=>{const m=g.marketingSupply.find(m=>m.id===o.tileId),houses=campaignHouses(g.board,campaignShape(m,o));return{o,houses,rank:houses.reduce((n,h)=>n+1/(1+(economy?marketDistance(g,p,h.cells):chainDistance(g,p,h.cells))),0)};}).filter(o=>o.houses.length).sort((a,b)=>b.rank-a.rank);
   // Preserve distinct coverage/medium choices rather than 12 copies of the same ad.
   const seen=new Set();let used=0;for(const {o,houses} of options){const m=g.marketingSupply.find(m=>m.id===o.tileId),sig=m.kind+':'+houses.map(h=>h.id).sort().join(',');if(seen.has(sig))continue;seen.add(sig);if(++used>(wide?10:3))break;
    for(const product of PRODUCTS)for(const duration of wide&&!has(p,'billboard')?[1,CARDS[e.kind].duration]:[CARDS[e.kind].duration])out.push({type:'campaign',employee:e.id,...o,product,duration});
   }
  }
 }else if(step==='produce'){
  for(const e of working(p).filter(e=>!p.usage[e.id])){const c=CARDS[e.kind];if(c.produce)for(const product of c.product?[c.product]:['burger','pizza'])out.push({type:'produce',employee:e.id,product});else if(e.kind==='errand_boy')for(const product of ['beer','soda','lemonade'])out.push({type:'produce',employee:e.id,product});else if(c.drinks)out.push(...buyerRoutes(g,p,e,wide?16:3));}
 }else if(step==='develop'){
  for(const e of working(p).filter(e=>CARDS[e.kind].develop&&!p.usage[e.id])){
   for(const h of g.board.houses.filter(h=>!h.garden))for(const side of ['north','south','east','west'])out.push({type:'develop',employee:e.id,houseId:h.id,side});
   const id=Array.from({length:8},(_,i)=>21+i).find(id=>!g.board.houses.some(h=>h.id===id));
   if(id)for(let y=0;y<g.board.height-1;y++)for(let x=0;x<g.board.width-1;x++)for(const rotate of [false,true]){const cells=rect(x,y,rotate?3:2,rotate?2:3);if(emptyArea(g,cells)&&cells.some(p=>adjacent(p).some(q=>road(g.board,q))))out.push({type:'develop',employee:e.id,id,x,y,rotate});}
  }
 }else if(step==='restaurant'){
  for(const e of working(p).filter(e=>CARDS[e.kind].restaurant&&!p.usage[e.id])){
   if(p.restaurants.length<3)for(const option of restaurantOptions(g,p))out.push({type:'expand',employee:e.id,...option});
   if(wide&&e.kind==='regional_manager')for(const r of p.restaurants)for(const option of restaurantOptions({...g,players:g.players.map(o=>o.id===id?{...p,restaurants:p.restaurants.filter(x=>x.id!==r.id)}:o)},p))out.push({type:'expand',employee:e.id,move:r.id,...option});
  }
 }else return candidateActions(g,id);
 out.push({type:'next'});return unique(out);
}

export function isLegal(g,id,a){planningCheckpoint();try{applyAction(g,id,a);return true;}catch(error){rethrowPlanningBudget(error);return false;}}
