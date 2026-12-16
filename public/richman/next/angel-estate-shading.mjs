import {angelEstateTier} from './angel-houses.mjs';

// Baked-principle ambient contact, not a moving sun/shadow system: a single
// instanced mesh draws tapered contact islands on the tabletop and darkens
// the cream plaster just below projecting courses on both sides of each house.
const courses=[[],[],[.68],[.48,.73],[.36,.56,.75]];
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const finite=v=>Number.isFinite(Number(v))?Number(v):0;
function feather(T){
 const stops=[-.50,-.365,.365,.50],p=[],c=[],ids=[];
 for(let y=0;y<4;y++)for(let x=0;x<4;x++){
  p.push(stops[x],stops[y],0);
  c.push(1,1,1,x===0||x===3||y===0||y===3?0:.34);
 }
 for(let y=0;y<3;y++)for(let x=0;x<3;x++){const a=y*4+x;ids.push(a,a+1,a+5,a,a+5,a+4);}
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('color',new T.Float32BufferAttribute(c,4));
 g.setIndex(ids);return g;
}
export function describeAngelEstateShade(entry){
 const tier=angelEstateTier(entry?.level);
 if(!tier.stories)return [];
 const n=tier.stories,large=entry.tileType==='large',park=entry.building==='park';
 const k=clamp(finite(entry.scale)||1,.1,3),x=finite(entry.x),y=finite(entry.y),z=finite(entry.z);
 const trayD=large?1.37:1.20;
 const w=tier.w+(large&&n<4?.08:0),d=tier.d,wallZ=park?0:-.33,base=.13;
 const rows=[];
 const add=(kind,px,py,pz,width,height,rx=0,ry=0)=>rows.push({
  kind,position:[x+px*k,y+py*k,z+pz*k],size:[width*k,height*k],rx,ry
 });
 if(park){
  add('table',0,.132,0,w+.17,d+.15,-Math.PI/2);return rows;
 }
 // The shadow stays on the inset top where the tray is physically present.
 // The building extends slightly over the rear of shallow trays on the map;
 // never project across the neighbour/route just to make the rear look dark.
 const front=Math.min(trayD/2-.050,wallZ+d/2+.141);
 const rear=Math.max(-trayD/2+.050,wallZ-d/2-.127);
 add('table',0,.1327,(front+rear)/2,w+.222,front-rear,-Math.PI/2);
 // A narrow dark seam on the exposed lower cream wall supplements the ribbon
 // where the back terrace is shallow. Tint under the eaves or courses is
 // symmetrical, stops at the edges, and never touches a plaque/front badge.
 for(const side of [-1,1]){
  const ry=side<0?Math.PI:0,pz=wallZ+side*(d*.50+.0017);
  add('sill',0,base+.116,pz,w*.988,.030,0,ry);
  add('eave',0,base+tier.h-tier.eave*.84-.041,pz,w*.988,.085,0,ry);
  for(const f of courses[n])
   add('course',0,base+tier.h*f-.107-.037,pz,w*.986,.068,0,ry);
 }
 return rows;
}
export function createAngelEstateShading(T){
 const geometry=feather(T),material=new T.MeshBasicMaterial({
  color:0x392b33,vertexColors:true,transparent:true,opacity:.80,depthWrite:false,
  toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
 });
 const dummy=new T.Object3D();
 function build(entries,{quality}={}){
  const group=new T.Group();group.name='Angel Estate contact and courses';
  const rows=quality==='speed'?[]:entries.flatMap(e=>describeAngelEstateShade(e).map(row=>({...row,tile:e.tile})));
  if(rows.length){
   const mesh=new T.InstancedMesh(geometry,material,rows.length);
   mesh.name='estate-contact-instanced';mesh.renderOrder=1;
   rows.forEach(({position,size,rx,ry},i)=>{
    dummy.position.set(...position);dummy.rotation.set(rx,ry,0);dummy.scale.set(...size,1);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
   });
   mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);
   const plain=new T.Matrix4(),empty=new T.Matrix4().makeScale(0,0,0);let previous;
   function show(tile,visible){
    if(!Number.isInteger(tile))return;
    rows.forEach(({tile:id,kind,position,size,rx,ry},i)=>{
     if(id!==tile||kind==='table')return;
     if(visible){dummy.position.set(...position);dummy.rotation.set(rx,ry,0);dummy.scale.set(...size,1);dummy.updateMatrix();plain.copy(dummy.matrix);}
     mesh.setMatrixAt(i,visible?plain:empty);mesh.instanceMatrix.needsUpdate=true;
    });
   }
   group.userData.constructionShade=(tile)=>{
    if(tile===previous)return;
    show(previous,true);show(tile,false);previous=tile;
   };
   group.userData.dispose=()=>mesh.dispose();
  }else group.userData.dispose=()=>{};
  group.userData.batchCount=rows.length?1:0;
  group.userData.shadeCount=rows.length;
  group.userData.shadeTriangles=rows.length*18;
  return group;
 }
 return {build,dispose(){geometry.dispose();material.dispose();}};
}
