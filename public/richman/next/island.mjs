// Hand-authored functional study, not the commercial map mesh/tile table.
const outer=[
 [1.43,5.78,.08],[.70,4.86,.08],[.50,3.82,.09],[.70,2.74,.11],[1.29,1.77,.25],[2.12,1.12,.46],
 [3.12,.65,.63],[4.30,.42,.69],[5.47,.54,.72],[6.51,.87,.69],[7.54,.52,.68],[8.60,.83,.65],
 [9.44,1.40,.49],[9.91,2.42,.28],[10.02,3.56,.13],[9.80,4.58,.10],[9.23,5.45,.10],[8.42,6.22,.14],
 [8.91,7.27,.18],[8.25,7.99,.24],[7.21,8.17,.27],[6.13,7.85,.22],[5.49,6.96,.15],[4.54,6.67,.12],
 [3.91,7.56,.11],[2.89,7.89,.10],[1.95,7.26,.09],[1.18,6.78,.08]
];
const cloud=[[2.64,5.45,.33],[3.83,4.84,.73],[4.83,5.27,1.13],[5.95,5.99,.78],[6.76,6.88,.45]];
const reef=[[3.06,2.26,.48],[3.38,3.31,.30],[7.20,4.24,.26],[8.22,4.40,.17]];
const pearl=[[5.19,1.82,.89],[4.54,2.91,1.26],[5.56,3.48,1.52],[6.87,2.92,1.37],[8.18,2.82,.76]];
const landmarks={0:['start','贝壳港 · 起点'],2:['shop','潮邮小铺'],5:['bank','海风银行'],7:['lotto','鲸尾彩券'],8:['rest','风塔路口'],10:['news','飞鸟电台'],13:['rest','潮门汇口'],15:['magic','珍珠工房'],17:['switch','潮门机关'],20:['lotto','珊瑚彩券'],21:['rest','珊瑚岬口'],24:['bank','日光储蓄所'],26:['shop','贝壳补给屋'],29:['news','云栈风报'],30:['magic','云栈观景台'],33:['rest','双翼哨所'],34:['shop','藏珠商栈'],35:['lotto','天顶彩券'],36:['magic','观云风车']};
const area=['贝壳港','慢风岸','风塔高地','绿翼北屿','珍珠岬','潮门群岛','珊瑚湾','巡海栈道','浮云古栈','隐潮花园'];
export const islandPaths=Object.freeze([
 {id:'cloudwalk',name:'云栈捷径',nodes:[0,28,29,30,31,32,21],hidden:false},
 {id:'pearlgate',name:'隐潮高桥',nodes:[8,33,34,35,36,37,13],hidden:true}
]);
const reefLink={id:'coral-rush',name:'热斗珊瑚浮桥',nodes:[5,38,39,40,41,16],hidden:false};
export const islandDecor=[
 ['landmark-wing-gate',5.72,2.09,1.01,0,1.45],
 ['landmark-island-windmill',3.21,2.07,.70,.36,1.67],
 ['landmark-pearl-shrine',7.14,4.67,.31,0,1.53],
 ['landmark-palm',1.48,3.74,.13,.23,.85],
 ['landmark-palm',7.43,1.7,.63,.66,.94],
 ['landmark-palm',8.6,5.33,.16,-.51,.84],
 ['landmark-palm',3.31,6.66,.13,.26,.89],
 ['landmark-palm',6.72,7.69,.25,.21,.78],
 ['landmark-island-rock',2.82,2.80,.09,-.5,.99],
 ['landmark-island-rock',9.02,3.76,.13,.85,.93],
 ['landmark-island-rock',6.63,4.62,-.09,.14,.86],
 ['landmark-island-rock',1.9,6.46,.06,.54,.76],
 ['landmark-palm',1.91,3.72,.09,.35,1.01],
 ['landmark-palm',2.42,3.15,.18,-.39,.76],
 ['landmark-palm',8.95,4.65,.09,.72,.86],
 ['landmark-palm',8.46,1.66,.41,.72,.65],
 ['landmark-island-rock',3.44,3.41,.13,-.42,.76],
 ['landmark-island-rock',8.25,7.07,.10,.81,.74],
 ['landmark-island-rock',7.00,2.26,.57,.76,.69],
 ['landmark-flowerbed',2.54,4.52,.10,.27,.64],
 ['landmark-flowerbed',8.16,6.34,.07,-.39,.62],
 ['landmark-cart',2.82,1.61,.34,.41,.65],
 ['landmark-flowerbed',7.76,4.91,.11,-.36,.69],
 ['landmark-buoy',5.44,3.89,-.84,.47,.70],
 ['landmark-buoy',4.98,8.39,-.82,0,.87],
 ['landmark-buoy',.18,6.47,-.82,.39,.9]
];
// Coordinates and tiers for actual scalloped sandbanks and the raised inner branch.
export const islandLand=[
 [2.21,3.29,1.96,2.20,.05],[3.55,2.19,2.00,1.21,.27],[4.76,1.17,1.67,1.18,.49],[6.45,1.30,1.62,1.12,.49],
 [8.20,1.74,1.90,1.40,.25],[9.13,3.12,1.18,1.62,.08],[8.66,4.68,1.73,1.20,.03],
 [7.42,5.77,1.72,1.23,.04],[7.67,7.30,1.75,1.14,.10],[6.24,6.84,1.38,.92,.03],
 [2.63,6.70,1.92,1.34,.04],[2.11,5.38,1.68,1.30,.04],[4.85,5.30,1.18,.87,.27],
 [5.72,3.12,1.08,.81,.70],[7.25,2.84,.86,.63,.74]
];
export const shoreFactor=(angle,seed)=>1+.075*Math.sin(angle*3+seed*1.9)+.064*Math.cos(angle*5-seed*.63)+.035*Math.cos(angle*7+seed*1.2);
export const islandLabels=[['贝壳港',1.25,6.16],['风塔高地',3.26,2.64],['隐潮高桥',6.07,4.02],['珊瑚岬',7.73,7.17],['双翼神殿',7.27,4.94]];

