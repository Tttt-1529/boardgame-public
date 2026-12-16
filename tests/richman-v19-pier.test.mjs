import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,tick,viewFor,legalActions} from '../public/richman/next/engine.mjs';
import {boardFor} from '../public/richman/next/catalog.mjs';
import {createPierWatch,pierChart,pierMarkup,pierReadDelay} from '../public/richman/next/angel-pier-slip.mjs';
function coast(steps=5,barrier=false) {
 const seats=[5,1,8,11].map((avatar,i)=>({id:'a'+i,name:'seat'+i,avatar}));
 const game=createGame({seats,mapId:'angel',mode:'free',seed:248,now:0,settings:{limit:8,turnSeconds:120,campaign:false,cards:0}});
 game.players.forEach((p,i)=>{p.position=[6-steps,6,8,9][i];p.visualFrom=null;p.hand=[];});
 game.players[0].nextRoll=steps;
 game.spirits.forEach((p,i)=>p.position=9+i);
 if(barrier)game.obstacles[4]={owner:'a1',kind:'barrier'};
 const dice=act(game,game.actor,{type:'roll'},10),walk=tick(dice,dice.motion.end+35),land=tick(walk,walk.motion.end+35);
 return {game,dice,walk,land,time:walk.motion.end+50};
}
test('full motion requests one early walk boundary with sound off, reduced/hidden silent games need none',()=>{
 const {dice,walk}=coast(1);
 assert.equal(walk.motion.end-walk.motion.start,417);
 const due=pierReadDelay(dice.motion,10,true,false);
 assert.equal(due,1030+112);
 assert.equal(pierReadDelay(dice.motion,10,true,true),due);
 assert.equal(pierReadDelay(dice.motion,10,false,true),due);
 assert.equal(pierReadDelay(dice.motion,10,false,false),null);
 assert.equal(pierReadDelay(walk.motion,10,true,true),null);
 assert.equal(pierReadDelay(dice.motion,dice.motion.end+1000,true,true),null);
 for(let drift=0;drift<=100;drift++)assert.ok(due+10>dice.motion.end+drift&&due+10<dice.motion.end+drift+walk.motion.cadence);
});
test('retains the public walk only until the first actual choice; no hidden state, price or deadline drift',()=>{
 for(const count of [1,5]){
  const {dice,walk,land,time}=coast(count),slip=land.arrival;
  assert.deepEqual(Object.keys(slip).sort(),['actor','end','from','path','serial']);
  assert.deepEqual(slip.path,walk.motion.path);assert.equal(slip.from,6-count);
  assert.equal(slip.end,walk.motion.end);assert.equal(slip.serial,dice.motion.serial+1);
  const other=viewFor(land,'a1');assert.deepEqual(other.arrival,slip);
  assert.equal(other.players[0].hand,undefined);assert.equal(other.rng,undefined);
  assert.equal(land.deadline,walk.motion.end+35+120000);
  const clean=structuredClone(land);delete clean.arrival;
  for(const action of legalActions(land,land.actor)){
   const g=act(land,land.actor,action,time);
   assert.equal(g.arrival,undefined);assert.deepEqual(g,act(clean,clean.actor,action,time));
   if(action.type==='buy')assert.equal(g.players[0].cash,8855);
  }
 }
});
test('stall can skip the whole walk or retain only touchdown; one diagram, one animation, no replay after buy',()=>{
 const {dice,walk,land,time}=coast();
 for(const phase of [null,'hold','settle','idle']){
  const watch=createPierWatch();
  watch.change(dice,dice.motion.start,true);
  if(phase){watch.change(walk,walk.motion.start,true);watch.drawn(walk.motion,phase);}
  watch.change(land,time,true);
  assert.deepEqual(watch.take(),{...land.arrival,animate:true});
  watch.change(land,time+3,true);assert.equal(watch.take().animate,false);
  watch.change(act(land,land.actor,{type:'buy',tile:6},time+4),time+5,true);assert.equal(watch.take(),null);
 }
});
test('ordinary submitted movement, reduced motion, fresh page, disconnect and mismatches must not draw a slip',()=>{
 const {dice,walk,land,time}=coast();
 for(const phase of ['launch','travel','contact']){
  const watch=createPierWatch();watch.change(dice,10,true);watch.change(walk,walk.motion.start,true);
  watch.drawn(walk.motion,phase);watch.change(land,time,true);assert.equal(watch.take(),null);
 }
 for(const adjust of [
   (w,g)=>w.clear(),(w,g)=>delete g.arrival,(w,g)=>g.arrival.serial++,(w,g)=>g.arrival.from++,
   (w,g)=>g.arrival.actor='a1',(w,g)=>g.arrival.path=[],(w,g)=>g.players[0].position=2,
   (w,g)=>g.pending=null,(w,g)=>g.mapId='harbor',(w,g)=>g.arrival.end-=5001,
   (w,g)=>g.arrival.end=time+1
 ]){
  const watch=createPierWatch(),g=structuredClone(land);
  watch.change(dice,10,true);adjust(watch,g);watch.change(g,time,true);
  assert.equal(watch.take(),null,String(adjust));
 }
 const fresh=createPierWatch();fresh.change(land,time,true);assert.equal(fresh.take(),null);
 fresh.change(dice,10,true);fresh.change(land,time,false);assert.equal(fresh.take(),null);
});
test('receipt plots real tile centres; no automatic extension after a forced stop',()=>{
 const {land}=coast(5,true),map=boardFor(land);
 const r=land.arrival;assert.equal(land.lastRoll,5);assert.deepEqual(r.path,[2,3,4]);
 const points=pierChart(r,map);assert.equal(points.length,4);
 for(const [x,y] of points)assert.ok(x>=10&&x<=110&&y>=10&&y<=50);
 const html=pierMarkup(r,map,{label:'1',color:'#56C9FF'},String);
 assert.match(html,/刚走过 3 格/);assert.match(html,/data-pier-slip="1,2,3,4"/);assert.match(html,/#56C9FF/);
 assert.equal(pierMarkup({...r,path:[99]},map,{},String),'');
});
test('first-roll warmup compiles a small subset once; one shared program read, no die drawn or model loaded',async()=>{
 const T=await import('../public/sports/vendor/three.module.min.js');
 const {angelEffects}=await import('../public/richman/next/angel-fx.mjs');
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,10);
 const stage=angelEffects(T,scene,()=>assert.fail('warmup should not create a spirit'));
 let calls=0,lookups=0;
 const shared={getUniforms(){lookups++;}};
 const renderer={compile(root,cam,target){
   assert.equal(target,scene);assert.equal(cam,camera);calls++;
   const materials=new Set();root.traverse(o=>{if(o.isMesh)materials.add(o.material);});return materials;
  },properties:{get(){return {currentProgram:shared};}}};
 stage.primeRoll(renderer,camera);stage.primeRoll(renderer,camera);
 assert.equal(calls,3);assert.equal(lookups,1);
 stage.dispose();assert.equal(scene.children.length,0);
});
