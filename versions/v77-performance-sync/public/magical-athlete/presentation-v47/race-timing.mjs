export const DICE_SPIN=345;
export const DICE_HOLD=825;
export const ACTION_LIMIT=5000;
export const TRANSFORM_MS=1410;
export const AWARD_MS=1510;
export const SWALLOW_MS=1080;
export const SKILL_MS=900;
export const nativeMotionTime=state=>Math.min(4000,350+state.events.length*180);
export function skillBeat(state){
 return (state.skillEvents??[]).some(event=>event.kind==='skill'&&event.label!=='吞噬'&&event.label!=='复刻')?SKILL_MS:0;
}

export const runnerForm=runner=>runner?.role==='twin'?(runner.copyForm??runner.copied??runner.role):runner?.role;
export function raceBeat(previous,next){
 const same=previous?.race===next.race&&['race','raceResult','finished'].includes(next.phase);
 if(!same)return {rolled:false,transforms:[],awards:0,swallows:[]};
 const serial=previous.log.at(-1)?.id??0;
 const rolled=Boolean(next.roll&&(next.roll!==previous.roll||next.log.some(entry=>entry.id>serial&&/ 掷出 [1-6]$/.test(entry.text))));
 const transforms=next.runners.filter(r=>{
  return r.role==='twin'&&r.copied&&runnerForm(r)!==runnerForm(previous.runners.find(old=>old.id===r.id));
 });
 const awards=Math.max(0,next.results.length-previous.results.length);
 const swallows=next.serial===previous.serial?[]:(next.skillEvents??[]).filter(e=>e.kind==='swallow');
 return {rolled,transforms,awards,swallows};
}
export function roomMotionTime(previous,next){
 const {rolled,transforms,awards,swallows}=raceBeat(previous,next);
 if(next.phase==='select')return 0;
 return nativeMotionTime(next)+(previous?skillBeat(next):0)
  +(rolled?DICE_SPIN+DICE_HOLD:0)+transforms.length*TRANSFORM_MS+awards*AWARD_MS+swallows.length*SWALLOW_MS;
}
