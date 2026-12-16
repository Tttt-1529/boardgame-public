// Model only: these are side-mounted direction signals and never barriers.
// The immutable route graph and authorized room state still decide passage.
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{const v=clamp(x);return v*v*(3-2*v);};
export function angelTideWingState(g,now,{reduced=false,quality='standard'}={}){
 if(g?.mapId!=='angel'||!Number.isFinite(now))return null;
 const open=g.mechanism===true,m=g.motion,variant=open?'open':'closed';
 if(!reduced&&quality!=='speed'&&m?.fx?.key==='tide'&&m.fx.variant===variant&&
    (m.kind==='settle'||m.kind==='effect'&&m.card==='tide')&&m.start<=now&&now<m.end){
  const t=ease((now-m.start)/Math.min(490,m.end-m.start));
  if(t<1)return {open,value:open?t:1-t,state:open?'opening':'closing',serial:m.serial};
 }
 return {open,value:open?1:0,state:variant};
}
export function tideWingAnchors(map,coord,ground){
 const path=map?.paths?.find(p=>p.id==='pearlgate'),n=path?.nodes;
 if(!Array.isArray(n)||n.length<3)return [];
 return [[n[0],n[1]],[n.at(-1),n.at(-2)]].flatMap(([id,next])=>{
  const a=map.tiles[id],b=map.tiles[next];if(!a||!b)return [];
  const [x,z]=coord(a),[xx,zz]=coord(b),dx=xx-x,dz=zz-z,L=Math.hypot(dx,dz);
  if(L<=.21)return [];
  const side=x>0?1:-1;
  const f=Math.min(.31,.74/L),bx=x+dx*f-side*dz/L*.60,bz=z+dz*f+side*dx/L*.60;
  // Distinct footing under the signal, to the side of the travel centers.
  return [{id,branch:next,side,at:[bx,ground(a)+.106+(ground(b)-ground(a))*f,bz],yaw:Math.atan2(dx,dz)}];
 });
}
export function createTideWings(T,parent){
 const root=new T.Group(),geo=new T.BoxGeometry(1,1,1),mat=new T.MeshStandardMaterial({roughness:.69,metalness:.04});
 root.name='Angel Island | side tide signals';parent.add(root);
 const fixed=new T.InstancedMesh(geo,mat,12),moving=new T.InstancedMesh(geo,mat,16);
 fixed.count=moving.count=0;fixed.frustumCulled=moving.frustumCulled=false;root.add(fixed,moving);
 const ob=new T.Object3D(),base=new T.Matrix4(),sub=new T.Object3D(),tint=new T.Color();
 const p0=new T.Vector3(),p1=new T.Vector3();
 let last='';
 function part(mesh,i,base,part,c,rz=0){
  const [x,y,z,w,h,d]=part;
  sub.position.set(x,y,z);sub.scale.set(w,h,d);sub.rotation.set(0,0,rz);sub.updateMatrix();
  mesh.setMatrixAt(i,ob.matrix.multiplyMatrices(base,sub.matrix));
  mesh.setColorAt(i,tint.set(c));
 }
 function update(anchors,state){
  if(!state||!anchors.length){root.visible=false;last='';fixed.count=moving.count=0;return;}
  const slots=anchors.slice(0,2),tag=slots.map(a=>[a.id,...a.at].join(':')).join(';')+'|'+state.value.toFixed(5);
  root.visible=true;if(last===tag)return;last=tag;
  let i=0,j=0;
  for(const a of slots){
   p0.set(...a.at);p1.set(0,1,0);
   const here=new T.Object3D();here.position.copy(p0);here.quaternion.setFromAxisAngle(p1,a.yaw);here.updateMatrix();base.copy(here.matrix);
   // Copper hinges, pale fins and basalt footing read differently from player's estate rings.
   part(fixed,i++,base,[0,.033,0,.43,.09,.36],0x56737b);
   part(fixed,i++,base,[0,.258,0,.115,.46,.15],0x748684);
   part(fixed,i++,base,[0,.492,0,.152,.075,.174],0xa7a48f);
   part(fixed,i++,base,[0,.57,0,.143,.044,.145],0xb2905d);
   const s=state.value;
   const wingEdge=tint.setHex(0x9f734d).lerp(new T.Color(0x647e78),s).getHex();
   for(const sign of [-1,1]){
    // Both slender fins on the same mast open in opposing arcs above the lane.
    const phi=sign*(.16+1.17*s);
    const x=-Math.sin(phi)*.27,y=.39+Math.cos(phi)*.27,z=.055*sign;
    part(moving,j++,base,[x,y,z,.113,.418,.112],wingEdge,phi);
    part(moving,j++,base,[x,y+.04,z+.063,.083,.295,.028],s>.49?0xd4d7b6:0xe7ba82,phi);
   }
  }
  fixed.count=i;moving.count=j;
  fixed.instanceMatrix.needsUpdate=moving.instanceMatrix.needsUpdate=true;
  fixed.instanceColor.needsUpdate=moving.instanceColor.needsUpdate=true;
 }
 return {root,update,dispose(){root.removeFromParent();fixed.dispose?.();moving.dispose?.();geo.dispose();mat.dispose();}};
}
