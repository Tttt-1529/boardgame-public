import {PLANTS,RESOURCES,CONFIG,PAYMENT} from './data.mjs';
import {actor,actualMarket,fits,retainedFuel,resourcePrice} from './game.mjs';
import {mapData,mapRefill} from './maps.mjs';
import {economicalPowerPlan,chooseGridAction as fallback} from './ai-v50.mjs';
import {learnedValue,valueModel} from '../learning/value.mjs';
import {GRID_POLICY_PROFILE} from '../learning/policy-profiles.mjs';

export const PLANNER_SCHEMA=6;
const topologyCache=new Map(),batchCache=new Map();
const sumPower=plants=>plants.reduce((n,id)=>n+PLANTS[id].power,0);
const zeros=()=>Object.fromEntries(RESOURCES.map(r=>[r,0]));
const income=n=>PAYMENT[Math.min(20,Math.max(0,n))];
const replacementPrice=(g,r)=>{const cost=resourcePrice(g,r);return Number.isFinite(cost)?Math.max(1,cost):r==='uranium'?16:8;};
const defaults={horizon:3.2,capacityValue:5,frontierValue:.8,networkWeight:5,routeBeam:false,completeTargets:false,auctionDiscipline:false,progressWeight:0,endgameAfterstate:false};

// Only public topology. Occupied or unowned intermediate cities are traversable.
export function networkCosts(g){
 const key=g.map+':'+[...g.regions].sort().join(',');if(topologyCache.has(key))return topologyCache.get(key);
 const {cities,edges}=mapData(g.map),ids=cities.filter(c=>g.regions.includes(c.region)).map(c=>c.id),index=new Map(ids.map((id,i)=>[id,i]));
 const distance=ids.map((_,i)=>ids.map((__,j)=>i===j?0:Infinity));
 for(const [a,b,c] of edges)if(index.has(a)&&index.has(b))distance[index.get(a)][index.get(b)]=distance[index.get(b)][index.get(a)]=c;
 for(let k=0;k<ids.length;k++)for(let i=0;i<ids.length;i++)for(let j=0;j<ids.length;j++)distance[i][j]=Math.min(distance[i][j],distance[i][k]+distance[k][j]);
 const result={ids,index,distance};if(topologyCache.size>=80)topologyCache.clear();topologyCache.set(key,result);return result;
}
export function plannerBuildCost(g,p,id){
 const net=networkCosts(g),i=net.index.get(id);if(i===undefined||p.cities.includes(id)||p.cities.length>=22)return null;
 const occupancy=g.players.filter(o=>o.cities.includes(id)).length;if(occupancy>=g.step)return null;
 const connection=p.cities.length?Math.min(...p.cities.map(c=>net.distance[net.index.get(c)][i])):0;
 return Number.isFinite(connection)?{total:10+occupancy*5+connection,connection}:null;
}
function cheapest(g,cities,cash){return networkCosts(g).ids.map(id=>({id,cost:plannerBuildCost(g,{cities},id)?.total??Infinity})).filter(o=>o.cost<=cash).sort((a,b)=>a.cost-b.cost||a.id.localeCompare(b.id));}
function route(g,p,cash,count,first=null){
 const cities=[...p.cities],builds=[];let remaining=cash;
 while(cities.length<count){const list=cheapest(g,cities,remaining),row=first&&builds.length===0?list.find(o=>o.id===first):list[0];if(!row)break;builds.push(row.id);cities.push(row.id);remaining-=row.cost;}
 return {cities,builds,cash:remaining,cost:cash-remaining};
}
function routes(g,p,cash,count,width=4,routeBeam=false){
 const candidates=cheapest(g,p.cities,cash),selected=p.cities.length?candidates.slice(0,width):candidates;
 const greedy=[route(g,p,cash,count),...selected.map(c=>route(g,p,cash,count,c.id))];
 if(!routeBeam||!p.cities.length||count-p.cities.length<2||width<3)return greedy;
 // Retain the old paths, and add a small joint-expansion beam. A cheap first
 // city can be a dead end; compare complete routes rather than just that price.
 let beam=[{cities:[...p.cities],builds:[],cash,cost:0}];const completed=[];
 while(beam.length){const next=new Map();
  for(const path of beam){const choices=cheapest(g,path.cities,path.cash).slice(0,3);
   if(path.cities.length>=count||!choices.length){completed.push(path);continue;}
   for(const row of choices){const proposal={cities:[...path.cities,row.id],builds:[...path.builds,row.id],cash:path.cash-row.cost,cost:path.cost+row.cost},key=[...proposal.cities].sort().join(',');
    if(!next.has(key)||proposal.cash>next.get(key).cash)next.set(key,proposal);
   }
  }
  beam=[...next.values()].sort((a,b)=>a.cost-b.cost||a.builds.join(',').localeCompare(b.builds.join(','))).slice(0,width);
 }
 return [...greedy,...completed];
}
export function expansionPlans(g,p,cash,targets,{width=4,completeTargets=false,routeBeam=false,cache=new Map()}={}){
 const maximum=Math.max(p.cities.length,...targets),counts=completeTargets?[maximum]:targets,unique=new Map();
 for(const count of new Set(counts)){const key=p.cities.join(',')+':'+cash+':'+count+':'+width+':'+Number(routeBeam);
  if(!cache.has(key))cache.set(key,count===p.cities.length?[{cities:p.cities,builds:[],cash,cost:0}]:routes(g,p,cash,count,width,routeBeam));
  for(const path of cache.get(key)){
   if(!completeTargets){const key=path.cities.join(',');if(!unique.has(key)||path.cash>unique.get(key).cash)unique.set(key,path);continue;}
   const sizes=completeTargets?Array.from({length:path.builds.length+1},(_,i)=>i):[path.builds.length];
   for(const length of sizes){const builds=path.builds.slice(0,length),cities=[...p.cities];let cost=0;
    // Prefixes are priced with the same shortest-path/occupancy rules as real
    // construction; no proportional approximation to a longer route's cost.
    for(const id of builds){cost+=plannerBuildCost(g,{cities},id).total;cities.push(id);}
    const row={cities,builds,cash:cash-cost,cost},key=cities.join(',');
    if(!unique.has(key)||row.cash>unique.get(key).cash)unique.set(key,row);
   }
  }
 }
 return [...unique.values()];
}
function batches(plants){
 const key=[...plants].sort((a,b)=>a-b).join(',');if(batchCache.has(key))return batchCache.get(key);
 let rows=[{fuel:zeros(),power:0,units:[]}];
 for(const id of plants){const c=PLANTS[id],next=[...rows];for(const row of rows)for(let coal=0;coal<=(c.type==='hybrid'?c.fuel:0);coal++){
  const fuel={...row.fuel};if(c.type==='hybrid'){fuel.coal+=coal;fuel.oil+=c.fuel-coal;}else if(c.fuel)fuel[c.type]+=c.fuel;
  next.push({fuel,power:row.power+c.power,units:[...row.units,{plant:id,coal}]});
 }rows=next;}
 const unique=new Map();for(const row of rows){const k=RESOURCES.map(r=>row.fuel[r]).join(',');if(!unique.has(k)||unique.get(k).power<row.power)unique.set(k,row);}
 rows=[...unique.values()];if(batchCache.size>=1000)batchCache.clear();batchCache.set(key,rows);return rows;
}
function fueledCapacity(p){return Math.max(0,...batches(p.plants).filter(b=>RESOURCES.every(r=>b.fuel[r]<=p.fuel[r])).map(b=>b.power));}
function compareFinal(a,b){return a.powered-b.powered||a.cash-b.cash||a.cities-b.cities;}
function rivalProjection(g,id){
 return g.players.filter(p=>p.id!==id).map(p=>{
  const canBuild=g.phase!=='building'||g.turns.includes(p.id),power=g.phase==='building'?fueledCapacity(p):sumPower(p.plants);
  // Crossing the end threshold does not finish this player's building turn or
  // prevent later players from expanding. Compare their full fueled capacity.
  const built=canBuild?route(g,p,p.cash,Math.min(22,Math.max(p.cities.length,power))):{cities:p.cities,cash:p.cash};
  return {id:p.id,powered:Math.min(built.cities.length,power),cities:built.cities.length,cash:built.cash};
 });
}
// A public forecast, not a claim about the opponents' actual future decisions.
// Later builders see the actor's new occupancy and each preceding builder.
export function projectedRivalsAfterPlan(g,p,path){
 if(g.phase!=='building')return rivalProjection(g,p.id);
 let next={...g,players:g.players.map(o=>o.id===p.id?{...o,cities:path.cities,cash:path.cash}:o)};
 for(const id of g.turns??[]){if(id===p.id)continue;const rival=next.players.find(o=>o.id===id);if(!rival)continue;
  const built=route(next,rival,rival.cash,Math.min(22,Math.max(rival.cities.length,fueledCapacity(rival))));
  next={...next,players:next.players.map(o=>o.id===id?{...o,cities:built.cities,cash:built.cash}:o)};
 }
 return next.players.filter(o=>o.id!==p.id).map(o=>({id:o.id,powered:Math.min(o.cities.length,fueledCapacity(o)),cities:o.cities.length,cash:o.cash}));
}
export function economicPlan(g,p,{allowBuy=g.phase!=='building',profile={},model=null,width=4,routingCache=new Map(),frontierCache=new Map()}={}){
 const cfg={...defaults,...profile},end=CONFIG[g.players.length].end,capacity=sumPower(p.plants),rivalMax=Math.max(0,...g.players.filter(o=>o.id!==p.id).map(o=>o.cities.length));
 const nearingEnd=Math.max(p.cities.length,rivalMax)>=end-3,horizon=nearingEnd?1.2:cfg.horizon,rivals=nearingEnd||p.cash>130?rivalProjection(g,p.id):[];
 let best=null;const shortlist=[],rivalAfterstates=new Map();
 for(const batch of batches(p.plants)){
  const missing=Object.fromEntries(RESOURCES.map(r=>[r,Math.max(0,batch.fuel[r]-p.fuel[r])]));if(!allowBuy&&RESOURCES.some(r=>missing[r]))continue;
  let spend=0,valid=true;for(const r of RESOURCES){if(!missing[r])continue;const cost=resourcePrice(g,r,missing[r]);if(!Number.isFinite(cost)){valid=false;break;}spend+=cost;}
  const fuel=Object.fromEntries(RESOURCES.map(r=>[r,p.fuel[r]+missing[r]]));if(!valid||spend>p.cash||!fits(p.plants,fuel))continue;
  const actualCapacity=fueledCapacity({...p,fuel});
  const max=Math.min(22,Math.max(p.cities.length,batch.power)),targets=[p.cities.length,max,Math.max(p.cities.length,max-1)];
  if(nearingEnd||p.cash>130)targets.push(end);
  const paths=expansionPlans(g,p,p.cash-spend,targets,{width,completeTargets:cfg.completeTargets,routeBeam:cfg.routeBeam,cache:routingCache});
   for(const path of paths){
    const frontierKey=path.cities.join(',')+':'+path.cash;
    if(!frontierCache.has(frontierKey))frontierCache.set(frontierKey,cheapest(g,path.cities,path.cash)[0]?.cost??40);
    const powered=Math.min(batch.power,path.cities.length),fuelCost=RESOURCES.reduce((n,r)=>n+batch.fuel[r]*replacementPrice(g,r),0),frontier=frontierCache.get(frontierKey);
    let score=path.cash+income(powered)+(income(powered)-fuelCost)*(horizon-1)+Math.min(capacity,end,path.cities.length+2)*cfg.capacityValue-frontier*cfg.frontierValue;
    const own={powered:Math.min(path.cities.length,actualCapacity),cash:path.cash,cities:path.cities.length};
    const progressWeight=Number.isFinite(cfg.progressWeight)?Math.max(0,Math.min(40,cfg.progressWeight)):0;score+=powered*progressWeight;
    let finalRivals=rivals;
    if(cfg.endgameAfterstate&&g.phase==='building'&&(nearingEnd||path.cities.length>=end||rivals.some(r=>r.cities>=end))){const key=path.cities.join(',')+':'+path.cash;if(!rivalAfterstates.has(key))rivalAfterstates.set(key,projectedRivalsAfterPlan(g,p,path));finalRivals=rivalAfterstates.get(key);}
    if(path.cities.length>=end)score+=(finalRivals.every(r=>compareFinal(own,r)>=0)?100000:-100000)+own.powered*100+own.cash*.1;
    else if(finalRivals.some(r=>r.cities>=end))score+=own.powered*180+own.cash*.12;
    const candidate={...path,missing,spend,powered,units:batch.units,score,capacity,fuel};
    if(!best||score>best.score+1e-8||(Math.abs(score-best.score)<1e-8&&path.cash>best.cash))best=candidate;
    if(model){const signature=path.cities.join(',')+':'+RESOURCES.map(r=>fuel[r]).join(',');
     const previous=shortlist.findIndex(row=>row.signature===signature);
     if(previous<0||candidate.score>shortlist[previous].candidate.score){if(previous>=0)shortlist.splice(previous,1);shortlist.push({signature,candidate});shortlist.sort((a,b)=>b.candidate.score-a.candidate.score);shortlist.splice(12);}
    }
   }
 }
 // A bounded network shortlist can change the chosen feasible plan. Normalize
 // each projection to the same building-stage afterstate, including the other
 // players' completed turns; terminal rule scores dominate neural preferences.
 if(best&&model){best=null;for(const {candidate} of shortlist){const projected={...p,cash:candidate.cash,cities:candidate.cities,fuel:candidate.fuel},view={...g,phase:'building',resources:Object.fromEntries(RESOURCES.map(r=>[r,g.resources[r]-candidate.missing[r]])),players:g.players.map(o=>o.id===p.id?projected:o)};
   const rated={...candidate,score:candidate.score+learnedValue('power-grid',view,p.id,model)*cfg.networkWeight};
   if(!best||rated.score>best.score+1e-8||Math.abs(rated.score-best.score)<1e-8&&rated.cash>best.cash)best=rated;
  }}
 return best??{cities:p.cities,builds:[],cash:p.cash,missing:zeros(),spend:0,powered:0,score:-Infinity,units:[],capacity};
}
function keepFuel(p,plants,old){
 let best=retainedFuel(plants,p.fuel);const removed=keep=>Object.fromEntries(RESOURCES.map(r=>[r,p.fuel[r]-keep[r]]));if(fits([old],removed(best)))return best;
 let score=-1;function visit(i,keep){if(i===RESOURCES.length){if(!fits(plants,keep)||!fits([old],removed(keep)))return;const v=RESOURCES.reduce((n,r)=>n+keep[r],0);if(v>score){score=v;best={...keep};}return;}const r=RESOURCES[i];for(let n=0;n<=p.fuel[r];n++){keep[r]=n;visit(i+1,keep);}}
 visit(0,{});return best;
}
function replacement(g,p,newPlant,cost,options){
 const all=[...p.plants,newPlant],oldOptions=all.length>CONFIG[g.players.length].plants?p.plants:[null];let best=null;
 for(const old of oldOptions){const plants=old===null?all:all.filter(n=>n!==old),fuel=old===null?p.fuel:keepFuel(p,plants,old),next={...p,cash:p.cash-cost,plants,fuel},plan=economicPlan(g,next,{...options,width:2});
  if(!best||plan.score>best.value)best={value:plan.score,old,keep:fuel,plan,player:next};
 }return best;
}
function minimalPlantFuelCost(g,p,id){
 const possible=batches([id]).filter(b=>b.power===PLANTS[id].power).map(b=>RESOURCES.reduce((n,r)=>{const missing=Math.max(0,b.fuel[r]-(p.fuel[r]??0));return n+(missing?resourcePrice(g,r,missing):0);},0));
 return Math.min(...possible);
}
export function firstRoundBidCap(g,p,id){
 if(g.round!==1)return Infinity;const plant=PLANTS[id],fuel=minimalPlantFuelCost(g,p,id),firstCity=cheapest(g,p.cities,p.cash)[0]?.cost??10;
 const sustainable=Math.max(0,p.cash-firstCity-fuel),alternatives=actualMarket(g).filter(n=>n!==id&&n<=p.cash);
 const comparable=alternatives.map(n=>n+(minimalPlantFuelCost(g,p,n)-fuel)*2+Math.max(0,plant.power-PLANTS[n].power)*16+(plant.type==='hybrid'?2:0));
 const opportunity=comparable.length?Math.min(...comparable):id+6;
 return Math.floor(Math.min(sustainable,Math.max(id+2,opportunity)));
}
function auctionAction(g,p,options){
 const base=economicPlan(g,p,{...options,width:2}),end=CONFIG[g.players.length].end,current=sumPower(p.plants);
 const funding=g.round===1?20:Math.min(35,Math.max(12,(cheapest(g,p.cities,p.cash)[0]?.cost??15)+4));
 const evaluate=(plant,amount)=>{const result=replacement(g,p,plant,amount,options),limit=g.round>=7?end:Math.min(end,p.cities.length+5),useful=Math.max(0,Math.min(limit,result.plan.capacity)-Math.min(limit,current));
  if(options.profile?.auctionDiscipline&&g.round===1&&amount>firstRoundBidCap(g,p,plant))return {...result,improvement:-Infinity};
  const unfunded=amount>p.cash-funding&&g.round>1?40:0;
  return {...result,improvement:result.value-base.score+useful*(g.round<4?1:g.round<7?4:12)+(result.plan.powered-base.powered)*3-unfunded};
 };
 if(g.auction){const amount=g.auction.bid+1;if(amount>p.cash)return {type:'pass'};return evaluate(g.auction.plant,amount).improvement>0?{type:'bid',amount}:{type:'pass'};}
 const choices=actualMarket(g).filter(id=>id<=p.cash).map(id=>({id,...evaluate(id,id)})).sort((a,b)=>b.improvement-a.improvement||a.id-b.id),best=choices[0];
 return best&&(g.round===1||best.improvement>2)?{type:'auction',plant:best.id}:{type:'pass'};
}
export function professionalGridAction(g,settings={}){
 const id=actor(g),p=g.players.find(p=>p.id===id);if(!p)return null;
 const model=valueModel('power-grid',settings.valueModel===undefined?true:settings.valueModel),options={profile:settings.profile??GRID_POLICY_PROFILE?.profiles?.[g.players.length]??{},model,routingCache:new Map(),frontierCache:new Map()};
 if(g.pendingDiscard){let best=null;for(const old of p.plants.filter(n=>n!==g.pendingDiscard.newPlant)){
  const plants=p.plants.filter(n=>n!==old),keep=keepFuel(p,plants,old),plan=economicPlan(g,{...p,plants,fuel:keep},{...options,width:2});if(!best||plan.score>best.score)best={old,keep,score:plan.score};
 }return {type:'discard',plant:best.old,keep:best.keep};}
 if(g.phase==='auction')return auctionAction(g,p,options);
 if(g.phase==='bureaucracy')return {type:'power',units:economicalPowerPlan(g,p).units};
 const plan=economicPlan(g,p,options);
 if(g.phase==='resources'){
  const needed=RESOURCES.filter(r=>plan.missing[r]>0);if(needed.length){const resource=needed.sort((a,b)=>g.resources[a]/plan.missing[a]-g.resources[b]/plan.missing[b]||resourcePrice(g,a)-resourcePrice(g,b))[0];return {type:'buy',resource,quantity:plan.missing[resource]};}
  const refill=mapRefill(g.map)[g.players.length][g.step-1];
  for(const r of RESOURCES){const next={...p.fuel,[r]:p.fuel[r]+1},cost=resourcePrice(g,r),need=p.plants.reduce((n,id)=>n+(PLANTS[id].type===r?PLANTS[id].fuel:0),0);
   const rivals=g.players.filter(o=>o.id!==p.id).reduce((n,o)=>n+o.plants.reduce((s,id)=>s+(PLANTS[id].type===r?PLANTS[id].fuel:0),0),0);
   if(need>0&&p.fuel[r]<need*2&&rivals>refill[RESOURCES.indexOf(r)]&&cost<=2&&plan.cash>=cost+15&&fits(p.plants,next))return {type:'buy',resource:r,quantity:1};
  }return {type:'pass'};
 }
 if(g.phase==='building')return plan.builds.length?{type:'build',city:plan.builds[0]}:{type:'pass'};
 return fallback(g,'master',{valueModel:null});
}
