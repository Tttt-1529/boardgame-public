import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {SPIRIT_MOTIFS,spiritBeat,makeSpiritPerformance} from '../public/richman/next/angel-spirit-performance.mjs';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
import {angelEffects} from '../public/richman/next/angel-fx.mjs';

const loader=new GLTFLoader(),cast={};
for(const kind of Object.keys(SPIRIT_MOTIFS)){
 const model=await readFile(new URL('../public/richman/next/models/spirit-'+kind+'.glb',import.meta.url));
 cast['spirit-'+kind]=await loader.parseAsync(Uint8Array.from(model).buffer,'');
 batchRigidModel(T,cast['spirit-'+kind].scene,cast['spirit-'+kind].animations);
}
const acquire=key=>({object:cast[key].scene.clone(true),clips:cast[key].animations});
const camera=new T.OrthographicCamera(-16,16,11,-11,.1,90);camera.position.set(0,15,35);camera.lookAt(0,0,0);camera.updateMatrixWorld();
test('3 种形体有不同预备、触发和离场，使用真实 GLB、有辨识物件且不占棋子正中',()=>{
 const show=makeSpiritPerformance(T,acquire),anticipate=new Set(),release=new Set();
 for(const k of Object.keys(SPIRIT_MOTIFS)){
  anticipate.add(spiritBeat(k,.18).stage);release.add(spiritBeat(k,.53).stage);
  assert.equal(show.update(k,.53,{x:4,y:1.25,z:3,side:-1,camera}),true);
  assert.equal(show.root.userData.spiritKind,k);
  const p=show.root.children.find(o=>o.name===SPIRIT_MOTIFS[k]);assert.ok(p.visible);
  assert.ok(p.position.x<2.4&&p.position.y>1.55);
  const prop=p.getObjectByName('spirit_motif_prop');
  assert.ok(prop.visible&&prop.children.length>=4);
  const f=p.getObjectByName('sculpted_spirit_expression');
  assert.match(f.parent.name,k==='sun'?/^pivot_sun_relief/:/^pivot_spirit[._]?\d*$/);
  if(k==='fog')assert.equal(p.getObjectByName('lantern_reveal_hinge'),undefined,'fused ribs stay on their pivot');
  assert.ok(!cast['spirit-'+k].scene.getObjectByName('sculpted_spirit_expression'));
  assert.equal(show.root.children.filter(n=>n.visible).length,1);
 }
 assert.equal(anticipate.size,3);assert.equal(release.size,3);
 assert.equal(show.update('sun',1,{x:0,y:0,z:0,side:1,camera}),false);
 show.dispose();assert.equal(show.root.children.length,0);
});
test('真实步行动静经过正好一次角色演出，中途停帧期限不延长，轻量仍保留静态反馈',()=>{
 const scene=new T.Scene(),draw=angelEffects(T,scene,acquire),map={tiles:[{id:0,x:2,z:2,elevation:.3}]},g={players:[{id:'a',position:0}]};
 const coord=t=>[t.x,t.z];const state=()=>scene.getObjectByName('Angel Island | spirit performance');
 const cue={key:'fog',spirit:'fog',id:'walk-11-0',tile:0,actor:'a',phase:.1};
 draw([cue],g,map,coord,false,camera,1000);assert.equal(state().visible,true);
 draw([{...cue,phase:.85}],g,map,coord,false,camera,1230);assert.equal(state().visible,true);
 draw([],g,map,coord,false,camera,1780);assert.equal(state().visible,false);
 draw.reset();
 draw([cue],g,map,coord,true,camera,1800);assert.equal(state().visible,false);
 const stage=scene.getObjectByName('Angel Island | turn show');
 assert.ok(stage.children.some(o=>o.visible&&o.geometry?.type==='RingGeometry'));
 draw.dispose();assert.equal(scene.children.length,0);
});
