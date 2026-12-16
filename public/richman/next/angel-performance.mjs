import {RIG_NAMES as AVATAR} from './angel-rig-roles.mjs';
// Angel human locomotion: deterministic distance-driven feet, real mesh-sole projection,
// and two-link visual trousers for the original rigid courier/scout assets.
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const sin01=t=>t<=0||t>=1?0:Math.sin(Math.PI*t);
const TAU=Math.PI*2;
const PROFILES={
 courier:{stride:.86,stance:.65,half:.159,heel:.17,clear:.125,pitch:.095,roll:.077,bob:.027,arm:.32,hip:.83,limbs:[.375,.407],r:.101},
 fox:{stride:.48,stance:.55,half:.168,heel:.31,clear:.152,pitch:.166,roll:.107,bob:.074,arm:.21,hip:.31,limbs:[.13,.145],r:.107},
 garden:{stride:.63,stance:.76,half:.170,heel:.055,clear:.053,pitch:.044,roll:.134,bob:.018,arm:.085,hip:.62},
 pilot:{}
};
const resolve=x=>typeof x==='number'?AVATAR[x]??'courier':String(x??'courier').replace(/^char-/,'');
const flatAngles=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
const sane=(n,f=0)=>Number.isFinite(n)?n:f;
const nameMatches=(child,n)=>{
 const a=String(child.userData?.name??child.name??'').replace(/_/g,' ');
 const b=n.replace(/_/g,' ');
 if(a===b)return true;
 return a.startsWith(b)&&/^[.]?\d{3}$/.test(a.slice(b.length));
};
const named=(root,n)=>{let found=null;root.traverse(child=>{if(!found&&nameMatches(child,n))found=child;});return found;};
const ar=new Set(['courier','fox','garden']);
export function sampleAngelPerformance(avatar,pos={},opts={}){
 const kind=resolve(avatar),d=PROFILES[kind],q=clamp(sane(pos.q)),phase=pos.phase??'idle';
 if(!d||!ar.has(kind))return null;
 const rest=!!opts.reduced||pos.anim==='Idle'||phase==='idle'||phase==='settle';
 const still=rest?0:smooth(clamp(q/.17))*smooth(clamp((1-q)/.17));
 const scale=clamp(sane(opts.scale,1),.5,1.6);
 const meters=Math.max(0,sane(opts.distance,((pos.step??1)-1+sane(pos.progress,q))*d.stride*scale*1.55));
 const unit=meters/(d.stride*scale),turn=clamp(sane(opts.turn),-1,1),seal=clamp(sane(pos.squash));
 const feet=[-1,1].map((side,i)=>{
  const full=unit+.5*i,u=((full%1)+1)%1,stance=u<d.stance;
  const reach=d.stride*d.stance*.5,rem=clamp((u-d.stance)/(1-d.stance));
  // While planted, displacement cancels root travel exactly; during swing,
  // smooth return has continuous position, and vertical arc touches down exactly.
  const spread=kind==='garden'?d.half*1.10:d.half;
  const fore=stance?reach-u*d.stride:mix(-reach,reach,smooth(rem));
  const lift=stance?0:d.clear*sin01(rem)**(kind==='fox'?1.55:kind==='garden'?2:1.22);
  const toe=stance?0:d.heel*sin01(rem)*Math.cos(Math.PI*rem);
  return {side:side*spread,fore:fore*still,lift:lift*still,toe:toe*still,
   planted:rest||still===0||stance,anchored:!rest&&still===1&&stance,
   cycle:u,anchorDistance:stance?meters+fore*scale:null};
 });
 const swing=still?Math.sin(unit*TAU)*still:0,span=Math.sin(unit*TAU*2)**2;
 const quick=kind==='fox'?sin01(clamp((q-.08)/.87))**1.7*.055:0;
 return {kind,phase,distance:meters,scale,feet,grounded:rest||feet.some(f=>f.planted),weight:swing,
  rootLift:rest?0:(d.bob*span*still+quick),
  torsoPitch:rest?.13*seal:d.pitch*still+d.pitch*.38*Math.abs(turn)*still,
  torsoRoll:d.roll*swing+turn*d.roll*.72*still,torsoYaw:-turn*.24*still+d.roll*.23*swing,
  torsoDrop:-(Math.abs(turn)*.075*still+seal*.20+(kind==='garden'?.061*still:0)),armSwing:d.arm*swing,laneMix:still};
}

