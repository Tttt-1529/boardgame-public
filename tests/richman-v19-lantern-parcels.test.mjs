import test from 'node:test';
import assert from 'node:assert/strict';
import {boardFor,routes} from '../public/richman/next/catalog.mjs';
import {act,tick,createGame,legalActions} from '../public/richman/next/engine.mjs';
import {edgeList} from '../public/richman/next/island.mjs';
import {worldTile,cameraIntent} from '../public/richman/next/board-projection.mjs';
import {distanceToHarborRoad} from '../public/richman/next/harbor-side-plots.mjs';
import {lanternSurface,lanternGates,lanternStreetBays,lanternSidePlots,lanternWalkPad,addLanternSideBases,LANTERN_CANAL,LANTERN_LANES,LANTERN_GATE_IDS,LANTERN_STREET_BAYS} from '../public/richman/next/lantern-side-plots.mjs';
import {createLanternNightscape} from '../public/richman/next/lantern-nightscape.mjs';
import {sideBoardLayout} from '../public/richman/next/side-board-layout.mjs';
import {describeAngelEstate} from '../public/richman/next/angel-houses.mjs';
import {angelTransaction} from '../public/richman/next/angel-transaction.mjs';
import {angelSideRedevelopment} from '../public/richman/next/angel-side-construction.mjs';
import {T} from '../public/richman/next/model-pack.mjs';
const seed=(mode='free',campaign=true)=>createGame({seats:[{id:'a',name:'岚舟',avatar:0},{id:'b',name:'绒团',avatar:1}],mapId:'sleepless',mode,seed:916,now:1700,settings:{campaign,cards:0,talents:false,priceDays:8,limit:12}});
test('all Lantern street road, canal, venue and property envelopes checked for both actual night pairings and full modes',()=>{
 for(const mode of ['free','brawl'])for(const edition of [undefined,4]){
  const game={mode,edition,mapId:'sleepless'},map=boardFor(game),p=sideBoardLayout('sleepless',map);
  assert.equal(map.tiles.length,47);assert.equal(edgeList(map).length,49);
  assert.equal(p.rows.length,mode==='free'?47:7);
  assert.equal(p.rows.filter(s=>s.role==='plot').length,mode==='free'?32:0);
  assert.deepEqual(map.paths.map(q=>q.nodes),[[2,36,37,38,39,40,41,14],[23,42,43,44,45,46,31]]);
  assert.deepEqual(map.mech.stations,[2,13,22,31]);assert.deepEqual(map.mech.links,LANTERN_LANES[0]);
  assert.deepEqual([false,true].map(z=>[routes(map,2,1,z),routes(map,23,1,z)]),[[[3,36],[24,42]],[[3,36],[24,42]]]);
  assert.equal(cameraIntent(game),44);assert.equal(cameraIntent({...game,pending:{kind:'route'}}),53);
  for(const s of p.rows){
   const tile=map.tiles[s.id],old=worldTile(tile),day=lanternWalkPad(tile,false),night=lanternWalkPad(tile,true);
   assert.deepEqual([day.x,day.z],old);assert.deepEqual(s.road,old);
   assert.deepEqual([night.x,night.y,night.z],[day.x,day.y,day.z]);
   assert.ok(distanceToHarborRoad(map,[s.x,s.z,s.hx,s.hz])>=(mode==='free'?.913:.914));
   assert.ok(s.rests.every(r=>s.y>=r.y+.052));
   assert.ok(p.rows.filter(q=>q!==s).every(q=>Math.hypot(Math.max(0,Math.abs(q.x-s.x)-q.hx-s.hx),Math.max(0,Math.abs(q.z-s.z)-q.hz-s.hz))>=.167));
   if(s.role==='venue'){assert.ok(!['property','large','hazard','supply'].includes(tile.type));continue;}
   for(const level of [0,1,2,3,4])for(const building of ['house','energy','hotel','bookstore','mall','park']){
    let rim=0,seat=0;
    describeAngelEstate({tile:s.id,x:s.x,y:s.y,z:s.z,scale:s.scale,tileType:s.type,sideLot:true,color:'#FF7769',level,building},(kind,mat,P,D,_r,_s,color)=>{
     const [x,_y,z]=P,[w,_h,d]=D,k=kind==='barrel'||kind==='top'?1:.5;
     assert.ok(Math.abs(s.x-x)+w*k<=s.hx+1e-6&&Math.abs(s.z-z)+d*k<=s.hz+1e-6);
     if(kind==='dash-plot')rim++;if(mat==='plaque'&&color==='#FF7769')seat++;
    });
    assert.equal(rim,level===0?1:0);assert.ok(seat);
   }
  }
 }
});
test('real turn boundary toggles night and daylight back, and every original directed fare rejects the wrong pairing',()=>{
 for(const day of [2,5]){
  const g=seed();g.actor='b';g.turnIndex=1;g.round=day;g.mechanism=day===5;g.players[1].position=31;g.players[1].nextRoll=1;g.spirits=[];g.trader.position=4;
  let z=act(g,'b',{type:'roll'},1800);
  while(z.motion)z=tick(z,z.motion.end+1);
  assert.deepEqual([z.round,z.actor,z.mechanism],[day+1,'a',day===2]);
  assert.ok(z.history.some(e=>e.text.includes('昼夜交替')));
 }
 for(const night of [false,true])for(const origin of LANTERN_GATE_IDS){
  const target=LANTERN_LANES[night?1:0].find(pair=>pair.includes(origin)).find(v=>v!==origin);
  const g=seed();g.mechanism=night;g.players[0].position=origin-1;g.players[0].nextRoll=1;g.spirits=[];g.trader.position=4;
  let a=act(g,'a',{type:'roll'},1800);while(a.motion)a=tick(a,a.motion.end+1);
  assert.equal(a.pending.kind,'transport');assert.deepEqual(a.pending.to,[target]);assert.equal(a.pending.fare,180);
  const wrong=LANTERN_GATE_IDS.find(id=>id!==origin&&id!==target);
  assert.throws(()=>act(a,'a',{type:'transport',tile:wrong},5000),/不是当前可执行的操作/);
  const paid=act(a,'a',{type:'transport',tile:target},5000);
  assert.equal(paid.players[0].position,target);assert.equal(paid.players[0].cash,a.players[0].cash-180);assert.equal(paid.motion.end-paid.motion.start,860);
 }
 const old=seed('free',false);old.players[0].position=1;old.players[0].nextRoll=1;old.spirits=[];
 let settled=act(old,'a',{type:'roll'},1800);while(settled.motion)settled=tick(settled,settled.motion.end+1);
 assert.equal(settled.players[0].position,2);assert.ok(!legalActions(settled,'a').some(x=>x.type==='transport'));
});
test('day and night change actual ground buffer and local lantern caps without changing site locations or route bounds',()=>{
 const m=boardFor(seed()),p=lanternSidePlots(m),[x,z]=LANTERN_CANAL,f=lanternSurface(m,x,z);
 assert.ok(f.stream>.95&&f.y<-.221);assert.ok(lanternSurface(m,16.9,-12.95).land<.015);
 const records=[];
 const batch={add:(w,h,d,P,col)=>records.push({w,h,d,P,col})};
 const day=lanternGates(batch,p,false),night=lanternGates(batch,p,true);
 assert.deepEqual(day.map(h=>h.slice(0,5)),night.map(h=>h.slice(0,5)));
 assert.deepEqual(day.map(h=>h[0]),[2,13,22,31]);assert.ok(night.every(h=>h[5]==='warm-lit'));
 assert.notDeepEqual(records.slice(0,64).map(p=>p.col),records.slice(64).map(p=>p.col));
 addLanternSideBases(batch,p);lanternStreetBays(batch,m,true);
 assert.ok(records.every(r=>distanceToHarborRoad(m,[r.P[0],r.P[2],r.w*.5,r.d*.5])>.913));
 assert.ok(LANTERN_STREET_BAYS.every(b=>distanceToHarborRoad(m,b)>.913));
 const env=createLanternNightscape(T,m),geom=env.children[0].geometry,dayColor=geom.attributes.color;
 assert.equal(env.userData.halos(),0);env.userData.setNight(true);assert.equal(env.userData.halos(),4);assert.notEqual(geom.attributes.color,dayColor);
 const pos=geom.attributes.position;
 env.userData.setNight(false);assert.equal(env.userData.halos(),0);assert.equal(geom.attributes.color,dayColor);assert.equal(geom.attributes.position,pos);
 env.userData.dispose();
});
test('legal Lantern upgrades and demolition only use the original result, regardless of light phase',()=>{
 for(const night of [false,true]){
  const g=seed();g.mechanism=night;g.players[0].position=42;g.players[0].hand=['rebuild','build'];g.spirits=[];
  g.properties[42]={owner:'a',level:0,building:'house'};g.properties[43]={owner:'b',level:2,building:'house'};
  const ops=legalActions(g,'a'),r=ops.find(x=>x.type==='card'&&x.index===0&&x.tile===43),u=ops.find(x=>x.type==='card'&&x.index===1&&x.tile===42);
  const built=act(g,'a',u,1800),rebuilt=act(g,'a',r,1800);
  assert.deepEqual(built.properties[42],{owner:'a',level:1,building:'house'});assert.ok(angelTransaction(built,{...built.motion.fx,id:built.motion.serial,phase:.45}).height>.01);
  assert.equal(rebuilt.motion.end-rebuilt.motion.start,960);assert.equal(rebuilt.players[0].cash,g.players[0].cash);assert.deepEqual(rebuilt.properties[43],{owner:'b',level:2,building:'park'});
  const cut=angelSideRedevelopment(rebuilt,{id:rebuilt.motion.serial,phase:.44});assert.deepEqual([cut.stage,cut.old,cut.next],['clear',0,0]);
 }
});
