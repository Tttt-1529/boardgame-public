import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/sports/vendor/three.module.min.js';
import {angelCardCounterSignal as signal,createAngelCardCounters} from '../public/richman/next/angel-card-counter.mjs';
const map={tiles:[null,{type:'property'},{type:'shop'}, {type:'merchant'}]};
const g={mapId:'angel',phase:'playing',stage:'choice',actor:'a',players:[{id:'a',position:2},{id:'b',position:3}],pending:{kind:'shop'},
 deadline:121000,settings:{turnSeconds:120}};
test('the fixed-time carpentry belongs to the actual shop decision or named purchase only',()=>{
 assert.equal(signal(g,map,999)?.stage,'opening');
 assert.deepEqual(signal(g,map,1000),{tile:2,stage:'opening',open:0,light:0});
 const middle=signal(g,map,1250);assert.ok(middle.open>.5&&middle.open<.6);assert.equal(middle.tile,2);
 assert.deepEqual(signal(g,map,1481),{tile:2,stage:'ready',open:1,light:0});
 assert.deepEqual(signal(g,map,1100,{reduced:true}),{tile:2,stage:'ready',open:1,light:0});
 for(const nope of [{...g,pending:{kind:'merchant'},actor:'b'},{...g,stage:'turn'},{...g,actor:'b'},{...g,mapId:'harbor'},{...g,phase:'finished'}]){
  assert.equal(signal(nope,map,1300),null);
 }
 const m={actor:'a',kind:'settle',start:2100,end:2790,fx:{key:'supply',tile:2}};
 const thanks={...g,stage:'motion',pending:null,motion:m};
 assert.equal(signal(thanks,map,2099),null);
 assert.deepEqual(signal(thanks,map,2240),{tile:2,stage:'sale',open:1,light:1});
 assert.ok(signal(thanks,map,2600).open<.6);
 assert.deepEqual(signal(thanks,map,2240,{quality:'speed'}),{tile:2,stage:'sale',open:0,light:0});
 assert.equal(signal(thanks,map,2790),null);
 assert.equal(signal({...thanks,motion:{...m,fx:{...m.fx,tile:1}}},2240),null);
});
test('only that stall unfolds; the cloth and shutters close on skip without moving its board anchor',()=>{
 const scene=new T.Scene();
 const shops=createAngelCardCounters(T,scene),slots=[{tile:2,position:[10,1,4.2],yaw:.2},{tile:26,position:[-9,0,.5],yaw:.3}];
 shops.update(slots,null,0);
 const a=shops.root.children;
 assert.equal(a.length,2);
 const prop=a[0].children,other=a[1].children,at=a[0].position.clone(),valance=prop.at(-1);
 assert.ok(Math.abs(valance.rotation.x)<1e-9);
 const receipt={tile:2,stage:'ready',open:1,light:0};
 shops.update(slots,receipt,300);
 assert.ok(a[0].position.equals(at));
 assert.ok(valance.rotation.x<-1.50);
 assert.ok(Math.abs(other.at(-1).rotation.x)<1e-9);
 assert.ok(prop[3].rotation.y<-.1&&prop[4].rotation.y>.1);
 shops.update(slots,null,310);
 shops.update(slots,null,460);
 assert.ok(valance.rotation.x<-.3&&valance.rotation.x>-1.1);
 shops.update(slots,null,610);assert.ok(Math.abs(valance.rotation.x)<1e-9);
 shops.update(slots,{...receipt,light:1},701);assert.equal(prop[2].visible,true);
 shops.reset();assert.equal(prop[2].visible,false);assert.ok(Math.abs(valance.rotation.x)<1e-9);
 shops.dispose();assert.ok(!shops.root.parent);
});
