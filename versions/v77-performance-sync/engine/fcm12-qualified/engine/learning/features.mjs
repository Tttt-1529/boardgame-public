import {CARDS,PRODUCTS,MILESTONES} from '../catalog.mjs';
import {price,wages} from '../game.mjs';
import {distance,marketContext} from '../ai-market.mjs';
import {PLANTS,RESOURCES,CONFIG} from '../power-grid/data.mjs';
import {powerPlans,resourcePrice} from '../power-grid/game.mjs';
import {mapData,mapRefill} from '../power-grid/maps.mjs';

export const FEATURE_SCHEMA='public-value-v2';
const clamp=n=>Math.max(-2,Math.min(2,Number.isFinite(n)?n:0));
const oneHot=(value,values)=>values.map(v=>Number(v===value));
const sum=(items,get)=>items.reduce((n,x)=>n+get(x),0);
const has=(p,key)=>Number(p.milestones?.[key]!==undefined);
const fcmPhases=['setup','reserve','restructure','order','work','dinner','payday','marketing','cleanup','finished'];
const fcmKinds=Object.keys(CARDS);
const milestoneKeys=Object.keys(MILESTONES);

function fcmPlayer(g,p){
 const employees=p.employees.filter(e=>!e.virtual),active=employees.filter(e=>e.status==='work'),notBusy=employees.filter(e=>e.status!=='busy');
 const houses=g.board.houses,reachable=houses.filter(h=>Number.isFinite(distance(g,p,h.cells)));
 return [p.cash/150,(p.lastIncome??0)/100,wages(g,p)/30,price(p)/15,employees.length/18,active.length/12,p.restaurants.filter(r=>r.open).length/3,
  sum(notBusy,e=>CARDS[e.kind].slots??0)/12,sum(active,e=>Math.max(0,(CARDS[e.kind].train??0)-(p.usage?.[e.id]??0)))/5,
  reachable.length/Math.max(1,houses.length),sum(reachable,h=>1/(1+distance(g,p,h.cells)))/Math.max(1,houses.length),
  ...PRODUCTS.map(k=>(p.inventory[k]??0)/12),...PRODUCTS.map(k=>sum(notBusy,e=>CARDS[e.kind].product===k?CARDS[e.kind].produce??0:e.kind==='kitchen_trainee'&&['burger','pizza'].includes(k)?.5:CARDS[e.kind].drinks??0)/12),
  ...fcmKinds.map(kind=>employees.filter(e=>e.kind===kind).length/3),...milestoneKeys.map(k=>has(p,k))];
}
export function encodeFCM(g,id){
 const own=g.players.find(p=>p.id===id);if(!own)throw new Error('Unknown FCM player');
 const rivals=g.players.filter(p=>p.id!==id).map(p=>fcmPlayer(g,p)),self=fcmPlayer(g,own);
 const enemy=self.map((_,i)=>rivals.length?sum(rivals,row=>row[i])/rivals.length:0);
 // No seed, opponent reserve, sealed organization, room token, or future state.
 const others=g.players.filter(p=>p.id!==id),ctx=marketContext(g,id),max=get=>Math.max(0,...others.map(get));
 return [g.players.length/5,g.round/20,g.bank/400,g.breaks/2,g.ceoSlots/4,g.workStep/5,...oneHot(g.phase,fcmPhases),...PRODUCTS.map(k=>sum(g.board.houses,h=>h.demand.filter(x=>x===k).length)/20),
  ...self,...self.map((v,i)=>v-enemy[i]),
  g.order.indexOf(id)/Math.max(1,g.players.length-1),ctx.blockedValue/100,ctx.menuGap/10,...PRODUCTS.map(k=>ctx.deficits[k]/12),
  (own.cash-max(p=>p.cash))/150,((own.lastIncome??0)-max(p=>p.lastIncome??0))/100,max(p=>p.restaurants.filter(r=>r.open).length)/3,
  max(p=>sum(p.employees,e=>CARDS[e.kind].slots??0))/12,max(p=>sum(p.employees,e=>CARDS[e.kind].train??0))/5,
  Math.min(price(own),...others.map(price))/15,...PRODUCTS.map(k=>max(p=>p.inventory[k]??0)/12)].map(clamp);
}
function frontier(g,p){
 const {cities,edges}=mapData(g.map),allowed=new Set(cities.filter(c=>g.regions.includes(c.region)).map(c=>c.id)),owned=new Set(p.cities),prices=new Map();
 for(const [a,b,cost] of edges){const next=owned.has(a)?b:owned.has(b)?a:null;if(next&&!owned.has(next)&&allowed.has(next))prices.set(next,Math.min(cost,prices.get(next)??Infinity));}
 const costs=[...prices.values()].sort((a,b)=>a-b);
 return [costs.length/20,(costs[0]??20)/30,sum(costs.slice(0,4),x=>x)/(Math.max(1,Math.min(4,costs.length))*30)];
}
function gridPlayer(g,p){
 const plants=p.plants.map(id=>PLANTS[id]),power=sum(plants,c=>c.power),best=powerPlans(p)[0];
 return [p.cash/150,p.cities.length/CONFIG[g.players.length].end,power/22,(best?.powered??0)/22,p.powered/22,p.plants.length/4,
  ...RESOURCES.map(r=>p.fuel[r]/12),...['coal','oil','hybrid','garbage','uranium','green'].map(type=>plants.filter(c=>c.type===type).length/4),
  sum(plants,c=>c.fuel)/12,...frontier(g,p)];
}
export function encodeGrid(g,id){
 const own=g.players.find(p=>p.id===id);if(!own)throw new Error('Unknown Grid player');
 const self=gridPlayer(g,own),rivals=g.players.filter(p=>p.id!==id).map(p=>gridPlayer(g,p)),enemy=self.map((_,i)=>sum(rivals,row=>row[i])/Math.max(1,rivals.length));
 const maxEnemy=self.map((_,i)=>Math.max(0,...rivals.map(row=>row[i]))),others=g.players.filter(p=>p.id!==id);
 const market=Array.from({length:8},(_,i)=>{const c=PLANTS[g.market[i]];return c?[g.market[i]/50,c.power/10,c.fuel/4,...oneHot(c.type,['coal','oil','hybrid','garbage','uranium','green'])]:Array(9).fill(0);}).flat();
 const consuming=(p,r)=>sum(p.plants,n=>PLANTS[n].type===r?PLANTS[n].fuel:PLANTS[n].type==='hybrid'&&['coal','oil'].includes(r)?PLANTS[n].fuel*.5:0);
 return [g.players.length/6,g.round/20,g.step/3,...oneHot(g.phase,['auction','resources','building','bureaucracy','finished']),
  ...RESOURCES.flatMap(r=>[g.resources[r]/24,Math.min(20,resourcePrice(g,r))/16]),...mapRefill(g.map)[g.players.length][g.step-1].map(n=>n/12),...self,...self.map((v,i)=>v-enemy[i]),...self.map((v,i)=>v-maxEnemy[i]),
  ...market,g.order.indexOf(id)/Math.max(1,g.players.length-1),Number(g.turns?.includes(id)),Number(g.auction?.high===id),(g.auction?.bid??0)/150,(g.auction?.plant??0)/50,
  ...RESOURCES.map(r=>sum(others,p=>consuming(p,r))/12),...RESOURCES.map(r=>consuming(own,r)/8)].map(clamp);
}
export const encodeValue=(kind,g,id)=>kind==='fcm'?encodeFCM(g,id):kind==='power-grid'?encodeGrid(g,id):(()=>{throw new Error('Unknown training game');})();
