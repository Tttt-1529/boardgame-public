import {worldTile} from './board-projection.mjs';
import {edgeList} from './island.mjs';
// Mountain survey only: grade-preserving paths, approved walk sites and
// separate fixed terminus pads. Plot records never become rule positions.
const classic=[
 [0,-11.7852,10.0817,0.82],
 [1,-9.9929,5.5854,0.82],
 [2,-9.8138,2.6547,0.82],
 [3,-9.8550,0.5494,0.58],
 [4,-13.2519,-3.1342,0.86],
 [5,-11.9484,-5.1956,0.82],
 [6,-10.6697,-6.9935,0.82],
 [7,-6.5472,-4.9912,0.82],
 [8,-6.4685,-10.4766,0.82],
 [9,-5.7312,-6.6766,0.64],
 [10,-4.0787,-6.0170,0.82],
 [11,-2.0766,-5.6987,0.82],
 [12,0.8503,-5.7041,0.58],
 [13,2.5055,-5.8714,0.82],
 [14,4.1482,-6.5749,0.64],
 [15,6.0332,-10.5710,0.70],
 [16,9.3229,-9.0050,0.82],
 [17,8.4899,-3.9257,0.82],
 [18,13.5859,-3.2153,0.82],
 [19,12.9046,-1.4734,0.74],
 [20,8.1610,-1.9237,0.82],
 [21,7.6287,0.0889,0.82],
 [22,8.2398,2.4281,0.82],
 [23,9.1277,4.5197,0.82],
 [24,13.8104,5.9684,0.82],
 [25,9.7811,9.1302,0.82],
 [26,7.3594,9.8990,0.82],
 [27,4.5760,10.3374,0.82],
 [28,2.4129,9.6732,0.82],
 [29,0.4347,8.8258,0.86],
 [30,0.4687,4.6004,0.82],
 [31,-1.5673,5.0973,0.82],
 [32,-3.4073,6.2151,0.76],
 [33,-2.6834,10.4701,0.82],
 [34,-7.1010,10.5861,0.76],
 [35,-8.1737,6.5064,0.82],
 [36,-8.2676,0.3520,0.82],
 [37,-4.2408,-2.4913,0.82],
 [38,-2.1755,-2.6590,0.82],
 [39,0.2809,-4.0990,0.82],
 [40,4.5348,-1.9495,0.82],
 [41,3.4014,5.2794,0.82],
 [42,1.2644,0.4755,0.82],
 [43,-2.2080,1.1049,0.64],
 [44,-5.0188,1.8309,0.82],
],brawl=[
 [0,-11.7852,10.0817,0.82],
 [4,-13.2519,-3.1342,0.86],
 [11,-2.0766,-5.6987,0.82],
 [19,13.1557,-1.7382,0.80],
 [29,1.7001,9.4653,0.86],
 [32,-3.4073,6.2151,0.76],
];
export const mountainWaterway=x=>3.65+.020*(x+2.5)**2+.62*Math.sin(x*.32-.50);
export const mountainWaterHalf=x=>.72+.18*Math.cos(x*.3);
export const MOUNTAIN_STATION_IDS=Object.freeze([4,19,29]);
export const MOUNTAIN_DECLARED_LINKS=Object.freeze([[4,19],[19,29]]);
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
 const points=map.tiles.map(t=>[...worldTile(t),t.elevation??0]);
 const spans=edgeList(map).map(e=>{
  const a=points[e.a],b=points[e.b],dx=b[0]-a[0],dz=b[1]-a[1];
  return [a[0],a[1],dx,dz,a[2],b[2]-a[2],1/(dx*dx+dz*dz),e.path??'ring'];
 });
 const rim=points.slice(0,map.outer),rs=map.tiles.some(t=>t.type==='hazard')?brawl:classic;
 const benches=rs.filter(([_,x,z])=>!enclosed(rim,x,z)).map(([i,x,z,s])=>[x,z,1.01+s*.60,.93+s*.62,(map.tiles[i].elevation??0)-.24]);
 const data={rim,spans,benches};groundCache.set(map,data);return data;
}
export function mountainSurface(map,x,z){
 const {rim,spans,benches}=survey(map),inland=enclosed(rim,x,z);
 let min2=1e5,edge2=1e5,grade=0;
 for(let i=0;i<spans.length;i++){
  const [a,b,dx,dz,h,dh,inv]=spans[i],u=x-a,v=z-b,t=clamp((u*dx+v*dz)*inv);
  const d=(u-dx*t)**2+(v-dz*t)**2;
  if(d<min2){min2=d;grade=h+dh*t;}
  if(i<rim.length&&d<edge2)edge2=d;
 }
 const away=Math.sqrt(min2),bank=(inland?-1:1)*Math.sqrt(edge2);
 const noise=.076*Math.cos(x*.80+z*.44)+.049*Math.sin(z*.97-x*.66);
 const stream=Math.abs(z-mountainWaterway(x))/mountainWaterHalf(x),wet=fade(1.26,.82,stream);
 const shoulder=fade(2.85,.65,bank);
 // Near the surveyed route the slate deck stays above the earthwork.
 // The creek is a cut in the same land mass, not an imported lake.
 const hill=(grade-.19+noise)*(1-.26*fade(.10,3,-z));
 const ravine=mix(hill,-.30+noise*.06,wet*.99);
 // Steep dry ways cut into a rock shoulder. The lower creek remains
 // a separate gap on open posts. Near a deck the material top is
 // constrained below the original walk height, even on the uphill bank.
 const footing=fade(1.68,.39,away)*(1-wet*.99);
 const backed=mix(ravine,Math.max(ravine,grade+.032+noise*.10),footing);
 const dry=mix(Math.min(grade+.069,backed),backed,fade(.36,1.43,away));
 let y=mix(-.875,dry,shoulder),land=shoulder;
 for(const [a,b,wx,wz,top] of benches){
  const v=Math.hypot((x-a)/wx,(z-b)/wz);if(v>=1.29)continue;
  const foot=fade(1.29,.54,v);
  y=Math.max(y,mix(-.875,Math.min(top+noise*.56,grade+.015),foot));
  land=Math.max(land,foot);
 }
 return {x,z,y,land,wet,grade,road:away,bank};
}

