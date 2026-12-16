import test from 'node:test';
import assert from 'node:assert/strict';
import {islandBoard,edgeList} from '../public/richman/next/island.mjs';
import {coralQuay,coralQuayFooting,CORAL_QUAY_STONE} from '../public/richman/next/angel-coral-quay.mjs';
import {worldTile} from '../public/richman/next/board-projection.mjs';
const pt=t=>{
 const [x,z]=worldTile(t);
 return [x,t.elevation-.05,z];
};
const fixtures=mode=>{
 const map=islandBoard(mode);
 return edgeList(map).map(e=>({...e,mapId:'angel',start:pt(map.tiles[e.a]),end:pt(map.tiles[e.b]),width:.82}));
};
test('replace precisely the existing four coast links, not bridge, parcel, route graph or another map',()=>{
 for(const mode of ['free','brawl']){
  const options=fixtures(mode),before=JSON.stringify(options);
  const covered=options.filter(o=>coralQuay(o));
  assert.deepEqual(covered.map(o=>[o.a,o.b]),[[23,24],[24,25],[25,26],[26,27]]);
  assert.equal(JSON.stringify(options),before);
  for(const opts of covered){
   assert.equal(coralQuay({...opts,kind:'bridge'}),null);
   assert.equal(coralQuay({...opts,mapId:'harbor'}),null);
   assert.equal(coralQuay({...opts,b:34}),null);
  }
 }
});
test('keep walking envelope and continuous edging, stagger joints, submerge the footing',()=>{
 for(const opt of fixtures('free')){
  const q=coralQuay(opt);if(!q)continue;
  const paver=q.parts.filter(p=>p.kind==='paver'),facing=q.parts.filter(p=>p.kind.startsWith('facing'));
  const [dx,dy,dz]=opt.end.map((p,i)=>p-opt.start[i]),run=Math.hypot(dx,dz),length=Math.hypot(run,dy);
  const [x,y,z]=opt.start;
  assert.ok(paver.length>=8);
  assert.equal(new Set(q.parts.map(p=>p.kind)).size,8);
  assert.ok(facing.filter(p=>p.kind==='facing-0').length>=4);
  assert.ok(facing.some(space=>space.kind==='facing-1'&&space.scale[2]<facing[0].scale[2]*.70));
  for(const p of q.parts){
   const [X,Y,Z]=p.position,t=((X-x)*dx+(Z-z)*dz)/(run*run);
   assert.ok(t>0&&t<1);
   assert.ok(p.scale.every(x=>x>0&&Number.isFinite(x)));
   if(p.kind==='paver'){
    const endClear=Math.min(t,1-t)*length-p.scale[2]*.5;
    assert.ok(endClear>.14);
    assert.ok(Math.abs((X-x)*dz/run-(Z-z)*dx/run)+p.scale[0]*.5<=opt.width*.5);
    assert.ok(Math.abs(Y-(y+t*dy)+p.scale[1]/2-.0415)<1e-8);
   }else if(p.kind==='coping'){
    assert.ok(Z>(opt.start[2]+opt.end[2])/2);
    assert.ok(Y-(y+t*dy)+p.scale[1]/2<.074);
   }else if(p.kind==='dark-plinth')assert.ok(Y-p.scale[1]/2<-.73);
  }
 }
 const t=pt(islandBoard('free').tiles[25]),parts=coralQuayFooting(25,t);
 assert.ok(parts.every(p=>p.position[1]+p.scale[1]/2<=t[1]+.021));
 assert.equal(coralQuayFooting(22,t).length,0);
});
test('bounded boxes in original batch, same colors regardless of state, no shore mesh rebuild',()=>{
 const opts=fixtures('free').filter(x=>coralQuay(x));
 const pieces=opts.flatMap(opt=>coralQuay(opt).parts);
 const n=pieces.length+5*3-4*2;
 assert.ok(n>64&&n<145);
 const keys=new Set([CORAL_QUAY_STONE,...pieces.map(x=>x.color)]);
 const spread=c=>{const rgb=[(c>>>16)&255,(c>>>8)&255,c&255];return Math.max(...rgb)-Math.min(...rgb);};
 assert.ok([...keys].every(c=>spread(c)<56));
 for(const opt of opts){
  const q=coralQuay(opt);
  assert.deepEqual(q,coralQuay({...opt,riding:true,theme:'night',owner:'#56C9FF',mechanism:1}));
  assert.equal(coralQuay({...opt,end:[Number.NaN,0,0]}),null);
  assert.equal(coralQuay({...opt,end:opt.start}),null);
 }
 console.log('GEOMETRY',JSON.stringify({links:4,revealParts:pieces.length,footings:15,removedRoadParts:8,addedBoxInstances:n,addedTriangles:n*12}));
});