function normalized(v){
 const n=Math.hypot(...v);
 return n>1e-9?v.map(x=>x/n):[0,0,1];
}
export function solveAngelKnee(hip,ankle,lengths,forward=[0,0,1]){
 const gap=ankle.map((n,i)=>n-hip[i]),length=Math.hypot(...gap);
 if(length<1e-8)return [hip[0],hip[1]-(lengths[0]??0),hip[2]];
 const axis=gap.map(n=>n/length),dot=axis.reduce((s,t,i)=>s+t*forward[i],0);
 let perp=forward.map((n,i)=>n-axis[i]*dot);
 if(Math.hypot(...perp)<1e-8){
  const hint=Math.abs(axis[0])<.8?[1,0,0]:[0,1,0];
  const d2=axis.reduce((s,t,i)=>s+t*hint[i],0);perp=hint.map((n,i)=>n-axis[i]*d2);
 }
 perp=normalized(perp);
 const [upper,lower]=lengths,reachable=clamp(length,Math.abs(upper-lower)+1e-5,upper+lower-1e-5);
 const center=(upper*upper-lower*lower+reachable*reachable)/(2*reachable);
 const rise=Math.sqrt(Math.max(0,upper*upper-center*center)),line=center/Math.max(1e-5,reachable)*length;
 return hip.map((h,i)=>h+axis[i]*line+perp[i]*rise);
}

