import {worldTile} from './board-projection.mjs';
import {edgeList} from './island.mjs';
// Desert-specific cadastral positions. Weather can point to any of its
// six original indices without changing these lots or its movement graph.
const regular=[
 [0,-14.0044,4.1438,0.82],
 [1,-13.2241,0.8816,0.82],
 [2,-12.4679,-1.5710,0.82],
 [3,-11.8615,-3.7662,0.82],
 [4,-8.9625,-6.8672,0.82],
 [5,-5.4092,-4.6566,0.64],
 [7,-1.7711,-6.1830,0.82],
 [8,0.1299,-6.3802,0.82],
 [9,1.9460,-10.2595,0.82],
 [10,2.5130,-6.6563,0.58],
 [11,4.0273,-5.6536,0.76],
 [12,5.7789,-5.3906,0.82],
 [13,9.8428,-8.2106,0.82],
 [14,7.6953,-4.4367,0.68],
 [15,12.7405,-4.1497,0.82],
 [16,14.0823,-0.2475,0.70],
 [17,9.7980,0.7555,0.70],
 [18,9.3620,2.2605,0.58],
 [19,7.7814,3.0257,0.82],
 [20,8.4648,4.6978,0.64],
 [22,13.2012,7.2721,0.76],
 [23,11.3238,9.6703,0.82],
 [24,8.6490,10.0120,0.82],
 [25,5.8754,10.3454,0.82],
 [26,3.6030,6.7140,0.82],
 [28,-0.2817,5.6737,0.58],
 [29,-3.2076,4.9610,0.82],
 [30,-5.2583,5.2810,0.82],
 [31,-7.1008,5.7331,0.82],
 [32,-8.1259,9.9095,0.82],
 [33,-8.7573,5.5345,0.70],
 [34,-9.9353,3.8495,0.70],
 [35,-7.7124,-0.9220,0.82],
 [36,-3.7551,-3.7515,0.82],
 [37,-0.6314,-3.1209,0.82],
 [38,2.7497,-2.7543,0.82],
 [39,4.9215,-2.6216,0.82],
 [40,8.2771,-2.7565,0.82],
 [41,5.6799,3.1401,0.82],
 [42,3.1701,2.9673,0.82],
 [43,0.5620,2.0113,0.82],
 [44,-3.1872,1.1189,0.82],
 [45,-5.0466,1.2368,0.82],
],heat=[
 [0,-14.0044,4.1438,0.82],
 [14,7.8764,-3.7688,0.86],
 [32,-8.1259,9.9095,0.82],
];
export const DUNE_OASIS=Object.freeze([-1.88,4.21,6.18,1.47]);
export const DUNE_WEATHER=Object.freeze([[6,-4.38,-10.34], [12,7.87,-9.25], [17,13.91,1.62], [21,13.56,5.56], [27,1.88,10.14], [32,-9.96,10.22]]);
export const DUNE_DECOR=Object.freeze([
 ['landmark-palm',[-6.64,1.16],.21,.91],
 ['landmark-island-rock',[4.57,1.26],.52,.87]
]);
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



