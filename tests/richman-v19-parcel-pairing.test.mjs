import test from 'node:test';
import assert from 'node:assert/strict';
import {angelFrameSegments,roundLoop} from '../public/richman/next/angel-rounded-boundaries.mjs';
import {angelParcelPairs,pairBoundsOverlap} from '../public/richman/next/angel-parcel-pairings.mjs';
import {boardFor} from '../public/richman/next/catalog.mjs';
import {createGame} from '../public/richman/next/engine.mjs';
import {projectTile} from '../public/richman/next/board-projection.mjs';
const fixture=campaign=>createGame({seats:[{id:'a',name:'岚舟',avatar:0},{id:'b',name:'绒团',avatar:1}],mapId:'angel',mode:'free',seed:42,now:2000,settings:{campaign,cards:0}});
test('rounded solid road rim versus wider dashed rounded build rim has actual geometric gaps',()=>{
 const pts=roundLoop(.5,.115);assert.equal(pts.length,20);assert.ok(pts.every(([x,z])=>!(Math.abs(x)>.487&&Math.abs(z)>.487)));
 assert.ok(pts.some(([x,z])=>Math.abs(x)>.41&&Math.abs(x)<.49&&Math.abs(z)>.41&&Math.abs(z)<.49));
 const solid=angelFrameSegments({width:.049}),dash=angelFrameSegments({dash:true,width:.097,gap:.43,bands:8});
 assert.equal(solid.ranges.length,1);assert.deepEqual(solid.ranges[0],[0,solid.len]);
 assert.equal(dash.ranges.length,8);assert.ok(dash.ranges.every(([a,b],i)=>i===0||a>dash.ranges[i-1][1]+.09));
 assert.ok(dash.parts.every(({span:[a,b]})=>dash.ranges.some(([x,y])=>a>=x-1e-6&&b<=y+1e-6)));
 const s0=solid.parts[0],d0=dash.parts[0];
 assert.ok(Math.hypot(d0.outer[0][0]-d0.inner[0][0],d0.outer[0][1]-d0.inner[0][1])>1.65*Math.hypot(s0.outer[0][0]-s0.inner[0][0],s0.outer[0][1]-s0.inner[0][1]));
});
test('number pairs at 44 degrees have two matching off-road anchors and no competing signs',()=>{
 for(const campaign of [false,true]){
  const g=fixture(campaign),m=boardFor(g);
  g.players[0].position=1;g.players[1].position=9;
  const pairs=angelParcelPairs(g,m,44,null);
  assert.deepEqual(pairs.map(x=>x.tile),campaign?[4,22]:[4,19,22]);
  const pins=pairs.flatMap(x=>[x.pad,x.lot]);
  for(const [i,p] of pins.entries()){
   assert.ok(pins.every((r,j)=>i===j||!pairBoundsOverlap(p,r)));
   assert.ok(m.tiles.every(t=>{const [x,y]=projectTile(t,44);return !pairBoundsOverlap(p,{x,y:y-2,hw:24,hh:17});}));
  }
  assert.ok(pairs.every(p=>p.code===String(p.tile).padStart(2,'0')));
 }
});
test('signs do not hijack direction prompts, move animations or fixed public venues',()=>{
 const g=fixture(false),m=boardFor(g);
 assert.ok(!angelParcelPairs(g,m,44,5).some(x=>x.tile===5));
 g.pending={kind:'route',options:[1,28]};assert.deepEqual(angelParcelPairs(g,m,53,4),[]);
 g.pending=null;g.motion={kind:'walk'};assert.deepEqual(angelParcelPairs(g,m,44,4),[]);
 const other=boardFor({...g,mapId:'cloud'});
 assert.deepEqual(angelParcelPairs({...g,motion:null,mapId:'unsupported'},other,44,4),[]);
});
