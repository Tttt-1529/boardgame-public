import test from 'node:test';
import assert from 'node:assert/strict';
import {create,advance,tick,view,roleList,recommendedRoles,voiceChannel} from '../social/engine.mjs';
import {advanceWordTable,tickWordTable} from '../social/werewords-v28.mjs';
import {createVoiceSession} from '../social/voice-session.mjs';

const seats = n => Array.from({length:n},(_,i)=>({id:'p'+i,name:'玩家'+i,tokenHash:'test'}));
const setup = (n=6,preset={}) => create('werewords',seats(n),'classic',1,preset);
const step = (game,id,action) => advance(game,id,action,null,game.phaseStartedAt+1);
function confirmIdentities(game) {
  assert.equal(game.phase,'deal-roles');
  const {flipAt,until}=game.roleDeal;
  assert.equal(game.deadline,until);
  for(const player of game.players){
   assert.equal(view(game,player.id,flipAt-1).myRole,undefined);
   const visible=view(game,player.id,flipAt);
   assert.equal(visible.myRole,player.role);
   assert.equal(visible.canSpeak,false);
   assert(visible.players.every(p=>p.role===undefined));
   assert.throws(()=>advance(game,player.id,{type:'ack'},null,until-1),/等待身份牌发完/);
  }
  assert.equal(tick(game,until-1),false);
  assert.equal(tick(game,until),true);
  assert.equal(game.phase,'mayor-setup');
}
function start(game) {
  confirmIdentities(game);
  step(game,game.mayor,{type:'keep-mayor'});
  step(game,game.mayor,{type:'word',word:'星光咖啡馆'});
  while(game.phase.startsWith('night-')) tick(game,game.deadline);
  assert.equal(game.phase,'guess');
  return game;
}
function guessed(g) {
  step(g,g.mayor,{type:'answer',answer:'correct'});
  step(g,g.mayor,{type:'next-questions'});
  assert.equal(g.speech.order.length,g.players.length);
  assert.equal(new Set(g.speech.order).size,g.players.length);
  for (const id of g.speech.order) {
    assert.equal(g.phaseDurationMs,30000);
    assert.equal(view(g,id).players.filter(player=>player.role==='wolf').length,0);
    step(g,id,{type:'end-speech'});
  }
  assert.equal(g.phase,'find-seer');
}
const wolves = g => g.players.filter(p=>p.role==='wolf').map(p=>p.id);
test('every supported recommendation has the matching card count and one mandatory mayor',()=>{
  for (const kind of ['avalon','cheese-thief','werewords']) for (const [n,deck] of Object.entries(recommendedRoles(kind))) {
    assert.equal(deck.length,Number(n));
    if (kind==='werewords') assert.equal(deck.filter(r=>r==='mayor').length,1);
  }
  assert.throws(()=>roleList('werewords',4,'custom',{mayor:0,wordseer:1,wolf:1,villager:2}),/恰好有1张/);
  assert.throws(()=>roleList('werewords',4,'custom',{mayor:2,wordseer:1,wolf:1}),/恰好有1张/);
  assert.equal(roleList('werewords',4,'custom',{mayor:1,wordseer:1,wolf:1,villager:1}).length,4);
});
test('mayor is public, three volunteers roll, only the tied high pair rerolls and swaps roles',()=>{
  const g=setup(4),old=g.mayor,others=g.players.filter(p=>p.id!==old);
  assert.equal(view(g,others[0].id).players.find(p=>p.id===old).role,undefined);
  confirmIdentities(g);
  assert.equal(view(g,others[0].id).players.find(p=>p.id===old).role,'mayor');
  step(g,old,{type:'offer-mayor'});
  const draws=[6,6,4,1,5],roll=()=>draws.shift();
  const nextRole=others[1].role;
  for (const p of others) advanceWordTable(g,p.id,{type:'volunteer-mayor',yes:true},g.phaseStartedAt+1,roll);
  assert.deepEqual(g.dice.map(d=>d.value),[6,6,4]);
  tickWordTable(g,g.deadline,roll);
  assert.deepEqual(g.dice.map(d=>d.id),others.slice(0,2).map(p=>p.id));
  tickWordTable(g,g.deadline,roll);
  assert.equal(g.mayor,others[1].id);assert.equal(g.players.find(p=>p.id===old).role,nextRole);
  assert.equal(g.players.filter(p=>p.role==='mayor').length,1);
});
test('custom secret, unequal remainder at most one, six badges, same-round revision and budget exhaustion',()=>{
  const g=start(setup(8)),observer=g.players.find(p=>p.role==='villager').id;
  assert(!('word' in view(g,observer)));assert.equal(view(g,g.mayor).word,'星光咖啡馆');
  assert.equal(g.phaseDurationMs,66000);
  const quotas=Object.values(g.questionLeft);
  assert.equal(quotas.reduce((a,b)=>a+b),40);assert(Math.max(...quotas)-Math.min(...quotas)<=1);
  const marks=['yes','no','maybe','close','far'];
  for (const answer of marks) step(g,g.mayor,{type:'answer',answer});
  step(g,g.mayor,{type:'revise-answer',index:1,answer:'far'});
  assert.equal(g.answers[0].answer,'far');
  while (g.questionRound===1) tick(g,g.deadline);
  assert.throws(()=>advance(g,g.mayor,{type:'revise-answer',index:1,answer:'no'},null,g.phaseStartedAt),/只能修改本轮/);
  assert.equal(g.answers[5].answer,'maybe');
  while (['guess','question-review','speech'].includes(g.phase)) tick(g,g.deadline);
  assert.equal(g.answers.length,40);assert.equal(g.phase,'word-vote');
  const wolf=wolves(g)[0],p=g.players.find(p=>p.role==='villager');
  advance(g,p.id,{type:'target',target:wolf},null,g.phaseStartedAt);
  tick(g,g.deadline);
  assert.equal(g.winner,'good');assert(!g.winners.includes(g.mayor));
});
test('guess leads to thirty-second public speeches and two matching wolves hit the seer',()=>{
  const g=start(setup());guessed(g);
  const pack=wolves(g),seer=g.players.find(p=>p.role==='wordseer').id;
  assert.equal(view(g,seer).players.filter(p=>p.role==='wolf').length,2);
  for (const id of pack) {
    step(g,id,{type:'select-target',target:seer});
    step(g,id,{type:'confirm-target'});
  }
  assert.equal(g.winner,'evil');
});
test('conflict, teammate-only pick and a single wolf cannot cause a kill',()=>{
  for (const kind of ['conflict','teammate','single']) {
    const g=start(setup(kind==='single'?4:6));guessed(g);
    const [a,b]=wolves(g),seer=g.players.find(p=>p.role==='wordseer').id,other=g.players.find(p=>p.role==='villager').id;
    step(g,a,{type:'select-target',target:seer});
    if (b) {
      step(g,b,{type:'select-target',target:kind==='conflict'?other:a});
      assert.equal(view(g,a).killMismatch,kind==='conflict');
      assert(!('wolfChoices' in view(g,other)));
    }
    tick(g,g.deadline);assert.equal(g.winner,'good');
  }
});
test('mayor always follows the mic setting including after the result',()=>{
  for (const allowed of [false,true]) {
    const r={code:'test',seats:seats(5),game:start(setup(5,{mayorCanSpeak:allowed}))};
    const voice=createVoiceSession(),id=r.game.mayor;
    assert.equal(voice.allowed(r,id),allowed);
    if (!allowed) assert.throws(()=>voice.update(r,id,{action:'open',channel:'public',captureId:'capture-test'}),/不能开麦/);
    guessed(r.game);tick(r.game,r.game.deadline);
    assert.equal(voice.view(r,id).canSpeak,allowed);
  }
});

