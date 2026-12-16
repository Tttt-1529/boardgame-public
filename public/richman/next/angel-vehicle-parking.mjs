import {RIG_NAMES as aliases} from './angel-rig-roles.mjs';
// Rule-neutral ride presentation. A plot arrival parks the visual vehicle;
// equipment and dice stay authoritative. No timer, action, store or pause.
const locations=new Set(['property','large','station','shop','bank','magic','arcade','lotto','merchant']);
const shapes={
 courier:{pause:.12,toe:.073,lead:.32,first:-1,incline:.17},
 fox:{pause:.05,toe:.18,lead:.21,first:1,incline:.23},
 pilot:{pause:.17,toe:.049,lead:.32,first:-1,incline:.09},
 garden:{pause:.19,toe:.119,lead:.44,first:1,incline:.13}
};
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const ramp=(q,a,b)=>ease((q-a)/(b-a));
const arc=q=>Math.sin(Math.PI*clamp(q))**2;
export const PARK_FOOTFALL_MS=292;
const OFF=.50,ON=.45;
const flat={phase:'riding',progress:0,ground:0,grip:1,foot:[0,0],lift:[0,0],arc:0,incline:0,coachSide:0,standSide:0,first:0};
export function sampleAngelPark({p,game,map,visual={},now,reduced=false}={}){
 if(!p||p.vehicle<2||p.bankrupt||!game||!map)return flat;
 const m=game.motion,walking=m?.kind==='walk'&&m.actor===p.id;
 const at=map.tiles[p.position],park=!!at&&locations.has(at.type)&&!(game.actor===p.id&&game.pending?.kind==='route');
 const role=shapes[aliases[p.avatar]??'courier'];
 // Only trust a freshly observed walk tail for a nonzero transition. Reload
 // with a durable estate state has no old frame and simply shows the stop.
 const a=walking?m.end:visual.observedEnd;
 const q=Number.isFinite(a)&&Number.isFinite(now)?clamp((now-a+84)/PARK_FOOTFALL_MS):1;
 let u=0,phase='riding';
 if(walking){
  if(park&&(game.remaining??0)===0&&now>=m.end-84){u=q;phase='alight';}
  else if(visual.departSerial===m.serial&&Number.isFinite(now)&&now-m.start<170){u=1-clamp((now-m.start)/170);phase='return';}
 }else if(park){
  if(visual.currentAcquire&&game.stage==='turn')return flat;
  u=reduced||!visual.sawWalk||now>=a+PARK_FOOTFALL_MS?1:q;
  phase=u>=.999?'parked':'alight';
 }
 if(reduced){u=park&&!walking?1:0;phase=u?'parked':'riding';}
 if(u<=0)return flat;
 const motionU=ramp(u,role.pause,.89);
 const first=ramp(u,role.lead,.77),second=ramp(u,role.lead+.19,.96);
 const steps=role.first===-1?[first,second]:[second,first];
 const leftArc=role.toe*arc((u-role.lead)/(.77-role.lead));
 const rightArc=role.toe*.68*arc((u-role.lead-.19)/(.96-role.lead-.19));
 const lifts=role.first===-1?[leftArc,rightArc]:[rightArc,leftArc];
 return {phase,progress:u,ground:motionU,grip:1-ramp(u,.04,.33),foot:steps,lift:lifts,
  arc:role.toe*arc((u-role.pause)/(.89-role.pause)),incline:role.incline*arc(u),
  coachSide:-OFF*motionU,standSide:ON*motionU,first:role.first};
}
