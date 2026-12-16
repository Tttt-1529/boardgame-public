// The imported courier's neutral GLB has ±.53 rad leg rotations copied
// from a running key. Idle, Cast and Celebrate have no leg keys to undo
// that first pose. Correct the duplicated rig only when it is on foot.
import {neutralFoot} from './angel-beat-runtime.mjs';
import {routes} from './catalog.mjs';
import {worldTile} from './board-projection.mjs';
const limit=x=>Math.max(0,Math.min(1,x));
const ramp=(x,a,b)=>{const t=limit((x-a)/(b-a));return t*t*(3-2*t);};
export function bindCourierStand(root,avatar){
 if(avatar!==0||!root?.getObjectByName)return null;
 const pair=[];
 for(const side of [-1,1]){
  const leg=root.getObjectByName('pivot_leg_'+side);
  const shoe=leg?.children.find(n=>/^shoe(?:[.]?00[0-9])?$/.test(n.name));
  const pant=leg?.children.find(n=>/^trouser(?:[.]?00[0-9])?$/.test(n.name));
  const pts=shoe?.geometry?.attributes.position;
  if(!pts||!pant||!Number.isFinite(leg.position.y))return null;
  let sole=Infinity;
  for(let k=0;k<pts.count;k++)sole=Math.min(sole,pts.getY(k)*shoe.scale.y);
  if(!Number.isFinite(sole))return null;
  pair.push({leg,shoe,pant,y:neutralFoot(0)-leg.position.y-sole,q:leg.quaternion.clone(),
   boot:shoe.position.clone(),angle:shoe.quaternion.clone(),length:pant.scale.y});
 }
 let active=false;
 const restore=()=>{
  if(!active)return;
  for(const j of pair){
   j.leg.quaternion.copy(j.q);j.shoe.position.copy(j.boot);j.shoe.quaternion.copy(j.angle);
   j.pant.scale.y=j.length;
  }
  active=false;
 };
 const place=()=>{
  if(active)return;
  for(const j of pair){
   j.q.copy(j.leg.quaternion);j.boot.copy(j.shoe.position);j.angle.copy(j.shoe.quaternion);j.length=j.pant.scale.y;
   j.leg.quaternion.identity();j.shoe.position.set(0,j.y,.045);j.shoe.quaternion.identity();
   // Sink the trouser cuff just inside the upper part of this same shoe.
   j.pant.scale.y=j.length*1.036;
  }
  active=true;
 };
 return {place,restore};
}

// On a single exit, turn only after the die is completely independent of
// the hand (.52). The server does not send a new action or wait for a
// visual response. A choice is not a commitment: never guess a branch.
export function courierDeparture(g,map,p,now,{reduced=false,riding=false,quality='standard',view=.24}={}){
 const m=g?.motion;
 if(g?.mapId!=='angel'||m?.kind!=='dice'||!p||m.actor!==p.id||p.avatar!==0||p.id==='lord'||
   p.bankrupt||riding||p.vehicle>=2||quality==='speed'||reduced||p.spirit==='confused'||
   !Number.isFinite(now)||!(m.end>m.start)||!map?.tiles?.[p.position])return null;
 const phase=limit((now-m.start)/(m.end-m.start));
 if(phase<.56)return null;
 const exits=routes(map,p.position,p.dir,g.mechanism);
 if(exits.length!==1)return null;
 // sampleWalk starts on the previous incoming tangent when one exists,
 // then eases into the selected edge. Match its actual first pose.
 const from=m.fx?.tile??p.position;
 if(from!==p.position)return null;
 const last=Number.isInteger(p.visualFrom)&&map.tiles[p.visualFrom];
 const a=last||map.tiles[from],b=last?map.tiles[from]:map.tiles[exits[0]];
 if(!a||!b)return null;
 const [x,z]=worldTile(a),[u,v]=worldTile(b);
 if(Math.hypot(x-u,z-v)<.01)return null;
 const target=Math.atan2(u-x,v-z),change=Math.atan2(Math.sin(target-view),Math.cos(target-view));
 const spin=ramp(phase,.627,.912),air=ramp(phase,.595,.74)*(1-ramp(phase,.771,.948));
 const strength=limit(Math.abs(change)/2.1);
 return {yaw:view+change*spin,stage:phase<.595?'ready':phase<.948?'pivot':'set',
  lift:(.032+.144*strength)*air,lean:.073*Math.sign(change)*air*strength};
}
