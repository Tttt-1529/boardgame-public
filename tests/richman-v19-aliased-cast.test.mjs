import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
import {ANGEL_ALIAS_CAST,applyAngelAliasCostume} from '../public/richman/next/angel-alias-costume.mjs';
import {applyAngelSeatCostume} from '../public/richman/next/angel-seat-costume.mjs';
import {SEAT_LOOK} from '../public/richman/next/ownership.mjs';
globalThis.self??=globalThis;
const dimensions=o=>new T.Box3().setFromObject(o,true).getSize(new T.Vector3());
test('four different silhouette dimensions, near accessories and no changes to the original face or ownership',async()=>{
 const cast=new Map();
 for(const k of ['char-pilot','char-courier']){
  const b=await readFile(new URL('../public/richman/next/angel-cast/'+k+'.glb',import.meta.url)),a=await new GLTFLoader().parseAsync(Uint8Array.from(b).buffer,'');
  batchRigidModel(T,a.scene,a.animations);cast.set(k,a.scene);
 }
 const seen=new Set(),bounds=[];
 for(const [i,role] of ANGEL_ALIAS_CAST.entries()){
  const copy=cast.get(role.id).clone(true),isPilot=role.id==='char-pilot',head=copy.getObjectByName(isPilot?'pivot_head002':'pivot_head');
  const old=head.getObjectByName(isPilot?'aviator_fuselage_cap':'ridged_tall_messenger_cap');
  const brows=head.children.filter(x=>x.name.startsWith(isPilot?'actuated_eye_':'hinged_brow_'));
  assert.equal(brows.length,2);
  assert.ok(old?.visible&&brows.every(x=>x?.visible));
  const owner=applyAngelSeatCostume(T,copy,{avatar:isPilot?2:0,color:SEAT_LOOK[i].color,seatIndex:i});
  const alias=applyAngelAliasCostume(T,copy,role.avatar);
  try{
   assert.equal(alias.style,role.style);assert.ok(!old.visible&&brows.every(x=>x.visible));
   assert.equal(alias.head.parent,head);assert.match(alias.body.parent.name,/^pivot_performance(?:002)?$/);
   const box=new T.Box3().setFromObject(alias.head,true);
   assert.ok(box.min.y-head.getWorldPosition(new T.Vector3()).y>.20);
   const d=dimensions(alias.head);bounds.push(d);
   seen.add([d.x,d.y,d.z].map(x=>x.toFixed(2)).join(':'));
   const uniform=copy.getObjectByName('angel_seat_wearable');
   assert.equal(uniform.userData.color,SEAT_LOOK[i].color.toLowerCase());
   assert.ok(alias.draws<=18&&alias.draws>=5);
   for(const p of [alias.head,alias.body])p.traverse(o=>{
    if(o.isMesh)assert.ok(!SEAT_LOOK.some(s=>s.color.toLowerCase()==='#'+o.material.color.getHexString()));
   });
   const n=alias.head.children.filter(x=>x.visible).length+alias.body.children.filter(x=>x.visible).length;
   alias.setQuality('speed');
   const m=alias.head.children.filter(x=>x.visible).length+alias.body.children.filter(x=>x.visible).length;
   assert.ok(m>0&&m<n);
  }finally{alias.dispose();owner();}
  assert.ok(old.visible&&brows.every(x=>x.visible));
 }
 assert.equal(seen.size,4);assert.ok(Math.max(...bounds.map(v=>v.y))-Math.min(...bounds.map(v=>v.y))>.08);
 assert.equal(applyAngelAliasCostume(T,cast.get('char-courier'),5),null);
});
