import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/sports/vendor/three.module.min.js';
import {angelTimerHint,makeAngelRouteTimer} from '../public/richman/next/angel-route-warning.mjs';
const g={mapId:'angel',phase:'playing',actor:'p',pending:{kind:'route'},remaining:4,players:[{id:'p',cash:4000,bomb:{steps:4},shield:true},{id:'q'}]};
test('only public player bomb and visible remaining moves are used; turn engine is not modified',()=>{
 const h=angelTimerHint(g,'p');assert.equal(h.steps,4);assert.ok(h.imminent);
 assert.match(h.detail,/挡一次/);assert.equal(angelTimerHint(g,'q'),null);
 assert.equal(angelTimerHint({...g,remaining:3},'p').imminent,false);
 assert.equal(angelTimerHint({...g,motion:{kind:'walk'}},'p'),null);
 assert.equal(angelTimerHint({...g,mapId:'harbor'},'p'),null);
 assert.equal(g.players[0].bomb.steps,4);
});
test('the original in-world toy clock follows the public count, no glow cycling with reduced motion',()=>{
 const c=makeAngelRouteTimer(T);c.set(angelTimerHint(g,'p'),120,true);
 assert.ok(c.object.visible&&c.object.children.length>=4);
 const original=c.object.children[1].material.emissiveIntensity;
 c.set(angelTimerHint(g,'p'),340,true);assert.equal(c.object.children[1].material.emissiveIntensity,original);
 c.set(null,100);assert.equal(c.object.visible,false);
 c.dispose();assert.equal(c.object.parent,null);
});
