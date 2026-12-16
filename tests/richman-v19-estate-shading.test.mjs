import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/sports/vendor/three.module.min.js';
import {createAngelEstateShading,describeAngelEstateShade} from '../public/richman/next/angel-estate-shading.mjs';
import {createAngelEstateSystem} from '../public/richman/next/angel-houses.mjs';
const entry={level:4,color:'#56C9FF',building:'house',x:2,y:.18,z:4,scale:.89};
test('pressure stays on the tabletop and facade patches are symmetric; preserves trays, parks and owner badge clearance',()=>{
 for(const tileType of ['property','large'])for(let level=1;level<=4;level++){
  const e={...entry,level,tileType},rows=describeAngelEstateShade(e),top=rows[0];
  assert.equal(rows.length,2*level+3);
  const half=(tileType==='large'?1.37:1.2)*.89/2;
  assert.ok(top.position[2]-top.size[1]/2>e.z-half);
  assert.ok(top.position[2]+top.size[1]/2<e.z+half);
  assert.ok(top.position[1]>e.y+.13*.89&&top.position[1]<e.y+.14*.89);
  for(let i=1;i<rows.length/2;i++){
   const a=rows[i],b=rows[i+(rows.length-1)/2];
   assert.equal(a.kind,b.kind);assert.equal(a.position[1],b.position[1]);
   assert.equal(a.ry,Math.PI);assert.equal(b.ry,0);
   assert.ok(Math.abs(a.position[2]+b.position[2]-2*(e.z-.33*.89))<1e-8);
  }
 }
 assert.deepEqual(describeAngelEstateShade({...entry,level:0}),[]);
 assert.deepEqual(describeAngelEstateShade({...entry,building:'park'}).map(v=>v.kind),['table']);
});
test('forty mixed estates add one draw, no light/caster, and no speed-mode instances',()=>{
 const engine=createAngelEstateShading(T),estates=Array.from({length:40},(_,i)=>({...entry,level:i%5}));
 const result=engine.build(estates,{quality:'standard'}),speed=engine.build(estates,{quality:'speed'});
 assert.equal(result.userData.batchCount,1);
 assert.equal(result.userData.shadeCount,256);
 assert.equal(result.userData.shadeTriangles,4608);
 assert.equal(result.children[0].geometry.index.count,54);
 assert.equal(result.children[0].geometry.getAttribute('color').itemSize,4);
 assert.equal(result.children[0].castShadow,false);
 assert.equal(result.children[0].material.depthWrite,false);
 assert.equal(speed.userData.batchCount,0);assert.equal(speed.children.length,0);
 result.userData.dispose();speed.userData.dispose();engine.dispose();
});
test('composed scene leaves the original house and untone-mapped exact ownership unchanged',()=>{
 const house=createAngelEstateSystem(T),shade=createAngelEstateShading(T);
 const scene=new T.Scene(),parcel=house.build([entry]),shadow=shade.build([entry]);scene.add(parcel,shadow);
 const badge=parcel.getObjectByName('box:plaque'),c=new T.Color();
 for(let i=0;i<badge.count;i++){badge.getColorAt(i,c);assert.equal(c.getHexString(),'56c9ff');}
 assert.equal(badge.material.toneMapped,false);assert.equal(scene.children.length,2);
 shadow.userData.dispose();shade.dispose();parcel.userData.dispose();house.dispose();
});
