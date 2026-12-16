import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {staticIslandParts} from '../public/richman/next/angel-board-static-props.mjs';
function aggregate(entries){
 const box=new T.Box3();
 let tri=0;
 for(const {geometry,material,matrix} of entries){
  const v=geometry.getAttribute('position'),pts=new T.Vector3();
  for(let i=0;i<v.count;i++)box.expandByPoint(pts.fromBufferAttribute(v,i).applyMatrix4(matrix));
  tri+=(geometry.index?.count??v.count)/3;assert.ok(material.isMaterial);
 }
 return {tri,min:box.min.toArray(),max:box.max.toArray()};
}
// Preserve every face and its original winding, mapped normals and UVs by
// material, not merely an equal number of triangles within the same box.
function perMaterialTopology(entries){
 const mats=new Map(),point=new T.Vector3(),normal=new T.Vector3(),nt=new T.Matrix3();
 const f=n=>String(Math.fround(n+0));
 for(const {geometry:g,material,matrix} of entries){
  if(!mats.has(material.uuid))mats.set(material.uuid,new Map());
  const groups=mats.get(material.uuid),v=g.getAttribute('position'),ns=g.getAttribute('normal'),uv=g.getAttribute('uv');
  nt.getNormalMatrix(matrix);const count=g.index?.count??v.count;
  function source(i){
   i=g.index?.getX(i)??i;point.fromBufferAttribute(v,i).applyMatrix4(matrix);
   if(ns)normal.fromBufferAttribute(ns,i).applyNormalMatrix(nt);else normal.set(0,0,0);
   return {key:point.toArray().concat([uv?.getX(i)??0,uv?.getY(i)??0]).map(f).join(','),n:normal.toArray()};
  }
  for(let i=0;i<count;i+=3){
   const tri=[source(i),source(i+1),source(i+2)],options=[];
   for(let k=0;k<3;k++){const xy=[tri[k],tri[(k+1)%3],tri[(k+2)%3]];options.push({key:xy.map(p=>p.key).join('|'),norm:xy.flatMap(p=>p.n)});}
   options.sort((a,b)=>a.key.localeCompare(b.key));
   const {key,norm}=options[0];if(!groups.has(key))groups.set(key,[]);groups.get(key).push(norm);
  }
 }
 return mats;
}
function assertTopology(a,b,id){
 assert.equal(a.size,b.size,id+' topology materials');
 for(const [material,keys] of a){
  const expected=b.get(material);assert.equal(keys.size,expected?.size,id+' oriented position/UV triplets');
  for(const [key,list] of keys){
   const comparison=expected.get(key);assert.equal(list.length,comparison?.length,id+' triangle multiplicity');
   const available=[...comparison];
   for(const n of list){
    const i=available.findIndex(x=>x.every((q,k)=>Math.abs(q-n[k])<2e-7));
    assert.ok(i>=0,id+' normals outside Float32 transform tolerance');available.splice(i,1);
   }
  }
 }
}
test('original static geometry, vertex bounds, materials and triangle counts survive a batch across nested parents',async()=>{
 const list=['landmark-lighthouse','landmark-flowerbed','landmark-bridge','tile-start','build-news','prop-trap','tile-supply','prop-burst','prop-shield'];
 let summed=0,from=0;
 for(const id of list){
  const b=await readFile(new URL('../public/richman/next/models/'+id+'.glb',import.meta.url));
  const glb=await new GLTFLoader().parseAsync(Uint8Array.from(b).buffer,'');glb.scene.updateMatrixWorld(true);
  const asset={model:glb.scene,animations:glb.animations},base=[];
  glb.scene.traverse(o=>{if(o.isMesh&&!Array.isArray(o.material))base.push({geometry:o.geometry,material:o.material,matrix:o.matrixWorld});});
  const before=aggregate(base),after=staticIslandParts(T,asset),end=aggregate(after.entries);
  assert.equal(before.tri,end.tri,id);assert.equal(after.stats.input,base.length);
  for(const k of ['min','max'])assert.ok(before[k].every((v,i)=>Math.abs(v-end[k][i])<2e-6),id+' bounds');
  assert.deepEqual(new Set(after.entries.map(o=>o.material.uuid)),new Set(base.map(o=>o.material.uuid)));
  assert.equal(staticIslandParts(T,asset),after);
  assertTopology(perMaterialTopology(after.entries),perMaterialTopology(base),id);
  from+=base.length;summed+=after.stats.collapsed;
 }
 console.log('reference original opaque prop entries reduced:',from,'→',from-summed);
 assert.ok(summed>=12,summed);
});
test('animated and translucent meshes are kept as separate originals',()=>{
 const g=new T.Group(),mat=new T.MeshStandardMaterial({transparent:true,opacity:.5}),m=new T.Mesh(new T.BoxGeometry(),mat);
 g.add(m,m.clone());let s=staticIslandParts(T,{model:g,animations:[]});
 assert.equal(s.stats.collapsed,0);mat.transparent=false;mat.opacity=1;
 s=staticIslandParts(T,{model:g,animations:[new T.AnimationClip('Idle',1,[])]});
 assert.equal(s.stats.collapsed,0);assert.equal(s.entries[0].geometry,m.geometry);
});
