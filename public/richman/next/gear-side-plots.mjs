import {worldTile} from './board-projection.mjs';
import {edgeList} from './island.mjs';
// Worst-case union: both moving beams remain traversable by a player
// already inside when the switch closes. Plot anchors never chase the switch.
const classic=[
 [0,-11.5503,-9.2303,0.82],
 [1,-8.6988,-5.8647,0.82],
 [2,-6.5375,-6.1674,0.82],
 [3,-5.2067,-9.9599,0.82],
 [4,-3.3369,-9.5694,0.80],
 [5,-2.4446,-4.8380,0.82],
 [6,-0.4014,-8.4417,0.82],
 [7,3.3649,-5.5618,0.76],
 [8,2.4302,-9.5750,0.82],
 [9,5.4670,-10.5207,0.82],
 [10,7.9272,-10.1956,0.82],
 [11,9.4047,-5.6623,0.76],
 [12,13.9060,-6.6057,0.82],
 [13,13.0450,-3.6569,0.82],
 [14,8.8713,-4.0116,0.64],
 [15,11.8036,-0.3633,0.82],
 [16,8.6999,2.3956,0.64],
 [17,9.1362,4.2342,0.82],
 [18,13.7694,6.5122,0.82],
 [19,9.3278,5.8402,0.58],
 [20,6.7465,6.1950,0.82],
 [21,5.1946,10.4238,0.82],
 [22,4.3668,5.8067,0.82],
 [23,1.9100,9.0781,0.74],
 [24,-1.5047,4.4221,0.82],
 [25,-3.5299,5.4283,0.82],
 [26,-5.4704,6.3470,0.82],
 [27,-5.3388,10.5900,0.76],
 [28,-7.5733,6.1151,0.82],
 [29,-9.3052,5.5785,0.70],
 [30,-13.6867,6.4037,0.82],
 [31,-13.2166,4.1790,0.86],
 [32,-8.3847,3.2385,0.82],
 [33,-11.4049,-0.2450,0.82],
 [34,-8.3331,-4.0008,0.82],
 [35,-12.4430,-3.6186,0.82],
 [36,-6.7238,1.1514,0.82],
 [37,-4.0005,1.1507,0.82],
 [38,-2.2823,-2.3725,0.76],
 [39,2.7397,1.2605,0.82],
 [40,4.8517,1.2053,0.82],
 [41,1.5727,-4.6885,0.82],
 [42,1.6193,-3.0479,0.64],
 [43,-1.3283,1.9879,0.82],
 [44,2.4620,3.6313,0.82],
 [45,7.6341,-6.1257,0.82],
 [46,4.1098,-3.5906,0.82],
 [47,7.0920,1.1298,0.76],
],brawl=[
 [0,-11.5503,-9.2303,0.82],
 [4,-3.6602,-9.5997,0.74],
 [13,9.2880,-5.2659,0.82],
 [23,1.9100,9.0781,0.74],
 [31,-13.2166,4.1790,0.86],
 [32,-8.1120,2.6514,0.82],
];
export const GEAR_CENTER=Object.freeze([.203,-.583]);
export const GEAR_RESERVE=1.54;
export const GEAR_CONTROL_IDS=Object.freeze([4,23,31]);
export const GEAR_FOUNDRY=Object.freeze([[-5.36,-4.26,.62,.52],[4.21,3.07,.61,.61]]);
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
 const edges=edgeList(map).map(r=>{
  const a=points[r.a],b=points[r.b],dx=b[0]-a[0],dz=b[1]-a[1];
  return [a[0],a[1],dx,dz,a[2],b[2]-a[2],1/(dx*dx+dz*dz)];
 });
 const rim=points.slice(0,map.outer),rs=map.tiles.some(t=>t.type==='hazard')?brawl:classic;
 const benches=rs.filter(([_,x,z])=>!enclosed(rim,x,z)).map(([_,x,z,r])=>[x,z,1.16+r*.55,1.14+r*.52]);
 const data={rim,edges,benches};groundCache.set(map,data);return data;
}
export function gearSurface(map,x,z){
 const {rim,edges,benches}=survey(map),inside=enclosed(rim,x,z);
 let d2=1e5,edge2=1e5,grade=0;
 for(let i=0;i<edges.length;i++){
  const [a,b,dx,dz,lo,dh,inv]=edges[i],u=x-a,v=z-b,t=clamp((u*dx+v*dz)*inv),d=(u-dx*t)**2+(v-dz*t)**2;
  if(d<d2){d2=d;grade=lo+t*dh;}if(i<rim.length&&d<edge2)edge2=d;
 }
 const signed=(inside?-1:1)*Math.sqrt(edge2),road=Math.sqrt(d2),[cx,cz]=GEAR_CENTER;
 const body=fade(2.04,.46,signed),rad=Math.hypot(x-cx,z-cz),pit=fade(2.44,1.69,rad);
 const floor=(.008+Math.cos(x*.54+z*.59)*.022)*.83+
   fade(.08,.38,grade)*(1-fade(.43,.70,grade))*.049;
 let land=body,y=mix(-.855,mix(floor,-.411,pit),body);
 for(const [u,v,hx,hz] of benches){
  const r=Math.hypot((x-u)/hx,(z-v)/hz),weight=fade(1.27,.52,r);
  y=Math.max(y,mix(-.855,floor-.075,weight));land=Math.max(land,weight);
 }
 return {x,z,y,land,road,pit,grade,signed};
}
export function gearSidePlots(map){
 if(!map?.tiles||map.theme!=='mechanic'||map.tiles.length!==48||map.outer!==36)return null;
 if(layoutCache.has(map))return layoutCache.get(map);
 const isHeat=map.tiles.some(t=>t.type==='hazard');
 const rows=(isHeat?brawl:classic).map(([id,x,z,scale])=>{
  const t=map.tiles[id],lot=t.type==='property'||t.type==='large';
  const hx=(lot?.983:1.04)*scale,hz=(lot?.985:1.035)*scale;
  const anchors=[[x,z],...[-1,1].flatMap(i=>[-1,1].map(j=>[x+i*hx*.84,z+j*hz*.84]))];
  const rests=anchors.map(([u,v])=>gearSurface(map,u,v)),grade=t.elevation;
  const y=Math.max(grade-.20,Math.max(...rests.map(r=>r.y))+.065);
  return {id,x,z,y,scale,hx,hz,rests,high:grade,role:lot?'plot':'venue',type:t.type,road:worldTile(t)};
 });
 const sites=new Map(rows.map(s=>[s.id,s]));
 const reserved=(x,z,r=0)=>rows.some(s=>Math.abs(x-s.x)<s.hx+r&&Math.abs(z-s.z)<s.hz+r);
 const plan={scenery:'mechanic',rows,sites,reserved};layoutCache.set(map,plan);return plan;
}
export function gearWalkPad(t,open=true){
 const [x,z]=worldTile(t);
 return {x,y:t.elevation+.272,z,w:1.31,d:1.00,kind:t.type,...(t.id>=36&&t.id<=44?{tone:open?0xe8ddd0:0xaaaeb3}:{tone:0xe4dfd9})};
}
export function addGearSiteFoundations(batch,plan){
 for(const s of plan?.rows??[]){
  const m=0x666977,steel=0x7e7f85,d=s.hz*1.65,w=s.hx*1.73;
  batch.add(w,.117,d,[s.x,s.y-.061,s.z],steel);
  const bottom=s.y-.091;
  for(const v of s.rests.slice(1)){
   const h=Math.max(.05,bottom-v.y+.065);if(h<.115)continue;
   const x=s.x+(v.x-s.x)*.87,z=s.z+(v.z-s.z)*.87;
   batch.add(.119,h,.122,[x,bottom-h*.5,z],m);
  }
 }
}
// Four visible brass/copper notches across the switchboard correspond
// to the actual horizontal/vertical lamp, not a new interaction.
export function gearControls(batch,plan,vertical){
 return GEAR_CONTROL_IDS.map(id=>{
  const s=plan.sites.get(id),{x,y,z,hx,hz}=s,w=hx*1.72,d=hz*1.61;
  const add=(a,b,c,u,v,q,col)=>batch.add(a,b,c,[x+u,y+v,z+q],col);
  const cast=0x434750,brass=0xb88e5d,ceramic=0xb2aaa0,display=0xf4cb7d,shell=0x5d606d;
  add(w,.121,d,0,.07,0,shell);
  add(w*.82,.37,d*.72,0,.29,-d*.043,cast);
  add(w*.71,.085,d*.57,0,.511,-d*.043,ceramic);
  add(w*.63,.033,d*.51,0,.567,-d*.043,shell);
  add(w*.075,.04,d*.084,w*.323,.586,-d*.184,brass);
  add(w*.075,.04,d*.084,-w*.323,.586,-d*.184,brass);
  add(vertical?w*.081:w*.49,.032,vertical?d*.347:d*.083,0,.601,-d*.042,display);
  add(w*.56,.069,d*.054,0,.367,d*.34,brass);
  for(const k of [-1,1])add(w*.091,.355,d*.08,w*.40*k,.292,d*.33,ceramic);
  return [id,s.high,x,+y.toFixed(3),z,vertical?'vertical':'horizontal'];
 });
}
// Machinery off the roads has bounded geometry. The center cog lives
// under the deck (top .365) and cannot represent a walkable crossroad.
export function gearFoundry(batch,map){
 for(const [i,[x,z,hx,hz]] of GEAR_FOUNDRY.entries()){
  const y=gearSurface(map,x,z).y,col=i?0x6a596e:0x576f76;
  batch.add(hx*1.83,.094,hz*1.83,[x,y+.049,z],0x6e6770);
  batch.add(hx*1.59,.39,hz*1.50,[x,y+.281,z],col);
  batch.add(hx*1.64,.060,hz*1.50,[x,y+.506,z],0xa89174);
  for(const f of [-.46,0,.46])batch.add(hx*.13,.167,hz*.15,[x+f*hx,y+.562,z],0x9c8267);
 }
}

// Playback reads only the already accepted 780ms gear operation. A fresh
// idle tab, ordinary reverse card, reduced motion or speed returns the detent.
export function gearDetent(g,p,{reduced=false}={}){
 const final=g.mechanism?Math.PI*.5:0,m=g.motion;
 if(reduced||m?.fx?.key!=='reverse'||!GEAR_CONTROL_IDS.includes(m.fx.tile)||!['open','closed'].includes(m.fx.variant)||!Number.isFinite(p))return final;
 const t=fade(.12,.86,p),start=Math.PI*.5-final;
 return mix(start,final,t);
}
