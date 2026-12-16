import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/sports/vendor/three.module.min.js';
import {angelBridgeCraft,ANGEL_BRIDGE_PROFILES} from '../public/richman/next/angel-bridge-craft.mjs';
import {worldTile} from '../public/richman/next/board-projection.mjs';
import {islandBoard,edgeList,routeOpen,graphRoutes} from '../public/richman/next/island.mjs';
import {ground} from '../public/richman/next/movement.mjs';
import {SEAT_LOOK} from '../public/richman/next/ownership.mjs';
const map=islandBoard('brawl'),edges=edgeList(map).filter(e=>e.path);
const pos=id=>{const t=map.tiles[id],[x,z]=worldTile(t);return[x,ground(t)+.106,z];};
const finish=(e,open=true)=>angelBridgeCraft(e.path,{a:pos(e.a),b:pos(e.b),open});
const err=(a,b)=>Math.abs(a-b)<1e-8;
test('all 17 actual branch edges retain the stock deck width, landing overlap, world endpoints and grade',()=>{
 assert.equal(edges.length,17);
 for(const e of edges){
  const a=new T.Vector3(...pos(e.a)),b=new T.Vector3(...pos(e.b)),d=b.clone().sub(a);
  const r=finish(e),deck=r.parts[0],q=new T.Quaternion(...deck.quaternion);
  assert.equal(deck.kind,'deck');assert.equal(deck.scale[0],.54);assert.equal(deck.scale[1],.077);
  assert.ok(err(deck.scale[2],d.length()+.23));assert.ok(new T.Vector3(...deck.position).distanceTo(a.clone().lerp(b,.5))<1e-8);
  assert.ok(new T.Vector3(0,0,1).applyQuaternion(q).distanceTo(d.normalize())<1e-8);
  assert.ok(err(new T.Vector3(1,0,0).applyQuaternion(q).y,0));
  const rise=new T.Vector3(0,.0385,0).applyQuaternion(q);
  assert.ok(new T.Vector3(...r.deckTop.from).distanceTo(a.add(rise))<1e-8);
  assert.ok(new T.Vector3(...r.deckTop.to).distanceTo(b.add(rise))<1e-8);
 }
});
test('stock route openness and choices unchanged; hidden closed has solid transverse bars, open has none',()=>{
 const hidden=map.paths.find(p=>p.id==='pearlgate'),start=hidden.nodes[0];
 assert.equal(routeOpen(hidden,false),false);assert.equal(routeOpen(hidden,true),true);
 assert.ok(!graphRoutes(map,start,1,false).includes(hidden.nodes[1]));
 assert.ok(graphRoutes(map,start,1,true).includes(hidden.nodes[1]));
 for(const edge of edges.filter(e=>e.path===hidden.id)){
  const shut=finish(edge,false),open=finish(edge,true);
  assert.equal(shut.footClearance,0);assert.equal(open.footClearance,.378);
  assert.deepEqual(shut.parts.filter(p=>p.kind==='bar').map(p=>p.t),[.23,.5,.77]);
  assert.equal(shut.parts.filter(p=>p.kind==='bar').every(p=>p.scale[0]>=.52&&p.scale[1]>=.10),true);
  assert.ok(open.parts.every(p=>p.kind!=='bar'&&p.kind!=='bar-cap'));
  assert.deepEqual(shut.deckTop,open.deckTop);
 }
});
test('cloud rails stay outside the footway on each real grade and support ties sit below the existing deck',()=>{
 const span=edges.filter(e=>e.path==='cloudwalk');
 assert.equal(span.length,6);
 for(const e of span){
  const r=finish(e),rails=r.parts.filter(p=>p.kind==='wood-rail'),posts=r.parts.filter(p=>p.kind==='wood-post'),ties=r.parts.filter(p=>p.kind==='wood-diagonal');
  assert.equal(rails.length,2);assert.equal(posts.length,4);assert.equal(ties.length,2);
  assert.ok(rails.every(p=>Math.abs(p.lane)-p.scale[0]/2>=r.parts[0].scale[0]/2&&p.scale[2]<r.parts[0].scale[2]));
  assert.deepEqual(posts.map(p=>p.t),[.18,.82,.18,.82]);
  for(const p of ties){
   assert.ok(p.lift+p.scale[1]/2<0&&p.position.every(Number.isFinite));
   assert.ok(Math.abs(Math.hypot(...p.quaternion)-1)<.00001);
   assert.ok(Math.abs(new T.Vector3(0,0,1).applyQuaternion(new T.Quaternion(...p.quaternion)).y)>0);
  }
 }
});
test('three names use distinct non-seat palettes, low features and a clear open middle, no extra meshes',()=>{
 const seats=SEAT_LOOK.map(x=>Number.parseInt(x.color.slice(1),16));
 const structures=new Set(Object.values(ANGEL_BRIDGE_PROFILES).map(p=>p.structure));assert.equal(structures.size,3);
 let openBoxes=0,stdBoxes=0,max=0;
 for(const edge of edges){
  const r=finish(edge),[a,b]=[pos(edge.a),pos(edge.b)],length=Math.hypot(...a.map((x,i)=>x-b[i]));
  openBoxes+=r.parts.length;max=Math.max(max,r.parts.length);stdBoxes+=Math.ceil(length/.28)+4;
  assert.ok(r.parts.every(p=>!seats.includes(p.color)));
  for(const p of r.parts.filter(p=>!['deck','pier'].includes(p.kind))){
   const high=p.lift+p.scale[1]/2-.0385;
   assert.ok(high<=(edge.path==='cloudwalk'&&['wood-rail','wood-post','wood-cap'].includes(p.kind)?.208:.13));
   if(high>.016)assert.ok(Math.abs(p.lane)-p.scale[0]/2>=r.footClearance/2-1e-8,p.kind);
  }
 }
 assert.ok(max<=22);assert.ok(openBoxes<=stdBoxes);
 console.log({worldEdges:edges.length,openBoxes,stdBoxes,max});
 assert.equal(angelBridgeCraft('coast',{a:[0,0,0],b:[0,0,1]}),null);
 assert.equal(angelBridgeCraft('cloudwalk',{a:[0,0,0],b:[0,1,0]}),null);
});
