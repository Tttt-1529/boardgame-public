import test from 'node:test';
import assert from 'node:assert/strict';
import {EXPEDITION_MAPS,expeditionBoard} from '../public/richman/next/expedition-maps.mjs';

const counts={snow:43,mountain:45,mechanic:48,desert:46,sleepless:47,cloud:43,knight:41,water:49,deepsea:46,candy:46,toys:48};
for(const [id,n] of Object.entries(counts)){
 test('v1.4 '+id+': distinct authored coordinates and reachable cells',()=>{
  const m=expeditionBoard(id,'free');
  assert.equal(m.tiles.length,n);assert.equal(m.tiles.length,m.outer+m.inner);
  assert.equal(new Set(m.tiles.map(t=>t.x+','+t.y)).size,n);
  assert.equal(m.tiles.filter(t=>t.type==='start').length,1);
  assert.equal(m.tiles.filter(t=>t.type==='arcade').length,1);
  assert.ok(m.palette.length===4&&m.decor.length>0);
  for(const [i,t] of m.tiles.entries()){
   assert.equal(i,t.id);assert.ok(t.name&&t.x>=0&&t.x<=10&&t.y>=0&&t.y<=8&&Number.isFinite(t.elevation));
  }
  const covered=[];
  for(const p of m.paths){
   const [entry,...branch]=p.nodes,exit=branch.pop();
   assert.ok(entry>=0&&exit>=0&&entry!==exit&&entry<m.outer&&exit<m.outer,p.id);
   assert.ok(branch.length>0&&branch.every(i=>m.tiles[i]?.inner),p.id);
   covered.push(...branch);
  }
  assert.deepEqual(covered.sort((a,b)=>a-b),m.tiles.filter(t=>t.inner).map(t=>t.id));
  const hot=expeditionBoard(id,'brawl');
  assert.equal(hot.tiles.length,n);assert.ok(hot.tiles.some(t=>t.type==='hazard'));
  assert.ok(!hot.tiles.some(t=>['property','large'].includes(t.type)));
  if(m.mech?.kind==='transfer'){
   for(const pos of m.mech.stations)assert.equal(m.tiles[pos]?.type,'station');
   for(const [p,q] of m.mech.links){
    assert.ok(p!==q&&m.mech.stations.includes(p)&&m.mech.stations.includes(q));
   }
  }
 });
}
test('v1.4 mechanism descriptors distinguish seasonal transport, rotating links and storm',()=>{
 assert.deepEqual(Object.keys(EXPEDITION_MAPS).sort(),Object.keys(counts).sort());
 const m=expeditionBoard('mechanic','free');
 assert.deepEqual(m.paths.filter(p=>p.hidden).map(p=>p.closedWhen),[true,false]);
 assert.ok(m.mech.switches.every(i=>m.tiles[i].type==='switch'));
 const d=expeditionBoard('desert','brawl');
 assert.ok(d.mech.track.every(p=>d.tiles[p]&&p!==0));
 const c=expeditionBoard('cloud','free');
 assert.ok(c.mech.links.every(([a,b])=>c.tiles[b].elevation-c.tiles[a].elevation>=0.8));
 assert.deepEqual(Object.keys(EXPEDITION_MAPS).filter(k=>expeditionBoard(k,'brawl').designMode==='brawl'),['desert','deepsea','candy','toys']);
 assert.equal(expeditionBoard('other','free'),null);
});
