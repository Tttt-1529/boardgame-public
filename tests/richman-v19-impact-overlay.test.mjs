import test from 'node:test';
import assert from 'node:assert/strict';
import {createAngelImpactOverlay} from '../public/richman/next/angel-impact-overlay.mjs';
import {sampleAngelImpactReadability} from '../public/richman/next/angel-impact-readability.mjs';

class Element {
 constructor(doc,tag){this.ownerDocument=doc;this.tag=tag;this.children=[];this.style={};this.attrs=new Map();}
 appendChild(el){el.remove();el.parentNode=this;this.children.push(el);}
 remove(){if(!this.parentNode)return;const old=this.parentNode;old.children.splice(old.children.indexOf(this),1);this.parentNode=null;}
 getAttribute(k){return this.attrs.get(k)??null;}
 setAttribute(k,v){this.attrs.set(k,v);}
 removeAttribute(k){this.attrs.delete(k);}
}
function fixture(){
 const doc={creates:0,createElementNS(ns,tag){assert.equal(ns,'http://www.w3.org/2000/svg');this.creates++;return new Element(this,tag);}};
 const host=new Element(doc,'board');host.clientWidth=855;host.clientHeight=575;
 return {doc,host};
}
function packet(guard=false,phase=.8){
 const cue=guard?{key:'block',target:'p1',phase,id:'8-blocked'}:{key:'launch',variant:'hit',target:'p1',phase,id:8};
 return sampleAngelImpactReadability({cue,motion:{kind:'effect',actor:'p0'},
  face:{x:420,y:120,width:60,height:60},floor:{x:450,y:240},viewport:{width:855,height:575}});
}
test('one fixed SVG layer reuses paired strokes, preserves guard and hit palettes and never accepts pointer/focus',()=>{
 const {doc,host}=fixture(),overlay=createAngelImpactOverlay(),guard=packet(true),hit=packet();
 assert.equal(overlay.show(host,guard),true);
 const [svg]=host.children,initial=svg.children.slice(),created=doc.creates;
 assert.equal(svg.getAttribute('aria-hidden'),'true');assert.equal(svg.getAttribute('focusable'),'false');
 assert.equal(svg.style.pointerEvents,'none');assert.equal(svg.getAttribute('viewBox'),'0 0 855 575');
 assert.equal(svg.getAttribute('data-impact-kind'),'guard');
 assert.ok(initial[0].children.every(line=>line.tag==='line'));
 assert.equal(initial[0].children[0].getAttribute('stroke'),guard.palette.edge);
 assert.equal(initial[0].children[1].getAttribute('stroke'),guard.palette.core);
 assert.equal(overlay.show(host,hit),true);
 assert.equal(svg.getAttribute('data-impact-kind'),'hit');
 assert.equal(svg.children[0],initial[0]);assert.equal(doc.creates,created);
 assert.equal(initial[0].children[0].getAttribute('stroke'),hit.palette.edge);
 assert.ok(initial.slice(hit.strips.length).every(g=>g.getAttribute('display')==='none'));
 assert.deepEqual(host.children,[svg]);
});
test('clear, invalid packets, host transfer and dispose leave no stale visible overlay',()=>{
 const {doc,host}=fixture(),overlay=createAngelImpactOverlay(),p=packet();
 assert.equal(overlay.show(host,p),true);const [svg]=host.children;
 overlay.clear();assert.equal(svg.getAttribute('display'),'none');assert.equal(svg.getAttribute('data-impact-kind'),null);
 const other=new Element(doc,'board');other.clientWidth=390;other.clientHeight=290;
 const q={...p,viewport:{width:390,height:290}};
 overlay.show(other,q);
 assert.equal(host.children.length,0);assert.equal(other.children[0],svg);assert.equal(svg.getAttribute('viewBox'),'0 0 390 290');
 assert.equal(overlay.show(other,{...q,strips:[{alpha:.4,from:{x:NaN,y:1},to:{x:2,y:3}}]}),false);
 assert.equal(svg.getAttribute('display'),'none');assert.equal(svg.getAttribute('data-impact-kind'),null);
 overlay.show(other,q);overlay.dispose();overlay.dispose();
 assert.equal(other.children.length,0);assert.equal(overlay.show(other,q),false);
});
