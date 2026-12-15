import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../public/exploding-kittens/engine.mjs';
const t=c=>G.CARDS[c].type;
function clearNopes(s){for(const p of s.players){s.deck.push(...p.hand.filter(c=>t(c)==='nope'));p.hand=p.hand.filter(c=>t(c)!=='nope');}G.assertState(s);return s;}
function give(s,i,type,count=1){const p=s.players[i];while(p.hand.filter(c=>t(c)===type).length<count){const arrays=[s.deck,s.discard,s.unused,...s.players.filter(x=>x!==p).map(x=>x.hand)],source=arrays.find(a=>a.some(c=>t(c)===type));assert.ok(source);const index=source.findIndex(c=>t(c)===type),card=source.splice(index,1)[0],swap=p.hand.find(c=>t(c)!==type&&t(c)!=='defuse');if(swap){p.hand.splice(p.hand.indexOf(swap),1);source.push(swap);}p.hand.push(card);}G.assertState(s);return p.hand.find(c=>t(c)===type);}
function top(s,type){const i=s.deck.findIndex(c=>t(c)===type);assert.ok(i>=0);s.deck.unshift(...s.deck.splice(i,1));for(const k of Object.values(s.knowledge)){k.top=[];k.bombIndex=null;}G.assertState(s);return s.deck[0];}
const base=(n=3)=>clearNopes(G.createGame({players:n,seed:123,deckProfile:G.LEGACY_DECK_PROFILE}));
test('炸弹猫：56张实体牌，2–5人各8手牌含拆弹，炸弹人数减一，小局仅回放2张额外拆弹',()=>{
 assert.equal(G.cardIdsFor({deckProfile:G.LEGACY_DECK_PROFILE}).length,56);
 for(const n of[2,3,4,5]){const s=G.createGame({players:n,seed:42,deckProfile:G.LEGACY_DECK_PROFILE});assert.ok(s.players.every(p=>p.hand.length===8&&p.hand.some(c=>t(c)==='defuse')));assert.equal(s.deck.filter(c=>t(c)==='explode').length,n-1);assert.equal(s.deck.filter(c=>t(c)==='defuse').length,n<=3?2:6-n);G.assertState(s);}
});
test('炸弹猫：出牌不限次，普通抽牌结束1次行动，不泄漏他人抽到的牌',()=>{
 let s=base(),future=give(s,0,'future'),before=s.turnCount;s=G.act(s,'p0',{type:'play',card:future});assert.equal(s.active,0);assert.equal(s.turnCount,before);
 top(s,'taco');const drawn=s.deck[0];s=G.act(s,'p0',{type:'draw'});assert.equal(s.active,1);assert.equal(s.turnCount,before+1);
 assert.ok(G.viewFor(s,'p0').players[0].hand.includes(drawn));assert.ok(!JSON.stringify(G.viewFor(s,'p1')).includes('"card":"'+drawn+'"'));assert.ok(!s.log.at(-1).text.includes(G.TYPES.taco.name));
});
test('炸弹猫：普通猫牌、拆弹、NOPE不能当普通主动技能单出，非法输入不改原局',()=>{
 const s=base();for(const type of['taco','defuse','nope']){const card=give(s,0,type),copy=structuredClone(s);assert.throws(()=>G.act(s,'p0',{type:'play',card}));assert.deepEqual(s,copy);}assert.throws(()=>G.act(s,'p1',{type:'draw'}));
});
test('炸弹猫：攻击叠加剩余次数；跳过只减一次，不错误整轮免抽',()=>{
 let s=base();const a=give(s,0,'attack'),b=give(s,1,'attack'),skip=give(s,2,'skip');s=G.act(s,'p0',{type:'play',card:a});assert.equal(s.turnsDue,2);assert.equal(s.active,1);
 s=G.act(s,'p1',{type:'play',card:b});assert.equal(s.turnsDue,4);assert.equal(s.active,2);s=G.act(s,'p2',{type:'play',card:skip});assert.equal(s.turnsDue,3);assert.equal(s.active,2);
 top(s,'melon');s=G.act(s,'p2',{type:'draw'});assert.equal(s.turnsDue,2);assert.equal(s.active,2);
});
test('炸弹猫：被攻击抽过一次再反击，传递3次而非重新归2',()=>{
 let s=base();const a=give(s,0,'attack'),b=give(s,1,'attack');s=G.act(s,'p0',{type:'play',card:a});top(s,'melon');s=G.act(s,'p1',{type:'draw'});assert.equal(s.turnsDue,1);assert.equal(s.attacked,true);s=G.act(s,'p1',{type:'play',card:b});assert.equal(s.turnsDue,3);assert.equal(s.active,2);
});
test('炸弹猫：NOPE取消原动作，NOPE的NOPE恢复，所有出过的牌仍弃置',()=>{
 let s=base(2);const skip=give(s,0,'skip'),n0=give(s,0,'nope'),n1=give(s,1,'nope');s=G.act(s,'p0',{type:'play',card:skip});assert.equal(s.pending.kind,'reaction');
 s=G.act(s,'p1',{type:'nope',card:n1});assert.equal(s.pending.nopeCount,1);s=G.act(s,'p0',{type:'nope',card:n0});assert.equal(s.pending,null);assert.equal(s.active,1);assert.ok([skip,n0,n1].every(c=>s.discard.includes(c)));
});
test('炸弹猫：一次NOPE加全体放行后，取消跳过，原玩家仍须继续行动',()=>{
 let s=base(2);const skip=give(s,0,'skip'),n=give(s,1,'nope');s=G.act(s,'p0',{type:'play',card:skip});s=G.act(s,'p1',{type:'nope',card:n});assert.equal(s.pending,null);assert.equal(s.active,0);assert.equal(s.turnsDue,1);assert.equal(s.turnCount,0);
});
test('炸弹猫：索要由对方选牌，不能由索要者替对手挑拆弹',()=>{
 let s=base(),f=give(s,0,'favor');s=G.act(s,'p0',{type:'play',card:f,target:'p1'});assert.equal(s.pending.kind,'give');const card=s.players[1].hand[0];assert.throws(()=>G.act(s,'p0',{type:'give',card}));s=G.act(s,'p1',{type:'give',card});assert.ok(s.players[0].hand.includes(card));assert.equal(s.active,0);assert.equal(s.pending,null);
});
test('炸弹猫：对子随机拿1张，三张点名索取，猜错不会随便拿另一张',()=>{
 let s=base();give(s,0,'taco',3);const cards=s.players[0].hand.filter(c=>t(c)==='taco');const before=s.players[1].hand.length;s=G.act(s,'p0',{type:'pair',cards:cards.slice(0,2),target:'p1'});assert.equal(s.players[1].hand.length,before-1);assert.ok(!s.log.at(-1).text.includes('defuse'));
 s=base();give(s,0,'melon',3);const three=s.players[0].hand.filter(c=>t(c)==='melon').slice(0,3);s=G.act(s,'p0',{type:'triple',cards:three,target:'p1',ask:'defuse'});assert.equal(s.players[0].hand.filter(c=>t(c)==='defuse').length,2);
 s=base();give(s,0,'potato',3);for(const p of[s.players[1]]){s.deck.push(...p.hand.filter(c=>t(c)==='attack'));p.hand=p.hand.filter(c=>t(c)!=='attack');}const count=s.players[1].hand.length;s=G.act(s,'p0',{type:'triple',cards:s.players[0].hand.filter(c=>t(c)==='potato').slice(0,3),target:'p1',ask:'attack'});assert.equal(s.players[1].hand.length,count);assert.equal(s.log.at(-1).kind,'miss');
});
test('炸弹猫：未来笔记只有本人可见，抽牌后自动前移，洗牌清空',()=>{
 let s=base(),f=give(s,0,'future'),sh=give(s,1,'shuffle');top(s,'melon');s=G.act(s,'p0',{type:'play',card:f});const known=[...s.deck.slice(0,3)];assert.deepEqual(G.viewFor(s,'p0').knowledge.top,known);assert.deepEqual(G.viewFor(s,'p1').knowledge.top,[]);
 s=G.act(s,'p0',{type:'draw'});assert.deepEqual(G.viewFor(s,'p0').knowledge.top,known.slice(1));s=G.act(s,'p1',{type:'play',card:sh});assert.deepEqual(G.viewFor(s,'p0').knowledge.top,[]);
});
test('炸弹猫：有拆弹自动救命；放回位置只本人知道，不能被NOPE',()=>{
 let s=base(2);top(s,'explode');const defuses=s.players[0].hand.filter(c=>t(c)==='defuse').length;s=G.act(s,'p0',{type:'draw'});assert.equal(s.pending.kind,'insert');assert.equal(s.players[0].hand.filter(c=>t(c)==='defuse').length,defuses-1);assert.throws(()=>G.act(s,'p1',{type:'nope',card:'nope-0'}));
 s=G.act(s,'p0',{type:'insert',position:s.deck.length});assert.equal(s.active,1);assert.equal(G.viewFor(s,'p0').knowledge.bombIndex,s.deck.length-1);assert.equal(G.viewFor(s,'p1').knowledge.bombIndex,null);assert.ok(!JSON.stringify(G.viewFor(s,'p1')).includes('"rng"'));
});
test('炸弹猫：远端放回不把未知牌补进未来笔记，其他玩家笔记失效',()=>{
 let s=base();top(s,'explode');for(const p of s.players)s.knowledge[p.id].top=s.deck.slice(0,3);s=G.act(s,'p0',{type:'draw'});const remain=s.knowledge.p0.top.slice();s=G.act(s,'p0',{type:'insert',position:s.deck.length});assert.deepEqual(s.knowledge.p0.top,remain);assert.deepEqual(s.knowledge.p1.top,[]);G.assertState(s);
});
test('炸弹猫：无拆弹出局，全部手牌弃置，只剩1名即获胜',()=>{
 let s=base(2);s.deck.push(...s.players[0].hand.filter(c=>t(c)==='defuse'));s.players[0].hand=s.players[0].hand.filter(c=>t(c)!=='defuse');top(s,'explode');s=G.act(s,'p0',{type:'draw'});assert.equal(s.phase,'finished');assert.deepEqual(s.winners,['p1']);assert.equal(s.players[0].hand.length,0);assert.equal(s.players[0].alive,false);G.assertState(s);
});
test('炸弹猫：视图不含牌堆、随机种子、其他手牌、别人笔记、NOPE持有者列表',()=>{
 let s=base();const skip=give(s,0,'skip');give(s,1,'nope');s=G.act(s,'p0',{type:'play',card:skip});const v=G.viewFor(s,'p0');assert.equal(v.deck,undefined);assert.equal(v.seed,undefined);assert.equal(v.rng,undefined);assert.equal(v.players[1].hand,undefined);assert.equal(v.pending.waiting,undefined);assert.equal(v.pending.passed,undefined);assert.equal(v.pending.canRespond,false);assert.equal(G.viewFor(s,'p1').pending.canRespond,true);
});
test('炸弹猫：80局可见信息电脑对局及40局随机合法动作，守恒并有限终局',()=>{
 for(const random of[false,true])for(let n=2;n<=5;n++)for(let seed=1;seed<=(random?10:20);seed++){let s=G.createGame({players:n,seed}),steps=0;while(s.phase==='playing'&&steps++<1500){const id=G.actorId(s),v=G.viewFor(s,id),a=random?G.legalActions(v,id)[(seed*13+steps*7)%G.legalActions(v,id).length]:G.botAction(v,id);s=G.act(s,id,a);}assert.equal(s.phase,'finished',JSON.stringify({n,seed,random,steps}));G.assertState(s);}
});
