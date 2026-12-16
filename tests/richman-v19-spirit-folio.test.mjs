import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/sports/vendor/three.module.min.js';
import {makeSpiritPerformance} from '../public/richman/next/angel-spirit-performance.mjs';
import {ANGEL_FOLIO_CONTACT,ANGEL_FOLIO_LAST,sampleAngelFolioHandoff} from '../public/richman/next/angel-folio-handoff.mjs';
test('no false folio contact; curving path meets the palm and closes the leaf without changing tiles',()=>{
 const start={x:-2.20,y:1.3,z:-.3},hand={x:0,y:1.18,z:0};
 assert.equal(sampleAngelFolioHandoff({phase:.25,start,hand}),null);
 assert.equal(sampleAngelFolioHandoff({phase:.5,start,hand,reduced:true}),null);
 assert.equal(sampleAngelFolioHandoff({phase:.5,start,hand:{x:4,y:1.3,z:15}}),null);
 const travel=sampleAngelFolioHandoff({phase:.48,start,hand});
 assert.equal(travel.stage,'travel');assert.ok(travel.y>1.40&&travel.edgeGap>0);
 const landed=sampleAngelFolioHandoff({phase:ANGEL_FOLIO_CONTACT+.02,start,hand});
 assert.equal(landed.stage,'receive');assert.ok(landed.edgeGap<.00001);
 assert.ok(landed.close>travel.close);
 assert.equal(sampleAngelFolioHandoff({phase:ANGEL_FOLIO_LAST,start,hand}),null);
});
test('live sprout prop changes position to the same single hand, then hides; new encounter resets role and copy',()=>{
 const camera=new T.OrthographicCamera(-12,12,8,-8,.1,60);camera.position.set(0,11,14);camera.lookAt(0,0,0);camera.updateMatrixWorld();
 const show=makeSpiritPerformance(T,()=>({object:new T.Group(),clips:[]}));
 const hand=new T.Group();hand.position.set(0,1.15,0);hand.updateMatrixWorld();
 const options={x:0,y:0,z:0,side:1,camera,receiver:{actor:'seat0',hands:[hand]},tile:29,eventId:'1-0'};
 try{
  assert.ok(show.update('sprout',.39,options));const crossing=show.root.userData.folio;
  assert.equal(crossing.actor,'seat0');assert.equal(crossing.stage,'travel');assert.ok(crossing.edgeGap>.1);
  assert.ok(show.update('sprout',.652,options));const received=show.root.userData.folio;
  assert.equal(received.stage,'receive');assert.ok(received.edgeGap<.002);
  assert.equal(received.resting[1],1.28);
  const target=show.root.children.find(c=>c.visible)?.children.find(c=>c.name==='spirit_motif_prop');
  assert.equal(target.visible,true);show.update('sprout',.824,options);
  assert.equal(show.root.userData.folio,null);assert.equal(target.visible,false);
  show.update('fog',.65,options);assert.equal(show.root.userData.folio,null);
  show.reset();assert.equal(show.root.visible,false);
  show.update('sprout',.48,{...options,eventId:'2-0',receiver:null});
  assert.equal(show.root.userData.folio,null);
 }finally{show.dispose();}
});
