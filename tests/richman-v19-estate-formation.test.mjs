import test from 'node:test';
import assert from 'node:assert/strict';
import {parcelStand} from '../public/richman/next/angel-beat-runtime.mjs';
import {readableParcelStand,blendAngelEstateStand,placeAngelVisitorPing,angelPlotVisitors} from '../public/richman/next/angel-estate-formation.mjs';
const estate={level:1,owner:'c',building:'house'};
const team=[{id:'a',position:14,avatar:0},{id:'b',position:14,avatar:1},{id:'c',position:14,avatar:2},{id:'d',position:14,avatar:3}];
test('four standing players spread across same authored stone with stable seats; low motion and vehicles fall back',()=>{
 const p=team.map(q=>readableParcelStand(estate,team,14,q.id));
 const before=team.map(q=>parcelStand(estate,team,14,q.id));
 assert.ok(p.at(-1).x-p[0].x>before.at(-1).x-before[0].x);
 assert.deepEqual(p.map(x=>x.row),['back','front','front','back']);
 assert.ok(p.every(x=>Math.abs(x.x)<.72&&x.z>.20&&x.z<.50));
 for(const [i,q] of team.entries()){
  assert.deepEqual(readableParcelStand(estate,team,14,q.id,{reduced:true}),before[i]);
  assert.deepEqual(readableParcelStand({...estate,owner:'b'},team,14,q.id),p[i]);
 }
 const remaining=team.map(q=>q.id==='b'?{...q,position:18}:q);
 assert.deepEqual(readableParcelStand(estate,remaining,14,'c'),p[2]);
 const bikes=team.map(q=>q.id==='a'?{...q,vehicle:2}:q);
 assert.deepEqual(readableParcelStand(estate,bikes,14,'a'),parcelStand(estate,bikes,14,'a'));
});
test('settled offsets ease locally; no jump or camera delta when there is a new tile',()=>{
 const a={x:-.57,z:.25,row:'back',tile:14},b={x:-.31,z:.36,rise:.2,crowdScale:1};
 const step=blendAngelEstateStand(a,b,14,.016);assert.ok(step.x>a.x&&step.x<b.x&&step.blending);
 const same=blendAngelEstateStand(step,b,14,.016);assert.ok(same.x>step.x);
 assert.deepEqual(blendAngelEstateStand(step,b,15,.016),{...b,tile:15});
});
test('visitor focus only for shared current positions outside motion and branches; label stays on stage and off protected plaques',()=>{
 const g={mapId:'angel',phase:'playing',players:team};
 assert.deepEqual(angelPlotVisitors(g,14).map(p=>p.id),['a','b','c','d']);
 assert.deepEqual(angelPlotVisitors({...g,motion:{kind:'walk'}},14),[]);
 assert.deepEqual(angelPlotVisitors({...g,pending:{kind:'route'}},14),[]);
 const viewport={width:700,height:420},head={x:658,y:148};
 const one=placeAngelVisitorPing(head,viewport);
 assert.ok(one.x>=5&&one.x+one.width<viewport.width);
 const other=placeAngelVisitorPing(head,viewport,[one]);
 assert.ok(other);assert.notDeepEqual(other,one);assert.equal(other.wire.x,head.x);
 assert.ok(other.wire.length<38);
 assert.equal(placeAngelVisitorPing(head,viewport,[{x:0,y:0,width:700,height:420}]),null);
});
