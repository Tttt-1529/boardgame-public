import test from 'node:test';
import assert from 'node:assert/strict';
import {angelFrameAuditLabel,createAngelFrameAudit} from '../public/richman/next/angel-frame-audit.mjs';
const input={room:'a',pitch:44,graphics:'standard',viewport:[850,550],buffer:[850,550],moving:false,calls:396,tris:280742};
test('a voluntary local frame audit excludes warm-up, returns actual intervals and never writes its input',()=>{
 const a=createAngelFrameAudit({warm:40,length:130,minFrames:5}),original=structuredClone(input);
 assert.equal(a.sample(0,input).state,'idle');
 assert.equal(a.begin(0).state,'running');assert.equal(a.sample(22,input).state,'running');
 for(const stamp of [40,60,75,91,110,140,176])a.sample(stamp,input);
 const d=a.state();
 assert.equal(d.state,'done');assert.equal(d.result.frames,6);assert.equal(d.result.durationMs,136);assert.equal(d.result.p50,19);assert.equal(d.result.p95,36);assert.equal(d.result.draws,396);
 assert.deepEqual(original,input);assert.deepEqual(d.result.buffer,[850,550]);
 assert.match(angelFrameAuditLabel(d,'标准'),/850×550.*P95 36 ms/);
 assert.equal(a.sample(190,{...input,moving:true}),d);
});
test('unstable scene, changed raster dimensions and insufficient frames produce no metric',()=>{
 const a=createAngelFrameAudit({warm:0,length:100,minFrames:5});
 a.begin(0);a.sample(0,input);
 assert.match(a.sample(20,{...input,moving:true}).reason,/演出/);
 a.begin(0);a.sample(2,input);
 assert.match(a.sample(19,{...input,buffer:[1200,650]}).reason,/更换/);
 a.begin(0);a.sample(30,input);
 assert.match(a.sample(210,input).reason,/有效帧太少/);
 assert.equal(a.begin(999).state,'running');
 assert.equal(a.abort().state,'aborted');assert.equal(a.sample(1000,input).result,undefined);
});
