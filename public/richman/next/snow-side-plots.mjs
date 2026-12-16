import {worldTile} from './board-projection.mjs';
import {edgeList} from './island.mjs';
// Authored Snow terrain follows only the outer snow circuit and its
// own frozen basin. Neither dry docks nor the Ridge pond are reused.
export const SNOW_BASIN=Object.freeze([-.34,-2.20,6.48,2.67]);
export const SNOW_PIER_DECOR=Object.freeze([
 ['landmark-station',[-2.10,-5.67],.14,.22,1.12],
 ['landmark-pine',[-4.64,2.99],.05,.25,1.1],
 ['landmark-pine',[5.18,2.15],.07,-.4,1.05]
]);
const standard=[
 [0,-12.9598,-4.6332,0.82],
 [1,-8.0722,-4.327,0.82],
 [2,-6.478,-4.9285,0.58],
 [3,-6.8375,-10.0245,0.86],
 [4,-4.0662,-10.6435,0.7],
 [5,-2.1958,-10.5834,0.7],
 [6,0.2707,-10.579,0.76],
 [7,1.3862,-6.9119,0.82],
 [8,3.2953,-6.8694,0.82],
 [9,5.6272,-6.1764,0.82],
 [10,7.9981,-5.3286,0.82],
 [11,13.2406,-6.4211,0.82],
 [12,9.8203,-4.5346,0.82],
 [13,13.5236,-2.6048,0.74],
 [14,12.9682,0.8018,0.82],
 [15,8.8578,-1.0522,0.76],
 [16,7.1385,0.3914,0.76],
 [17,5.5245,0.3939,0.64],
 [18,10.1755,3.7723,0.82],
 [19,10.7633,5.6013,0.82],
 [20,11.3457,7.9769,0.82],
 [21,6.7419,10.3365,0.82],
 [22,4.2996,6.9702,0.76],
 [23,2.039,7.2004,0.76],
 [24,-2.0406,10.4905,0.8],
 [25,0.1099,6.6691,0.82],
 [26,-1.7253,5.6643,0.64],
 [27,-5.873,7.3639,0.82],
 [28,-6.9164,3.2458,0.82],
 [29,-8.6307,7.5685,0.82],
 [30,-11.0308,7.8804,0.82],
 [31,-12.7158,3.2505,0.82],
 [32,-8.8127,2.9788,0.82],
 [33,-8.646,0.9221,0.82],
 [34,-8.6574,-0.968,0.82],
 [35,-9.0518,-2.6843,0.64],
 [36,-6.0002,-3.1504,0.82],
 [37,-2.161,-0.7734,0.82],
 [38,2.3698,-0.4022,0.82],
 [39,5.3412,-4.391,0.82],
 [40,6.5527,6.4761,0.82],
 [41,2.6175,3.3498,0.82],
 [42,-1.9943,2.1022,0.82]
];
const duel=[
 [0,-12.9598,-4.6332,0.82],
 [3,-6.8375,-10.0245,0.86],
 [13,13.5236,-2.6048,0.74],
 [17,6.6647,1.0947,0.58],
 [24,0.5668,7.0164,0.86],
 [32,-8.749,2.038,0.82]
];
const layoutCache=new WeakMap(),groundCache=new WeakMap();
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const fade=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const mix=(a,b,x)=>a+(b-a)*x;
function enclosed(rim,x,z){
 let inside=false;
 for(let i=0,j=rim.length-1;i<rim.length;j=i++){
  const [a,b]=rim[i],[c,d]=rim[j];
  if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
 }
 return inside;
}
function sampler(map){
 if(groundCache.has(map))return groundCache.get(map);
 const coords=map.tiles.map(t=>[...worldTile(t),t.elevation??0]),segments=edgeList(map).map(e=>{
  const t=coords[e.a],u=coords[e.b],dx=u[0]-t[0],dz=u[1]-t[1];
  return [t[0],t[1],dx,dz,t[2],u[2]-t[2],1/(dx*dx+dz*dz)];
 });
 const rim=coords.slice(0,map.outer),rows=map.tiles.some(t=>t.type==='hazard')?duel:standard;
 const ledges=rows.filter(([_,x,z])=>!enclosed(rim,x,z)).map(([i,x,z,s])=>[x,z,1.06+s*.56,1.01+s*.50,(map.tiles[i].elevation??0)*.51-.035]);
 const prep={rim,segments,ledges};groundCache.set(map,prep);return prep;
}
export function snowSurface(map,x,z){
 const {rim,segments,ledges}=sampler(map),onLand=enclosed(rim,x,z);let d2=1e4,edge2=1e4,rise=0;
 for(let i=0;i<segments.length;i++){
  const [a,b,dx,dz,lo,dh,inv]=segments[i],x0=x-a,z0=z-b,t=clamp((x0*dx+z0*dz)*inv),u=x0-dx*t,v=z0-dz*t;
  const dist=u*u+v*v;if(dist<d2){d2=dist;rise=lo+dh*t;}
  if(i<rim.length&&dist<edge2)edge2=dist;
 }
 const sd=(onLand?-1:1)*Math.sqrt(edge2),road=Math.sqrt(d2),[cx,cz,rx,rz]=SNOW_BASIN;
 const polar=Math.hypot((x-cx)/rx,(z-cz)/rz),ice=fade(1.09,.91,polar);
 const noise=.027*Math.sin(x*.72+z*.43)+.036*Math.cos(z*.7-x*.26);
 // Near an edge, the original route's elevation governs the cut of the
 // bank, but does not change the board's rule height or update timing.
 const snow=(.031+rise*.53+noise)*(.77+.23*fade(1.9,.3,road));
 const plate=mix(snow,-.191+noise*.21,ice),bankLand=fade(2.01,.35,sd);
 const leveled=mix(Math.min(plate,rise-.095),plate,fade(.37,1.50,road));
 const low=-.842+noise*.15;let y=mix(low,leveled,bankLand),land=bankLand;
 // Hold up real snowbanks where the solved off-shore shelves have a
 // bank-facing foundation. Smoothly fall into sea, rather than floating
 // a grid of identical exposed pilings around the whole expedition.
 for(const [a,b,wx,wz,top] of ledges){
  const range=Math.hypot((x-a)/wx,(z-b)/wz);if(range>=1.34)continue;
  const toe=fade(1.34,.58,range);
  y=Math.max(y,mix(low,Math.min(top+noise,rise+.045),toe));land=Math.max(land,toe);
 }
 return {x,z,y,ice,bank:sd,road,grade:rise,land};
}
export function snowSidePlots(map){
 if(!Array.isArray(map?.tiles)||map.theme!=='snow'||map.outer!==36||map.tiles.length!==43)return null;
 if(layoutCache.has(map))return layoutCache.get(map);
 const hot=map.tiles.some(t=>t.type==='hazard');
 const rows=(hot?duel:standard).map(([id,x,z,scale])=>{
  const t=map.tiles[id],lot=['property','large'].includes(t.type);
  const hx=(lot?.983:1.04)*scale,hz=(lot?.985:1.035)*scale;
  const points=[[x,z],...[-1,1].flatMap(i=>[-1,1].map(j=>[x+i*hx*.85,z+j*hz*.84]))];
  const rests=points.map(([u,v])=>snowSurface(map,u,v)),ice=rests.filter(p=>p.ice>.52).length;
  const ground=Math.max(...rests.map(s=>s.y)),high=t.elevation??0;
  const y=Math.max(high-(t.type==='station'?.11:.17),ground+(ice>0?.072:.04));
  return {id,type:t.type,role:lot?'plot':'venue',x,y,z,scale,hx,hz,road:worldTile(t),high,ice,rests};
 });
 const sites=new Map(rows.map(r=>[r.id,r]));
 const reserved=(x,z,radius=0)=>rows.some(r=>Math.abs(r.x-x)<r.hx+radius&&Math.abs(r.z-z)<r.hz+radius);
 const out={scenery:'snow',rows,sites,reserved};layoutCache.set(map,out);return out;
}
export function snowWalkPad(t){
 const [x,z]=worldTile(t);
 return {x,y:t.elevation+.268,z,w:1.33,d:1.03,waterside:true,kind:t.type};
}
export function addSnowSiteFootings(batch,plan){
 for(const s of plan?.rows??[]){
  const w=s.hx*1.72,d=s.hz*1.62;
  batch.add(w,.100,d,[s.x,s.y-.052,s.z],s.ice?0x728b9b:0x8ca2a8);
  const bottom=s.y-.078;
  for(const r of s.rests.slice(1)){
   if(bottom-r.y<.115)continue;
   const h=Math.max(.122,bottom-r.y+.040),x=s.x+(r.x-s.x)*.86,z=s.z+(r.z-s.z)*.86;
   batch.add(.116,h,.116,[x,bottom-h*.5,z],s.ice?0x526f82:0x6d8792);
  }
 }
}
