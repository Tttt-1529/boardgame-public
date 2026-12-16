import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../public/sports/vendor/three.module.min.js';
import {createGame,viewFor} from '../public/richman/next/engine.mjs';
import {boardFor} from '../public/richman/next/catalog.mjs';
import {SEAT_LOOK,estateLook,matchLook} from '../public/richman/next/ownership.mjs';
import {createAngelEstateSystem} from '../public/richman/next/angel-houses.mjs';
import {applyAngelSeatCostume} from '../public/richman/next/angel-seat-costume.mjs';
import {BOARD_UNIT,ANGEL_TRACK_PITCH,ANGEL_ROUTE_PITCH,LEGACY_PITCH,cameraIntent,framing,projectTile,worldTile} from '../public/richman/next/board-projection.mjs';
const room=mode=>createGame({seats:Array.from({length:4},(_,i)=>({id:'test'+i,name:'Seat '+i,avatar:0})),mapId:'angel',mode,settings:{cards:0,campaign:true}});
const canonical=['#56C9FF','#FF7769','#FBD052','#B491FF'];
test('same avatars have different permanent in-match colors; redacted old snapshots normalize without rewriting or changing turn',()=>{
 const g=room('free');assert.deepEqual(g.players.map(p=>p.color),canonical);
 const roster=g.players.map(p=>p.id);
 for(const p of g.players)p.color='#000000'; // Simulate a saved match with historical duplicate avatar colors.
 const copy=viewFor(g,'test2');
 assert.deepEqual(copy.players.map(p=>p.color),canonical);
 assert.deepEqual(g.players.map(p=>p.color),Array(4).fill('#000000'));
 assert.deepEqual(copy.players.map(p=>p.id),roster);assert.equal(copy.actor,g.actor);
 assert.equal(matchLook(copy.players,copy.players[2]).label,'3');
 assert.equal(copy.players[0].hand,undefined);
});
test('the neutral plaque and clothing swatch render the same base hex; retrofit plots do not hide type/level or corrupt moving ownership',()=>{
 const g=room('free'),m=boardFor(g),assets=Object.keys(g.properties).slice(0,4).map(Number);
 assets.forEach((id,i)=>Object.assign(g.properties[id],{owner:g.players[i].id,level:i}));
 const rows=estateLook(g,m.tiles).filter(r=>assets.includes(r.tile));
 const system=createAngelEstateSystem(T);
 const entries=rows.map((row,i)=>({...row,x:i*2,y:0,z:0}));
 const group=system.build(entries),plaques=group.children.find(x=>x.name==='box:plaque');
 const corners=group.children.find(x=>x.name==='box:owner');
 const plaid=new T.Color(),part=new T.Matrix4(),pos=new T.Vector3();
 assert.equal(plaques.material.toneMapped,false);
 assert.ok(corners.count>4);
 const actual=Array.from({length:plaques.count},(_,i)=>{
  plaques.getMatrixAt(i,part);pos.setFromMatrixPosition(part);
  plaques.getColorAt(i,plaid);return {x:pos.x,z:pos.z,color:'#'+plaid.getHexString().toUpperCase()};
 });
 for(let n=0;n<4;n++){
  const badges=actual.filter(p=>Math.abs(p.x-entries[n].x)<.82);
  assert.equal(badges.length,entries[n].level?5:3);
  assert.ok(badges.every(p=>p.color===canonical[n]));
  assert.ok(badges.some(p=>p.z<-.45)&&badges.some(p=>p.z>.45));
  const group=new T.Group();const off=applyAngelSeatCostume(T,group,{avatar:n,color:canonical[n],seatIndex:n});
  let valid=0;group.traverse(o=>{if(o.isMesh&&o.material.toneMapped===false&&'#'+o.material.color.getHexString().toUpperCase()===canonical[n])valid++;});
  assert.ok(valid>0);off();assert.equal(group.children.length,0);
 }
 g.properties[assets[1]].owner=g.players[2].id;
 assert.deepEqual(estateLook(g,m.tiles).find(r=>r.tile===assets[1]).color,canonical[2]);
 assert.equal(g.properties[assets[1]].level,1);
 group.userData.dispose();system.dispose();
});
test('on all 38/42 Angel tiles SVG and actual Three orthographic projection coincide at low, fork overview, and old camera',()=>{
 for(const mode of ['free','brawl']){
  const g=room(mode),tiles=boardFor(g).tiles;
  for(const pitch of [ANGEL_TRACK_PITCH,ANGEL_ROUTE_PITCH,LEGACY_PITCH]){
   const d=BOARD_UNIT,f=framing(pitch),c=new T.OrthographicCamera(-550*d,550*d,(370+f.down)*d,(-370+f.down)*d,.1,150);
   c.position.set(0,35*f.sin,35*f.cos);c.lookAt(0,0,0);c.updateMatrixWorld();
   for(const tile of tiles){
    const [wx,wz]=worldTile(tile),h=tile.elevation??0,w=new T.Vector3(wx,h,wz).project(c),[x,y]=projectTile(tile,pitch);
    assert.ok(Math.abs(((w.x+1)*550)-x)<1e-7);
    assert.ok(Math.abs(((1-w.y)*370)-y)<1e-7);
    assert.ok(x>25&&x<1075&&y>25&&y<715);
   }
  }
  assert.equal(cameraIntent(g),44);g.pending={kind:'route'};assert.equal(cameraIntent(g),53);
  assert.equal(cameraIntent(g,true),44);assert.equal(cameraIntent(g,true,true),53);
 }
});
