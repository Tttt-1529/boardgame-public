// Presentation only. Samples the currently issued authority motion; creates
// no actors, range, damage, late timer, or playback if the room has moved on.
import {angelLordStrike} from './angel-lord-receipt.mjs';

const smooth=t=>t*t*(3-2*t);
const ramp=(t,a,b)=>smooth(Math.min(1,Math.max(0,(t-a)/(b-a))));
export function sampleAngelLordPerformance({boss,actor,motion,phase,reduced=false}={}){
 if(reduced||!Number.isFinite(phase)||phase<=0||phase>=1)return null;
 const event=angelLordStrike({boss,actor,motion});
 if(!event)return null;
 const strike=event.contact,coilEnd=.41,finish=.81;
 const draw=ramp(phase,0,coilEnd)*(1-ramp(phase,coilEnd,strike));
 const press=ramp(phase,coilEnd,strike)*(1-ramp(phase,strike,1));
 const float=ramp(phase,strike,finish)*(1-ramp(phase,finish,1));
 const strength=event.key==='superlaunch'?1:.83;
 const phaseLabel=phase<strike?'anticipation':phase<=strike+.085?'contact':'recovery';
 const doctor=boss==='doctor';
 return {id:boss,serial:event.serial,kind:event.key,stage:phaseLabel,
  torsoPitch:strength*(doctor?-.115*draw+.142*press-.030*float:-.084*draw+.198*press-.042*float),
  torsoTurn:strength*(doctor?.176*draw-.108*press:-.068*draw+.033*press),
  torsoBank:strength*(doctor?-.056*draw+.039*press:.085*draw-.056*press),
  headPitch:strength*(doctor?.051*draw-.092*press:.046*draw-.049*press),
  propTilt:strength*(doctor?-.34*draw+.32*press:-.22*draw+.69*press-.09*float),
  propOpen:strength*(doctor?.19*draw-.28*press:.28*draw-.18*press),
  propReach:strength*(doctor?-.11*draw+.24*press:.18*press),
  propRise:strength*(doctor?.04*draw+.05*press:-.07*press),
 };
}

export function bindAngelLordPerformance(object,boss){
 if(!object?.isObject3D)return null;
 const config=boss==='doctor'?[['lord-doctor-observatory',1]]:
   boss==='kraken'?[['lord-kraken-crest-left',-1],['lord-kraken-crest-right',1]]:[];
 if(!config.length)return null;
 const parts=config.map(([name,side])=>({o:object.getObjectByName(name),side}));
 if(parts.some(({o})=>!o))return null;
 for(const part of parts){part.p=part.o.position.clone();part.r=part.o.rotation.clone();}
 let modified=false;
 function update(pose){
  if(!pose||pose.id!==boss){
   if(modified)for(const {o,p,r} of parts){o.position.copy(p);o.rotation.copy(r);}
   modified=false;return;
  }
  modified=true;
  for(const {o,p,r,side} of parts){
   if(boss==='doctor'){
    // The decorative idle rotor is a CHILD. It can keep rotating while the
    // complete brass instrument pulls back and aligns on its separate pivot.
    o.position.set(p.x+.24*pose.propReach,p.y+pose.propRise,p.z+pose.propReach);
    o.rotation.set(r.x+pose.propTilt,r.y+pose.propOpen,r.z-.08*pose.propTilt,r.order);
   }else{
    // Keep each anchor planted where its crest meets the torso. Pitch and
    // fan the actual solid ribbon forward without translating that joint.
    o.rotation.set(r.x+pose.propTilt,r.y-side*pose.propReach,r.z-side*pose.propOpen,r.order);
   }
  }
 }
 return {id:boss,update,reset:()=>update(null)};
}
