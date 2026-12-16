import assert from 'node:assert/strict';
import test from 'node:test';
import {createAngelGameControls,pickAngelSpatial} from '../public/richman/next/angel-game-controls.mjs';
function fixture(){
 const doc={hidden:false,activeElement:null,querySelectorAll:()=>doc.dialog?[doc.dialog]:[]};
 const root={ownerDocument:doc,contains:n=>n?.root===root};
 const mk=(id,x,y,{scope=root,form=false}={})=>{
  const el={root:scope,isConnected:true,disabled:false,focus(){if(!this.disabled)doc.activeElement=this;},blur(){doc.activeElement=doc.body;},
   closest:q=>form&&q.startsWith('input')?el:null,getClientRects:()=>el.isConnected?[{}]:[],getAttribute:()=>null,
   getBoundingClientRect:()=>({left:x-5,top:y-5,width:10,height:10})};return {id,el,point:{x,y}};
 };
 doc.body=mk('body',0,0,{scope:null}).el;doc.activeElement=doc.body;
 const next=mk('next',100,100),form=mk('select',150,150,{form:true});
 let choices=[mk('south',0,90),mk('east',90,0),mk('west',-90,0)];
 let state={enabled:true,blocked:false,routeKey:'A',routeOrigin:{x:0,y:0}},checks=0,conditional,act=[];
 const controls=createAngelGameControls({root,guardNative:el=>el===next.el,read:()=>{checks++;return conditional?.(checks)??state;},routeItems:()=>choices,navItems:()=>[next],
  activate:(choice,kind,s)=>{act.push([choice.id,kind,s.routeKey]);return true;}});
 const key=(key,repeat=false)=>{
  const e={key,repeat,target:doc.activeElement,preventDefault(){this.defaultPrevented=true;},stopPropagation(){this.stopped=true;}};
  assert.equal(controls.keydown(e),!!e.defaultPrevented);return e;
 };
 let time=1000;
 const pad=(pressed=[],dt=16,index=0)=>controls.poll([{id:'mock',index,mapping:'standard',buttons:Array.from({length:16},(_,i)=>({pressed:pressed.includes(i)}))}],time+=dt);
 const release=()=>{const e={key:' ',target:doc.activeElement,preventDefault(){this.defaultPrevented=true;}};controls.keyup(e);return e;};
 return {doc,mk,next,form,controls,key,release,pad,act,state,choices:()=>choices,replace:v=>{choices=v;},check:v=>{checks=0;conditional=v;}};
}
test('spatial movement picks board direction, not DOM order',()=>{
 const f=fixture(),[south,east,west]=f.choices();
 assert.equal(pickAngelSpatial(f.choices(),null,'right',f.state.routeOrigin),east);
 assert.equal(pickAngelSpatial(f.choices(),null,'left',f.state.routeOrigin),west);
 assert.equal(pickAngelSpatial(f.choices(),null,'down',f.state.routeOrigin),south);
 assert.equal(pickAngelSpatial(f.choices(),west,'right',f.state.routeOrigin),east);
});
test('first A enters fork; hold cannot confirm; B only restores local focus',()=>{
 const f=fixture();f.next.el.focus();
 f.pad([]);f.pad([0]);assert.equal(f.doc.activeElement,f.choices()[0].el);
 for(let i=0;i<8;i++)f.pad([0],100);
 assert.deepEqual(f.act,[]);
 f.pad([]);f.pad([1]);assert.equal(f.doc.activeElement,f.next.el);assert.deepEqual(f.act,[]);
 f.pad([]);f.pad([14]);assert.equal(f.doc.activeElement,f.choices()[2].el);
 f.pad([]);f.pad([0]);f.pad([]);f.pad([0]);assert.deepEqual(f.act,[['west','route','A']]);
});
test('normal Tab and forms/modals remain native; explicit keyboard direction/confirm has safe defaults',()=>{
 const f=fixture();assert.equal(f.key('Tab').defaultPrevented,undefined);
 f.form.el.focus();assert.equal(f.key('ArrowRight').defaultPrevented,undefined);assert.equal(f.key('Enter').defaultPrevented,undefined);
 f.doc.body.focus();f.doc.dialog=f.mk('dialog',5,5).el;assert.equal(f.key('ArrowRight').defaultPrevented,undefined);
 f.doc.dialog=null;f.key('Enter');for(let i=0;i<5;i++)f.key('Enter',true);
 assert.deepEqual(f.act,[]);f.key('Escape');f.key('ArrowRight');f.key('Enter');
 assert.deepEqual(f.act,[['east','route','A']]);
});
test('stale route selection, detached DOM, background/reconnect and held controls cannot submit new actions',()=>{
 const f=fixture();f.pad([]);f.pad([15]);f.pad([]);
 f.state.routeKey='B';f.choices()[1].el.isConnected=false;
 f.replace(f.choices().map(x=>f.mk(x.id,x.point.x,x.point.y)));
 f.pad([0]);f.pad([0]);assert.deepEqual(f.act,[]);
 f.pad([]);f.pad([0]);assert.deepEqual(f.act,[]);
 f.pad([]);f.doc.hidden=true;f.pad([0]);f.doc.hidden=false;f.pad([0],1300);assert.deepEqual(f.act,[]);
 f.pad([]);f.pad([14]);f.pad([]);f.pad([0]);assert.deepEqual(f.act,[['west','route','B']]);
});
test('route state is read again immediately before callback to reject concurrent update',()=>{
 const f=fixture();f.key('ArrowRight');
 f.check(reads=>reads>=2?{...f.state,routeKey:'C'}:f.state);
 f.key('Enter');assert.deepEqual(f.act,[]);
});
test('direction repeats only after initial delay and only in range; reconnect baseline is edge-free',()=>{
 const f=fixture();f.replace([f.mk('a',2,0),f.mk('b',20,0),f.mk('c',40,0)]);
 f.pad([]);f.pad([14]);assert.equal(f.doc.activeElement,f.choices()[0].el);
 f.pad([]);f.pad([15]);assert.equal(f.doc.activeElement,f.choices()[1].el);
 f.pad([15],319);assert.equal(f.doc.activeElement,f.choices()[1].el);
 f.pad([15],1);assert.equal(f.doc.activeElement,f.choices()[2].el);
 f.pad([15],200);assert.equal(f.doc.activeElement,f.choices()[2].el);
 f.controls.poll([],3000);f.pad([0],1500,1);assert.deepEqual(f.act,[]);
 f.pad([],16,1);f.pad([0],16,1);assert.deepEqual(f.act,[['c','route','A']]);
});
test('direction with A does not approve the previous focused route',()=>{
 const f=fixture();f.pad([]);f.pad([14]);f.pad([]);assert.equal(f.doc.activeElement,f.choices()[2].el);
 f.pad([15,0]);assert.equal(f.doc.activeElement,f.choices()[1].el);
 assert.deepEqual(f.act,[]);f.pad([]);f.pad([0]);assert.deepEqual(f.act,[['east','route','A']]);
});
test('native Enter repeat ignored; Space release after scope or focus change cannot buy',()=>{
 const f=fixture();f.state.routeKey=null;f.state.navKey='before';f.next.el.focus();
 assert.equal(f.key('Enter').defaultPrevented,true);assert.ok(f.key('Enter',true).defaultPrevented);assert.deepEqual(f.act,[['next','navigation',null]]);
 assert.equal(f.key(' ').defaultPrevented,undefined);assert.equal(f.release().defaultPrevented,undefined);
 f.key(' ');f.state.navKey='new offer';assert.ok(f.release().defaultPrevented);
 f.key(' ');f.doc.body.focus();assert.ok(f.release().defaultPrevented);
});
