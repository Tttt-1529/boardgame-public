import {ANGEL_DICE_RELEASE} from './angel-dice-throw.mjs';
// Display-only. The room's raw per-die numbers and clock remain authoritative.
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const unit=(p,a,b)=>clamp((p-a)/(b-a));
const soft=t=>t*t*(3-2*t);
const arc=(p,a,b)=>p>a&&p<b?Math.sin(Math.PI*unit(p,a,b)):0;
export const DICE_LAND=.70, DICE_READ=.72;
export const HALF_DIE=Object.freeze([.445,.445,.430]);
export const DICE_NORMALS=Object.freeze([[0,0,1],[0,-1,0],[-1,0,0],[1,0,0],[0,1,0],[0,0,-1]].map(Object.freeze));
export function diceBeat(phase,reduced=false){
 const t=clamp(Number.isFinite(phase)?phase:0);
 if(reduced)return {beat:'read',visible:true,read:true,air:0,turn:1,trim:0,travel:1};
 return {
  beat:t<.14?'anticipate':t<.57?'release':t<DICE_READ?'touchdown':'read',
  visible:t>=.14,read:t>=DICE_READ,
  air:arc(t,.14,.57)*1.92+arc(t,.57,DICE_LAND)*.28,
  turn:soft(unit(t,.452,DICE_LAND)),trim:arc(t,.57,.77),
  travel:soft(unit(t,.14,.64))
 };
}
export function makeAngelDiceStage(T){
 const launchPoint=new T.Vector3(),right=new T.Vector3(), depth=new T.Vector3(), source=new T.Vector3(), center=new T.Vector3(), screen=new T.Vector3(), scratch=new T.Vector3();
 const axis=new T.Vector3(0,1,0),spinAxis=new T.Vector3(.54,.77,.35).normalize(),tempYaw=new T.Quaternion(),tempRoll=new T.Quaternion(),tempTarget=new T.Quaternion(),matrix=new T.Matrix4();
 const normals=DICE_NORMALS.map(v=>new T.Vector3(...v)),present=[];
 return function populate({camera,x,z,y,faces,phase,reduced,launch=null,support=()=>y}){
  const ds=diceBeat(phase,reduced), t=clamp(phase),n=clamp(faces.length,1,3);
  present.length=n;camera.updateMatrixWorld();
  let fromPalm=false;
  if(!reduced&&launch&&Number.isFinite(launch.x)&&Number.isFinite(launch.y)&&Number.isFinite(launch.z)){
   screen.copy(launchPoint.set(launch.x,launch.y,launch.z)).project(camera);
   fromPalm=Math.abs(screen.x)<.87&&Math.abs(screen.y)<.87;
  }
  const join=fromPalm?soft(unit(t,ANGEL_DICE_RELEASE,.52)):1;
  right.setFromMatrixColumn(camera.matrixWorld,0);right.y=0;right.normalize();
  if(right.lengthSq()<.1)right.set(1,0,0);
  depth.set(-right.z,0,right.x);
  source.set(x,y,z);screen.copy(source).project(camera);
  const sign=screen.x>.05?-1:1;
  const gap=1.79, pad=(n-1)*gap*.5;
  // Rows are arranged left-to-right in the camera, never beside a face/hat.
  const clear=1.72+pad+.33*ds.travel;
  center.copy(source).addScaledVector(right,sign*clear).addScaledVector(depth,-.38+.23*ds.travel);
  scratch.copy(center).add(right).project(camera);const xp=screen.copy(center).project(camera);
  const sx=Math.abs(scratch.x-xp.x);
  const margin=Math.max(.12,(pad+.90)*sx+.042);
  if(sx>.0001&&margin<.98)center.addScaledVector(right,(clamp(xp.x,-1+margin,1-margin)-xp.x)/sx);
  scratch.copy(center).add(depth).project(camera);const py=screen.copy(center).project(camera).y,sy=scratch.y-py;
  // Project the full release envelope, not merely the floor anchor. The
  // conservative bound accounts for the rotating cube and nearby terrain.
  if(Math.abs(sy)>.0001)for(let round=0;round<2;round++){
   let high=y,low=Infinity;
   for(let i=0;i<n;i++){
    const d=(i-(n-1)/2)*gap,h=Math.max(y,support(center.x+right.x*d,center.z+right.z*d));
    high=Math.max(high,h);low=Math.min(low,h);
   }
   const upper=screen.set(center.x,high+.28+ds.air+1.49,center.z).project(camera).y+.052;
   const lower=scratch.set(center.x,low+.23,center.z).project(camera).y-.025;
   const nudge=upper>.905?.905-upper:lower<-.896?-.896-lower:0;
   center.addScaledVector(depth,nudge/sy);
  }
  for(let i=0;i<n;i++){
   const slot=present[i]??{};
   const px=center.x+right.x*(i-(n-1)/2)*gap,pz=center.z+right.z*(i-(n-1)/2)*gap;
   const value=Number.isInteger(faces[i])&&faces[i]>=1&&faces[i]<=6?faces[i]:1;
   tempTarget.setFromUnitVectors(normals[value-1],axis);
   tempYaw.setFromAxisAngle(axis,.24+i*.16);tempTarget.premultiply(tempYaw);
   // A single lord's die rests flat on its final glove until release.
   // Players, screen-edge fallback and vehicle rows keep the legacy spin.
   const spinning=fromPalm&&launch.rested&&n===1?Math.max(0,t-ANGEL_DICE_RELEASE*(1-join)):t;
   tempRoll.setFromAxisAngle(spinAxis,spinning*(15.2+i*1.7)+i);
   if(!slot.rotation)slot.rotation=new T.Quaternion();
   slot.rotation.copy(tempRoll).slerp(tempTarget,ds.turn);
   slot.scale=1.04+ds.trim*.045;
   matrix.makeRotationFromQuaternion(slot.rotation);
   const m=matrix.elements;
   const vertical=slot.scale*(Math.abs(m[1])*HALF_DIE[0]+Math.abs(m[5])*HALF_DIE[1]+Math.abs(m[9])*HALF_DIE[2]);
   slot.x=px;slot.z=pz;
   slot.ground=Math.max(y,support(px,pz));
   slot.y=slot.ground+.28+vertical+ds.air*(1-i*.09);
   if(fromPalm&&join<1){
    const side=(i-(n-1)/2)*.33,dx=side*right.x,dz=side*right.z;
    // Opposite-side landing (notably the parasol keeper): clear
    // the crown before crossing the face. Preserve the .52 join time.
    const across=launch.rested&&n===1&&((launchPoint.x-x)*right.x+(launchPoint.z-z)*right.z)*sign<0;
    const lateral=across?soft(unit(t,.225,.52)):join;
    slot.x=launchPoint.x+dx+(px-launchPoint.x-dx)*lateral;
    slot.z=launchPoint.z+dz+(pz-launchPoint.z-dz)*lateral;
    slot.y=launchPoint.y+(slot.y-launchPoint.y)*join+arc(t,ANGEL_DICE_RELEASE,.52)*(across?1.24:.92);
    slot.scale=(.32+.04*soft(unit(t,.055,ANGEL_DICE_RELEASE)))*(1-join)+slot.scale*join;
   }
   slot.value=value;slot.visible=ds.visible||fromPalm&&t>=.055;
   slot.fromPalm=fromPalm;slot.read=ds.read;slot.clearance=vertical;present[i]=slot;
  }
  return present;
 };
}
export function purchaseBeat(p,reduced=false){
 if(reduced)return {prime:0,seal:0,tail:0,deed:0,ring:1};
 const prime=arc(p,.04,.31),seal=arc(p,.26,.52),tail=soft(unit(p,.40,.87));
 return {prime,seal,tail,deed:soft(unit(p,.13,.32))*(1-soft(unit(p,.69,.91))),ring:(.22*prime+.64*seal+.32*(1-tail))*soft(unit(p,.12,.28))};
}
