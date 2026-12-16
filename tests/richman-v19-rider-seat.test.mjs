import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {readFile} from 'node:fs/promises';
import {bindAngelRider,riderFit} from '../public/richman/next/angel-rider-seat.mjs';
test('original role fits differ for bike vs compact car without inventing pelvis on a secondary GLB',()=>{
 const roles=['char-courier','char-fox','char-pilot','char-garden'];
 for(const key of roles){
  const a=riderFit(key,'bike'),b=riderFit(key,'car');
  assert.equal(a.hip*a.scale+a.rootY,0);assert.ok(a.scale>b.scale);
  assert.ok(a.scale>.54&&a.scale<.84&&a.rootY>-.69&&a.rootY<-.18);
 }
});
test('real pilot trolley hides just while driving and restored mesh can still play its original clips',async()=>{
 const raw=await readFile(new URL('../public/richman/next/angel-cast/char-pilot.glb',import.meta.url));
 const pack=await new GLTFLoader().parseAsync(Uint8Array.from(raw).buffer,'');
 const old=pack.scene.getObjectByName('pivot_trolley');assert.ok(old?.visible);
 const bound=bindAngelRider(T,pack.scene,'char-pilot');
 bound.apply('car','ride');assert.equal(old.visible,false);
 bound.restore();assert.equal(old.visible,true);
 assert.ok(pack.animations.some(c=>c.name==='Step'));
});

test('boarding begins in exact standing pose and crouch/arms blend only when their cue says so',async()=>{
 const raw=await readFile(new URL('../public/richman/next/angel-cast/char-courier.glb',import.meta.url));
 const pack=await new GLTFLoader().parseAsync(Uint8Array.from(raw).buffer,'');
 const leg=pack.scene.getObjectByName('pivot_leg_1'),arm=pack.scene.getObjectByName('pivot_arm_0');
 const l=leg.quaternion.clone(),a=arm.quaternion.clone(),bound=bindAngelRider(T,pack.scene,'char-courier');
 bound.apply('bike','boarding',{seat:0,grip:0});
 assert.ok(leg.quaternion.toArray().every((v,i)=>Math.abs(v-l.toArray()[i])<1e-8)&&arm.quaternion.equals(a));
 bound.restore();
 bound.apply('bike','boarding',{seat:.42,grip:0});
 assert.notDeepEqual(leg.quaternion.toArray(),l.toArray());
 assert.ok(arm.quaternion.equals(a));
 bound.restore();bound.apply('bike','boarding',{seat:1,grip:.54});
 assert.notDeepEqual(arm.quaternion.toArray(),a.toArray());
 bound.restore();assert.deepEqual(leg.quaternion.toArray(),l.toArray());
});
