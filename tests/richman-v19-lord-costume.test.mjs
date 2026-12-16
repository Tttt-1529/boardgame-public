import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {LORDS} from '../public/richman/next/expedition-rules.mjs';
import {createGame} from '../public/richman/next/engine.mjs';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
import {applyAngelSeatCostume} from '../public/richman/next/angel-seat-costume.mjs';
import {applyAngelLordCostume,ANGEL_LORD_MOTIFS} from '../public/richman/next/angel-lord-costume.mjs';
const loader=new GLTFLoader(),path=new URL('../public/richman/next/angel-cast/',import.meta.url);
const ids=['courier','fox','pilot','garden'];
const models=['doctor','kraken','bear','moon'];
const find=(o,f)=>{let hit;o.traverse(n=>{if(!hit&&f(n))hit=n;});return hit;};

test('四个权威具名天使岛领主使用不同实体轮廓和非颜色徽记；即使轻量仍可识别',async()=>{
 const unique=new Set();
 for(const [i,id] of models.entries()){
  const game=createGame({seats:[{id:'a',name:'A'},{id:'b',name:'B'}],mapId:'angel',mode:'challenge',settings:{lord:id}});
  const seeded=game.players.find(x=>x.id==='lord');assert.equal(seeded.boss,id);
  assert.equal(seeded.avatar,4+i);assert.equal(seeded.color,'#B5E572');assert.equal(seeded.team,9);assert.match(seeded.name,new RegExp(LORDS[id].name));
  const raw=await readFile(new URL('char-'+ids[i]+'.glb',path)),{scene,animations}=await loader.parseAsync(Uint8Array.from(raw).buffer,'');
  batchRigidModel(T,scene,animations);
  const clone=scene.clone(true);const jacket=applyAngelSeatCostume(T,clone,{avatar:i,color:seeded.color,seatIndex:0});
  const existing=clone.getObjectByName('angel_seat_wearable'),jacketColor=find(existing,n=>n.material?.color?.getHexString()==='b5e572').material;
  const originalRoot=clone.getObjectByName('socket_ground'),before=new T.Box3().setFromObject(clone,true);
  const appearance=applyAngelLordCostume(T,clone,{boss:seeded.boss,color:seeded.color});
  const body=clone.getObjectByName('angel-lord-costume');
  assert.match(body.parent.name,/^pivot_performance/);assert.equal(body.userData.lordBadge,ANGEL_LORD_MOTIFS[id].badge);
  unique.add(body.userData.lordBadge);
  assert.ok(appearance.drawBatches>=5&&appearance.drawBatches<=18,[id,appearance.drawBatches]);
  assert.notEqual(find(body,n=>n.material?.color?.getHexString()==='b5e572').material,jacketColor);
  assert.ok(find(body,n=>n.material?.isMeshBasicMaterial&&n.material.toneMapped===false));
  assert.equal(clone.getObjectByName('socket_ground'),originalRoot);
  const end=new T.Box3().setFromObject(clone,true);
  if(id!=='bear')assert.ok(end.getSize(new T.Vector3()).x>before.getSize(new T.Vector3()).x+.06,id);
  else assert.ok(find(clone.getObjectByName('angel-lord-headwear'),n=>n.isMesh));
  assert.equal(scene.getObjectByName('angel-lord-costume'),undefined);
  assert.equal(applyAngelLordCostume(T,clone,{boss:id}),null);
  const prop=find(body,n=>/^lord-(doctor-dial|kraken-back-tidewheel|bear-regulator|moonbook-arc)$/.test(n.name));
  appearance.update({phase:.53,active:true});assert.ok(Math.abs(prop.rotation.z)>.1,id);
  appearance.update({phase:.53,active:true,reduced:true});assert.equal(Math.abs(prop.rotation.z),0);
  assert.equal(body.visible,true);assert.equal(appearance.id,id);
  appearance.dispose();appearance.dispose();assert.equal(clone.getObjectByName('angel-lord-costume'),undefined);
  assert.equal(clone.getObjectByName('angel_seat_wearable'),existing);
  assert.equal(find(existing,n=>n.material?.color?.getHexString()==='b5e572').material,jacketColor);
  jacket();
 }
 assert.equal(unique.size,4);
});
test('未知、旧规则或缺少挂点的模型不会伪装成现有领主',()=>{
 const r=new T.Group();
 assert.equal(applyAngelLordCostume(T,r,{boss:'doctor'}),null);
 assert.equal(applyAngelLordCostume(T,r,{boss:'harbor'}),null);
 assert.equal(applyAngelLordCostume(T,r,{boss:'unknown'}),null);
});
