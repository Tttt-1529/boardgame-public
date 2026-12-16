import test from 'node:test';
import assert from 'node:assert/strict';
import {MAPS,boardFor,routes} from '../public/richman/next/catalog.mjs';
import {act,tick,createGame,legalActions,assertState} from '../public/richman/next/engine.mjs';
import {edgeList} from '../public/richman/next/island.mjs';
import {cameraIntent,worldTile} from '../public/richman/next/board-projection.mjs';
import {distanceToHarborRoad} from '../public/richman/next/harbor-side-plots.mjs';
import {sideBoardLayout,sideRoadPad} from '../public/richman/next/side-board-layout.mjs';
import {atlasEnabled} from '../public/richman/next/side-board-scope.mjs';
import {createAtlasGround,atlasRoad,atlasBases} from '../public/richman/next/atlas-terraces.mjs';
import {describeAngelEstate} from '../public/richman/next/angel-houses.mjs';
import {angelTransaction} from '../public/richman/next/angel-transaction.mjs';
import {angelSideRedevelopment} from '../public/richman/next/angel-side-construction.mjs';
import {T} from '../public/richman/next/model-pack.mjs';
const seed=(mapId,campaign=true)=>createGame({seats:[{id:'a',name:'岚舟',avatar:0},{id:'b',name:'绒团',avatar:1}],mapId,mode:'free',seed:916,now:1700,settings:{campaign,cards:0,talents:false,priceDays:8,limit:12}});
const plot=t=>['property','large'].includes(t.type);
const ids=Object.keys(MAPS);
for(const mapId of ids){
 test(mapId+' | ordinary / expansion / brawl: each eligible site, original walk and 3D projection',()=>{
  for(const [mode,edition] of [['free',undefined],['free',4],['brawl',4]]){
   const g={mapId,mode,edition},m=boardFor(g),p=sideBoardLayout(mapId,m);
   assert.ok(p);assert.equal(cameraIntent(g),44);assert.equal(cameraIntent({...g,pending:{kind:'route'}}),53);
   assert.equal(p.rows.length,p.sites.size);
   assert.deepEqual(p.rows.map(s=>s.id).sort((a,b)=>a-b),m.tiles.filter(t=>!['supply','hazard'].includes(t.type)).map(t=>t.id));
   assert.deepEqual(p.rows.filter(s=>s.role==='plot').map(s=>s.id).sort((a,b)=>a-b),m.tiles.filter(plot).map(t=>t.id));
   for(const s of p.rows){
    const gap=distanceToHarborRoad(m,[s.x,s.z,s.hx,s.hz]);
    assert.ok(gap>=(atlasEnabled(mapId)?.912:.879),mapId+':'+s.id+' gap='+gap);
    if(!atlasEnabled(mapId))continue;
    assert.ok(s.rests.every(r=>r.y+.08<=s.y));
    assert.ok(p.rows.filter(x=>x!==s).every(q=>Math.hypot(Math.max(0,Math.abs(q.x-s.x)-q.hx-s.hx),Math.max(0,Math.abs(q.z-s.z)-q.hz-s.hz))>=.162));
    const tile=m.tiles[s.id],pad=sideRoadPad(mapId,tile);
    assert.deepEqual([pad.x,pad.z],worldTile(tile));assert.deepEqual(s.road,worldTile(tile));
    assert.ok(pad.y>tile.elevation);
    if(s.role==='venue')continue;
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
 if(!atlasEnabled(mapId))continue;
 test(mapId+' | grade, road orientation, physical support and the original branch graph',()=>{
  for(const mode of ['free','brawl']){
   const m=boardFor({mapId,mode}),p=sideBoardLayout(mapId,m),old=JSON.stringify(m),objects=[];
   const batch={add(w,h,d,pt,c){
    assert.ok([w,h,d,...pt,c].every(Number.isFinite));assert.ok(w>0&&h>0&&d>0);
    const q={w,h,d,pt,quaternion:new T.Quaternion()};objects.push(q);return q;
   }};
   atlasBases(batch,p);
   for(const {pt,w,d} of objects)assert.ok(distanceToHarborRoad(m,[pt[0],pt[2],w*.5,d*.5])>.91);
   const before=objects.length;
   const point=i=>{const t=m.tiles[i],[x,z]=worldTile(t);return new T.Vector3(x,t.elevation+.197,z);};
   const roads=edgeList(m).map(({a,b,path})=>atlasRoad(T,batch,m,a,b,path,point(a),point(b)));
   assert.equal(roads.length,m.tiles.length+m.paths.length);assert.ok(roads.some(r=>r.stilts>0));
   for(const o of objects.slice(before)){
    const up=new T.Vector3(0,1,0).applyQuaternion(o.quaternion);
    assert.ok(up.y>.78,'banked or upside-down segment');
   }
   if(mapId==='water')assert.ok(roads.some(r=>r.wet>0&&r.stilts>0));
   for(const p of m.paths)assert.ok(routes(m,p.nodes[0],1).includes(p.nodes[1]));
   const env=createAtlasGround(T,m),geo=env.children[0].geometry;
   assert.ok(geo.attributes.position.array.every(Number.isFinite));
   assert.equal(geo.attributes.color.count,geo.attributes.position.count);
   env.userData.dispose();assert.equal(JSON.stringify(m),old);
  }
 });
 test(mapId+' | legal build, tear-down, low-motion and owner identity',()=>{
  for(const campaign of [false,true]){
   const g=seed(mapId,campaign);g.players[0].position=17;g.players[0].hand=['rebuild','build'];g.spirits=[];
   g.properties[17]={owner:'a',level:0,building:'house'};g.properties[18]={owner:'b',level:2,building:'house'};assertState(g);
   const ops=legalActions(g,'a'),r=ops.find(x=>x.type==='card'&&x.index===0&&x.tile===18),u=ops.find(x=>x.type==='card'&&x.index===1&&x.tile===17);
   assert.ok(r&&u);const built=act(g,'a',u,1800),rebuilt=act(g,'a',r,1800);
   assert.deepEqual(built.properties[17],{owner:'a',level:1,building:'house'});
   assert.ok(angelTransaction(built,{...built.motion.fx,id:built.motion.serial,phase:.45}).height>.01);
   assert.equal(rebuilt.motion.end-rebuilt.motion.start,960);assert.equal(rebuilt.players[0].cash,g.players[0].cash);
   assert.deepEqual(rebuilt.properties[18],{owner:'b',level:2,building:'park'});
   const cue={id:rebuilt.motion.serial,phase:.44},cut=angelSideRedevelopment(rebuilt,cue);
   assert.deepEqual([cut.stage,cut.old,cut.next],['clear',0,0]);
   assert.equal(angelSideRedevelopment(rebuilt,cue,{reduced:true}),null);
   assert.throws(()=>act(g,'b',r,1800));
  }
 });
}
test('Cloud original fare and both lifts in both directions; reject the other pair',()=>{
 for(const [origin,target] of [[2,36],[36,2],[20,41],[41,20]]){
  const g=seed('cloud');g.players[0].position=origin-1;g.players[0].nextRoll=1;g.spirits=[];g.trader.position=4;
  let a=act(g,'a',{type:'roll'},1800);while(a.motion)a=tick(a,a.motion.end+1);
  assert.equal(a.pending.kind,'transport');assert.deepEqual(a.pending.to,[target]);assert.equal(a.pending.fare,220);
  assert.throws(()=>act(a,'a',{type:'transport',tile:target===2?20:2},5000));
  const paid=act(a,'a',{type:'transport',tile:target},5000);
  assert.equal(paid.players[0].position,target);assert.equal(paid.players[0].cash,a.players[0].cash-220);
 }
});
