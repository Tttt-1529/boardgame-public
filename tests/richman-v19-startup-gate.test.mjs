import test from 'node:test';
import assert from 'node:assert/strict';
import {probeWebGL2,startupGate as gate} from '../public/richman/next/startup-gate.mjs';
import {createSceneRecovery} from '../public/richman/next/scene-recovery.mjs';
test('neither the lobby nor the last step of the progress bar opens before actual 3D assets',()=>{
 const core=['done','done','done'];
 assert.deepEqual(gate(core,'loading'),{done:3,coreReady:true,ready:false,broken:false,retry:false,auto:false});
 assert.equal(gate(core,'retry').ready,false);assert.equal(gate(core,'retry').retry,false);
 assert.equal(gate(core,'error').ready,false);assert.equal(gate(core,'error').retry,true);
 assert.equal(gate(core,'done').auto,true);assert.equal(gate(core,'done').done,4);
 for(const incomplete of ['loading','error',undefined]){
  const g=gate(['done',incomplete,'done'],'done');assert.equal(g.done,3);assert.equal(g.ready,false);assert.equal(g.auto,false);
 }
 assert.equal(gate(core,'done',{launching:true}).auto,false);
 assert.equal(gate(core,'done',{finished:true}).auto,false);
 assert.equal(gate(core,'done',{issue:'真实失败'}).retry,true);
});
test('WebGL preflight uses a real WebGL 2 context and releases its probe; unsupported contexts fail closed',()=>{
 let release=0;
 assert.equal(probeWebGL2(()=>({getContext:n=>{assert.equal(n,'webgl2');return {isContextLost:()=>false,getExtension:()=>({loseContext:()=>release++})};}})),true);
 assert.equal(release,1);
 assert.equal(probeWebGL2(()=>({getContext:()=>null})),false);
 assert.equal(probeWebGL2(()=>({getContext:()=>({isContextLost:()=>true})})),false);
 assert.equal(probeWebGL2(()=>{throw new Error('unavailable');}),false);
});
test('one local scene retry, stale callbacks ignored, second loss blocks until reload',()=>{
 const phases=[],tokens=[],jobs=new Map();let k=0,dropped=0;
 const r=createSceneRecovery({start:x=>tokens.push(x),drop:()=>dropped++,change:a=>phases.push(a.phase),after:fn=>(jobs.set(++k,fn),k),cancel:n=>jobs.delete(n)});
 const run=()=>{const [n,cb]=jobs.entries().next().value;jobs.delete(n);cb();};
 r.ensure();r.ensure();assert.equal(r.pending(),true);assert.equal(tokens.length,1);
 assert.equal(r.ready(tokens[0]),true);assert.equal(r.pending(),false);assert.equal(jobs.size,0);
 r.fail(tokens[0]);assert.equal(r.get().phase,'retry');assert.equal(r.get().attempts,1);assert.equal(dropped,1);
 assert.equal(r.ready(tokens[0]),false);assert.equal(r.fail(tokens[0]),false);
 run();assert.equal(tokens.length,2);assert.equal(r.ready(tokens[1]),true);
 r.fail(tokens[1],'再次丢失');r.ensure();assert.equal(jobs.size,0);assert.equal(tokens.length,2);
 assert.equal(r.get().phase,'blocked');assert.equal(r.get().message,'再次丢失');assert.equal(dropped,2);
 assert.deepEqual(phases,['loading','ready','retry','loading','ready','blocked']);
 r.reset();assert.equal(r.get().phase,'idle');assert.equal(r.get().attempts,0);
});
test('a missing first frame is bounded, and hidden windows do not spend the retry budget',()=>{
 let hidden=true,start=0,watch;
 const r=createSceneRecovery({start:()=>start++,drop:()=>{},after:cb=>(watch=cb,1),cancel:()=>{watch=null;},visible:()=>!hidden});
 r.ensure();watch();assert.equal(r.get().phase,'loading');assert.equal(r.get().attempts,0);hidden=false;
 watch();assert.equal(r.get().phase,'retry');watch();assert.equal(start,2);
 watch();assert.equal(r.get().phase,'blocked');assert.equal(watch,null);
});