export function mountainSidePlots(map){
 if(!map?.tiles||map.theme!=='mountain'||map.outer!==36||map.tiles.length!==45)return null;
 if(layoutCache.has(map))return layoutCache.get(map);
 const rows=(map.tiles.some(t=>t.type==='hazard')?brawl:classic).map(([id,x,z,scale])=>{
  const t=map.tiles[id],lot=['property','large'].includes(t.type);
  const hx=(lot?.983:1.04)*scale,hz=(lot?.985:1.035)*scale;
  const room=[[x,z],...[-1,1].flatMap(i=>[-1,1].map(j=>[x+i*hx*.86,z+j*hz*.86]))];
  const rests=room.map(([a,b])=>mountainSurface(map,a,b)),wet=rests.filter(s=>s.wet>.52).length;
  const high=t.elevation??0,y=Math.max(high-(t.type==='station'?.16:.21),Math.max(...rests.map(v=>v.y))+.055);
  return {id,type:t.type,role:lot?'plot':'venue',x,y,z,scale,hx,hz,rests,wet,high,road:worldTile(t)};
 });
 const sites=new Map(rows.map(s=>[s.id,s])),reserved=(x,z,r=0)=>rows.some(s=>Math.abs(x-s.x)<s.hx+r&&Math.abs(z-s.z)<s.hz+r);
 const info={scenery:'mountain',rows,sites,reserved};layoutCache.set(map,info);return info;
}
export function mountainWalkPad(t){
 const [x,z]=worldTile(t);return {x,y:t.elevation+.270,z,w:1.31,d:1.01,waterside:true,kind:t.type};
}
export function addMountainSiteWalls(batch,plan){
 for(const s of plan?.rows??[]){
  const w=s.hx*1.73,d=s.hz*1.69,base=s.y-.087;
  batch.add(w,.103,d,[s.x,s.y-.046,s.z],s.wet?0x887d6c:0x9b8b75);
  for(const p of s.rests.slice(1)){
   const h=Math.max(.053,base-p.y+.047);if(h<.110)continue;
   const x=s.x+(p.x-s.x)*.85,z=s.z+(p.z-s.z)*.79;
   batch.add(.138,h,.135,[x,base-h*.5,z],s.wet?0x746958:0x7a7065);
   if(h>.30)batch.add(.183,.087,.179,[x,base-.069,z],0xa3937f);
  }
 }
}
// Same authentic terminal system, but three separate station ground
// levels. No cable pieces float over walkable tiles or consume clicks.
export function mountainTerminals(batch,plan){
 const result=[];
 for(const id of MOUNTAIN_STATION_IDS){
  const s=plan?.sites.get(id);if(!s)continue;
  const {x,y,z,hx,hz}=s,w=hx*1.62,l=hz*1.61;
  const paint=id===4?0x674438:id===19?0x525651:0x626450,wall=0xd4b98c,glass=0x4b746e,bronze=0x9b7751,base=0x7a6c62;
  const part=(a,b,c,dx,dy,dz,tone)=>batch.add(a,b,c,[x+dx,y+dy,z+dz],tone);
  part(w,.092,l,0,.041,0,base);
  part(w*.92,.408,l*.59,0,.287,-l*.088,wall);
  part(w*.88,.305,l*.039,0,.289,l*.223,glass);
  // Stone pilasters and a row of glazing, not generic railway shed art.
  for(const u of [-.34,-.11,.11,.34])part(w*.052,.306,l*.098,w*u,.29,l*.232,wall);
  part(w*1.06,.078,l*.79,0,.529,-l*.022,paint);
  part(w*.96,.074,l*.57,0,.591,-l*.048,paint);
  part(w*.80,.058,l*.48,0,.656,-l*.071,paint);
  part(w*.49,.089,l*.059,0,.487,l*.388,bronze);
  for(const q of [-1,1])part(w*.08,.35,l*.074,w*.43*q,.221,l*.35,base);
  part(w*.17,.105,l*.17,0,.733,-l*.171,bronze);
  part(w*.082,.137,l*.073,0,.833,-l*.171,paint);
  part(w*.39,.038,l*.073,0,.909,-l*.171,bronze);
  result.push([id,s.high,s.x,+s.y.toFixed(3),s.z,+w.toFixed(3),+l.toFixed(3)]);
 }
 return result;
}
