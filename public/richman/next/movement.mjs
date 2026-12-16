import {RIG_INDEX as gait} from './angel-rig-roles.mjs';
// Server timestamps, tile IDs and total duration are authoritative. Gait and yaw are presentation-only.
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const mix=(a,b,t)=>t===0?a:t===1?b:a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
const short=(a,b)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a));
const wave01=t=>t<=0||t>=1?0:Math.sin(Math.PI*t);
export const style=[
 {lift:.17,lean:.13,move:'stride',sway:.014,hold:.035,brake:.065},
 {lift:.56,lean:.26,move:'hop',sway:.021,hold:.075,brake:.083},
 {lift:.035,lean:.19,move:'glide',sway:.009,hold:.008,brake:.035},
 {lift:.25,lean:.16,move:'float',sway:.029,hold:.050,brake:.090}
];
export const ground=t=>t?.elevation??0;
const shadow=.031;
export const xy=t=>[110+t.x*88,90+t.y*69-ground(t)*19/(Math.hypot(29,19)*shadow)];
export const groundXY=t=>[110+t.x*88,90+t.y*69];

// Continuous tangent for each turn, with half the turn before the tile center
// and half after it. Returning unwrapped yaw avoids numerical ±π jumps.
function segmentAngles(seq,map,point,prior,index){
 let prev=null,previous,at,next,pv=map.tiles[prior];
 if(pv&&map.tiles[seq[0]]){const [x,z]=point(pv),[a,b]=point(map.tiles[seq[0]]);if(x!==a||z!==b)prev=Math.atan2(a-x,b-z);}
 for(let j=0;j<=Math.min(seq.length-2,index+1);j++){
  const v=map.tiles[seq[j]],w=map.tiles[seq[j+1]];
  if(!v||!w)break;
  const [x,z]=point(v),[a,b]=point(w),raw=x===a&&z===b?prev??0:Math.atan2(a-x,b-z);
  const yaw=prev===null?raw:short(prev,raw);
  if(j===index){previous=prev;at=yaw;}
  if(j===index+1)next=yaw;
  prev=yaw;
 }
 return {previous,at,next};
}
function gaitProgress(move,u){
 if(u===.5)return .5;
 const e=ease(u);
 // Each curve has zero velocity at both contact endpoints. Continuous Y uses
 // the same coefficient as X/Z even for ramps and long descending edges.
 if(move==='stride')return e+.17*e*(1-e)*Math.sin(2*Math.PI*u);
 if(move==='hop')return e+.20*e*(1-e)*Math.sin(2*Math.PI*u);
 if(move==='float')return e-.20*e*(1-e)*Math.sin(2*Math.PI*u);
 // Glide has a flat cruise segment; its short cubic ramps meet it exactly.
 const k=.16,area=1-k;
 if(u<k)return (u*u/(2*k))/area;
 if(u>1-k)return 1-((1-u)*(1-u)/(2*k))/area;
 return (u-k*.5)/area;
}
function gaitLift(move,u){
 const w=wave01(u);
 if(move==='stride')return w*(.84+.16*Math.cos(3*Math.PI*u));
 if(move==='hop')return w**1.36;
 if(move==='float')return w**.75;
 return w*w;
}
export function sampleWalk(m,p,map,now,point,flat=false){
 if(!m?.path?.length||p.id!==m.actor)return null;
 const seq=[m.from,...m.path],n=m.path.length,elapsed=Math.max(0,now-m.start),duration=m.end-m.start;
 const declared=Number.isFinite(m.cadence)&&m.cadence>0?m.cadence*n:duration;
 const travel=Math.max(.001,Math.min(declared,duration));
 const at=clamp(elapsed*n/travel,0,n),i=Math.min(n-1,Math.floor(at)),q=clamp(at-i);
 const a=map.tiles[seq[i]],b=map.tiles[seq[i+1]],move=style[gait[p.avatar]]??style[0];
 if(!a||!b)return null;
 const [x,z]=point(a),[xx,zz]=point(b),dx=xx-x,dz=zz-z;
 const d=Math.hypot(dx,dz)||1;
 const {previous,at:heading,next}=segmentAngles(seq,map,point,m.fromPrevious,i);
 let rot=heading??Math.atan2(dx,dz);
 const lead=.19;
 if(q<lead&&previous!==null&&previous!==undefined){
  const begin=i===0?previous:mix(previous,rot,.5);
  rot=mix(begin,rot,ease(q/lead));
 }else if(q>1-lead&&next!==undefined)rot=mix(rot,mix(rot,next,.5),ease((q-1+lead)/lead));
 const landTime=Math.max(0,duration-travel),terminal=at===n,land=terminal?landTime?clamp((elapsed-travel)/landTime):1:0;
 const pad=(move.hold+move.brake)*.5;
 const u=terminal?1:q===.5?.5:clamp((q-pad)/(1-2*pad)),progress=gaitProgress(move.move,u);
 const lift=move.lift*gaitLift(move.move,u);
 // Lateral gesture is bounded, and is exactly zero with zero velocity at
 // launch and contact. It cannot round off the authoritative tile corner.
 const side=move.sway*wave01(u)**2*Math.sin(2*Math.PI*u)*(flat?28:1);
 const landing=terminal&&land>0&&land<1?(move.move==='hop'?.20:.105)*(1-land)*Math.sin(Math.PI*land):0;
 const contact=!terminal&&q>1-pad?.085*wave01((q-1+pad)/pad):0;
 const phase=terminal?(land<1?'settle':'idle'):q<=pad?'hold':u<.18?'launch':u<.87?'travel':'contact';
 // Eyes and head anticipate the next leg; shortest unwrapped local turn,
 // with the same half-angle on the two sides of an exact tile boundary.
 const lookYaw=terminal?0:next!==undefined&&q>.45?
   (next-rot)*ease((q-.45)/.55):previous!==null&&previous!==undefined&&q<.42?
   (heading-rot)*(1-ease(q/.42)):0;
 const stridePhase=terminal?0:u;
 return {x:mix(x,xx,progress)+dz/d*side,z:mix(z,zz,progress)-dx/d*side,y:mix(ground(a),ground(b),progress),
  hop:lift,rot,lean:terminal?0:move.lean*wave01(u)*Math.sin(rot-(heading??rot)),squash:landing+contact,
  move:move.move,step:i+1,q,land,phase,stridePhase,progress,lookYaw,anim:terminal?'Idle':'Step'};
}
