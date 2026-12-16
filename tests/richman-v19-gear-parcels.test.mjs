import test from 'node:test';
import assert from 'node:assert/strict';
import {boardFor,routes} from '../public/richman/next/catalog.mjs';
import {act,tick,createGame,legalActions} from '../public/richman/next/engine.mjs';
import {edgeList,routeOpen} from '../public/richman/next/island.mjs';
import {worldTile,cameraIntent} from '../public/richman/next/board-projection.mjs';
import {distanceToHarborRoad} from '../public/richman/next/harbor-side-plots.mjs';
import {gearSurface,gearDetent,gearControls,gearSidePlots,gearWalkPad,addGearSiteFoundations,gearFoundry,GEAR_CENTER,GEAR_FOUNDRY} from '../public/richman/next/gear-side-plots.mjs';
import {createGearFoundryFloor} from '../public/richman/next/gear-foundry-floor.mjs';
import {sideBoardLayout} from '../public/richman/next/side-board-layout.mjs';
import {describeAngelEstate} from '../public/richman/next/angel-houses.mjs';
import {angelTransaction} from '../public/richman/next/angel-transaction.mjs';
import {angelSideRedevelopment} from '../public/richman/next/angel-side-construction.mjs';
import {T} from '../public/richman/next/model-pack.mjs';
const seed=(mode='free',campaign=false)=>createGame({seats:[{id:'a',name:'岚舟',avatar:0},{id:'b',name:'绒团',avatar:1}],mapId:'mechanic',mode,seed:916,now:1700,settings:{campaign,cards:0}});
test('both Mechanic states share the union survey and never consume new road width for property or fixed control houses',()=>{
 for(const mode of ['free','brawl'])for(const edition of [undefined,4]){
  const game={mode,edition,mapId:'mechanic'},m=boardFor(game),plan=sideBoardLayout('mechanic',m),union=edgeList(m);
  const [n,sites]=mode==='free'?[35,48]:[0,6];
  assert.equal(m.tiles.length,48);assert.equal(plan.rows.length,sites);
  assert.equal(plan.rows.filter(s=>s.role==='plot').length,n);
  assert.deepEqual(m.paths.map(q=>q.nodes),[[34,36,37,38,39,40,15],[6,41,42,43,44,24],[9,45,46,47,14]]);
  assert.deepEqual(m.mech.switches,[4,23,31]);
  assert.equal(union.length,51);
  assert.deepEqual([false,true].map(v=>union.filter(r=>r.kind!=='hidden'||r.closedWhen!==v).length),[46,45]);
  assert.equal(cameraIntent(game),44);assert.equal(cameraIntent({...game,pending:{kind:'route'}}),53);
  for(const s of plan.rows){
   const t=m.tiles[s.id],pad=gearWalkPad(t);
   assert.deepEqual([pad.x,pad.z],worldTile(t));assert.deepEqual(s.road,worldTile(t));
   assert.ok(Math.abs(pad.y-(t.elevation+.272))<1e-8);
   assert.ok(distanceToHarborRoad(m,[s.x,s.z,s.hx,s.hz])>=(mode==='free'?.912:.924));
   assert.ok(s.rests.every(p=>s.y>=p.y+.061));
   assert.ok(plan.rows.filter(r=>r.id!==s.id).every(r=>Math.hypot(Math.max(0,Math.abs(r.x-s.x)-r.hx-s.hx),Math.max(0,Math.abs(r.z-s.z)-r.hz-s.hz))>=.184));
   assert.ok(GEAR_FOUNDRY.every(([x,z,w,d])=>Math.abs(x-s.x)>s.hx+w||Math.abs(z-s.z)>s.hz+d));
   if(s.role==='venue'){assert.ok(!['property','large','hazard','supply'].includes(t.type));continue;}
   for(const level of [0,1,2,3,4])for(const building of ['house','energy','hotel','bookstore','mall','park']){
    let outline=0,seat=0;
    describeAngelEstate({tile:s.id,x:s.x,y:s.y,z:s.z,scale:s.scale,tileType:s.type,sideLot:true,color:'#56C9FF',level,building},(kind,mat,P,D,_r,_s,color)=>{
     const [x,_y,z]=P,[w,_h,d]=D,k=kind==='barrel'||kind==='top'?1:.5;
     assert.ok(Math.abs(s.x-x)+w*k<=s.hx+1e-6&&Math.abs(s.z-z)+d*k<=s.hz+1e-6);
     if(kind==='dash-plot')outline++;if(mat==='plaque'&&color==='#56C9FF')seat++;
    });
    assert.equal(outline,level===0?1:0);assert.ok(seat);
   }
  }
 }
});
test('the original plan-view intersection cannot switch beams and the closed path still exits for existing occupants',()=>{
 const m=boardFor(seed('brawl',true));
 assert.deepEqual([false,true].map(mo=>m.paths.map(p=>routeOpen(p,mo))),[[true,false,true],[false,true,true]]);
 assert.deepEqual([false,true].map(mo=>[34,6,9].map(t=>routes(m,t,1,mo))),[[[35,36],[7],[10,45]],[[35],[7,41],[10,45]]]);
 assert.deepEqual([false,true].map(mo=>[15,24,14].map(t=>routes(m,t,-1,mo))),[[[14,40],[23],[13,47]],[[14],[23,44],[13,47]]]);
 assert.deepEqual([false,true].map(mo=>[38,42].map(t=>routes(m,t,1,mo))),[[[39],[43]],[[39],[43]]]);
 const [a,b,c,d]=[38,39,42,43].map(i=>worldTile(m.tiles[i]));
 const ux=b[0]-a[0],uz=b[1]-a[1],vx=d[0]-c[0],vz=d[1]-c[1],det=ux*vz-uz*vx;
 const t=((c[0]-a[0])*vz-(c[1]-a[1])*vx)/det,s=((c[0]-a[0])*uz-(c[1]-a[1])*ux)/det;
 assert.ok(t>0&&t<1&&s>0&&s<1);assert.ok(Math.hypot(a[0]+t*ux-GEAR_CENTER[0],a[1]+t*uz-GEAR_CENTER[1])<.001);
 const ordinate=(i,j,v)=>m.tiles[i].elevation+(m.tiles[j].elevation-m.tiles[i].elevation)*v;
 assert.ok(Math.abs(ordinate(38,39,t)-ordinate(42,43,s))<.031);
});
test('the real toggle stays 780ms and legacy still reverses direction, without creating a transferable crossroads',()=>{
 for(const campaign of [false,true])for(const old of [false,true])for(const spot of [4,23,31]){
  const g=seed('brawl',campaign);g.players[0].position=spot-1;g.players[0].nextRoll=1;g.players[1].position=37;g.spirits=[];g.players[0].hand=[];g.mechanism=old;
  let s=act(g,'a',{type:'roll'},1800);
  while(s.motion)s=tick(s,s.motion.end+1);
  assert.equal(s.pending.kind,'switch');assert.equal(s.players[0].position,spot);
  const t=act(s,'a',legalActions(s,'a').find(q=>q.type==='toggle'),s.stateUntil??5500);
  assert.equal(t.mechanism,!old);assert.equal(t.players[0].dir,campaign?1:-1);
  assert.equal(t.motion.end-t.motion.start,780);assert.equal(t.motion.fx.key,'reverse');
  assert.equal(t.players[1].position,37);assert.deepEqual(t.properties,g.properties);
 }
});
test('surveyed props, site legs and under-deck gear keep the walk clear, with closed pads visibly distinct',()=>{
 const m=boardFor(seed()),p=gearSidePlots(m),parts=[];
 const batch={add:(w,h,d,P)=>parts.push({w,h,d,P})};
 const a=gearControls(batch,p,false),b=gearControls(batch,p,true);addGearSiteFoundations(batch,p);gearFoundry(batch,m);
 assert.deepEqual(a.map(s=>s[0]),[4,23,31]);
 assert.deepEqual(a.map(s=>s.slice(0,5)),b.map(s=>s.slice(0,5)));
 assert.ok(parts.every(p=>distanceToHarborRoad(m,[p.P[0],p.P[2],p.w*.5,p.d*.5])>=.912));
 assert.ok(parts.some(o=>o.h>.25));
 assert.notEqual(gearWalkPad(m.tiles[38],true).tone,gearWalkPad(m.tiles[38],false).tone);
 assert.ok(gearSurface(m,...GEAR_CENTER).y<-.39);
 const floor=createGearFoundryFloor(T,m),g=floor.children[0].geometry,points=g.attributes.position.count;
 assert.ok(points>87*69&&points<9000);assert.ok(floor.children.length===5);
 for(const object of floor.children.slice(1)){
  object.updateMatrixWorld();assert.ok(new T.Box3().setFromObject(object).max.y<.36);
 }
 floor.userData.dispose();
});
test('all current legal property animations work on the correct stationary Gear side lots',()=>{
 for(const campaign of [false,true])for(const vertical of [false,true]){
  const g=seed('free',campaign);g.mechanism=vertical;g.players[0].position=36;g.players[0].hand=['rebuild','build'];g.spirits=[];
  g.properties[36]={owner:'a',level:0,building:'house'};g.properties[37]={owner:'b',level:2,building:'house'};
  const ops=legalActions(g,'a'),r=ops.find(a=>a.type==='card'&&a.index===0&&a.tile===37),u=ops.find(a=>a.type==='card'&&a.index===1&&a.tile===36);
  const raised=act(g,'a',u,1800);
  assert.deepEqual(raised.properties[36],{owner:'a',level:1,building:'house'});
  assert.ok(angelTransaction(raised,{...raised.motion.fx,id:raised.motion.serial,phase:.45}).height>.01);
  if(campaign&&vertical){
   // Expanded classic retains its route-dependent targeting range. This
   // test must not make an unauthorized opposing plot reachable.
   assert.equal(r,undefined);
   assert.throws(()=>act(g,'a',{type:'card',index:0,tile:37},1800),/不是当前可执行的操作/);
   continue;
  }
  const rebuilt=act(g,'a',r,1800);
  assert.equal(rebuilt.motion.end-rebuilt.motion.start,960);
  assert.equal(rebuilt.players[0].cash,g.players[0].cash);
  assert.deepEqual(rebuilt.properties[37],{owner:'b',level:2,building:'park'});
  const shot=angelSideRedevelopment(rebuilt,{id:rebuilt.motion.serial,phase:.44});
  assert.deepEqual([shot.stage,shot.old,shot.next],['clear',0,0]);
 }
});

test('under-deck detent animates only confirmed gear switch in the existing window, low motion settles without replay',()=>{
 for(const vertical of [false,true]){
  const g={mechanism:vertical,motion:{fx:{key:'reverse',tile:23,variant:vertical?'open':'closed'}}};
  const end=vertical?Math.PI*.5:0;
  assert.equal(gearDetent(g,.08),Math.PI*.5-end);
  assert.equal(gearDetent(g,.91),end);
  assert.ok(gearDetent(g,.50)>.65&&gearDetent(g,.50)<1.0);
  assert.equal(gearDetent(g,.50,{reduced:true}),end);
  assert.equal(gearDetent({...g,motion:null},.50),end);
  assert.equal(gearDetent({...g,motion:{fx:{key:'reverse',tile:23}}},.50),end);
 }
});
