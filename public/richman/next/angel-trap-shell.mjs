import {mergeGeometries} from '../../magical-athlete/presentation-v49/BufferGeometryUtils.js';

import {ANGEL_TRAP_POP_MS,angelTrapContact} from './angel-trap-timing.mjs';

const clip=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{const t=clip(x);return t*t*(3-2*t);};
export const isAngelShell=value=>!!value&&(value.kind===undefined||value.kind==='trap');
export function sampleAngelTrapShells(game,now,{reduced=false,quality='standard'}={}){
 if(game?.mapId!=='angel'||game.phase!=='playing'||!Number.isFinite(now))return [];
 const low=reduced||quality==='speed',rows=new Map(),m=game.motion;
 for(const [id,value] of Object.entries(game.obstacles??{})){
  const tile=Number(id);
  if(!Number.isInteger(tile)||tile<0||!isAngelShell(value))continue;
  const placed=!low&&m?.kind==='effect'&&m.card==='trap'&&m.actor===value.owner&&m.fx?.tile===tile&&
   now>=m.start-150&&now<m.start+430;
  const n=placed?clip((now-m.start)/430):1,fold=smooth((n-.32)/.55);
  rows.set(tile,{tile,stage:placed?'deploy':'armed',open:.76*(1-fold),lift:.57*(1-smooth(n/.63)),scale:.54+.46*smooth(n/.68),at:null});
 }
 if(!low&&m?.kind==='walk'&&now>=m.start-150&&now<m.end){
  for(const entry of m.stepsFX??[]){
   const at=angelTrapContact(game,entry),tile=entry.tile;
   if(at===null||rows.has(tile))continue;
   if(now<at){
    rows.set(tile,{tile,stage:'approach',open:0,lift:0,scale:1,at});continue;
   }
   // A blocked activation leaves the original shield cue alone. An expired
   // or hidden frame never recreates a trap or restarts its animation.
   if(entry.key==='block')continue;
   const age=now-at,span=Math.min(ANGEL_TRAP_POP_MS,m.end-at);
   if(age>=span)continue;
   const fade=1-smooth((age/span-.60)/.40);
   rows.set(tile,{tile,stage:'snap',open:1.13*smooth(age/68)-.20*smooth((age-70)/78),
    lift:.15*Math.sin(Math.PI*clip(age/210)),scale:.38+.62*fade,at});
  }
 }
 return [...rows.values()].sort((a,b)=>a.tile-b.tile);
}

export function createAngelTrapShells(T,parent){
 const root=new T.Group();root.name='Angel Island | scallop clasp traps';root.visible=false;parent.add(root);
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.61,metalness:.05});
 const meshes=[];
 const shade=(g,c,x=0,y=0,z=0)=>{
  const a=new Float32Array(g.attributes.position.count*3),v=new T.Color(c);
  for(let i=0;i<a.length;i+=3){a[i]=v.r;a[i+1]=v.g;a[i+2]=v.b;}
  g.setAttribute('color',new T.BufferAttribute(a,3));g.translate(x,y,z);return g;
 };
 const orb=(x,y,z,{rx,ry,rz,color})=>shade(new T.SphereGeometry(1,14,8).scale(rx,ry,rz),color,x,y,z);
 const tube=(coords,r,c)=>shade(new T.TubeGeometry(new T.CatmullRomCurve3(coords.map(v=>new T.Vector3(...v))),5,r,5,false),c);
 const box=(w,h,d,x,y,z,c)=>shade(new T.BoxGeometry(w,h,d),c,x,y,z);
 // A sea-shell silhouette on a dark enamel base. Projected rib tips
 // deliberately stop short of seat-colored flags and parcel hit areas.
 const base=[
  orb(0,.067,.022,{rx:.54,ry:.071,rz:.385,color:0x303f45}),
  orb(0,.123,.047,{rx:.491,ry:.048,rz:.342,color:0xffc475}),
  orb(0,.157,.046,{rx:.415,ry:.029,rz:.285,color:0x7b4740}),
  orb(0,.181,.091,{rx:.141,ry:.094,rz:.137,color:0xfff4c2}),
  box(.16,.074,.14,0,.148,.319,0xfab44e),
 ];
 const top=[
  orb(0,.033,.235,{rx:.487,ry:.176,rz:.347,color:0xb44235}),
  orb(0,-.026,.239,{rx:.484,ry:.035,rz:.340,color:0xffb362}),
  orb(0,.079,.211,{rx:.417,ry:.157,rz:.298,color:0xe7774c}),
 ];
 for(const i of [-2,-1,0,1,2]){
  const x=i*.195;
  top.push(tube([[i*.033,.051,-.046],[x*.50,.163,.07],[x*.9,.214-Math.abs(i)*.013,.205],[x,.153,.398],[x*.94,.079,.508]],.027,i===0?0xffd598:0xffb479));
 }
 for(const [i,parts] of [base,top].entries()){
  const geo=mergeGeometries(parts);parts.forEach(g=>g.dispose());
  const m=new T.InstancedMesh(geo,mat,64);m.name=i?'coral lid and five ribs':'enamel foot and pearl';
  m.count=0;m.frustumCulled=false;root.add(m);meshes.push(m);
 }
 const ob=new T.Object3D(),rig=new T.Object3D();
 const hinge=new T.Vector3(0,.164,-.203);
 let key='';
 function update(rows,placement){
  const slots=rows.slice(0,64).map(r=>({r,at:placement(r.tile)})).filter(x=>x.at);
  const sig=slots.map(({r,at})=>[r.tile,r.open.toFixed(4),r.lift.toFixed(4),r.scale.toFixed(4),...at].join(':')).join('|');
  if(sig===key)return;key=sig;root.visible=!!slots.length;
  for(const [i,{r,at}] of slots.entries()){
   ob.position.set(at[0],at[1]+r.lift,at[2]);ob.rotation.set(0,at[3],0);ob.scale.setScalar(r.scale);ob.updateMatrix();
   meshes[0].setMatrixAt(i,ob.matrix);
   rig.position.copy(hinge);rig.rotation.set(-r.open,0,0);rig.updateMatrix();rig.matrix.premultiply(ob.matrix);
   meshes[1].setMatrixAt(i,rig.matrix);
  }
  for(const m of meshes){m.count=slots.length;m.instanceMatrix.needsUpdate=true;}
 }
 return {root,update,dispose(){root.removeFromParent();for(const m of meshes){m.geometry.dispose();m.dispose();}mat.dispose();}};
}
