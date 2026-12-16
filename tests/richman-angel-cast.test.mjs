import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
const root=new URL('../public/richman/next/angel-cast/',import.meta.url);
test('Angel v1.5 GLBs: v1.3 runtime axes, unchanged slots, five keyed actions and articulated faces',async()=>{
 const m=JSON.parse(await readFile(new URL('manifest.json',root)));
 assert.equal(m.id,'angel-cast-v15');assert.equal(m.schema,1);
 assert.deepEqual(m.models.map(x=>x.id),['char-courier','char-fox','char-pilot','char-garden']);
 let total=0;const artistic=new Set;
 for(const spec of m.models){
  const b=await readFile(new URL(spec.url,root));total+=b.length;
  assert.equal(b.length,spec.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),spec.sha256);
  assert.equal(b.readUInt32LE(0),0x46546c67);
  const g=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
  assert.deepEqual(g.animations.map(a=>a.name).sort(),['Cast','Celebrate','Flinch','Idle','Step']);
  const scene=g.nodes.flatMap(n=>n?.name??[]);
  for(const key of spec.spec.sockets)assert.ok(scene.includes(key),key);
  const clips=Object.fromEntries(g.animations.map(a=>[a.name,a]));
  for(const key of ['Cast','Celebrate','Flinch','Idle']){
   const c=clips[key].channels;
   assert.ok(c.some(ch=>scene[ch.target.node]?.startsWith('actuated_eye_')&&ch.target.path==='scale'),key);
   assert.ok(c.some(ch=>scene[ch.target.node]?.startsWith('expression_mouth')&&ch.target.path==='scale'),key);
  }
  assert.ok(clips.Step.channels.some(ch=>scene[ch.target.node]?.startsWith('gaze_')));
  for(const a of g.animations){
   const paths=a.channels.map(x=>JSON.stringify(x.target));
   assert.equal(new Set(paths).size,paths.length,spec.id+' duplicate channels in '+a.name);
  }
  artistic.add(spec.spec.movement);assert.ok(spec.triangles>=8000&&spec.triangles<24000,spec.id);
  const ground=g.nodes.find(n=>n.name==='socket_ground');
  assert.ok(!ground.translation||ground.translation.every(n=>n===0),spec.id);
 }
 assert.ok(total<2.7e6);assert.equal(artistic.size,4);
});
