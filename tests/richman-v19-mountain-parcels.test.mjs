import test from 'node:test';
import assert from 'node:assert/strict';
import {boardFor,routes} from '../public/richman/next/catalog.mjs';
import {act,tick,createGame,legalActions} from '../public/richman/next/engine.mjs';
import {edgeList} from '../public/richman/next/island.mjs';
import {worldTile,cameraIntent} from '../public/richman/next/board-projection.mjs';
import {distanceToHarborRoad} from '../public/richman/next/harbor-side-plots.mjs';

import {mountainSidePlots,mountainSurface,addMountainSiteWalls,mountainTerminals} from '../public/richman/next/mountain-side-plots.mjs';
import {createMountainTerrace} from '../public/richman/next/mountain-terrace.mjs';
import {sideBoardLayout,sideRoadPad} from '../public/richman/next/side-board-layout.mjs';
import {describeAngelEstate} from '../public/richman/next/angel-houses.mjs';
import {angelTransaction} from '../public/richman/next/angel-transaction.mjs';
import {angelSideRedevelopment} from '../public/richman/next/angel-side-construction.mjs';
import {T} from '../public/richman/next/model-pack.mjs';
const seed=(mode='free',campaign=false)=>createGame({seats:[{id:'a',name:'岚舟',avatar:0},{id:'b',name:'绒团',avatar:1}],mapId:'mountain',mode,seed:916,now:1700,settings:{campaign,cards:0}});
test('Mountain plots, paths and original station graph remain separate across all grades and modes',()=>{
 for(const mode of ['free','brawl'])for(const edition of [undefined,4]){
  const g={mode,edition,mapId:'mountain'},m=boardFor(g),p=sideBoardLayout('mountain',m);
  const [n,sites]=mode==='free'?[32,45]:[0,6];
  assert.equal(m.tiles.length,45);assert.equal(p.rows.length,sites);
  assert.equal(p.rows.filter(s=>s.role==='plot').length,n);
  assert.deepEqual(m.paths.map(q=>q.nodes),[[5,36,37,38,39,40,16],[26,41,42,43,44,34]]);
  assert.deepEqual(m.mech.stations,[4,19,29]);
  assert.deepEqual(m.mech.links,[[4,19],[19,29]]);
  assert.equal(edgeList(m).length,47);
  assert.deepEqual(routes(m,5,1),[6,36]);assert.deepEqual(routes(m,26,1),[27,41]);
  assert.equal(cameraIntent(g),44);assert.equal(cameraIntent({...g,pending:{kind:'route'}}),53);
  for(const s of p.rows){
   const tile=m.tiles[s.id],pad=sideRoadPad(g.mapId,tile);
   assert.deepEqual([pad.x,pad.z],worldTile(tile));assert.deepEqual(s.road,worldTile(tile));
   assert.ok(Math.abs(pad.y-(tile.elevation+.270))<1e-8);
   assert.ok(distanceToHarborRoad(m,[s.x,s.z,s.hx,s.hz])>=.912);
   assert.ok(s.rests.every(r=>s.y>=r.y+.051));
   assert.ok(p.rows.filter(r=>r.id!==s.id).every(r=>Math.hypot(Math.max(0,Math.abs(r.x-s.x)-r.hx-s.hx),Math.max(0,Math.abs(r.z-s.z)-r.hz-s.hz))>=.162));
   if(s.role==='venue'){assert.ok(!['property','large','hazard','supply'].includes(tile.type));continue;}
   for(const level of [0,1,2,3,4])for(const building of ['house','energy','hotel','bookstore','mall','park']){
    let outline=0,seat=0;
    describeAngelEstate({tile:s.id,x:s.x,y:s.y,z:s.z,scale:s.scale,tileType:s.type,sideLot:true,color:'#FF7769',level,building},(kind,mat,P,D,_r,_s,color)=>{
     const [x,_y,z]=P,[w,_h,d]=D,k=kind==='barrel'||kind==='top'?1:.5;
     assert.ok(Math.abs(s.x-x)+w*k<=s.hx+1e-6&&Math.abs(s.z-z)+d*k<=s.hz+1e-6);
     if(kind==='dash-plot')outline++;if(mat==='plaque'&&color==='#FF7769')seat++;
    });
    assert.equal(outline,level===0?1:0);assert.ok(seat);
   }
  }
  assert.deepEqual(p.rows.filter(s=>s.type==='station').map(s=>[s.id,s.high]),[[4,.72],[19,.977],[29,.113]]);
 }
});
test('actual Mountain terraces and cable endpoints hide no road, with the steepest grade and wet bridge measured',()=>{
 const m=boardFor(seed()),p=mountainSidePlots(m);
 const slopes=edgeList(m).map(({a,b})=>{const [u,v]=worldTile(m.tiles[a]),[x,z]=worldTile(m.tiles[b]);return {a,b,dy:m.tiles[b].elevation-m.tiles[a].elevation,degrees:(m.tiles[b].elevation-m.tiles[a].elevation)/Math.hypot(x-u,z-v)};}).sort((a,b)=>Math.abs(b.degrees)-Math.abs(a.degrees));
 assert.deepEqual([slopes[0].a,slopes[0].b,+slopes[0].dy.toFixed(2)],[37,38,.33]);assert.ok(slopes[0].degrees>.111);
 assert.deepEqual(p.rows.filter(s=>s.wet).map(s=>s.id),[1,30,41,44]);
 const center=mountainSurface(m,1,3.65+.020*3.5**2+.62*Math.sin(.32-.50));
 assert.ok(center.wet>.97&&center.y<-.27&&center.land>.94);
 assert.ok(mountainSurface(m,16.85,-12.9).land<.03);
 const a=[];
 const terms=mountainTerminals({add:(w,h,d,P)=>a.push({w,h,d,P})},p);
 assert.deepEqual(terms.map(t=>t[0]),[4,19,29]);assert.equal(a.length,48);
 for(const p of a)assert.ok(distanceToHarborRoad(m,[p.P[0],p.P[2],p.w*.5,p.d*.5])>=.912);
 const retaining=[];
 addMountainSiteWalls({add:(w,h,d,P)=>retaining.push({w,h,d,P})},p);
 assert.ok(retaining.some(r=>r.h>.32));
 assert.ok(retaining.every(r=>distanceToHarborRoad(m,[r.P[0],r.P[2],r.w*.5,r.d*.5])>=.912));
 const mesh=createMountainTerrace(T,m),idx=mesh.children[0].geometry.index.count;
 assert.ok(idx<93*73*6&&idx>14000);mesh.userData.dispose();
});
test('original cable rights are not a network teleport and ordinary classic never offers Mountain fare',()=>{
 for(const campaign of [false,true])for(const [origin,allowed,target] of [[4,[19],19],[19,[4,29],29],[29,[19],19]]){
  const g=seed('free',campaign);g.players[0].position=origin-1;g.players[0].nextRoll=1;g.spirits=[];g.players[0].hand=[];
  let a=act(g,'a',{type:'roll'},1800);
  while(a.motion)a=tick(a,a.motion.end+1);
  assert.equal(a.players[0].position,origin);
  if(campaign){
   assert.deepEqual(a.pending.to,allowed);assert.equal(a.pending.fare,250);
   const before=a.players[0].cash,t=act(a,'a',{type:'transport',tile:target},a.stateUntil??5500);
   assert.equal(t.players[0].position,target);assert.equal(t.players[0].cash,before-250);
   if(origin===4)assert.ok(!legalActions(a,'a').some(x=>x.type==='transport'&&x.tile===29));
  }else assert.ok(!legalActions(a,'a').some(x=>x.type==='transport'));
 }
});
test('Mountain keeps authorized side estate remodeling and building allowance without inventing demolition',()=>{
 for(const campaign of [false,true]){
  const g=seed('free',campaign);g.players[0].position=37;g.players[0].hand=['rebuild','build'];g.spirits=[];
  g.properties[37]={owner:'a',level:0,building:'house'};
  g.properties[38]={owner:'b',level:2,building:'house'};
  const ops=legalActions(g,'a'),r=ops.find(a=>a.type==='card'&&a.index===0&&a.tile===38),u=ops.find(a=>a.type==='card'&&a.index===1&&a.tile===37);
  const rebuilt=act(g,'a',r,1800),raised=act(g,'a',u,1800);
  assert.equal(rebuilt.motion.end-rebuilt.motion.start,960);
  assert.equal(rebuilt.players[0].cash,g.players[0].cash);
  assert.deepEqual(rebuilt.properties[38],{owner:'b',level:2,building:'park'});
  assert.deepEqual(raised.properties[37],{owner:'a',level:1,building:'house'});
  const shot=angelSideRedevelopment(rebuilt,{id:rebuilt.motion.serial,phase:.44});
  assert.deepEqual([shot.stage,shot.old,shot.next],['clear',0,0]);
  assert.ok(angelTransaction(raised,{...raised.motion.fx,id:raised.motion.serial,phase:.45}).height>.01);
  assert.ok(!ops.some(a=>/destroy|remove|demolish/.test(a.type)));
 }
});
