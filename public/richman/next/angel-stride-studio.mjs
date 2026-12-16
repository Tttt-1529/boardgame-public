// A straight five-tile rehearsal. The board feeds its actual distance and turns;
// this local display never reads a player's roll or modifies a room.
import {courierBound} from './angel-courier-bound.mjs';
import {sampleWalk} from './movement.mjs';
import {angelPose} from './angel-direction.mjs';
import {sampleAngelPerformance} from './angel-performance.mjs';
import {addAngelWeightTransfer,sampleAngelWeightTransfer} from './angel-weight-transfer.mjs';
import {addBrushMotion,brushMotion} from './angel-brush.mjs';
import {RIG_NAMES} from './angel-rig-roles.mjs';
const line={tiles:Array.from({length:6},(_,i)=>({x:0,z:i*1.82}))};
const point=p=>[p.x,p.z];
const interval=avatar=>[250,285,243,304,261,272,313,292][avatar]??260;
export const strideMs=avatar=>interval(avatar)*5+145;
export function studioStride(avatar,t,quality='standard'){
 const cadence=interval(avatar),end=strideMs(avatar),clock=Math.max(0,Math.min(1,t))*end;
 const m={actor:'preview',from:0,path:[1,2,3,4,5],cadence,start:0,end};
 const pos=sampleWalk(m,{id:m.actor,avatar},line,clock,point);
 const trace={distance:pos.z,turn:0,final:pos.step===5};
 const motion=brushMotion(avatar,pos,trace);
 const weight=sampleAngelWeightTransfer(avatar,pos,trace);
 let stance=addBrushMotion(addAngelWeightTransfer(sampleAngelPerformance(avatar,pos,trace),weight),motion);
 if(avatar===0){
  // The rehearsal belt passes beneath the stationary turntable.
  const a=-pos.progress*2.86;
  stance=courierBound(stance,pos,{a:[0,0,a,0],b:[0,0,a+2.86,0]},[0,0,0],{avatar,quality});
 }
 const body=angelPose('walk',pos,avatar,t);
 return {pos,trace,body,motion,stance,family:RIG_NAMES[avatar]};
}
