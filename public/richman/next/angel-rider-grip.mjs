// The exported socket_hand points are illustrative and do not sit in the
// actual palms. Read the production hand geometry and touch the actual
// vehicle support surface; never retarget the empty socket alone.
const keyFor=n=>n.replaceAll(' ','_').replace(/\.?0\d{2}$/,'');
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const profiles={
 'char-courier':{radius:.100,bend:.24,stretch:1.76,extend:.38},
 'char-fox':{radius:.092,bend:.24,stretch:1.73,extend:.38},
 'char-pilot':{radius:.136,bend:.17,stretch:1.63,extend:.31},
 'char-garden':{radius:.081,bend:.27,stretch:2.03,extend:.48}
};
// Use a regular two-link triangle when reachable; the folds straighten while
// approaching full extension. Preserve an outward/downward elbow plane and a
// soft authored sleeve in the same original wardrobe material.
function hinge(T,start,end,length,side,d){
 const dir=end.clone().sub(start),gap=dir.length();
 if(gap<.00001)return start.clone();
 const axis=dir.multiplyScalar(1/gap);
 const n=new T.Vector3(side*.64,-.92,-.12);n.addScaledVector(axis,-n.dot(axis));
 if(n.lengthSq()<.0001)n.set(-axis.z,0,axis.x);
 n.normalize();
 const raised=clamp((length-gap)/Math.max(length,.04)+.12,.04,.42)*length*d.bend;
 return start.clone().lerp(end,.51).addScaledVector(n,raised);
}
export function bindAngelRiderGrip(T,root,key){
 const p=profiles[key];if(!p||!root?.traverse)return null;
 const arms=[null,null],ornaments=[];
 root.traverse(n=>{
  const name=keyFor(n.userData?.name??n.name);
  if(name==='pivot_arm_0')arms[0]=n;
  if(name==='pivot_arm_1')arms[1]=n;
  if(name==='pivot_parasol')ornaments.push(n);
 });
 if(arms.some(a=>!a))return null;
 const groups=new T.Group(),limbs=[];
 groups.name='angel supported grip sleeves';
 const upperG=new T.CylinderGeometry(.82,1,1,11),lowerG=new T.CylinderGeometry(.79,.85,1,11),capG=new T.SphereGeometry(1,12,8);
 const baseAxis=new T.Vector3(0,1,0),frameRot=new T.Quaternion(),q=new T.Quaternion();
 const point=new T.Vector3(),anchorP=new T.Vector3(),nworld=new T.Vector3(),oldCenter=new T.Vector3(),delta=new T.Vector3(),aim=new T.Vector3(),end=new T.Vector3();
 const localAxis=new T.Vector3(0,-1,.11).normalize();
 let active=false;
 for(const [i,arm] of arms.entries()){
  let hand=null,sleeve=null;
  arm.traverse(n=>{if(!n.isMesh)return;const s=keyFor(n.userData?.name??n.name);if(s==='expressive_hand')hand=n;else if(s==='fitted_sleeve')sleeve=n;});
  const a=hand?.geometry?.getAttribute('position');if(!a?.count||!sleeve?.material||Array.isArray(sleeve.material)){
   upperG.dispose();lowerG.dispose();capG.dispose();return null;
  }
  hand.geometry.computeBoundingBox();const center=hand.geometry.boundingBox.getCenter(new T.Vector3());
  const upper=new T.Mesh(upperG,sleeve.material),lower=new T.Mesh(lowerG,sleeve.material),seam=new T.Mesh(capG,sleeve.material);
  groups.add(upper,lower,seam);
  limbs.push({side:i?1:-1,arm,hand,sleeve,center,vertices:a,upper,lower,seam,handRoot:hand.position.clone(),
   handRotation:hand.quaternion.clone(),length:hand.position.clone().add(center).length(),wasVisible:true});
 }
 root.add(groups);groups.visible=false;
 const adorn=ornaments.map(o=>({o,position:o.position.clone(),rotation:o.quaternion.clone(),scale:o.scale.clone()}));
 const before=()=>{routeVisibility();};
 function routeVisibility(){
  if(!active)return;active=false;groups.visible=false;
  for(const j of limbs){
   j.hand.position.copy(j.handRoot);j.hand.quaternion.copy(j.handRotation);
   j.sleeve.visible=j.wasVisible;
  }
  for(const s of adorn){s.o.position.copy(s.position);s.o.quaternion.copy(s.rotation);s.o.scale.copy(s.scale);}
 }
 function put(r,a,b,radius){
  delta.copy(b).sub(a);const l=delta.length();r.visible=l>.001;if(!r.visible)return;
  r.position.copy(a).lerp(b,.5);r.quaternion.setFromUnitVectors(baseAxis,delta.multiplyScalar(1/l));
  r.scale.set(radius,l+.043,radius);
 }
 function apply(anchors,weight=1,{rightWeight=weight,ornamentFold=true}={}){
  if(!anchors||Math.max(weight,rightWeight)<.002)return null;
  routeVisibility();active=true;groups.visible=true;root.updateWorldMatrix(true,true);const contacts=[];
  for(const j of limbs){
   j.handRoot.copy(j.hand.position);j.handRotation.copy(j.hand.quaternion);j.wasVisible=j.sleeve.visible;
   const target=j.side<0?anchors.leftHand:anchors.rightHand,w=clamp(j.side<0?weight:rightWeight);
   if(w<.002||!target?.isObject3D){j.upper.visible=j.lower.visible=j.seam.visible=false;continue;}
   const shoulder=root.worldToLocal(j.arm.getWorldPosition(new T.Vector3()));
   oldCenter.copy(j.center);j.hand.localToWorld(oldCenter);root.worldToLocal(oldCenter);
   target.updateWorldMatrix(true,false);target.getWorldPosition(anchorP);
   if(target.userData.surface==='steering-wheel-grip')nworld.set(0,0,-1);else nworld.set(0,1,0);
   nworld.transformDirection(target.matrixWorld);
   aim.copy(anchorP);root.worldToLocal(aim);
   const requested=aim.clone().lerp(oldCenter,1-w);
   const originalLength=Math.max(.18,j.length),radius=p.radius;
   const stretch=Math.min(originalLength*p.stretch,originalLength+p.extend);
   const gap=requested.distanceTo(shoulder);
   if(gap>stretch)requested.sub(shoulder).multiplyScalar(stretch/gap).add(shoulder);
   const elbow=hinge(T,shoulder,requested,Math.min(stretch,Math.max(gap,originalLength)),j.side,p);
   const v=requested.clone().sub(elbow).normalize();
   q.setFromUnitVectors(localAxis,v);
   root.getWorldQuaternion(frameRot);frameRot.multiply(q);
   j.hand.parent.getWorldQuaternion(q).invert();q.multiply(frameRot);
   j.hand.quaternion.slerp(q,w*.78);j.hand.updateWorldMatrix(true,false);
   j.hand.position.copy(j.hand.parent.worldToLocal(root.localToWorld(requested.clone()))).sub(point.copy(j.center).applyQuaternion(j.hand.quaternion));
   j.hand.updateWorldMatrix(true,false);
   // Touch with the natural hand support vertex along the authored surface normal.
   // Do not put the hand centre inside the grip solid.
   let minimum=Infinity,idx=-1;
   for(let i=0;i<j.vertices.count;i++){
    point.fromBufferAttribute(j.vertices,i).applyMatrix4(j.hand.matrixWorld);
    const projection=point.dot(nworld);
    if(projection<minimum){minimum=projection;idx=i;}
   }
   point.fromBufferAttribute(j.vertices,idx).applyMatrix4(j.hand.matrixWorld);
   if(gap<=stretch) {
    delta.copy(anchorP).sub(point).multiplyScalar(w);
    j.hand.getWorldPosition(aim);aim.add(delta);
    j.hand.position.copy(j.hand.parent.worldToLocal(aim));j.hand.updateWorldMatrix(true,false);
    point.fromBufferAttribute(j.vertices,idx).applyMatrix4(j.hand.matrixWorld);
   }
   end.copy(j.center);j.hand.localToWorld(end);root.worldToLocal(end);
   j.sleeve.visible=false;
   put(j.upper,shoulder,elbow,radius);put(j.lower,elbow,end,radius*.87);
   j.seam.visible=true;j.seam.position.copy(elbow);j.seam.scale.setScalar(radius*.87);
   contacts.push({name:j.side<0?'leftHand':'rightHand',weight:w,error:point.distanceTo(anchorP),reach:gap,limit:stretch,point:point.clone()});
  }
  if(ornamentFold)for(const s of adorn){
   s.position.copy(s.o.position);s.rotation.copy(s.o.quaternion);s.scale.copy(s.o.scale);
   // Stow the original garden parasol behind the shoulder so its right hand
   // can go on the grip. Restore the real authored parasol after walking off.
   const f=Math.max(weight,rightWeight);s.o.position.y-=.26*f;s.o.position.z-=.60*f;
   s.o.quaternion.multiply(new T.Quaternion().setFromAxisAngle(baseAxis,.52*f));s.o.scale.multiplyScalar(1-.23*f);
  }
  return contacts;
 }
 return {apply,restore:before,dispose(){routeVisibility();groups.removeFromParent();upperG.dispose();lowerG.dispose();capG.dispose();}};
}
