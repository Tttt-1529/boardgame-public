import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,legalActions} from '../public/richman/next/engine.mjs';
import {boardFor,routes} from '../public/richman/next/catalog.mjs';
import {edgeList} from '../public/richman/next/island.mjs';
import {sideBoardLayout,sideRoadPad} from '../public/richman/next/side-board-layout.mjs';
import {cameraIntent,worldTile,projectTile} from '../public/richman/next/board-projection.mjs';
import {describeAngelEstate} from '../public/richman/next/angel-houses.mjs';
import {angelTransaction} from '../public/richman/next/angel-transaction.mjs';
import {angelSideRedevelopment} from '../public/richman/next/angel-side-construction.mjs';
import {angelParcelPairs} from '../public/richman/next/angel-parcel-pairings.mjs';
function segmentDistance(r,a,b){
 let t0=0,t1=1;
 for(const [i,v,h] of [[0,r.x,r.hx],[1,r.z,r.hz]]){
  const d=b[i]-a[i];
  if(Math.abs(d)<1e-9){if(Math.abs(a[i]-v)>h){t0=2;break;}continue;}
  const u=(v-h-a[i])/d,w=(v+h-a[i])/d;t0=Math.max(t0,Math.min(u,w));t1=Math.min(t1,Math.max(u,w));if(t0>t1)break;
 }
 if(t0<=t1)return 0;
 const dx=b[0]-a[0],dz=b[1]-a[1],direc=Math.max(.001,dx*dx+dz*dz);
 const point=(x,z)=>{const s=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/direc));return Math.hypot(x-a[0]-dx*s,z-a[1]-dz*s);};
 const box=([x,z])=>Math.hypot(Math.max(0,Math.abs(x-r.x)-r.hx),Math.max(0,Math.abs(z-r.z)-r.hz));
 return Math.min(box(a),box(b),...[-1,1].flatMap(i=>[-1,1].map(j=>point(r.x+i*r.hx,r.z+j*r.hz))));
}
function fixture(mode='free',campaign=false){
 return createGame({seats:[{id:'a',name:'岚舟',avatar:0},{id:'b',name:'绒团',avatar:1}],mapId:'harbor',mode,seed:260,now:1700,settings:{campaign,cards:0}});
}
test('Harbor levels reserve all actual paths in classic, edition 4 and both hot viaducts',()=>{
 for(const [g,summary] of [[{mapId:'harbor',mode:'free'},[36,36,26,10]],[{mapId:'harbor',mode:'free',edition:4},[36,36,26,10]],[{mapId:'harbor',mode:'brawl'},[52,54,0,12]],[{mapId:'harbor',mode:'brawl',edition:4},[52,54,0,12]]]){
  const board=boardFor(g),plan=sideBoardLayout(g.mapId,board),edges=edgeList(board);
  assert.deepEqual([board.tiles.length,edges.length,plan.rows.filter(r=>r.role==='plot').length,plan.rows.filter(r=>r.role==='venue').length],summary);
  assert.equal(cameraIntent(g),44);assert.equal(cameraIntent({...g,pending:{kind:'route'}}),53);
  if(g.mode==='brawl'){
   assert.deepEqual(edges.filter(e=>e.kind==='bridge').map(e=>[e.a,e.b]),[[3,36],[18,44]]);
   assert.deepEqual(routes(board,3,1),[4,36]);assert.deepEqual(routes(board,18,1),[19,44]);
  }
  assert.deepEqual(plan.rows.filter(r=>r.role==='plot').map(r=>r.id),board.tiles.filter(t=>['property','large'].includes(t.type)).map(t=>t.id));
  for(const t of board.tiles){
   const r=sideRoadPad(g.mapId,t);
   assert.deepEqual([r.x,r.z],worldTile(t));assert.ok(r.w/2<.91&&r.d/2<.91);
   assert.equal(projectTile(t,44)[0],projectTile(t,53)[0]); // visual pitch changes height, never tile IDs / horizontal anchors
  }
  for(const [i,p] of plan.rows.entries()){
   assert.ok(Math.abs(p.x)+p.hx<14.62&&Math.abs(p.z)+p.hz<10.81,'in existing quay support '+p.id);
   assert.ok(edges.every(e=>segmentDistance(p,worldTile(board.tiles[e.a]),worldTile(board.tiles[e.b]))>=.91),'route clearance '+p.id);
   assert.ok(plan.rows.slice(i+1).every(r=>Math.hypot(Math.max(0,Math.abs(r.x-p.x)-r.hx-p.hx),Math.max(0,Math.abs(r.z-p.z)-r.hz-p.hz))>=.16),'no overlapping venues '+p.id);
   if(p.role!=='plot')continue;
   for(const level of [0,1,2,3,4])for(const building of ['house','mall','park','bookstore','energy','hotel']){
    let dashed=0,plaque=0;
    describeAngelEstate({tile:p.id,x:p.x,y:p.y,z:p.z,tileType:p.type,scale:p.scale,sideLot:true,color:'#56C9FF',level,building},(shape,mat,xyz,dims,_r,_s,color)=>{
     const [x,_y,z]=xyz,[w,_h,d]=dims,f=shape==='top'||shape==='barrel'?1:.5;
     assert.ok(Math.abs(x-p.x)+f*w<=p.hx+1e-5&&Math.abs(z-p.z)+f*d<=p.hz+1e-5,[p.id,level,building,shape,mat]);
     if(shape==='dash-plot')dashed++;
     if(mat==='plaque'&&color==='#56C9FF')plaque++;
    });
    assert.equal(dashed,level?0:1);
    assert.ok(plaque>0);
   }
  }
 }
 assert.equal(sideBoardLayout('cloud',boardFor({mapId:'ridge',mode:'free'})),null);
});
test('classic edition and expansion same Harbor fit, only its own corner numbers pair',()=>{
 const a=fixture(),b=fixture('free',true);
 assert.deepEqual(sideBoardLayout('harbor',boardFor(a)).rows,sideBoardLayout('harbor',boardFor(b)).rows);
 a.players[0].position=4;a.players[1].position=7;
 const pairs=angelParcelPairs(a,boardFor(a),44,null);
 assert.ok(pairs.length>=2);
 assert.ok(pairs.every(r=>[10,18,28].includes(r.tile)&&r.code===String(r.tile).padStart(2,'0')));
 assert.deepEqual(angelParcelPairs({...a,motion:{kind:'walk'}},boardFor(a),44,null),[]);
});
test('Harbor legal build card and legal replacement give display data but never change authority beyond their actual effects',()=>{
 for(const campaign of [false,true]){
  const game=fixture('free',campaign);game.players[0].position=24;game.players[1].position=23;
  game.players[0].hand=['build','rebuild'];game.spirits=[];
  game.properties[24]={owner:'a',level:0,building:'house'};game.properties[25]={owner:'b',level:2,building:'house'};
  const build=legalActions(game,'a').find(a=>a.type==='card'&&a.index===0&&a.tile===24);
  const redesign=legalActions(game,'a').find(a=>a.type==='card'&&a.index===1&&a.tile===25);
  assert.ok(build&&redesign);
  const created=act(structuredClone(game),'a',build,1800);
  const reform=act(structuredClone(game),'a',redesign,1800);
  assert.deepEqual(created.properties[24],{owner:'a',level:1,building:'house'});
  assert.deepEqual(reform.properties[25],{owner:'b',level:2,building:'park'});
  assert.deepEqual(reform.motion.fx.estateChange,{tile:25,level:2,from:'house',to:'park'});
  const up=angelTransaction(created,{...created.motion.fx,id:created.motion.serial,phase:.40});
  assert.ok(up?.type==='raise'&&up.height>0&&up.height<1);
  const fx=angelSideRedevelopment(reform,{id:reform.motion.serial,phase:.48});
  assert.equal(fx?.stage,'clear');assert.deepEqual([fx.old,fx.next],[0,0]);
  assert.equal(angelSideRedevelopment(reform,{id:reform.motion.serial,phase:.48},{reduced:true}),null);
  assert.ok(!legalActions(game,'a').some(a=>/demolish|destroy|remove/.test(a.type)));
 }
});

