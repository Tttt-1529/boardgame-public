import {RIG_INDEX as casts} from './angel-rig-roles.mjs';
// Angel Island's local show layer. Receives authoritative poses/cues; never advances the turn.
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const unit=(n,a,b)=>clamp((n-a)/(b-a));
const soft=t=>t*t*(3-2*t);
const breath=(p,start,hold,end)=>soft(unit(p,start,hold))*soft(1-unit(p,hold,end));
const designs=[
 {brace:.12,recoil:.38,tilt:.27,gait:.13}, // postal stamp, deliberate heel-toe
 {brace:.29,recoil:.46,tilt:.41,gait:.25}, // low crouch then ears follow
 {brace:.07,recoil:.23,tilt:.21,gait:.08}, // wheeled, braking pitch rather than bouncing
 {brace:.14,recoil:.39,tilt:.30,gait:.16}  // parasol: settle, arc, float
];
export function angelPose(move,pos,avatar,phase,reduced=false){
 if(reduced)return {pitch:0,roll:0,squash:0,raise:0};
 const d=designs[casts[avatar]??0],u=clamp(phase??0),q=clamp(pos?.q??0);
 let pitch=0,roll=0,squash=0,raise=0;
 if(move==='walk'){
  const gather=breath(q,0,.085,.24),push=breath(q,.10,.31,.68),land=breath(q,.61,.89,1),rebound=breath(pos.land??0,0,.22,1);
  pitch=-d.tilt*.52*push+d.tilt*.46*land;
  roll=(pos.lean??0)+d.gait*push*Math.sin((pos.step??0)*Math.PI*.5);
  squash=d.brace*.31*gather+(.13+d.gait*.14)*land+.22*rebound-.075*push;
 } else if(move==='dice'||move==='cast'){
  const load=breath(u,0,.18,.38),throwing=breath(u,.19,.43,.79),resolve=breath(u,.53,.76,1);
  pitch=d.tilt*load-d.recoil*throwing+.16*resolve;
  roll=(casts[avatar]===3?1:-1)*(.27*load-.29*throwing+.09*resolve);
  squash=d.brace*load-.105*throwing+.12*resolve;
  raise=(casts[avatar]===2?.08:.29)*throwing;
 } else if(move==='hit'){
  const catchHit=breath(u,.30,.52,1);pitch=-.33*catchHit;roll=.33*catchHit;squash=.16*catchHit;
 } else if(move==='purchase'||move==='victory'){
  const bump=breath(u,.04,.36,.83);roll=.16*bump;squash=-.095*bump;raise=.21*bump;
 }
 return {pitch:pitch||0,roll:roll||0,squash:squash||0,raise:raise||0};
}
export function angelCamera(g,now,xy,reduced=false){
 if(reduced||!g)return {zoom:1,x:50,y:50,beat:'overview'};
 const motion=g.motion,result=g.result;
 const time=motion?unit(now,motion.start,motion.end):0;
 const snap=(tile,zoom,beat)=>tile?{zoom:1+zoom,x:clamp(tile[0]/11,14,86),y:clamp(tile[1]/7.4,13,87),beat}:{zoom:1,x:50,y:50,beat};
 const track=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 const center=xy.actor(motion?.actor??g.actor);
 if(result)return {zoom:1,x:50,y:50,beat:'settle'};
 if(motion?.kind==='dice')return snap(center,.25*breath(time,0,.47,.99),time<.28?'gather':time<.73?'throw':'read-dice');
 if(motion?.kind==='walk'){
  const p=xy.walk?.(motion);
  return snap(p??center,.20*breath(time,0,.48,1),time<.82?'track':'land');
 }
 if(motion?.kind==='effect'||motion?.kind==='build'||motion?.kind==='settle'){
  const dest=xy.tile(motion.fx?.tile??motion.tile)??xy.actor(motion.target)??center;
  const target=dest&&center?track(center,dest,soft(unit(time,.16,.71))):dest;
  return snap(target,.22*breath(time,.02,.54,1),motion.fx?.key==='purchase'?'purchase':time<.46?'cue':'resolve');
 }
 // For a human decision do not zoom, crop, or move the actual landmarks/hit targets.
 return {zoom:1,x:50,y:50,beat:g.pending?.kind==='route'?'choose':'overview'};
}
export function visualDice(phase,reduced=false){
 const p=clamp(phase);
 if(reduced)return {air:0,turn:1,spread:1,stamp:0,read:true};
 const arc=(a,b)=>p<=a||p>=b?0:Math.sin(Math.PI*unit(p,a,b));
 const flight=arc(.13,.69),hop=arc(.69,.83);
 return {air:Math.max(0,flight)*2.45+Math.max(0,hop)*.32,turn:soft(unit(p,.47,.78)),spread:soft(unit(p,.13,.63)),stamp:breath(p,.61,.73,.97),read:p>=.72};
}
