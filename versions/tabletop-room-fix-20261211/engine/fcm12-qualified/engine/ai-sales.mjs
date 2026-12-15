import {planningCheckpoint,rethrowPlanningBudget} from './ai-planning-budget.mjs';
import {CARDS,PRODUCTS} from './catalog.mjs';
import {distance} from './ai-market.mjs';
import {buyerRoutes} from './ai-actions.mjs';
import {tile,key,adjacent,entrances} from './board.mjs';
import {price} from './rules/dinner.mjs';
const has=(p,k)=>p.milestones[k]!==undefined;
const active=p=>p.employees.filter(e=>e.status==='work');
const needed=h=>Object.fromEntries(PRODUCTS.map(k=>[k,h.demand.filter(x=>x===k).length]));
const routeCache=new Map(),stockCache=new WeakMap();
function drinkChoices(g,p,e){planningCheckpoint();
 const signature=JSON.stringify([g.board.width,g.board.height,g.board.roads,g.board.bridges,g.board.tiles,g.board.drinks,p.restaurants,p.restaurants.map(r=>entrances(p,r)),e.kind,has(p,'cart'),has(p,'errand'),PRODUCTS.map(k=>g.board.houses.reduce((n,h)=>n+h.demand.filter(x=>x===k).length,0))]);
 if(routeCache.has(signature))return routeCache.get(signature);
 const c=CARDS[e.kind],choices=buyerRoutes(g,p,e,8).map(a=>{
  const sources=g.board.drinks.filter(d=>a.route.some(v=>c.flight?key(tile([d.x,d.y]))===key(v):adjacent(v).some(q=>key(q)===key([d.x,d.y]))));
  return Object.fromEntries(PRODUCTS.map(k=>[k,sources.filter(d=>d.product===k).length*(c.drinks+(has(p,'errand')?1:0))]));
 });
 if(routeCache.size>600)routeCache.clear();routeCache.set(signature,choices);return choices;
}
function menuPotential(menus,stock){planningCheckpoint();
 let score=0;
 for(const {h,n} of menus){
  const fraction=PRODUCTS.reduce((v,k)=>v+Math.min(stock[k],n[k]),0)/h.demand.length,complete=PRODUCTS.every(k=>stock[k]>=n[k]);
  score+=(complete?2:0.35*fraction)*h.demand.length*(h.garden?2:1);
 }return score;
}
// Each option is a realizable assignment of each unused worker to ONE legal
// product/route. An errand boy cannot supply all three drinks at once.
export function productionStocks(g,p,{width=12}={}){planningCheckpoint();
 let cache=stockCache.get(g.board);if(!cache){cache=new Map();stockCache.set(g.board,cache);}
 const signature=JSON.stringify([g.board.houses,g.board.drinks,p.inventory,p.restaurants,p.restaurants.map(r=>entrances(p,r)),p.employees.filter(e=>e.status==='work').map(e=>[e.id,e.kind,!!p.usage?.[e.id]]),has(p,'errand'),has(p,'cart'),width]);
 if(cache.has(signature))return cache.get(signature);
 const menus=g.board.houses.filter(h=>h.demand.length&&Number.isFinite(distance(g,p,h.cells))).map(h=>({h,n:needed(h)}));
 let rows=[{...p.inventory}];
 const workers=active(p).filter(e=>!p.usage?.[e.id]);
 // Fixed food first so the beam scores flexible choices against complete menus.
 workers.sort((a,b)=>Number(!!CARDS[b.kind].product)-Number(!!CARDS[a.kind].product));
 for(const e of workers){const c=CARDS[e.kind];let choices=[];
  if(c.produce)choices=(c.product?[c.product]:['burger','pizza']).map(k=>({[k]:c.produce}));
  else if(e.kind==='errand_boy')choices=['soda','beer','lemonade'].map(k=>({[k]:has(p,'errand')?2:1}));
  else if(c.drinks)choices=drinkChoices(g,p,e);
  if(!choices.length)continue;
  const unique=new Map();for(const stock of rows)for(const added of choices){const next=Object.fromEntries(PRODUCTS.map(k=>[k,stock[k]+(added[k]??0)]));unique.set(PRODUCTS.map(k=>next[k]).join(','),next);}
  rows=[...unique.values()].sort((a,b)=>menuPotential(menus,b)-menuPotential(menus,a)).slice(0,width);
 }rows=Object.freeze(rows.map(row=>Object.freeze(row)));if(cache.size>400)cache.clear();cache.set(signature,rows);return rows;
}
function saleScene(g){planningCheckpoint();
 const players=g.players.map(p=>({p,unitPrice:price(p),wait:active(p).filter(e=>e.kind==='waitress').length,order:g.order.indexOf(p.id)}));
 return [...g.board.houses].sort((a,b)=>a.id-b.id).filter(h=>h.demand.length).map(h=>({h,n:needed(h),offers:players.map(row=>({...row,d:distance(g,row.p,h.cells)})).filter(x=>Number.isFinite(x.d)).sort((a,b)=>a.unitPrice+a.d-b.unitPrice-b.d||b.wait-a.wait||a.order-b.order)}));
}
export function salesOutcome(g,input,scene=saleScene(g)){planningCheckpoint();
 const stocks=Object.fromEntries(g.players.map(p=>[p.id,{...input[p.id]}])),money=Object.fromEntries(g.players.map(p=>[p.id,0])),served=[];
 for(const {h,n,offers} of scene){
  const winner=offers.find(({p})=>PRODUCTS.every(k=>stocks[p.id][k]>=n[k]));
  if(winner){const {p,unitPrice}=winner;served.push({houseId:h.id,playerId:p.id});for(const k of h.demand){stocks[p.id][k]--;money[p.id]+=unitPrice*(h.garden?2:1)+(has(p,['burger','pizza'].includes(k)?`${k}_marketed`:'drink_marketed')?5:0);}}
 }
 for(const p of g.players){money[p.id]+=active(p).filter(e=>e.kind==='waitress').length*(has(p,'waitress')?5:3);if(active(p).some(e=>e.kind==='cfo')||has(p,'cash100')&&p.milestones.cash100<g.round)money[p.id]+=Math.ceil(money[p.id]*.5);}
 return {money,stocks,served};
}
export function salesFromStocks(g,input,scene=saleScene(g)){planningCheckpoint();return salesOutcome(g,input,scene).money;}
export function forecastOutcome(g,{produce=true}={}){planningCheckpoint();
 if(!produce)return salesOutcome(g,Object.fromEntries(g.players.map(p=>[p.id,p.inventory])));
 const choices=Object.fromEntries(g.players.map(p=>[p.id,productionStocks(g,p)])),stocks=Object.fromEntries(g.players.map(p=>[p.id,choices[p.id][0]])),scene=saleScene(g);
 // Public-response approximation, not cooperation: each restaurant independently
 // chooses its own highest payable menu against the other current projections.
 for(const id of g.order){let best=stocks[id],value=-Infinity;for(const option of choices[id]){const income=salesFromStocks(g,{...stocks,[id]:option},scene),score=income[id];if(score>value){best=option;value=score;}}stocks[id]=best;}
 return salesOutcome(g,stocks,scene);
}
export function forecast(g,options){planningCheckpoint();return forecastOutcome(g,options).money;}
