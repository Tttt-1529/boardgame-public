import test from 'node:test';
import assert from 'node:assert/strict';
import {board,routes,PLAYERS} from '../public/richman/next/catalog.mjs';
import {edgeList,routeName} from '../public/richman/next/island.mjs';
import {sampleWalk,xy,groundXY} from '../public/richman/next/movement.mjs';
import {act,createGame,tick,assertState,viewFor,botAction,legalActions} from '../public/richman/next/engine.mjs';
const seats=[{id:'a',name:'邮差',avatar:0},{id:'b',name:'向导',avatar:1},{id:'c',name:'机器师',avatar:2,ai:true}];
const newGame=(mode='free',mapId='angel')=>createGame({seats,mode,mapId,seed:117,now:0,settings:{cards:0}});
const expire=g=>tick(g,g.motion.end+1);
const g0=()=>newGame('free');
test('天使岛真实拓扑：环线、云栈、潮门高桥三条连续可达路径',()=>{
 const m=board('angel','free'),all=edgeList(m);
 assert.equal(m.tiles.length,38);assert.equal(m.outer,28);assert.equal(all.length,40);
 assert.equal(new Set(m.tiles.map(x=>x.x+','+x.y)).size,38);assert.ok(Math.max(...m.tiles.map(x=>x.elevation))>=1.5);
 assert.deepEqual(routes(m,0,1,false),[1,28]);
 assert.deepEqual(routes(m,21,-1,false),[20,32]);
 assert.deepEqual(routes(m,8,1,false),[9]);assert.deepEqual(routes(m,8,1,true),[9,33]);
 assert.deepEqual(routes(m,13,-1,true),[12,37]);assert.deepEqual(routes(m,35,-1,false),[34]);
 assert.equal(routeName(m,8,33),'隐潮高桥');assert.equal(routeName(m,21,32),'云栈捷径');
 for(const open of [true,false])for(const d of [-1,1])for(const t of m.tiles){
  for(const b of routes(m,t.id,d,open))assert.ok(all.some(e=>e.a===t.id&&e.b===b||e.b===t.id&&e.a===b));
  assert.ok(routes(m,t.id,d,open).length>0);
 }
 const hot=board('angel','brawl');assert.equal(hot.tiles.length,42);assert.deepEqual(routes(hot,5,1,false),[6,38]);assert.deepEqual(routes(hot,16,-1,false),[15,41]);
 assert.equal(board('harbor','free').tiles.length,36);assert.equal(board('ridge','free').tiles.length,52);
});
test('相同六点走主路和云栈入不同格，双方同步，失败/假选项不能改变房态',()=>{
 const base=g0();base.players[0].nextRoll=6;
 const g=expire(act(base,'a',{type:'roll'},100));
 assert.deepEqual(g.pending.options,[1,28]);assert.equal(g.remaining,6);
 assert.throws(()=>act(g,'b',{type:'direction',target:28},1200));assert.throws(()=>act(g,'a',{type:'direction',target:33},1200));
 const main=act(g,'a',{type:'direction',target:1},1200),side=act(g,'a',{type:'direction',target:28},1200);
 const [a,b]=[viewFor(side,'a'),viewFor(side,'b')];assert.deepEqual(a.motion,b.motion);
 assert.deepEqual(main.motion.path,[1,2,3,4,5,6]);assert.deepEqual(side.motion.path,[28,29,30,31,32,21]);
 assert.equal(main.players[0].position,6);assert.equal(side.players[0].position,21);
 assert.equal(main.remaining,0);assert.equal(side.remaining,0);assert.equal(legalActions(g,'b').length,0);
 assert.ok(assertState(JSON.parse(JSON.stringify(side))));
});
test('掷骰经过路口时准确扣减余步，机关开桥不反向或停开店，关桥不断在桥上',()=>{
 let g=g0();g.players[0].position=6;g.players[0].nextRoll=6;g.mechanism=true;
 g=expire(act(g,'a',{type:'roll'},100));assert.deepEqual(g.motion.path,[7,8]);
 g=expire(g);assert.equal(g.remaining,4);assert.deepEqual(g.pending.options,[9,33]);
 g=act(g,'a',{type:'direction',target:33},g.deadline-1);assert.deepEqual(g.motion.path,[33,34,35,36]);assert.equal(g.remaining,0);
 g=g0();g.players[0].position=16;g.players[0].nextRoll=1;
 g=expire(expire(act(g,'a',{type:'roll'},100)));
 assert.equal(g.pending.kind,'switch');
 g=act(g,'a',{type:'toggle'},g.deadline-1);assert.equal(g.mechanism,true);assert.equal(g.players[0].dir,1);assert.equal(g.motion.fx.key,'tide');
 g=g0();g.players[0].position=33;g.players[0].nextRoll=2;
 g=expire(act(g,'a',{type:'roll'},100));assert.deepEqual(g.motion.path,[34,35]);
 g=g0();g.mechanism=true;g.players[0].position=1;g.players[0].nextRoll=1;
 g=expire(expire(act(g,'a',{type:'roll'},100)));assert.equal(g.pending.kind,'shop');
});
test('计时托管使用合法岔路，抢房确有空置预建，买下后保留楼级计租',()=>{
 let g=g0();g.players[0].nextRoll=2;g=expire(act(g,'a',{type:'roll'},100));assert.equal(g.pending.kind,'route');
 assert.ok(g.pending.options.includes(botAction(g,'a').target));
 g=newGame('snatch');const level=g.properties[3].level;assert.ok(level>0);assert.equal(g.properties[3].owner,null);
 g.players[0].position=2;g.players[0].nextRoll=1;g=expire(expire(act(g,'a',{type:'roll'},100)));
 assert.equal(g.pending.tile,3);
 const op=legalActions(g,'a').find(a=>a.type==='buy');assert.ok(op);
 g=act(g,'a',op,g.deadline-1);assert.equal(g.properties[3].owner,'a');assert.equal(g.properties[3].level,level);
 assert.equal(newGame('free').properties[3].level,0);assert.equal(Object.keys(newGame('brawl').properties).length,0);
});
test('芽芽影响真实手牌，不只显示模型；访客看不见手牌内容',()=>{
 let g=g0();assert.equal(g.spirits.length,3);assert.equal(g.players[0].hand.length,0);
 g.players[0].position=3;g.players[0].nextRoll=1;
 g=expire(act(g,'a',{type:'roll'},100));assert.equal(g.players[0].hand.length,1);assert.equal(g.motion.stepsFX[0].key,'sprout');assert.equal(viewFor(g,'b').players[0].hand,undefined);
});
test('四角色共用服务器路径但有不同重心与跳跃，保留旧版进行中的存档兼容',()=>{
 const tile=board('angel','free'),m={actor:'a',start:100,end:745,from:32,path:[21,22],cadence:250,land:145};
 const poses=PLAYERS.map((profile,avatar)=>sampleWalk(m,{id:'a',avatar},tile,225,groundXY,true));
 assert.equal(new Set(poses.map(p=>p.move)).size,4);assert.equal(new Set(poses.map(p=>p.hop)).size,4);
 assert.equal(new Set(poses.map(p=>p.y)).size,1);assert.ok(poses[1].hop>poses[0].hop*2);
 const turn=sampleWalk(m,{id:'a',avatar:1},tile,380,groundXY,false);
 assert.equal(turn.step,2);assert.ok(Number.isFinite(turn.rot));
 const done=sampleWalk(m,{id:'a',avatar:0},tile,745,groundXY,false);
 assert.equal(done.anim,'Idle');assert.equal(done.squash,0);assert.equal(done.y,tile.tiles[22].elevation);
 assert.ok(xy(tile.tiles[35])[1]<groundXY(tile.tiles[35])[1]);
 const prior={...m,cadence:undefined,land:undefined};assert.equal(sampleWalk(prior,{id:'a',avatar:0},tile,400,groundXY,false).step,1);
});

test('潮门卡只在天使岛行动前合法，可远程开桥；热斗多一条实际浮桥',()=>{
 const g=g0();g.players[0].hand=['tide'];const n=act(g,'a',{type:'card',index:0},260);
 assert.equal(n.motion.fx.key,'tide');assert.equal(n.motion.fx.variant,'open');assert.equal(n.motion.fx.tile,17);assert.equal(n.remaining,0);assert.equal(n.mechanism,true);assert.equal(expire(n).stage,'turn');
 const old=newGame('free','harbor');old.players[0].hand=['tide'];assert.ok(!legalActions(old,'a').some(a=>a.type==='card'));
 const hot=newGame('brawl');hot.players[0].position=5;hot.players[0].nextRoll=3;
 let q=expire(act(hot,'a',{type:'roll'},120));q=act(q,'a',{type:'direction',target:38},q.deadline-1);assert.deepEqual(q.motion.path,[38,39,40]);
});
