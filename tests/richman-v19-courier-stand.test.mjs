import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
import {createGame,act,tick} from '../public/richman/next/engine.mjs';
import {boardFor} from '../public/richman/next/catalog.mjs';
import {worldTile} from '../public/richman/next/board-projection.mjs';
import {sampleWalk} from '../public/richman/next/movement.mjs';
import {neutralFoot} from '../public/richman/next/angel-beat-runtime.mjs';
import {bindAngelPerformance,sampleAngelPerformance} from '../public/richman/next/angel-performance.mjs';
import {courierBound,courierEdge} from '../public/richman/next/angel-courier-bound.mjs';
import {courierDeparture,bindCourierStand} from '../public/richman/next/angel-courier-stand.mjs';
import {readableParcelStand} from '../public/richman/next/angel-estate-formation.mjs';
import {bindAngelRider} from '../public/richman/next/angel-rider-seat.mjs';
globalThis.self??=globalThis;
const load=async()=>{
 const bytes=await readFile(new URL('../public/richman/next/angel-cast/char-courier.glb',import.meta.url));
 const raw=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
 batchRigidModel(T,raw.scene,raw.animations);return raw;
};
function dice(tile,previous=null){
 const seats=[0,1,8,11].map((avatar,i)=>({id:'coast'+i,avatar,name:'seat'+i}));
 const g=createGame({seats,mapId:'angel',mode:'free',seed:248,now:100,settings:{limit:8,turnSeconds:120,campaign:false,cards:0}});
 g.players.forEach((p,i)=>{p.position=[tile,6,8,9][i];p.visualFrom=null;p.hand=[];});
 g.players[0].visualFrom=previous;g.players[0].nextRoll=5;
 g.spirits.forEach((sp,i)=>{sp.position=9+i;});
 return act(g,g.actor,{type:'roll'},450);
}
function measure(root){
 root.updateWorldMatrix(true,true);
 return ['shoe','shoe001'].map(n=>{
  const shoe=root.getObjectByName(n),v=new T.Vector3(),pts=shoe.geometry.attributes.position;
  let floor=Infinity;
  for(let i=0;i<pts.count;i++)floor=Math.min(floor,v.fromBufferAttribute(pts,i).applyMatrix4(shoe.matrixWorld).y);
  const origin=shoe.getWorldPosition(new T.Vector3());
  return {floor,x:origin.x,z:origin.z};
 });
}
test('neutral model soles in the actual idle, cast, flinch and celebration clips',async()=>{
 const {scene,animations}=await load(),mixer=new T.AnimationMixer(scene),stand=bindCourierStand(scene,0);
 const baseline=measure(scene);let max=0;
 for(const clip of animations.filter(a=>a.name!=='Step')){
  mixer.stopAllAction();mixer.clipAction(clip).play();
  for(let i=0;i<=36;i++){
   mixer.setTime(i/37*clip.duration);
   const before=measure(scene);stand.place();stand.place();
   const after=measure(scene);
   for(const sole of after)max=Math.max(max,Math.abs(sole.floor-neutralFoot(0)));
   stand.restore();stand.restore();assert.deepEqual(before,measure(scene));
  }
 }
 assert.ok(max<1e-6);assert.ok(baseline[1].floor-baseline[0].floor>.055);
 console.log('IDLE',JSON.stringify({baseline,maxStandingError:max,frames:37*(animations.length-1)}));
});
test('only a legal single exit turns; when travelling, match the first tangent including prior edge',()=>{
 for(const [tile,previous] of [[1,null],[1,0],[3,2],[6,5],[13,12],[15,null],[29,28]]){
  const g=dice(tile,previous),map=boardFor(g),m=g.motion,p=g.players[0],original=JSON.stringify(g);
  const next=tick(g,m.end);
  if(!next.motion){assert.equal(courierDeparture(g,map,p,m.end),null);continue;}
  const start=sampleWalk(next.motion,next.players[0],map,m.end,worldTile);
  const end=courierDeparture(g,map,p,m.end);
  assert.equal(end.lift,0);assert.equal(end.stage,'set');
  assert.ok(Math.abs(Math.sin(end.yaw-start.rot))<1e-9&&Math.cos(end.yaw-start.rot)>.99999);
  assert.equal(JSON.stringify(g),original);
 }
 const g=dice(0),map=boardFor(g);
 assert.equal(tick(g,g.motion.end).pending.kind,'route');
 assert.equal(courierDeparture(g,map,g.players[0],g.motion.end-90),null);
});
test('no pre-emptive turn during palm contact, reduced mode, speed, ride, confused or other character',()=>{
 const g=dice(1),p=g.players[0],m=g.motion,map=boardFor(g),t=m.end-106;
 for(const dt of [0,.07,.14,.33,.52,.55])assert.equal(courierDeparture(g,map,p,m.start+dt*(m.end-m.start)),null);
 for(const option of [{riding:true},{reduced:true},{quality:'speed'}])assert.equal(courierDeparture(g,map,p,t,option),null);
 for(const mod of [{avatar:4},{id:'other'},{vehicle:2},{spirit:'confused'},{bankrupt:true}])assert.equal(courierDeparture(g,map,{...p,...mod},t),null);
 assert.equal(bindCourierStand(new T.Group(),0),null);
});
test('actual dice → route → stand; sole origin continuity and no floor penetration in mid-turn',async()=>{
 const {scene}=await load(),stand=bindCourierStand(scene,0),contacts=bindAngelPerformance(T,scene,'courier');
 const group=new T.Group(),body=new T.Group();group.add(body);body.add(scene);
 const scale=1.03,d=dice(1),m=d.motion,map=boardFor(d),g=tick(d,m.end),after=tick(g,g.motion.end);
 const at=(state,t)=>readableParcelStand(state.properties[t],state.players,t,'coast0');
 const reset=()=>{stand.restore();contacts.restore();body.position.set(0,0,0);body.rotation.set(0,0,0);};
 group.scale.setScalar(scale);
 const place=(id,a,yaw)=>{
  const [x,z]=worldTile(map.tiles[id]),floor=map.tiles[id].elevation+a.rise;
  group.position.set(x+a.x,floor-neutralFoot(0)*scale,z+a.z);group.rotation.y=yaw;
  return floor;
 };
 function resting(state,id,yaw,old=false,lift=0,lean=0){
  reset();const floor=place(id,at(state,id),yaw);
  body.position.y=lift;body.rotation.z=lean;
  if(!old)stand.place();
  return measure(scene).map(f=>({...f,floor:f.floor-floor}));
 }
 function walking(t,id){
  reset();
  const w=g.motion,p=g.players[0],pos=sampleWalk(w,p,map,t,worldTile);
  const edge=courierEdge(w,map,pos,worldTile,at(g,pos.step===1?w.from:w.path[pos.step-2]),at(g,w.path[pos.step-1]));
  const floor=place(id,at(g,id),pos.rot);
  const root=[group.position.x,floor,group.position.z];
  const frame=courierBound(sampleAngelPerformance('courier',pos,{scale}),pos,edge,root,{avatar:0});
  contacts.apply(frame,{rootX:root[0],rootZ:root[2],floorY:floor,pathYaw:pos.rot,bodyYaw:pos.rot,scale});
  return measure(scene).map(f=>({...f,floor:f.floor-floor}));
 }
 let min=Infinity,maxRise=0;
 for(let ms=540;ms<=1030;ms+=2){
  const sample=courierDeparture(d,map,d.players[0],m.start+ms);if(!sample)continue;
  const soles=resting(d,1,sample.yaw,false,sample.lift,sample.lean);
  min=Math.min(min,...soles.map(s=>s.floor));maxRise=Math.max(maxRise,...soles.map(s=>s.floor));
 }
 assert.ok(min>=-1e-6&&maxRise>.14);
 const a=walking(g.motion.start,1),y0=group.rotation.y;
 const b=walking(g.motion.end,6),y1=group.rotation.y;
 const last=courierDeparture(d,map,d.players[0],m.end-1);
 const gap=(a,b)=>Math.max(...a.map((p,i)=>Math.hypot(p.x-b[i].x,p.z-b[i].z,p.floor-b[i].floor)));
 const metrics={turn:min,peak:maxRise,oldTurn:Math.abs(Math.atan2(Math.sin(y0-.24),Math.cos(y0-.24))),
  oldStart:gap(a,resting(d,1,.24,true)),start:gap(a,resting(d,1,last.yaw)),
  oldEnd:gap(b,resting(after,6,y1,true)),end:gap(b,resting(after,6,y1))};
 console.log('SEAM',JSON.stringify(metrics));
 assert.ok(metrics.oldStart>.3&&metrics.oldEnd>.3);
 assert.ok(metrics.start<1e-6&&metrics.end<1e-6);
 reset();contacts.dispose();
});
test('release corrections before the two vehicle postures and restore a reused clone',async()=>{
 const {scene}=await load(),stand=bindCourierStand(scene,0),ride=bindAngelRider(T,scene,'char-courier');
 const legs=['pivot_leg_-1','pivot_leg_1'].map(n=>scene.getObjectByName(n));
 for(const kind of ['bike','car']){
  const ready=measure(scene);ride.apply(kind,'ride',{seat:1});const expected=legs.map(x=>x.quaternion.toArray());ride.restore();
  stand.place();stand.restore();ride.apply(kind,'ride',{seat:1});assert.deepEqual(legs.map(x=>x.quaternion.toArray()),expected);
  ride.restore();assert.deepEqual(measure(scene),ready);
 }
});
