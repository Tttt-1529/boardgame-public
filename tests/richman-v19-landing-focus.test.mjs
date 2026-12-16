import assert from 'node:assert/strict';
import test from 'node:test';
import {act,createGame,legalActions,tick} from '../public/richman/next/engine.mjs';
import {boardFor} from '../public/richman/next/catalog.mjs';
import {ground,groundXY,sampleWalk} from '../public/richman/next/movement.mjs';
import {cameraIntent,projectFlat,projectTile} from '../public/richman/next/board-projection.mjs';
import {focusPoint,sampleAngelFocus} from '../public/richman/next/angel-camera-focus.mjs';
import {sampleAngelLandingFocus} from '../public/richman/next/angel-landing-focus.mjs';

const viewport={width:855,height:575};
const seats=Array.from({length:4},(_,avatar)=>({id:'p'+avatar,name:'Player '+avatar,avatar,ai:false}));
function fixture({position=0,lock=4,target=28,actorAvatar=0}={}){
 const g=createGame({seats:seats.map((s,i)=>i===0?{...s,avatar:actorAvatar}:s),seed:53,mapId:'angel',mode:'free',now:100,settings:{campaign:true,cards:0}});
 g.spirits=[];g.players[0].position=position;g.players[0].nextRoll=lock;
 const dice=act(g,'p0',legalActions(g,'p0').find(a=>a.type==='roll'),120);
 const state=tick(dice,dice.motion.end);
 const route=legalActions(state,'p0').find(a=>a.type==='direction'&&a.target===target);
 return {state,walk:route?act(state,'p0',route,dice.motion.end+1):state};
}
function sampler(g){
 const map=boardFor(g),motion=g.motion,actor=g.players[0],pitch=cameraIntent(g);
 const absolute=([x,y])=>({x:x*viewport.width/1100,y:y*viewport.height/740});
 const landing=absolute(projectTile(map.tiles[motion.path.at(-1)],pitch));
 const elapsed=motion.end-motion.start;
 const sample=(t,options={})=>{
  const now=motion.start+t,pose=sampleWalk(motion,actor,map,now,groundXY,true);
  const foot=absolute(projectFlat(pose.x,pose.z,pose.y,pitch));
  const baseFocus=sampleAngelFocus(g,map,now,pitch);
  const focus=sampleAngelLandingFocus({motion,now,viewport,foot,landing,baseFocus,...options});
  return {focus,baseFocus,foot,pose};
 };
 return {motion,map,landing,elapsed,sample};
}
const locate=(p,f)=>focusPoint(p.x/viewport.width*100,p.y/viewport.height*100,f)
 .map((x,i)=>x*[viewport.width,viewport.height][i]/100);
const delta=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
test('true four-hop R-style raised shortcut settles earlier without tilting, moving destination or delaying buy choice',()=>{
 const {state,walk}=fixture();
 assert.deepEqual(state.pending.options,[1,28]);assert.equal(cameraIntent(state),53);
 const {motion,map,landing,elapsed,sample}=sampler(walk);
 assert.deepEqual(motion.path,[28,29,30,31]);assert.equal(cameraIntent(walk),44);
 assert.ok(ground(map.tiles[30])-ground(map.tiles[31])>.3);
 const early=sample(360);assert.deepEqual(early.focus,early.baseFocus);
 const a=sample(900),b=sample(1000);
 const before=delta(locate(landing,a.baseFocus),locate(landing,b.baseFocus)),after=delta(locate(landing,a.focus),locate(landing,b.focus));
 assert.ok(before>1.8&&after<before*.35,[before,after]);
 assert.equal(b.pose.phase,'settle');assert.equal(b.focus.beat,'landing-rest');
 assert.ok(Math.abs(sample(elapsed-1).focus.zoom-1)<.00001);
 assert.equal(sample(elapsed).focus.zoom,1);
 assert.ok(b.focus.zoom>b.baseFocus.zoom);
 const atTime=tick(walk,motion.end);
 assert.equal(atTime.players[0].position,31);assert.equal(atTime.pending.kind,'estate');
 assert.ok(legalActions(atTime,'p0').some(a=>a.type==='buy'));
 console.log('raised shortcut final 100ms landing-marker travel, px',before.toFixed(3),'→',after.toFixed(3),'contact zoom',b.baseFocus.zoom.toFixed(4),'→',b.focus.zoom.toFixed(4));
});
test('ascending and descending terminal envelopes do not re-zoom or change authoritative foot/contact',()=>{
 for(const options of [{position:2,lock:4},{position:9,lock:3},{position:0,lock:4,actorAvatar:1}]){
  const {motion,elapsed,sample}=sampler(fixture(options).walk);
  let previous=Infinity;
  for(let t=Math.ceil(motion.cadence*(motion.path.length-1));t<=elapsed;t+=5){
   const {focus,pose}=sample(t);
   assert.ok(focus.zoom<=previous+.0004,[options,t,focus.zoom,previous]);
   assert.ok(focus.zoom>=1);assert.ok(pose.step<=motion.path.length);
   previous=focus.zoom;
  }
 }
});
test('landmark and HUD clearance caps the sampling crop without touching the authored pitch',()=>{
 const {sample}=sampler(fixture().walk);
 const time=950,anchor={x:829,y:309,radius:9};
 const unconstrained=sample(time),limit=sample(time,{anchors:[anchor]});
 assert.ok(limit.focus.zoom<unconstrained.focus.zoom);
 assert.ok(locate(anchor,limit.focus)[0]<=viewport.width-(9+.012*viewport.height)+.01);
 const label={x:845,y:296,width:19,height:32};
 const safe=sample(time,{anchors:[anchor],safeUI:[label]});
 assert.ok(safe.focus.zoom<=limit.focus.zoom);
 const after=locate(anchor,safe.focus);
 assert.ok(after[0]<=label.x-anchor.radius);
});
test('existing branch/readability cues and light framing win over the local walk finish',()=>{
 const {sample}=sampler(fixture().walk);
 assert.deepEqual(sample(950,{routeChoice:true}).focus,{zoom:1,x:50,y:50,beat:'choose'});
 assert.deepEqual(sample(950,{reduced:true}).focus,{zoom:1,x:50,y:50,beat:'overview'});
 for(const cue of ['impact-hit','block','fortune','sprout','fog','purchase']){
  const withCue=sample(950,{priorityCue:{key:cue}});
  assert.deepEqual(withCue.focus,withCue.baseFocus);
 }
 const old=sampleAngelLandingFocus({motion:{kind:'walk',path:[1],start:0,end:380},now:390,baseFocus:{zoom:1.1,x:40,y:40}});
 assert.equal(old.zoom,1.1);
});
