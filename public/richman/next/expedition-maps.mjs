// Independent playable layouts. Appearance, coordinates, prices, and triggers are original.
// Named mechanics are interpreted from publicly described map features, not asset extraction.
export const EXPEDITION_MAPS=Object.freeze({
 snow:'雪国 · 白松铁路',mountain:'山城 · 翠岭索道',mechanic:'机械迷宫 · 齿轮枢纽',
 desert:'飓风沙漠 · 迁沙谷',sleepless:'不夜天 · 灯市长街',cloud:'云上庭院 · 叠云台',
 knight:'骑士庄园 · 月桂围场',water:'水乡 · 双河埠',
 deepsea:'深海弈斗 · 潮汐壑',candy:'糖果大战 · 糖霜擂场',toys:'玩具派对 · 积木实验室'
});
const branch=(id,name,at,points,exit,closedWhen)=>({id,name,at,points,exit,...(typeof closedWhen==='boolean'?{closedWhen,hidden:true}:{})});
// Vertex chains are subdivided into distinct playable cells along each edge.
function sample(vertices,counts){
 return vertices.flatMap(([x,y,z=0],i)=>{
  const [xx,yy,zz=0]=vertices[(i+1)%vertices.length],n=counts[i];
  return Array.from({length:n},(_,k)=>{const f=k/n;return [x+(xx-x)*f,y+(yy-y)*f,z+(zz-z)*f];});
 });
}
const mapdefs={
 snow:{
  outer:sample([[.9,2.18,.07],[3.42,.53,.43],[6.41,.65,.32],[9.2,1.55,.18],[9.36,3.68,.06],[7.84,5.04,.19],[8.51,7.26,.09],[4.92,7.67,.21],[3.04,6.04,.12],[.86,6.45,.04],[1.2,4.08,.08]],[4,4,3,3,3,3,4,3,3,3,3]),
  branches:[branch('ice','结冰湖栈',3,[[3.51,2.54,.22],[4.52,3.08,.23],[5.69,3.23,.24],[6.81,3.02,.25]],13),branch('pines','松林上坡',18,[[7.12,5.9,.31],[5.86,6.17,.43],[4.45,5.55,.25]],28)],
  specials:{3:['station','白松车站'],13:['station','霜港车站'],24:['station','雪原车站'],17:['arcade','雪灯游乐场']},
  mech:{kind:'transfer',label:'雪国列车',stations:[3,13,24],links:[[3,13],[13,24],[24,3]],fare:300},
  palette:[0x4686a2,0x4c7c98,0xdbe9ed,0x8cadb5],districts:['白松','寒镜湖','雪原','霜港','雪灯镇','冰桥站','冬谷','云杉里'],
  decor:[['landmark-station',4.5,1.5,.34,.22,1.3],['landmark-pine',3.3,4.6,.3,.25,1.1],['landmark-pine',6.9,4.3,.18,-.4,1.05]]
 },
 mountain:{
  outer:sample([[.62,7.25,.09],[.88,3.02,.72],[2.48,.64,1.34],[5.05,1.25,1.63],[7.29,.56,1.72],[9.34,2.66,1.09],[8.45,4.1,.75],[9.42,6.52,.42],[6.82,7.42,.14],[5.1,6.55,.1],[3.37,7.63,.05]],[4,4,4,3,3,3,3,3,3,3,3]),
  branches:[branch('stairs','盘山石阶',5,[[2.24,3.5,.49],[3.35,3.83,.6],[4.43,3.79,.93],[5.35,3.22,1.18],[6.12,2.73,1.34]],16),branch('creek','谷口栈桥',26,[[6.8,5.49,.47],[5.58,4.93,.59],[4.23,5.13,.40],[3.34,5.56,.17]],34)],
  specials:{4:['station','北岭索道站'],19:['station','云峰索道站'],29:['station','江湾索道站'],11:['arcade','山亭游艺']},
  mech:{kind:'transfer',label:'山城索道',stations:[4,19,29],links:[[4,19],[19,29]],fare:250},
  palette:[0x367d83,0x686454,0xa7a076,0x6f9b63],districts:['白石路','红瓦坡','揽云台','北山街','观江岭','竹谷','青崖','江湾'],
  decor:[['landmark-bridge',4.6,2.39,1.1,.63,1.45],['landmark-pine',3.18,4.8,.53,.25,1.25],['landmark-wing-gate',7.2,5.1,.44,.3,1.05]]
 },
 mechanic:{
  outer:sample([[.72,1.2,.11],[3.07,.86,.17],[4.8,1.62,.29],[7.12,.63,.12],[9.45,1.38,.09],[8.52,3.83,.24],[9.4,6.7,.04],[7.03,7.45,.08],[5.03,6.39,.27],[2.83,7.54,.12],[.63,6.66,.09],[1.63,3.98,.23]],[3,3,3,3,3,3,3,3,3,3,3,3]),
  branches:[branch('axle-we','横向齿轮梁',34,[[2.64,3.82,.49],[3.64,3.82,.64],[4.64,3.83,.76],[5.66,3.83,.69],[6.68,3.84,.53]],15,true),branch('axle-ns','纵向齿轮梁',6,[[4.9,2.44,.49],[5.01,3.29,.64],[5.14,4.38,.76],[5.26,5.35,.59]],24,false),branch('service','检修栈道',9,[[7.15,1.75,.15],[7.16,2.64,.19],[7.75,3.31,.22]],14)],
  specials:{4:['switch','北部齿轮控制台'],13:['arcade','机器玩具间'],23:['switch','南部齿轮控制台'],31:['switch','西部齿轮控制台']},
  mech:{kind:'rotate',label:'换向齿轮',open:['axle-we','axle-ns'],switches:[4,23,31]},
  palette:[0x2f4968,0x51586c,0xd89f7c,0x777d8e],districts:['冲压厂','北电机','信号塔','锅炉街','扳手巷','工具库','车床湾','旧硐室'],
  decor:[['landmark-island-windmill',6,2.45,.28,.52,1.09],['landmark-station',3.4,5.05,.19,-.33,1.13],['landmark-bridge',6.65,5.17,.37,.58,1.1]]
 },
 desert:{
  outer:sample([[.52,5.68,.10],[1.41,2.61,.24],[3.51,.97,.50],[5.84,.73,.59],[8.16,1.5,.39],[9.56,3.69,.29],[8.7,5.97,.34],[9.22,7.09,.22],[6.26,7.49,.08],[3.96,6.68,.18],[1.63,7.24,.06]],[3,3,3,4,3,4,3,3,3,3,3]),
  branches:[branch('dune','迎风沙脊',3,[[2.64,3.06,.38],[3.62,3.4,.62],[4.65,3.58,.82],[5.77,3.69,.73],[6.81,3.73,.56],[7.94,3.67,.43]],16),branch('oasis','绿洲窄滩',24,[[7.02,5.98,.32],[5.96,5.94,.23],[4.89,5.58,.11],[3.89,5.19,.14],[2.84,5.28,.12]],1)],
  specials:{6:['hazard','风眼东脊'],14:['arcade','沙丘游乐场'],21:['hazard','风眼南脊'],27:['hazard','风眼西岸']},
  mech:{kind:'storm',label:'迁沙风暴',track:[6,12,17,21,27,32],interval:2,damage:800},
  palette:[0x94765b,0x926549,0xe8ad69,0xc99666],districts:['远沙港','盐石坡','望风丘','弯月井','驼驿','南风堡','黄铜巷','青棕湾'],
  decor:[['landmark-island-rock',4.59,2.14,.54,.52,1.36],['landmark-palm',5.48,4.86,.18,-.3,.96],['landmark-palm',6.03,4.69,.24,.3,.87],['landmark-island-rock',7.1,6.39,.18,.24,.89]]
 },
 sleepless:{
  outer:sample([[.51,2.12,.12],[2.32,.58,.14],[5.04,1.09,.18],[6.95,.61,.16],[9.31,1.91,.08],[8.69,3.33,.08],[9.54,5.22,.11],[8.55,7.42,.14],[6.17,6.68,.09],[3.7,7.53,.07],[1.31,6.44,.2],[.64,4.35,.12]],[3,3,3,3,3,3,3,3,3,3,3,3]),
  branches:[branch('market','穿灯市',2,[[2.1,2.4,.16],[3.45,2.76,.16],[4.62,2.95,.16],[5.76,2.78,.16],[6.77,2.61,.17],[7.69,2.61,.16]],14),branch('river','水灯长廊',23,[[6.85,4.94,.13],[5.6,4.9,.11],[4.43,4.89,.08],[3.42,5.25,.07],[2.62,5.43,.09]],31)],
  specials:{2:['station','北坊传送灯'],11:['lotto','锦灯彩票'],13:['station','东坊传送灯'],16:['arcade','纸灯赛摊'],22:['station','南坊传送灯'],29:['lotto','千灯彩票'],31:['station','西坊传送灯']},
  mech:{kind:'transfer',label:'四方灯阵',stations:[2,13,22,31],links:[[2,22],[13,31]],fare:180},
  palette:[0x424678,0x523853,0xe99f75,0x9b7290],districts:['长灯街','朱楼','东坊','戏院口','玉阙','南里','西市','澄桥'],
  decor:[['landmark-pearl-shrine',5.12,3.88,.1,.3,1.23],['landmark-island-windmill',3.15,3.94,.12,-.3,1.1],['landmark-cart',7.46,4.8,.11,.52,1.15]]
 },
 cloud:{
  outer:sample([[.75,2.8,.12],[2.78,.69,.18],[5.43,1.19,.19],[7.74,.63,.14],[9.49,2.45,.19],[8.59,4.47,.18],[9.19,6.27,.14],[6.84,7.51,.15],[4.67,7.03,.12],[2.28,7.52,.07],[.79,5.68,.08]],[3,3,3,3,3,3,3,3,3,3,3]),
  branches:[branch('westcloud','西浮台',2,[[2.8,2.99,.9],[3.42,3.39,1.44],[3.55,4.24,1.61],[2.91,4.92,1.61],[2.25,5.45,1.17]],29),branch('eastcloud','东浮台',13,[[7.24,2.73,.96],[6.62,3.42,1.39],[6.51,4.38,1.67],[7.01,5.07,1.65],[7.75,5.51,1.06]],21)],
  specials:{2:['station','西天梯入口'],20:['station','东天梯入口'],33:['arcade','风铃游艺场'],36:['station','西浮台天梯'],41:['station','东浮台天梯']},
  mech:{kind:'transfer',label:'云梯换层',stations:[2,20,36,41],links:[[2,36],[20,41]],fare:220},
  palette:[0x678bb6,0x6280ac,0xf2dfcc,0xa1c1da],districts:['朝云口','西浮台','风琴门','东浮台','晴晓亭','林梢桥','彩云苑','烟霞径'],
  decor:[['landmark-wing-gate',4.97,3.89,.86,.02,1.55],['landmark-flowerbed',3.72,5.82,.52,.24,1.11],['landmark-pearl-shrine',6.7,3.29,1.28,.8,1.14]]
 },
 knight:{
  outer:sample([[.66,3.24,.03],[1.95,.87,.15],[4.26,.67,.22],[5.12,1.56,.16],[7.64,.77,.17],[9.21,2.18,.11],[9.48,4.46,.13],[8.03,6.84,.18],[5.48,7.31,.21],[4.58,6.31,.18],[2.43,7.42,.13],[.78,5.63,.11]],[3,3,2,3,3,3,3,3,3,3,3,3]),
  branches:[branch('orchard','月桂花径',2,[[2.4,2.83,.101],[3.44,3.51,.13],[4.67,3.93,.17],[5.89,3.95,.18],[7.16,4.11,.15],[8,4.81,.17]],18)],
  specials:{11:['arcade','骑士节游艺'],25:['hospital','城堡医馆'],28:['jail','护城卫所']},
  palette:[0x4d7969,0x64776b,0xd7c19e,0x7aa670],districts:['庄园门','马场','月桂厅','城堡西街','北灌木园','剧场路','南果园','古井'],
  decor:[['landmark-pearl-shrine',5.3,2.65,.2,.21,1.48],['landmark-flowerbed',5.74,5.03,.18,.35,1.35],['landmark-pine',2.31,4.74,.17,.11,1.13]]
 },
 water:{
  outer:sample([[.56,2.97,.1],[1.47,1.25,.13],[3.52,.56,.18],[5.3,1.5,.14],[6.81,.71,.13],[9.02,1.38,.13],[9.5,3.14,.11],[8.69,4.47,.11],[9.41,6.43,.19],[7.65,7.46,.22],[5.37,6.83,.14],[3.32,7.54,.12],[1.13,6.03,.08]],[3,3,3,3,3,3,3,3,3,3,3,3,3]),
  branches:[branch('northbank','北河拱桥',1,[[2.2,2.93,.25],[3.36,2.93,.37],[4.49,3.23,.35],[5.55,3.28,.22],[6.68,2.9,.24]],16),branch('willow','柳堤水径',19,[[7.38,4.25,.27],[6.15,4.64,.33],[4.95,4.79,.42],[3.78,5.09,.33],[2.73,5.65,.18]],37)],
  specials:{8:['arcade','双河灯赛'],22:['hospital','东河医馆'],31:['jail','水门卫所'],37:['lotto','西埠彩号']},
  palette:[0x28778e,0x486965,0xc2ab85,0x6f9d83],districts:['双河镇','平安桥','柳堤街','东埠','河口巷','豆花市','如意湾','西塘'],
  decor:[['landmark-bridge',5.0,3.8,.14,.39,1.18],['landmark-station',3.51,4.02,.12,.27,1.17],['landmark-pine',7.06,4.96,.23,-.35,1.12]]
 },
 deepsea:{
  outer:sample([[.63,4.31,.1],[1.44,2.32,.18],[3.24,.6,.36],[5.3,1.24,.21],[7.41,.67,.36],[9.33,2.33,.36],[8.84,4.63,.19],[9.11,6.68,.21],[6.75,7.46,.34],[4.97,6.69,.29],[2.93,7.48,.4],[1.16,6.42,.1]],[3,3,3,3,3,3,3,3,3,3,3,3]),
  branches:[branch('trench','深沟悬桥',2,[[2.91,3.89,.25],[3.99,4.03,.18],[5.01,4.2,.12],[6.1,4.04,.24],[7.19,3.8,.33],[8.11,3.9,.27]],16),branch('coral','珊瑚滩',8,[[5.64,2.64,.49],[5.38,3.69,.63],[4.85,4.97,.51],[4.19,5.69,.36]],29)],
  specials:{6:['hazard','潮沟暗礁'],15:['arcade','贝壳投篮'],23:['hazard','珊瑚旋涡'],39:['supply','深潜补给']},
  palette:[0x115d7a,0x2b4c69,0x7496ab,0x64a3a5],districts:['蓝礁','玻璃沟','白鲸壑','海螺窟','珍珠洞','暖潮堤','水母滩','盐风岸'],
  decor:[['landmark-pearl-shrine',4.82,3.14,.42,.34,1.5],['landmark-island-rock',6.23,5.59,.39,.13,1.35],['landmark-buoy',5.94,6.2,.21,.32,1.25]]
 },
 candy:{
  outer:sample([[.7,2.82,.12],[2.21,.73,.43],[4.18,1.27,.37],[5.85,.63,.59],[8.57,1.07,.29],[9.51,3.27,.22],[8.12,4.68,.26],[9.32,6.54,.41],[6.82,7.52,.39],[4.76,6.39,.39],[2.57,7.48,.32],[.65,5.49,.14]],[3,3,3,3,3,3,3,3,3,3,3,3]),
  branches:[branch('icing','糖霜横切',4,[[3.38,2.58,.44],[4.5,3.26,.58],[5.63,3.47,.62],[6.66,3.02,.55],[7.59,2.83,.39]],16),branch('waffle','华夫饼上坡',21,[[7.28,5.33,.62],[5.99,5.79,.72],[4.77,5.5,.59],[3.7,5.52,.58],[2.72,5.35,.48]],33)],
  specials:{6:['supply','薄荷补给站'],9:['hazard','爆米花冲击'],14:['arcade','糖球挑战'],27:['hazard','滚糖霜']},
  palette:[0x906994,0x74445f,0xffbd8c,0xe58a95],districts:['梅糖','橙糖','贝壳糖','冰奶霜','莓味巷','可可泉','曲奇桥','苹果铺'],
  decor:[['landmark-cart',3.48,4.1,.29,.35,1.3],['landmark-island-windmill',6.5,4.74,.45,.19,1.15],['landmark-flowerbed',5.81,2.49,.53,.41,1.36]]
 },
 toys:{
  outer:sample([[.84,1.1,.14],[3.14,.82,.28],[4.47,2.11,.51],[6.5,1.05,.26],[8.91,.92,.33],[9.47,3.08,.17],[7.99,4.56,.4],[9.37,6.41,.34],[7.11,7.55,.48],[4.97,6.21,.53],[2.88,7.36,.42],[.79,6.34,.23],[1.75,3.62,.39]],[3,3,3,3,3,3,3,3,3,3,3,3,3]),
  branches:[branch('lego','齿块短坡',37,[[2.65,3.21,.61],[3.76,3.75,.81],[4.86,4.17,.99],[6.02,4.01,.81],[7.18,3.6,.54]],15),branch('drawbridge','玩具吊桥',8,[[5.47,2.64,.72],[6.13,3.21,.61],[6.36,4.82,.61],[6.4,5.67,.6]],26)],
  specials:{6:['supply','方盒补给'],13:['arcade','积木机台'],23:['hazard','陀螺跳板'],29:['hazard','弹簧跑道']},
  palette:[0x2d6e88,0x4e527b,0xf4b879,0x85b2b0],districts:['积木坪','跳簧街','机器人屋','塑料园','玩偶铺','齿轮岛','玩具火车','弹珠坛'],
  decor:[['landmark-station',3.27,2.66,.28,.32,1.04],['landmark-bridge',6.92,5.31,.5,.52,1.05],['landmark-wing-gate',4.3,5.14,.52,.31,1.29]]
 }
};
const generic={
 start:'起点',bank:'银行',shop:'卡片店',news:'新闻',lotto:'彩票',magic:'魔法屋',
 switch:'机关',rest:'休息',arcade:'游艺场',hazard:'伤害格',supply:'补给',station:'车站',
 hospital:'医院',jail:'监狱',large:'大型用地',property:'地产'
};
export function expeditionBoard(id, mode) {
 const spec=mapdefs[id];if(!spec)return null;
 const hot=mode==='brawl',points=spec.outer.slice(),paths=[];
 for(const b of spec.branches){
  const ids=b.points.map((p,i)=>points.length+i);points.push(...b.points);
  paths.push({id:b.id,name:b.name,nodes:[b.at,...ids,b.exit],...(b.hidden?{hidden:true,closedWhen:b.closedWhen}:{})});
 }
 const types={0:'start',3:'bank',7:'lotto',10:'shop',16:'news',20:'magic',25:'bank',28:'shop',32:'rest'};
 const tiles=points.map(([x,y,elevation],i)=>{
  const special=spec.specials[i];
  let type=special?.[0]??types[i]??(i%8===0?'large':'property');
  if(hot&&!['start','rest','arcade','station','switch','hospital','jail','hazard'].includes(type))type=i%4===0?'hazard':'supply';
  const group=Math.floor(i/4),district=spec.districts[group%spec.districts.length];
  const name=special?.[0]===type?special[1]:(type==='property'||type==='large')?district+' '+(i%4+1)+'号':district+' · '+generic[type];
  return {id:i,x:+x.toFixed(3),y:+y.toFixed(3),elevation:+elevation.toFixed(3),type,name,base:970+(group%10)*130+(i>=spec.outer.length?120:0),group,inner:i>=spec.outer.length};
 });
 return {tiles,outer:spec.outer.length,inner:tiles.length-spec.outer.length,paths,bridges:[],mech:spec.mech,theme:id,designMode:['desert','deepsea','candy','toys'].includes(id)?'brawl':'classic',palette:spec.palette,decor:spec.decor};
}
