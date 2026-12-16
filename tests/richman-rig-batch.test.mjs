import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
const loader=new GLTFLoader();
const base=new URL('../public/richman/next/',import.meta.url);
const ids=['char-courier','char-fox','char-pilot','char-garden','spirit-sun','spirit-fog','spirit-sprout'];
function tri(node){let n=0;node.traverse(o=>{if(o.isMesh)n+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});return n;}
const nearly=(a,b)=>a.forEach((n,i)=>assert.ok(Math.abs(n-b[i])<.0001,n+' ≉ '+b[i]));
test('生产 GLB：刚性同材合批，动作目标、挂点、三角面与姿势范围保持',async()=>{
 let full=0,batched=0;
 for(const [i,id] of ids.entries()){
  const raw=await readFile(new URL((i<4?'angel-cast/':'models/')+id+'.glb',base));
  const {scene,animations}=await loader.parseAsync(Uint8Array.from(raw).buffer,'');
  const duplicate=scene.clone(true);const n=batchRigidModel(T,duplicate,animations);
  assert.ok(n.after<n.before,id);full+=n.before;batched+=n.after;assert.equal(tri(scene),tri(duplicate),id);
  const watched=new Set(['socket_ground','socket_head','socket_hand_L','socket_back','socket_attachment']);
  for(const a of animations)for(const tr of a.tracks)watched.add(T.PropertyBinding.parseTrackName(tr.name).nodeName);
  for(const a of animations){
   for(const o of [scene,duplicate]){
    const mixer=new T.AnimationMixer(o);
    mixer.clipAction(a).play();mixer.setTime(.43);o.updateMatrixWorld(true);
   }
   for(const name of watched){
    const x=scene.getObjectByName(name),y=duplicate.getObjectByName(name);
    if(x){assert.ok(y,id+' lost '+name);nearly(x.matrixWorld.elements,y.matrixWorld.elements);}
   }
   const p=new T.Box3().setFromObject(scene,true),q=new T.Box3().setFromObject(duplicate,true);
   nearly(p.min.toArray(),q.min.toArray());nearly(p.max.toArray(),q.max.toArray());
  }
 }
 assert.ok(batched/full<.7);
});
test('独立材质、半透明、动画目标和非叶子物件不参加合批',()=>{
 const root=new T.Group(),g=new T.BoxGeometry(),mat=new T.MeshStandardMaterial();
 g.clearGroups();
 const rows=Array.from({length:6},()=>new T.Mesh(g,mat));rows.forEach((r,i)=>r.name='mesh'+i);
 rows[2].material=mat.clone();rows[3].material=new T.MeshBasicMaterial({color:'#d3dafa',transparent:true,opacity:.5});
 rows[4].add(new T.Group());root.add(...rows);
 const animation=new T.AnimationClip('x',1,[new T.VectorKeyframeTrack('mesh5.position',[0,1],[0,0,0,0,1,0])]);
 assert.deepEqual(batchRigidModel(T,root,[animation]),{before:6,after:5,batches:1,mergedMeshes:2});
 for(const r of rows.slice(2))assert.equal(root.getObjectByName(r.name),r);
 assert.equal(root.getObjectByName('rig_batch_0').material,mat);
});
