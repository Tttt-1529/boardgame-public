import {RIG_NAMES as roles} from './angel-rig-roles.mjs';
// This layer moves the torso over the sole solve, not the pawn or its turn.
// Continuous over the last moving sample -> first stationary sample.
const clamp=(u,a=0,b=1)=>Math.min(b,Math.max(a,u));
const clean=(u)=>Number.isFinite(u)?u:0;
const smooth=u=>{u=clamp(u);return u*u*(3-2*u);};
const ramp=(x,a,b)=>smooth((x-a)/(b-a));
const profiles=Object.freeze({
 courier:{turn:.143,waist:.067,brake:.124,drop:.056,overshoot:.049,arms:.146},
 fox:{turn:.198,waist:.103,brake:.201,drop:.087,overshoot:.081,arms:.198},
 pilot:{turn:.062,waist:.020,brake:.070,drop:0,overshoot:.020,arms:0},
 garden:{turn:.102,waist:.073,brake:.093,drop:.043,overshoot:.028,arms:.083}
});
const neutral=Object.freeze({pitch:0,roll:0,yaw:0,drop:0,arms:0,load:0,turn:0,phase:''});
export function sampleAngelWeightTransfer(avatar,pos,edge,{reduced=false}={}){
 if(reduced||!pos||!edge)return neutral;
 const style=profiles[typeof avatar==='number'?roles[avatar]:String(avatar).replace(/^char-/,'')];
 if(!style)return neutral;
 const q=clamp(clean(pos.q)),land=clamp(clean(pos.land)),terminal=pos.phase==='settle'||pos.phase==='idle';
 // Direction anticipation is fed by the existing unwrapped route tangent.
 // Fade on both sides of each tile touch, where original feet replant.
 const arc=terminal?0:clamp(clean(pos.lookYaw)*1.28-clean(edge.turn)*.28,-1,1)
  *ramp(q,.12,.34)*(1-ramp(q,.82,1));
 let load=0,release=0;
 if(edge.final){
  if(!terminal)load=ramp(q,.46,1);
  else {load=1-ramp(land,.10,.54);release=ramp(land,.19,.55)*(1-ramp(land,.55,1));}
 }
 const amount=Math.max(Math.abs(arc),load,release);
 if(amount<.001)return neutral;
 return {pitch:load*style.brake-release*style.overshoot+.036*Math.abs(arc),
  roll:arc*style.turn,yaw:arc*style.waist,drop:Math.max(0,load*style.drop+.023*Math.abs(arc)-release*.009),
  arms:style.arms*load,load,turn:arc,phase:load>.17?(terminal?'catch':'brace'):release>.06?'recover':Math.abs(arc)>.02?'curve':'load'};
}
export function addAngelWeightTransfer(frame,body){
 if(!frame||!body?.phase)return frame;
 return {...frame,torsoPitch:frame.torsoPitch+body.pitch,torsoRoll:frame.torsoRoll+body.roll,
  torsoYaw:frame.torsoYaw+body.yaw,torsoDrop:frame.torsoDrop-body.drop,
  armSwing:frame.armSwing-body.arms};
}
