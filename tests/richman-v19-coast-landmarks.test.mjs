import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/sports/vendor/three.module.min.js';
import {ANGEL_COAST_LANDMARKS,ANGEL_COAST_PALETTE,landmarkParts} from '../public/richman/next/angel-coast-landmarks.mjs';
import {createAngelScenery,inspectAngelCoastGround} from '../public/richman/next/angel-scenery.mjs';
import {islandBoard} from '../public/richman/next/island.mjs';
test('two silhouette identities and copper/glaze outside all match-mark colors; lightweight keeps the main shapes',()=>{
 const [lamp,bell]=ANGEL_COAST_LANDMARKS;
 assert.deepEqual([lamp.name,lamp.profile,bell.name,bell.profile],['风塔信标','lamp','珊瑚岬潮钟','bell']);
 assert.ok(lamp.top>bell.top);
 assert.notEqual(lamp.parts.find(x=>x.shape==='cone').color,bell.parts.find(x=>x.shape==='cone').color);
 for(const q of ANGEL_COAST_LANDMARKS){
  const lite=landmarkParts(q,true),full=landmarkParts(q);
  assert.ok(full.length>lite.length&&lite.length>=20);
  assert.ok(lite.some(x=>x.shape==='cone')&&lite.some(x=>x.color==='beaconGold'));
  assert.ok(full.every(x=>[x.x,x.y,x.z,x.yaw,x.roll,x.pitch].every(Number.isFinite)&&[x.w,x.t,x.d].every(n=>Number.isFinite(n)&&n>0)));
 }
 for(const c of Object.values(ANGEL_COAST_PALETTE))assert.ok(!new Set(['#56C9FF','#FF7769','#FFD374','#62D9A4']).has(c));
});
test('classic and brawl: both actual terrain footings dry, clear of center lines, and kept in 10 existing local draw batches',()=>{
 const footprints=ANGEL_COAST_LANDMARKS.flatMap(q=>[[-.74,0],[.74,0],[0,.77],[0,-.66],[-.63,.58],[.63,.58],[0,0]].map(([x,z])=>[q.x+x*q.size,q.z+z*q.size]));
 for(const mode of ['free','brawl']){
  const map=islandBoard(mode),snapshot=JSON.stringify(map);
  assert.ok(inspectAngelCoastGround(map,footprints).every(p=>p.clear>=1.1&&p.shore<-.81));
  const oldEast=inspectAngelCoastGround(map,[[11.14,4.69]])[0];
  assert.ok(oldEast.clear<.65&&oldEast.shore>-.05,'old decor was rejected by real edge/terrain guards');
  for(const lite of [true,false]){
   const layer=createAngelScenery(T,map,{lite}),sc=layer.userData;
   try{
    assert.deepEqual(sc.coastLandmarks.map(x=>x.id),ANGEL_COAST_LANDMARKS.map(x=>x.id));
    assert.equal(sc.assetStats.drawCalls,10);
    const bed=sc.coastLandmarks;
    sc.update(0,true);sc.update(100,false,'speed');assert.equal(sc.coastLandmarks,bed);
   }finally{sc.dispose();}
  }
  assert.equal(JSON.stringify(map),snapshot);
 }
});
