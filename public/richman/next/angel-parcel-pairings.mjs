import {projectAngelSide} from './angel-side-plots.mjs';
import {sideBoardLayout} from './side-board-layout.mjs';
import {projectTile,projectFlat} from './board-projection.mjs';
import {islandLabels} from './island.mjs';

// Signage is not a road or a new input. The two little address plates
// are the same cadastral number, not the colored seat / building level.
const islandPairs=new Map([[4,[46,-16,-13,19]],[19,[-24,-30,23,17]],[22,[-26,-32,17,19]]]);
const ridgePairs=new Map([[10,[-32,27,-19,23]],[18,[-35,-24,-18,22]],[28,[32,-26,20,21]]]);
const dunePairs=new Map([[22,[48,-8,29,36]]]);
// A few more blank-area candidates for the compressed SE coast only.
const dunePadSpare=[[59,0],[57,-36],[-57,-23],[-53,28],[37,50],[-38,49],[0,54],[0,-53]];
const duneLotSpare=[[31,35],[-36,33],[43,0],[43,-26],[-37,-21],[0,45]];
const portPairs=new Map([[10,[-37,30,-20,20]],[18,[-31,-24,-17,22]],[28,[27,-31,18,23]]]);
const conflict=(a,b)=>a.x-a.hw<b.x+b.hw&&a.x+a.hw>b.x-b.hw&&a.y-a.hh<b.y+b.hh&&a.y+a.hh>b.y-b.hh;
const rect=(x,y,hw=20,hh=10)=>({x,y,hw,hh});
const offsets=[[45,-18],[45,14],[-45,-18],[-45,14],[27,-32],[-27,-32],[27,29],[-27,29],[0,-38],[0,33],[50,0],[-50,0],[44,-29],[-44,-29],[44,26],[-44,26]];
const roof=[[-16,22],[16,22],[-25,25],[25,25],[0,31],[28,10],[-28,10],[0,-28],[19,-26],[-19,-26]];
const code=id=>String(id).padStart(2,'0');
const inside=a=>a.x-a.hw>=7&&a.x+a.hw<=1093&&a.y-a.hh>=7&&a.y+a.hh<=733;
const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
const unit=(x,y)=>{const d=Math.hypot(x,y)||1;return [x/d,y/d];};
function locate(origin,facing,variants,blocked,{invert=false,preferred=null}={}){
 const dir=unit(facing[0]-origin[0],facing[1]-origin[1]);
 let result=null,min=Infinity;
 for(const [u,v] of preferred?[preferred,...variants]:variants){
  const candidate=rect(origin[0]+u,origin[1]+v);
  if(!inside(candidate)||blocked.some(b=>conflict(candidate,b)))continue;
  const aim=unit(u,v),ang=aim[0]*dir[0]+aim[1]*dir[1];
  const bias=preferred&&!invert?Math.hypot(preferred[0]-u,preferred[1]-v)*.24:0;
  const cost=Math.hypot(u,v)+(1-ang)*17+bias;
  if(cost<min){min=cost;result=candidate;}
 }
 return result;
}
const addStub=(a,b)=>{
 const [x,y]=unit(b.x-a.x,b.y-a.y),delta=Math.min(a.hw/Math.max(.01,Math.abs(x)),a.hh/Math.max(.01,Math.abs(y)));
 return {x1:a.x+(delta+2)*x,y1:a.y+(delta+2)*y,x2:a.x+(delta+7)*x,y2:a.y+(delta+7)*y};
};
const stubClear=(s,zone)=>!zone.some(r=>{
 for(let k=0;k<=9;k++){const u=k/9,x=s.x1+(s.x2-s.x1)*u,y=s.y1+(s.y2-s.y1)*u;if(conflict(rect(x,y,1.3,1.3),r))return true;}
 return false;
});
export function angelParcelPairs(g,map,pitch,selected){
 if(!g||g.result||g.motion||g.pending?.kind==='route'||g.pending?.kind==='robot'||pitch>50)return [];
 const plan=sideBoardLayout(g.mapId,map);if(!plan)return [];
 const curated=g.mapId==='angel'?islandPairs:g.mapId==='ridge'?ridgePairs:g.mapId==='harbor'?portPairs:g.mapId==='desert'?dunePairs:new Map();
 const nodes=map.tiles.map(t=>projectTile(t,pitch));
 // An address stays off every walking slab, including the front edge of
 // non-estates where bigger chips stand. Road selection geometry is untouched.
 const footprints=nodes.map(([x,y])=>rect(x,y-2,24,17));
 const pawnRects=(g.players??[]).filter(p=>!p.bankrupt&&nodes[p.position]).map(p=>{
  const [x,y]=nodes[p.position];return rect(x,y-23,24,24);
 });
 const plots=plan.rows.filter(s=>s.role==='plot');
 const ownership=plots.flatMap(s=>{
  if(!g.properties?.[s.id]?.owner)return [];
  const [x,y]=projectAngelSide(s.x,s.y+.132,s.z+s.hz*.91,pitch);
  return [rect(x-18,y+14,11,10),rect(x+22,y+15,9,9)];
 });
 const sites=new Set([...curated.keys(),selected]);
 const out=[],used=[];
 const legends=(g.mapId==='angel'?islandLabels:[]).map(([name,x,y])=>{
  const [u,v]=projectFlat(110+x*88,90+y*69,0,pitch),w=name==='隐潮高桥'?(g.mechanism?36:52):name.length*7.4+3;
  return rect(u,v-3.5,w,8);
 });
 const services=map.tiles.filter(t=>!g.properties?.[t.id]&&t.type!=='supply'&&t.type!=='hazard').map(t=>{
  const [x,y]=nodes[t.id];return rect(x,y+22,12,9);
 });
 const zone=[...footprints,...pawnRects,...ownership,...legends,...services];
 for(const id of sites){
  if(!Number.isInteger(id)||!g.properties?.[id])continue;
  const s=plan.sites.get(id);if(s?.role!=='plot')continue;
  const road=nodes[id],border=projectAngelSide(s.x,s.y+.15,s.z+s.hz*.28,pitch);
  if(dist(road,border)<32)continue;
  const hint=curated.get(id);
  const pad=locate(road,border,g.mapId==='desert'&&id===22?[...offsets,...dunePadSpare]:offsets,[...zone,...used],{preferred:hint?.slice(0,2)});
  if(!pad)continue;
  const lot=locate(border,road,g.mapId==='desert'&&id===22?[...roof,...duneLotSpare]:roof,[...zone,...used,pad],{preferred:hint?.slice(2,4)});
  if(!lot)continue;
  const path=[addStub(pad,lot),addStub(lot,pad)].filter(stub=>stubClear(stub,[...zone,...used]));
  used.push(pad,lot);
  out.push({tile:id,code:code(id),selected:id===selected,pad,lot,path});
 }
 return out;
}
export const pairBoundsOverlap=conflict;
