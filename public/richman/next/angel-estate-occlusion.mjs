// Analytic, world-space line of sight for Angel's physical estates. Uses
// the actual gable profile, not just projected rectangles over the board.
// Orthographic rays toward the camera are parallel, independent of zoom.
import {angelEstateTier} from './angel-houses.mjs';
const safe=n=>Number.isFinite(n);
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const EPS=.017;
function intersectHalves(p,d,planes){
 let a=EPS,b=33;
 for(const [nx,ny,nz,k] of planes){
  const v=nx*p.x+ny*p.y+nz*p.z-k,s=nx*d.x+ny*d.y+nz*d.z;
  if(Math.abs(s)<1e-9){if(v>0)return null;continue;}
  const t=-v/s;
  if(s>0)b=Math.min(b,t);else a=Math.max(a,t);
  if(a>b)return null;
 }
 return a;
}
function planes(x,y,z,w,h,d){
 return [[1,0,0,x+w*.5],[-1,0,0,-x+w*.5],
  [0,1,0,y+h],[0,-1,0,-y],[0,0,1,z+d*.5],[0,0,-1,-z+d*.5]];
}
export function angelEstateVolumes(rows){
 return rows.flatMap(r=>{
  const tier=angelEstateTier(r.level),scale=clamp(r.scale||1,.1,3);
  if(tier.stories<2||r.building==='park'||![r.x,r.y,r.z].every(safe))return [];
  const x=r.x,z=r.z-.33*scale,floor=r.y,floorWall=floor+.13*scale;
  const w=(tier.w+(r.tileType==='large'&&tier.stories<4?.08:0))*scale,d=tier.d*scale,h=tier.h*scale,top=floorWall+h;
  const hw=(w+.172*scale)*.5,pitch=(tier.stories===2?.35:.29)*scale,peak=top+.029*scale+pitch;
  const roof=planes(x,top+.023*scale,z,hw*2,peak-top,d+.170*scale),slope=pitch/hw;
  roof.push([slope,1,0,peak+slope*x],[-slope,1,0,peak-slope*x]);
  const eave=planes(x,top-tier.eave*scale*.84,z,w+.132*scale,tier.eave*scale,d+.105*scale);
  return [{tile:r.tile,x,z,floor,peak,halfX:hw+.026,halfZ:d*.5+.112*scale,scale,
   solid:[planes(x,floorWall,z,w,h,d),eave,roof]}];
 });
}
export function angelViewObstructions(volumes,targets,direction,{limit=3}={}){
 if(![direction?.x,direction?.y,direction?.z].every(safe)||direction.z<=.001)return [];
 const found=new Map();
 for(const need of targets){
  if(!need?.rays?.length)continue;
  for(const house of volumes){
   let seen=0,first=Infinity;const threshold=need.minRays??1;
   for(const p of need.rays){
    if(![p?.x,p?.y,p?.z].every(safe))continue;
    // Default Angel has zero azimuth: cheap x-slab avoids most shape tests.
    if(Math.abs(direction.x)<.001&&Math.abs(p.x-house.x)>house.halfX)continue;
    let pending=Infinity;
    for(const solid of house.solid){const depth=intersectHalves(p,direction,solid);if(depth!==null)pending=Math.min(pending,depth);}
    if(Number.isFinite(pending)){seen++;first=Math.min(first,pending);}
   }
   if(seen<threshold)continue;
   const old=found.get(house.tile),cutY=house.floor+(need.kind==='parcel'?.245:.38)*house.scale;
   if(old){old.cutY=Math.min(old.cutY,cutY);old.first=Math.min(old.first,first);old.tags.add(need.kind);}
   else found.set(house.tile,{...house,cutY,first,tags:new Set([need.kind])});
  }
 }
 return [...found.values()].sort((a,b)=>a.first-b.first||String(a.tile).localeCompare(String(b.tile))).slice(0,limit)
  .map(({solid,tags,...r})=>({...r,tags:[...tags]}));
}
const OPEN=105,HOLD=96,CLOSE=180;
const easing=q=>(q=clamp(q),q*q*(3-2*q));
export function easeAngelCutaways(cache,target,at,{reduced=false}={}){
 const ids=new Set(target.map(x=>x.tile));
 for(const r of target){
  const p=cache.get(r.tile);
  if(p){p.target=r;p.seen=at;p.close=null;}
  else cache.set(r.tile,{target:r,entered:at,seen:at,close:null});
 }
 const out=[];
 for(const [id,p] of cache){
  const visible=ids.has(id),open=reduced?1:easing((at-p.entered)/OPEN);
  let strength=open;
  if(!visible&&(reduced||at-p.seen>HOLD)){
   if(reduced){cache.delete(id);continue;}
   p.close??={at:p.seen+HOLD,initial:easing((p.seen+HOLD-p.entered)/OPEN)};
   strength=p.close.initial*(1-easing((at-p.close.at)/CLOSE));
   if(strength<=0){cache.delete(id);continue;}
  }
  const t=p.target,cutY=t.peak*(1-strength)+t.cutY*strength;
  if(strength>.003)out.push({...t,cutY,feather:.085*t.scale,strength});
 }
 return out.sort((a,b)=>a.first-b.first).slice(0,4);
}
