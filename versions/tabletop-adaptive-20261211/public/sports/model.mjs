import * as T from './vendor/three.module.min.js';
import {CAST} from './race.mjs';

const materials = new Map();
const sphere = new T.SphereGeometry(1, 16, 12);
const box = new T.BoxGeometry(1,1,1);
const cylinder = new T.CylinderGeometry(1,1,1,14);
const cone = new T.ConeGeometry(1,1,12);
const ring = new T.TorusGeometry(1,.045,6,32);
function surface(color){
  if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({color,roughness:.78}));
  return materials.get(color);
}
export function group(parent,x=0,y=0,z=0){
  const node = new T.Group();
  node.position.set(x,y,z);
  parent.add(node);
  return node;
}
function mesh(geometry,parent,color,x,y,z,sx,sy,sz){
  const node = new T.Mesh(geometry,surface(color));
  node.position.set(x,y,z);
  node.scale.set(sx,sy,sz);
  parent.add(node);
  return node;
}
export const ball = (...args) => mesh(sphere,...args);
export const block = (...args) => mesh(box,...args);
export const tube = (...args) => mesh(cylinder,...args);
export const spike = (...args) => mesh(cone,...args);
export const hoop = (...args) => mesh(ring,...args);

const ink=0x273346, cream=0xffebd5, shoe=0xfff9ed;
export function athlete(parent,id){
  const spec=CAST[id];
  const root=group(parent), body=group(root), torso=group(body,0,.75), head=group(body,0,1.42,.025);
  ball(torso,spec.color,0,0,0,.35,.35,.24);
  ball(torso,0xffffff,0,.025,.226,.13,.145,.03);
  ball(torso,spec.color,0,.029,.250,.089,.092,.019);
  ball(torso,ink,0,-.24,-.018,.29,.16,.23);
  ball(head,spec.fur,0,0,0,.39,.34,.33);
  const ears=[];
  for(const side of [-1,1]){
    const ear=group(head,side*(id===3?.25:.24),id===3?.23:.25,.005);
    ears.push(ear);
    if(id===0){
      ball(ear,spec.fur,0,.19,0,.106,.28,.088);
      ball(ear,0xe994a5,0,.20,.074,.061,.205,.023);
    }else if(id===1){
      spike(ear,spec.fur,0,.14,0,.15,.38,.12);
      spike(ear,0xf0ab96,0,.12,.069,.086,.24,.051);
    }else if(id===2){
      ball(ear,ink,0,.035,0,.137,.13,.118);
    }else{
      ball(ear,spec.fur,0,0,.097,.157,.166,.15);
    }
  }
  if(id===0||id===1||id===2){
    ball(head,id===0?0xf0cabc:cream,0,-.11,.247,.245,.153,.118);
    if(id===1){
      ball(head,cream,-.23,-.107,.22,.145,.129,.098);
      ball(head,cream,.23,-.107,.22,.145,.129,.098);
    }
  }
  const eyes=[];
  for(const side of [-1,1]){
    const eye=group(head,side*(id===3?.221:.148),id===3?.232:.057,id===3?.231:.287);
    if(id===2) ball(eye,ink,0,0,-.012,.104,.126,.043).rotation.z=side*.35;
    eyes.push(ball(eye,id===2?0xfff6e5:ink,0,0,.022,.044,.063,.028));
    if(id===2) ball(eye,ink,.01,-.002,.045,.027,.04,.019);
    ball(eye,0xffffff,-.012,.019,.046,.013,.016,.009);
    ball(head,id===3?0xecaf6c:0xf2a598,side*.238,-.093,.244,.063,.035,.025);
  }
  ball(head,id===3?0x5a9658:ink,0,-.07,.355,.055,.043,.035);
  ball(head,id===3?0x416941:0x7e4b52,0,-.155,.339,.072,.031,.021);
  if(id===0) ball(head,0xfffaf0,0,-.162,.358,.031,.023,.01);
  const tail=group(body,0,.52,-.19);
  ball(tail,id===2?ink:spec.fur,0,.03,-.09,.118,id===1?.18:.113,id===1?.27:.113);
  if(id===1) ball(tail,cream,0,.12,-.274,.094,.116,.138);
  const arms=[], legs=[];
  for (const side of [-1,1]) {
    const arm=group(body,side*.32,.96);
    arm.rotation.z=side*.18;
    ball(arm,spec.color,0,-.105,0,.102,.14,.10);
    ball(arm,id===2?ink:spec.fur,0,-.26,.014,.093,.108,.09);
    arms.push(arm);
    const leg=group(body,side*.142,.52);
    ball(leg,ink,0,-.103,0,.105,.151,.102);
    ball(leg,shoe,0,-.335,.068,.125,.094,.17);
    ball(leg,spec.color,0,-.377,.071,.12,.041,.156);
    legs.push(leg);
  }
  const scarf=group(body,0,1.065);
  ball(scarf,spec.color,0,0,0,.255,.103,.229);
  const flap=block(scarf,spec.color,.073,0,-.28,.105,.069,.32);
  flap.rotation.y=-.27;
  const shadow=ball(parent,0x29483d,0,.028,0,.52,.021,.40);
  for(const item of [torso,head,...arms,...legs]) item.traverse(node=>{if(node.isMesh)node.castShadow=true;});
  return {root,body,arms,legs,head,ears,tail,flap,shadow,spec,eyes};
}

export function animateAthlete(model,racer,t,pose){
  const {body,arms,legs,head,ears,tail,flap,eyes}=model;
  const running=pose==='run', jump=running&&racer.height>.04;
  const cycle=racer.stride, swing=Math.sin(cycle), pace=Math.min(1,racer.speed/6);
  const bounce=running?Math.abs(swing)*.075*pace:Math.sin(t*3+racer.id)*.025;
  body.position.y=bounce+(pose==='celebrate'?Math.max(0,Math.sin(t*5))*0.3:0);
  body.rotation.x=running?(racer.stumble>.12?-.32:.15*pace):0;
  body.rotation.z=running?(racer.lane*2.02-3.03-racer.x)*-.10:0;
  head.rotation.z=Math.sin((running?cycle:t*2)*.7+racer.id)*.04;
  for(let i=0;i<2;i++){
    const s=i?1:-1;
    arms[i].rotation.x=jump?-.65:running?s*swing*.76*pace:0;
    arms[i].rotation.z=s*(pose==='celebrate'?2.3+Math.sin(t*6+i)*.23:pose==='preview'?.34:.20);
    legs[i].rotation.x=jump?s*.44:running?-s*swing*.86*pace:0;
    ears[i].rotation.x=running?-.20+Math.sin(cycle+i)*.13:Math.sin(t*3+i)*.08;
    ears[i].rotation.z=s*.23;
    eyes[i].scale.y=(t+racer.id*.47)%4.8<.11?.012:.063;
  }
  tail.rotation.y=Math.sin(t*6+racer.id)*.35;
  flap.rotation.x=running?-.42+Math.sin(cycle*1.7)*.13:.08;
}

