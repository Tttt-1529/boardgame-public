import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/sports/vendor/three.module.min.js';
import {angelBarrierArrival,sampleAngelBarrierSet,createAngelBarrierStage} from '../public/richman/next/angel-barrier-stage.mjs';
import {cues,cueLabel} from '../public/richman/next/effect-style.mjs';
const entry={key:'trap',tile:12,step:2};
const m={kind:'walk',actor:'coast1',serial:21,path:[11,12],start:1000,end:1665,cadence:260,stepsFX:[entry]};
const base={mapId:'angel',phase:'playing',obstacles:{},motion:m};
test('a road marker persists until the real second footfall and cannot resurrect on another route',()=>{
 assert.equal(angelBarrierArrival(m,entry),1520);
 assert.deepEqual(sampleAngelBarrierSet(base,1450),[{tile:12,stage:'approach',pose:1,step:2,at:1520}]);
 assert.equal(sampleAngelBarrierSet(base,1520)[0].stage,'yield');
 assert.ok(Math.abs(sampleAngelBarrierSet(base,1590)[0].pose-.485)<.025);
 assert.deepEqual(sampleAngelBarrierSet(base,1658),[]);
 assert.deepEqual(sampleAngelBarrierSet(base,1665),[]);
 assert.deepEqual(sampleAngelBarrierSet({...base,motion:{...m,path:[12,11]}},1600),[]);
 assert.deepEqual(sampleAngelBarrierSet({...base,motion:{...m,stepsFX:[{...entry,key:'trap-hit'}]}},1460),[]);
 assert.deepEqual(sampleAngelBarrierSet({...base,motion:null},1460),[]);
 assert.deepEqual(sampleAngelBarrierSet({...base,mapId:'harbor'},1460),[]);
 assert.deepEqual(sampleAngelBarrierSet(base,1470,{reduced:true}),[]);
 assert.deepEqual(sampleAngelBarrierSet(base,1470,{quality:'speed'}),[]);
 assert.ok(!cues(base,1519).length);
 assert.equal(cueLabel(cues(base,1520)[0]),'在路障前停止');
 assert.ok(!cues(base,1701).length);
});
test('only the actual owner’s authorized card unfolds the real prop; other obstacles keep their own cues',()=>{
 const a={...base,obstacles:{12:{owner:'coast0',kind:'barrier'},9:{owner:'coast1',kind:'mine'},7:{owner:'coast1'}},
  motion:{kind:'effect',serial:22,actor:'coast0',card:'barrier',fx:{key:'trap',tile:12},start:2000,end:2960}};
 assert.deepEqual(sampleAngelBarrierSet(a,2070).map(x=>[x.tile,x.stage]),[[12,'raise']]);
 assert.equal(cueLabel(cues(a,2070)[0]),'路障已放置');
 for(const t of [1900,2400,3000])assert.deepEqual(sampleAngelBarrierSet(a,t),[{tile:12,stage:'set',pose:1}]);
 assert.deepEqual(sampleAngelBarrierSet({...a,motion:{...a.motion,actor:'coast8'}},2070),[{tile:12,stage:'set',pose:1}]);
 assert.deepEqual(sampleAngelBarrierSet(a,2070,{quality:'speed'}),[{tile:12,stage:'set',pose:1}]);
 assert.equal(cueLabel(cues({...a,motion:{...a.motion,card:'trap'}},2090)[0]),'陷阱布置');
 assert.equal(cueLabel(cues({...a,motion:{...a.motion,card:'mine'}},2090)[0]),'陷阱布置');
});
test('the bounded board layer rotates one leaf without moving the grounded feet or adding draws per sign',()=>{
 const scene=new T.Scene(),s=createAngelBarrierStage(T,scene),get=()=>[new T.Matrix4(),new T.Matrix4()].map((m,i)=>(s.root.children[i].getMatrixAt(0,m),m));
 const orient=()=>[1.25,.70,-2.1,-.118];
 assert.equal(s.root.children.length,2);assert.ok(s.root.children.every(o=>o.count===0));
 s.update([{tile:6,pose:.16},{tile:12,pose:1}],orient);
 const a=get();assert.ok(s.root.children.every(o=>o.count===2));
 s.update([{tile:6,pose:.95},{tile:12,pose:1}],orient);
 const b=get();assert.ok(a[0].equals(b[0]));assert.ok(!a[1].equals(b[1]));
 assert.ok(new T.Vector3().setFromMatrixPosition(a[1]).equals(new T.Vector3().setFromMatrixPosition(b[1])));
 s.update([],orient);assert.ok(!s.root.visible&&s.root.children.every(x=>x.count===0));
 s.dispose();assert.ok(!s.root.parent);
});