test('Observer and Minion fixed board pairs the two roles and scales from five to ten',()=>{
  assert.throws(()=>roleList('werewords',4,'minion'),/需要5–10人/);
  for(let n=5;n<=10;n++){
    const deck=roleList('werewords',n,'minion');
    assert.equal(deck.length,n);
    for(const role of ['mayor','wordseer','beholder','wordminion']) assert.equal(deck.filter(r=>r===role).length,1);
    assert.equal(deck.filter(r=>r==='wolf').length,n>=7?2:1);
  }
});

test('the Observer privately sees the Seer without reading the word, and is not a winning kill',()=>{
  const game=start(create('werewords',seats(7),'minion',1,{}));
  const observer=game.players.find(p=>p.role==='beholder'),seer=game.players.find(p=>p.role==='wordseer');
  const minion=game.players.find(p=>p.role==='wordminion');
  const clue=view(game,observer.id);
  assert.deepEqual(clue.knowledgeColors,{[seer.id]:'blue'});
  assert.equal(clue.nightClue,undefined);
  assert.equal(clue.word,undefined);
  assert.deepEqual(view(game,minion.id).knowledgeColors,Object.fromEntries(wolves(game).map(id=>[id,'red'])));
  assert.equal(view(game,minion.id).nightClue,undefined);
  guessed(game);
  assert.equal(view(game,minion.id).canAccuse,false);
  for(const wolf of wolves(game)) step(game,wolf,{type:'target',target:observer.id});
  assert.equal(game.winner,'good');
});

