import {applyAngelCharacterLook} from '../public/richman/next/angel-character-look.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
import {makeStudioStage,studioCamera} from '../public/richman/next/angel-studio-stage.mjs';
import {bindAngelVictoryFinish,sampleAngelSignaturePose,sampleAngelVictoryFinish,ANGEL_VICTORY_MS} from '../public/richman/next/angel-victory-finish.mjs';
import {bindAngelParasolGrip} from '../public/richman/next/angel-parasol-grip.mjs';
const roles=['char-courier','char-fox','char-pilot','char-garden'];
async function rig(role){
 const data=await readFile(new URL('../public/richman/next/angel-cast/'+role+'.glb',import.meta.url));
 const {scene:root,animations}=await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer,'');
 batchRigidModel(T,root,animations);
 return {root,animations};
}
test('the geometry preview is identical to the authoritative win gesture but cannot synthesize or bypass a result',()=>{
 for(const role of roles)for(let i=1;i<50;i++){
  const t=i/50,pose=sampleAngelSignaturePose(role,t),query={role,now:t*ANGEL_VICTORY_MS,player:{id:'p'}};
  assert.ok(pose);assert.equal(sampleAngelVictoryFinish(query),null);
  const receipt={...query,result:{at:0,winners:['p']}};
  const real=sampleAngelVictoryFinish(receipt);assert.deepEqual(real,sampleAngelSignaturePose(role,query.now/ANGEL_VICTORY_MS));
  assert.equal(sampleAngelVictoryFinish({...receipt,quality:'speed'}),null);
  assert.equal(sampleAngelVictoryFinish({...receipt,reduced:true}),null);
  assert.equal(sampleAngelVictoryFinish({...receipt,player:{id:'q'}}),null);
 }
 for(const invalid of [0,1,-1,NaN,Infinity])assert.equal(sampleAngelSignaturePose('char-fox',invalid),null);
 assert.equal(sampleAngelSignaturePose('unknown',.41),null);
});
test('contact follows the actual soles or tyres; an airborne cheer stays airborne, no accumulating offset or material leak',async()=>{
 for(const role of roles){
  const {root,animations}=await rig(role),scene=new T.Scene(),dock=makeStudioStage(T,scene);
  scene.add(root);
  const supports=[];root.traverse(n=>{if(n.isMesh&&/^(?:dress_shoe|shoe|rubber_wheel)\d*$/.test(n.name))supports.push(n);});
  assert.equal(dock.bind(root,0x123457),role==='char-pilot'?4:2);
  const base=scene.getObjectByName('studio-turntable');let disposed=0;
  for(const g of new Set(base.children.map(o=>o.geometry)))g.addEventListener('dispose',()=>disposed++);
  const mix=new T.AnimationMixer(root);let high=0;
  for(const clip of animations.filter(x=>['Idle','Celebrate','Flinch','Cast'].includes(x.name))){
   mix.stopAllAction();mix.clipAction(clip).play();
   for(let i=0;i<=25;i++){
    mix.setTime(clip.duration*i/25);const lift=dock.pose(root);assert.equal(lift,dock.pose(root));
    scene.updateMatrixWorld(true);
    const low=Math.min(...supports.map(n=>new T.Box3().setFromObject(n,true).min.y));
    assert.ok(Math.abs(low+.005-lift)<1e-5,role+' '+clip.name+' '+low+'/'+lift);
    if(clip.name==='Celebrate')high=Math.max(high,lift);
   }
  }
  if(['char-fox','char-garden'].includes(role))assert.ok(high>.22);
  dock.dispose();dock.dispose();assert.equal(disposed,5);
  assert.equal(scene.getObjectByName('studio-turntable'),undefined);
 }
});
test('every visible vertex stays inside the preview in three camera directions, including raised parasol and signature',async()=>{
 const camera=new T.OrthographicCamera(-2,2,2,-2,.1,40),m=new T.Matrix4(),v=new T.Vector3(),proj=new T.Matrix4();
 for(const role of roles){
  const {root,animations}=await rig(role),scene=new T.Scene(),dock=makeStudioStage(T,scene);
  scene.add(root);dock.bind(root,0x123457);
  const look=applyAngelCharacterLook(T,root,role),finish=bindAngelVictoryFinish(root,role),grip=bindAngelParasolGrip(T,root,role),mix=new T.AnimationMixer(root);
  let max=0,worst='';
  for(const name of ['Idle','Cast','Flinch','Celebrate','Signature']){
   const clip=animations.find(c=>c.name===(name==='Signature'?'Idle':name));mix.stopAllAction();mix.clipAction(clip).play();
   for(let i=0;i<19;i++){
    const t=i/19;mix.setTime(name==='Signature'?(t*ANGEL_VICTORY_MS/1000)%clip.duration:t*clip.duration);
    if(name==='Signature')finish.apply(sampleAngelSignaturePose(role,t));
    grip?.apply();dock.pose(root);root.updateMatrixWorld(true);
    for(const angle of [0,.58,Math.PI/2]){
     studioCamera(camera,role,angle,1.07);camera.updateMatrixWorld(true);proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
     root.traverseVisible(n=>{
      if(!n.isMesh)return;
      const b=n.geometry.attributes.position;m.multiplyMatrices(proj,n.matrixWorld);
      for(let j=0;j<b.count;j++){
       v.fromBufferAttribute(b,j).applyMatrix4(m);const val=Math.max(Math.abs(v.x),Math.abs(v.y));
       if(val>max){max=val;worst=[name,angle,t,n.name,v.x,v.y].join(' ');}
      }
     });
    }
    grip?.restore();finish.restore();
   }
  }
  console.log(role,'peak projection',max.toFixed(4),worst);assert.ok(max<.995,role+' '+worst);
  grip?.dispose();look.dispose();dock.dispose();
 }
});
test('courier salute: actual cuff end meets both mitten meshes, sleeves extend without moving palms and restore cleanly',async()=>{
 const {root}=await rig('char-courier'),arms=[0,1].map(i=>root.getObjectByName('pivot_arm_'+i));
 function spans(){
  root.updateMatrixWorld(true);
  return arms.map(a=>{
   const h=a.children.find(n=>n.name.startsWith('expressive_hand')),c=a.children.find(n=>n.name.startsWith('fitted_sleeve'));
   const axis=h.position.clone().normalize(),p=new T.Vector3();
   function bound(mesh,reduce){
    const v=mesh.geometry.attributes.position;let value=reduce===Math.max?-Infinity:Infinity;
    for(let i=0;i<v.count;i++)value=reduce(value,p.fromBufferAttribute(v,i).applyMatrix4(mesh.matrix).dot(axis));
    return value;
   }
   return {gap:bound(h,Math.min)-bound(c,Math.max),shoulder:bound(c,Math.min),hand:h.position.toArray()};
  });
 }
 const before=spans();assert.ok(before.every(x=>x.gap>.035));
 const look=applyAngelCharacterLook(T,root,'char-courier'),after=spans();
 console.log('both cuff-to-palm axial gaps',before.map(x=>x.gap),after.map(x=>x.gap));
 for(let i=0;i<2;i++){
  assert.ok(after[i].gap<-.019&&after[i].gap>-.04);assert.ok(Math.abs(after[i].shoulder-before[i].shoulder)<1e-6);
  assert.deepEqual(after[i].hand,before[i].hand);
 }
 look.dispose();assert.deepEqual(spans(),before);
});
