import {GOODS,LABELS,PORTS,LINKS} from './data.mjs';
export class IslandError extends Error{}
const check=(ok,message)=>{if(!ok)throw new IslandError(message);};
const port=id=>PORTS.find(p=>p.id===id);
const player=(g,id)=>g.players.find(p=>p.id===id);
const record=(g,text)=>{g.log.push({round:g.round,text});if(g.log.length>350)g.log.shift();};
export const islandActor=g=>g.phase==='playing'?g.order[g.turn]:null;
const home=['A','D','G','I'];
export function createIsland(seats){check(seats.length>=2&&seats.length<=4,'需要 2–4 位玩家');check(new Set(seats.map(s=>s.id)).size===seats.length,'玩家编号重复');const g={kind:'island-trade',phase:'playing',round:1,maxRounds:12,target:14,wind:GOODS[0],order:seats.map(s=>s.id),turn:0,actions:2,players:seats.map((s,i)=>({id:s.id,name:s.name,ship:home[i],coins:8,goods:{timber:2,ore:1,spice:1,cloth:1},posts:[],beacons:[],delivered:[],renown:0})),posts:{},beacons:[],log:[],ranking:[]};record(g,'群岛商路开局。每位船长有两次行动，信风每轮改变。');return g;}
function finish(g){g.phase='finished';g.actions=0;g.ranking=g.players.map(p=>({id:p.id,renown:p.renown,coins:p.coins,ports:p.posts.length})).sort((a,b)=>b.renown-a.renown||b.coins-a.coins||b.ports-a.ports);record(g,`航季结束：${player(g,g.ranking[0].id).name} 获胜。`);}
function nextTurn(g){g.turn++;if(g.turn>=g.order.length){g.turn=0;g.round++;if(g.round>g.maxRounds){g.round=g.maxRounds;finish(g);return;}g.wind=GOODS[(g.round-1)%GOODS.length];record(g,`第 ${g.round} 轮开始；信风偏爱${LABELS[g.wind]}。`);}g.actions=2;const p=player(g,islandActor(g));p.coins+=p.posts.length;if(p.posts.length)record(g,`${p.name} 的商站带来 ${p.posts.length} 枚海币。`);}
export function islandOptions(g,id){if(islandActor(g)!==id)return [];const p=player(g,id),here=port(p.ship),options=[{type:'end',label:'结束本回合'}];for(const [a,b] of LINKS){const to=a===p.ship?b:b===p.ship?a:null;if(to)options.push({type:'sail',to,label:`航行至${port(to).name}`});}options.push({type:'gather',label:`采集${LABELS[here.good]}${g.wind===here.good?' ×2':''}`});for(const r of GOODS){if(p.coins>=3)options.push({type:'buy',resource:r,label:`买入${LABELS[r]} · 3 海币`});if(p.goods[r]>0)options.push({type:'sell',resource:r,label:`卖出${LABELS[r]} · ${here.wants.includes(r)?3:2} 海币`});}if(!g.posts[here.id]&&p.goods.timber>=2&&p.goods.ore>=1&&p.coins>=4)options.push({type:'post',label:'建立商站 · 木材×2 矿石×1 海币×4'});if(g.posts[here.id]===id&&!g.beacons.includes(here.id)&&p.goods.ore>=1&&p.goods.cloth>=1&&p.coins>=4)options.push({type:'beacon',label:'点亮灯塔 · 矿石×1 织布×1 海币×4'});if(!p.delivered.includes(here.id)&&here.wants.every(r=>p.goods[r]>0))options.push({type:'deliver',label:`履行${here.name}订单 · ${here.wants.map(r=>LABELS[r]).join('＋')}`});return options;}
export function applyIsland(state,id,action){const g=structuredClone(state),p=player(g,id);check(p&&islandActor(g)===id,'还没有轮到你');check(action&&typeof action.type==='string','操作无效');const option=islandOptions(g,id).find(o=>o.type===action.type&&(o.to??null)===(action.to??null)&&(o.resource??null)===(action.resource??null));check(option,'当前不能执行此操作');if(action.type==='end'){record(g,`${p.name} 结束回合。`);nextTurn(g);return g;}const here=port(p.ship);
 if(action.type==='sail'){p.ship=action.to;record(g,`${p.name} 航向${port(p.ship).name}。`);}
 else if(action.type==='gather'){const n=g.wind===here.good?2:1;p.goods[here.good]+=n;record(g,`${p.name} 在${here.name}取得${LABELS[here.good]} ×${n}。`);}
 else if(action.type==='buy'){p.coins-=3;p.goods[action.resource]++;record(g,`${p.name} 买入一份${LABELS[action.resource]}。`);}
 else if(action.type==='sell'){p.goods[action.resource]--;const n=here.wants.includes(action.resource)?3:2;p.coins+=n;record(g,`${p.name} 卖出一份${LABELS[action.resource]}，收入 ${n} 海币。`);}
 else if(action.type==='post'){p.goods.timber-=2;p.goods.ore--;p.coins-=4;p.posts.push(here.id);p.renown+=2;g.posts[here.id]=id;record(g,`${p.name} 在${here.name}建立商站，声望 +2。`);}
 else if(action.type==='beacon'){p.goods.ore--;p.goods.cloth--;p.coins-=4;p.beacons.push(here.id);g.beacons.push(here.id);p.renown+=3;record(g,`${p.name} 点亮${here.name}灯塔，声望 +3。`);}
 else if(action.type==='deliver'){for(const r of here.wants)p.goods[r]--;p.delivered.push(here.id);p.coins+=5;p.renown+=2;record(g,`${p.name} 完成${here.name}订单，海币 +5、声望 +2。`);}
 g.actions--;if(p.renown>=g.target)finish(g);else if(g.actions===0)nextTurn(g);return g;}
export function islandView(g,id){return {...structuredClone(g),options:islandOptions(g,id)};}
