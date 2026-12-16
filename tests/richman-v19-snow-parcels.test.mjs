import test from 'node:test';
import assert from 'node:assert/strict';
import {boardFor,routes} from '../public/richman/next/catalog.mjs';
import {act,tick,createGame,legalActions} from '../public/richman/next/engine.mjs';
import {edgeList} from '../public/richman/next/island.mjs';
import {worldTile,cameraIntent} from '../public/richman/next/board-projection.mjs';
import {distanceToHarborRoad} from '../public/richman/next/harbor-side-plots.mjs';
import {snowSurface,snowSidePlots,addSnowSiteFootings,SNOW_PIER_DECOR} from '../public/richman/next/snow-side-plots.mjs';
import {sideBoardLayout,sideRoadPad} from '../public/richman/next/side-board-layout.mjs';
import {describeAngelEstate} from '../public/richman/next/angel-houses.mjs';
import {angelTransaction} from '../public/richman/next/angel-transaction.mjs';
import {angelSideRedevelopment} from '../public/richman/next/angel-side-construction.mjs';
import {createSnowRailTerrain} from '../public/richman/next/snow-rail-terrain.mjs';
import {T} from '../public/richman/next/model-pack.mjs';
const seed=(mode='free',campaign=false)=>createGame({seats:[{id:'a',name:'岚舟',avatar:0},{id:'b',name:'绒团',avatar:1}],mapId:'snow',mode,seed:916,now:1700,settings:{campaign,cards:0}});
test('authored grades, both branches and station sites remain separate across both Snow layouts, no ridge topology reused',()=>{
 for(const mode of ['free','brawl'])for(const edition of [undefined,4]){
  const g={mode,edition,mapId:'snow'},m=boardFor(g),p=sideBoardLayout('snow',m);
  const n=mode==='free'?31:0,sites=mode==='free'?43:6;
  assert.equal(m.tiles.length,43);assert.equal(p.rows.length,sites);
  assert.equal(p.rows.filter(s=>s.role==='plot').length,n);
  assert.deepEqual(m.paths.map(q=>q.nodes),[[3,36,37,38,39,13],[18,40,41,42,28]]);
  assert.deepEqual(m.mech.stations,[3,13,24]);
  assert.deepEqual(m.mech.links,[[3,13],[13,24],[24,3]]);
  assert.equal(edgeList(m).length,45);
  assert.deepEqual(routes(m,3,1),[4,36]);assert.deepEqual(routes(m,18,1),[19,40]);
  assert.equal(cameraIntent(g),44);assert.equal(cameraIntent({...g,pending:{kind:'route'}}),53);
  for(const s of p.rows){
   const tile=m.tiles[s.id],pad=sideRoadPad(g.mapId,tile);
   assert.deepEqual([pad.x,pad.z],worldTile(tile));assert.deepEqual(s.road,worldTile(tile));
   assert.ok(distanceToHarborRoad(m,[s.x,s.z,s.hx,s.hz])>=.905);
   assert.ok(s.rests.every(r=>s.y>=r.y+.034));
   assert.ok(p.rows.filter(r=>r.id!==s.id).every(r=>Math.hypot(Math.max(0,Math.abs(r.x-s.x)-r.hx-s.hx),Math.max(0,Math.abs(r.z-s.z)-r.hz-s.hz))>=.154));
   if(s.role!=='plot')continue;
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
  assert.deepEqual(p.rows.filter(s=>s.type==='station').map(s=>[s.id,s.high]),[[3,.34],[13,.1],[24,.21]]);
 }
});
test('a full frozen shelf, three marginal ones and padded outer stations use their actual Snow terrain',()=>{
 const m=boardFor(seed()),p=snowSidePlots(m);
 assert.deepEqual(p.rows.filter(s=>s.ice===5).map(s=>s.id),[37]);
 assert.deepEqual(p.rows.filter(s=>s.ice>0&&s.ice<5).map(s=>s.id),[36,38,39]);
 assert.ok(snowSurface(m,-.34,-2.20).ice>.95);
 assert.ok(snowSurface(m,16.6,11.3).land<.01);
 const a=[];
 addSnowSiteFootings({add:(w,h,d,P)=>a.push({w,h,d,P})},{rows:[p.sites.get(37)]});
 const legs=a.filter(o=>o.w<.12);assert.equal(legs.length,4);
 assert.ok(legs.every(o=>o.P[1]-o.h*.5<snowSurface(m,o.P[0],o.P[2]).y));
 const mesh=createSnowRailTerrain(T,m);
 assert.ok(mesh.children[0].geometry.index.count<70*58*6,'culled rectangular outside sea');
 assert.ok(mesh.children[0].geometry.index.count>13000);
 mesh.userData.dispose();
 for(const [_id,[x,z]] of SNOW_PIER_DECOR)assert.ok(distanceToHarborRoad(m,[x,z,.5,.5])>.90);
});
test('Snow real 300 fare belongs only to modern rules and preserves old destinations and logical grades',()=>{
 for(const campaign of [false,true]){
  const g=seed('free',campaign);g.players[0].position=2;g.players[0].nextRoll=1;g.spirits=[];g.players[0].hand=[];
  let a=act(g,'a',{type:'roll'},1800);
  while(a.motion)a=tick(a,a.motion.end+1);
  assert.equal(a.players[0].position,3);
  if(campaign){
   assert.deepEqual(a.pending.to,[13,24]);assert.equal(a.pending.fare,300);
   const before=a.players[0].cash,t=act(a,'a',{type:'transport',tile:13},a.stateUntil??5500);
   assert.equal(t.players[0].position,13);assert.equal(t.players[0].cash,before-300);
  }else assert.ok(!legalActions(a,'a').some(x=>x.type==='transport'));
 }
});
test('Snow uses its own legal ice-plot rebuild and build motion, holding original value and ownership',()=>{
 for(const campaign of [false,true]){
  const g=seed('free',campaign);g.players[0].position=36;g.players[0].hand=['rebuild','build'];g.spirits=[];
  g.properties[36]={owner:'a',level:0,building:'house'};
  g.properties[37]={owner:'b',level:2,building:'house'};
  const ops=legalActions(g,'a'),r=ops.find(a=>a.type==='card'&&a.index===0&&a.tile===37),u=ops.find(a=>a.type==='card'&&a.index===1&&a.tile===36);
  const rebuilt=act(g,'a',r,1800),raised=act(g,'a',u,1800);
  assert.equal(rebuilt.motion.end-rebuilt.motion.start,960);
  assert.equal(rebuilt.players[0].cash,g.players[0].cash);
  assert.deepEqual(rebuilt.properties[37],{owner:'b',level:2,building:'park'});
  assert.deepEqual(raised.properties[36],{owner:'a',level:1,building:'house'});
  const shot=angelSideRedevelopment(rebuilt,{id:rebuilt.motion.serial,phase:.44});
  assert.deepEqual([shot.stage,shot.old,shot.next],['clear',0,0]);
  assert.ok(angelTransaction(raised,{...raised.motion.fx,id:raised.motion.serial,phase:.45}).height>.01);
  assert.ok(!ops.some(a=>/destroy|remove|demolish/.test(a.type)));
 }
});
