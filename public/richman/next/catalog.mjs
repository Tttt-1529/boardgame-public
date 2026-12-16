import {EXPANSION_CARDS,SPIRIT_BOOK} from './expedition-rules.mjs';
import {EXPEDITION_MAPS,expeditionBoard} from './expedition-maps.mjs';
import {islandBoard,graphRoutes} from './island.mjs';
export const VERSION = 'city-2';
export const PLAYERS = [
 ['岚舟','🚲','#47d5ad','购地八五折','男','中国','高个邮差 / 长迈步'],
 ['绒团','🦊','#fa906d','免费抵消第一次损失','女','法国','赤尾向导 / 蓬尾快步'],
 ['阿墨','🛩','#a7aeff','经过起点奖金提高','男','加拿大','方身机械师 / 涡轮滑行'],
 ['蒲公英','🌼','#f3cc65','入场多一张卡','女','巴西','圆身园艺师 / 旋伞漂步'],
 ['昼镜','🪞','#84dbf2','购买卡牌八折','女','西班牙','镜城抄录员 / 高臂轻步'],
 ['墨潮','🐙','#ed91fe','正面冲击或地雷支付减轻','男','葡萄牙','潮汐测绘师 / 墨笔探步'],
 ['石鼓','⚙️','#ecb070','自家地块升级九折','男','新西兰','齿轮车工 / 重型滑行'],
 ['月绒','🌙','#ffeca5','到达白衣商人先领一张牌','女','摩洛哥','舟灯管家 / 回旋小步'],
 ['沫铃','🎪','#ff9fc4','小游戏奖励 +20%','女','墨西哥','游艺主理人 / 双翎舞步'],
 ['堤砚','📚','#8ce2d2','存款利息 +3 个百分点','男','中国','银行史官 / 立领慢步'],
 ['青瓷','🃏','#e0caff','在普通卡片店购买时额外抽卡','女','意大利','制卡匠 / 工具帽滑步'],
 ['桑榆','🧭','#e9e59d','乘地图交通费减半','男','中国','观星客 / 急步'],
 ['银岚','🌠','#bfd4ff','有持续回合的神仙附身多一回合','女','爱尔兰','星图画师 / 羽肩回旋'],
 ['原梭','🏜','#ffd6a0','不被旋风卷走卡牌','男','澳大利亚','沙地巡路员 / 阔摆滑行']
].map(([name,icon,color,talent,gender,home,style])=>({name,icon,color,talent,gender,home,style}));
export const MODES = {free:'经典 · 自由投资',brawl:'热斗 · 道具交锋',challenge:'挑战 · 领主擂台',snatch:'抢房 · 现房争夺'};
export const MAPS = {angel:'天使岛 · 潮门群岛',harbor:'雾港列车',ridge:'星岭水城',...EXPEDITION_MAPS};
export const CARDS = {
 remote:['定点骰','下次骰子锁定在所选点数','🎲'],
 build:['施工队','选择名下一块地产免费升一级','🏗️'],
 reverse:['转向','自己改变行进方向','↪️'],
 shield:['护盾','抵挡下一次租金或攻击','🛡️'],
 launch:['冲击弹','选一名对手，损失 2,400 × 物价','💥'],
 trap:['陷阱','在脚下放置陷阱，下个经过的对手损失现金','⚡'],
 fortune:['好运召唤','3 次个人回合内免半数租金','☀️'],
 tide:['机关卡','切换所在地图机关，不消耗骰点','⇄'],
 ...EXPANSION_CARDS
};
export const SPIRITS=SPIRIT_BOOK;
export const STOCKS = {tram:'轨道工坊',rivers:'水岸能源',market:'中心市集'};
export const TILES = {
 start:['起点','★'], property:['地产','▤'], large:['大型用地','▦'], bank:['银行','⛁'],
 shop:['卡片店','▣'], news:['新闻','⚑'], lotto:['彩票','♢'], magic:['魔法屋','✦'],
 switch:['机关','⇆'], supply:['补给','＋'], hazard:['冲击格','⚡'], rest:['休息','☕'], arcade:['小游戏','◎'], station:['交通站','🚋'], hospital:['医院','✚'], jail:['监狱','▣'], merchant:['游商','◈']
};
const ring=(left,top,right,bottom)=>[
 ...Array.from({length:right-left+1},(_,i)=>[left+i,top]),
 ...Array.from({length:bottom-top},(_,i)=>[right,top+i+1]),
 ...Array.from({length:right-left},(_,i)=>[right-1-i,bottom]),
 ...Array.from({length:bottom-top-1},(_,i)=>[left,bottom-1-i])
];
const hub={0:'start',3:'bank',6:'switch',9:'news',13:'shop',17:'lotto',20:'magic',23:'bank',27:'shop',30:'rest'};
const harbor=['海盐东街','青屿车站','月湾桥','云帆码头','雾钟广场','回声书墙','潮声站','松塔街'];
const ridge=['星潮桥','萤火天台','林影坡','嵌月水榭','薄雪港','旧矿通道','星绒草场','白塔车站'];
export function board(map,mode){
 if(!Object.hasOwn(MAPS,map))throw Error('地图无效');
 if(map==='angel')return islandBoard(mode);
 if(Object.hasOwn(EXPEDITION_MAPS,map))return expeditionBoard(map,mode);
 const brawl=mode==='brawl',main=ring(0,0,10,8),inside=brawl||map==='ridge'?ring(3,2,7,6):[];
 const features=map==='ridge'?{...hub,3:'news',9:'bank',20:'switch',6:'magic'}:hub;
 const names=map==='harbor'?harbor:ridge;
 const make=(p,i,inner=false)=>{
  const idx=i+(inner?main.length:0),k=inner?(i===4||i===12?'switch':null):features[i];
  const type=k||(brawl?(idx%4===0?'hazard':'supply'):(idx%7===0?'large':'property'));
  return {id:idx,x:p[0],y:p[1],type,name:['property','large'].includes(type)?names[Math.floor(idx/4)%names.length]+' '+(idx+1):TILES[type][0],base:900+(Math.floor(idx/4)%8)*180,group:Math.floor(idx/4),inner};
 };
 return {tiles:[...main.map((p,i)=>make(p,i)),...inside.map((p,i)=>make(p,i,true))], outer:main.length, inner:inside.length, bridges:inside.length?[[3,main.length],[18,main.length+8]]:[]};
}
export function routes(map,pos,dir,reversed=false){
 if(map.paths)return graphRoutes(map,pos,dir,reversed);
 const range=pos>=map.outer?[map.outer,map.inner]:[0,map.outer];
 const along=range[0]+((pos-range[0]+dir+range[1])%range[1]);
 const bridge=map.bridges.find(b=>b.includes(pos));
 return bridge&&!reversed?[along,bridge.find(x=>x!==pos)]:[along];
}

// Renderer and authoritative engine always resolve the same stable tile IDs.
export function boardFor(g){
 const m=board(g.mapId,g.mode);
 if(g.edition>=4&&g.mapId==='angel'&&g.mode!=='brawl'){
  for(const i of [1,19]){const t=m.tiles[i];t.type='arcade';t.name=i===1?'贝壳游乐摊':'珊瑚游乐摊';}
  m.tiles[23].type='merchant';m.tiles[23].name='渡口白衣商人';
 }
 return m;
}
