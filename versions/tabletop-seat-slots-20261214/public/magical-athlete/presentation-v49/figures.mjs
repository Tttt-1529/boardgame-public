import * as T from '../../sports/vendor/three.module.min.js';
import {group} from '../../sports/render-primitives.mjs';
import {RACERS} from './roster.mjs';
import {modelProfile} from './model-profile.mjs';

let rigImport;
const pending=[];
let scheduled=false;
function nextRig(){
 scheduled=false;
 const job=pending.shift();
 job?.();
 if(pending.length)scheduleRig();
}
function scheduleRig(){
 if(scheduled)return;
 scheduled=true;
 if(globalThis.requestIdleCallback)globalThis.requestIdleCallback(nextRig,{timeout:180});
 else setTimeout(nextRig,0);
}
const sample=new T.Vector3(),local=new T.Vector3();
const bodyInverse=new T.Matrix4();
function selectFallSamples(model){
 model.root.updateMatrixWorld(true);
 bodyInverse.copy(model.body.matrixWorld).invert();
 const directions=[new T.Vector3(0,-1,0)];
 for(let angle=0;angle<8;angle++){
  const a=angle*Math.PI/4;
  for(const y of [-1,0,1])directions.push(new T.Vector3(Math.cos(a),y,Math.sin(a)));
 }
 const min=directions.map(()=>-Infinity),contacts=[],jointContacts=[];
 const visit=o=>{
  if(!o.visible||o.userData.showcaseEffect||o.userData.effect)return;
  if(o.isMesh&&!o.userData.outlineShell&&!o.userData.lineOnly){
   const attr=o.geometry.attributes.position;
   const stride=Math.max(1,Math.floor(attr.count/(o.isSkinnedMesh||attr.count>8000?1600:160)));
   const localLimits=o.isSkinnedMesh?[-Infinity,-Infinity,-Infinity,-Infinity]:null;
   const localContacts=[];
   for(let i=0;i<attr.count;i+=stride){
    o.getVertexPosition(i,sample).applyMatrix4(o.matrixWorld).applyMatrix4(bodyInverse);
    for(let j=0;j<directions.length;j++){
     const extent=directions[j].dot(sample);
     if(extent>min[j]){min[j]=extent;contacts[j]={o,i};}
    }
    if(localLimits){
     const extents=[sample.x,-sample.x,sample.z,-sample.z];
     for(let j=0;j<extents.length;j++)if(extents[j]>localLimits[j]){
      localLimits[j]=extents[j];localContacts[j]={o,i};
     }
    }
   }
   jointContacts.push(...localContacts);
  }
  for(const child of o.children)visit(child);
 };
 visit(model.rig.container);
 const all=[...contacts,...jointContacts];
 const selected=all.filter((p,i)=>all.findIndex(c=>c.o===p.o&&c.i===p.i)===i);
 const shape=selected.map(({o,i})=>o.getVertexPosition(i,new T.Vector3()).applyMatrix4(o.matrixWorld).applyMatrix4(bodyInverse));
 const center=new T.Box3().setFromPoints(shape).getCenter(new T.Vector3());
 const sides=[[0,1],[0,-1],[1,1],[1,-1]].map(([axis,sign])=>{
  const distances=shape.map(p=>sign*(axis===0?p.z-center.z:p.x-center.x));
  return {axis,sign:axis===1?-sign:sign,height:-Math.min(...distances)};
 }).sort((a,b)=>a.height-b.height);
 model.fold=sides[0];model.center=center;
 return selected;
}
function selectSupportSamples(model){
 model.root.updateMatrixWorld(true);
 const contacts=model.rig.floorSamples.map(({o,i})=>{
  o.getVertexPosition(i,sample).applyMatrix4(o.matrixWorld);
  local.copy(sample);model.root.worldToLocal(local);
  return {o,i,x:local.x,z:local.z,y:local.y};
 }).sort((a,b)=>a.x-b.x);
 if(contacts.length<4)return [];
 const mid=Math.floor(contacts.length/2);
 return [contacts.slice(0,mid),contacts.slice(mid)].map(samples=>{
  const center=samples.reduce((p,s)=>({x:p.x+s.x/samples.length,z:p.z+s.z/samples.length}),{x:0,z:0});
  const metric=s=>Math.hypot(s.x-center.x,s.z-center.z);
  return samples.sort((a,b)=>metric(a)-metric(b)).slice(0,4);
 });
}
export function groundContacts(model,left,right){
 if(!model?.supports?.length)return false;
 model.root.updateMatrixWorld(true);
 [left,right].forEach((point,index)=>{
  point.set(0,0,0);
  for(const {o,i} of model.supports[index])point.add(o.getVertexPosition(i,sample).applyMatrix4(o.matrixWorld));
  point.divideScalar(model.supports[index].length);
 });
 return true;
}

