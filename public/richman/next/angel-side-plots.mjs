import {inspectAngelCoastGround} from './angel-scenery.mjs';
import {worldTile,projectFlat,BOARD_UNIT,framing,LEGACY_PITCH} from './board-projection.mjs';
import {ground} from './movement.mjs';

// Authored side sites for the 38-node classic / 42-node hot Angel boards.
// Indices are stable route IDs, not new route nodes. These dimensions reserve
// actual body/roof widths; broad road arcs and the gated high bridge are kept free.
const classic=[
  [0,-8.953,2.321,0.76],
  [1,-10.246,0.634,0.7],
  [2,-10.418,-0.883,0.76],
  [3,-10.061,-2.51,0.7],
  [4,-7.742,-5.536,0.58],
  [5,-6.374,-6.095,0.64],
  [6,-4.176,-7.096,0.76],
  [7,-1.567,-7.634,0.7],
  [8,2.471,-6.519,0.7],
  [9,4.325,-6.461,0.76],
  [10,6.808,-7.173,0.7],
  [11,8.647,-6.789,0.7],
  [12,10.685,-5.576,0.7],
  [13,11.669,-2.05,0.76],
  [14,11.726,-0.235,0.7],
  [15,11.053,1.127,0.58],
  [16,10.227,2.473,0.58],
  [17,7.643,5.287,0.76],
  [18,12.144,7.364,0.64],
  [19,7.976,7.455,0.64],
  [20,7.389,8.753,0.58],
  [21,5.867,8.812,0.58],
  [22,-0.054,5.255,0.58],
  [23,-3.272,6.301,0.7],
  [24,-4.394,7.727,0.58],
  [25,-5.885,7.577,0.7],
  [26,-7.588,6.459,0.7],
  [27,-11.073,8.535,0.58],
  [28,-5.786,5.134,0.7],
  [29,-4.235,0.438,0.76],
  [30,0.741,1.894,0.58],
  [31,4.153,3.897,0.7],
  [32,6.331,7.216,0.64],
  [33,-1.494,-6.123,0.76],
  [34,-2.926,-2.603,0.76],
  [35,1.528,-3.53,0.7],
  [36,5.434,-4.581,0.76],
  [37,9.007,-1.494,0.76]
];
const hot=[
  [0,-8.953,2.321,0.76],
  [8,-0.777,-7.451,0.64],
  [10,6.808,-7.173,0.7],
  [13,11.669,-2.05,0.76],
  [17,7.643,5.287,0.76],
  [21,6.033,8.759,0.7],
  [29,-4.235,0.438,0.76],
  [33,-1.324,-6.089,0.64]
];
const layouts=new WeakMap();
export const hasAngelSite=t=>!!t&&!['supply','hazard'].includes(t.type);
export const isAngelBuildLot=t=>t?.type==='property'||t?.type==='large';
export function angelSidePlots(map){
 if(!Array.isArray(map?.tiles)||![38,42].includes(map.tiles.length)||map.tiles[0]?.name!=='贝壳港 · 起点'||(map.tiles.length===38&&map.tiles[24]?.type!=='bank'))return null;
 if(layouts.has(map))return layouts.get(map);
 const rows=(map.tiles.length===38?classic:hot).filter(([id])=>hasAngelSite(map.tiles[id])).map(([id,x,z,scale])=>{
  const t=map.tiles[id],lot=isAngelBuildLot(t),hx=scale*(lot?.955:1),hz=scale*(lot?.94:.92);
  return {id,role:lot?'plot':'venue',type:t.type,x,z,scale,hx,hz,road:worldTile(t)};
 });
 const points=rows.flatMap(r=>[[r.x,r.z],...[-1,1].flatMap(i=>[-1,1].map(j=>[r.x+i*r.hx*.84,r.z+j*r.hz*.81]))]);
 const levels=inspectAngelCoastGround(map,points);
 for(let i=0;i<rows.length;i++){
  const r=rows[i],samples=levels.slice(i*5,i*5+5),w=Math.max(...samples.map(p=>p.height));
  const land=Math.max(...samples.map(p=>p.shore))<.05;
  r.y=Math.max(w+.024,land?-.34:-.36);
  r.samples=samples;
 }
 const sites=new Map(rows.map(r=>[r.id,r]));
 const reserved=(x,z,radius=0)=>rows.some(q=>Math.abs(x-q.x)<q.hx+radius&&Math.abs(z-q.z)<q.hz+radius);
 const out={rows,sites,reserved};
 layouts.set(map,out);return out;
}
export function projectAngelSide(x,y,z,pitch){
 return projectFlat(550+x/BOARD_UNIT,370+z*framing(LEGACY_PITCH).sin/BOARD_UNIT,y,pitch);
}
export function angelWalkPad(t){
 const [x,z]=worldTile(t);
 const lot=isAngelBuildLot(t),high=ground(t)+(lot?.144:.24);
 const tint=lot?0xc4a482:t.type==='hazard'?0xa66757:t.type==='supply'?0xc5a976:0xb49b83;
 // One and the same empty slab carries standing, walking and clicks. No
 // housing material or inherited building antialias silhouettes on this node.
 return {x,y:high,z,tint,w:1.38,d:1.03};
}
export function addAngelSideFoundations(batch,plan){
 for(const s of plan?.rows??[]){
  const stone=s.role==='plot'?0xa48e74:0x8d8774;
  const w=s.hx*1.86,d=s.hz*1.61,floor=s.y-.064;
  batch.add(w,.14,d,[s.x,floor,s.z],stone);
  for(const r of s.samples.slice(1)){
   if(floor-r.height<.13)continue;
   const h=floor-r.height+.018;
   batch.add(.125,h,.125,[r.x,floor-h*.50,r.z],0x75695d);
  }
 }
}
