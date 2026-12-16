import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
import {PLAYERS} from '../public/richman/next/catalog.mjs';
import {ANGEL_COSTUME_CAST,ANGEL_FINAL_CAST,applyAngelAliasCostume} from '../public/richman/next/angel-alias-costume.mjs';
globalThis.self??=globalThis;
test('all 14 authorized identities are covered by four original rigs or one of ten distinct looks',async()=>{
 assert.equal(PLAYERS.length,14);assert.equal(ANGEL_COSTUME_CAST.length,10);
 assert.equal(new Set(ANGEL_COSTUME_CAST.map(a=>a.style)).size,10);
 assert.deepEqual(ANGEL_COSTUME_CAST.map(x=>x.avatar).sort((x,y)=>x-y),[4,5,6,7,8,9,10,11,12,13]);
 for(const a of ANGEL_COSTUME_CAST)assert.equal(a.name,PLAYERS[a.avatar].name);
 for(const [i,role] of ANGEL_FINAL_CAST.entries()){
  const b=await readFile(new URL('../public/richman/next/angel-cast/'+role.id+'.glb',import.meta.url));
  const {scene,animations}=await new GLTFLoader().parseAsync(Uint8Array.from(b).buffer,'');
  batchRigidModel(T,scene,animations);
  const head=scene.getObjectByName('pivot_head00'+[1,3,2][i]),eyes=head.children.filter(x=>x.name.startsWith('actuated_eye_'));
  assert.equal(eyes.length,2);
  const alias=applyAngelAliasCostume(T,scene,role.avatar);
  assert.ok(alias&&eyes.every(x=>x.visible));
  assert.equal(alias.head.parent,head);assert.ok(alias.body.children.length>=2);
  if(role.avatar===5||role.avatar===12)assert.ok(new T.Box3().setFromObject(alias.body,true).max.y<head.getWorldPosition(new T.Vector3()).y-.17);
  assert.ok(alias.draws<=12);
  alias.dispose();
  assert.ok(eyes.every(e=>e.visible));
 }
});
