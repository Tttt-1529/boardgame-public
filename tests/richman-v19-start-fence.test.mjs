import test from 'node:test';
import assert from 'node:assert/strict';
import {createAngelStartFence} from '../public/richman/next/angel-start-fence.mjs';

function driver(delay=180){
 const gl={ALREADY_SIGNALED:1,CONDITION_SATISFIED:2,TIMEOUT_EXPIRED:3,WAIT_FAILED:4,SYNC_GPU_COMMANDS_COMPLETE:5,
  outstanding:new Set(),maxDepth:0,issued:0,freed:0,now:0,
  fenceSync(key,flags){
   assert.equal(key,5);assert.equal(flags,0);
   const q={when:this.now+delay};
   this.outstanding.add(q);this.issued++;
   this.maxDepth=Math.max(this.maxDepth,this.outstanding.size);return q;
  },
  deleteSync(q){assert.ok(this.outstanding.delete(q));this.freed++;},
  clientWaitSync(q,flags,timeout){
   assert.equal(flags,0);assert.equal(timeout,0);assert.ok(this.outstanding.has(q));
   return this.now>=q.when?this.CONDITION_SATISFIED:this.TIMEOUT_EXPIRED;
  },
  flush(){assert.fail('no forced flush');},
  finish(){assert.fail('no blocking finish');}
 };
 return gl;
}
test('slow GPU: one outstanding fence, real-time walk sample, no catch-up loop',()=>{
 const gl=driver(),guard=createAngelStartFence(gl),seen=[];
 for(let ms=0;ms<3200;ms+=16){
  gl.now=ms;
  if(!guard.ready(ms,true))continue;
  if(ms>=1030&&ms<2390)seen.push(Math.floor((ms-1030)/272)+1);
  guard.submit(ms);
 }
 assert.equal(gl.maxDepth,1);assert.deepEqual([...new Set(seen)],[1,2,3,4,5]);
 assert.equal(guard.held+gl.issued,200);
 guard.discard();assert.equal(gl.outstanding.size,0);assert.equal(gl.issued,gl.freed);
});
test('healthy frame cadence exits early, light motion and other boards do not arm',()=>{
 const gl=driver(4),guard=createAngelStartFence(gl);
 assert.equal(guard.ready(0,false),true);guard.submit(0);assert.equal(gl.issued,0);
 for(let ms=0;ms<900;ms+=16){gl.now=ms;assert.ok(guard.ready(ms,true));guard.submit(ms);}
 assert.equal(guard.reason,'fast');assert.equal(guard.held,0);
 assert.equal(gl.issued,8);assert.equal(gl.freed,8);
});
test('an overdue sync, lost context or unsupported API fails open without pausing',()=>{
 for(const opt of ['slow','empty','throw','read-error','lost','absent']){
  const gl=driver(2000);
  if(opt==='empty')gl.fenceSync=()=>null;
  if(opt==='throw')gl.fenceSync=()=>{throw Error('lost');};
  if(opt==='read-error')gl.clientWaitSync=()=>{throw Error('context');};
  if(opt==='lost')gl.clientWaitSync=()=>4;
  if(opt==='absent')delete gl.clientWaitSync;
  const guard=createAngelStartFence(gl);assert.ok(guard.ready(0,true));guard.submit(0);
  gl.now=1400;assert.ok(guard.ready(gl.now,true));assert.notEqual(guard.reason,'armed');
  const issued=gl.issued;guard.submit(1410);assert.equal(gl.issued,issued);assert.equal(gl.outstanding.size,0);
 }
});
test('hidden, reduced and expired sessions dispose any outstanding object exactly once',()=>{
 const gl=driver(200),guard=createAngelStartFence(gl);
 guard.ready(0,true);guard.submit(0);guard.discard();guard.discard();assert.equal(gl.freed,1);
 guard.ready(25,true);guard.submit(25);assert.ok(guard.ready(48,false));assert.equal(gl.freed,2);
 guard.ready(14999,true);guard.submit(14999);assert.ok(guard.ready(15000,true));
 assert.equal(guard.reason,'elapsed');assert.equal(gl.freed,3);
});
test('a single long first idle frame is released, not counted as proof that the driver is broken',()=>{
 const gl=driver(3000),guard=createAngelStartFence(gl);
 guard.ready(0,true,true);guard.submit(0);
 gl.now=1400;assert.equal(guard.ready(1400,true,true),true);
 assert.equal(guard.renewed,true);assert.equal(guard.reason,'armed');assert.equal(gl.freed,1);
 guard.submit(1400);gl.now=1416;assert.equal(guard.ready(1416,true,true),false);
 gl.now=2800;assert.ok(guard.ready(2800,true,true));assert.equal(guard.reason,'timeout');assert.equal(gl.freed,2);
});
