import {worldTile} from './board-projection.mjs';
import {edgeList} from './island.mjs';
// Lantern street has its own cadastral survey. Day and night share every
// walk, wall and estate anchor; only the original transfer pairs change.
const classic=[
 [0,-10.3149,-4.2203,0.58],
 [1,-11.7590,-7.9841,0.82],
 [2,-9.8061,-9.7783,0.86],
 [3,-6.4407,-6.8603,0.76],
 [4,-4.3604,-6.4457,0.82],
 [5,-2.0626,-5.9777,0.82],
 [6,0.0819,-5.8069,0.82],
 [7,0.7751,-9.7686,0.82],
 [8,4.2601,-6.6054,0.82],
 [9,4.9396,-10.5592,0.82],
 [10,8.2564,-9.6222,0.82],
 [11,10.6501,-8.3890,0.82],
 [12,13.4998,-5.1132,0.82],
 [13,13.2267,-3.4132,0.68],
 [14,12.2433,-1.7745,0.76],
 [15,8.3097,-1.5562,0.82],
 [16,8.8850,0.4314,0.82],
 [17,9.8162,2.3861,0.82],
 [18,14.1129,2.5314,0.76],
 [19,9.6946,4.1359,0.76],
 [20,8.6641,5.9533,0.82],
 [21,9.2880,10.3358,0.82],
 [22,7.3845,10.0302,0.86],
 [23,4.8187,9.1865,0.82],
 [24,2.9172,4.9433,0.82],
 [25,0.6687,5.3785,0.82],
 [26,-1.2784,6.0861,0.82],
 [27,-3.3528,6.6752,0.82],
 [28,-5.8121,10.1605,0.82],
 [29,-8.3962,9.0262,0.82],
 [30,-10.2958,8.1476,0.82],
 [31,-12.7325,4.5234,0.80],
 [32,-9.5050,2.4391,0.58],
 [33,-9.9773,0.9355,0.64],
 [34,-10.1439,-0.6822,0.82],
 [35,-10.2572,-2.6120,0.82],
 [36,-8.1586,-2.3297,0.82],
 [37,-3.6062,-4.8366,0.58],
 [38,-1.4039,-1.0885,0.82],
 [39,2.2183,-5.1886,0.82],
 [40,5.6171,-1.9456,0.82],
 [41,7.2120,-5.4813,0.82],
 [42,6.8201,2.0695,0.82],
 [43,1.9117,0.3916,0.82],
 [44,-1.9245,0.5298,0.64],
 [45,-3.6131,4.8437,0.82],
 [46,-6.5805,5.4326,0.82],
],heat=[
 [0,-10.3149,-4.2203,0.58],
 [2,-9.8061,-9.7783,0.86],
 [13,13.2536,-4.0971,0.74],
 [16,8.8850,0.4314,0.82],
 [22,7.3845,10.0302,0.86],
 [31,-12.7325,4.5234,0.80],
 [32,-9.3528,1.7912,0.82],
];
export const LANTERN_CANAL=Object.freeze([-.43,2.83,7.62,1.31]);
export const LANTERN_GATE_IDS=Object.freeze([2,13,22,31]);
export const LANTERN_LANES=Object.freeze([[[2,22],[13,31]],[[2,13],[22,31]]]);
export const LANTERN_STREET_BAYS=Object.freeze([[-5.79,-.33,.45,.53],[4.32,-.34,.46,.44]]);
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




