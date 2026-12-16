// Additive, rig-local character acting. Timing is a sample of the recorded
// card, never a gate for spending it, the prop, movement, or the next turn.
const curves=Object.freeze({
 4:{gesture:'mirror-glance',side:0},
 9:{gesture:'ledger-stamp',side:1},
 11:{gesture:'compass-present',side:1},
});
const clip=(n,l=0,h=1)=>Math.min(h,Math.max(l,n));
const ramp=(t,a,b)=>{const x=clip((t-a)/(b-a));return x*x*(3-2*x);};
const swell=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d));
export function sampleAngelAliasCardActing(avatar,t,{reduced=false,quality='standard',riding=false,interrupted=false}={}){
 const profile=Object.hasOwn(curves,avatar)?curves[avatar]:null;
 if(!profile||reduced||quality==='speed'||riding||interrupted||!Number.isFinite(t)||t<=.025||t>=.94)return null;
 const ready=swell(t,.025,.15,.22,.39),send=swell(t,.17,.32,.49,.68),returning=swell(t,.48,.66,.77,.94);
 let left,right,face;
 if(avatar===4){
  // A quick check in the mirror, then a small outward turn of the wrist.
  left=[-.56*ready-.23*send,.14*ready-.22*send,-.91*ready-.76*send];
  right=[.22*ready+.14*returning,.12*send,-.27*ready-.54*send];
  face={nod:.27*ready-.16*send,tilt:-.21*ready+.13*send,gaze:-.72*ready+.37*send,lid:1-.26*ready+.07*send,brow:.41*send,mouthX:1+.16*send,mouthY:1-.14*ready};
 }else if(avatar===9){
  // Verify the page before stamping it; keep the other hand tucked.
  const mark=swell(t,.25,.35,.40,.57);
  left=[.28*ready+.13*send,.16*ready,.43*send+.34*returning];
  right=[-.91*ready+.72*mark-.21*returning,-.16*ready,.36*ready+1.21*send-.14*mark];
  face={nod:.39*ready+.21*mark,tilt:.13*ready-.08*returning,gaze:.55*ready-.34*send,lid:1-.32*ready-.24*mark,brow:-.34*mark+.16*returning,mouthX:1-.17*mark,mouthY:1-.23*ready};
 }else{
  // Draw a bearing across the horizon and lead with the open arm.
  const point=swell(t,.21,.39,.57,.81);
  left=[-.21*ready+.40*point,-.20*point,.43*ready+.33*point];
  right=[-.24*ready-.68*point,.34*ready-.29*point,.64*ready+1.44*point];
  face={nod:.12*ready-.25*point,tilt:.22*point-.07*returning,gaze:.79*point-.24*ready,lid:1-.20*returning+.12*point,brow:.53*point,mouthX:1+.15*point,mouthY:1+.08*point};
 }
 return {...profile,phase:t,stage:t<.22?'prepare':t<.55?'present':'settle',left,right,face};
}
export function composeAngelAliasCardFace(base,gesture){
 const g=gesture?.face;
 if(!g)return base;
 return {...base,nod:clip(base.nod+g.nod,-.48,.48),tilt:clip(base.tilt+g.tilt,-.31,.31),gaze:clip(base.gaze+g.gaze,-1,1),
  lid:clip(base.lid*g.lid,.43,1.14),brow:clip(base.brow+g.brow,-.57,.57),
  mouthX:clip(base.mouthX*g.mouthX,.75,1.26),mouthY:clip(base.mouthY*g.mouthY,.70,1.22)};
}
const key=o=>String(o?.userData?.name??o?.name??'').replace(/[._]?0\d{2}$/,'').replaceAll(' ','_');
export function bindAngelAliasCardActing(object,avatar){
 if(!Object.hasOwn(curves,avatar)||!object?.isObject3D)return null;
 const arms=[];
 object.traverse(o=>{const k=key(o);if(k==='pivot_arm_0'||k==='pivot_arm_1')arms[+k.at(-1)]=o;});
 if(!arms[0]||!arms[1])return null;
 const bases=arms.map(a=>a.quaternion.clone()),q=bases[0].clone(),e=arms[0].rotation.clone();
 let active=false;
 function restore(){
  if(active)arms.forEach((arm,i)=>arm.quaternion.copy(bases[i]));
  active=false;
 }
 function apply(gesture){
  restore();
  if(!gesture||gesture.gesture!==curves[avatar].gesture)return false;
  for(let i=0;i<arms.length;i++){
   const arm=arms[i],a=i===0?gesture.left:gesture.right;
   bases[i].copy(arm.quaternion);arm.quaternion.multiply(q.setFromEuler(e.set(a[0],a[1],a[2],'YXZ')));
  }
  active=true;
  return true;
 }
 return {apply,restore};
}