export function groundFall(model,pose,surface){
 model.root.updateMatrixWorld(true);
 let floor=Infinity,x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
 for(const {o,i} of model.fallSamples){
  o.getVertexPosition(i,sample).applyMatrix4(o.matrixWorld);
  floor=Math.min(floor,sample.y);
  x0=Math.min(x0,sample.x);x1=Math.max(x1,sample.x);
  z0=Math.min(z0,sample.z);z1=Math.max(z1,sample.z);
 }
 if(!Number.isFinite(floor))return null;
 const correction=(surface+pose.hop-floor)*pose.ground;
 model.body.position.y+=correction/model.root.scale.y;
 // Rotating around a standing model's origin pushes its contact point sideways.
 local.set((x0+x1)/2,floor,(z0+z1)/2);
 model.root.worldToLocal(local);
 const settle=pose.ground*Math.min(1,Math.abs(pose.lean)/.72);
 model.body.position.x+=(pose.offsetX-local.x)*settle;
 model.body.position.z-=local.z*settle;
 return floor+correction;
}
let shadowMap;
const shadowPlane=new T.PlaneGeometry(1,1);
function contactShadow(parent){
 if(!shadowMap){
  const img=document.createElement('canvas');img.width=img.height=64;
  const c=img.getContext('2d'),g=c.createRadialGradient(32,32,4,32,32,32);
  g.addColorStop(0,'rgba(37,48,43,.59)');g.addColorStop(.43,'rgba(37,48,43,.34)');g.addColorStop(1,'rgba(37,48,43,0)');
  c.fillStyle=g;c.fillRect(0,0,64,64);shadowMap=new T.CanvasTexture(img);shadowMap.colorSpace=T.SRGBColorSpace;
 }
 const mesh=new T.Mesh(shadowPlane,new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
 mesh.rotation.x=-Math.PI/2;parent.add(mesh);return mesh;
}
function addRig(model,role){
 rigImport??=import('./rig-v63.bundle.mjs?v=79').catch(()=>import('./rig-v63/actor-rig.mjs?v=72'));
 return rigImport.then(({ActorRig})=>new Promise(resolve=>{
  pending.push(()=>{
   try{
    const rig=new ActorRig(role.id);
    model.rig=rig;
    const aligned=group(model.body),volume=group(aligned);
    aligned.rotation.y=-model.profile.heading;
    volume.scale.z=model.profile.depth;
    volume.add(rig.container);
    rig.pose({time:0});
    const {height,widthRatio,depthRatio}=rig.m.root.userData.boardPlacement;
    const giant=role.id==='hugebaby',legs=role.id==='legs';
    model.fit=Math.min((giant?1.98:legs?2.65:1.90)/height,(giant?2.10:2.04)/Math.max(1,widthRatio*1.54,depthRatio*1.90*model.profile.depth),1);
    model.fallSamples=selectFallSamples(model);
    if(model.center){aligned.position.x=-model.center.x;aligned.position.z=-model.center.z;}
    model.supports=selectSupportSamples(model);
    model.hover=rig.m.root.userData.boardPlacement.hover??0;
    rig.container.traverse(part=>{if(part.isMesh)part.castShadow=false;});
    model.root.userData.modelSource='v63-rig';resolve(true);
   }catch(error){console.warn('角色模型无法加载',role.id,error);resolve(false);}
  });
  scheduleRig();
 })).catch(error=>{console.warn('角色模型无法加载',error);return false;});
}

export function athleteModel(parent,id,{preview=true}={}){
 const role=RACERS[id],root=group(parent),body=group(root);
 root.userData.role=role.id;
 const shadow=preview?contactShadow(parent):null;
 if(shadow)shadow.visible=false;
 const model={root,body,shadow,id,fit:1,rig:null,profile:modelProfile(role.id),hover:0};
 if(shadow)root.visible=false;
 model.ready=addRig(model,role).then(ready=>{model.loadFailed=!ready;return ready;});
 return model;
}

export function cloneAthlete(model,id){
 const root=model.root.clone(),shadow=model.shadow?.clone(),parts=new Map();
 if(shadow)shadow.material=shadow.material.clone();
 function pair(source,copy){
  parts.set(source,copy);
  source.children.forEach((child,i)=>pair(child,copy.children[i]));
 }
 pair(model.root,root);
 const tint=new T.Color(RACERS[id].color).getHSL({});
 const materials=new Map(),geometries=new Map();
 const color=new T.Color(),sourceHSL={};
 function applyHue(color){
  const {s,l}=color.getHSL(sourceHSL);
  if(l<.07||l>.87||s<.16)return false;
  color.setHSL(tint.h,Math.min(.82,s*.55+tint.s*.35),l);
  return true;
 }
 function recolor(original){
  if(!original.color)return original;
  if(!materials.has(original)){
   color.copy(original.color);
   if(!applyHue(color))materials.set(original,original);
   else{
    const m=original.clone();
    m.color.copy(color);
    materials.set(original,m);
   }
  }
  return materials.get(original);
 }
 function recolorVertices(geometry){
  if(geometries.has(geometry))return geometries.get(geometry);
  const vertexColor=geometry.getAttribute('color'),n=vertexColor.itemSize;
  const rgb=new Float32Array(vertexColor.count*n);
  for(let i=0;i<vertexColor.count;i++){
   color.setRGB(vertexColor.getX(i),vertexColor.getY(i),vertexColor.getZ(i));
   applyHue(color);
   color.toArray(rgb,i*n);
   if(n===4)rgb[i*n+3]=vertexColor.getW(i);
  }
  const copy=new T.BufferGeometry();
  copy.setIndex(geometry.index);
  for(const [key,attribute] of Object.entries(geometry.attributes))copy.setAttribute(key,attribute);
  copy.setAttribute('color',new T.BufferAttribute(rgb,n));
  copy.morphAttributes=geometry.morphAttributes;
  copy.morphTargetsRelative=geometry.morphTargetsRelative;
  copy.groups=geometry.groups;
  copy.boundingBox=geometry.boundingBox;
  copy.boundingSphere=geometry.boundingSphere;
  copy.setDrawRange(geometry.drawRange.start,geometry.drawRange.count);
  geometries.set(geometry,copy);
  return copy;
 }
 for(const [source,copy] of parts){
  if(source.isSkinnedMesh){
   const bones=source.skeleton.bones.map(bone=>parts.get(bone));
   copy.bind(new source.skeleton.constructor(bones,source.skeleton.boneInverses),source.bindMatrix);
  }
  if(source.isMesh){
   const partMaterials=Array.isArray(source.material)?source.material:[source.material];
   if(source.geometry.hasAttribute('color')&&partMaterials.some(m=>m.vertexColors))copy.geometry=recolorVertices(source.geometry);
   copy.material=Array.isArray(source.material)?partMaterials.map(recolor):recolor(source.material);
  }
 }
 const rig=Object.create(Object.getPrototypeOf(model.rig));
 Object.assign(rig,model.rig);
 for(const key of ['nodes','heads','arms','legs','rearHooves','bodies','props','pupils','eyestalks','mouthParts'])rig[key]=model.rig[key].map(o=>parts.get(o));
 for(const key of ['container','wheel','socket','rocket','stirWands'])rig[key]=parts.get(model.rig[key])??null;
 const remap=entry=>({...entry,o:parts.get(entry.o)});
 rig.m={...model.rig.m,root:parts.get(model.rig.m.root)};
 rig.rest=model.rig.rest.map(remap);
 rig.floorSamples=model.rig.floorSamples.map(remap);
 return {...model,root,body:parts.get(model.body),shadow,rig,heading:undefined,
  supports:model.supports.map(group=>group.map(remap)),fallSamples:model.fallSamples.map(remap)};
}

export function poseAthlete(model,time,motion='idle',progress=0,winner=false,walk=null,cue=0,stir=null){
 model.body.position.set(0,0,0);
 model.body.rotation.set(0,0,0);
 if(model.rig){
  const moving=!!walk&&motion!=='warp';
  model.rig.pose({time,move:moving?1:0,progress,distance:walk?.distance??0,cue,style:motion,stride:walk?.stride,sticky:walk?.sticky,finished:winner,stir});
  return;
 }
 model.body.rotation.x=motion==='slide'?-.25:walk?.style==='sticky'?.18:0;
}

export function openMouth(model,amount){
 const rig=model.rig;
 if(!rig)return;
 for(const part of rig.mouthParts){
  const rest=rig.rest.find(item=>item.o===part);
  if(!rest)continue;
  part.scale.y=rest.s.y*(1+.22*amount);
  part.quaternion.copy(rest.q);part.rotateX(-.12*amount);
 }
}