export function islandBoard(mode) {
 const hot=mode==='brawl';
 const tiles=[...outer,...cloud,...pearl,...(hot?reef:[])].map(([x,y,elevation],id)=>{
  const inner=id>=outer.length,f=landmarks[id],combat=mode==='brawl';
  const type=(!combat||f&&['start','rest','switch','news'].includes(f[0]))&&f?f[0]:combat?(id%4===0?'hazard':'supply'):id%5===0?'large':'property';
  const group=Math.floor(id/4);
  return {id,x,y,elevation,type,name:f&&f[0]===type?f[1]:combat?(type==='hazard'?'潮击':'海岛补给')+' '+(id+1):area[group]+' '+(id%4+1)+'号',base:950+(group%8)*195+(id>=33?280:0),group,inner};
 });
 return {tiles,outer:outer.length,inner:tiles.length-outer.length,bridges:[],paths:hot?[...islandPaths,reefLink]:islandPaths};
}
export const routeOpen=(p,open)=>p.closedWhen!==undefined?p.closedWhen!==!!open:!p.hidden||!!open;
export function graphRoutes(m,pos,dir,opened) {
 if(pos<m.outer){
  const along=(pos+dir+m.outer)%m.outer;
  const exits=m.paths.filter(p=>routeOpen(p,opened)).map(p=>dir===1?p.nodes:p.nodes.slice().reverse()).filter(p=>p[0]===pos).map(p=>p[1]);
  return [along,...exits];
 }
 for(const p of m.paths){
  const i=p.nodes.indexOf(pos);if(i>0&&i<p.nodes.length-1)return [p.nodes[i+dir]];
 }
 return [];
}
export function edgeList(m){
 const cycle=(start,n)=>Array.from({length:n},(_,i)=>({a:start+i,b:start+(i+1)%n,kind:'coast'}));
 const outer=cycle(0,m.outer);
 if(m.paths)return outer.concat(m.paths.flatMap(p=>p.nodes.slice(1).map((b,i)=>({a:p.nodes[i],b,kind:p.hidden||p.closedWhen!==undefined?'hidden':'bridge',path:p.id,closedWhen:p.closedWhen}))));
 return outer.concat(cycle(m.outer,m.inner),m.bridges.map(([a,b])=>({a,b,kind:'bridge'})));
}
export function routeName(m,from,to){
 const p=m.paths?.find(p=>p.nodes.some((id,i)=>id===from&&(p.nodes[i+1]===to||p.nodes[i-1]===to)));
 return p?.name;
}
