// Additive rigid-GLB footwear contact. The solver never moves the rider root,
// seat, vehicle or route. Its targets are local to the leaning vehicle body.
import {solveAngelKnee} from './angel-performance.mjs';

const roles=new Set(['courier','fox','garden','pilot']);
const names=['leftFoot','rightFoot'];
const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
const clean=n=>n.replaceAll(' ','_').replace(/\.?0\d{2}$/,'');
const label=n=>clean(n.userData?.name??n.name);

export function sampleAngelVehicleFootTargets(kind,{phase=0,brake=0,reduced=false,center,radius=0}={}){
 if(kind!==2&&kind!==3&&kind!=='bike'&&kind!=='car')return null;
 const bike=kind===2||kind==='bike',p=!reduced&&Number.isFinite(phase)?phase:0;
 const stroke=bike&&Number.isFinite(radius)?clamp(radius,0,.18):0;
 const c=center??(bike?[.175,.4395,-.074]:[.154,.542,.33]);
 return Object.fromEntries(names.map((name,i)=>{
  const q=p+i*Math.PI;
  // With static H geometry default stroke is zero. The newer crank's actual
  // object sockets take precedence; numeric stroke supports identical replay.
  return [name,[(i?1:-1)*c[0],c[1]+stroke*Math.cos(q),c[2]+stroke*Math.sin(q)+(bike?0:clamp(brake||0)*.035)]];
 }));
}

function locate(root,re){const result=[];root.traverse(n=>{if(re.test(label(n)))result.push(n);});return result;}
function save(n){return {p:n.position.clone(),q:n.quaternion.clone(),v:n.visible};}
function reset(n,s){n.position.copy(s.p);n.quaternion.copy(s.q);n.visible=s.v;}

