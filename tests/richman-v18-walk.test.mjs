import test from 'node:test';
import assert from 'node:assert/strict';
import {groundXY,sampleWalk,ground} from '../public/richman/next/movement.mjs';
import {islandBoard} from '../public/richman/next/island.mjs';
const at=(a,b,t)=>a+(b-a)*t;
const p=(avatar=0)=>({id:'a',avatar});
const point=t=>[t.x,t.y];
const map={tiles:[
 {x:-2,y:0,elevation:.1},{x:0,y:0,elevation:.6},{x:2,y:0,elevation:1.75},
 {x:2,y:-2,elevation:.13},{x:1.8,y:-4,elevation:1.25}
]};
const motion={actor:'a',from:1,fromPrevious:0,path:[2,3,4],start:500,cadence:280,end:1490,land:150};
const eps=1e-8;
function close(a,b,near=eps){assert.ok(Math.abs(a-b)<=near,`${a} differs from ${b}`);}
function proj(a,b,v,scale=point){
 const [x,z]=scale(a),[xx,zz]=scale(b),dx=xx-x,dz=zz-z;
 return ((v.x-x)*dx+(v.z-z)*dz)/(dx*dx+dz*dz);
}
test('all four gaits follow the same ascending and descending plane as their horizontal displacement',()=>{
 for(const flat of [false,true])for(let av=0;av<4;av++)for(let i=0;i<3;i++)for(let q=0;q<1;q+=.013){
  const a=map.tiles[i+1],b=map.tiles[i+2],scale=flat?groundXY:point;
  const pose=sampleWalk(motion,p(av),map,motion.start+(i+q)*motion.cadence,scale,flat);
  close(pose.y,at(ground(a),ground(b),proj(a,b,pose,scale)));
 }
});
test('an east-to-north hard corner hits the exact tile and joins position, elevation and yaw continuously',()=>{
 for(let av=0;av<4;av++){
  const t=motion.start+motion.cadence;
  const before=sampleWalk(motion,p(av),map,t-.01,point),join=sampleWalk(motion,p(av),map,t,point),after=sampleWalk(motion,p(av),map,t+.01,point);
  assert.deepEqual([join.x,join.z,join.y],[2,0,1.75]);
  assert.equal(join.phase,'hold');assert.equal(join.stridePhase,0);
  for(const axis of ['x','z','y','rot','hop']){close(before[axis],join[axis],1e-4);close(after[axis],join[axis],1e-4);}
  assert.ok(Math.abs(join.rot-Math.PI/2)>.4,'turn should already begin before reaching tile');
  const pre=sampleWalk(motion,p(av),map,t-25,point);
  assert.ok(Math.abs(join.rot-pre.rot)<.6);
 }
});
test('real raised Angel path reaches every tile exactly with four distinct gaits and damped terminal stop',()=>{
 const board=islandBoard('free'),path=[33,34,35,36,37,13];
 const m={actor:'a',fromPrevious:7,from:8,path,start:1000,cadence:260,land:145,end:2705};
 const styles=new Set(),hops=new Set();
 for(let av=0;av<4;av++){
  const start=sampleWalk(m,p(av),board,m.start,point),mid=sampleWalk(m,p(av),board,m.start+m.cadence/2,point);
  styles.add(mid.move);hops.add(mid.hop);
  assert.equal(start.phase,'hold');assert.equal(mid.phase,'travel');assert.ok(mid.stridePhase>0&&mid.stridePhase<1);
  for(const [i,id] of path.entries()){
   const actual=sampleWalk(m,p(av),board,m.start+(i+1)*m.cadence,point);
   const tile=board.tiles[id];close(actual.x,tile.x);close(actual.z,tile.y);close(actual.y,tile.elevation);
  }
  const settled=sampleWalk(m,p(av),board,m.end-23,point);
  assert.equal(settled.phase,'settle');assert.ok(settled.squash>0&&settled.squash<.08);
  const finished=sampleWalk(m,p(av),board,m.end+90,point);assert.equal(finished.phase,'idle');assert.equal(finished.hop+finished.squash,0);assert.equal(finished.anim,'Idle');
 }
 assert.equal(styles.size,4);assert.equal(hops.size,4);
});
test('old serialized saves lacking cadence/land and sessions with the same timestamps retain parity',()=>{
 const old={actor:'a',from:1,path:[2,3],start:100,end:500};
 const corner=sampleWalk(old,p(),map,300,point);
 assert.deepEqual([corner.x,corner.z,corner.y],[2,0,1.75]);
 assert.deepEqual(sampleWalk(old,p(),map,353,point),sampleWalk(structuredClone(old),p(),structuredClone(map),353,point));
 assert.equal(sampleWalk(old,{id:'b'},map,353,point),null);
 const end=sampleWalk(old,p(),map,500,point);
 assert.equal(end.phase,'idle');assert.equal(end.y,.13);
});
