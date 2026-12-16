import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {staticIslandParts} from '../public/richman/next/angel-board-static-props.mjs';
import {ANGEL_WIND_AXLE_CLEARANCE,addIslandWindmillRotor,islandWindmillParts,makeAngelWindClock,sampleAngelWindAngle} from '../public/richman/next/angel-windmill.mjs';
globalThis.self??=globalThis;
const tris=(parts)=>parts.reduce((n,p)=>n+(p.geometry.index?.count??p.geometry.attributes.position.count)/3,0);
const radius=o=>new T.Box3().setFromObject(o,true);
test('original windmill body stays authored, with the original four cloth sails and spars on their real hub',async()=>{
 const b=await readFile(new URL('../public/richman/next/models/landmark-island-windmill.glb',import.meta.url));
 const {scene:model,animations}=await new GLTFLoader().parseAsync(Uint8Array.from(b).buffer,'');
 assert.equal(animations.length,0);
 const asset={model,animations},old=staticIslandParts(T,asset),plan=islandWindmillParts(T,asset);
 assert.equal(plan.blades,4);assert.equal(plan.moving,8);assert.equal(plan.rotor.length,2);
 assert.equal(tris(old.entries),tris(plan.body)+tris(plan.rotor));
 assert.equal(plan.body.length+plan.rotor.length,old.entries.length+1);
 const newRotor=addIslandWindmillRotor(T,plan,new T.Matrix4());
 const combined=new T.Group();for(const {geometry,material,matrix} of plan.body){
  const m=new T.Mesh(geometry,material);m.matrixAutoUpdate=false;m.matrix.copy(matrix);combined.add(m);
 }
 combined.add(newRotor.base);
 const a=radius(model),c=radius(combined);
 assert.ok(a.min.distanceTo(c.min)<.00001);
 const d=c.max.clone().sub(a.max);
 assert.ok(Math.abs(d.x)<.00001&&Math.abs(d.y)<.00001&&Math.abs(d.z-ANGEL_WIND_AXLE_CLEARANCE)<.00001);
 const originalRoof=model.getObjectByName('scalloped_ocean_roof');
 assert.ok(originalRoof);
 assert.ok(radius(newRotor.spin).min.z>radius(originalRoof).max.z);
 const root=newRotor.spin.getWorldPosition(new T.Vector3()),first=radius(newRotor.spin);
 newRotor.spin.rotation.z=.6;
 assert.ok(root.distanceTo(newRotor.spin.getWorldPosition(new T.Vector3()))<1e-8);
 assert.ok(first.min.distanceTo(radius(newRotor.spin).min)>.045);
 assert.ok(plan.origin.distanceTo(new T.Vector3(0,.896,.439))<.00001);
 const onlyHub=new T.Group();onlyHub.add(model.getObjectByName('windmill_hub')?.clone()??new T.Object3D());
 assert.equal(islandWindmillParts(T,{model:onlyHub}),null);
});
test('bounded local wind is steady, pauses with no teleport, and ignores time spent off the board',()=>{
 const a=makeAngelWindClock();a.tick(400);const live=a.tick(505);
 assert.ok(live>.04&&live<.08);const saved=a.tick(900,true);
 assert.equal(saved,live);assert.equal(a.tick(7000,true),saved);
 assert.equal(a.tick(7100,false),saved);assert.ok(a.tick(7200,false)>saved);
 const stop=a.tick(7200);a.suspend();assert.equal(a.tick(21300),stop);
 assert.ok(a.tick(21400)>stop);
 a.reset();assert.equal(a.tick(25000),0);
 for(let t=0;t<60;t+=.02){
  const delta=sampleAngelWindAngle(t+.02)-sampleAngelWindAngle(t);
  assert.ok((delta>0&&delta<=.013)||delta<-6.2); // unidirectional, modulo once each lap
 }
});
