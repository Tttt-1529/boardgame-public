import {RIG_INDEX as aliases} from './angel-rig-roles.mjs';
// Coast cast: authored GLB clips provide the big pose; deterministic additive
// face aim/reaction layers are applied at existing pivots. They never mutate
// a shared rig, motion timestamps, route, hitboxes or player ownership.
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v));
const finite=(v,f=0)=>Number.isFinite(v)?v:f;
const smooth=x=>{const u=clamp(x);return u*u*(3-2*u);};
const span=(p,a,b)=>smooth((p-a)/(b-a));
const beat=(p,a,b,c,d=b)=>span(p,a,b)*(1-span(p,d,c));
const designs=Object.freeze([
 Object.freeze({lead:.90,dip:.16,curious:.28,joy:.73,blow:.57,wink:.14}), // courier: composed
 Object.freeze({lead:1.17,dip:.22,curious:.46,joy:1.00,blow:.83,wink:.50}), // scout: quick ears/eyes
 Object.freeze({lead:.76,dip:.09,curious:.17,joy:.50,blow:.86,wink:.04}), // pilot: visor and last look
 Object.freeze({lead:.87,dip:.125,curious:.32,joy:.85,blow:.47,wink:.27}) // garden: poised bow
]);
export function angelCastRole(avatar){return aliases[avatar]??0;}
const calm=()=>({yaw:0,nod:0,tilt:0,gaze:0,lid:1,wink:0,brow:0,mouthX:1,mouthY:1});
// A projectile reaches its target late in the whole card beat; start a
// fresh local impact clock rather than sampling the last third of Flinch.
export function angelImpact(cue,id,motion){
 if(!cue||!id)return null;
 const p=clamp(finite(cue.phase));
 if(cue.key==='trap-hit'&&(cue.target??cue.actor??motion?.actor)===id)
  return {id:cue.id,progress:p,kind:'trap-hit'};
 if(cue.key==='launch'&&cue.variant==='hit'&&cue.target===id&&p>=.61)
  return {id:cue.id,progress:(p-.61)/.39,kind:'launch'};
 return null;
}
function eventFor(id,motion,effect){
 if(!effect||!id||!motion)return '';
 if(angelImpact(effect,id,motion))return 'recoil';
 if(effect.key==='block'&&effect.target===id)return 'guard';
 if(['fortune','fog','sprout'].includes(effect.key)&&(effect.target??effect.actor)===id)return effect.key;
 if(effect.key==='shield'&&effect.actor===id)return 'guard';
 if(effect.key==='purchase'&&effect.actor===id)return 'deed';
 return '';
}
export function expressiveFace({id,avatar,motion,pos,effect,bearing=0,phase=0,reduced=false}={}){
 const out=calm();if(reduced)return out;
 const d=designs[angelCastRole(avatar)],heading=clamp(finite(bearing),-1.25,1.25);
 if(pos?.anim==='Step'){
   const turn=clamp(finite(pos.lookYaw),-1.10,1.10),q=clamp(finite(pos.q));
   const touch=beat(q,.55,.82,1,.90),thrust=beat(q,.09,.34,.64,.44);
   out.yaw=turn*.49*d.lead;out.gaze=turn*.62*d.lead;
   out.nod=d.dip*(touch-thrust*.51);out.tilt=turn*.13*d.lead;
   out.brow=.09*thrust;
 }
 const action=eventFor(id,motion,effect),p=clamp(finite(effect?.phase,phase));
 if(action==='recoil'){
   const h=angelImpact(effect,id,motion).progress;
   const flinch=beat(h,0,.18,.57,.29),recover=beat(h,.29,.66,1,.76);
   out.yaw+=heading*.30*recover;out.nod-=d.blow*.44*flinch;out.tilt-=.19*flinch;
   out.gaze+=heading*.51*recover;out.lid=1-.68*flinch;out.brow=.25*recover;
   out.mouthX=1-.27*flinch;out.mouthY=1+.44*d.blow*flinch;
 }else if(['fortune','sprout','fog'].includes(action)){
   const notice=beat(p,0,.27,.57,.35),recognize=beat(p,.19,.50,.96,.68),incline=beat(p,.49,.76,1,.83);
   const positive=action==='fog'?-.48:1;
   out.yaw+=heading*notice*d.curious;out.gaze+=heading*.76*notice;out.nod+=(-d.dip*notice+.08*incline)*positive;
   out.tilt+=positive*.145*d.joy*recognize;out.brow+=.29*d.curious*notice;
   out.lid=1+.11*notice-.26*d.joy*incline;out.wink=d.wink*recognize*positive;
   out.mouthX=1+.26*d.joy*recognize*positive;out.mouthY=1+.17*recognize;
 }else if(action==='guard'){
   const brace=beat(p,.03,.30,.79,.47);
   out.yaw+=heading*.23*brace;out.nod+=d.dip*brace;out.brow-=.16*brace;
   out.gaze+=heading*.25*brace;out.lid=1-.24*brace;out.mouthY=1-.25*brace;
 }else if(action==='deed'){
   const observe=beat(p,.06,.28,.74,.51),proud=beat(p,.41,.64,1,.84);
   out.nod+=d.dip*.52*observe-.072*proud;out.tilt+=d.joy*.09*proud;
   out.gaze+=heading*.32*observe;out.wink=d.wink*.42*proud;out.mouthX=1+.14*d.joy*proud;
 }
 out.yaw=clamp(out.yaw,-.66,.66);out.gaze=clamp(out.gaze,-1,1);
 return out;
}
const nodeKey=n=>n.replace(/\.?0\d{2}$/,'').replaceAll(' ','_');
function pivot(T,node){
 if(!node?.parent)return null;
 const a=new T.Group(),b=new T.Group(),host=node.parent;
 a.position.copy(node.position);b.position.copy(node.position).negate();
 host.add(a);a.add(b);b.add(node); // paired offsets leave absolute authored track values intact
 return a;
}
export function buildExpressiveRig(T,root){
 const nodes=new Map();root.traverse(n=>nodes.set(nodeKey(n.name),n));
 // Basic fallback models have no sculpted face. Do not graft extra mesh or hijack their authored clips.
 if(!nodes.has('gaze_-1')||!nodes.has('gaze_1'))return null;
 const head=pivot(T,nodes.get('pivot_head')),lids=[],gazes=[],brows=[],mouth=pivot(T,nodes.get('expression_mouth'));
 for(const sign of [-1,1]){
  lids.push(pivot(T,nodes.get('actuated_eye_'+sign)));gazes.push(pivot(T,nodes.get('gaze_'+sign)));brows.push(pivot(T,nodes.get('hinged_brow_'+sign)));
 }
 return {
  apply(f){
   if(head)head.rotation.set(f.nod,f.yaw,f.tilt,'YXZ');
   if(mouth)mouth.scale.set(f.mouthX,f.mouthY,1);
   for(let i=0;i<2;i++){
    if(lids[i])lids[i].scale.y=clamp(f.lid+(i===1?-.19:.09)*f.wink,.21,1.14);
    if(gazes[i]){const b=gazes[i].children[0].position;gazes[i].position.x=-b.x+f.gaze*.027;}
    if(brows[i])brows[i].rotation.z=f.brow*(i===0?-.58:.42);
   }
  },
 };
}