export function bindAngelPerformance(T,object,avatar){
 const kind=resolve(avatar),d=PROFILES[kind];
 if(!d||!ar.has(kind)||!object?.traverse)return null;
 const ground=named(object,'socket_ground'), root=ground?.parent,torso=named(object,'pivot_performance');
 const left=named(object,'pivot_leg_-1'),right=named(object,'pivot_leg_1');
 const verified=!!(root&&torso&&(kind==='garden'||left&&right));
 if(!verified)return null;
 const arms=[named(torso,'pivot_arm_0'),named(torso,'pivot_arm_1')].filter(Boolean);
 const controller=new T.Group();controller.name='runtime-contact-trousers';root.add(controller);
 const joints=[];
 const originY=new T.Vector3(0,1,0),rx=new T.Vector3(1,0,0),rz=new T.Vector3(0,0,1);
 const tmp=new T.Vector3(),mid=new T.Vector3(),dir=new T.Vector3(),center=new T.Vector3();
 const wRot=new T.Quaternion(),pRot=new T.Quaternion(),tilt=new T.Quaternion(),leanR=new T.Quaternion();
 const linksGuard=new Set();const pad=kind==='garden'?.038:kind==='fox'?.033:.034;
 const upperGeo=d.limbs?new T.CylinderGeometry(.87,1,1,10):null;
 const lowerGeo=new T.CylinderGeometry(.80,.93,1,10);
 const seamGeo=d.limbs?new T.SphereGeometry(1,10,6):null;
 const skirt=kind==='garden'?named(torso,'trumpet shaped skirt'):null;
 for(const [i,leg] of [left,right].entries()){
  let shoe;
  if(kind==='garden'){shoe=[...torso.children].filter(n=>nameMatches(n,'dress shoe'))[i];}
  else shoe=named(leg,'shoe');
  const coords=shoe?.geometry?.attributes?.position;
  if(!shoe?.isMesh||!coords){for(const j of joints)j.trouser&&(j.trouser.visible=true);root.remove(controller);upperGeo?.dispose();lowerGeo.dispose();seamGeo?.dispose();return null;}
  const trouser=leg?named(leg,'trouser'):null,upper=trouser?.isMesh?new T.Mesh(upperGeo,trouser.material):null;
  const lower=upper||skirt?new T.Mesh(lowerGeo,upper?trouser.material:shoe.material):null;
  const seam=upper?new T.Mesh(seamGeo,trouser.material):null;
  if(upper){controller.add(upper,lower,seam);linksGuard.add(trouser);}
  else if(lower){lower.name='skirt-interior-stocking';controller.add(lower);}
  const points=new Float32Array(coords.count*3);
  for(let k=0;k<coords.count;k++){points[k*3]=coords.getX(k);points[k*3+1]=coords.getY(k);points[k*3+2]=coords.getZ(k);}
  joints.push({shoe,leg,trouser,upper,lower,seam,points});
 }
 controller.visible=false;
 const silk=kind==='courier'?named(torso,'snap_messenger_silk'):null;
 const altered=[torso,...arms,...(silk?[silk]:[]),...joints.map(x=>x.shoe)],saved=altered.map(o=>({o,t:o.position.clone(),q:o.quaternion.clone()}));
 let active=false;
 function restore(){
  if(!active)return;
  for(const {o,t,q} of saved){o.position.copy(t);o.quaternion.copy(q);}
  for(const a of linksGuard)a.visible=true;
  controller.visible=false;active=false;
 }
 function alter(mesh,a,b,r){
  dir.copy(b).sub(a);const size=dir.length();
  if(size<.002){mesh.visible=false;return;}
  mesh.visible=true;mesh.position.copy(mid.copy(a).lerp(b,.5));
  mesh.quaternion.setFromUnitVectors(originY,dir.multiplyScalar(1/size));
  mesh.scale.set(r,size+.036,r);
 }
 function apply(frame,{floorY,rootX,rootZ,pathYaw,bodyYaw,scale=frame?.scale??1}={}){
  if(!frame||frame.kind!==kind||!Number.isFinite(floorY))return null;
  if(active)restore();
  for(const {o,t,q} of saved){t.copy(o.position);q.copy(o.quaternion);}
  active=true;controller.visible=true;
  const yaw=sane(pathYaw,sane(bodyYaw)),turnYaw=sane(bodyYaw,yaw);
  const plantedYaw=flatAngles(turnYaw,yaw,frame.laneMix);
  const main=new T.Euler(frame.torsoPitch,frame.torsoYaw,frame.torsoRoll,'YXZ');
  if(kind==='fox'&&Number.isFinite(frame.authoredRise)){
   if(torso.position.y>0)torso.position.y*=clamp(frame.authoredRise);
   // Keep the planted-foot crouch readable under the low camera. The
   // original +X pose tips a second time at the same instant as the brake.
   torso.rotation.x*=.47;
  }
  torso.quaternion.multiply(leanR.setFromEuler(main));torso.position.y+=frame.torsoDrop;
  if(frame.bound){
   const {swing,splay,drag,hand}=frame.bound;
   // Rotate around the pelvis, not the ground socket. The mail satchel
   // hangs under the right shoulder: swing around it, never through it.
   tmp.set(0,.83,0).applyQuaternion(torso.quaternion);
   torso.position.x-=tmp.x;torso.position.z-=tmp.z;torso.position.y+=.83-tmp.y;
   torso.position.y*=.74;
   arms.forEach((arm,i)=>{
    const out=i?.545-.22*clamp((Math.abs(swing)-.64)/.23):-splay;
    const euler=new T.Euler((i?-1:1)*swing,0,out);
    arm.quaternion.slerp(leanR.setFromEuler(euler),frame.bound.release);
   });
   if(silk) silk.rotation.set(.16*drag,.19*drag,(.34+hand*.29)*drag);
  }else arms.forEach((arm,i)=>arm.quaternion.multiply(tilt.setFromAxisAngle(rx,(i?1:-1)*frame.armSwing)));
  root.updateWorldMatrix(true,true);
  root.getWorldPosition(center);
  const centerX=sane(rootX,center.x),centerZ=sane(rootZ,center.z),hit=[];
  for(const [i,j] of joints.entries()){
   const foot=frame.feet[i],obj=j.shoe,aim=foot.world?.[3]??plantedYaw,side=foot.side*scale,fore=foot.fore*scale+.045*scale;
   const wx=foot.world?.[0]??centerX+Math.cos(aim)*side+Math.sin(aim)*fore;
   const wz=foot.world?.[2]??centerZ-Math.sin(aim)*side+Math.cos(aim)*fore;
   const absoluteFloor=foot.world?.[1]??floorY+foot.lift*scale;
   // Express an independent shoe orientation in its actual animated parent's frame.
   wRot.setFromAxisAngle(originY,aim).multiply(tilt.setFromAxisAngle(rx,-foot.toe));
   if(!foot.planted)wRot.multiply(tilt.setFromAxisAngle(rz,(i===0?-1:1)*frame.weight*.075));
   obj.parent.getWorldQuaternion(pRot);
   obj.quaternion.copy(pRot.invert().multiply(wRot));
   obj.position.copy(obj.parent.worldToLocal(tmp.set(wx,absoluteFloor,wz)));
   obj.updateWorldMatrix(true,false);
   // Exact lowest transformed vertex, not a guessed shoe height or static AABB.
   const row=obj.matrixWorld.elements,pts=j.points;
   let min=Infinity;
   for(let k=0;k<pts.length;k+=3)min=Math.min(min,row[1]*pts[k]+row[5]*pts[k+1]+row[9]*pts[k+2]+row[13]);
   const correction=absoluteFloor-min;
   obj.position.copy(obj.parent.worldToLocal(tmp.set(wx,absoluteFloor+correction,wz)));
   obj.updateWorldMatrix(true,false);
   hit.push({x:wx,y:absoluteFloor,z:wz,planted:foot.planted,anchored:foot.anchored});
   if(j.upper&&j.leg){
    j.trouser.visible=false;
    const hip=root.worldToLocal(frame.bound?
     torso.localToWorld(new T.Vector3((i?1:-1)*.131,.872,0)):j.leg.getWorldPosition(new T.Vector3()));
    const ankle=root.worldToLocal(obj.getWorldPosition(new T.Vector3()));
    ankle.y+=pad;
    const bend=solveAngelKnee(hip.toArray(),ankle.toArray(),d.limbs),knee=new T.Vector3(...bend);
    alter(j.upper,hip,knee,d.r);alter(j.lower,knee,ankle,d.r);
    j.seam.position.copy(knee);j.seam.scale.setScalar(d.r*.90);
   }else if(skirt&&j.lower){
    // The dressed rig has no native shin. Begin *inside* the original
    // trumpet skirt (local hem ~.19 m); the same shade as the shoe reads as
    // a short stocking only if an authored hem pose exposes the gap.
    const fabric=torso.localToWorld(new T.Vector3((i===0?-1:1)*.155,.267,.108));
    const ankle=root.worldToLocal(obj.getWorldPosition(new T.Vector3()));
    ankle.y+=.055;
    alter(j.lower,root.worldToLocal(fabric),ankle,.064);
   }
  }
  return hit;
 }
 return {kind,apply,restore,dispose(){restore();root.remove(controller);upperGeo?.dispose();lowerGeo.dispose();seamGeo?.dispose();}};
}
