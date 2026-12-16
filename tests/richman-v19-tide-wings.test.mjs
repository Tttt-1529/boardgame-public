import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/sports/vendor/three.module.min.js';
import {board,routes} from '../public/richman/next/catalog.mjs';
import {worldTile} from '../public/richman/next/board-projection.mjs';
import {ground} from '../public/richman/next/movement.mjs';
import {angelTideWingState as state,tideWingAnchors,createTideWings} from '../public/richman/next/angel-tide-wings.mjs';
const on={mapId:'angel',mechanism:true,motion:{kind:'effect',card:'tide',serial:23,start:100,end:1060,fx:{key:'tide',variant:'open'}}};
test('only live switches open or re-close their signs, and preferred reduced mode shows the same final authorized state',()=>{
 assert.deepEqual(state(on,100),{open:true,value:0,state:'opening',serial:23});
 assert.ok(state(on,320).value>.3);
 assert.deepEqual(state(on,680),{open:true,value:1,state:'open'});
 assert.ok(state(on,310,{reduced:true}).value===1&&state(on,310,{quality:'speed'}).value===1);
 const closed={...on,mechanism:false,motion:{...on.motion,fx:{...on.motion.fx,variant:'closed'}}};
 assert.equal(state(closed,100).state,'closing');assert.ok(state(closed,296).value>.53);
 assert.deepEqual(state(closed,680),{open:false,value:0,state:'closed'});
 assert.deepEqual(state({...on,motion:{...on.motion,fx:{...on.motion.fx,variant:'closed'}}},380),{open:true,value:1,state:'open'});
 assert.equal(state({...on,mapId:'harbor'},370),null);
});
test('both signals use the actual fork endpoints, stay off the road spine, and do not change author routes',()=>{
 const map=board('angel','free'),a=tideWingAnchors(map,worldTile,ground);
 assert.deepEqual(a.map(x=>[x.id,x.branch]),[[8,33],[13,37]]);
 for(const x of a){
  const [p,q]=worldTile(map.tiles[x.id]),[t,z]=worldTile(map.tiles[x.branch]);
  const len=Math.hypot(t-p,z-q);
  const cross=Math.abs((x.at[0]-p)*(z-q)-(x.at[2]-q)*(t-p))/len;
  assert.ok(Math.abs(cross-.60)<1e-8);
 }
 assert.ok(routes(map,8,1,true).includes(33));assert.ok(!routes(map,8,1,false).includes(33));
 const root=new T.Scene(),s=createTideWings(T,root);
 s.update(a,state(on,100));const angleA=new T.Matrix4(),angleB=new T.Matrix4();
 s.root.children[1].getMatrixAt(0,angleA);s.update(a,state(on,545));s.root.children[1].getMatrixAt(0,angleB);
 assert.ok(!angleA.equals(angleB));assert.ok(s.root.children.every(c=>c.count===8));
 s.update([],null);assert.equal(s.root.visible,false);
 s.dispose();assert.ok(!s.root.parent);
});
