import test from 'node:test';
import assert from 'node:assert/strict';
import {angelWaterPigments} from '../public/richman/next/angel-water-pigments.mjs';
import {createAngelScenery} from '../public/richman/next/angel-scenery.mjs';
import {islandBoard} from '../public/richman/next/island.mjs';
import * as T from '../public/sports/vendor/three.module.min.js';

test('sheltered sand and exposed reef break separately; no out-of-domain colors',()=>{
 const bay=angelWaterPigments(-7.1,9.1),beacon=angelWaterPigments(-7.35,-8.5),
 shelf=angelWaterPigments(-13.4,2.4),reef=angelWaterPigments(11.6,-6.8),
 sea=angelWaterPigments(-19,-16);
 assert.ok(Math.min(bay[0],shelf[0])>210);
 assert.ok(Math.min(beacon[1],reef[1])>222);
 assert.ok(Math.max(bay[1],shelf[1])<36);
 assert.ok(Math.max(beacon[0],reef[0])<40);
 assert.deepEqual(sea,[26,0]);
 for(let x=-22;x<=22;x+=.33)for(let z=-20;z<=20;z+=.31){
  const p=angelWaterPigments(x,z),q=angelWaterPigments(x+.02,z+.02);
  assert.ok(p.every(v=>Number.isInteger(v)&&v>=0&&v<=255));assert.ok(p.every((v,i)=>Math.abs(v-q[i])<=5));
 }
});
test('retain one plane and one packed atlas, and read real G/B on correct (not mirrored) shore',()=>{
 for(const lite of [false,true]){
  const group=createAngelScenery(T,islandBoard('free'),{lite});
  try{
   const mesh=group.children[1],atlas=mesh.material.uniforms.shore.value;
   const {width:n,height,data}=atlas.image;
   assert.equal(n,height);assert.equal(data.length,n*n*4);
   assert.equal(mesh.geometry.index.count,6);
   for(const [x,z] of [[-7.1,9.1],[-7.35,-8.5],[-13.4,2.4],[11.6,-6.8]]){
    const i=Math.floor((x+22)/44*n),j=Math.floor((z+20)/40*n);
    const [G,B]=angelWaterPigments(-22+(i+.5)*44/n,-20+(j+.5)*40/n),k=(i+j*n)*4;
    assert.deepEqual([data[k+1],data[k+2],data[k+3]],[G,B,255]);
   }
  }finally{group.userData.dispose();}
 }
});
