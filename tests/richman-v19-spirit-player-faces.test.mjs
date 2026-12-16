import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/sports/vendor/three.module.min.js';
import {GLTFLoader} from '../public/magical-athlete/presentation-v49/GLTFLoader.js';
import {buildExpressiveRig,expressiveFace} from '../public/richman/next/angel-expressive-rig.mjs';
import {batchRigidModel} from '../public/richman/next/rig-static-batch.mjs';
import {applyAngelFaceSculpt} from '../public/richman/next/angel-face-sculpt.mjs';
import {angelSpiritPlayerFace,SPIRIT_FACE_STYLES} from '../public/richman/next/angel-spirit-player-faces.mjs';

const action=(avatar,phase,spirit='sun')=>({id:'self',avatar,motion:{kind:'walk'},effect:{phase,key:spirit==='fog'?'fog':spirit==='sprout'?'sprout':'fortune',spirit,actor:'self'},bearing:.64});
test('只有同一遭遇的目标棋子有额外表情；普通卡、其他棋子、轻量和端点返回原对象',()=>{
 const args=action(1,.47),base=Object.freeze(expressiveFace(args));
 for(const a of [{...args,reduced:true},{...args,id:'other'},{...args,effect:{...args.effect,target:'other'}},{...args,effect:{...args.effect,spirit:undefined}},{...args,effect:{...args.effect,phase:0}},{...args,effect:{...args.effect,phase:1}}])
  assert.equal(angelSpiritPlayerFace(base,a),base);
 const r=angelSpiritPlayerFace(base,args);
 assert.notEqual(r,base);assert.ok(r.wink>base.wink);assert.equal(r.spiritFace,SPIRIT_FACE_STYLES[1]);
});

test('晴铃同事件的四个可辨别行为与不同情绪边界，所有相位连续安全',()=>{
 const s=(a,p,k)=>{const t=action(a,p,k);return angelSpiritPlayerFace(expressiveFace(t),t);};
 assert.ok(s(0,.47).lid<.30&&s(0,.47).nod>.16);
 assert.ok(s(1,.148).lid<.45&&s(1,.535).wink>1);assert.ok(s(1,.54).mouthY>s(3,.54).mouthY+.25);
 assert.ok(s(2,.408).visorPulse>.67&&s(2,.561).visorPulse>.71&&s(2,.495).visorPulse<.41);
 assert.ok(s(3,.52).yaw>s(0,.52).yaw+.20&&s(3,.59).lid>.57);
 assert.ok(s(0,.47,'fog').lid>s(0,.47,'sun').lid);
 for(let i=0;i<4;i++)for(const kind of ['sun','sprout','fog']){
  let prior=s(i,0,kind);
  for(let j=1;j<=200;j++){
   const cur=s(i,j/200,kind);
   for(const key of ['yaw','nod','tilt','gaze','lid','wink','brow','mouthX','mouthY']){
    assert.ok(Number.isFinite(cur[key]));assert.ok(Math.abs(cur[key]-prior[key])<.17,[i,kind,key,j]);
   }
   prior=cur;
  }
 }
});

test('生产真实合批 GLB：雕塑、绑定后同一晴铃相位产生不同头/眼/嘴变换；旧模型安全旁路',async()=>{
 const l=new GLTFLoader(),headStates=[],types=['courier','fox','pilot','garden'];
 const root=new URL('../public/richman/next/',import.meta.url);
 for(const [i,slug] of types.entries()){
  const b=await readFile(new URL('angel-cast/char-'+slug+'.glb',root));
  const {scene,animations}=await l.parseAsync(Uint8Array.from(b).buffer,'');batchRigidModel(T,scene,animations);
  const look=applyAngelFaceSculpt(T,scene,{avatar:i});assert.ok(look.applied);
  const rig=buildExpressiveRig(T,scene), mixer=new T.AnimationMixer(scene);
  assert.ok(rig);mixer.clipAction(animations.find(a=>a.name==='Idle')).play();mixer.setTime(.23);
  const a=action(i,.56),base=expressiveFace(a),state=angelSpiritPlayerFace(base,a);
  rig.apply(base);const old=look.mouth.getWorldScale(new T.Vector3());
  const heads=[];scene.traverse(o=>{if(/^pivot_head[._]?\d*$/.test(o.name))heads.push(o);});
  const q=heads[0].getWorldQuaternion(new T.Quaternion());
  rig.apply(state);const now=look.mouth.getWorldScale(new T.Vector3());
  const turn=heads[0].getWorldQuaternion(new T.Quaternion());
  assert.ok(old.distanceTo(now)>.02,slug);
  assert.ok(q.angleTo(turn)>.035,slug);
  headStates.push(state.spiritFace);
  look.dispose();
 }
 assert.equal(new Set(headStates).size,4);
 const raw=await readFile(new URL('models/char-courier.glb',root));
 const old=await l.parseAsync(Uint8Array.from(raw).buffer,'');
 assert.equal(buildExpressiveRig(T,old.scene),null);
});