export function bindAngelVehicleFootContact(T,root,key){
 const role=key?.replace(/^char-/,'');
 if(!roles.has(role)||!root?.isObject3D)return null;
 const legs=['-1','1'].map(side=>locate(root,new RegExp('^pivot_leg_'+side+'$'))[0]);
 const feet=role==='garden'?locate(root,/^dress_shoe$/):role==='pilot'?locate(root,/^short_legs$/):legs.map(n=>n&&locate(n,/^shoe$/)[0]);
 if(feet.length!==2||feet.some(n=>!n?.isMesh||!n.geometry?.attributes?.position?.count))return null;
 root.updateWorldMatrix(true,true);
 // Independently order original visual parts on the rider's own lateral axis.
 const pivot=new T.Vector3();
 const localX=n=>root.worldToLocal(n.getWorldPosition(pivot)).x;
 feet.sort((a,b)=>localX(a)-localX(b));
 const axis=new T.Vector3(0,1,0),point=new T.Vector3(),base=new T.Vector3(),contact=new T.Vector3(),anchor=new T.Vector3(),dir=new T.Vector3();
 const rootQ=new T.Quaternion(),frameQ=new T.Quaternion(),parentQ=new T.Quaternion();
 const inverseFrame=new T.Matrix4(),toFrame=new T.Matrix4();
 const visual=new T.Group();visual.name='angel-mounted-foot-contact';root.add(visual);
 const fillers=['garden','pilot','fox'].includes(role)?new T.CapsuleGeometry(1,1,5,10):null;
 const pair=feet.map((foot,i)=>{
  const position=foot.geometry.attributes.position;
  const points=Array.from({length:position.count},(_,i)=>new T.Vector3().fromBufferAttribute(position,i));
  const leg=role==='courier'||role==='fox'?legs[i]:null;
  const cloth=leg&&locate(leg,/^trouser$/)[0];
  const tube=material=>new T.Mesh(fillers,material);
  const sections=cloth?[cloth.clone(),role==='fox'?tube(cloth.material):cloth.clone()]
    :role==='pilot'?[tube(foot.material),tube(foot.material)]
    :role==='garden'?[tube(foot.material)]:[];
  // Pilot ships a rigid pair of short leg meshes, not an articulated hip/ankle.
  // Capture garment attachment in that same animated torso's local frame.
  const pilotAttachment=role==='pilot'?foot.position.clone().add(new T.Vector3(0,.295,-.018)):null;
  sections.forEach(n=>{n.name='angel-mounted-contact-leg';n.visible=false;n.castShadow=true;visual.add(n);});
  // Preserve authored shoe/boot local rotation rather than assuming the GLB
  // mesh is modeled +Y up. Express it once relative to the role root.
  const orientation=root.getWorldQuaternion(new T.Quaternion()).invert().multiply(foot.getWorldQuaternion(new T.Quaternion()));
  // The original courier preview scene starts with stride; pivot rotation
  // belongs to the animation and only the actual footwear part defines rest.
  if(leg)orientation.copy(foot.quaternion);
  const bounds=cloth?new T.Box3().setFromBufferAttribute(cloth.geometry.attributes.position):null;
  return {foot,points,leg,cloth,sections,orientation,bounds,pilotAttachment};
 });
 let posed=false;
 const state=()=>pair.map(j=>[save(j.foot),j.cloth?.visible]);
 let saved=state();
 function restore(){
  if(!posed)return;
  pair.forEach((j,i)=>{reset(j.foot,saved[i][0]);if(j.cloth)j.cloth.visible=saved[i][1];j.sections.forEach(n=>n.visible=false);});
  posed=false;
 }
 function segment(mesh,a,b,span,width,overlap=.035,depth=width){
  dir.subVectors(b,a);
  const length=dir.length();
  mesh.visible=length>.006;
  if(!mesh.visible)return;
  mesh.position.copy(a).lerp(b,.5);
  mesh.quaternion.setFromUnitVectors(axis,dir.divideScalar(length));
  mesh.scale.set(width,(length+overlap)/span,depth);
 }
 function apply({frame,frames,targets,weight=1}={}){
  restore();
  if(!targets||!Number.isFinite(weight)||weight<=0)return null;
  weight=clamp(weight);
  const supports=names.map(name=>frames?.[name]??frame);
  if(supports.some(s=>!s?.isObject3D))return null;
  const goals=names.map((name,i)=>{
   const goal=targets[name],support=supports[i];
   if(goal?.isObject3D)return support.worldToLocal(goal.getWorldPosition(new T.Vector3()));
   if(goal?.isVector3)return support.worldToLocal(goal.clone());
   if(Array.isArray(goal)&&goal.length===3&&goal.every(Number.isFinite)){
    const v=new T.Vector3(...goal);return frame&&frame!==support?support.worldToLocal(frame.localToWorld(v)):v;
   }
   return null;
  });
  if(goals.some(v=>!v||!v.toArray().every(Number.isFinite)))return null;
  saved=state();posed=true;
  const result=[];
  pair.forEach((j,i)=>{
   const {foot,points}=j,frame=supports[i];
   frame.getWorldQuaternion(frameQ);inverseFrame.copy(frame.matrixWorld).invert();
   frame.worldToLocal(foot.getWorldPosition(base));
   foot.parent.getWorldQuaternion(parentQ).invert();
   rootQ.copy(parentQ).multiply(frameQ).multiply(j.orientation);
   foot.quaternion.slerp(rootQ,weight);
   foot.updateWorldMatrix(true,false);
   toFrame.multiplyMatrices(inverseFrame,foot.matrixWorld);
   // Project the lowest vertex after the actual pose; a Box3 does not suffice
   // because a leaned parent changes which vertex forms the contact patch.
   let low=Infinity,high=-Infinity;
   for(const v of points){point.copy(v).applyMatrix4(toFrame);low=Math.min(low,point.y);high=Math.max(high,point.y);}
   let x=0,z=0,count=0;
   for(const v of points){
    point.copy(v).applyMatrix4(toFrame);
    if(point.y<=low+(high-low)*.06+1e-7){x+=point.x;z+=point.z;count++;}
   }
   contact.set(x/count,low,z/count);
   // Keeping natural standing origin at weight 0 avoids a foot teleport while
   // boarding. At weight 1 the true bottom reaches the target exactly.
   base.addScaledVector(anchor.copy(goals[i]).sub(contact),weight);
   frame.localToWorld(base);foot.parent.worldToLocal(base);
   foot.position.copy(base);
   foot.updateWorldMatrix(true,false);
   if(weight>.12&&j.sections.length){
    root.worldToLocal(foot.getWorldPosition(anchor));
    if(j.pilotAttachment){
     const hip=root.worldToLocal(j.foot.parent.localToWorld(j.pilotAttachment.clone()));
     const footJoin=anchor.clone().add(new T.Vector3(0,.018,-.028));
     const knee=hip.clone().lerp(footJoin,.52).add(new T.Vector3(0,.008,.073));
     segment(j.sections[0],hip,knee,3,.094,.092,.101);
     segment(j.sections[1],knee,footJoin,3,.072,.086,.080);
    }else if(j.cloth){
     const hip=root.worldToLocal(j.leg.getWorldPosition(new T.Vector3()));
     const ankle=anchor.clone().add(new T.Vector3(0,role==='courier'?.04:.035,-.045));
     const total=role==='courier'?.765:.248;
     const gap=hip.distanceTo(ankle);
     const sane=Math.max(total,Math.min(total*1.3,gap+.018));
     const knee=new T.Vector3(...solveAngelKnee(hip.toArray(),ankle.toArray(),[sane*.52,sane*.48]));
     const span=j.bounds.max.y-j.bounds.min.y;
     if(role==='fox'){
      // A fitted, rounded calf shares the original cream trousers material
      // instead of vertically stretching the same broad cuff to the shoe.
      segment(j.sections[0],hip,knee,span,.86,.065);
      segment(j.sections[1],knee,ankle,3,.070,.060,.079);
     }else{
      segment(j.sections[0],hip,knee,span,.97);segment(j.sections[1],knee,ankle,span,.91);
     }
     j.cloth.visible=false;
    }else{
     // Finish beneath the authored skirt; never resize or hide the skirt.
     const hem=new T.Vector3(i?.17:-.17,.31,.015);
     segment(j.sections[0],hem,anchor,3,.072);
    }
   }
   toFrame.multiplyMatrices(inverseFrame,foot.matrixWorld);
   let observed=Infinity;for(const v of points)observed=Math.min(observed,point.copy(v).applyMatrix4(toFrame).y);
   const planted=contact.clone().lerp(goals[i],weight);planted.y=observed;
   result.push({name:names[i],target:goals[i].toArray(),contact:planted.toArray(),
    worldTarget:frame.localToWorld(goals[i].clone()).toArray(),worldContact:frame.localToWorld(planted).toArray(),
    heightError:observed-goals[i].y,weight});
  });
  return result;
 }
 function dispose(){restore();visual.removeFromParent();fillers?.dispose();}
 return {apply,restore,dispose,feet:[...feet]};
}
