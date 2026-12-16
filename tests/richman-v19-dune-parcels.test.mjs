import test from 'node:test';
import assert from 'node:assert/strict';
import {boardFor,routes} from '../public/richman/next/catalog.mjs';
import {act,tick,createGame,legalActions} from '../public/richman/next/engine.mjs';
import {edgeList} from '../public/richman/next/island.mjs';
import {worldTile,cameraIntent} from '../public/richman/next/board-projection.mjs';
import {distanceToHarborRoad} from '../public/richman/next/harbor-side-plots.mjs';
import {duneSurface,duneSidePlots,duneStormAnchor,duneWalkPad,addDuneSideBases,DUNE_WEATHER,DUNE_OASIS,DUNE_DECOR} from '../public/richman/next/dune-side-plots.mjs';
import {createDuneSandscape} from '../public/richman/next/dune-sandscape.mjs';
import {sideBoardLayout} from '../public/richman/next/side-board-layout.mjs';
import {describeAngelEstate} from '../public/richman/next/angel-houses.mjs';
import {angelTransaction} from '../public/richman/next/angel-transaction.mjs';
import {angelSideRedevelopment} from '../public/richman/next/angel-side-construction.mjs';
import {angelParcelPairs} from '../public/richman/next/angel-parcel-pairings.mjs';
import {T} from '../public/richman/next/model-pack.mjs';
const seed=(mode='free',campaign=false,talents=false)=>createGame({seats:[{id:'a',name:'岚舟',avatar:0},{id:'b',name:'绒团',avatar:1}],mapId:'desert',mode,seed:916,now:1700,settings:{campaign,cards:0,talents,priceDays:8}});
test('all original two Sandstorm branches and 48 edges are independent of each of six weather markers and all parcels',()=>{
 for(const mode of ['free','brawl'])for(const edition of [undefined,4]){
  const g={mode,edition,mapId:'desert'},m=boardFor(g),plan=sideBoardLayout('desert',m),e=edgeList(m);
  const [plots,fixed]=mode==='free'?[33,10]:[0,3];
  assert.equal(m.tiles.length,46);assert.equal(e.length,48);assert.equal(plan.rows.length,plots+fixed);
  assert.equal(plan.rows.filter(s=>s.role==='plot').length,plots);assert.equal(plan.rows.filter(s=>s.role==='venue').length,fixed);
  assert.deepEqual(m.paths.map(p=>p.nodes),[[3,35,36,37,38,39,40,16],[24,41,42,43,44,45,1]]);
  assert.deepEqual(m.mech.track,[6,12,17,21,27,32]);
  assert.equal(m.mech.interval,2);assert.equal(m.mech.damage,800);
  for(const [t,x,z] of DUNE_WEATHER){
   assert.deepEqual(routes(m,3,1,t%2===0),[4,35]);assert.deepEqual(routes(m,24,1,t%2===0),[25,41]);
   assert.ok(distanceToHarborRoad(m,[x,z,.72,.70])>.890);
   for(const s of plan.rows)assert.ok(Math.abs(x-s.x)>=.72+s.hx||Math.abs(z-s.z)>=.70+s.hz);
  }
  for(const s of plan.rows){
   const t=m.tiles[s.id],d=duneWalkPad(t);
   assert.deepEqual([d.x,d.z],worldTile(t));assert.deepEqual(s.road,worldTile(t));
   assert.ok(distanceToHarborRoad(m,[s.x,s.z,s.hx,s.hz])>=(mode==='free'?.913:.930));
   assert.ok(s.rests.every(r=>s.y>=r.y+.054));
   assert.ok(plan.rows.filter(p=>p!==s).every(p=>Math.hypot(Math.max(0,Math.abs(p.x-s.x)-p.hx-s.hx),Math.max(0,Math.abs(p.z-s.z)-p.hz-s.hz))>=.162));
   if(s.role==='venue'){assert.ok(!['property','large','hazard','supply'].includes(t.type));continue;}
   for(const level of [0,1,2,3,4])for(const building of ['house','energy','hotel','bookstore','mall','park']){
    let frame=0,seat=0;
    describeAngelEstate({tile:s.id,x:s.x,y:s.y,z:s.z,scale:s.scale,tileType:s.type,sideLot:true,color:'#56C9FF',level,building},(kind,mat,P,D,_r,_s,color)=>{
     const [x,_y,z]=P,[w,_h,d]=D,k=kind==='barrel'||kind==='top'?1:.5;
     assert.ok(Math.abs(s.x-x)+w*k<=s.hx+1e-6&&Math.abs(s.z-z)+d*k<=s.hz+1e-6);
     if(kind==='dash-plot')frame++;if(mat==='plaque'&&color==='#56C9FF')seat++;
    });
    assert.equal(frame,level===0?1:0);assert.ok(seat);
   }
  }
  assert.equal(cameraIntent(g),44);assert.equal(cameraIntent({...g,pending:{kind:'route'}}),53);
 }
});
test('Dune narrow bank holds real foundations and the off-road sand warning is stationary in reduced motion',()=>{
 const g=seed(),m=boardFor(g),p=duneSidePlots(m),[x,z]=DUNE_OASIS;
 const center=duneSurface(m,x,z);
 assert.ok(center.water>.93&&center.y<-.215);assert.ok(duneSurface(m,16.4,-12.5).land<.021);
 assert.deepEqual(p.rows.filter(s=>s.wet).map(s=>s.id),[28,29,30,42]);
 assert.equal(p.sites.get(42).wet,1);
 const a=[];addDuneSideBases({add:(w,h,d,P)=>a.push({w,h,d,P})},p);
 assert.ok(a.some(f=>f.h>.3));assert.ok(a.every(f=>distanceToHarborRoad(m,[f.P[0],f.P[2],f.w*.5,f.d*.5])>=.913));
 for(const [_key,[x,z]] of DUNE_DECOR)assert.ok(distanceToHarborRoad(m,[x,z,.41,.42])>.98);
 const layer=createDuneSandscape(T,m);assert.equal(layer.children.length,2);
 assert.ok(layer.children[0].geometry.attributes.position.count>(94+1)*(72+1));
 assert.equal(layer.userData.storm(undefined,4000,true),null);
 for(const [id] of DUNE_WEATHER){
  const t=duneStormAnchor(m,id),still=layer.userData.storm(id,4000,true),moving=layer.userData.storm(id,4000,false);
  assert.equal(t.id,id);assert.deepEqual(still.slice(0,4),moving.slice(0,4));assert.equal(still[4],.18);assert.notEqual(still[4],moving[4]);
  const bound=new T.Box3().setFromObject(layer.children[1],true);assert.ok(bound.max.x< t.x+.66&&bound.min.x>t.x-.66&&bound.max.z<t.z+.66&&bound.min.z>t.z-.66);
 }
 assert.deepEqual(angelParcelPairs(g,m,44,null).map(q=>q.tile),[22]);
 g.players[0].position=21;g.players[1].position=23;g.properties[22]={owner:'b',level:2,building:'house'};
 const pair=angelParcelPairs(g,m,44,null);
 assert.deepEqual(pair.map(q=>q.tile),[22]);assert.equal(pair[0].code,'22');assert.ok(pair[0].path.length);

 layer.userData.dispose();
});
test('weather advances on the existing round, costs exactly 800 apart from the static hazard, and never changes the owned tile',()=>{
 const g=seed('free',true);
 g.spirits=[];g.trader.position=18;g.actor='b';g.turnIndex=1;g.round=4;g.stormIndex=0;g.storm=6;
 g.players[0].position=11;g.players[0].hand=['remote'];g.players[0].nextRoll=1;
 g.players[1].position=5;g.players[1].hand=['remote'];g.players[1].nextRoll=1;
 g.properties[12]={owner:'a',level:2,building:'house'};
 let walk=act(g,'b',{type:'roll'},1800);
 walk=tick(walk,walk.motion.end+1);
 assert.deepEqual(walk.motion.path,[6]);assert.deepEqual(walk.motion.stepsFX,[{key:'fog',tile:6,amount:800,step:1}]);assert.equal(walk.players[1].cash,9200);
 let result=tick(walk,walk.motion.end+1);assert.equal(result.motion.fx.amount,1300);
 result=tick(result,result.motion.end+1);assert.deepEqual([result.round,result.storm,result.actor],[5,12,'a']);assert.equal(result.players[1].cash,7900);
 let after=act(result,'a',{type:'roll'},result.stateUntil??8200);after=tick(after,after.motion.end+1);
 assert.deepEqual(after.motion.path,[12]);assert.equal(after.motion.stepsFX[0].amount,800);assert.equal(after.players[0].cash,9200);
 after=tick(after,after.motion.end+1);assert.equal(after.pending.tile,12);assert.deepEqual(after.properties[12],g.properties[12]);
 const original=seed('free',false);assert.equal(original.storm,undefined);
 const shield=seed('free',true,true);
 shield.spirits=[];shield.actor='b';shield.turnIndex=1;shield.storm=6;shield.players[1].position=5;shield.players[1].nextRoll=1;shield.players[1].hand=['remote'];
 let blocked=act(shield,'b',{type:'roll'},1800);blocked=tick(blocked,blocked.motion.end+1);
 assert.deepEqual(blocked.motion.stepsFX,[{key:'block',tile:6,amount:0,step:1}]);assert.deepEqual(blocked.players[1].hand,['remote']);
});
test('legal build and rebuild stay on their authoritative Dune sites while the original route is unmodified',()=>{
 for(const campaign of [false,true]){
  const g=seed('free',campaign);g.players[0].position=42;g.players[0].hand=['rebuild','build'];g.spirits=[];
  g.properties[42]={owner:'a',level:0,building:'house'};g.properties[43]={owner:'b',level:2,building:'house'};
  const ops=legalActions(g,'a'),u=ops.find(x=>x.type==='card'&&x.index===1&&x.tile===42),r=ops.find(x=>x.type==='card'&&x.index===0&&x.tile===43);
  const built=act(g,'a',u,1800),rebuilt=act(g,'a',r,1800);
  assert.deepEqual(built.properties[42],{owner:'a',level:1,building:'house'});assert.ok(angelTransaction(built,{...built.motion.fx,id:built.motion.serial,phase:.45}).height>.01);
  assert.equal(rebuilt.motion.end-rebuilt.motion.start,960);assert.equal(rebuilt.players[0].cash,g.players[0].cash);assert.deepEqual(rebuilt.properties[43],{owner:'b',level:2,building:'park'});
  const shot=angelSideRedevelopment(rebuilt,{id:rebuilt.motion.serial,phase:.44});assert.deepEqual([shot.stage,shot.old,shot.next],['clear',0,0]);
 }
});