test('the actual original GLBs and physical lantern poles stay off Harbor tracks in both layouts',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {GLTFLoader}=await import('../public/magical-athlete/presentation-v49/GLTFLoader.js');
 const {T}=await import('../public/richman/next/model-pack.mjs');
 const {harborPierDecor,distanceToHarborRoad}=await import('../public/richman/next/harbor-side-plots.mjs');
 const cache=new Map();
 for(const mode of ['free','brawl']){
  const board=boardFor({mapId:'harbor',mode}),instances=harborPierDecor(board);
  for(const [id,[x,z],y,angle,k] of instances.stations){
   if(!cache.has(id)){
    const f=await readFile(new URL('../public/richman/next/models/'+id+'.glb',import.meta.url));
    const model=await new GLTFLoader().parseAsync(f.buffer.slice(f.byteOffset,f.byteOffset+f.byteLength),'');
    cache.set(id,model.scene);
   }
   // Mirror the conservative rotated box used by the renderer, not the
   // authored origin of an off-center GLB asset.
   const o=cache.get(id);o.updateMatrixWorld(true);const box=new T.Box3().setFromObject(o);
   const xy=[],zx=[];for(const u of [box.min.x,box.max.x])for(const v of [box.min.z,box.max.z]){
    xy.push(x+k*(u*Math.cos(angle)+v*Math.sin(angle)));zx.push(z+k*(v*Math.cos(angle)-u*Math.sin(angle)));
   }
   const l=Math.min(...xy),r=Math.max(...xy),t=Math.min(...zx),b=Math.max(...zx);
   assert.ok(distanceToHarborRoad(board,[(l+r)*.5,(t+b)*.5,(r-l)*.5,(b-t)*.5])>=.62,mode+' '+id);
  }
  for(const x of [-instances.span,instances.span])for(const z of instances.lights)assert.ok(distanceToHarborRoad(board,[x,z,.045,.045])>=1);
 }
});
