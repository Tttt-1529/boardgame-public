import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {sampleAngelPerformance,solveAngelKnee,bindAngelPerformance} from '../public/richman/next/angel-performance.mjs';
if(!globalThis.self)globalThis.self=globalThis;
const cast=['courier','fox','garden'];
const pose={q:.5,progress:.5,step:2,phase:'travel',anim:'Step',squash:0};
const eps=(x,y,e=1e-6)=>assert.ok(Math.abs(x-y)<e,`expected ${x} ≈ ${y}`);
async function fullModel(kind){
 const b=await readFile(new URL('../public/richman/next/angel-cast/char-'+kind+'.glb',import.meta.url));
 return await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
}
function bottom(o){
 o.updateWorldMatrix(true,false);
 const a=o.geometry.attributes.position,v=new T.Vector3();
 let y=Infinity;
 for(let i=0;i<a.count;i++)y=Math.min(y,v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).y);
 return y;
}
function footwear(obj){
 const shoes=[];obj.traverse(n=>{if(n.isMesh&&/^(dress )?shoe(?:[.]\d{3})?$/.test(n.userData?.name??n.name))shoes.push(n);});
 return shoes.sort((a,b)=>a.name.localeCompare(b.name));
}
test('three human stride/weight profiles are perceptibly distinct and stopped motion is quiet',()=>{
 const outputs=cast.map(k=>sampleAngelPerformance(k,pose,{distance:.30,turn:.60}));
 assert.equal(new Set(outputs.map(v=>v.armSwing.toFixed(3))).size,3);
 assert.equal(new Set(outputs.map(v=>v.torsoRoll.toFixed(3))).size,3);
 assert.equal(new Set(outputs.map(v=>v.rootLift.toFixed(4))).size,3);
 for(const k of cast){
  const f=sampleAngelPerformance(k,{...pose,phase:'idle',anim:'Idle',q:1},{distance:5.8,turn:.9});
  assert.equal(f.rootLift,0);assert.equal(f.armSwing,0);assert.ok(f.feet.every(a=>a.planted&&!a.fore&&!a.lift&&!a.toe));
 }
 assert.equal(sampleAngelPerformance('pilot',pose),null);
});
test('distance-driven stance cancels body translation at slow and fast sampling, no cycle teleport',()=>{
 for(const k of cast)for(const speed of [.4,2.9,6.3,12.2])for(const scale of [.82,1,1.13]){
  const a=sampleAngelPerformance(k,pose,{distance:.022,scale}),b=sampleAngelPerformance(k,pose,{distance:.022+speed*.01,scale});
  assert.ok(a.feet[0].anchored&&b.feet[0].anchored);
  eps(a.distance+a.feet[0].fore*scale,b.distance+b.feet[0].fore*scale);
  eps(a.feet[0].side,b.feet[0].side);
  assert.equal(a.feet[0].lift+b.feet[0].lift,0);
 }
 for(const [k,stride] of [['courier',.86],['fox',.48],['garden',.63]]){
  let a=sampleAngelPerformance(k,pose,{distance:stride-1e-8}),b=sampleAngelPerformance(k,pose,{distance:stride+1e-8});
  eps(a.feet[0].fore,b.feet[0].fore,1e-5);eps(a.feet[0].lift,b.feet[0].lift,1e-5);
  a=sampleAngelPerformance(k,{...pose,q:1},{distance:stride});b=sampleAngelPerformance(k,{...pose,q:0},{distance:stride});
  eps(a.feet[0].fore,b.feet[0].fore);eps(a.feet[0].lift,b.feet[0].lift);
 }
});
test('two-link knee has correct link lengths before extending and bends toward travel',()=>{
 const hip=[.1,.9,0],ank=[.1,.225,.08],lengths=[.375,.407];
 const knee=solveAngelKnee(hip,ank,lengths);
 assert.ok(knee[2]>.17);
 eps(Math.hypot(...knee.map((n,i)=>n-hip[i])),lengths[0]);
 eps(Math.hypot(...knee.map((n,i)=>n-ank[i])),lengths[1]);
});
for(const kind of cast)test(`actual Angel ${kind} GLB sole touches the visual floor after mixer and a yaw/grade change`,async()=>{
 const gltf=await fullModel(kind),model=gltf.scene,group=new T.Group(),body=new T.Group();
 batchRigidModel(T,model,gltf.animations);
 group.add(body);body.add(model);const driver=bindAngelPerformance(T,model,kind);
 assert.ok(driver);
 const boots=footwear(model);assert.equal(boots.length,2);
 const mixer=new T.AnimationMixer(model),step=gltf.animations.find(a=>a.name==='Step');
 mixer.clipAction(step).play();
 for(const [j,poseScale] of [.86,1.03,1.12].entries()){
  driver.restore();mixer.setTime(.21+j*.32);group.scale.setScalar(poseScale);body.rotation.set(.22*(j-1),0,-.10*j);group.rotation.y=j*.60;group.position.set(2,.1+j*.45,-3);
  const frame=sampleAngelPerformance(kind,pose,{distance:.035+j*.23,turn:j/2,scale:poseScale});body.position.y=frame.rootLift;
  group.updateMatrixWorld(true);
  const authored=boots.map(shoe=>[shoe.position.clone(),shoe.quaternion.clone()]);
  const info=driver.apply(frame,{floorY:.055+j*.45,rootX:2,rootZ:-3,pathYaw:j*.51,bodyYaw:j*.60,scale:poseScale});
  assert.ok(info.some(v=>v.planted));
  info.forEach((a,i)=>eps(bottom(boots[i]),a.y,8e-6));
  for(const [i,s] of info.entries())if(s.planted)eps(s.y,.055+j*.45);
  driver.restore();
  boots.forEach((a,i)=>{assert.ok(a.position.equals(authored[i][0]));assert.ok(a.quaternion.equals(authored[i][1]));});
 }
 driver.dispose();
 assert.equal(model.getObjectByName('runtime-contact-trousers'),undefined);
});
test('incomplete original models fail closed rather than invent contact bones',()=>{
 assert.equal(bindAngelPerformance(T,new T.Group(),'courier'),null);
});