test('single night keeps every window on the clock, limits each clue to its owner, and starts counterclockwise',()=>{
  const g=create('werewords',seats(7),'minion',1000,{mayorCanSpeak:true});
  const [a]=g.players;
  const roleId = role => g.players.find(player=>player.role===role).id;
  assert.equal(view(g,a.id,1000).mayor,undefined,'no public mayor while identity cards are dealing');
  confirmIdentities(g);
  assert.equal(view(g,a.id,g.phaseStartedAt).mayor,g.mayor);
  step(g,g.mayor,{type:'keep-mayor'});
  assert.equal(g.phaseDurationMs,60000);
  assert.equal(view(g,g.mayor,g.phaseStartedAt).wordOptions.length,3);
  for(const p of g.players.filter(p=>p.id!==g.mayor))assert.equal(view(g,p.id,g.phaseStartedAt).wordOptions,undefined);

  const timeout=g.deadline;
  assert.equal(tick(g,timeout-1),false);
  assert.throws(()=>advance(g,g.mayor,{type:'word',word:'太迟了'},null,timeout),/行动时间已结束/);
  tick(g,timeout);
  assert.equal(g.word,g.wordOptions[0]);
  assert.equal(view(g,a.id,timeout).nightCue.step,'dark');
  assert.equal(g.phaseDurationMs,2000);
  tick(g,g.deadline);
  const windows=g.wordNight.windows;
  assert.deepEqual(windows.map(({id,opens,closes})=>[id,closes-opens]),[
    ['seer',10000],['observer',7000],['wolves',10000],['minion',7000],
  ]);
  let start=g.phaseStartedAt;
  const audience={seer:[roleId('wordseer')],observer:[roleId('beholder')],wolves:wolves(g),minion:[roleId('wordminion')]};
  for(const stage of windows){
    assert.equal(stage.opens-start,1000);
    assert.equal(stage.until-stage.closes,1000);
    for(const p of g.players){
      const before=view(g,p.id,stage.opens-1);
      const during=view(g,p.id,stage.opens);
      const end=view(g,p.id,stage.closes);
      assert.equal(before.nightCue.step,'open');
      assert.equal(during.nightCue.step,'act');
      assert.equal(end.nightCue.step,'close');
      assert.equal(before.nightClue,undefined);
      assert.equal(end.nightClue,undefined);
      assert.equal(during.word,p.id===g.mayor?g.word:undefined);
      assert.equal(!!during.nightClue,audience[stage.id].includes(p.id));
      if(during.nightClue){
        if(stage.id==='seer'||stage.id==='wolves')assert.equal(during.nightClue.text,g.word);
        else{
          const ids=stage.id==='observer'?audience.seer:audience.wolves;
          const label=stage.id==='observer'?'先知':'狼人';
          const numbers=ids.map(id=>(g.players.findIndex(p=>p.id===id)+1)+'号').join('、');
          assert.equal(during.nightClue.text,numbers+'为'+label);
          assert.deepEqual(during.knowledgeColors,{});
          assert.deepEqual(end.knowledgeColors,Object.fromEntries(ids.map(id=>[id,stage.id==='observer'?'blue':'red'])));
          assert.deepEqual(end.knowledge,[]);
        }
      }
      assert.equal(during.canSpeak,false);
      assert.equal(voiceChannel(g,p.id),'silent');
    }
    assert.throws(()=>advance(g,a.id,{type:'ack'},null,stage.opens),/当前不能操作/);
    start=stage.until;
  }
  assert.equal(g.deadline-start,2000);
  assert.equal(view(g,a.id,start).nightCue.step,'dawn');
  const ready=g.deadline;
  tickWordTable(g,ready,(min,max)=>{assert.equal(min,0);assert.equal(max,6);return 1;});
  const eligible=g.players.filter(p=>p.id!==g.mayor);
  const i=g.players.indexOf(eligible[1]);
  const expected=g.players.map((_,n)=>g.players[(i-n+g.players.length)%g.players.length].id).filter(id=>id!==g.mayor);
  assert.deepEqual(g.questionOrder,expected);
  assert.equal(view(g,a.id,ready).questioner,expected[0]);
  assert.equal(view(g,roleId('wordseer'),ready).word,undefined);
  step(g,g.mayor,{type:'answer',answer:'yes'});
  assert.equal(view(g,a.id,g.phaseStartedAt).questioner,expected[1]);
});

test('older modern rooms and Werewords tables without optional night roles can finish normally',()=>{
  const old=setup(5);
  old.wordsVersion=28;
  delete old.roleDeal;
  old.phase='mayor-setup';
  old.firstDraw={order:old.players.map(p=>p.id)};
  step(old,old.mayor,{type:'keep-mayor'});
  assert.equal(old.deadline,null);
  step(old,old.mayor,{type:'word',word:'灯塔'});
  assert.equal(old.phase,'word-reveal');
  assert.equal(view(old,wolves(old)[0],old.phaseStartedAt).word,'灯塔');
  for(const p of old.players)step(old,p.id,{type:'ack'});
  assert.equal(old.phase,'guess');

  const updated=start(setup(4));
  assert.deepEqual(updated.wordNight.windows.map(w=>w.id),['seer','wolves']);
});
