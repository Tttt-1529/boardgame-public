import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
import {boardFor} from '../public/richman/next/catalog.mjs';
import {createGame,act,tick} from '../public/richman/next/engine.mjs';
import {worldTile} from '../public/richman/next/board-projection.mjs';
import {sampleWalk} from '../public/richman/next/movement.mjs';
import {neutralFoot} from '../public/richman/next/angel-beat-runtime.mjs';
import {readableParcelStand} from '../public/richman/next/angel-estate-formation.mjs';
import {sampleAngelPerformance,bindAngelPerformance} from '../public/richman/next/angel-performance.mjs';
import {addAngelWeightTransfer,sampleAngelWeightTransfer} from '../public/richman/next/angel-weight-transfer.mjs';
import {angelPose} from '../public/richman/next/angel-direction.mjs';
import {courierEdge,courierBound} from '../public/richman/next/angel-courier-bound.mjs';
import {studioStride} from '../public/richman/next/angel-stride-studio.mjs';
if(!globalThis.self)globalThis.self=globalThis;
function route(bridge){
 const seats=[0,1,8,11].map((avatar,i)=>({id:'coast'+i,avatar,name:'player'+i}));
 let g=createGame({seats,mapId:'angel',mode:'free',seed:248,now:100,settings:{limit:8,turnSeconds:120,campaign:false,cards:0}});
 g.players.forEach((p,i)=>{p.position=[bridge?0:1,6,8,9][i];p.visualFrom=null;p.hand=[];});
 g.players[0].nextRoll=bridge?4:5;
 Object.assign(g.properties[14],{owner:seats[2].id,level:1,building:'house'});
 g.spirits.forEach((sp,i)=>{sp.position=9+i;});
 g=act(g,g.actor,{type:'roll'},450);g=tick(g,g.motion.end);
 if(bridge)g=act(g,g.actor,{type:'direction',target:28},2600);
 assert.deepEqual(g.motion.path,bridge?[28,29,30,31]:[2,3,4,5,6]);
 assert.equal(g.motion.cadence,250);
 return g;
}
function sample(g,ms,old=false){
 const m=g.motion,map=boardFor(g),p=g.players[0],path=[m.from,...m.path];
 const pos=sampleWalk(m,p,map,m.start+ms,worldTile),q=pos.q,k=pos.step;
 const at=id=>readableParcelStand(g.properties[id],g.players,id,p.id);
 const a=at(path[k-1]),b=at(path[k]),mix=key=>a[key]+(b[key]-a[key])*q;
 const root=[pos.x+mix('x'),pos.y+mix('rise'),pos.z+mix('z')];
 const scale=1.03*mix('crowdScale');
 let yaw=0,distance=0;
 for(let j=1;j<=k;j++){
  const [x,z]=worldTile(map.tiles[path[j-1]]),[u,v]=worldTile(map.tiles[path[j]]);
  yaw=Math.atan2(u-x,v-z);
  distance+=Math.hypot(u-x,v-z)*(j===k?pos.progress:1);
 }
 const trace={distance,turn:Math.atan2(Math.sin(yaw-pos.rot),Math.cos(yaw-pos.rot)),final:k===m.path.length};
 const base=addAngelWeightTransfer(sampleAngelPerformance('courier',pos,{...trace,scale}),sampleAngelWeightTransfer(0,pos,trace));
 const edge=courierEdge(m,map,pos,worldTile,a,b);
 const frame=old?base:courierBound(base,pos,edge,root,{avatar:0});
 return {frame,edge,root,base,pos,yaw,scale,pose:angelPose('walk',pos,0,ms/(m.end-m.start))};
}
async function rig(){
 const bytes=await readFile(new URL('../public/richman/next/angel-cast/char-courier.glb',import.meta.url));
 const gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 const o=gltf.scene,group=new T.Group(),body=new T.Group();
 batchRigidModel(T,o,gltf.animations);group.add(body);body.add(o);
 const solver=bindAngelPerformance(T,o,'courier'),mixer=new T.AnimationMixer(o),clip=gltf.animations.find(a=>a.name==='Step');
 const shoes=['shoe','shoe001'].map(n=>o.getObjectByName(n));
 const bag=o.getObjectByName('side_postbag'),palm=o.getObjectByName('expressive_hand001');
 bag.geometry.computeBoundingBox();
 const check=new T.Vector3();
 mixer.clipAction(clip).play();
 function draw(s){
  const {frame,root:[x,y,z],pos,pose,yaw,scale}=s;
  solver.restore();mixer.setTime(Math.min(.99999,pos.stridePhase)*clip.duration);
  const crush=frame.bound?0:pose.squash*.38;
  group.scale.setScalar(scale);group.position.set(x,y-neutralFoot(0)*scale,z);group.rotation.y=pos.rot;
  body.position.set(0,frame.rootLift,0);body.rotation.set(pose.pitch,0,pose.roll);
  body.scale.set(1+crush*.42,1-crush,1+crush*.42);
  const hits=solver.apply(frame,{floorY:y,rootX:x,rootZ:z,pathYaw:yaw,bodyYaw:pos.rot,scale});
  group.updateMatrixWorld(true);
  const handToBag=bag.matrixWorld.clone().invert().multiply(palm.matrixWorld);
  let intrudes=false;
  const vp=palm.geometry.attributes.position;
  for(let i=0;i<vp.count;i++)if(bag.geometry.boundingBox.containsPoint(check.fromBufferAttribute(vp,i).applyMatrix4(handToBag))){intrudes=true;break;}
  const pieces=o.getObjectByName('runtime-contact-trousers').children;
  const longest=Math.max(...pieces.filter(n=>n.geometry?.type==='CylinderGeometry').map((n,i)=>(n.scale.y-.036)/(i%2?.407:.375)));
  const soles=shoes.map((shoe,i)=>{
   const pts=shoe.geometry.attributes.position,v=new T.Vector3();
   let min=Infinity;
   for(let j=0;j<pts.count;j++)min=Math.min(min,v.fromBufferAttribute(pts,j).applyMatrix4(shoe.matrixWorld).y);
   // Geometry vertices at the sole, not the returned target or the shadow.
   const center=new T.Vector3();let n=0;
   for(let j=0;j<pts.count;j++){
    v.fromBufferAttribute(pts,j).applyMatrix4(shoe.matrixWorld);if(v.y<=min+.006){center.add(v);n++;}
   }
   return {center:center.multiplyScalar(1/n),min,planted:hits[i].planted,target:hits[i].y};
  });
  return {soles,intrudes,longest};
 }
 return {draw,dispose:()=>solver.dispose()};
}
async function audit(g,old){
 const driver=await rig(),stats={samples:0,intervals:0,supportPairs:0,air:0,soleSpan:0,slide:0,vertical:0,projection:0,hand:0,maxLink:0};
 let prior=[null,null],first=[null,null];
 for(let ms=0;ms<=g.motion.path.length*250;ms+=2){
  const d=driver.draw(sample(g,ms,old));stats.samples++;if(d.intrudes)stats.hand++;stats.maxLink=Math.max(stats.maxLink,d.longest);
  if(!d.soles.some(x=>x.planted))stats.air++;
  d.soles.forEach(({center:c,min,planted,target},i)=>{
   stats.projection=Math.max(stats.projection,Math.abs(min-target));
   if(!planted){first[i]=prior[i]=null;return;}
   if(!first[i]){first[i]=c;stats.intervals++;}
   stats.soleSpan=Math.max(stats.soleSpan,Math.hypot(c.x-first[i].x,c.z-first[i].z));
   stats.vertical=Math.max(stats.vertical,Math.abs(c.y-first[i].y));
   if(prior[i]){stats.slide+=Math.hypot(c.x-prior[i].x,c.z-prior[i].z);stats.supportPairs++;}
   prior[i]=c;
  });
 }
 driver.dispose();return stats;
}
for(const bridge of [false,true])test('courier actual mesh support → '+(bridge?'bridge 0-28-31':'west turn 1-6'),async()=>{
 const g=route(bridge),before=JSON.stringify(g),previous=await audit(g,true),next=await audit(g,false);
 console.log('COURIER',JSON.stringify({path:g.motion.path,previous,next}));
 assert.equal(JSON.stringify(g),before);assert.ok(next.soleSpan<.0001&&next.vertical<.0001);
 assert.ok(next.projection<.00001&&next.air>0&&next.air<.7*next.samples);
 assert.equal(next.hand,0);assert.ok(next.maxLink<1.025);
 assert.ok(next.supportPairs>=.35*next.samples);assert.ok(next.soleSpan<previous.soleSpan*.1);
});
test('courier checkpoints are deterministic through corners and slopes, without client history',()=>{
 for(const bridge of [false,true]){
  const g=route(bridge);
  for(let i=1;i<g.motion.path.length;i++){
   const crossing=i*250;
   const a=sample(g,crossing-.00001),b=sample(g,crossing);
   assert.deepEqual(b,sample(g,crossing));
   for(const [k,f] of a.frame.feet.entries()){
    const other=b.frame.feet[k];assert.ok(f.planted&&other.planted);
    assert.ok(Math.hypot(...f.world.slice(0,3).map((x,j)=>x-other.world[j]))<.00001);
   }
   const exit=sample(g,crossing+28),entry=sample(g,crossing-28);
   assert.ok(entry.frame.feet.some((f,j)=>f.planted&&exit.frame.feet[j].planted));
  }
 }
});
test('no new pose on aliases, vehicles, reduced, missing route geometry or speed mode',()=>{
 const s=sample(route(false),75);
 for(const opt of [{avatar:5},{avatar:0,reduced:true},{avatar:0,riding:true},{avatar:0,quality:'speed'}])
  assert.equal(courierBound(s.base,s.pos,s.edge,s.root,opt),s.base);
 assert.equal(courierBound(s.base,s.pos,null,s.root,{avatar:0}),s.base);
 assert.ok(studioStride(0,.268).stance.bound);
 assert.equal(studioStride(0,1).stance.bound.release,0);
 assert.ok(!studioStride(0,.268,'speed').stance.bound);
 assert.ok(!studioStride(4,.268).stance.bound);
});
