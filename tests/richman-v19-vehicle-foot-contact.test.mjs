import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
import {riderFit,bindAngelRider} from '../public/richman/next/angel-rider-seat.mjs';
import {createAngelVehicle} from '../public/richman/next/angel-vehicles.mjs';
import {bindAngelVehicleFootContact,sampleAngelVehicleFootTargets} from '../public/richman/next/angel-vehicle-foot-contact.mjs';
globalThis.self??=globalThis;
async function load(role){
 const b=await readFile(new URL('../public/richman/next/angel-cast/char-'+role+'.glb',import.meta.url));
 return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
}
function lowest(mesh,frame){
 const position=mesh.geometry.attributes.position,p=new T.Vector3();let y=Infinity;
 mesh.updateWorldMatrix(true,false);
 for(let i=0;i<position.count;i++)y=Math.min(y,frame.worldToLocal(p.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld)).y);
 return y;
}
function eps(a,b,e=3e-6){assert.ok(Math.abs(a-b)<e,`${a} ≈ ${b}`);}
test('opposing bike targets share crank phase; replay wraps without a jump and fixed-foot car does not cycle',()=>{
 const b=p=>sampleAngelVehicleFootTargets('bike',{phase:p,radius:.095});
 for(const p of [0,.5,1.4,3,8,80]){
  eps(b(p).leftFoot[1]+b(p).rightFoot[1],.879);
  eps(b(p).leftFoot[2]+b(p).rightFoot[2],-.148);
  for(let j=0;j<3;j++)eps(b(p).leftFoot[j],b(p+2*Math.PI).leftFoot[j]);
 }
 assert.deepEqual(sampleAngelVehicleFootTargets('car',{phase:.7}),sampleAngelVehicleFootTargets('car',{phase:15}));
 assert.deepEqual(sampleAngelVehicleFootTargets('bike',{phase:0,radius:.12}),sampleAngelVehicleFootTargets('bike',{phase:15,radius:.12,reduced:true}));
});
for(const role of ['courier','fox','garden','pilot'])test(role+' actual GLB contacts both targets without sliding route or moving its seated root',async()=>{
 const {scene,animations}=await load(role);
 batchRigidModel(T,scene,animations);
 const bind=bindAngelVehicleFootContact(T,scene,role);
 assert.ok(bind);assert.equal(bind.feet.length,2);
 if(role==='pilot')assert.ok(bind.feet.every(n=>/^short_legs/.test(n.name)));
 const mixer=new T.AnimationMixer(scene);
 const idle=animations.find(a=>a.name==='Idle');
 if(idle)mixer.clipAction(idle).play();
 const rider=bindAngelRider(T,scene,'char-'+role);
 for(const kind of ['bike','car']){
  const model=createAngelVehicle(T,{kind}),frame=model.riderMount.parent,outer=new T.Group(),body=new T.Group();
  outer.add(model.object);model.riderMount.add(body);body.add(scene);
  const fit=riderFit('char-'+role,kind);
  model.riderMount.position.set(...model.riderMount.userData.rider[fit.mount]);
  body.scale.setScalar(fit.scale);body.position.set(0,fit.rootY,fit.rootZ);
  for(let i=0;i<12;i++){
   bind.restore();rider.restore();mixer.setTime(.11*i);
   rider.apply(kind,'ride');outer.rotation.y=i*.44;outer.scale.setScalar(.75+i*.035);
   outer.position.set(7,.2+i*.08,-5);model.update({pitch:.046*Math.sin(i),lean:.084*Math.cos(i),crank:i*.74,brake:i/11});
   const controls=['leftFoot','rightFoot'].map(key=>[key,model.getControlObject(key)]);
   assert.ok(controls.every(([,node])=>node?.isObject3D));
   const expected=Object.fromEntries(controls.map(([key,node])=>[key,frame.worldToLocal(node.getWorldPosition(new T.Vector3())).toArray()]));
   const targets=Object.fromEntries(controls.map(([key,node])=>[key,i%2?node.getWorldPosition(new T.Vector3()):node]));
   const frames=Object.fromEntries(controls);
   if(kind==='car')assert.notEqual(controls[0][1].parent.rotation.x,controls[1][1].parent.rotation.x);
   outer.updateWorldMatrix(true,true);
   const save=bind.feet.map(o=>[o.position.clone(),o.quaternion.clone()]);
   const bodyMatrix=body.matrixWorld.clone();
   const useIndividual=i%3!==0;
   let out=bind.apply({frame,frames:useIndividual?frames:undefined,targets});
   assert.equal(out.length,2);assert.ok(body.matrixWorld.equals(bodyMatrix));
   out.forEach((f,i)=>{const support=useIndividual?frames[f.name]:frame;const y=useIndividual?0:expected[f.name][1];eps(f.target[1],y);eps(lowest(bind.feet[i],support),y);eps(f.heightError,0);for(let j=0;j<3;j++)eps(f.worldContact[j],f.worldTarget[j]);});
   if(role==='pilot'||role==='fox'){
    const sections=scene.getObjectByName('angel-mounted-foot-contact').children;
    assert.equal(sections.length,4);assert.ok(sections.every(n=>n.visible));
    bind.feet.forEach((foot,j)=>{
     const [upper,lower]=sections.slice(2*j,2*j+2);
     const bounds=o=>new T.Box3().setFromObject(o);
     assert.ok(bounds(upper).intersectsBox(bounds(lower)),'garment link has no exposed knee separation');
     assert.ok(bounds(lower).intersectsBox(bounds(foot)),'lower garment intersects the original rigid boot/short-leg upper');
    });
   }
   // Partial contact stays between live original and its full anchor and never
   // snaps, including reapplying after only a partial pose.
   bind.restore();
   const before=bind.feet.map(f=>lowest(f,frame));
   assert.equal(bind.apply({frame,targets,weight:0}),null);
   bind.apply({frame,targets,weight:1e-8});
   bind.feet.forEach((foot,j)=>eps(lowest(foot,frame),before[j],2e-6));
   bind.restore();assert.ok(scene.getObjectByName('angel-mounted-foot-contact').children.every(n=>!n.visible));bind.feet.forEach((a,i)=>{assert.ok(a.position.equals(save[i][0]));assert.ok(a.quaternion.equals(save[i][1]));});
  }
  rider.restore();body.remove(scene);model.dispose();
 }
 bind.dispose();
 assert.equal(scene.getObjectByName('angel-mounted-foot-contact'),undefined);
});
test('unsupported and missing geometry fail closed rather than yielding a fake contact',async()=>{
 assert.equal(bindAngelVehicleFootContact(T,new T.Group(),'fox'),null);
 const {scene,animations}=await load('pilot');
 scene.traverse(n=>{if(/^short_legs/.test(n.name))n.visible=false;});
 for(const n of [...scene.getObjectsByProperty('visible',false)])if(/^short_legs/.test(n.name))n.removeFromParent();
 batchRigidModel(T,scene,animations);
 assert.equal(bindAngelVehicleFootContact(T,scene,'pilot'),null);
});
