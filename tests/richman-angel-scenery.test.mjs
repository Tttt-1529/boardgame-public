import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as T from '../public/sports/vendor/three.module.min.js';
import {islandBoard} from '../public/richman/next/island.mjs';
import {createAngelScenery} from '../public/richman/next/angel-scenery.mjs';

const digest=x=>createHash('sha256').update(Buffer.from(x.buffer,x.byteOffset,x.byteLength)).digest('hex');
const modes=[
 ['free',false,'d8eb52471606','e6500ea63d7e','5c2e48ea3b44','adc35aa99f48',55896],
 ['brawl',false,'d47602d223a2','02956a13fd5d','af7582afe7f9','adc35aa99f48',53576],
 ['free',true,'0417cf05e699','dd109dfcac1f','d360c0243c25','bb7889672964',26438],
 ['brawl',true,'e2c52c03d19d','dd109dfcac1f','79f4d824dfae','bb7889672964',26358]
];
for(const [mode,lite,p,c,n,atlas,triangles] of modes)
 test(`Coastal revision keeps exact terrain and uses 10 scenery batches: ${mode} lite=${lite}`,()=>{
  const a=createAngelScenery(T,islandBoard(mode),{lite}),b=createAngelScenery(T,islandBoard(mode),{lite});
  try{
   assert.equal(a.userData.assetStats.drawCalls,10);assert.equal(b.userData.assetStats.terrainCached,true);
   const x=a.children[0].geometry.attributes,y=b.children[0].geometry.attributes;
   for(const [name,hash] of [['position',p],['color',c],['normal',n]]){
    assert.ok(digest(x[name].array).startsWith(hash));assert.equal(x[name].array,y[name].array);
   }
   const w=a.children[1].material.uniforms, w2=b.children[1].material.uniforms;
   const atlasRGB=w.shore.value.image.data, signed=atlasRGB.slice();
   for(let i=0;i<signed.length;i+=4)signed[i+1]=signed[i+2]=0;
   assert.ok(digest(signed).startsWith(atlas)); // previous distance and alpha byte identical
   assert.equal(w.shore.value.image.width,lite?144:256);
   assert.equal(atlasRGB.length,(lite?144:256)**2*4);
   assert.ok(atlasRGB.some((v,k)=>k%4===1&&v>200));
   assert.ok(atlasRGB.some((v,k)=>k%4===2&&v>200));
   assert.equal(atlasRGB,w2.shore.value.image.data);
   assert.notEqual(a.children[0].geometry,b.children[0].geometry);
   assert.notEqual(w.shore.value,w2.shore.value);
   const drawn=a.children.reduce((sum,m)=>sum+(m.geometry.index?.count??m.geometry.attributes.position.count)*(m.isInstancedMesh?m.count:1)/3,0);
   assert.equal(drawn,triangles);
   a.userData.update(10);a.userData.update(13);assert.equal(w.time.value,lite?0:3);
   a.userData.update(15,true);assert.equal(w.time.value,0);
  }finally{a.userData.dispose();b.userData.dispose();}
 });
