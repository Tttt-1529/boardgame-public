import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {duplicate} from '../public/richman/next/model-pack.mjs';
import {applyAngelSeatCostume} from '../public/richman/next/angel-seat-costume.mjs';
import {createAngelCastFinish} from '../public/richman/next/angel-cast-finish.mjs';

const roleCounts={
 'char-courier':{cloth:4,leather:3},
 'char-fox':{cloth:4,paint:1},
 'char-pilot':{cloth:2,paint:4,metal:2,rubber:4},
 'char-garden':{cloth:5,leather:2}
};
async function fixture(role){
 const bytes=await readFile(new URL('../public/richman/next/angel-cast/'+role+'.glb',import.meta.url));
 const gltf=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
 const pack={models:new Map([[role,{model:gltf.scene,animations:gltf.animations}]])};
 return [duplicate(pack,role),duplicate(pack,role)];
}
function snapshot(root){
 const entries=[];root.traverse(node=>{if(node.isMesh)entries.push([node,node.material]);});return entries;
}
for(const [role,expected] of Object.entries(roleCounts))test(role+': authored finish works after production clone/batch; protected slots and colors unchanged',async()=>{
 const [{object},second]=await fixture(role);
 const dropSeat=applyAngelSeatCostume(T,object,{avatar:2,color:'#56C9FF',seatIndex:0});
 const original=snapshot(object),other=snapshot(second.object);
 const h=createAngelCastFinish(T,object,role);
 assert.deepEqual(h.stats,expected);
 assert.equal(h.count,Object.values(expected).reduce((sum,n)=>sum+n,0));
 const changed=original.filter(([n,mat])=>n.material!==mat);
 assert.equal(changed.length,h.count);
 for(const [n,mat] of changed){
  assert.deepEqual(n.material.color.toArray(),mat.color.toArray());
  assert.equal(n.material.map,mat.map);
  assert.doesNotMatch(n.userData.name??n.name,/mouth|tooth|eye|skin|shade drop|face|pupil|small nose|tiny rolled nose|seat_mark/);
 }
 assert.ok(original.some(([n])=>n.parent?.name?.startsWith('seat_mark')));
 for(const [n,m] of other)assert.equal(n.material,m);
 const threads=new Set(changed.map(([n])=>n.material.bumpMap).filter(Boolean));
 assert.equal(threads.size,1);
 const [thread]=threads;assert.ok(thread.isDataTexture);assert.equal(thread.source.data.width,32);
 const {data}=thread.source.data,at=(x,y)=>data[4*(y*32+x)];
 assert.ok(Math.abs(at(0,0)-at(4,0))>Math.abs(at(0,0)-at(0,4)));
 const released=[];
 thread.addEventListener('dispose',()=>released.push('texture'));
 const finishMaterials=[...new Set(changed.map(([n])=>n.material))];
 finishMaterials.forEach(m=>m.addEventListener('dispose',()=>released.push(m.uuid)));
 const releaseShared=[];changed.forEach(([,mat])=>mat.addEventListener('dispose',()=>releaseShared.push(mat.uuid)));
 h.dispose();h.dispose();
 assert.equal(released.length,finishMaterials.length+1);assert.deepEqual(releaseShared,[]);
 for(const [n,m] of original)assert.equal(n.material,m);
 dropSeat();
});

test('speed retains cloth/metal/paint separation without a texture; unknown asset/slot stays unchanged',async()=>{
 const [{object}]=await fixture('char-pilot'),before=snapshot(object);
 const handle=createAngelCastFinish(T,object,'char-pilot',{quality:'speed'});
 assert.deepEqual(handle.stats,roleCounts['char-pilot']);
 const byName=name=>before.find(([n])=>n.userData.name===name)[0].material;
 const sleeve=byName('fitted sleeve.004'),metal=byName('wheel pod deck'),paint=byName('lift trolley arc nose');
 assert.equal(sleeve.bumpMap,null);assert.ok(sleeve.roughness-paint.roughness>.4);
 assert.ok(metal.metalness-paint.metalness>.3);
 handle.setQuality('sharp');const thread=sleeve.bumpMap;assert.ok(thread?.isDataTexture);
 handle.setQuality('speed');assert.equal(sleeve.bumpMap,null);
 handle.setQuality('standard');assert.equal(sleeve.bumpMap,thread);
 handle.dispose();
 const unknown=createAngelCastFinish(T,object,'old-art');assert.equal(unknown.count,0);unknown.dispose();
 const pretend=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());pretend.userData.name='lift trolley arc nose';
 object.add(pretend);const matched=createAngelCastFinish(T,object,'char-pilot');assert.equal(matched.count,12);
 matched.dispose();pretend.geometry.dispose();pretend.material.dispose();
});
