import { CARDS } from './catalog.mjs';
import { MARKETING_TILES } from './marketing-tiles.mjs';
export { randomBoard } from './map-tiles.mjs';
export const key=([x,y])=>`${x},${y}`;
export const tile=([x,y])=>[Math.floor(x/5),Math.floor(y/5)];
export const adjacent=([x,y])=>[[x+1,y],[x-1,y],[x,y+1],[x,y-1]];
export const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
export const crossing=(a,b)=>same(tile(a),tile(b))?0:1;
export const rect=(x,y,w,h)=>Array.from({length:w*h},(_,i)=>[x+i%w,y+Math.floor(i/w)]);
export const inside=(b,[x,y])=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<b.width&&y<b.height;
export const road=(b,p)=>inside(b,p)&&b.roads.includes(key(p));
const compass=[[0,-1],[1,0],[0,1],[-1,0]];
export function roadNeighbors(b,p){
  if(!b.roadPorts)return adjacent(p).filter(q=>road(b,q));
  return (b.roadPorts[key(p)]??[]).flatMap(dir=>{const [dx,dy]=compass[dir],q=[p[0]+dx,p[1]+dy];return b.roadPorts[key(q)]?.includes((dir+2)%4)?[q]:[];});
}
export const roadTurnAllowed=(b,previous,at,next)=>!previous||!b.bridges?.includes(key(at))||(previous[0]===next[0]||previous[1]===next[1]);
export function fixtureBoard(n=2){
  const [cols,rows]=({2:[3,3],3:[4,3],4:[4,4],5:[5,4]})[n];
  const b={width:cols*5,height:rows*5,source:'development-fixture',verified:false,roads:[],drinks:[],houses:[]};
  for(let y=0;y<b.height;y++)for(let x=0;x<b.width;x++)if(x%5===2||y%5===2)b.roads.push(key([x,y]));
  let id=1;
  for(let ty=0;ty<rows;ty++)for(let tx=0;tx<cols;tx++){
    if((tx+ty)%2===0)b.houses.push({id:id++,cells:rect(tx*5+3,ty*5,2,2),garden:false,demand:[]});
    b.drinks.push({id:`source-${tx}-${ty}`,x:tx*5+1,y:ty*5+4,product:['soda','beer','lemonade'][(tx+ty)%3]});
  }
  return b;
}
export const restaurantCells=r=>rect(r.x,r.y,2,2);
export function entrances(p,r){
  const cells=restaurantCells(r),drive=p.employees.some(e=>e.status==='work'&&CARDS[e.kind].restaurant);
  return drive?cells:[cells[r.door??0]];
}
export function occupied(g,ignoreRestaurant){
  const b=g.board,out=new Set(b.roads);
  for(const d of b.drinks)out.add(key([d.x,d.y]));
  for(const h of b.houses)for(const p of h.cells)out.add(key(p));
  for(const p of g.players)for(const r of p.restaurants)if(r.id!==ignoreRestaurant)for(const c of restaurantCells(r))out.add(key(c));
  for(const m of g.campaigns)if(m.kind!=='airplane')for(const c of m.cells)out.add(key(c));
  return out;
}
export function emptyArea(g,cells,ignore){const taken=occupied(g,ignore);return cells.every(c=>inside(g.board,c)&&!taken.has(key(c)));}
// Dijkstra cost is crossed map-tile borders, never count individual road squares.
export function roadDistance(b,from,to){
  if(!from?.length||!to?.length)return Infinity;
  const targets=new Map();for(const t of to)for(const r of adjacent(t))if(road(b,r)){const k=key(r),cost=crossing(r,t);targets.set(k,Math.min(targets.get(k)??Infinity,cost));}
  const dist=new Map(),queue=[];
  const stateKey=(p,prev)=>key(p)+(b.bridges?.includes(key(p))?`:${prev[0]===p[0]?'ns':'ew'}`:'');
  for(const s of from)for(const r of adjacent(s))if(road(b,r)){const cost=crossing(s,r),k=stateKey(r,s);if(cost<(dist.get(k)??Infinity)){dist.set(k,cost);queue.push([cost,r,s]);}}
  let best=Infinity;
  while(queue.length){queue.sort((a,b)=>a[0]-b[0]);const [d,p,prev]=queue.shift(),k=stateKey(p,prev);if(d!==dist.get(k)||d>best)continue;if(targets.has(key(p)))best=Math.min(best,d+targets.get(key(p)));
    for(const q of roadNeighbors(b,p))if(roadTurnAllowed(b,prev,p,q)){const nd=d+crossing(p,q),qk=stateKey(q,p);if(nd<(dist.get(qk)??Infinity)){dist.set(qk,nd);queue.push([nd,q,p]);}}
  }return best;
}
export const chainDistance=(g,p,cells)=>Math.min(Infinity,...p.restaurants.filter(r=>r.open).map(r=>roadDistance(g.board,entrances(p,r),cells)));
export function restaurantPlacementError(g,p,r,initial=false,ignore,taken){
  if(![0,1,2,3].includes(r.door))return '请选择餐厅入口角';
  const cells=restaurantCells(r);if(!cells.every(c=>inside(g.board,c)))return '餐厅的 2×2 占地超出地图边界';
  if(taken?cells.some(c=>taken.has(key(c))):!emptyArea(g,cells,ignore))return '餐厅的 2×2 占地必须全部为空地，不能覆盖道路、饮料或其他建筑';
  const door=cells[r.door];if(!adjacent(door).some(c=>road(g.board,c)))return `所选${['左上','右上','左下','右下'][r.door]}入口未紧邻道路；请更换入口角（对角相邻不算）`;
  if(initial&&g.players.some(o=>o.restaurants.some(q=>same(tile(restaurantCells(q)[q.door]),tile(door)))))return '开局餐厅的入口不能与已有餐厅入口位于同一块 5×5 板块';
  return '';
}
export const validRestaurant=(g,p,r,initial=false,ignore)=>!restaurantPlacementError(g,p,r,initial,ignore);
export function restaurantOptions(g,p,initial=false){
  const taken=occupied(g),out=[];
  for(let y=0;y<g.board.height-1;y++)for(let x=0;x<g.board.width-1;x++)for(let door=0;door<4;door++)if(!restaurantPlacementError(g,p,{x,y,door},initial,undefined,taken))out.push({x,y,door});
  return out;
}
export function marketingSupply(n){
  const removed=({2:[12,15,16],3:[15,16],4:[16],5:[]})[n];
  return MARKETING_TILES.filter(m=>!removed.includes(m.id)).map(m=>({...m}));
}
export function campaignShape(m,a){return m.kind==='airplane'?{...m,axis:a.axis,start:a.start,width:m.w}:{...m,cells:rect(a.x,a.y,a.rotate?m.h:m.w,a.rotate?m.w:m.h)};}
export function gardenCells(h,side){const x=Math.min(...h.cells.map(c=>c[0])),y=Math.min(...h.cells.map(c=>c[1]));return {north:rect(x,y-1,2,1),south:rect(x,y+2,2,1),west:rect(x-1,y,1,2),east:rect(x+2,y,1,2)}[side];}
export function campaignHouses(b,m){
  if(m.kind==='billboard')return b.houses.filter(h=>h.cells.some(c=>m.cells.some(p=>adjacent(p).some(q=>same(q,c)))));
  if(m.kind==='airplane')return b.houses.filter(h=>h.cells.some(c=>{const z=c[m.axis==='row'?1:0];return z>=m.start&&z<m.start+m.width;}));
  if(m.kind==='radio')return b.houses.filter(h=>h.cells.some(c=>{const t=tile(c),u=tile(m.cells[0]);return Math.abs(t[0]-u[0])<=1&&Math.abs(t[1]-u[1])<=1;}));
  const seen=new Set(m.cells.map(key)),q=[...m.cells];
  while(q.length){for(const p of adjacent(q.shift()))if(inside(b,p)&&!road(b,p)&&!seen.has(key(p))){seen.add(key(p));q.push(p);}}
  return b.houses.filter(h=>h.cells.some(c=>seen.has(key(c))));
}
export function campaignOptions(g,p,e,{fast=false}={}){
  const c=CARDS[e.kind],rank={billboard:1,mailbox:2,airplane:3,radio:4},out=[];
  // Offline economic search revisits the same public geometry many times.
  // Reuse occupancy and road membership within this enumeration, without
  // changing any placement/range rule or the returned ordering.
  const taken=fast?occupied(g):null,roads=fast?new Set(g.board.roads):null;
  for(const m of g.marketingSupply.filter(m=>rank[m.kind]<=c.marketing&&!g.campaigns.some(a=>a.id===m.id))){
    if(m.kind==='airplane'){for(const axis of ['row','column'])for(let start=0;start<=(axis==='row'?g.board.height:g.board.width)-m.w;start++)out.push({tileId:m.id,axis,start});continue;}
    for(const rotate of m.w===m.h?[false]:[false,true])for(let y=0;y<=g.board.height-(rotate?m.w:m.h);y++)for(let x=0;x<=g.board.width-(rotate?m.h:m.w);x++){
      const cells=campaignShape(m,{x,y,rotate}).cells;
      const empty=fast?cells.every(c=>inside(g.board,c)&&!taken.has(key(c))):emptyArea(g,cells);
      const nearRoad=empty&&cells.some(a=>adjacent(a).some(b=>fast?inside(g.board,b)&&roads.has(key(b)):road(g.board,b)));
      if(!empty||!nearRoad)continue;
      if(c.range!==Infinity&&chainDistance(g,p,cells)>c.range)continue;out.push({tileId:m.id,x,y,rotate});
    }
  }return out;
}
