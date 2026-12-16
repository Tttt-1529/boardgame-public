import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/sports/vendor/three.module.min.js';
import {SOFT_SHADOW_SIDE,contactAtlas,contactLook,makeContactLight} from '../public/richman/next/angel-contact-light.mjs';
test('soft contact atlas adds depth only, has no hard rings and fades to fully transparent edges',()=>{
 const pix=contactAtlas(),n=SOFT_SHADOW_SIDE,at=(x,y)=>pix[(x+y*n)*4+3];
 for(let x=0;x<n;x++)assert.equal(at(x,0),0);
 const samples=[24,28,33,38,44,47].map(i=>at(i,24));
 assert.ok(samples[0]>240);assert.ok(samples.every((x,i)=>i===0||x<samples[i-1]));
 assert.equal(pix.length,n*n*4);
});
test('only actual planted soles get secondary contact, clouds no longer hide grounded property shadow',()=>{
 const z=4,y=1.2,legs=[{x:3.1,y,z,planted:true},{x:3.5,y:y+.1,z,planted:false}];
 const [base,foot]=contactLook({x:3.4,y,z,angle:.5,feet:legs});
 const [glide]=contactLook({x:3.4,y,z,lift:.18,scale:.90});
 assert.deepEqual([base.y,foot.y,foot.x],[y+.008,y+.011,3.1]);
 assert.ok(foot.opacity>base.opacity&&foot.rx<base.rx);
 assert.ok(glide.opacity<base.opacity&&glide.rx>base.rx);
});
test('single instanced atlas bounded for guests/crowds, dispose or empty leaves no drawn objects',()=>{
 const layer=makeContactLight(T,3);
 layer.update(contactLook({x:0,y:0,z:0,feet:[{x:.2,y:0,z:0,planted:true},{x:.4,y:0,z:0,planted:true}]}));
 assert.ok(layer.inst.visible);assert.equal(layer.inst.count,3);
 assert.ok(layer.inst.geometry.getAttribute('contactAlpha').getX(2)>.60);
 layer.update([]);assert.equal(layer.inst.count,0);assert.equal(layer.inst.visible,false);
 layer.dispose();assert.equal(layer.inst.parent,null);
});
