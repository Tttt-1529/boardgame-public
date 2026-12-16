import test from 'node:test';
import assert from 'node:assert/strict';
import {createAngelStudioControls} from '../public/richman/next/angel-studio-controls.mjs';
const pad=(pressed=[],i=0)=>[{id:'test'+i,index:i,connected:true,mapping:'standard',buttons:Array.from({length:17},(_,s)=>({pressed:pressed.includes(s)}))}];
test('the studio waits for release on entry or device change and never dispatches repeated confirm',()=>{
 const doc={hidden:false,defaultView:{Event},activeElement:null};
 const states=[],nodes=[];
 const item=(x,y,kind='button')=>{
  const a={isConnected:true,disabled:false,min:'0',max:'1000',value:'350',
   matches:s=>s===(kind==='range'?'input[type=range]':'button'),
   closest:()=>null,getClientRects:()=>[{}],getBoundingClientRect:()=>({left:x,top:y,width:60,height:25}),
   focus:()=>{doc.activeElement=a;},click:()=>states.push('confirm'),dispatchEvent:e=>states.push([e.type,a.value]),scrollIntoView:()=>{}};
  nodes.push(a);return a;
 };
 const first=item(0,0),second=item(80,0),range=item(0,40,'range');
 const root={ownerDocument:doc,contains:e=>nodes.includes(e),querySelectorAll:()=>nodes};
 const op=createAngelStudioControls(root,{back:()=>states.push('back'),play:()=>states.push('play')});first.focus();
 assert.equal(op.poll(pad([0]),100),false);
 assert.equal(op.poll(pad([0]),110),false);assert.deepEqual(states,[]);
 op.poll(pad(),120);
 assert.equal(op.poll(pad([15]),130),true);assert.equal(doc.activeElement,second);
 op.poll(pad(),140);assert.equal(op.poll(pad([0]),150),true);assert.equal(op.poll(pad([0]),160),false);
 assert.deepEqual(states,['confirm']);
 range.focus();op.poll(pad(),170);op.poll(pad([15]),180);assert.equal(range.value,'400');
 op.poll(pad([15]),500);assert.equal(range.value,'400');
 op.poll(pad([15]),602);assert.equal(range.value,'450');
 op.poll(pad(),620);op.poll(pad([1]),640);assert.equal(states.at(-1),'back');
 op.poll(pad([0],1),650);assert.equal(states.at(-1),'back');
 op.poll(pad([],1),661);doc.hidden=true;op.poll(pad([0],1),663);doc.hidden=false;op.poll(pad([0],1),680);assert.equal(states.at(-1),'back');
});
