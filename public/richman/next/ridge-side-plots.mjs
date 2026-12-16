import {worldTile} from './board-projection.mjs';
// Original ridge basin: the same centre, extents and green islands that
// the site renderer uses. No borrowed Harbor platform coordinates.
export const RIDGE_WATER=Object.freeze([0,.9,8.35,6.86]);
export const RIDGE_ISLETS=Object.freeze([[-6.6,-2.15],[6.9,1.1],[-4.7,4.57],[5.3,-5.2],[3.1,3.3]]);
const standard=[
 [0,-12.1056,-8.8426,0.58],
 [1,-9.9927,-8.5728,0.82],
 [2,-8.184,-8.6421,0.82],
 [3,-3.9216,-8.8426,0.58],
 [4,-2.147,-8.5891,0.82],
 [5,0,-8.6421,0.82],
 [6,2.728,-8.4971,0.82],
 [7,5.456,-8.6421,0.82],
 [8,8.184,-8.6421,0.76],
 [9,9.9927,-8.5728,0.82],
 [10,12.1056,-8.8426,0.58],
 [11,11.852,-7.2389,0.82],
 [12,11.905,-5.2626,0.82],
 [13,11.76,-2.7054,0.82],
 [14,11.905,-0.1482,0.82],
 [15,11.905,2.409,0.82],
 [16,11.852,4.3852,0.82],
 [17,10.6729,6.0116,0.64],
 [18,12.1282,7.1135,0.58],
 [19,7.9449,8.5688,0.58],
 [20,6.547,8.4436,0.64],
 [21,4.875,8.2926,0.82],
 [22,2.728,8.4906,0.64],
 [23,0,8.2006,0.82],
 [24,-2.728,8.3456,0.82],
 [25,-5.456,8.3456,0.82],
 [26,-8.184,8.3456,0.82],
 [27,-10.331,8.2926,0.82],
 [28,-12.1056,8.5461,0.58],
 [29,-11.9899,6.9872,0.64],
 [30,-11.76,4.9662,0.82],
 [31,-11.905,2.409,0.82],
 [32,-11.905,-0.1482,0.82],
 [33,-11.905,-2.7054,0.82],
 [34,-11.905,-5.2626,0.82],
 [35,-11.852,-7.2389,0.82],
 [36,-7.191,-5.2626,0.82],
 [37,-2.728,-6.8526,0.64],
 [38,0.2714,-6.9763,0.7],
 [39,2.728,-6.8526,0.64],
 [40,7.244,-5.8436,0.82],
 [41,7.191,-2.7054,0.82],
 [42,7.191,-0.1482,0.82],
 [43,7.191,2.409,0.82],
 [44,4.6025,6.6413,0.7],
 [45,2.728,6.7012,0.82],
 [46,0,6.5562,0.64],
 [47,-2.9994,6.6798,0.7],
 [48,-7.244,5.5471,0.82],
 [49,-7.191,2.409,0.82],
 [50,-7.191,-0.1482,0.82],
 [51,-7.191,-2.7054,0.82]
];
const duel=[
 [0,-12.1056,-8.8426,0.58],
 [3,-3.9216,-8.8426,0.58],
 [6,2.728,-8.4971,0.82],
 [9,10.912,-8.4971,0.82],
 [13,11.76,-2.7054,0.82],
 [17,11.8357,6.604,0.76],
 [20,7.6927,8.5684,0.58],
 [23,0,8.2006,0.82],
 [27,-10.912,8.2006,0.82],
 [30,-11.76,4.9662,0.82],
 [40,6.037,-7.0506,0.82],
 [48,-6.037,6.7541,0.82]
];
const cache=new WeakMap();
const within=(x,z,u,v,rx,rz)=>Math.hypot((x-u)/rx,(z-v)/rz)<1;
export function ridgeSurface(x,z){
 if(RIDGE_ISLETS.some(([u,v])=>within(x,z,u,v,1.44,1.02)))return {wet:false,y:-.025,ground:'green-islet'};
 if(!within(x,z,...RIDGE_WATER))return {wet:false,y:-.08,ground:'quay'};
 let y=within(x,z,0,.9,7.82,6.52)?-.058:-.063;
 for(let i=0;i<3;i++)if(within(x,z,2-i*2.05,2-i*1.08,2.8+i*.47,1.61+i*.21))y=Math.max(y,-.052+i*.006);
 return {wet:true,y,ground:'basin'};
}
export function ridgeSidePlots(map){
 if(!Array.isArray(map?.tiles)||map.outer!==36||map.inner!==16||map.tiles.length!==52||map.paths)return null;
 if(cache.has(map))return cache.get(map);
 const combat=map.tiles.some(t=>t.type==='hazard');
 const rows=(combat?duel:standard).map(([id,x,z,scale])=>{
  const t=map.tiles[id],lot=['property','large'].includes(t.type);
  const hx=scale*(lot?.987:1.04),hz=scale*(lot?.985:1.01);
  const pts=[[x,z],...[-1,1].flatMap(i=>[-1,1].map(j=>[x+i*hx*.87,z+j*hz*.87]))];
  const support=pts.map(([u,v])=>({x:u,z:v,...ridgeSurface(u,v)})),wet=support.filter(q=>q.wet).length;
  const y=Math.max(...support.map(q=>q.y))+(wet===5?.204:wet>0?.152:.041);
  return {id,type:t.type,role:lot?'plot':'venue',x,z,y,scale,hx,hz,road:worldTile(t),wet,support};
 });
 const sites=new Map(rows.map(r=>[r.id,r]));
 const reserved=(x,z,radius=0)=>rows.some(s=>Math.abs(x-s.x)<s.hx+radius&&Math.abs(z-s.z)<s.hz+radius);
 const out={scenery:'ridge',rows,sites,reserved};cache.set(map,out);return out;
}
export function ridgeWalkPad(t){
 const [x,z]=worldTile(t);return {x,y:.27,z,w:1.39,d:1.07,kind:t.type,waterside:true};
}
export function addRidgeParcels(batch,plan){
 for(const r of plan?.rows??[]){
  const br=r.wet>0,main=r.role==='plot'?0x718f92:0x8c9697,w=r.hx*1.71,d=r.hz*1.55;
  // Same stone frame whether dry or wet; water lots add four visible posts
  // with submerged lower ends and keep estate meshes above the water plane.
  batch.add(w,.090,d,[r.x,r.y-.034,r.z],main);
  if(!br)continue;
  const bottom=r.y-.068;
  for(const s of r.support.slice(1)){
   const end=s.wet?s.y-.23:s.y-.042,top=Math.max(end+.03,bottom+.010),h=top-end;
   batch.add(.102,h,.113,[r.x+(s.x-r.x)*.86,end+h*.5,r.z+(s.z-r.z)*.87],s.wet?0x4b6d80:0x667f88);
  }
  if(r.wet===5){
   batch.add(w*.91,.063,.07,[r.x,bottom-.077,r.z+d*.25],0x65808c);
   batch.add(w*.91,.063,.07,[r.x,bottom-.077,r.z-d*.25],0x65808c);
  }
 }
}
export function ridgePierDecor(){
 return [
  ['landmark-station',[.05,-2.90],.012,.10,1.45],
  ['landmark-bridge',[2.71,2.38],.028,Math.PI*.32,1.22]
 ];
}
