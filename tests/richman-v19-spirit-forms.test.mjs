import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/sports/vendor/three.module.min.js';
import {ANGEL_NEW_SPIRITS,createAngelSpiritForm} from '../public/richman/next/angel-spirit-forms.mjs';
import {makeSpiritPerformance} from '../public/richman/next/angel-spirit-performance.mjs';
import {cueLabel} from '../public/richman/next/effect-style.mjs';
test('wealth and poor are independent low-batch original 3D dolls with different silhouettes and light-mode pause',()=>{
 const w=createAngelSpiritForm(T,'wealth'),n=createAngelSpiritForm(T,'poor');
 assert.notEqual(w.info.form,n.info.form);
 assert.deepEqual(Object.keys(ANGEL_NEW_SPIRITS),['wealth','poor']);
 assert.equal(createAngelSpiritForm(T,'sun'),null);
 assert.ok(w.draws<=5&&n.draws<=5);
 const dimensions=o=>new T.Box3().setFromObject(o,true).getSize(new T.Vector3());
 const a=dimensions(w.root),b=dimensions(n.root);
 assert.ok(a.x>b.x&&b.y>a.y);
 for(const model of [w,n]){
  model.tick(.21,{beat:.51});const hand=model.root.children[1].children[1],angle=hand.rotation.z;
  assert.ok(Math.abs(angle)>.14);
  model.tick(3,{beat:.61,reduced:true});assert.ok(Math.abs(hand.rotation.z)<1e-8);
  model.setQuality('speed');assert.equal(model.root.children[1].children[2].visible,false);
  model.dispose();
 }
});
test('only the matching authoritative profile can replace cameo art; original motifs are still reusable',()=>{
 let base=0;
 const show=makeSpiritPerformance(T,key=>{base++;return {object:new T.Group(),clips:[]};});
 const c=new T.OrthographicCamera(-1,1,1,-1,.1,100);
 c.position.set(0,17,21);c.lookAt(0,0,0);c.updateMatrixWorld();
 const ctx={x:0,y:0,z:0,side:1,camera:c,eventId:1,tile:4};
 assert.ok(show.update('sun',.42,{...ctx,form:'wealth'}));assert.equal(show.root.userData.spiritForm,'copper-purse');assert.equal(base,0);
 assert.ok(show.update('fog',.64,{...ctx,form:'poor'}));assert.equal(show.root.userData.spiritForm,'patched-sail');assert.equal(base,0);
 assert.ok(show.update('sun',.41,{...ctx,form:'poor'}));assert.equal(show.root.userData.spiritForm,'');assert.equal(base,1);
 assert.ok(show.update('sun',.49,{...ctx,form:null}));assert.equal(show.root.userData.spiritForm,'');assert.equal(base,1);
 show.hide();assert.equal(show.root.userData.spiritForm,'');
 show.dispose();
 assert.deepEqual([cueLabel({key:'fortune',spiritForm:'wealth'}),cueLabel({key:'fog',spiritForm:'poor'}),cueLabel({key:'fortune'})],['财神附身','穷神附身','晴铃赐福']);
});
