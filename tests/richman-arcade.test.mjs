import test from 'node:test';
import assert from 'node:assert/strict';
import {ARCADE,arcadeFor,createArcade,arcadeOptions,arcadePlay,arcadeView,arcadeCopy,arcadeLabel,arcadeBot} from '../public/richman/next/arcade.mjs';
const play=(a,key)=>arcadePlay(a,{type:'arcade',key});
const seeded=()=>{let x=3701;return n=>(x=(1664525*x+1013904223)>>>0)%n;};
test('拆炸弹是独立抽象记忆谜题，正确序列完整奖励，确认后不再泄露答案',()=>{
 const a=createArcade('fuse',seeded()), initial=arcadeView(a,true), seq=initial.study;
 assert.equal(seq.length,5);
 assert.equal('study' in arcadeView(a,false),false);
 assert.equal('deck' in initial,false);
 assert.deepEqual(Object.keys(initial.bins),['blue','pink','waste']);
 assert.match(arcadeCopy(initial),/记忆序列/);
 assert.deepEqual(arcadeOptions(a).map(x=>x.key),['remember','cashout']);
 play(a,'remember'); assert.equal('study' in arcadeView(a,true),false);
 assert.equal('now' in arcadeView(a,true),false);
 for(const key of seq)play(a,key);
 assert.equal(a.finished,true);assert.equal(a.reward,900);assert.deepEqual(arcadeOptions(a),[]);
 assert.equal(arcadeBot(a),null);
});
test('拆炸弹失误后只奖励此前正确格；非法动作不推进',()=>{
 const a=createArcade('fuse',n=>0); const orig=structuredClone(a);
 for(const action of [null,{type:'card',key:'remember'},{type:'arcade',key:'blue'},{type:'arcade',key:'remember',points:300}])
  assert.throws(()=>arcadePlay(a,action),/无效/);
 assert.deepEqual(a,orig);
 play(a,'remember');play(a,'mint');play(a,'gold');
 assert.equal(a.finished,true);assert.equal(a.points,1);assert.equal(a.reward,180);
});
test('投娃娃：处置炸弹玩具无得分；误投炸弹只清空对应篮并结束',()=>{
 const a=createArcade('dolls',n=>0);
 assert.equal(arcadeView(a,true).now,'blue');
 assert.equal('now' in arcadeView(a,false),false);
 play(a,'blue');play(a,'blue');assert.equal(a.points,2);
 assert.equal(arcadeView(a,true).now,'bomb');
 const safe=structuredClone(a);play(safe,'waste');
 assert.equal(safe.finished,false);assert.equal(safe.points,2);assert.equal(safe.bins.waste,1);
 // Start with a non-empty other bin to demonstrate it doesn't disappear.
 a.points++; a.bins.pink=1;
 play(a,'blue');
 assert.equal(a.finished,true);assert.equal(a.bins.blue,0);assert.equal(a.bins.pink,1);assert.equal(a.reward,160);
});
test('接金币确实按格移动，漏接不加分，本轮结束只奖励接中数量',()=>{
 const a=createArcade('coins',n=>2);
 assert.match(arcadeCopy(arcadeView(a,true)),/class="is-coin" aria-label="右格"/);
 assert.ok(!arcadeCopy(arcadeView(a,false)).includes('is-coin'));
 play(a,'left');play(a,'right');play(a,'middle');play(a,'right');play(a,'cashout');
 assert.equal(a.finished,true);assert.equal(a.points,2);assert.equal(a.reward,300);
 assert.equal(arcadeLabel({type:'arcade',key:'right'}),'③ 右格');
});
test('相同种子相同谜题，房间默认选择固定且四玩法均能由合法 AI 行动结算',()=>{
 assert.equal(new Set([12,13,14,15].map(arcadeFor)).size,4);
 for(const kind of Object.keys(ARCADE)){
  const a=createArcade(kind,seeded());assert.deepEqual(a,createArcade(kind,seeded()));
  let i=0;
  while(!a.finished&&i++<13){
   const op=arcadeBot(a);
   assert.deepEqual(arcadeOptions(a).find(x=>x.key===op.key),op);
   arcadePlay(a,op);
  }
  assert.ok(a.finished&&a.reward>0,kind);
 }
});

test('射气球四排：每波最多两次，已消气球不可重复得分；未来目标不公开',()=>{
 const a=createArcade('balloons',n=>0),v=arcadeView(a,true);
 assert.deepEqual(v.now,['row1','row2']);assert.equal(v.shots,2);
 assert.equal(arcadeOptions(a).filter(x=>x.key.startsWith('row')).length,4);
 assert.equal('now' in arcadeView(a,false),false);assert.equal('deck' in v,false);
 play(a,'row1');assert.deepEqual(arcadeView(a,true).now,['row2']);assert.equal(a.step,0);
 play(a,'row1');assert.equal(a.points,1);assert.equal(a.step,1);
 play(a,'row1');play(a,'row2');play(a,'cashout');assert.equal(a.points,3);assert.equal(a.reward,330);
});
