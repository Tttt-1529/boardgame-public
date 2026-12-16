import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const path=new URL('../public/richman/next/models/',import.meta.url);
const manifest=JSON.parse(await readFile(new URL('manifest.json',path),'utf8'));
test('3D 资源清单与 47 个 GLB 原件逐字节相符，可作为同一接入版本发布',async()=>{
 assert.equal(manifest.schema,1);
 assert.equal(manifest.models.length,47);
 assert.deepEqual(manifest.models.reduce((o,m)=>(o[m.category]=(o[m.category]??0)+1,o),{}),{character:4,spirit:3,map:27,prop:13});
 const listing=await readdir(path);
 assert.deepEqual(listing.filter(x=>x.endsWith('.glb')).sort(),manifest.models.map(m=>m.url).sort());
 for(const model of manifest.models){
  const b=await readFile(new URL(model.url,path));assert.equal(b.readUInt32LE(),0x46546c67);
  assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);assert.equal(b.length,model.bytes);
  assert.equal(createHash('sha256').update(b).digest('hex'),model.sha256);
  const len=b.readUInt32LE(12);assert.equal(b.readUInt32LE(16),0x4e4f534a);
  const gltf=JSON.parse(b.toString('utf8',20,20+len));assert.equal(gltf.asset.version,'2.0');
  assert.ok(gltf.nodes?.length&&gltf.meshes?.length&&gltf.materials?.length,model.id);
  assert.ok(gltf.buffers.every(x=>!x.uri),model.id+' 必须自包含');
  const objects=gltf.nodes.map(o=>o.name);
  assert.ok(model.triangles>100&&model.triangles<23500);
  assert.deepEqual((gltf.animations??[]).map(x=>x.name).sort(),model.clips.slice().sort());
  if(model.category==='character'){
   assert.deepEqual(model.clips.slice().sort(),['Cast','Celebrate','Flinch','Idle','Step']);
   for(const s of model.spec.sockets)assert.ok(objects.includes(s),model.id+' '+s);
  }
  if(model.category==='prop')assert.ok(objects.includes('socket_preview'), model.id);
  if(model.category==='spirit'){
   assert.deepEqual(model.clips.slice().sort(),['Bless','Hover']);
   assert.ok(objects.includes('socket_attachment'),model.id);
  }
  for(const clip of (gltf.animations??[]))assert.ok(clip.channels.some(c=>c.target.path==='translation'||c.target.path==='rotation'),model.id+' '+clip.name);
 }
});
