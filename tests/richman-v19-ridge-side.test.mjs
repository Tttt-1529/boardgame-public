import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {boardFor,MAPS,routes} from '../public/richman/next/catalog.mjs';
import {createGame,act,legalActions} from '../public/richman/next/engine.mjs';
import {worldTile,cameraIntent} from '../public/richman/next/board-projection.mjs';
import {edgeList} from '../public/richman/next/island.mjs';
import {ridgeSidePlots,ridgeSurface,ridgePierDecor,addRidgeParcels} from '../public/richman/next/ridge-side-plots.mjs';
import {sideBoardLayout} from '../public/richman/next/side-board-layout.mjs';
import {distanceToHarborRoad} from '../public/richman/next/harbor-side-plots.mjs';
import {describeAngelEstate} from '../public/richman/next/angel-houses.mjs';
import {angelTransaction} from '../public/richman/next/angel-transaction.mjs';
import {angelSideRedevelopment} from '../public/richman/next/angel-side-construction.mjs';

const game=(mode='free',campaign=false)=>createGame({seats:[{id:'a',name:'岚舟',avatar:0},{id:'b',name:'绒团',avatar:1}],mapId:'ridge',mode,seed:916,now:1700,settings:{campaign,cards:0}});
test('Ridge main and inner paths, both existing bridges, and rules variants fit their independently authored 52 sites',()=>{
 for(const [mode,plots] of [['free',40],['brawl',0]])for(const edition of [undefined,4]){
  const g={mapId:'ridge',mode,edition},m=boardFor(g),p=ridgeSidePlots(m);
  assert.equal(m.tiles.length,52);assert.equal(edgeList(m).length,54);
  assert.deepEqual(edgeList(m).filter(e=>e.kind==='bridge').map(e=>[e.a,e.b]),[[3,36],[18,44]]);
  assert.deepEqual(routes(m,3,1),[4,36]);assert.deepEqual(routes(m,18,1),[19,44]);
  assert.equal(cameraIntent(g),44);assert.equal(cameraIntent({...g,pending:{kind:'route'}}),53);
  assert.equal(p.rows.filter(t=>t.role==='plot').length,plots);
  assert.equal(p.rows.filter(t=>t.role==='venue').length,12);
  for(const s of p.rows){
   assert.deepEqual(s.road,worldTile(m.tiles[s.id]));
   assert.ok(Math.abs(s.x)+s.hx<14.62&&Math.abs(s.z)+s.hz<10.81,s.id);
   assert.ok(distanceToHarborRoad(m,[s.x,s.z,s.hx,s.hz])>.92,'whole reserved rectangle vs all 54 edges: '+s.id);
   for(const q of p.rows.filter(r=>r.id!==s.id))assert.ok(Math.hypot(Math.max(0,Math.abs(s.x-q.x)-s.hx-q.hx),Math.max(0,Math.abs(s.z-q.z)-s.hz-q.hz))>=.153,s.id+':'+q.id);
   if(s.role!=='plot')continue;
   for(const level of [0,1,2,3,4])for(const building of ['house','park','hotel','energy','mall','bookstore']){
    let dash=0,color=0;
    describeAngelEstate({tile:s.id,x:s.x,y:s.y,z:s.z,scale:s.scale,tileType:s.type,sideLot:true,level,building,color:'#FBD052'},(k,m,P,D,_ra,_rb,C)=>{
     const [x,_y,z]=P,[w,_h,d]=D,f=k==='top'||k==='barrel'?1:.5;
     assert.ok(Math.abs(x-s.x)+w*f<=s.hx+1e-6&&Math.abs(z-s.z)+d*f<=s.hz+1e-6,'actual '+k+' '+s.id);
     if(k==='dash-plot')dash++;
     if(m==='plaque'&&C==='#FBD052')color++;
    });
    assert.equal(dash,level?0:1);assert.ok(color);
   }
  }
 }
 assert.equal(sideBoardLayout('cloud',boardFor({mapId:'ridge',mode:'free'})),null);
});
test('the three fully wet Ridge estates have separate dry decks and at least four physical posts',()=>{
 const a=ridgeSidePlots(boardFor(game())),b=ridgeSidePlots(boardFor(game('brawl')));
 assert.deepEqual(a.rows.filter(s=>s.wet===5).map(s=>s.id),[46,49,50]);
 assert.deepEqual(a.rows.filter(s=>s.wet>0&&s.wet<5).map(s=>s.id),[23,41,42,43,44,45,47,48,51]);
 assert.deepEqual(b.rows.filter(s=>s.wet>0).map(s=>s.id),[23,48]);
 assert.equal(ridgeSurface(0,.9).wet,true);assert.equal(ridgeSurface(6.9,1.1).wet,false);
 for(const s of a.rows.filter(q=>q.wet===5)){
  const pieces=[];addRidgeParcels({add:(w,h,d,p,c)=>pieces.push({w,h,d,p,c})},{rows:[s]});
  const legs=pieces.filter(q=>q.w<=.11&&q.d<=.12);
  assert.equal(legs.length,4);
  assert.ok(legs.every(q=>q.p[1]-q.h/2<-.19&&q.p[1]+q.h/2>ridgeSurface(q.p[0],q.p[2]).y));
  assert.ok(pieces[0].p[1]+pieces[0].h/2>ridgeSurface(s.x,s.z).y+.07);
 }
});
test('actual Ridge GLB scenery AABBs are clear of the wet ring and bridge rather than falling back under a pawn',async()=>{
 const {GLTFLoader}=await import('../public/magical-athlete/presentation-v49/GLTFLoader.js');
 const {T}=await import('../public/richman/next/model-pack.mjs');
 const m=boardFor(game());
 for(const [id,[x,z],_y,angle,k] of ridgePierDecor()){
  const f=await readFile(new URL('../public/richman/next/models/'+id+'.glb',import.meta.url)),o=(await new GLTFLoader().parseAsync(f.buffer.slice(f.byteOffset,f.byteOffset+f.byteLength),'')).scene;
  o.updateMatrixWorld(true);
  const p=new T.Box3().setFromObject(o),xs=[],zs=[];
  for(const u of [p.min.x,p.max.x])for(const v of [p.min.z,p.max.z]){
   xs.push(x+k*(u*Math.cos(angle)+v*Math.sin(angle)));zs.push(z+k*(v*Math.cos(angle)-u*Math.sin(angle)));
  }
  const [l,r,t,b]=[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)];
  assert.ok(distanceToHarborRoad(m,[(l+r)*.5,(t+b)*.5,(r-l)*.5,(b-t)*.5])>.62,id);
 }
});
test('Ridge valid construction / real remodel are presentation only; no arbitrary demolition, no duplicate action',()=>{
 for(const campaign of [false,true]){
  const g=game('free',campaign),pl=g.players[0];pl.position=45;g.players[1].position=44;pl.hand=['build','rebuild'];g.spirits=[];
  g.properties[45]={owner:'a',level:0,building:'house'};
  g.properties[46]={owner:'b',level:2,building:'house'};
  const cand=legalActions(g,'a'),build=cand.find(a=>a.type==='card'&&a.index===0&&a.tile===45),rebuild=cand.find(a=>a.type==='card'&&a.index===1&&a.tile===46);
  assert.ok(build&&rebuild);assert.ok(!cand.some(q=>/demolish|destroy|remove/.test(q.type)));
  const a=act(structuredClone(g),'a',build,1800),b=act(structuredClone(g),'a',rebuild,1800);
  assert.deepEqual(a.properties[45],{owner:'a',level:1,building:'house'});
  assert.deepEqual(b.properties[46],{owner:'b',level:2,building:'park'});
  assert.equal(b.motion.end-b.motion.start,960);
  assert.ok(angelTransaction(a,{...a.motion.fx,id:a.motion.serial,phase:.4})?.height>0);
  const real=angelSideRedevelopment(b,{id:b.motion.serial,phase:.45});
  assert.deepEqual([real.stage,real.old,real.next],['clear',0,0]);
  assert.equal(angelSideRedevelopment(b,{id:b.motion.serial,phase:.45},{reduced:true}),null);
 }
});
test('generated 14-map inventory distinguishes ready sites from planned-but-untouched maps',async()=>{
 const doc=await readFile(new URL('../docs/all-maps-side-parcels.md',import.meta.url),'utf8');
 for(const [id,title] of Object.entries(MAPS)){
  const count=(m)=>[m.tiles.length,m.tiles.filter(t=>['property','large'].includes(t.type)).length,m.tiles.filter(t=>!['property','large','hazard','supply'].includes(t.type)).length].join('/');
  const levels=[boardFor({mapId:id,mode:'free'}),boardFor({mapId:id,mode:'free',edition:4}),boardFor({mapId:id,mode:'brawl',edition:4})].map(count);
  const row=doc.split('\n').find(s=>s.startsWith('| '+title+' | '));
  assert.ok(row?.includes('| '+levels.join(' | ')+' | '),title);
  if(!sideBoardLayout(id,boardFor({mapId:id,mode:'free'})))assert.match(row,/未移位/);
  else assert.doesNotMatch(row,/未移位/);
 }
});
