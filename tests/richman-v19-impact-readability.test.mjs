import assert from 'node:assert/strict';
import test from 'node:test';
import {createGame,act,legalActions,tick} from '../public/richman/next/engine.mjs';
import {cues} from '../public/richman/next/effect-style.mjs';
import {angelReadableBeat,sampleAngelImpactReadability} from '../public/richman/next/angel-impact-readability.mjs';

const seats=Array.from({length:4},(_,avatar)=>({id:'p'+avatar,name:'Test '+avatar,avatar,ai:false}));
function fixture(){
 const g=createGame({mapId:'angel',seed:53,mode:'free',now:0,seats,settings:{campaign:true,cards:0}});
 g.spirits=[];return g;
}
function card(shield){
 const g=fixture(),p=g.players[0],victim=g.players[1];
 p.hand=['launch'];victim.position=1;victim.shield=shield;
 const action=legalActions(g,'p0').find(x=>x.target==='p1');assert.ok(action);
 const after=act(g,'p0',action,1000);return {after,cue:phase=>{
  const m=after.motion;return cues(after,m.start+(m.end-m.start)*phase).at(-1);
 }};
}
const rect={x:430,y:126,width:52,height:59};
const view={width:855,height:575};
const safe={x:512,y:125,width:72,height:93};
const layout=(c,p,opt={})=>sampleAngelImpactReadability({cue:c.cue(p),motion:c.after.motion,face:rect,
 source:{x:600,y:120},floor:{x:451,y:226},viewport:view,protectedRects:[safe],...opt});
const inRect=(p,r)=>p.x>r.x&&p.x<r.x+r.width&&p.y>r.y&&p.y<r.y+r.height;

test('real legal hit and guard stay distinct and start on their existing phases',()=>{
 const hit=card(false),guard=card(true);
 assert.equal(angelReadableBeat(hit.cue(.60),hit.after.motion),null);
 assert.ok(angelReadableBeat(hit.cue(.61),hit.after.motion).phase<1e-10);
 assert.equal(angelReadableBeat(hit.cue(.74),hit.after.motion).kind,'hit');
 assert.equal(angelReadableBeat(guard.cue(.57),guard.after.motion),null);
 const caught=angelReadableBeat(guard.cue(.58),guard.after.motion);
 assert.equal(caught.kind,'guard');assert.ok(caught.phase<1e-10);assert.equal(caught.target,'p1');
 assert.equal(guard.after.players[1].cash,10000);assert.ok(hit.after.players[1].cash<10000);
 const a=layout(hit,.72),b=layout(guard,.72);
 assert.notEqual(a.palette.glyph,b.palette.glyph);assert.notEqual(a.strips.filter(x=>x.layer==='perimeter').length,b.strips.filter(x=>x.layer==='perimeter').length);
 assert.deepEqual(layout(hit,1).focus,{zoom:1,x:50,y:50,beat:'overview'});
});

test('real walk trap and blocked trap identify the walking actor, not the attacker',()=>{
 for(const shield of [false,true]){
  let g=fixture();g.players[0].position=2;g.players[0].nextRoll=1;g.players[0].shield=shield;
  g.obstacles[3]={owner:'p1',kind:'trap'};g=act(g,'p0',{type:'roll'},100);
  g=tick(g,g.motion.end);const live=cues(g,g.motion.start+g.motion.cadence).at(-1),beat=angelReadableBeat(live,g.motion);
  assert.equal(beat.target,'p0');assert.equal(beat.kind,shield?'guard':'hit');
 }
});

test('full and light stroke ink never overlaps face or reserved label, even at screen edges',()=>{
 for(const c of [card(false),card(true)])for(const reduced of [false,true])for(const phase of [.67,.72,.79,.91]){
  for(const face of [rect,{x:5,y:12,width:32,height:42},{x:798,y:432,width:45,height:57}]){
   const res=layout(c,phase,{reduced,face,boardAnchors:[{x:20,y:20},{x:830,y:542}]});
   assert.ok(res.strips.length>0);
   assert.ok(res.focus.zoom<=1.105);
   if(reduced)assert.equal(res.focus.zoom,1);
   for(const s of res.strips)for(let n=0;n<=24;n++){
    const k=n/24,pt={x:s.from.x+(s.to.x-s.from.x)*k,y:s.from.y+(s.to.y-s.from.y)*k};
    assert.ok(!inRect(pt,res.face));assert.ok(!inRect(pt,safe));assert.ok(inRect(pt,{x:1,y:1,width:853,height:573}));
   }
  }
 }
 assert.equal(layout(card(false),.74,{routeChoice:true}),null);
 assert.equal(layout(card(false),.74,{face:null}),null);
 const hit=card(false);
 assert.equal(layout(hit,.72,{boardAnchors:[{x:1,y:1}]}).focus.zoom,1);
 assert.ok(layout(hit,.72).focus.zoom>1.06);
});

test('light motion does not drift, flash, seek the actor or change the server beat',()=>{
 const hit=card(false),a=layout(hit,.69,{reduced:true}),b=layout(hit,.88,{reduced:true});
 assert.deepEqual(a.strips,b.strips);assert.deepEqual(a.focus,b.focus);
 assert.notEqual(a.phase,b.phase);assert.equal(a.id,b.id);
});

test('native camera handoff blends into and back to the ordinary shot',()=>{
 const hit=card(false),baseFocus={zoom:1.21,x:52,y:43,beat:'resolve'};
 const a=layout(hit,.61,{baseFocus}),b=layout(hit,.62,{baseFocus});
 assert.deepEqual(a.focus,baseFocus);
 assert.ok(Math.abs(b.focus.zoom-a.focus.zoom)<.01);
 assert.ok(layout(hit,.71,{baseFocus}).focus.zoom<1.11);
 assert.deepEqual(layout(hit,1,{baseFocus}).focus,baseFocus);
});
