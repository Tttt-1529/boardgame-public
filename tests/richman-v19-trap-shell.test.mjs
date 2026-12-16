import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/sports/vendor/three.module.min.js';
import {createAngelTrapShells,sampleAngelTrapShells} from '../public/richman/next/angel-trap-shell.mjs';
import {angelTrapContact} from '../public/richman/next/angel-trap-timing.mjs';
import {cues} from '../public/richman/next/effect-style.mjs';
import {createGame,legalActions,act,tick} from '../public/richman/next/engine.mjs';

const owners=[{id:'blue'},{id:'red'}];
const entry={key:'trap-hit',trapOwner:'blue',tile:12,step:2,actor:'red',amount:1900};
const run={kind:'walk',actor:'red',path:[11,12,13],start:4800,end:5725,cadence:260,stepsFX:[entry]};
const stage={mapId:'angel',phase:'playing',players:owners,obstacles:{},motion:run};
const scenes=rows=>rows.map(x=>[x.tile,x.stage]);
test('armed clasp holds the actual tile until the authoritative second footfall, opens once and retires',()=>{
 const at=5320;assert.equal(angelTrapContact(stage,entry),at);
 const old=sampleAngelTrapShells(stage,at-1)[0],first=sampleAngelTrapShells(stage,at)[0],open=sampleAngelTrapShells(stage,at+83)[0];
 assert.deepEqual([old.stage,old.open,old.at],['approach',0,at]);
 assert.deepEqual([first.stage,first.open,first.at],['snap',0,at]);
 assert.ok(open.open>.95&&open.lift>.1);
 assert.deepEqual(cues(stage,at-85),[]);assert.equal(cues(stage,at)[0].phase,0);assert.equal(cues(stage,at+83)[0].phase,83/330);assert.deepEqual(cues(stage,at+330),[]);
 assert.equal(sampleAngelTrapShells(stage,at+330)[0].stage,'snap');
 assert.deepEqual(sampleAngelTrapShells(stage,at+405),[]);
 assert.deepEqual(sampleAngelTrapShells({...stage,motion:null},at+84),[]);
 for(const opt of [{reduced:true},{quality:'speed'}])assert.deepEqual(sampleAngelTrapShells(stage,at-83,opt),[]);
 const blocked={...stage,motion:{...run,stepsFX:[{...entry,key:'block'}]}};
 assert.deepEqual(scenes(sampleAngelTrapShells(blocked,at-85)),[[12,'approach']]);
 assert.deepEqual(sampleAngelTrapShells(blocked,at+83),[]);
});
test('shell ownership and path provenance exclude tile hazards, self, reordered steps, mines and other maps',()=>{
 for(const check of [{...entry,trapOwner:undefined},{...entry,trapOwner:'red'},{...entry,trapOwner:'ghost'},{...entry,tile:14},{...entry,step:0},{...entry,step:1},{...entry,key:'trap'},{...entry,key:'fog'}])assert.equal(angelTrapContact(stage,check),null);
 for(const game of [{...stage,mapId:'harbor'},{...stage,motion:{...run,end:5320}},{...stage,motion:{...run,cadence:0}},{...stage,motion:{...run,kind:'settle'}}])assert.equal(angelTrapContact(game,entry),null);
 assert.deepEqual(scenes(sampleAngelTrapShells({...stage,obstacles:{12:{owner:'blue'},8:{owner:'red',kind:'mine'},9:{owner:'blue',kind:'barrier'}}},5290)),[[12,'armed']]);
 assert.deepEqual(sampleAngelTrapShells({...stage,phase:'finished'},5290),[]);
});
test('a real trap card deploys the one existing shell; old saves and low settings still get static shells',()=>{
 const m={kind:'effect',card:'trap',actor:'blue',start:2000,end:2960,fx:{tile:12,key:'trap'}};
 const set={...stage,motion:m,obstacles:{12:{owner:'blue'},13:{owner:'red',kind:'trap'},14:{kind:'mine',owner:'red'},16:{kind:'barrier',owner:'blue'}}};
 const card=sampleAngelTrapShells(set,2120);assert.deepEqual(scenes(card),[[12,'deploy'],[13,'armed']]);assert.ok(card[0].lift>.05&&card[0].open>.6);
 for(const opt of [{reduced:true},{quality:'speed'}])assert.deepEqual(scenes(sampleAngelTrapShells(set,2120,opt)),[[12,'armed'],[13,'armed']]);
 for(const match of [{...m,actor:'red'},{...m,fx:{tile:14}},{...m,card:'mine'},null])assert.deepEqual(scenes(sampleAngelTrapShells({...set,motion:match},2120)),[[12,'armed'],[13,'armed']]);
 assert.deepEqual(scenes(sampleAngelTrapShells(set,2430)),[[12,'armed'],[13,'armed']]);
});
test('base stays planted and the lid pivots from the same hinge; objects share two mesh batches',()=>{
 const scene=new T.Scene(),s=createAngelTrapShells(T,scene),meshes=s.root.children;
 const place=id=>[id*.3,.4,2.1,-.1],at=()=>meshes.map(m=>{const mx=new T.Matrix4();m.getMatrixAt(0,mx);return mx;});
 const empty={tile:12,open:0,lift:0,scale:1};
 s.update([empty,{...empty,tile:13}],place);const a=at();
 s.update([{...empty,open:1}],place);const b=at();
 assert.equal(meshes.length,2);assert.ok(meshes.every(x=>x.count===1));assert.ok(meshes.every(x=>Number.isFinite(x.geometry.attributes.position.array[0])));
 assert.ok(a[0].equals(b[0]));assert.ok(!a[1].equals(b[1]));
 assert.ok(new T.Vector3().setFromMatrixPosition(a[1]).distanceTo(new T.Vector3().setFromMatrixPosition(b[1]))<1e-8);
 assert.ok(meshes.reduce((n,m)=>n+(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0)<2100);
 s.update([],place);assert.ok(!s.root.visible&&meshes.every(x=>!x.count));s.dispose();assert.ok(!s.root.parent);
});
test('authoritative slot labels only placed traps on Angel Island without moving, stopping or refunding their victim',()=>{
 for(const [card,shield,expected,ends] of [['trap',false,1900,13],['trap',true,0,13],['mine',false,2100,12],['barrier',false,0,12]]){
  const seats=[{id:'blue',name:'蓝',avatar:0},{id:'red',name:'红',avatar:1}],base=createGame({seats,mapId:'angel',seed:248,mode:'free',now:100,settings:{campaign:false,cards:0,talents:false}});
  base.spirits=[];base.players[0].position=12;base.players[0].nextRoll=1;base.players[0].hand=[card];
  base.players[1].position=10;base.players[1].nextRoll=3;base.players[1].shield=shield;
  function move(g,seat,x,now){const a=legalActions(g,seat).find(x);assert.ok(a);return act(g,seat,a,now);}
  let g=move(base,'blue',x=>x.type==='card',200);assert.equal(g.motion.end,1160);
  g=tick(g,g.motion.end);g=move(g,'blue',x=>x.type==='roll',1200);
  g=tick(g,g.motion.end);g=tick(g,g.motion.end);assert.equal(g.actor,'red');
  const cash=g.players.map(p=>p.cash);g=move(g,'red',x=>x.type==='roll',g.turnStartedAt+20||4000);g=tick(g,g.motion.end);
  assert.equal(g.players[1].position,ends);assert.equal(g.obstacles[12],undefined);
  assert.deepEqual(g.players.map((p,i)=>p.cash-cash[i]),[expected,expected?-expected:0]);
  const entry=g.motion.stepsFX.filter(x=>x.tile===12).at(-1);
  assert.equal(entry.trapOwner,card==='trap'?'blue':undefined);assert.equal(entry.step,2);
 }
});