function sample(map){
 if(groundCache.has(map))return groundCache.get(map);
 const pts=map.tiles.map(t=>[...worldTile(t),t.elevation??0]);
 const segments=edgeList(map).map(e=>{
  const a=pts[e.a],b=pts[e.b],dx=b[0]-a[0],dz=b[1]-a[1];
  return [a[0],a[1],dx,dz,a[2],b[2]-a[2],1/(dx*dx+dz*dz),e.path??'shelf'];
 });
 const rim=pts.slice(0,map.outer),rows=map.tiles.some(t=>t.type==='supply')?heat:regular;
 const footholds=rows.filter(([id,x,z])=>!enclosed(rim,x,z)).map(([id,x,z,w])=>[x,z,1.06+w*.60,1.00+w*.52,pts[id][2]-.17]);
 for(const [id,x,z] of DUNE_WEATHER)footholds.push([x,z,.87,.79,pts[id][2]-.20]);
 const f={rim,segments,footholds};groundCache.set(map,f);return f;
}
export function duneSurface(map,x,z){
 const {rim,segments,footholds}=sample(map),inland=enclosed(rim,x,z);
 let d2=1e5,edge2=1e5,rise=0,kind='outer';
 for(let i=0;i<segments.length;i++){
  const [a,b,dx,dz,h,dh,inv,path]=segments[i],u=x-a,v=z-b,t=clamp((u*dx+v*dz)*inv),dist=(u-dx*t)**2+(v-dz*t)**2;
  if(dist<d2){d2=dist;rise=h+dh*t;kind=path;}if(i<rim.length&&dist<edge2)edge2=dist;
 }
 const away=Math.sqrt(d2),beach=Math.sqrt(edge2)*(inland?-1:1),[cx,cz,rx,rz]=DUNE_OASIS;
 const wave=z-(cz+.17*Math.sin(x*.42)),oval=Math.hypot((x-cx)/rx,wave/rz);
 const water=fade(1.11,.78,oval),nearbeach=fade(2.38,.59,beach);
 const grain=.042*Math.cos(x*.67+z*.80)+.024*Math.sin(z*1.48+x*.24);
 const dunes=fade(2.55,.37,Math.abs(z+1.22+.11*x))*(.17+.085*Math.cos(x*.48));
 const sand=rise*.58+dunes+grain-.037;
 const leveled=mix(sand,Math.max(sand,Math.min(rise+.048,rise*.91+.040)),fade(1.29,.31,away)*(1-water*.95));
 const y0=mix(Math.min(leveled,rise+.059),leveled,fade(.47,1.49,away));
 const bottom=mix(y0,-.235+grain*.05,water*.98);
 let land=nearbeach,y=mix(-.863,bottom,land);
 for(const [u,v,wx,wz,top] of footholds){
  const c=Math.hypot((x-u)/wx,(z-v)/wz);if(c>=1.29)continue;
  const skirt=fade(1.29,.54,c);
  y=Math.max(y,mix(-.863,Math.min(top+grain*.68,rise+.046),skirt));land=Math.max(land,skirt);
 }
 return {x,z,y,water,land,road:away,beach,grade:rise,kind};
}
export function duneSidePlots(map){
 if(!map?.tiles||map.theme!=='desert'||map.tiles.length!==46||map.outer!==35)return null;
 if(layoutCache.has(map))return layoutCache.get(map);
 const rows=(map.tiles.some(t=>t.type==='supply')?heat:regular).map(([id,x,z,scale])=>{
  const tile=map.tiles[id],plot=['property','large'].includes(tile.type);
  const hx=(plot?.983:1.04)*scale,hz=(plot?.985:1.035)*scale;
  const points=[[x,z],...[-1,1].flatMap(i=>[-1,1].map(j=>[x+i*hx*.84,z+j*hz*.84]))],rests=points.map(([u,v])=>duneSurface(map,u,v));
  const planted=Math.max(...rests.map(r=>r.y)),wet=rests.filter(s=>s.water>.50).length;
  return {id,type:tile.type,role:plot?'plot':'venue',x,y:Math.max(tile.elevation-.181,planted+.056),z,scale,hx,hz,rests,wet,high:tile.elevation,road:worldTile(tile)};
 });
 const sites=new Map(rows.map(s=>[s.id,s])),reserved=(x,z,r=0)=>rows.some(s=>Math.abs(x-s.x)<s.hx+r&&Math.abs(z-s.z)<s.hz+r);
 const plan={scenery:'desert',rows,sites,reserved};layoutCache.set(map,plan);return plan;
}
export function duneWalkPad(t){
 const [x,z]=worldTile(t);return {x,y:t.elevation+.268,z,w:1.30,d:1.02,kind:t.type,tone:0xf2e1c7};
}
export function addDuneSideBases(batch,plan){
 for(const s of plan?.rows??[]){
  const w=s.hx*1.73,d=s.hz*1.63;
  batch.add(w,.101,d,[s.x,s.y-.05,s.z],s.wet?0xa18363:0xbd9c74);
  for(const at of s.rests.slice(1)){
   const top=s.y-.09,length=top-at.y+.072;if(length<.12)continue;
   batch.add(s.wet?.112:.173,length,s.wet?.124:.173,[s.x+(at.x-s.x)*.87,top-length*.5,s.z+(at.z-s.z)*.86],s.wet?0x7b685a:0xa8876a);
  }
 }
}
export function duneStormAnchor(map,id){
 const row=DUNE_WEATHER.find(r=>r[0]===id);
 if(!row)return null;
 const [n,x,z]=row,s=duneSurface(map,x,z);
 return {id:n,x,z,y:Math.max(s.y,map.tiles[n].elevation-.27)+.025,radius:.65};
}
