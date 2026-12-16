import {ANGEL_DICE_RELEASE as RELEASE,sampleAngelDiceThrow} from './angel-dice-throw.mjs';
import {PAWN_KEYS} from './angel-rig-roles.mjs';
import {LORDS} from './expedition-rules.mjs';

const ramp=(t,a,b)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u);};
const track=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d));
const motifs={
 doctor:['sight-line','lord-doctor-observatory'],
 kraken:['tidal-fan','lord-kraken-crest-left','lord-kraken-crest-right'],
 bear:['compression','lord-bear-regulator'],
 moon:['crescent-bow','lord-moonbook-arc']
};
// This overlay neither starts its own clock nor changes the authority's throw.
// x/y/z are local Euler angles. Mirror the wind-up, not the parasol grip.
export function sampleLordToss(game,player,cue,options={}){
 const boss=player?.boss;
 if(game?.mode!=='challenge'||game?.actor!=='lord'||game?.motion?.actor!=='lord'||player?.id!=='lord'||
    player.bankrupt||!Object.hasOwn(motifs,boss)||LORDS[boss].avatar!==player.avatar||player.vehicle>1)return null;
 const cueBase=sampleAngelDiceThrow(game,cue,PAWN_KEYS[player.avatar],options);
 if(!cueBase)return null;
 const t=cue.phase,side=cueBase.hand;
 const dip=track(t,0,.049,.064,RELEASE),arc=track(t,.032,RELEASE,.215,.61);
 const hold=track(t,.14,.29,.46,.77),read=track(t,.36,.58,.64,.95);
 const settle=track(t,.54,.69,.73,.93);
 const pose={boss,gesture:motifs[boss][0],stage:cueBase.stage,phase:t,side};
 // A vertical sighting line and a long motionless hold. The secondary hand
 // comes up very late, as if measuring where the cube is going to land.
 if(boss==='doctor'){
  const mark=track(t,.078,.202,.58,.81),guide=track(t,.215,.46,.58,.8);
  pose.arm=[-.62*dip-.53*arc,-.32*side*arc,side*(1.1*arc+1.16*mark+.1*dip)];
  pose.other=[-1.29*guide,.32*side*guide,-side*.91*guide];
  pose.head=[.23*dip-.28*mark+.12*read,.37*side*(arc-.52*read),-.06*side*mark];
  pose.face={gaze:side*.65*mark,wink:side*1.05*mark,brow:-.18*guide,lid:1-.18*mark};
  pose.props=[[-.41*mark,.38*guide,.13*dip-.21*mark]];
 }else if(boss==='kraken'){
  // The lower pair open first. A travelling wave follows along the solid
  // crests, rotating around their actual anchors rather than sliding them.
  const sweep=track(t,.045,.19,.27,.52),spread=track(t,.09,.28,.38,.69);
  const echo=track(t,.34,.51,.53,.79);
  pose.arm=[-1.02*dip-.44*arc,-.55*side*arc,side*(1.32*sweep+1.15*echo)];
  pose.other=[-.84*arc,.52*side*hold,-side*(1.61*spread+.58*echo)];
  pose.head=[.26*dip-.22*sweep+.17*echo,.31*side*(arc-echo),side*(.19*hold-.17*read)];
  pose.face={gaze:side*(.61*arc-.37*echo),mouthX:1+.29*spread,brow:.28*spread,lid:1+.11*arc};
  pose.props=[-1,1].map(s=>{
   const offset=s===side?0:.087,flare=track(t-offset,.048,.26,.34,.625);
   return [-.23*flare-.08*echo,-s*.25*flare,s*(-.72*flare-.22*echo)];
  });
 }else if(boss==='bear'){
  // Short piston-like push. Both elbows stop, the heavy gauge rebounds
  // once and the chin drops. The wheel base never leaves the floor.
  const push=track(t,.073,RELEASE,.235,.37),brake=track(t,.26,.41,.45,.63);
  const rebound=track(t,.42,.52,.535,.76);
  pose.arm=[-.63*dip-.63*arc,-.48*side*push,side*(1.1*push+.57*arc+.30*rebound)];
  pose.other=[-1.11*arc-.47*brake,.12*side*arc,-side*(.21*arc+1.31*rebound)];
  pose.head=[.24*dip-.19*push+.31*brake-.13*rebound,.18*side*(arc-brake),.06*side*brake];
  pose.face={gaze:side*.45*push,brow:-.24*push,lid:1-.46*brake,mouthX:1-.19*brake};
  pose.props=[[.26*brake,0,-.46*dip+.38*push-.51*brake+.18*rebound]];
 }else{
  // The left hand sweeps under the brim; the right stays on the parasol.
  // The crescent follows through the courtly bow, not through the head.
  const fan=track(t,.08,.33,.41,.74),bow=track(t,.31,.56,.6,.89);
  pose.arm=[-.94*dip-.61*arc+.45*read,.34*arc+.57*fan,-.91*arc-.35*fan-.45*read];
  pose.other=[-.13*fan,.49*fan+.27*bow,.51*fan-.27*bow];
  pose.head=[.13*dip-.09*arc+.32*bow,-.38*arc+.12*settle,.19*fan-.12*bow];
  pose.face={gaze:-.44*arc,brow:.16*fan,lid:1-.68*bow,mouthX:1+.17*bow};
  pose.props=[[-.22*arc,-.19*bow,-.41*fan+.29*bow]];
 }
 return pose;
}

const key=n=>String(n.userData?.name??n.name).replace(/[._]?0\d{2}$/,'').replaceAll(' ','_');
export function bindLordToss(T,root,boss){
 if(!root?.isObject3D||!Object.hasOwn(motifs,boss))return null;
 const arms=[];let head;
 root.traverse(n=>{
  const id=key(n);
  if(id==='pivot_arm_0'||id==='pivot_arm_1')arms[+id.at(-1)]=n;
  if(id==='pivot_head')head=n;
 });
 const props=motifs[boss].slice(1).map(id=>root.getObjectByName(id));
 const hands=arms.map(arm=>arm.children.find(n=>n.isMesh&&key(n)==='expressive_hand'));
 if(!head||!hands[0]||!hands[1]||props.some(o=>!o))return null;
 const nodes=[arms[0],arms[1],head,...props],base=nodes.map(n=>n.quaternion.clone());
 const q=new T.Quaternion(),e=new T.Euler(),world=new T.Vector3();
 let active=false;
 function restore(){
  if(active)nodes.forEach((n,i)=>n.quaternion.copy(base[i]));
  active=false;
 }
 function apply(pose){
  restore();if(pose?.boss!==boss)return null;
  const side=pose.side>0?1:0;
  active=true;
  nodes.forEach((n,i)=>{
   base[i].copy(n.quaternion);
   const angles=i<2?(i===side?pose.arm:pose.other):i===2?pose.head:pose.props[i-3];
   n.quaternion.multiply(q.setFromEuler(e.set(...angles,'YXZ')));
  });
  const hand=hands[side];
  hand.getWorldPosition(world);
  // Max world height of the final glove vertices, including seat scaling,
  // idle, shared board orientation and the nonuniform body proportions.
  const attr=hand.geometry.attributes.position,m=hand.matrixWorld.elements;
  let top=-Infinity;
  for(let i=0;i<attr.count;i++)top=Math.max(top,m[1]*attr.getX(i)+m[5]*attr.getY(i)+m[9]*attr.getZ(i)+m[13]);
  const size=.32+.04*ramp(pose.phase,.055,RELEASE);
  return {x:world.x,y:top+.442*size,z:world.z,rested:true,gesture:pose.gesture};
 }
 return {apply,restore};
}
