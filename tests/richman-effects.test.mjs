import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createGame,act,tick,viewFor} from '../public/richman/next/engine.mjs';
import {EFFECTS,cues,cueLabel} from '../public/richman/next/effect-style.mjs';
const seats=[{id:'a',name:'岚舟',avatar:0},{id:'b',name:'绒团',avatar:1}];
const game=(mode='free')=>createGame({seats,seed:31,now:1000,mode,settings:{talents:false,cards:0,initial:10000,deposit:4000}});
const step=(g)=>tick(g,g.motion.end);

test('七张卡从真实规则调用发出各自 3D 道具提示，不泄露私有手牌',async()=>{
 const manifest=JSON.parse(await readFile(new URL('../public/richman/next/models/manifest.json',import.meta.url),'utf8'));
 const ids=new Set(manifest.models.map(p=>p.id));
 assert.ok(Object.values(EFFECTS).every(x=>ids.has(x.prop)));
 const known=new Set();
 for(const c of ['remote','build','reverse','shield','launch','trap','fortune']){
  let state=game();state.players[0].hand=[c,'reverse'];
  let action={type:'card',index:0};
  if(c==='remote')action.die=5;
  if(c==='launch')action.target='b';
  if(c==='build'){state.properties[1].owner='a';action.tile=1;}
  let next=act(state,'a',action,1700);
  assert.equal(next.motion.fx.key,c);assert.equal(next.motion.fx.from,state.players[0].position);
  assert.ok(!viewFor(next,'b').players[0].hand);
  assert.strictEqual(cues(next,1710)[0].key,c);
  known.add(EFFECTS[c].shape);
  assert.equal(next.deadline,0);
  next=step(next);assert.equal(next.stage,'turn');assert.equal(next.actor,'a');
 }
 assert.equal(known.size,7,'不只是同一形状换色');
});
test('冲击弹命中和格挡使用不同提示，实际钱款结果一致',()=>{
 let state=game('brawl');state.players[0].hand=['launch'];
 let hit=act(state,'a',{type:'card',index:0,target:'b'},1600);
 assert.equal(hit.motion.fx.variant,'hit');assert.equal(hit.motion.fx.amount,2400);
 assert.match(cueLabel(cues(hit,2580)[0]),/命中/);assert.equal(hit.players[1].cash,7600);
 state.players[1].shield=true;
 const block=act(state,'a',{type:'card',index:0,target:'b'},1600);
 assert.equal(block.players[1].cash,10000);
 assert.equal(block.players[1].shield,false);
 assert.equal(block.motion.fx.variant,'blocked');
 assert.equal(cues(block,2630)[0].key,'block');
});
test('路过神仙、踩陷阱、租金和胜利皆由规则生成真实提示',()=>{
 let g=game();g.players[0].position=10;g.players[0].nextRoll=1;g.spirits=[{kind:'sun',position:11,dir:1}];
 g=step(act(g,'a',{type:'roll'},1400));
 assert.equal(g.motion.stepsFX[0].key,'fortune');
 assert.equal(cues(g,g.motion.start+6)[0],undefined);
 assert.equal(cues(g,g.motion.end-12)[0].key,'fortune');
 g=game('brawl');g.players[0].position=0;g.players[0].nextRoll=1;g.obstacles[1]={owner:'b'};
 g=step(act(g,'a',{type:'roll'},1400));
 assert.equal(cues(g,g.motion.end-8)[0].key,'trap-hit');
 g=game();g.players[0].nextRoll=1;g.properties[1]={owner:'b',level:2,building:'house'};
 g=step(step(act(g,'a',{type:'roll'},1400)));
 assert.equal(g.motion.kind,'settle');assert.equal(g.motion.fx.key,'debit');assert.equal(g.motion.fx.to,g.players[1].position);
 g=game('brawl');g.players[0].hand=['launch'];g.players[1].cash=1;g.players[1].deposit=0;
 g=step(act(g,'a',{type:'card',index:0,target:'b'},1400));
 assert.equal(g.phase,'finished');assert.equal(cues(g,g.result.at+300)[0].key,'victory');
});