function survey(map){
 if(groundCache.has(map))return groundCache.get(map);
 const pts=map.tiles.map(t=>[...worldTile(t),t.elevation??0]);
 const edges=edgeList(map).map(e=>{
  const a=pts[e.a],b=pts[e.b],dx=b[0]-a[0],dz=b[1]-a[1];
  return [a[0],a[1],dx,dz,a[2],b[2]-a[2],1/(dx*dx+dz*dz)];
 });
 const rim=pts.slice(0,map.outer),rows=map.tiles.some(t=>t.type==='hazard')?heat:classic;
 const benches=rows.filter(([id,x,z])=>!enclosed(rim,x,z)).map(([id,x,z,k])=>[x,z,1.09+k*.62,1.0+k*.56,pts[id][2]-.093]);
 const e={rim,edges,benches};groundCache.set(map,e);return e;
}
export function lanternSurface(map,x,z){
 const {rim,edges,benches}=survey(map),inside=enclosed(rim,x,z);
 let d=1e5,b=1e5,grade=0;
 for(let i=0;i<edges.length;i++){
  const [a,f,dx,dz,y,dh,inv]=edges[i],u=x-a,v=z-f,t=clamp((u*dx+v*dz)*inv),q=(u-dx*t)**2+(v-dz*t)**2;
  if(q<d){d=q;grade=y+dh*t;}if(i<rim.length&&q<b)b=q;
 }
 const rimDist=(inside?-1:1)*Math.sqrt(b),[cx,cz,rx,rz]=LANTERN_CANAL;
 const canalDist=Math.hypot((x-cx)/rx,(z-cz-.15*Math.sin(x*.46))/rz),stream=fade(1.14,.81,canalDist);
 const wav=.015*Math.cos(x*.81+z*.34)+.016*Math.sin(z*.80-x*.52),edge=fade(2.22,.57,rimDist);
 const paving=.013+grade*.37+wav;
 let y=mix(-.847,mix(paving,-.246+.11*wav,stream*.95),edge),land=edge;
 for(const [u,v,wx,wz,h] of benches){
  const r=Math.hypot((x-u)/wx,(z-v)/wz);if(r>1.27)continue;
  const curb=fade(1.27,.53,r);y=Math.max(y,mix(-.847,Math.min(h+wav,grade+.012),curb));land=Math.max(land,curb);
 }
 return {x,z,y,land,stream,grade,curb:rimDist,road:Math.sqrt(d)};
}
export function lanternSidePlots(map){
 if(!map?.tiles||map.theme!=='sleepless'||map.tiles.length!==47||map.outer!==36)return null;
 if(layoutCache.has(map))return layoutCache.get(map);
 const rows=(map.tiles.some(t=>t.type==='hazard')?heat:classic).map(([id,x,z,scale])=>{
  const tile=map.tiles[id],plot=['property','large'].includes(tile.type);
  const hx=(plot?.983:1.04)*scale,hz=(plot?.985:1.035)*scale;
  const points=[[x,z],...[-1,1].flatMap(i=>[-1,1].map(j=>[x+i*.83*hx,z+j*.83*hz]))];
  const rests=points.map(([u,w])=>lanternSurface(map,u,w)),wet=rests.filter(r=>r.stream>.50).length;
  return {id,x,y:Math.max(tile.elevation-.152,Math.max(...rests.map(r=>r.y))+.054),z,scale,hx,hz,wet,rests,high:tile.elevation,type:tile.type,role:plot?'plot':'venue',road:worldTile(tile)};
 });
 const sites=new Map(rows.map(r=>[r.id,r])),reserved=(x,z,r=0)=>rows.some(s=>Math.abs(x-s.x)<s.hx+r&&Math.abs(z-s.z)<s.hz+r);
 const plan={scenery:'sleepless',rows,sites,reserved};layoutCache.set(map,plan);return plan;
}
export function lanternWalkPad(t,night=false){
 const [x,z]=worldTile(t);return {x,y:t.elevation+.271,z,w:1.30,d:1.00,kind:t.type,tone:night?0xc5c1c9:0xeadac6};
}
export function addLanternSideBases(batch,plan){
 for(const r of plan?.rows??[]){
  const stone=r.wet?0x696b73:0x867671;
  batch.add(r.hx*1.72,.113,r.hz*1.70,[r.x,r.y-.068,r.z],stone);
  for(const t of r.rests.slice(1)){
   const hi=r.y-.10,l=hi-t.y+.069;if(l<.103)continue;
   batch.add(.145,l,.155,[r.x+(t.x-r.x)*.87,hi-l/2,r.z+(t.z-r.z)*.86],stone);
  }
 }
}
export function lanternGates(batch,plan,night){
 return LANTERN_GATE_IDS.map(id=>{
  const s=plan.sites.get(id),{x,y,z,hx,hz}=s,w=hx*1.68,d=hz*1.65;
  const add=(a,b,c,u,v,f,col)=>batch.add(a,b,c,[x+u,y+v,z+f],col);
  const timber=0x754b4a,paint=0x6a4949,frame=0x996c51,glass=night?0xffd597:0xc29a6f,bronze=0xb9936f;
  add(w,.076,d,0,.044,0,0x897674);
  add(w*.88,.063,d*.83,0,.113,0,0xaa8f7b);
  for(const q of [-1,1]){
   add(w*.117,.679,d*.18,q*w*.342,.457,-d*.028,timber);
   add(w*.162,.245,d*.285,q*w*.342,.268,d*.137,frame);
  }
  add(w*.80,.120,d*.50,0,.781,-d*.063,paint);
  add(w*1.06,.064,d*.56,0,.850,-d*.065,paint);
  add(w*.895,.066,d*.44,0,.904,-d*.085,paint);
  add(w*.57,.059,d*.29,0,.958,-d*.093,frame);
  add(w*.368,.276,d*.284,0,.534,d*.037,bronze);
  add(w*.285,.228,d*.318,0,.534,d*.048,glass);
  add(w*.387,.042,d*.333,0,.676,d*.046,frame);
  add(w*.329,.044,d*.304,0,.39,d*.049,frame);
  for(const c of [-1,1])add(w*.032,.205,d*.035,c*w*.071,.531,d*.213,frame);
  return [id,s.high,s.x,+s.y.toFixed(3),s.z,night?'warm-lit':'paper'];
 });
}
export function lanternStreetBays(batch,map,night){
 for(const [i,[x,z,hx,hz]] of LANTERN_STREET_BAYS.entries()){
  const y=lanternSurface(map,x,z).y,k=i?0x725863:0x80636a;
  batch.add(hx*1.86,.07,hz*1.85,[x,y+.04,z],k);
  for(const c of [-1,1]){
   batch.add(.081,.66,.087,[x+c*hx*.59,y+.35,z],0x604251);
   batch.add(.155,.163,.148,[x+c*hx*.59,y+.593,z],night?0xfcc990:0xb58d76);
   batch.add(.169,.045,.156,[x+c*hx*.59,y+.683,z],k);
  }
 }
}
