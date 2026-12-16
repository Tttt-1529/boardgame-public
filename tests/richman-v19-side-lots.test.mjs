import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,legalActions,act,tick} from '../public/richman/next/engine.mjs';
import {boardFor} from '../public/richman/next/catalog.mjs';
import {edgeList} from '../public/richman/next/island.mjs';
import {describeAngelEstate} from '../public/richman/next/angel-houses.mjs';
import {angelSidePlots,angelWalkPad,projectAngelSide} from '../public/richman/next/angel-side-plots.mjs';
import {angelSideRedevelopment} from '../public/richman/next/angel-side-construction.mjs';
import {worldTile,projectTile,LEGACY_PITCH} from '../public/richman/next/board-projection.mjs';
import {ground} from '../public/richman/next/movement.mjs';

function corners(r){return [-1,1].flatMap(i=>[-1,1].map(j=>[r.x+i*r.hx,r.z+j*r.hz]));}
function distSeg([x,z],[ax,az],[bx,bz]){
 const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
 return Math.hypot(x-ax-dx*t,z-az-dz*t);
}
function segmentRoom(r,a,b){
 let lo=0,hi=1;
 for(const [i,c,h] of [[0,r.x,r.hx],[1,r.z,r.hz]]){
  const v=b[i]-a[i];
  if(Math.abs(v)<1e-8){if(Math.abs(a[i]-c)>h){hi=-1;break;}continue;}
  const m=(c-h-a[i])/v,n=(c+h-a[i])/v;
  lo=Math.max(lo,Math.min(m,n));hi=Math.min(hi,Math.max(m,n));if(lo>hi)break;
 }
 if(lo<=hi)return 0;
 return Math.min(...[a,b].map(([x,z])=>Math.hypot(Math.max(0,Math.abs(x-r.x)-r.hx),Math.max(0,Math.abs(z-r.z)-r.hz))),...corners(r).map(p=>distSeg(p,a,b)));
}
function validate(mode,edition){
 const m=boardFor({mapId:'angel',mode,edition}),p=angelSidePlots(m),lines=edgeList(m).map(({a,b})=>[worldTile(m.tiles[a]),worldTile(m.tiles[b])]);
 assert.strictEqual(angelSidePlots(m),p);
 assert.equal(p.rows.length,mode==='free'?38:8);
 const ids=m.tiles.filter(t=>['property','large'].includes(t.type)).map(t=>t.id);
 assert.deepEqual(p.rows.filter(x=>x.role==='plot').map(x=>x.id),ids);
 for(const r of p.rows){
  assert.ok(Math.min(...lines.map(([a,b])=>segmentRoom(r,a,b)))>=.879,'all path centers, including closed routes '+r.id);
  assert.ok(Math.min(...p.rows.filter(s=>s.id!==r.id).map(s=>Math.hypot(Math.max(0,Math.abs(s.x-r.x)-s.hx-r.hx),Math.max(0,Math.abs(s.z-r.z)-s.hz-r.hz))))>.14,'clear site envelopes '+r.id);
  assert.deepEqual(r.road,worldTile(m.tiles[r.id]));
  for(const pitch of [44,53,LEGACY_PITCH]){
   const [[x,z],tile]=[r.road,m.tiles[r.id]];
   assert.deepEqual(projectAngelSide(x,ground(tile),z,pitch).map(n=>+n.toFixed(6)),projectTile(tile,pitch).map(n=>+n.toFixed(6)));
  }
 }
 for(const t of m.tiles){const p=angelWalkPad(t);assert.deepEqual([p.x,p.z],worldTile(t));assert.ok(p.w*.5>.57&&p.d*.5>.415);}
 return {m,p};
}
test('all classic and hot Angel side plots maintain full-graph clearance across rule editions',()=>{
 validate('free',undefined);validate('free',4);validate('brawl',undefined);validate('brawl',4);
 assert.equal(angelSidePlots(boardFor({mapId:'harbor',mode:'free'})),null);
});
test('solid model kit and ownership paint fit every reserved two-sided plot',()=>{
 for(const edition of [undefined,4]){
  const {p,m}=validate('free',edition);
  for(const s of p.rows.filter(x=>x.role==='plot')){
   for(const building of ['house','park','mall','bookstore','energy','hotel'])for(let level=0;level<=4;level++){
    let neutralFrames=0,seat=false;
    describeAngelEstate({tile:s.id,x:s.x,y:s.y,z:s.z,scale:s.scale,tileType:m.tiles[s.id].type,building,level,color:'#FF7769',sideLot:true},(shape,mat,xyz,scale,rz,rx,color)=>{
     const [x,y,z]=xyz,[w,h,d]=scale,extra=shape==='barrel'||shape==='top'?1:.5;
     // CylinderGeometry radius 1 versus other model shapes' half-width=.5.
     assert.ok(Math.abs(x-s.x)+w*extra<=s.hx+1e-6,[s.id,building,level,shape,mat,'x']);
     assert.ok(Math.abs(z-s.z)+d*extra<=s.hz+1e-6,[s.id,building,level,shape,mat,'z']);
     assert.ok(!rz&&!rx);
     if(shape==='dash-plot'&&mat==='lot-mark'&&y>s.y)neutralFrames++;
     if(mat==='plaque'&&color==='#FF7769')seat=true;
    });
    assert.equal(neutralFrames,level===0?1:0);assert.ok(seat);
   }
  }
 }
});
test('regular and expansive Angel re-development retains ownership and timings, and visualizes only the true change',()=>{
 for(const campaign of [false,true]){
  const seats=[{id:'a',avatar:0,name:'岚舟'},{id:'b',avatar:1,name:'绒团'}];
  const g=createGame({seats,mapId:'angel',mode:'free',seed:57,now:2000,settings:{campaign,cards:0}});
  g.players[0].position=24;g.players[1].position=23;g.players[0].hand=['rebuild'];
  g.properties[25]={owner:'b',building:'house',level:2};g.spirits=[];
  const choice=legalActions(g,'a').find(x=>x.type==='card'&&x.tile===25);
  assert.ok(choice);assert.ok(!legalActions(g,'a').some(x=>/demo|destroy|remove/.test(x.type)));
  const oldPos=g.players.map(p=>p.position),cash=g.players.map(p=>p.cash),next=act(g,'a',choice,2100);
  const cue={id:next.motion.serial,phase:.24};
  assert.deepEqual(next.properties[25],{owner:'b',building:'park',level:2});
  assert.deepEqual(next.players.map(p=>p.position),oldPos);assert.deepEqual(next.players.map(p=>p.cash),cash);
  assert.equal(next.motion.end-next.motion.start,960);
  assert.deepEqual(next.motion.fx.estateChange,{tile:25,from:'house',to:'park',level:2});
  const early=angelSideRedevelopment(next,cue);
  assert.ok(early.old>early.roof&&early.old>0&&early.next===0);assert.equal(early.stage,'remove');
  const open=angelSideRedevelopment(next,{...cue,phase:.46});assert.equal(open.stage,'clear');assert.deepEqual([open.old,open.next],[0,0]);
  const build=angelSideRedevelopment(next,{...cue,phase:.69});assert.ok(build.next>0&&build.next<1&&build.old===0);
  assert.equal(angelSideRedevelopment(next,cue,{reduced:true}),null);
  assert.equal(angelSideRedevelopment(next,cue,{quality:'speed'}),null);
  assert.equal(angelSideRedevelopment(next,{...cue,id:cue.id+1}),null);
  assert.equal(angelSideRedevelopment(tick(next,3075),cue),null);
 }
});
test('no visual rubble unless a completed replacement actually changed existing buildings',()=>{
 const g=createGame({seats:[{id:'a',avatar:0},{id:'b',avatar:1}],mapId:'angel',mode:'free',seed:5,now:2000,settings:{cards:0}});
 g.players[0].position=24;g.players[0].hand=['rebuild'];g.properties[25]={owner:'b',building:'park',level:2};g.spirits=[];
 const choice=legalActions(g,'a').find(a=>a.type==='card'&&a.tile===25);
 const next=act(g,'a',choice,2100);
 assert.ok(!next.motion.fx.estateChange);assert.equal(angelSideRedevelopment(next,{id:next.motion.serial,phase:.45}),null);
});
