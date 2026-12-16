import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/sports/vendor/three.module.min.js';
import {boardFor} from '../public/richman/next/catalog.mjs';
import {angelBankSites,createAngelBankFront,ANGEL_BANK_SCALE} from '../public/richman/next/angel-bank-front.mjs';
import {ground} from '../public/richman/next/movement.mjs';
test('both Angel Island banks use one family on the original support; no hot-board or legacy substitutions',()=>{
 const g={mapId:'angel',mode:'free',edition:4,properties:{}},map=boardFor(g),coord=t=>[t.x*2.4-.7,t.y*3-.2];
 const bank=angelBankSites(g,map,coord,ground);
 assert.deepEqual(bank.map(s=>s.tile),[5,24]);
 for(const s of bank){
  assert.deepEqual(s.anchor,coord(map.tiles[s.tile]));assert.equal(s.y,ground(map.tiles[s.tile])+.27*.82);
  assert.ok(Math.hypot(s.x-s.anchor[0],s.z-s.anchor[1])<.56);
 }
 const hot={...g,mode:'brawl'},legacy={...g,mapId:'harbor'};
 assert.deepEqual(angelBankSites(hot,boardFor(hot),coord,ground),[]);
 assert.deepEqual(angelBankSites(legacy,boardFor(legacy),coord,ground),[]);
 assert.deepEqual(angelBankSites({...g,properties:{5:{owner:'someone'}}},map,coord,ground).map(s=>s.tile),[24]);
});
test('the visible coin, facade and render budget fit one instanced object; same tower footprint and no new passes per bank',()=>{
 const scene=new T.Scene(),front=createAngelBankFront(T,scene),g={mapId:'angel',mode:'free',edition:4,properties:{}},sites=angelBankSites(g,boardFor(g),t=>[t.x,t.y],ground);
 assert.equal(ANGEL_BANK_SCALE,.6642);
 assert.ok(!front.mesh.visible);
 front.update(sites);assert.equal(front.mesh.count,2);assert.equal(scene.children.length,1);
 const mm=new T.Matrix4();front.mesh.getMatrixAt(1,mm);
 const pt=new T.Vector3().setFromMatrixPosition(mm);assert.ok(pt.distanceTo(new T.Vector3(sites[1].x,sites[1].y,sites[1].z))<.00001);
 assert.ok(front.triangles<2260&&front.triangles>850);
 const {min,max}=front.mesh.geometry.boundingBox;
 assert.ok(min.x>=-.8901&&max.x<=.8901&&min.z>=-.581&&max.z<=.656&&min.y>=.020);
 assert.ok(max.y>1.70&&max.y<1.80);
 front.update([]);assert.equal(front.mesh.count,0);assert.equal(front.mesh.visible,false);
 front.dispose();assert.equal(scene.children.length,0);
});
