import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/sports/vendor/three.module.min.js';
import {createGame} from '../public/richman/next/engine.mjs';
import {boardFor} from '../public/richman/next/catalog.mjs';
import {worldTile,projectTile} from '../public/richman/next/board-projection.mjs';
import {createAngelCardCounters} from '../public/richman/next/angel-card-counter.mjs';
import {streetSubject,streetSlice,streetInk,createStreetInk} from '../public/richman/next/angel-street-sight.mjs';
const game=createGame({seats:[{id:'a',avatar:0},{id:'b',avatar:1}],seed:53,mapId:'angel',mode:'challenge',settings:{lord:'kraken'}});
const map=boardFor(game),shop=map.tiles[2],house=map.tiles[3];
const [x,z]=worldTile(shop),y=shop.elevation+.234;
const site={tile:2,position:[x+.61,y,z-.21],yaw:.12};
const motion={kind:'walk',from:1,start:0,end:1505,path:[2,3,4,5,6]};
const subject=(px=x-.075,pz=z+.34,py=y,pitch=44)=>streetSubject({root:{x:px,y:py,z:pz},head:{x:px,y:py+1.2,z:pz},pitch,scale:1.03});
test('near west-shore canopy yields in one frame, not a neighbour, tall passer, stopped buyer, expired step or full route view',()=>{
 const initial=JSON.stringify(game);
 const hit=streetSlice(site,subject(),motion,272);
 assert.ok(hit.strength>.60&&hit.strength<1);
 assert.equal(streetSlice(site,subject(x,z-.36),motion,388).strength,1);
 for(const s of [subject(x+3),subject(x-1.8),subject(x,z+1.32),subject(x,z-3),subject(x,z,3),subject(x,z,y,53),subject(NaN)])assert.equal(streetSlice(site,s,motion,388),null);
 for(const absent of [null,{...motion,kind:'dice'},{...motion,path:[]},{...motion,kind:'effect'}])
  assert.equal(streetSlice(site,subject(),absent,388),null);
 assert.equal(streetSlice(site,subject(),motion,1505),null);
 assert.equal(streetSlice(site,subject(),motion,-1),null);
 assert.equal(streetSlice(site,subject(),{...motion,from:2},0),null);
 const last={...motion,path:[2],end:417};
 assert.ok(streetSlice(site,subject(),last,360).strength<hit.strength);
 assert.equal(streetSlice(site,subject(),last,416),null);
 assert.equal(initial,JSON.stringify(game));
});
test('a single real card shop retracts with no extra meshes, material swaps or loss of its arched roof; door trade animation returns exactly',()=>{
 const parent=new T.Group(),c=createAngelCardCounters(T,parent);
 const places=[site,{tile:8,position:[0,0,0],yaw:.12}];
 const signal={tile:2,open:.68,light:.49};
 c.update(places,signal,90);
 const [a,b]=c.root.children;
 const geometry=o=>{o.updateMatrixWorld(true);const out=[];o.traverse(n=>{if(n.isMesh)out.push([n.geometry.uuid,n.material.uuid,n.matrixWorld.toArray()]);});return out;};
 const original=geometry(a),neighbour=geometry(b),roof=a.children[1],cap=new T.Box3().setFromObject(roof,true);
 c.passage([{tile:2,strength:1}]);
 a.updateMatrixWorld(true);const small=new T.Box3().setFromObject(roof,true);
 assert.equal(geometry(a).length,original.length);assert.deepEqual(geometry(b),neighbour);
 assert.ok(small.max.y<cap.max.y-.9);assert.ok(small.max.y-small.min.y>.19);
 assert.equal(a.position.y,y);
 c.passage([]);assert.deepEqual(geometry(a),original);
 c.passage([{tile:2,strength:.91}]);c.reset();c.update(places,signal,90);assert.deepEqual(geometry(a),original);
 c.dispose();assert.equal(parent.children.length,0);
});
test('screen-space policy moves only covered ownership ink and mutes only a decorative shop symbol, not gameplay warnings',()=>{
 const [px,py]=projectTile(shop,44),[hx,hy]=projectTile(house,44);
 const here={...subject(),face:[px,py+14],foot:[px,py+38]};
 assert.deepEqual(streetInk(shop,false,false,here),{id:2,ink:0});
 assert.equal(streetInk(shop,false,true,here),null);
 assert.equal(streetInk({...shop,type:'bank'},false,false,here),null);
 assert.equal(streetInk({...shop,type:'hazard'},false,false,here),null);
 assert.equal(streetInk(house,false,false,here),null);
 for(const dir of [-1,1]){
  const at=hx+dir*19;
  assert.deepEqual(streetInk(house,true,false,{...here,face:[at,hy+14],foot:[at,hy+29]}),{id:3,dock:-dir*26});
 }
 assert.equal(streetInk(house,true,false,{...here,face:[hx+52,hy],foot:[hx+53,hy+33]}),null);
});
test('seals restore original pointer and opacity state on the same board, DOM replacement and hide',()=>{
 const fake=()=>{
  const el=()=>{const css=new Map();return {style:{getPropertyValue:k=>css.get(k)??'',getPropertyPriority:()=>'',setProperty:(k,v)=>css.set(k,v),removeProperty:k=>css.delete(k)},css};};
  const seal=el(),level=el(),ink=el(),tile={querySelector:k=>({'.tile-kind':ink,'.tile-owner-mark':seal,'.tile-level':level})[k]};
  ink.css.set('opacity','0.80');level.css.set('pointer-events','all');
  const svg={querySelector:()=>tile};return {seal,level,ink,querySelector:()=>svg};
 };
 const l=createStreetInk(),a=fake(),b=fake();
 const state=[{id:3,dock:26},{id:2,ink:0}];
 l.show(a,state);assert.equal(a.ink.css.get('opacity'),'0');assert.ok(a.seal.css.has('transform'));
 l.show(b,state);assert.equal(a.ink.css.get('opacity'),'0.80');assert.equal(a.level.css.get('pointer-events'),'all');assert.ok(!a.seal.css.size);
 l.clear();assert.equal(b.ink.css.get('opacity'),'0.80');assert.ok(!b.seal.css.size);assert.equal(b.level.css.get('pointer-events'),'all');
});
