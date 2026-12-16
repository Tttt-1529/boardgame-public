import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/sports/vendor/three.module.min.js';
import {angelEstateTier,createAngelEstateSystem} from '../public/richman/next/angel-houses.mjs';
import {SEAT_LOOK} from '../public/richman/next/ownership.mjs';
const colors=SEAT_LOOK.slice(0,4).map(x=>x.color);
function entries(n,kind='house'){return colors.map((color,i)=>({level:n,building:kind,color,x:i*3,z:0,scale:1,region:i%3}));}
function rows(layer,batch){
 const b=layer.getObjectByName(batch),matrix=new T.Matrix4(),c=new T.Color(),p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion();
 return Array.from({length:b?.count??0},(_,i)=>{b.getMatrixAt(i,matrix);matrix.decompose(p,q,s);return {p:p.clone(),s:s.clone(),hex:b.instanceColor?(b.getColorAt(i,c),c.getHexString()):null};});
}
const close=(a,b)=>Math.abs(a-b)<.001;
test('each house façade and its reverse physically contain the level number of window stories and lintel marks',()=>{
 const estate=createAngelEstateSystem(T);
 for(const purpose of ['house','mall','bookstore','hotel','energy'])for(let lvl=1;lvl<=4;lvl++){
  const tier=angelEstateTier(lvl);
  assert.equal(tier.stories,lvl);
  const layer=estate.build(entries(lvl,purpose).slice(0,1));
  for(const side of [-1,1]){
   const front=z=>Math.sign(z+.33)===side;
   const mark=rows(layer,'box:plaster').filter(x=>close(x.s.x,.034)&&close(x.s.y,.057)&&front(x.p.z));
   const panes=rows(layer,'box:window').filter(x=>front(x.p.z));
   assert.equal(mark.length,lvl);
   assert.equal(panes.length,lvl*2);
   assert.equal(new Set(panes.map(x=>x.p.y.toFixed(3))).size,lvl);
  }
  layer.userData.dispose();
 }
 assert.deepEqual([1,2,3,4].map(n=>angelEstateTier(n).eave),[.048,.064,.081,.1]);
 assert.equal(angelEstateTier(100).stories,4);assert.equal(angelEstateTier(NaN).stories,0);
 estate.dispose();
});
test('ownership cubes remain exact untone-mapped seat sRGB, roof uses the same authored hex',()=>{
 const estate=createAngelEstateSystem(T);
 for(const level of [0,1,2,3,4]){
  const layer=estate.build(entries(level));
  const badges=layer.getObjectByName('box:plaque');
  assert.equal(badges.material.toneMapped,false);
  const b=rows(layer,'box:plaque'),r=rows(layer,'gable:owner');
  colors.forEach((color,i)=>{
   const authored=color.slice(1).toLowerCase(),own=b.filter(x=>Math.abs(x.p.x-i*3)<.8);
   assert.equal(own.length,level?5:3); assert.ok(own.every(v=>v.hex===authored));
   if(level)assert.ok(r.some(x=>Math.abs(x.p.x-i*3)<.1&&x.hex===authored));
  });
  assert.ok(!layer.children.some(n=>n.isLight));
  layer.userData.dispose();
 }
 estate.dispose();
});
test('coverage of the full mixed district remains one instanced draw per material/shape and stays compact',()=>{
 const estate=createAngelEstateSystem(T),layer=estate.build(Array.from({length:40},(_,i)=>({
  x:(i%8)*2,z:Math.floor(i/8)*2,scale:.82,level:i%5,region:i%3,color:colors[i%4],
  building:['house','park','mall','bookstore','hotel','energy'][i%6]
 })));
 assert.ok(layer.userData.batchCount<=13);
 assert.ok(layer.children.every(n=>n.isInstancedMesh));
 assert.ok(layer.children.reduce((n,instance)=>n+instance.count,0)<1800);
 layer.userData.dispose();estate.dispose();
});
