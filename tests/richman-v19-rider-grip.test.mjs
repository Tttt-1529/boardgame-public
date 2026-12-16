import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
import {bindAngelRider,riderFit,riderSeatOrigin} from '../public/richman/next/angel-rider-seat.mjs';
import {bindAngelRiderGrip} from '../public/richman/next/angel-rider-grip.mjs';
import {createAngelVehicle,sampleAngelVehicle} from '../public/richman/next/angel-vehicles.mjs';
const roles=['char-courier','char-fox','char-pilot','char-garden'];
test('actual visible GLB palms contact both authored control surfaces across four builds and two vehicles',async()=>{
 const span=[];
 for(const name of roles)for(const kind of ['bike','car']){
  const b=await readFile(new URL('../public/richman/next/angel-cast/'+name+'.glb',import.meta.url));
  const pack=await new GLTFLoader().parseAsync(Uint8Array.from(b).buffer,'');
  batchRigidModel(T,pack.scene,pack.animations);
  const v=createAngelVehicle(T,{kind}),fit=riderFit(name,kind),body=new T.Group();
  v.object.position.set(3,.20,-1);v.object.rotation.y=.64;v.object.scale.setScalar(.88);
  v.setControlFit(name);
  v.riderMount.position.set(...v.riderMount.userData.rider[fit.mount]);v.riderMount.add(body);body.add(pack.scene);
  body.position.set(...riderSeatOrigin(fit));body.rotation.x=fit.lean;body.scale.setScalar(fit.scale);
  const fitBones=bindAngelRider(T,pack.scene,name),c=bindAngelRiderGrip(T,pack.scene,name);assert.ok(c,name+' binds');
  const mix=new T.AnimationMixer(pack.scene);mix.clipAction(pack.animations.find(c=>c.name==='Idle')).play();
  const locked=v.object.position.toArray();
  for(const [j,turn] of [-1,-.5,0,.5,1].entries()){
   c.restore();fitBones.restore();mix.setTime(j*.33);fitBones.apply(kind,'ride',{grip:0});
   v.update(sampleAngelVehicle(kind,{q:.6,phase:'travel'},{distance:j+1,turn}));
   const L=v.getControlObject('leftHand'),R=v.getControlObject('rightHand');
   const proof=c.apply({leftHand:L,rightHand:R},1);
   assert.equal(proof.length,2);
   for(const x of proof)span.push({name,kind,turn,edge:x.name,error:x.error,reach:x.reach,limit:x.limit});
   assert.deepEqual(v.object.position.toArray(),locked);
  }
  c.restore();fitBones.restore();c.dispose();v.dispose();
 }
 const worst=span.slice().sort((a,b)=>b.error-a.error).slice(0,8);
 console.log('contact edge maximum',JSON.stringify(worst));
 assert.ok(worst[0].error<.009,'actual hand goal never silently discarded');
});
