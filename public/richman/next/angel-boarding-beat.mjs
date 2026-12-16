// Pure visual staging for the server-authored bike/car card. No local timer,
// replay trigger, game write, or change to the card's 960 ms barrier.
const num=(x,otherwise=0)=>Number.isFinite(x)?x:otherwise;
const clamp=x=>Math.min(1,Math.max(0,x));
const soft=x=>{const t=clamp(x);return t*t*(3-2*t);};
const grid=Object.freeze({plant:0,mount:.17,grip:.54,settle:.78,parked:1});
const carKinds={2:'bike',3:'car'};
const band=(x,a,b)=>soft((x-a)/(b-a));
const wave=x=>x<=0||x>=1?0:Math.sin(Math.PI*x)**2;
const bell=(x,a,b)=>wave((x-a)/(b-a));
export const ANGEL_BOARDING_PHASES=grid;
const empty={kind:null,phase:'unequipped',active:false,key:null,q:1,coachScale:0,coachX:0,coachZ:0,showCoach:false,
 seat:0,grip:0,arc:0,side:0,pitch:0,roll:0,brake:0,steer:0};
function parked(kind){
 return {...empty,kind,phase:'parked',showCoach:true,coachScale:1,seat:1,grip:1,brake:.10};
}
/**
 * player.vehicle and motion.card are authoritative. Shared motion bounds
 * drive the figure and coachwork; callers supply estimated server time.
 * The result is identical for reconnect, duplicate render and visibility restore.
 */
export function sampleAngelBoardingBeat({player,motion,now,reduced=false,scope=''}={}){
 const kind=carKinds[player?.vehicle]??null;
 if(!kind||player.bankrupt)return {...empty};
 if(reduced||!motion||motion.kind!=='effect'||motion.card!==kind||motion.actor!==player.id||
  !Number.isFinite(now)||!Number.isFinite(motion.start)||!Number.isFinite(motion.end)||
  !(motion.end>motion.start)||now<motion.start||now>=motion.end)return parked(kind);
 const q=clamp((now-motion.start)/(motion.end-motion.start)),range=motion.end-motion.start;
 const phase=q<grid.mount?'plant':q<grid.grip?'mount':q<grid.settle?'grip':'settle';
 const key=JSON.stringify([scope,player.id,kind,motion.serial??null,motion.start]);
 const mount=band(q,.15,.64),easedGrip=band(q,.50,.80),coachScale=band(q,.09,.30);
 const approach=bell(q,.02,.25),ascend=bell(q,.15,.63),release=bell(q,.60,.90),tug=bell(q,.71,.97);
 const bike=kind==='bike', ingress=1-band(q,.105,.52);
 const points=Object.fromEntries(Object.entries(grid).map(([event,t])=>[event,motion.start+range*t]));
 return {
  kind,phase,key,q,active:true,points,showCoach:coachScale>0,coachScale,
  coachX:(bike?.72:.89)*ingress,coachZ:-(bike?.15:.21)*ingress,
  // Mount-local root and additive seated angles are separate. Gripping follows
  // seat contact rather than applying as soon as ownership changes.
  seat:mount,grip:easedGrip,arc:(bike?.19:.24)*ascend,
  side:(bike?.21:.28)*ascend,pitch:.12*approach-.14*ascend+.08*release+.047*tug,
  roll:(bike?.13:.085)*ascend*(1-easedGrip),
  brake:.10+.68*release+.16*tug,
  steer:(bike?.21:.16)*bell(q,.48,.89)
 };
}
/**
 * standing is the ground-relative original body origin converted to mount
 * space (including any native sole offset); seated is riderFit rootY/Z.
 * This function never moves the gameplay token or mutates a game record.
 */
export function composeAngelBoardingRider(beat,{standing=[0,0,0],seated=[0,0,0],standScale=1,seatScale=1,side=-1}={}){
 const t=clamp(num(beat?.seat)),grip=clamp(num(beat?.grip));
 const lerp=(x,y)=>t===0?num(x):t===1?num(y):num(x)+(num(y)-num(x))*t;
 const xyz=seated.map((y,i)=>lerp(standing[i],y));
 const lateral=num(beat?.side);
 if(lateral)xyz[0]+=lateral*(side>0?1:-1);
 xyz[1]+=num(beat?.arc);
 return {position:xyz,scale:lerp(standScale,seatScale),pitch:num(beat?.pitch),
  roll:num(beat?.roll)*(side>0?-1:1),seatedWeight:t,gripWeight:grip};
}
/** Merge cosmetic coachwork values while preserving every existing wheel angle. */
export function composeAngelBoardingVehicle(beat,pose){
 if(!beat?.active||!pose||pose.kind!==beat.kind)return pose;
 const steer=num(beat.steer),brake=clamp(num(beat.brake));
 return {...pose,steer,brake,lean:num(beat.roll)*.34,pitch:num(beat.pitch)*.24,
  wheels:(pose.wheels??[]).map(w=>({...w,steer:w.id.startsWith('front')?steer:0}))};
}
