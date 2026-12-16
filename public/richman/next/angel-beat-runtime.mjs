// Presentation-only clock, pitch and keyframe sampling. None feeds input legality or room authority.
const unit=(n,a,b)=>Math.max(0,Math.min(1,(n-a)/Math.max(b-a,1)));
const ease=p=>p*p*(3-2*p);
// At 60 Hz 9 degrees in 220 ms with cubic easing is about 1.02 degrees per nominal frame.
export const CAMERA_RAKE_MS=220;
export function createRake(initial=44){
 let from=initial,goal=initial,start=0,ready=false;
 const result=t=>from+(goal-from)*ease(unit(t,start,start+CAMERA_RAKE_MS));
 return {
  reset(p=initial){from=goal=p;start=0;ready=false;},
  sample(target,ms,immediate=false){
   if(!ready||immediate){ready=true;from=goal=target;start=ms;return target;}
   if(goal!==target){from=result(ms);goal=target;start=ms;}
   return result(ms);
  }
 };
}
export function createSequenceClock(){
 let serial=null,last=-Infinity;
 return {
  sample(now,motion){
   if(!motion){serial=null;last=-Infinity;return now;}
   if(serial!==motion.serial){serial=motion.serial;last=-Infinity;}
   return (last=Math.max(last,now));
  },
  reset(){serial=null;last=-Infinity;}
 };
}
export function cueTime(m,now){
 return m?unit(now,m.start,m.end):0;
}
// Reveal the display only (the authoritative result is already present in room state).
export function showRollInUI(game,now,reduced,has3d,visualDice){
 const motion=game?.motion;
 return motion?.kind!=='dice'||game.mapId!=='angel'||reduced||!has3d||visualDice(cueTime(motion,now),false).read;
}
export function onceClipTime(duration,phase){
 return Math.max(0,duration)*Math.max(0,Math.min(.99999,Number.isFinite(phase)?phase:0));
}

// See angel-houses: standard plot has depth 1.20 and trim top .130, at scale .89.
export const ANGEL_PLOT_SCALE=.89;
const restFeet=[.0288,-.0023,.0030,.0440];
export function parcelStand(estate,players,tile,id){
 const peers=players.filter(p=>!p.bankrupt&&p.position===tile);
 const j=peers.findIndex(p=>p.id===id);
 const spread=j<0||peers.length<2?0:(j-(peers.length-1)/2)*Math.min(.50,.98/(peers.length-1));
 const built=!!estate?.level;
 return {
  x:spread+(built?.045:-.075),
  z:estate?(built?.36:.31):.34,
  rise:estate?(built?.130:.145)*ANGEL_PLOT_SCALE+.012:.24,
  crowdScale:peers.length>2?.90:1
 };
}
export const neutralFoot=(rig,yScale=1)=> (restFeet[rig]??0)*yScale;
