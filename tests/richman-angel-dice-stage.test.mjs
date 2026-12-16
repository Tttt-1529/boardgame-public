import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../public/sports/vendor/three.module.min.js';
import {diceBeat, makeAngelDiceStage, DICE_NORMALS, DICE_LAND, DICE_READ, HALF_DIE, purchaseBeat} from '../public/richman/next/angel-dice-stage.mjs';
import {visualDice} from '../public/richman/next/angel-direction.mjs';
function camera(y=21,z=35,zoom=1){
 const c=new T.OrthographicCamera(-17.05,17.05,11.47,-11.47,.1,150);
 c.position.set(0,y,z);c.lookAt(0,0,0);c.zoom=zoom;c.updateProjectionMatrix();c.updateMatrixWorld();return c;
}
const samples=[[-12,0,1.25],[-8,11,0],[10,8,1.5],[12,-10,1.85],[0,0,0],[-12,-11,1.3],[12,13,0]];
const corners=Array.from({length:8},(_,i)=>new T.Vector3(...HALF_DIE.map((v,j)=>(i&(1<<j)?1:-1)*v)));
test('早期基线不同步：读数在 .72 出现但旧立方体还未锁定；新分镜先落地再给出数字',()=>{
 assert.equal(visualDice(.72,false).read,true);assert.ok(visualDice(.72,false).turn<1);
 assert.equal(diceBeat(.10).visible,false);assert.equal(diceBeat(.28).beat,'release');assert.ok(diceBeat(.35).air>1.7);
 assert.equal(diceBeat(DICE_LAND).turn,1);assert.equal(diceBeat(DICE_LAND).read,false);
 assert.equal(diceBeat(DICE_READ).read,true);assert.equal(diceBeat(0,true).read,true);
});
test('六种服务器点数在单、双、三骰和轻量动效中均有正确的上表面',()=>{
 const compute=makeAngelDiceStage(T),c=camera(),up=new T.Vector3(0,1,0);
 for(let v=1;v<=6;v++)for(let n=1;n<=3;n++)for(const phase of [.70,.72,.83,1])for(const reduced of [false,true]){
  const faces=Array.from({length:n},(_,i)=>(v+i-1)%6+1);
  const positions=compute({camera:c,x:0,z:0,y:1,phase,reduced,faces});
  assert.equal(positions.length,n);
  positions.forEach((p,i)=>{
   assert.equal(p.value,faces[i]);
   const normal=new T.Vector3(...DICE_NORMALS[p.value-1]).applyQuaternion(p.rotation);
   assert.ok(normal.distanceTo(up)<1e-7,normal.toArray());
  });
 }
});
test('新轨迹三骰摄像机方向不相交，山地支撑不穿模且有预留画面边界',()=>{
 // Old release lane center gap was .89*.53≈.47 units, below ~.9 body width.
 assert.ok(.89*.53<.89);
 const compute=makeAngelDiceStage(T);
 for(const [h,pitch] of [[21,35],[16,28],[30,30]])for(const zoom of [1,1.19])for(const [x,z,y] of samples){
  const c=camera(h,pitch,zoom);
  const actor=new T.Vector3(x,y,z).project(c).x,sx=Math.abs(new T.Vector3(x+1,y,z).project(c).x-actor);
  for(let step=0;step<=20;step++){
   const phase=step/20;
   let last=-Infinity;
   for(const a of compute({camera:c,x,y,z,faces:[6,1,4],phase,reduced:false,support:()=>2.25})){
    const box=corners.map(p=>p.clone().multiplyScalar(a.scale).applyQuaternion(a.rotation).add(new T.Vector3(a.x,a.y,a.z)));
    assert.ok(Math.min(...box.map(v=>v.y))>=2.25+.275);
    const p=box.map(v=>v.project(c));
    const left=Math.min(...p.map(v=>v.x)),right=Math.max(...p.map(v=>v.x));
    assert.ok(left>last+.013, 'visible dice screen separation '+(left-last));
    assert.ok(left>-.967&&right<.967, [x,z,phase,left,right]);
    assert.ok(right<actor-.86*sx||left>actor+.86*sx,'dice preserve central pawn silhouette');
    assert.ok(Math.min(...p.map(v=>v.y))>-.94&&Math.max(...p.map(v=>v.y))<.96,[x,z,phase]);
    last=right;
   }
  }
 }
});
test('产权契据在提示后锤印，环和契据按先后淡出；轻量保持静态环',()=>{
 const a=purchaseBeat(.10),b=purchaseBeat(.38),c=purchaseBeat(.97);
 assert.ok(a.prime>0&&a.seal===0);
 assert.ok(b.seal>.6&&b.deed>.7&&b.ring>.3);
 assert.equal(c.deed,0);assert.equal(c.ring,0);
 assert.deepEqual(purchaseBeat(.4,true),{prime:0,seal:0,tail:0,deed:0,ring:1});
});
