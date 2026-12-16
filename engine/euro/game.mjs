// Two original, deterministic-rule strategy games. State is JSON-serializable for saves.
export class EuroError extends Error{}
const ensure=(ok,message)=>{if(!ok)throw new EuroError(message);};
const GOODS=['wood','ore','cloth'];
export const GOOD_NAMES={wood:'木材',ore:'矿石',cloth:'布料',steel:'钢材',cargo:'货箱'};
export const GUILD_SPOTS=Object.freeze([
 {key:'gather-wood',label:'采木',limit:4},{key:'gather-ore',label:'采矿',limit:4},{key:'gather-cloth',label:'织布',limit:4},
 {key:'mint',label:'委托金',limit:3},{key:'build',label:'建造',limit:3},{key:'contract',label:'交付',limit:3},{key:'study',label:'研习',limit:2},
].map(spot=>Object.freeze(spot)));
const guildLimits=Object.fromEntries(GUILD_SPOTS.map(({key,limit})=>[key,limit]));
const hasGuildSeat=(g,key)=>(g.occupied[key]??0)<guildLimits[key];
export const GUILD_CONTRACTS=[
 {name:'河畔市集',cost:{wood:2,cloth:1},vp:4,coins:2},
 {name:'钟楼修缮',cost:{wood:1,ore:2},vp:5,coins:1},
 {name:'冬季布匹',cost:{cloth:3,ore:1},vp:6,coins:2},
 {name:'学者书房',cost:{wood:2,cloth:2},vp:6,coins:1},
 {name:'铸币工坊',cost:{ore:3,wood:1},vp:7,coins:2},
 {name:'庆典旗帜',cost:{cloth:2,wood:1,ore:1},vp:6,coins:2},
 {name:'山城桥梁',cost:{wood:3,ore:2},vp:9,coins:2},
 {name:'行会礼服',cost:{cloth:3,wood:1},vp:7,coins:1},
 {name:'天文仪器',cost:{ore:2,cloth:2},vp:8,coins:2},
 {name:'交易大厅',cost:{wood:2,ore:2,cloth:1},vp:9,coins:3},
 {name:'运河船坞',cost:{wood:3,ore:1,cloth:1},vp:8,coins:3},
 {name:'王城展馆',cost:{wood:2,ore:2,cloth:2},vp:11,coins:3},
];
export const RAIL_CITIES=[
 {id:'A',name:'枫港',x:12,y:22},{id:'B',name:'石岭',x:30,y:15},{id:'C',name:'麦田',x:49,y:20},
 {id:'D',name:'湖湾',x:75,y:15},{id:'E',name:'山门',x:88,y:32},{id:'F',name:'旧桥',x:20,y:50},
 {id:'G',name:'中枢',x:47,y:48},{id:'H',name:'杉谷',x:73,y:49},{id:'I',name:'南站',x:14,y:78},
 {id:'J',name:'工城',x:45,y:79},{id:'K',name:'海崖',x:83,y:77},
];
export const RAIL_LINKS=[
 {id:'AB',a:'A',b:'B',wood:1,steel:1,coins:2,vp:2},{id:'BC',a:'B',b:'C',wood:1,steel:1,coins:2,vp:2},
 {id:'CD',a:'C',b:'D',wood:2,steel:1,coins:3,vp:3},{id:'DE',a:'D',b:'E',wood:1,steel:1,coins:2,vp:2},
 {id:'AF',a:'A',b:'F',wood:1,steel:1,coins:2,vp:2},{id:'BF',a:'B',b:'F',wood:2,steel:1,coins:2,vp:3},
 {id:'BG',a:'B',b:'G',wood:1,steel:2,coins:3,vp:3},{id:'CG',a:'C',b:'G',wood:1,steel:1,coins:2,vp:2},
 {id:'CH',a:'C',b:'H',wood:2,steel:1,coins:3,vp:3},{id:'DH',a:'D',b:'H',wood:1,steel:1,coins:2,vp:2},
 {id:'EH',a:'E',b:'H',wood:1,steel:1,coins:2,vp:2},{id:'FG',a:'F',b:'G',wood:1,steel:1,coins:2,vp:2},
 {id:'FI',a:'F',b:'I',wood:1,steel:1,coins:2,vp:2},{id:'GJ',a:'G',b:'J',wood:2,steel:1,coins:3,vp:3},
 {id:'GH',a:'G',b:'H',wood:1,steel:2,coins:3,vp:3},{id:'HJ',a:'H',b:'J',wood:2,steel:1,coins:3,vp:3},
 {id:'HK',a:'H',b:'K',wood:1,steel:1,coins:2,vp:2},{id:'IJ',a:'I',b:'J',wood:1,steel:1,coins:2,vp:2},
 {id:'JK',a:'J',b:'K',wood:2,steel:1,coins:3,vp:3},
];
const seat=(g,id)=>g.players.find(p=>p.id===id);
const note=(g,text)=>{g.log.push({round:g.round,text});if(g.log.length>120)g.log.shift();};
const scores=g=>g.players.map(p=>({id:p.id,name:p.name,score:p.vp+(g.kind==='guild'?p.knowledge*2:0),coins:p.coins})).sort((a,b)=>b.score-a.score||b.coins-a.coins);
function nextAction(g){g.placed[g.players[g.turn].id]++;if(Object.values(g.placed).every(n=>n===g.actionsPerRound)){
  if(g.round===g.maxRounds){g.phase='finished';g.ranking=scores(g);note(g,`${g.ranking[0].name} 以 ${g.ranking[0].score} 分赢得本局。`);return;}
  g.round++;g.turn=(g.round-1)%g.players.length;g.placed=Object.fromEntries(g.players.map(p=>[p.id,0]));
  if(g.kind==='guild'){g.occupied={};for(const p of g.players)for(const good of p.workshops)p.goods[good]++;note(g,'新的一轮开始：工坊已自动产出资源。');}
  else note(g,'新的一轮开始：各线路保持归属，货运机会重新开放。');
  return;
 }
 do{g.turn=(g.turn+1)%g.players.length;}while(g.placed[g.players[g.turn].id]>=g.actionsPerRound);
}
export const euroActor=g=>g.phase==='playing'?g.players[g.turn].id:null;
export function createEuro(kind,seats){ensure(['guild','rail'].includes(kind),'游戏类型无效');ensure(seats.length>=2&&seats.length<=4,'需要 2–4 位玩家');ensure(new Set(seats.map(s=>s.id)).size===seats.length,'玩家编号重复');
 const g={kind,phase:'playing',round:1,maxRounds:8,actionsPerRound:kind==='guild'?3:2,turn:0,placed:Object.fromEntries(seats.map(s=>[s.id,0])),players:seats.map((s,i)=>({id:s.id,name:s.name,ai:!!s.ai,coins:kind==='guild'?5:7,vp:0,knowledge:0,goods:kind==='guild'?{wood:2,ore:1,cloth:1}:{wood:2,steel:2,cargo:1},workshops:[],home:['A','D','I','K'][i],delivered:[]})),log:[],ranking:[],occupied:{},market:[0,1,2],drawCursor:3,links:{}};
 note(g,kind==='guild'?'工坊行会开局：八轮，每轮每人派出三名工人。':'山谷铁道开局：八轮，每轮每人执行两次行动。');return g;
}
function costText(cost){return Object.entries(cost).map(([good,n])=>`${GOOD_NAMES[good]}×${n}`).join(' · ');}
function reachable(g,p){const distance={[p.home]:0},queue=[p.home];for(let i=0;i<queue.length;i++){const current=queue[i];for(const link of RAIL_LINKS){if(g.links[link.id]!==p.id)continue;const to=link.a===current?link.b:link.b===current?link.a:null;if(to&&distance[to]===undefined){distance[to]=distance[current]+1;queue.push(to);}}}return distance;}
export function euroOptions(g,id){if(euroActor(g)!==id)return [];const p=seat(g,id);if(g.kind==='guild'){
  const options=[];for(const good of GOODS){const spot='gather-'+good;if(hasGuildSeat(g,spot))options.push({id:spot,type:'gather',good,spot,label:`采集${GOOD_NAMES[good]} ×2`});}
  if(hasGuildSeat(g,'mint'))options.push({id:'mint',type:'mint',spot:'mint',label:'领取委托金 +3'});
  if(hasGuildSeat(g,'build')&&p.workshops.length<3&&p.goods.wood>=2&&p.goods.ore>=1&&p.coins>=3)for(const good of GOODS)options.push({id:'build-'+good,type:'build',good,spot:'build',label:`建造${GOOD_NAMES[good]}工坊 · 2分`});
  if(hasGuildSeat(g,'contract'))for(let i=0;i<g.market.length;i++){const card=GUILD_CONTRACTS[g.market[i]];if(Object.entries(card.cost).every(([good,n])=>p.goods[good]>=n))options.push({id:'contract-'+i,type:'contract',index:i,spot:'contract',label:`交付「${card.name}」 · ${card.vp}分`});}
  if(hasGuildSeat(g,'study')&&p.coins>=3&&p.knowledge<3)options.push({id:'study',type:'study',spot:'study',label:'研习技艺 · 3金币 / 终局2分'});
  options.push({id:'rest',type:'rest',spot:'rest',label:'临时帮工 · 1金币'});return options;
 }
 const options=[{id:'wood',type:'gather',good:'wood',label:'采木 +2'},{id:'steel',type:'gather',good:'steel',label:'炼钢 +2'},{id:'cargo',type:'gather',good:'cargo',label:'装载货箱 +1'},{id:'mint',type:'mint',label:'运输补贴 +3 金币'}],distance=reachable(g,p);
 for(const link of RAIL_LINKS)if(!g.links[link.id]&&(distance[link.a]!==undefined||distance[link.b]!==undefined)&&p.goods.wood>=link.wood&&p.goods.steel>=link.steel&&p.coins>=link.coins)options.push({id:'build-'+link.id,type:'build',link:link.id,label:`铺设 ${link.a}—${link.b} · ${link.vp}分`});
 for(const city of RAIL_CITIES)if(city.id!==p.home&&distance[city.id]!==undefined&&!p.delivered.includes(city.id)&&p.goods.cargo>0)options.push({id:'deliver-'+city.id,type:'deliver',city:city.id,label:`运抵${city.name} · ${2+distance[city.id]}分`});
 return options;
}
export function applyEuro(state,id,action){const g=structuredClone(state),p=seat(g,id);ensure(p&&euroActor(g)===id,'还没有轮到你');const option=euroOptions(g,id).find(o=>o.id===action?.id);ensure(option,'当前不能执行此行动');
 if(g.kind==='guild'){
  g.occupied[option.spot]=(g.occupied[option.spot]??0)+1;
  if(option.type==='gather'){p.goods[option.good]+=2;note(g,`${p.name} 取得${GOOD_NAMES[option.good]}×2。`);}
  if(option.type==='mint'){p.coins+=3;note(g,`${p.name} 领取3枚金币。`);}
  if(option.type==='build'){p.goods.wood-=2;p.goods.ore--;p.coins-=3;p.workshops.push(option.good);p.vp+=2;note(g,`${p.name} 建造${GOOD_NAMES[option.good]}工坊：立即得2分，之后每轮产出1份。`);}
  if(option.type==='contract'){const card=GUILD_CONTRACTS[g.market[option.index]];for(const [good,n] of Object.entries(card.cost))p.goods[good]-=n;p.vp+=card.vp;p.coins+=card.coins;g.market.splice(option.index,1);if(g.drawCursor<GUILD_CONTRACTS.length)g.market.push(g.drawCursor++);note(g,`${p.name} 完成「${card.name}」，得${card.vp}分、${card.coins}金币。`);}
  if(option.type==='study'){p.coins-=3;p.knowledge++;note(g,`${p.name} 研习技艺，终局额外2分。`);}
  if(option.type==='rest'){p.coins++;note(g,`${p.name} 临时帮工，得1金币。`);}
 }else{
  if(option.type==='gather'){p.goods[option.good]+=option.good==='cargo'?1:2;note(g,`${p.name} 取得${GOOD_NAMES[option.good]}。`);}
  if(option.type==='mint'){p.coins+=3;note(g,`${p.name} 领取3枚运输补贴。`);}
  if(option.type==='build'){const link=RAIL_LINKS.find(x=>x.id===option.link);p.goods.wood-=link.wood;p.goods.steel-=link.steel;p.coins-=link.coins;p.vp+=link.vp;g.links[link.id]=id;note(g,`${p.name} 铺设${link.a}—${link.b}线路，得${link.vp}分。`);}
  if(option.type==='deliver'){const distance=reachable(g,p)[option.city];const points=2+distance;p.goods.cargo--;p.delivered.push(option.city);p.vp+=points;p.coins+=2;note(g,`${p.name} 将货物运到${RAIL_CITIES.find(c=>c.id===option.city).name}，得${points}分。`);}
 }
 nextAction(g);return g;
}
export function euroBotAction(g,id){const options=euroOptions(g,id),p=seat(g,id);if(g.kind==='guild'){
  const contract=options.filter(o=>o.type==='contract').sort((a,b)=>GUILD_CONTRACTS[g.market[b.index]].vp-GUILD_CONTRACTS[g.market[a.index]].vp)[0];if(contract)return {id:contract.id};
  const build=options.find(o=>o.id==='build-'+(p.goods.wood<=p.goods.ore?'wood':'ore'));if(build&&g.round<=5)return {id:build.id};
  const target=g.market.map(i=>GUILD_CONTRACTS[i]).sort((a,b)=>a.vp-b.vp)[0];if(target){const lacking=GOODS.map(good=>({good,n:(target.cost[good]??0)-p.goods[good]})).sort((a,b)=>b.n-a.n)[0];const gather=options.find(o=>o.id==='gather-'+lacking.good);if(lacking.n>0&&gather)return {id:gather.id};}
  if(options.some(o=>o.id==='study')&&g.round>=6)return {id:'study'};
  return {id:(options.find(o=>o.id==='gather-wood')??options.find(o=>o.id==='mint')??options[0]).id};
 }
 const delivery=options.filter(o=>o.type==='deliver').sort((a,b)=>Number(b.label.match(/\d+(?=分)/)?.[0]??0)-Number(a.label.match(/\d+(?=分)/)?.[0]??0))[0];if(delivery)return {id:delivery.id};
 const build=options.filter(o=>o.type==='build').sort((a,b)=>RAIL_LINKS.find(x=>x.id===b.link).vp-RAIL_LINKS.find(x=>x.id===a.link).vp)[0];if(build)return {id:build.id};
 const distance=reachable(g,p),frontier=RAIL_LINKS.filter(link=>!g.links[link.id]&&(distance[link.a]!==undefined||distance[link.b]!==undefined)).sort((a,b)=>(a.wood+a.steel+a.coins/3)-(b.wood+b.steel+b.coins/3))[0];
 if(frontier){if(p.goods.wood<frontier.wood)return {id:'wood'};if(p.goods.steel<frontier.steel)return {id:'steel'};if(p.coins<frontier.coins)return {id:'mint'};}
 return {id:p.goods.cargo<2?'cargo':'mint'};
}
export function runEuroBots(state,humanId){let g=state,steps=0;while(g.phase==='playing'&&euroActor(g)!==humanId&&steps++<80){const id=euroActor(g),action=euroBotAction(g,id);g=applyEuro(g,id,action);}ensure(steps<80,'电脑行动超过安全步数');return g;}
export const euroScore=scores;
export const guildCostText=costText;
