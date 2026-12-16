import {worldTile} from './board-projection.mjs';
import {edgeList} from './island.mjs';
// Independent authored Harbor data: 36-node classic circuit, or 52-node
// duel board with two actual bridges. Classic rules editions share the
// graph. Harbor's existing rectangular pier platform is not Angel terrain.
const standard=[
 [0,-12.056,-8.793,0.6,-0.047],
 [1,-9.872,-8.576,0.84,-0.047],
 [2,-7.878,-8.644,0.84,-0.047],
 [3,-5.456,-8.617,0.84,-0.047],
 [4,-2.728,-8.617,0.84,-0.047],
 [5,0,-8.617,0.84,-0.047],
 [6,2.728,-8.617,0.84,-0.047],
 [7,5.456,-8.617,0.84,-0.047],
 [8,8.184,-8.617,0.84,-0.047],
 [9,10.255,-8.573,0.84,-0.047],
 [10,12.056,-8.793,0.66,-0.047],
 [11,12.136,-7.273,0.6,-0.047],
 [12,11.88,-5.263,0.84,-0.047],
 [13,11.88,-2.705,0.78,-0.047],
 [14,11.88,-0.148,0.84,-0.047],
 [15,11.88,2.409,0.84,-0.047],
 [16,11.88,4.966,0.84,-0.047],
 [17,11.836,6.867,0.84,-0.047],
 [18,12.056,8.497,0.6,-0.047],
 [19,9.872,8.279,0.84,-0.047],
 [20,7.878,8.347,0.78,-0.047],
 [21,5.456,8.321,0.84,-0.047],
 [22,2.728,8.321,0.84,-0.047],
 [23,0,8.321,0.84,-0.047],
 [24,-2.728,8.321,0.84,-0.047],
 [25,-5.456,8.321,0.84,-0.047],
 [26,-7.878,8.347,0.84,-0.047],
 [27,-9.872,8.279,0.84,-0.047],
 [28,-12.056,8.497,0.66,-0.047],
 [29,-11.836,6.867,0.84,-0.047],
 [30,-11.88,4.966,0.78,-0.047],
 [31,-11.88,2.409,0.84,-0.047],
 [32,-11.88,-0.148,0.84,-0.047],
 [33,-11.88,-2.705,0.84,-0.047],
 [34,-11.88,-5.263,0.84,-0.047],
 [35,-11.836,-7.163,0.84,-0.047]
];
const duel=[
 [0,-12.056,-8.793,0.6,-0.047],
 [3,-3.913,-8.539,0.6,-0.047],
 [6,2.728,-8.617,0.84,-0.047],
 [9,10.912,-8.617,0.84,-0.047],
 [13,11.88,-2.705,0.78,-0.047],
 [17,11.839,6.483,0.84,-0.047],
 [20,7.224,8.418,0.72,-0.047],
 [23,0,8.321,0.84,-0.047],
 [27,-10.912,8.321,0.84,-0.047],
 [30,-11.88,4.966,0.78,-0.047],
 [40,5.617,-7.015,0.84,-0.047],
 [48,-7.337,5.351,0.84,-0.047]
];
const cache=new WeakMap();
export function harborSidePlots(map){
 if(!Array.isArray(map?.tiles)||map.outer!==36||![36,52].includes(map.tiles.length)||map.paths)return null;
 if(cache.has(map))return cache.get(map);
 const rows=(map.tiles.length===36?standard:duel).map(([id,x,z,scale,y])=>{
  const t=map.tiles[id],lot=t.type==='property'||t.type==='large';
  return {id,type:t.type,role:lot?'plot':'venue',x,z,y,scale,hx:scale*(lot?.975:1.05),hz:scale*(lot?.97:1),road:worldTile(t)};
 });
 const sites=new Map(rows.map(r=>[r.id,r]));
 const reserved=(x,z,radius=0)=>rows.some(s=>Math.abs(x-s.x)<s.hx+radius&&Math.abs(z-s.z)<s.hz+radius);
 const out={scenery:'harbor',rows,sites,reserved};
 cache.set(map,out);return out;
}
export function harborWalkPad(tile){
 const [x,z]=worldTile(tile);
 return {x,y:.27,z,w:1.43,d:1.075,kind:tile.type};
}
export function addHarborSlipFoundings(batch,plan){
 // A low dry-stone footing on the existing area of the dry quayside.
 // Different from Angel's stakes at estuaries; all these lots are inboard.
 for(const s of plan?.rows??[]){
  batch.add(s.hx*(s.role==='plot'?1.66:1.75),.105,s.hz*1.47,[s.x,s.y-.036,s.z],s.role==='plot'?0xa08c85:0x85909b);
 }
}

export function harborPierDecor(map){
 const hot=map.tiles.length===52;
 const stations=hot?[
  ['landmark-lighthouse',[0,-2.4],0,0,2.1],
  ['landmark-station',[-2.78,2.35],0,.13,1.44],
  ['landmark-bridge',[3.13,2.40],0,Math.PI*.22,1.29]
 ]:[
  ['landmark-lighthouse',[0,-2.4],0,0,2.1],
  ['landmark-station',[-3.65,5.2],0,.13,1.44],
  ['landmark-bridge',[4.5,4.7],0,Math.PI*.22,1.29]
 ];
 return {stations,span:hot?4.21:4.7,lights:hot?[-3.96,3.88]:[-4.88,4.83],base:hot?.86:.50,post:hot?1.72:1.41};
}
const roadProbe=new WeakMap();
export function distanceToHarborRoad(map,rect){
 if(!roadProbe.has(map))roadProbe.set(map,edgeList(map).map(({a,b})=>[worldTile(map.tiles[a]),worldTile(map.tiles[b])]));
 const [x,z,hx,hz]=rect;
 const corners=[[-hx,-hz],[-hx,hz],[hx,-hz],[hx,hz]];
 const edge=([u,v])=>Math.hypot(Math.max(0,Math.abs(x-u)-hx),Math.max(0,Math.abs(z-v)-hz));
 let best=Infinity;
 for(const [a,b] of roadProbe.get(map)){
  let lo=0,hi=1;
  for(const [j,pos,r] of [[0,x,hx],[1,z,hz]]){
   const d=b[j]-a[j];
   if(Math.abs(d)<1e-9){if(Math.abs(a[j]-pos)>r){lo=2;break;}continue;}
   const f=(pos-r-a[j])/d,t=(pos+r-a[j])/d;
   lo=Math.max(lo,Math.min(f,t));hi=Math.min(hi,Math.max(f,t));if(lo>hi)break;
  }
  if(lo<=hi)return 0;
  const dx=b[0]-a[0],dz=b[1]-a[1],norm=dx*dx+dz*dz||1;
  best=Math.min(best,edge(a),edge(b),...corners.map(([px,pz])=>{
   const u=x+px-a[0],v=z+pz-a[1],s=Math.min(1,Math.max(0,(u*dx+v*dz)/norm));
   return Math.hypot(u-s*dx,v-s*dz);
  }));
 }
 return best;
}
