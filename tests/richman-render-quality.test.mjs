import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/sports/vendor/three.module.min.js';
import {autoQuality,renderRatio,cleanGraphics} from '../public/richman/next/render-quality.mjs';
import {boxBatch} from '../public/richman/next/board-box-batch.mjs';
import {makeAngelReadableMarker} from '../public/richman/next/angel-readable-marker.mjs';
test('native baseline, fixed sharp/speed and a capped pixel budget',()=>{
 assert.equal(cleanGraphics('untrusted'),'auto');
 assert.equal(renderRatio('standard',1,1,860,576),1);
 assert.equal(renderRatio('sharp',1,1,860,576),1.55);
 assert.equal(renderRatio('speed',1,1,860,576),.8);
 const capped=renderRatio('sharp',2,1,3840,2160);
 assert.ok(capped*capped*3840*2160<=4_200_001);
});
test('adaptive scale does not flap on a short spike, while walking, after hiding, or when light motion intentionally pauses',()=>{
 const q=autoQuality();
 for(let i=0;i<35;i++)q.sample(i%16?16.6:80,true,true);
 assert.equal(q.scale,1);
 for(let i=0;i<78;i++)q.sample(32,true,false);
 assert.equal(q.scale,1);
 assert.equal(q.sample(32,true,true),true);assert.equal(q.scale,.92);
 for(let i=0;i<80;i++)q.sample(16.6,true,true);
 assert.equal(q.scale,.92);
 for(let i=0;i<161;i++)q.sample(16.6,true,true);
 assert.ok(q.scale>.92);
 q.reset();q.sample(3000,true,true);
 for(let i=0;i<140;i++)q.sample(60,false,true);assert.equal(q.scale,1);
 for(let i=0;i<32;i++)q.sample(280,true,true);assert.ok(q.scale<1);
});
test('merged bridge retains every box matrix and per-part literal color',()=>{
 const g=new T.BoxGeometry(1,1,1),m=new T.MeshStandardMaterial();
 const batch=boxBatch(T,g,m);
 const a=batch.add(.2,.3,.4,[4,2,-8],0x5757bb);
 const b=batch.add(2,1,.03,[-3,0,1],0x7beda4);
 a.quaternion.setFromAxisAngle(new T.Vector3(0,1,0),.72);b.quaternion.setFromAxisAngle(new T.Vector3(1,0,0),.32);
 const road=batch.finish(),temp=new T.Matrix4(),tint=new T.Color();assert.equal(road.count,2);
 for(const [i,p] of [a,b].entries()){
  road.getMatrixAt(i,temp);
  const sample=new T.Matrix4().compose(p.position,p.quaternion,p.scale).elements;
  assert.ok(temp.elements.every((n,j)=>Math.abs(n-sample[j])<.000001));
  road.getColorAt(i,tint);assert.equal(tint.getHex(),p.hex);
 }
 road.dispose();g.dispose();m.dispose();
});
test('active ownership marker keeps exact chroma and visible 1–4 code at low and high raster modes',()=>{
 const a=makeAngelReadableMarker(T,{color:'#56C9FF',seatIndex:0}),b=makeAngelReadableMarker(T,{color:'#B491FF',seatIndex:3});
 assert.equal(a.object.geometry,b.object.geometry);assert.equal(a.object.material.uniforms.teamColor.value.getHexString(),'56c9ff');
 assert.equal(b.object.material.uniforms.seatNumber.value,4);
 a.setPixels(200);b.setPixels(9);assert.ok(a.object.scale.x<b.object.scale.x);
 a.setPulse(4);assert.equal(a.object.material.uniforms.pulse.value,1);
 a.dispose();b.dispose();
});
