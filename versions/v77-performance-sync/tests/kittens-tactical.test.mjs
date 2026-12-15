import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../public/exploding-kittens/engine.mjs';
import {handIntent,targetChoices} from '../public/exploding-kittens/hand-interaction.mjs';
import {catMotionHTML} from '../public/exploding-kittens/paws.mjs';
import {catPresenceView} from '../public/exploding-kittens/presence.mjs';
import {renderTable} from '../public/exploding-kittens/ui.mjs';
import {RoomClient} from '../public/table-room-client.mjs';
import {handleTableRequest,MemoryTableRoomStore} from '../server/table-rooms.mjs';
const type=id=>G.CARDS[id].type,all=s=>[...s.deck,...s.discard,...s.unused,...s.players.flatMap(p=>p.hand)];
function move(s,id,t){const p=G.player(s,id),zones=[s.deck,s.discard,s.unused,...s.players.filter(x=>x!==p).map(x=>x.hand)];const src=zones.find(a=>a.some(c=>type(c)===t));assert.ok(src);const card=src.splice(src.findIndex(c=>type(c)===t),1)[0];p.hand.push(card);G.assertState(s);return card;}
function base(n=4,cinematic=false){const s=G.createGame({players:n,deckProfile:G.SWAPPED_DECK_PROFILE,seed:39,cinematic,now:0,swap:true,seer:true,reverse:true});for(const p of s.players){s.deck.push(...p.hand.filter(c=>type(c)==='nope'));p.hand=p.hand.filter(c=>type(c)!=='nope');}return s;}
test('三猫新牌组：2–5人和全部扩展开关均保持原实体总数，8张旧猫变技能',()=>{
 for(let n=2;n<=5;n++)for(let bits=0;bits<8;bits++)for(let seed=0;seed<8;seed++){
  const rules={swap:!!(bits&1),seer:!!(bits&2),reverse:!!(bits&4)},s=G.createGame({players:n,seed,...rules,deckProfile:G.THREE_CAT_DECK_PROFILE}),ids=all(s),types=ids.map(type);
  assert.equal(s.rules.deckProfile,G.THREE_CAT_DECK_PROFILE);assert.equal(ids.length,56+2*Object.values(rules).filter(Boolean).length);assert.equal(new Set(ids).size,ids.length);
  for(const [t,count] of Object.entries({taco:4,melon:4,potato:4,rainbow:0,beard:0,redirect:4,attack:6,skip:6}))assert.equal(types.filter(x=>x===t).length,count,t);
  assert.ok(s.players.every(p=>p.hand.length===8&&p.hand.includes('defuse-'+s.players.indexOf(p))));assert.equal(s.deck.filter(c=>type(c)==='explode').length,n-1);G.assertState(s);
 }
});
test('旧存档缺牌组标记：保留五猫、旧攻击/跳过数量和全部牌序，不注入甩锅',()=>{
 for(const ext of[false,true]){const s=G.createGame({players:4,seed:90,deckProfile:G.LEGACY_DECK_PROFILE,swap:ext,seer:ext,reverse:ext});delete s.rules.deckProfile;const before=structuredClone(s);G.assertState(s);const v=G.viewFor(s,'p0');assert.equal(v.rules.deckProfile,G.LEGACY_DECK_PROFILE);assert.ok(G.cardTypes(v).includes('beard'));assert.ok(!G.cardTypes(v).includes('redirect'));assert.deepEqual(s,before);assert.equal(all(s).filter(c=>type(c)==='attack').length,4);}
});
test('实体牌不能用旧猫或多余技能冒充新牌；未知牌组拒绝',()=>{
 const s=base(),id=all(s).find(c=>type(c)==='redirect'),zones=[s.deck,s.discard,s.unused,...s.players.map(p=>p.hand)],zone=zones.find(a=>a.includes(id));zone[zone.indexOf(id)]='rainbow-0';assert.throws(()=>G.assertState(s),/不守恒/);assert.throws(()=>G.createGame({deckProfile:'invented'}),/未知牌组/);
});
test('甩锅可选任意其他存活玩家，包括空手；无效对象不会扣牌或改局',()=>{
 let s=base();const card=move(s,'p0','redirect');s.deck.push(...s.players[2].hand);s.players[2].hand=[];G.assertState(s);
 const v=G.viewFor(s,'p0'),intent=handIntent(v,'p0',null,null,card);assert.equal(intent.kind,'target');assert.deepEqual(targetChoices(v,'p0',intent.selection).map(p=>p.id),['p1','p2','p3']);
 for(const target of['p0','missing',undefined]){const copy=structuredClone(s);assert.throws(()=>G.act(s,'p0',{type:'play',card,target}));assert.deepEqual(s,copy);}
 s=G.act(s,'p0',{type:'play',card,target:'p2'});assert.equal(s.active,2);assert.equal(s.turnsDue,2);assert.equal(s.turnCount,1);assert.equal(s.direction,1);assert.equal(s.publicPlays.at(-1).target,'p2');assert.ok(s.discard.includes(card));G.assertState(s);
});
test('甩锅继承剩余攻击债务加2，反方向不被重置，后续跳过只减1',()=>{
 let s=base();const card=move(s,'p0','redirect'),skip=move(s,'p3','skip');s.attacked=true;s.turnsDue=3;s.direction=-1;s=G.act(s,'p0',{type:'play',card,target:'p3'});assert.equal(s.turnsDue,5);assert.equal(s.active,3);assert.equal(s.direction,-1);s=G.act(s,'p3',{type:'play',card:skip});assert.equal(s.turnsDue,4);assert.equal(s.active,3);G.assertState(s);
});
test('甩锅可被反制，再反制恢复；结算前不提前转移回合或攻击债务',()=>{
 for(const restore of[false,true]){let s=base(),card=move(s,'p0','redirect'),n=move(s,'p2','nope'),n0=restore?move(s,'p0','nope'):null;s=G.act(s,'p0',{type:'play',card,target:'p2'});assert.equal(s.pending.kind,'reaction');assert.equal(s.active,0);assert.equal(s.turnsDue,1);s=G.act(s,'p2',{type:'nope',card:n});if(restore)s=G.act(s,'p0',{type:'nope',card:n0});assert.equal(s.pending,null);assert.equal(s.active,restore?2:0);assert.equal(s.turnsDue,restore?2:1);assert.ok(s.discard.includes(card)&&s.discard.includes(n));G.assertState(s);}
});
test('三张索取只枚举本局牌组；旧猫不会出现在新局，扩展关闭也不列出',()=>{
 let s=G.createGame({players:3,deckProfile:G.SWAPPED_DECK_PROFILE,seed:3});move(s,'p0','taco');move(s,'p0','taco');move(s,'p0','taco');const options=G.legalActions(G.viewFor(s,'p0'),'p0').filter(a=>a.type==='triple');assert.ok(options.some(a=>a.ask==='redirect'));assert.ok(!options.some(a=>['rainbow','beard','swap','seer','reverse'].includes(a.ask)));const copy=structuredClone(s);assert.throws(()=>G.act(s,'p0',{type:'triple',cards:s.players[0].hand.filter(c=>type(c)==='taco').slice(0,3),target:'p1',ask:'beard'}));assert.deepEqual(s,copy);
});
test('超时摸牌在实际处理时刻播放完整动画，延迟30秒也不吞掉或连跳回合',()=>{
 for(const outcome of['normal','defuse','explode']){let s=base(3,true);if(outcome==='explode'){s.deck.push(...s.players[0].hand.filter(c=>type(c)==='defuse'));s.players[0].hand=s.players[0].hand.filter(c=>type(c)!=='defuse');}const i=s.deck.findIndex(c=>(type(c)==='explode')===(outcome!=='normal'));s.deck.unshift(...s.deck.splice(i,1));const deadline=s.turnClock.deadline,now=deadline+30000,before=structuredClone(s),result=G.advanceTimedGame(s,now);s=result.game;assert.equal(result.changed,true);assert.deepEqual(before.deck.slice(1),s.deck);const draw=s.tableMotions.findLast(m=>m.kind==='draw');assert.equal(draw.startedAt,now);assert.ok(draw.endsAt>now);assert.match(catMotionHTML(G.viewFor(s,'p0'),'p0',now+100),/cat-motion/);assert.equal(catPresenceView(G.viewFor(s,'p0'),'p0',now+100).players[0].handCount,before.players[0].hand.length);if(s.turnClock)assert.equal(s.turnClock.deadline,s.motionUntil+15000);assert.equal(G.advanceTimedGame(s,now+1).changed,false);G.assertState(s);}
});
test('反制直接高亮合法手牌，头像倒计时在最后四分之一变红',()=>{
 let s=base(),card=move(s,'p0','redirect');move(s,'p2','nope');move(s,'p2','nope');
 s=G.act(s,'p0',{type:'play',card,target:'p2'});
 const view=G.viewFor(s,'p2'),show=(now)=>renderTable(view,{myId:'p2',deadline:5000,now});
 const html=show(0),count=view.players[2].hand.filter(x=>type(x)==='nope').length;
 assert.doesNotMatch(html,/cat-table-reaction|reaction-banner/);
 assert.equal((html.match(/class="fan-card [^"]*can-counter/g)??[]).length,count);
 assert.match(html,/counter-unavailable"[^>]* disabled/);
 assert.match(html,/data-cat-countdown data-deadline="5000" data-duration="5000"/);
 assert.match(html,/data-art-kind="redirect"/);
 assert.doesNotMatch(show(3749),/cat-avatar-countdown is-urgent/);
 assert.match(show(3750),/cat-avatar-countdown is-urgent/);
 assert.doesNotMatch(show(5000),/can-counter|data-cat-countdown/);
});
test('索要和顺手牵羊显示原出牌人与目标，旁观者能判断要不要反制',()=>{
 for(const pair of [false,true]){
  let s=base();
  s.players[0].name='<橘猫>';
  s.players[1].name='黑猫';
  const card=move(s,'p0',pair?'taco':'favor'),counter=move(s,'p1','nope');
  move(s,'p2','nope');
  const action=pair?{type:'pair',cards:[card,move(s,'p0','taco')],target:'p1',chooseCard:true}
   :{type:'play',card,target:'p1'};
  s=G.act(s,'p0',action);
  const render=id=>renderTable(G.viewFor(s,id),{myId:id,now:0,deadline:5000});
  const spectator=render('p2');
  assert.match(spectator,/cat-effect-source">&lt;橘猫&gt;<\/b> 对 <b class="cat-effect-target">黑猫<\/b>/);
  assert.match(spectator,pair?/「顺手牵羊」/:/「索要」/);
  assert.match(spectator,/data-seat-id="p0" data-effect-role="source"/);
  assert.match(spectator,/data-seat-id="p1" data-effect-role="target"/);
  assert.match(render('p1'),/cat-effect-target">你<\/b>/);
  assert.match(render('p0'),/cat-effect-source">你<\/b>/);
  assert.match(render('p3'),/cat-effect-context/);
  assert.doesNotMatch(render('p3'),/class="fan-card [^"]*can-counter/);
  s=G.act(s,'p1',{type:'nope',card:counter});
  const after=render('p2');
  assert.match(after,/cat-effect-target">黑猫<\/b>/);
  assert.match(after,/cat-effect-status">已反制/);
  assert.doesNotMatch(after,/data-seat-id="p2" data-effect-role=/);
  while(s.pending?.kind==='reaction')s=G.act(s,G.actorId(s),{type:'pass'});
  assert.doesNotMatch(render('p2'),/cat-effect-context|data-effect-role/);
 }
});
test('反制倒计时只跳过本次出牌者和已点跳过的座位，手牌资格依旧保密',()=>{
 let s=base(),card=move(s,'p0','favor'),counter=move(s,'p2','nope');
 move(s,'p0','nope');
 move(s,'p1','nope');
 s=G.act(s,'p0',{type:'play',card,target:'p1'});
 const rings=id=>{
  const view=G.viewFor(s,id),html=renderTable(view,{myId:id,now:0,deadline:5000});
  return [...html.matchAll(/<article data-seat-id="([^"]+)"(?:(?!<\/article>)[\s\S])*?data-cat-countdown/g)].map(m=>m[1]);
 };
 for(const {id} of s.players)assert.deepEqual(rings(id),['p1','p2','p3']);
 const bystander=G.viewFor(s,'p3');
 assert.deepEqual(bystander.pending.skipped,[]);
 assert.equal(bystander.pending.canRespond,false);
 assert.deepEqual(G.legalActions(bystander,'p3'),[{type:'pass'}]);
 assert.throws(()=>G.act(s,'p0',{type:'pass'}));
 s=G.act(s,'p3',{type:'pass'});
 s=G.act(s,'p1',{type:'pass'});
 for(const {id} of s.players)assert.deepEqual(rings(id),['p2']);
 assert.deepEqual(G.viewFor(s,'p0').pending.skipped,['p3','p1']);
 assert.throws(()=>G.act(s,'p3',{type:'pass'}));
 s=G.act(s,'p2',{type:'nope',card:counter});
 for(const {id} of s.players)assert.deepEqual(rings(id),['p0','p1','p3']);
 assert.deepEqual(G.viewFor(s,'p0').pending.skipped,[]);
});
test('好友房反制完整5秒从出牌动画结束起算；反制后的新窗口仍是5秒',async()=>{
 const store=new MemoryTableRoomStore(),call=async(path,body,token,now=Date.now())=>{const r=await handleTableRequest(new Request('http://localhost/api/table-rooms/exploding-kittens'+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)}),store,now);assert.ok([200,201].includes(r.status),await r.clone().text());return r.json();};
 const a=await call('',{name:'甲'}),b=await call('/'+a.code+'/join',{name:'乙'});let v=await call('/'+a.code+'/start',{version:b.version,requestId:'start-tactical'},a.token),r=await store.read(a.code),s=r.game;for(const p of s.players){s.deck.push(...p.hand.filter(c=>type(c)==='nope'));p.hand=p.hand.filter(c=>type(c)!=='nope');}for(const p of s.players)while(p.hand.length>4)s.deck.push(p.hand.pop());const card=move(s,'p0','redirect'),n=move(s,'p1','nope');move(s,'p0','nope');await store.save(r,r.version);const now=s.motionUntil+1;
 v=await call('/'+a.code+'/action',{version:r.version,requestId:'redirect',action:{type:'play',card,target:'p1'}},a.token,now);assert.equal(v.reactionDeadline,v.game.motionUntil+5000);
 v=await call('/'+a.code+'/action',{version:v.version,requestId:'nope-tactical',action:{type:'nope',card:n}},b.token,v.game.motionUntil+4999);assert.equal(v.game.pending.nopeCount,1);assert.equal(v.reactionDeadline,v.game.motionUntil+5000);
});
test('迟到的旧房间轮询不会覆盖较新的动作响应或关闭新版本房间',()=>{
 const c=Object.create(RoomClient.prototype),room={code:'EK123456',version:9};Object.assign(c,{opened:true,room,connected:false,options:{},leave(){throw Error('stale close');},notify(){throw Error('stale notify');}});c.accept({code:room.code,version:8,closed:true},true);assert.equal(c.room,room);assert.equal(c.connected,false);
});
