import {recordCitySlot} from './city-slots.mjs';
import {PLANTS,RESOURCES,NAMES,CONFIG,REFILL,PAYMENT,CITIES,EDGES,REGIONS} from './data.mjs';
import {CHINA_REMOVE} from './china.mjs';
import {mapData,mapRefill} from './maps.mjs';
export class GridError extends Error{}
const check=(v,m)=>{if(!v)throw new GridError(m);};
export const emptyFuel=()=>Object.fromEntries(RESOURCES.map(r=>[r,0]));
const total=o=>RESOURCES.reduce((s,r)=>s+o[r],0);
function random(g){g.rng^=g.rng<<13;g.rng^=g.rng>>>17;g.rng^=g.rng<<5;return (g.rng>>>0)/4294967296;}
function shuffle(g,a){for(let i=a.length-1;i>0;i--){const j=Math.floor(random(g)*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const player=(g,id)=>g.players.find(p=>p.id===id);
const log=(g,text)=>{g.log.push({round:g.round,text});if(g.log.length>1200)g.log.shift();};
const sortMarket=g=>g.market.sort((a,b)=>a-b);
function order(g){g.order.sort((a,b)=>player(g,b).cities.length-player(g,a).cities.length||Math.max(0,...player(g,b).plants)-Math.max(0,...player(g,a).plants));}
export function validRegions(regions,n,map='germany'){const {cities,edges,regions:options}=mapData(map);if(!Array.isArray(regions)||regions.length!==CONFIG[n]?.regions||new Set(regions).size!==regions.length||regions.some(r=>!options.some(x=>x.id===r)))return false;const active=cities.filter(c=>regions.includes(c.region)).map(c=>c.id),seen=new Set([active[0]]);for(let i=0;i<active.length;i++)for(const [a,b] of edges)if(active.includes(a)&&active.includes(b)&&(seen.has(a)||seen.has(b))){seen.add(a);seen.add(b);}return seen.size===active.length;}
export function createGrid(seats,{seed=Date.now(),regions,map='germany'}={}){
 check(CONFIG[seats.length],'需要 2–6 位玩家');check(['germany','china','north-america'].includes(map),'地图无效');check(new Set(seats.map(s=>s.id)).size===seats.length,'玩家编号重复');regions??=mapData(map).regions.slice(0,CONFIG[seats.length].regions).map(r=>r.id);check(validRegions(regions,seats.length,map),'请选择规定数量且连通的区域');
 const china=map==='china';const g={rules:china?'china-adaptation-2008':'classic-2009',schema:2,map,rng:(seed>>>0)||1,round:1,step:1,phase:'auction',regions,players:seats.map(s=>({id:s.id,name:s.name,ai:s.ai??null,cash:50,plants:[],fuel:emptyFuel(),cities:[],powered:0})),order:seats.map(s=>s.id),market:china?[]:[3,4,5,6,7,8,9,10],resources:china?{coal:12,oil:12,garbage:6,uranium:0}:{coal:24,oil:18,garbage:6,uranium:2},supply:china?{coal:12,oil:12,garbage:18,uranium:12}:{coal:0,oil:6,garbage:18,uranium:10},resourcePurchases:{},done:[],bought:[],auction:null,pendingDiscard:null,pendingStep3:false,log:[]};
 shuffle(g,g.order);if(china){g.removed=CHINA_REMOVE[seats.length].slice();const available=Object.keys(PLANTS).map(Number).filter(n=>!g.removed.includes(n));const low=available.filter(n=>n<=30).sort((a,b)=>a-b),middle=shuffle(g,[...available.filter(n=>n>=31&&n<=35),99]),high=shuffle(g,available.filter(n=>n>=36));g.deck=[...low,...middle,...high];g.market=g.deck.splice(0,Math.max(3,seats.length));log(g,'中国玩法开局：电厂依编号出场，资源供应较紧。城市网络为本站原创示意图。');}
 else{g.deck=shuffle(g,Object.keys(PLANTS).map(Number).filter(n=>n>10&&n!==13));g.removed=g.deck.splice(0,CONFIG[seats.length].remove);g.deck.unshift(13);g.deck.push(99);log(g,map==='north-america'?'北美原创城市网络开局：使用经典电厂与资源规则，连接费用为本站设计。':'经典版开局：每家公司获得 50 Elektro。');}return g;
}
export function actor(g){if(g.phase==='finished')return null;if(g.pendingDiscard)return g.pendingDiscard.id;if(g.auction)return g.auction.turn;return g.phase==='auction'?g.order.find(id=>!g.done.includes(id))??null:g.turns[0]??null;}
export const actualMarket=g=>g.market.filter(n=>n!==99).slice(0,g.map==='china'?g.market.length:g.step===3?6:4);
function lowLimit(g){return Math.max(...g.players.map(p=>p.cities.length));}
function draw(g){
 if(g.map==='china'){if(!g.deck.length)return;const id=g.deck.shift();if(id===99){g.pendingStep3=true;log(g,'抽到第三阶段卡：本轮结算时进入第三阶段。');return;}g.market.push(id);sortMarket(g);return;}
 while(g.deck.length){const id=g.deck.shift();if(id===99){g.pendingStep3=true;shuffle(g,g.deck);if(g.phase==='auction'){g.market.push(99);sortMarket(g);}else{g.removed.push(g.market.shift());}log(g,'抽到第三阶段卡：下一游戏阶段开始进入第三阶段。');return;}
  if(id<=lowLimit(g)){g.removed.push(id);continue;}g.market.push(id);sortMarket(g);return;}
}
function removeLow(g){const id=g.market.shift();if(id!==undefined)g.removed.push(id);draw(g);}
function cleanMarket(g){if(g.map==='china')return;let guard=0;while(g.market[0]<=lowLimit(g)&&guard++<50)removeLow(g);}
function enterStep3(g){if(!g.pendingStep3)return;if(g.market.includes(99)){g.market=g.market.filter(n=>n!==99);g.removed.push(g.market.shift());}g.step=3;g.pendingStep3=false;log(g,'进入第三阶段：全部市场电厂可竞拍，每城允许三家公司。');}
function finishAuction(g){if(g.map==='china'&&!g.market.length)for(const id of g.order)if(!g.done.includes(id))g.done.push(id);if(g.done.length<g.players.length)return;if(!g.bought.length&&g.map!=='china')removeLow(g);if(g.round===1)order(g);if(g.map!=='china')enterStep3(g);g.phase='resources';g.turns=[...g.order].reverse();}
function settleAuction(g){const a=g.auction,p=player(g,a.high);p.cash-=a.bid;p.plants.push(a.plant);p.plants.sort((a,b)=>a-b);g.market=g.market.filter(n=>n!==a.plant);g.bought.push(p.id);g.done.push(p.id);log(g,`${p.name} 以 ${a.bid} 买下 ${a.plant} 号电厂。`);g.auction=null;if(g.map!=='china'||g.step===3)draw(g);cleanMarket(g);if(p.plants.length>CONFIG[g.players.length].plants)g.pendingDiscard={id:p.id,newPlant:a.plant};else finishAuction(g);}
function nextBidder(g,after){const a=g.auction,ids=g.players.map(p=>p.id),start=ids.indexOf(after);for(let i=1;i<=ids.length;i++){const id=ids[(start+i)%ids.length];if(a.active.includes(id)&&id!==a.high){a.turn=id;return;}}settleAuction(g);}
export function capacity(plants){const cap={...emptyFuel(),hybrid:0};for(const id of plants){const c=PLANTS[id];if(c.fuel)cap[c.type]+=c.fuel*2;}return cap;}
export function fits(plants,fuel){const c=capacity(plants);return RESOURCES.every(r=>Number.isSafeInteger(fuel[r])&&fuel[r]>=0)&&fuel.garbage<=c.garbage&&fuel.uranium<=c.uranium&&Math.max(0,fuel.coal-c.coal)+Math.max(0,fuel.oil-c.oil)<=c.hybrid;}
export function retainedFuel(plants,fuel){const f={...fuel},c=capacity(plants);f.garbage=Math.min(f.garbage,c.garbage);f.uranium=Math.min(f.uranium,c.uranium);f.coal=Math.min(f.coal,c.coal+c.hybrid);f.oil=Math.min(f.oil,c.oil+Math.max(0,c.hybrid-Math.max(0,f.coal-c.coal)));return f;}
export function resourcePrice(g,r,quantity=1){if(!RESOURCES.includes(r)||!Number.isSafeInteger(quantity)||quantity<1||quantity>g.resources[r])return Infinity;const slots=r==='uranium'?[1,2,3,4,5,6,7,8,10,12,14,16]:Array.from({length:24},(_,i)=>Math.floor(i/3)+1);let price=0;for(let i=0;i<quantity;i++)price+=slots[slots.length-g.resources[r]+i];return price;}
export function buildCost(g,p,id){const {cities,edges}=mapData(g.map);const c=cities.find(c=>c.id===id);if(!c||!g.regions.includes(c.region)||p.cities.includes(id)||p.cities.length>=22)return null;const occupied=g.players.filter(p=>p.cities.includes(id)).length;if(occupied>=g.step)return null;const house=10+5*occupied;if(!p.cities.length)return {total:house,house,connection:0,path:[id]};
 const active=cities.filter(c=>g.regions.includes(c.region)).map(c=>c.id),dist=Object.fromEntries(active.map(id=>[id,Infinity])),paths={};for(const x of p.cities){dist[x]=0;paths[x]=[x];}const unseen=new Set(active);while(unseen.size){const u=[...unseen].sort((a,b)=>dist[a]-dist[b])[0];if(!Number.isFinite(dist[u]))break;unseen.delete(u);if(u===id)return {total:house+dist[u],house,connection:dist[u],path:paths[u]};for(const [a,b,w] of edges){const v=a===u?b:b===u?a:null;if(v&&unseen.has(v)&&dist[u]+w<dist[v]){dist[v]=dist[u]+w;paths[v]=[...paths[u],v];}}}return null;
}
export function production(p,units){check(Array.isArray(units)&&units.length<=p.plants.length,'请选择要运行的电厂');const used=emptyFuel(),seen=new Set();let power=0;for(const u of units){check(u&&p.plants.includes(u.plant)&&!seen.has(u.plant),'电厂不存在或重复选择');seen.add(u.plant);const c=PLANTS[u.plant];if(c.type==='hybrid'){check(Number.isSafeInteger(u.coal)&&u.coal>=0&&u.coal<=c.fuel,'混合电厂的煤用量无效');used.coal+=u.coal;used.oil+=c.fuel-u.coal;}else if(c.fuel)used[c.type]+=c.fuel;power+=c.power;}check(RESOURCES.every(r=>used[r]<=p.fuel[r]),'燃料不足，电厂必须足额消耗资源');return {used,power,powered:Math.min(power,p.cities.length)};}
export function powerPlans(p){const plans=[];function visit(i,units){if(i===p.plants.length){try{plans.push({...production(p,units),units});}catch{}return;}visit(i+1,units);const id=p.plants[i],c=PLANTS[id];for(let k=0;k<=(c.type==='hybrid'?c.fuel:0);k++)visit(i+1,[...units,{plant:id,coal:k}]);}visit(0,[]);return plans.sort((a,b)=>b.powered-a.powered||total(a.used)-total(b.used)||a.power-b.power);}
function finishGame(g){g.phase='finished';g.ranking=g.players.map(p=>({id:p.id,powered:powerPlans(p)[0].powered,cash:p.cash,cities:p.cities.length})).sort((a,b)=>b.powered-a.powered||b.cash-a.cash||b.cities-a.cities);const first=g.ranking[0];g.winners=g.ranking.filter(p=>p.powered===first.powered&&p.cash===first.cash&&p.cities===first.cities).map(p=>p.id);log(g,`游戏结束：${g.winners.map(id=>player(g,id).name).join('、')}获胜。`);}
function nextTurn(g){g.turns.shift();if(g.turns.length)return;if(g.phase==='resources'){g.phase='building';g.turns=[...g.order].reverse();return;}if(g.phase==='building'){
  if(g.players.some(p=>p.cities.length>=CONFIG[g.players.length].end)){finishGame(g);return;}
  if(g.map!=='china')enterStep3(g);if(g.step===1&&lowLimit(g)>=CONFIG[g.players.length].step2){g.step=2;removeLow(g);cleanMarket(g);if(g.map!=='china')enterStep3(g);log(g,'进入第二阶段，每城允许两家公司。');}
  g.phase='bureaucracy';g.turns=[...g.order];return;}
 if(g.phase==='bureaucracy'){
  const refill=mapRefill(g.map)[g.players.length][g.step-1];RESOURCES.forEach((r,i)=>{const n=Math.min(refill[i],g.supply[r],(r==='uranium'?12:24)-g.resources[r]);g.supply[r]-=n;g.resources[r]+=n;});
  if(g.map==='china'){
   if(g.step===3)removeLow(g);
   else{const minDraw=g.players.length<=3?1:g.players.length<=5?2:3,target=g.players.length===2?2:g.players.length-1;for(let i=0;i<minDraw&&!g.pendingStep3;i++)draw(g);while(g.market.length<target&&g.deck.length&&!g.pendingStep3)draw(g);if(g.pendingStep3){g.step=3;g.pendingStep3=false;const low=g.market.shift();if(low!==undefined)g.removed.push(low);while(g.market.length<4&&g.deck.length)draw(g);log(g,'中国玩法进入第三阶段：市场保持四座电厂。');}else while(g.market.length>target)g.removed.push(g.market.shift());}
  }else{if(g.step===3)removeLow(g);else{const high=g.market.pop();if(high!==undefined)g.deck.push(high);draw(g);}enterStep3(g);cleanMarket(g);}
  g.round++;g.phase='auction';g.done=[];g.bought=[];g.resourcePurchases={};order(g);log(g,`第 ${g.round} 轮开始，按城市数和最大电厂重排顺位。`);
 }
}
export function applyGrid(state,id,action){const g=structuredClone(state),p=player(g,id);check(p,'玩家不存在');check(action&&typeof action.type==='string','无效操作');check(g.phase!=='finished','对局已结束');check(actor(g)===id,'还没有轮到你');const a=action;
 if(g.pendingDiscard){
  check(a.type==='discard','请先淘汰一座旧电厂');
  check(p.plants.includes(a.plant)&&a.plant!==g.pendingDiscard.newPlant,'必须淘汰此前持有的电厂');
  const plants=p.plants.filter(n=>n!==a.plant),keep=a.keep??retainedFuel(plants,p.fuel);
  check(keep&&fits(plants,keep)&&RESOURCES.every(r=>keep[r]<=p.fuel[r]),'保留的燃料超过新仓储容量或现有数量');
  const removed=Object.fromEntries(RESOURCES.map(r=>[r,p.fuel[r]-keep[r]]));
  check(fits([a.plant],removed),'只能退回淘汰电厂能够储存的燃料');
  for(const r of RESOURCES)g.supply[r]+=removed[r];
  p.fuel={...keep};p.plants=plants;g.removed.push(a.plant);g.pendingDiscard=null;
  log(g,`${p.name} 淘汰 ${a.plant} 号电厂。`);finishAuction(g);return g;
 }
 if(g.phase==='auction'){
  if(g.auction){const auction=g.auction;if(a.type==='bid'){check(Number.isSafeInteger(a.amount)&&a.amount>auction.bid&&a.amount<=p.cash,'出价需为更高的整数且不能超过现金');auction.bid=a.amount;auction.high=id;log(g,`${p.name} 出价 ${a.amount}。`);}else if(a.type==='pass'){auction.active=auction.active.filter(x=>x!==id);log(g,`${p.name} 退出本次竞拍。`);}else throw new GridError('请加价或退出竞拍');nextBidder(g,id);
  }else if(a.type==='auction'){check(actualMarket(g).includes(a.plant),'只能选择当前市场中的电厂');const amount=a.amount??a.plant;check(Number.isSafeInteger(amount)&&amount>=a.plant&&amount<=p.cash,'起拍价不能低于电厂编号或超过现金');g.auction={plant:a.plant,bid:amount,high:id,active:g.players.map(p=>p.id).filter(x=>!g.done.includes(x)),turn:id};log(g,`${p.name} 发起 ${a.plant} 号电厂竞拍，出价 ${amount}。`);nextBidder(g,id);
  }else if(a.type==='pass'){check(g.round>1,'第一轮必须购买电厂');g.done.push(id);log(g,`${p.name} 放弃本轮购买电厂。`);finishAuction(g);}else throw new GridError('请发起竞拍或放弃本轮');
 }else if(g.phase==='resources'){
  if(a.type==='buy'){const cost=resourcePrice(g,a.resource,a.quantity);check(Number.isFinite(cost)&&cost<=p.cash,'资源不足或现金不足');const f={...p.fuel,[a.resource]:p.fuel[a.resource]+a.quantity};check(fits(p.plants,f),'电厂不能存储这些资源（最多两轮用量）');const capacity=a.resource==='uranium'?12:24,start=capacity-g.resources[a.resource];g.resourcePurchases??={};g.resourcePurchases[id]??=[];for(let i=0;i<a.quantity;i++)g.resourcePurchases[id].push({resource:a.resource,index:start+i});p.cash-=cost;p.fuel=f;g.resources[a.resource]-=a.quantity;log(g,`${p.name} 花费 ${cost} 购买 ${a.quantity} 份${NAMES[a.resource]}。`);}else if(a.type==='pass')nextTurn(g);else throw new GridError('请购买资源或结束采购');
 }else if(g.phase==='building'){
  if(a.type==='build'){const cost=buildCost(g,p,a.city);check(cost,'该城市暂不可建设');check(cost.total<=p.cash,'现金不足');const city=mapData(g.map).cities.find(c=>c.id===a.city);p.cash-=cost.total;recordCitySlot(g,city,p.id,cost.house);p.cities.push(a.city);log(g,`${p.name} 接入${city.name}，支付 ${cost.total}（连接 ${cost.connection}＋建房 ${cost.house}）。`);cleanMarket(g);}else if(a.type==='pass')nextTurn(g);else throw new GridError('请选择城市或结束建设');
 }else if(g.phase==='bureaucracy'){check(a.type==='power','请选择本轮发电电厂');const result=production(p,a.units);for(const r of RESOURCES){p.fuel[r]-=result.used[r];g.supply[r]+=result.used[r];}p.powered=result.powered;const income=PAYMENT[Math.min(20,result.powered)];p.cash+=income;log(g,`${p.name} 为 ${result.powered} 座城市供电，收入 ${income}。`);nextTurn(g);}
 return g;
}
export function gridView(g){const {deck,rng,removed,...view}=structuredClone(g);return {...view,deckCount:deck.length,removedCount:removed.length};}
