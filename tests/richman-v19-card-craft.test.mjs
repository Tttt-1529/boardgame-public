import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/sports/vendor/three.module.min.js';
import {act,createGame,tick} from '../public/richman/next/engine.mjs';
import {cues} from '../public/richman/next/effect-style.mjs';
import {angelCardCue,angelCardTitle,makeAngelCardClock,sampleAngelCardBeat} from '../public/richman/next/angel-card-cue.mjs';
import {createAngelCardStage} from '../public/richman/next/angel-card-stage.mjs';
const seats=[{id:'a',name:'水鋭',avatar:0},{id:'b',name:'远路',avatar:1}];
const cue=(card,phase=.33)=>{
 let game=createGame({seats,mapId:'angel',mode:'free',seed:222,now:0});
 game.players[0].hand=[card];
 game=act(game,'a',{type:'card',index:0,...(card==='audit'?{target:'b'}:{})},200);
 const motion=game.motion,active=cues(game,motion.start+(motion.end-motion.start)*phase)[0];
 return {game,active,card:angelCardCue(game,active)};
};
test('skill sheet has a specific glyph only from the authority seat and card, not rent or blocked contacts',()=>{
 for(const [id,m] of [['shield','bastion'],['reverse','switchback'],['audit','ledger']]){
  const {game,active,card}=cue(id,.33);
  assert.equal(card.slot,1);assert.equal(card.actor,'a');assert.match(angelCardTitle(card),/^1号 水鋭 ·/);
  assert.equal(card.motif,m);assert.notEqual(card.rim,card.color);
  assert.equal(angelCardCue(game,{...active,actor:'b'}),null);
  assert.equal(angelCardCue(game,{...active,variant:'blocked'}),null);
  assert.equal(angelCardCue(game,{...active,id:active.id-1}),null);
  if(id==='audit'){
   assert.equal(angelCardCue(game,{...active,amount:0}),null);
   const rent={...game,motion:{...game.motion,kind:'settle',card:null}};
   assert.equal(angelCardCue(rent,active),null);
  }
 }
 assert.equal(sampleAngelCardBeat(.038),null);assert.equal(sampleAngelCardBeat(.146).stage,'hand');
 assert.equal(sampleAngelCardBeat(.48).stage,'read');assert.equal(sampleAngelCardBeat(.92),null);
});
test('actual three-dimensional card begins in a palm, reads in a bounded pocket, and does not draw in speed or reduced',()=>{
 const stage=createAngelCardStage(T);
 const camera=new T.OrthographicCamera(-13,13,8,-8,.1,90);
 camera.position.set(0,12,16);camera.lookAt(0,0,0);camera.updateMatrixWorld();
 const palm=new T.Object3D();palm.position.set(-7.1,1.15,1.2);palm.updateMatrixWorld();
 const source=new T.Vector3(-6,1,1);
 const options={camera,source,sourceHands:[palm],viewport:{width:760,height:470},protectedRects:[{x:170,y:165,width:30,height:23}]};
 try{
  const hand=stage.draw(cue('shield',.145).card,options);assert.equal(hand.stage,'hand');assert.equal(hand.handGap,0);
  const first=stage.draw(cue('reverse',.44).card,options);assert.equal(first.stage,'read');
  assert.ok(first.protected&&first.rect.x>0&&first.rect.width>=28);
  assert.equal(stage.root.children.filter(n=>n.visible).length,3);
  const bounded=[];stage.root.traverse(n=>{if(n.isMesh)bounded.push(n.geometry.attributes.position.array);});
  assert.ok(bounded.length>=3&&bounded.every(a=>a.every(Number.isFinite)));
  for(const still of [{quality:'speed'},{reduced:true},{protectedRects:[{x:0,y:0,width:760,height:470}]}]){
   assert.equal(stage.draw(cue('audit',.42).card,{...options,...still}),null);assert.equal(stage.root.visible,false);
  }
  assert.equal(stage.draw(cue('audit',.14).card,{...options,sourceHands:[]}),null);
 }finally{stage.dispose();}
});
test('slow display can skip tiny hand frames and recover one read; never carries into another action',()=>{
 const {game,card}=cue('shield',.15), now=game.motion.start;
 const clock=makeAngelCardClock();
 const fast=clock.read({game,cue:card,now:now+145,frameGap:16});assert.equal(fast.phase,card.phase);
 const l=tick(game,game.motion.end+101);
 const recovered=clock.read({game:l,now:game.motion.end+101});assert.equal(recovered.catchUp,'end-frame');assert.equal(recovered.serial,card.serial);
 clock.shown(recovered,{stage:'read'});
 assert.equal(clock.read({game:l,now:game.motion.end+130}),null);
 clock.clear();
 const late=clock.read({game,cue:card,now:now+145,frameGap:160});
 assert.equal(late.catchUp,'slow-frame');assert.equal(late.phase,.395);
 clock.shown(late,{stage:'read'});assert.equal(clock.read({game,cue:{...card,phase:.22},now:now+213,frameGap:16}).phase,.395);
 assert.equal(clock.read({game:{...game,motion:{...game.motion,serial:3,kind:'dice'}},now:now+280}),null);
 assert.equal(clock.read({game:l,now:game.motion.end+131}),null);
});
