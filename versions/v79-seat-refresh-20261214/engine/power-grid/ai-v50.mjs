import {PLANTS,CITIES,EDGES,RESOURCES,CONFIG,PAYMENT} from './data.mjs';
import {actor,actualMarket,buildCost,fits,resourcePrice,powerPlans,retainedFuel} from './game.mjs';
import {mapData} from './maps.mjs';
import {learnedValue,valueModel as resolveValueModel} from '../learning/value.mjs';
const capacity=p=>p.plants.reduce((s,id)=>s+PLANTS[id].power,0);
function value(p,id){const c=PLANTS[id],worst=p.plants.length>=CONFIG[p.playerCount??3].plants?Math.min(...p.plants.map(n=>PLANTS[n].power)):0;return (c.power-worst)*13-c.fuel*2-id*.25;}
const advanced=level=>level==='master'||level==='professional';
const income=n=>PAYMENT[Math.min(20,Math.max(0,n))];
const price=(g,r,n)=>n?resourcePrice(g,r,n):0;
export function economicalPowerPlan(g,p){
 const replacement=used=>RESOURCES.reduce((sum,r)=>{const n=used[r];if(!n)return sum;const cost=resourcePrice(g,r,n);return sum+(Number.isFinite(cost)?cost:n*(r==='uranium'?16:8));},0);
 return [...powerPlans(p)].sort((a,b)=>b.powered-a.powered||replacement(a.used)-replacement(b.used)||RESOURCES.reduce((n,r)=>n+a.used[r]-b.used[r],0))[0];
}
function legalFuelAfterDiscard(g,p,old){const remaining=p.plants.filter(n=>n!==old),base=retainedFuel(remaining,p.fuel);if(fits([old],Object.fromEntries(RESOURCES.map(r=>[r,p.fuel[r]-base[r]]))))return base;let best=null,score=-Infinity;function visit(i,keep){if(i===RESOURCES.length){const removed=Object.fromEntries(RESOURCES.map(r=>[r,p.fuel[r]-keep[r]]));if(!fits(remaining,keep)||!fits([old],removed))return;const value=RESOURCES.reduce((s,r)=>s+keep[r]*Math.max(1,resourcePrice(g,r)),0);if(value>score){score=value;best={...keep};}return;}const r=RESOURCES[i];for(let n=0;n<=p.fuel[r];n++){keep[r]=n;visit(i+1,keep);}}visit(0,{});return best??base;}
function fuelOptions(plants){let plans=[{fuel:{coal:0,oil:0,garbage:0,uranium:0},power:0}];for(const id of plants){const c=PLANTS[id],next=plans.slice();for(const option of plans){for(let coal=0;coal<=(c.type==='hybrid'?c.fuel:0);coal++){const fuel={...option.fuel};if(c.type==='hybrid'){fuel.coal+=coal;fuel.oil+=c.fuel-coal;}else if(c.fuel)fuel[c.type]+=c.fuel;next.push({fuel,power:option.power+c.power});}}plans=next;}return plans;}
function planFuel(g,p,level){const cap=capacity(p),target=Math.min(cap,Math.max(p.cities.length,Math.min(cap,p.cities.length+(level==='professional'?3:2))));let best=null;for(const option of fuelOptions(p.plants)){let spend=0,missing={},valid=true;for(const r of RESOURCES){const n=Math.max(0,option.fuel[r]-p.fuel[r]);missing[r]=n;const cost=price(g,r,n);if(!Number.isFinite(cost)){valid=false;break;}spend+=cost;}if(!valid||spend>p.cash)continue;const powered=Math.min(option.power,target),score=income(powered)-spend+(level==='professional'?3:2)*powered-.15*spend;const candidate={score,spend,missing,powered};if(!best||candidate.score>best.score+1e-6||(Math.abs(candidate.score-best.score)<1e-6&&candidate.spend<best.spend))best=candidate;}return best;}
function advancedPlantScore(g,p,id,level){const c=PLANTS[id],limit=CONFIG[g.players.length].plants,old=p.plants.length>=limit?[...p.plants].sort((a,b)=>PLANTS[a].power-PLANTS[b].power||b-a)[0]:null,currentCap=capacity(p),newCap=currentCap-(old?PLANTS[old].power:0)+c.power,demand=CONFIG[g.players.length].end,gain=Math.max(0,Math.min(newCap,demand)-Math.min(currentCap,demand)),fuelCost=c.type==='green'?0:c.fuel*Math.max(1,resourcePrice(g,c.type==='hybrid'?'coal':c.type)),scarce=(c.type==='uranium'&&g.resources.uranium<=2?8:0)+(c.type==='garbage'&&g.resources.garbage<c.fuel*2?6:0);return gain*16+c.power*1.8-fuelCost*1.1-scarce-id*.09;}
function projectedPlant(g,p,id,cost){
 let plants=[...p.plants,id];if(plants.length>CONFIG[g.players.length].plants){const old=p.plants.slice().sort((a,b)=>PLANTS[a].power-PLANTS[b].power)[0];plants=plants.filter(n=>n!==old);}
 return {...g,players:g.players.map(o=>o.id===p.id?{...p,plants,cash:p.cash-cost,fuel:retainedFuel(plants,p.fuel)}:o)};
}
function advancedAction(g,p,level,settings={}){
 const model=level==='professional'?resolveValueModel('power-grid',settings.valueModel===undefined?true:settings.valueModel):null;
 const plantBonus=id=>model?(learnedValue('power-grid',projectedPlant(g,p,id,id),p.id,model)-learnedValue('power-grid',g,p.id,model))*18:0;
 if(g.pendingDiscard){const old=p.plants.filter(n=>n!==g.pendingDiscard.newPlant).sort((a,b)=>advancedPlantScore(g,p,a,level)-advancedPlantScore(g,p,b,level))[0];return {type:'discard',plant:old,keep:legalFuelAfterDiscard(g,p,old)};}
 if(g.phase==='auction'){
  const reserve=Math.min(p.cash-3,Math.max(13,Math.min(38,10+p.cities.length*3))),budget=Math.max(0,p.cash-reserve),valuation=id=>Math.max(id,Math.floor(id+advancedPlantScore(g,p,id,level)*.36)),maxBid=id=>Math.min(p.cash,Math.min(valuation(id),budget));
  if(g.auction){const plant=g.auction.plant,amount=g.auction.bid+1;return advancedPlantScore(g,p,plant,level)>0&&amount<=maxBid(plant)?{type:'bid',amount}:{type:'pass'};}
  const candidates=actualMarket(g).filter(id=>id<=p.cash&&(g.round===1||advancedPlantScore(g,p,id,level)>1)).sort((a,b)=>(advancedPlantScore(g,p,b,level)-b*.7+plantBonus(b))-(advancedPlantScore(g,p,a,level)-a*.7+plantBonus(a)));
  const choice=candidates.find(id=>id<=budget)??(g.round===1?candidates.at(-1):null);return choice?{type:'auction',plant:choice}:{type:'pass'};
 }
 if(g.phase==='resources'){const plan=planFuel(g,p,level);if(!plan)return {type:'pass'};const options=RESOURCES.filter(r=>plan.missing[r]>0&&fits(p.plants,{...p.fuel,[r]:p.fuel[r]+1})).sort((a,b)=>{const scarcity=r=>g.resources[r]/Math.max(1,plan.missing[r]);return scarcity(a)-scarcity(b)||resourcePrice(g,a)-resourcePrice(g,b);});return options.length?{type:'buy',resource:options[0],quantity:1}:{type:'pass'};}
 if(g.phase==='building'){
  const cap=capacity(p),end=CONFIG[g.players.length].end,nearEnd=p.cities.length>=end-2,opponents=Math.max(...g.players.filter(o=>o.id!==p.id).map(o=>o.cities.length)),maxCities=Math.min(end,Math.max(cap+(level==='professional'&&p.cash>90?1:0),opponents>=end-2?cap:0));if(p.cities.length>=maxCities)return {type:'pass'};
  const {cities,edges}=mapData(g.map);const options=cities.map(c=>({id:c.id,cost:buildCost(g,p,c.id)})).filter(x=>x.cost&&x.cost.total<=p.cash);if(!options.length)return {type:'pass'};
  const fuelReserve=p.plants.reduce((n,id)=>n+(PLANTS[id].fuel?PLANTS[id].fuel*resourcePrice(g,PLANTS[id].type==='hybrid'?'coal':PLANTS[id].type):0),0),reserve=nearEnd?0:Math.min(25,fuelReserve+4);const affordable=options.filter(x=>p.cash-x.cost.total>=reserve);if(!affordable.length&&!nearEnd&&p.cities.length>=cap)return {type:'pass'};
  const pool=affordable.length?affordable:options;const ranked=pool.map(x=>{const neighbors=edges.filter(e=>e[0]===x.id||e[1]===x.id).map(e=>({id:e[0]===x.id?e[1]:e[0],cost:e[2]})).filter(e=>g.regions.includes(cities.find(c=>c.id===e.id).region)&&!p.cities.includes(e.id));const reach=neighbors.length?Math.min(...neighbors.map(e=>e.cost)):12;const next=model?{...g,players:g.players.map(o=>o.id===p.id?{...p,cash:p.cash-x.cost.total,cities:[...p.cities,x.id]}:o)}:null;return {...x,score:x.cost.total+reach*(level==='professional'?.26:.14)-(model?learnedValue('power-grid',next,p.id,model)*18:0)};}).sort((a,b)=>a.score-b.score||a.cost.total-b.cost.total);const option=ranked[Math.min(ranked.length-1,Math.max(0,settings.exploreIndex??0))];return {type:'build',city:option.id};
 }
 if(g.phase==='bureaucracy')return {type:'power',units:economicalPowerPlan(g,p).units};return {type:'pass'};
}
// Public-information, budgeted heuristics. Tier names describe different policies,
// not a measured human rating; no hidden deck or opponent private state is used.
export function chooseGridAction(g,level='normal',options={}){
 const id=actor(g),p=g.players.find(p=>p.id===id);if(!p)return null;
 if(advanced(level))return advancedAction(g,p,level,options);
 if(g.pendingDiscard){const old=p.plants.filter(n=>n!==g.pendingDiscard.newPlant).sort((a,b)=>PLANTS[a].power-PLANTS[b].power||PLANTS[b].fuel-PLANTS[a].fuel)[0];return {type:'discard',plant:old,keep:legalFuelAfterDiscard(g,p,old)};}
 if(g.phase==='auction'){
  const score=id=>value({...p,playerCount:g.players.length},id),reserve=g.round===1?18:Math.min(30,8+p.cities.length),budget=Math.max(0,p.cash-reserve);
  const maxBid=id=>Math.min(budget,id+Math.max(0,Math.floor(score(id)*(level==='easy'?.25:.6))));
  if(g.auction){const id=g.auction.plant;return score(id)>0&&g.auction.bid+1<=maxBid(id)?{type:'bid',amount:g.auction.bid+1}:{type:'pass'};}
  const candidates=actualMarket(g).filter(id=>id<=budget&&(g.round===1||score(id)>0)).sort((a,b)=>level==='easy'?a-b:score(b)-score(a));
  if(candidates.length)return {type:'auction',plant:candidates[0]};
  if(g.round===1)return {type:'auction',plant:actualMarket(g).find(n=>n<=p.cash)};
  return {type:'pass'};
 }
 if(g.phase==='resources'){
  const target={coal:0,oil:0,garbage:0,uranium:0};
  for(const id of p.plants){const c=PLANTS[id];if(c.type==='hybrid'){for(let k=0;k<c.fuel;k++){const need=r=>Math.max(1,target[r]+1-p.fuel[r]);const r=resourcePrice(g,'coal',need('coal'))<=resourcePrice(g,'oil',need('oil'))?'coal':'oil';target[r]++;}}else if(c.fuel)target[c.type]+=c.fuel;}
  const options=RESOURCES.filter(r=>p.fuel[r]<target[r]&&fits(p.plants,{...p.fuel,[r]:p.fuel[r]+1})&&resourcePrice(g,r)<=p.cash).sort((a,b)=>resourcePrice(g,a)-resourcePrice(g,b));return options.length?{type:'buy',resource:options[0],quantity:1}:{type:'pass'};
 }
 if(g.phase==='building'){
  const cap=capacity(p),target=Math.min(22,Math.max(cap,p.cash>110?CONFIG[g.players.length].end:cap));
  if(p.cities.length>=target)return {type:'pass'};
  const opts=mapData(g.map).cities.map(c=>({id:c.id,cost:buildCost(g,p,c.id)})).filter(x=>x.cost&&x.cost.total<=p.cash).sort((a,b)=>a.cost.total-b.cost.total||a.id.localeCompare(b.id));
  return opts.length?{type:'build',city:opts[0].id}:{type:'pass'};
 }
 if(g.phase==='bureaucracy')return {type:'power',units:powerPlans(p)[0].units};
 return {type:'pass'};
}
