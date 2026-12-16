import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as Three from '../public/sports/vendor/three.module.min.js';
import * as race from '../public/magical-athlete/presentation-v49/rules.mjs';
import {decisionDuration,racePlayback,roomMotionTime,RECRUIT_MS,RESULT_HOLD} from '../public/magical-athlete/presentation-v49/race-timing.mjs';
import {createStickyGel} from '../public/magical-athlete/presentation-v49/sticky-gel.mjs';
import {turnCues} from '../public/magical-athlete/presentation-v49/turn-cues.mjs';
import {createSkillArt,skillArtIds} from '../public/magical-athlete/presentation-v49/skill-art.mjs';
import {poseTripBody,sampleSequence,tripPose} from '../public/magical-athlete/presentation-v49/motion.mjs';
import {gameRoomCode,validRoomCode} from '../public/room-entry-code.mjs';
import {changeMembership} from '../server/room-membership.mjs';

function lineup(roles,course=0){
  let game=race.newGame(['甲','乙','丙'],721);
  while(game.phase==='draft'){
    const actor=race.actors(game)[0];
    game=race.act(game,actor,race.automatic(game,actor));
  }
  game.nextStarter=0;
  game.race=course;
  for(const [owner,role] of roles.entries())game.players[owner].hand=[role];
  for(const [owner,role] of roles.entries())game=race.act(game,owner,{roles:[role]});
  return game;
}
const dieSeed=n=>Array.from({length:4096},(_,i)=>i+1).find(seed=>{
 let x=seed;x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)%6+1===n;
});
const decide=(game,id)=>race.act(game,game.pending.owner,{id,pendingId:game.pending.id});
test('决斗双方独立掷骰，第二人掷出后才揭晓胜者并移动，平点仍由挑战方获胜',()=>{
  const opening=lineup(['duelist','banana','gunk']);
  opening.random=1;
  opening.runners[1].pos=3;
  const challenge=decide(opening,'roll');
  assert.equal(challenge.pending.duel.opponent,'banana');
  assert.equal(race.publicGame(challenge,1).commands.length,0);
  const waiting=decide(challenge,'yes');
  assert.equal(waiting.random,challenge.random);
  assert.equal(decisionDuration(waiting),5000);
  assert.equal(waiting.pending.owner,0);
  for(const [seed,winner] of [[1,'duelist'],[3,'banana'],[2,'duelist']]){
    const start={...waiting,random:seed};
    const first=decide(start,'roll');
    assert.equal(first.pending.owner,1);
    assert.equal(decisionDuration(first),5000);
    assert.deepEqual(first.runners,start.runners);
    assert.equal(first.roll,start.roll);
    assert.deepEqual(racePlayback(start,first).beats.map(({kind,id})=>[kind,id]),[['dice','duelist']]);
    assert.equal(race.publicGame(first,2).pending.duel.firstRoll,first.timeline[0].value);
    assert.throws(()=>race.act(first,0,{id:'roll',pendingId:first.pending.id}),/没有轮到/);
    const last=race.act(first,1,race.automatic(first,1)),show=racePlayback(first,last);
    assert.equal(show.beats[0].id,'banana');
    const result=show.beats.find(b=>b.event?.label==='决斗');
    assert.match(result.event.impacts.find(x=>x.id===winner).text,/赢得决斗/);
    if(seed===2)assert.equal(first.timeline[0].value,last.timeline[0].value);
    assert.equal(show.beats.find(b=>b.kind==='motion').events[0].id,winner);
  }
});
test('天才锁定预测后按自己的按钮掷骰，跳过预测也有独立掷骰机会',()=>{
  const start=lineup(['genius','legs','gunk']);
  for(const id of ['3','none']){
    const waiting=decide(start,id);
    assert.equal(waiting.roll,null);
    assert.equal(waiting.random,start.random);
    assert.equal(waiting.guess,id==='3'?3:null);
    assert.equal(decisionDuration(waiting),5000);
    assert.deepEqual(race.commands(waiting,0).map(x=>x.id),['roll']);
    assert.equal(racePlayback(waiting,decide(waiting,'roll')).beats[0].kind,'dice');
  }
});
test('踩中滑倒格后，棋子倒地和起身都以该格为落点，模型位移不跨帧累加',()=>{
  for(const tile of race.TRACKS[1].trip){
    const rolled=lineup(['romantic','blimp','centaur'],1);
    rolled.random=dieSeed(2);
    rolled.runners[0].pos=tile-2;
    rolled.runners[1].pos=2;
    rolled.runners[2].pos=1;
    rolled.runners[1].tripped=rolled.runners[2].tripped=true;
    const next=decide(rolled,'roll'),timing=racePlayback(rolled,next);
    const beats=timing.beats.filter(b=>b.event?.id==='romantic');
    assert.deepEqual(beats.map(b=>[b.event.kind,b.event.at]),[['slip',tile],['recover',tile]]);
    assert.equal(next.runners[0].pos,tile);
    assert.equal(next.runners[0].tripped,false);
    const seq={steps:timing.beats.filter(b=>b.kind==='motion')};
    const body=new Three.Group();
    for(const {event,start,end} of beats){
      for(let frame=0;frame<=60;frame++){
        const progress=frame/60,pose=tripPose(false,{...event,progress});
        assert.equal(sampleSequence(seq,start+(end-start)*progress,{romantic:tile-2}).positions.romantic,tile);
        poseTripBody(body,pose);
        assert.equal(body.position.x,pose.offsetX);
        assert.equal(body.rotation.y,pose.yaw);
        assert(Math.abs(body.position.x)<=.43);
      }
      assert.equal(body.position.x,0);
      assert.equal(body.rotation.y,0);
    }
    assert.deepEqual(body.position.toArray(),[0,0,0]);
    assert.equal(body.rotation.z,0);
  }
});
test('掷骰、技能、位移、星格按真实事件顺序交给演出，倒计时不扣演出时间',()=>{
  const opening=lineup(['blimp','banana','gunk'],1);
  assert.equal(decisionDuration(opening),5000);
  opening.random=1;
  opening.blimpBonus=-1;
  opening.runners[0].pos=11;
  opening.runners[1].pos=12;
  const moved=decide(opening,'roll'),show=racePlayback(opening,moved);
  assert.equal(show.beats[0].kind,'dice');
  assert.equal(show.beats[0].value,4);
  assert(show.duration>1500);
  const eventBeats=show.beats.filter(b=>b.kind!=='result'&&b.kind!=='dice');
  assert.deepEqual(eventBeats.slice(0,5).map(b=>b.kind==='skill'?b.event.kind==='skill'?b.event.ability:b.event.kind:b.kind),['blimp','gunk','motion','slip','star']);
  assert.equal(eventBeats[0].event.label,'逆风减速');
  assert.equal(eventBeats[2].events[0].style,'blimp');
  const [move,slip,star]=eventBeats.slice(2,5);
  assert.equal(slip.event.ability,'banana');
  assert.equal(slip.event.at,13);
  assert.equal(star.event.at,13);
  assert(slip.start>=move.end);
  assert(star.start>=slip.end);
  assert.equal(moved.runners.find(runner=>runner.id==='blimp').pos,13);
  assert.equal(moved.players[0].score-opening.players[0].score,1);
  const holds=show.beats.filter(b=>b.kind==='result');
  assert(holds.length>=2);
  assert(holds.every(b=>b.end-b.start===RESULT_HOLD&&RESULT_HOLD===1000));
  assert.equal(roomMotionTime(opening,moved),show.duration);
});
test('36 名棋子有独立特效签名，特效层复用并能清理',()=>{
  const root=new Three.Group(),art=createSkillArt(Three,root);
  assert(race.RACERS.every(r=>skillArtIds.includes(r.id)));
  const signatures=new Set();
  for(const role of race.RACERS.filter(r=>r.id!=='gunk')){
    art.draw({cue:{kind:'skill',ability:role.id,progress:.55},point:{x:0,y:0,z:0},targets:[],slimed:[],flying:[]},1);
    const objects=root.children.filter(o=>o.visible);
    assert.equal(objects.length,9,role.id);
    signatures.add(JSON.stringify(objects.map(o=>[o.geometry.id,o.position.toArray(),o.scale.toArray()])));
  }
  assert.equal(signatures.size,35);
  const model={root:new Three.Group(),fit:1,hover:0};
  const gel=createStickyGel(Three,root,(item,left,right)=>{
    left.set(item.root.position.x-.2,0,0);right.set(item.root.position.x+.2,0,0);return true;
  });
  const feet={key:'feet',model,walk:{style:'sticky'}};
  assert.equal(gel.draw([feet],null,0),0);
  model.root.position.x=.19;
  assert.equal(gel.draw([feet],null,.04),2);
  gel.draw([],null,.1);
  assert(root.children.at(-1).children.every(o=>!o.visible));
  root.remove(root.children.at(-1));gel.dispose();
  art.draw({cue:null,point:null,targets:[],slimed:[],flying:[]},1);
  assert.equal(root.children.filter(o=>o.visible).length,0);
  art.dispose();
});
test('绿灯标实际行动者，黄色技能框标技能来源，结算在对应移动之后',()=>{
  const before={phase:'race',race:0,turn:0,runners:[{id:'a',owner:0},{id:'b',owner:1}],results:[],log:[]};
  const event={kind:'skill',id:'b',owner:1,serial:42,impacts:[{id:'a',text:'4 → 6 格'}]};
  const next={...before,turn:1,pending:{owner:1},skillEvents:[event],
    events:[{kind:'move',id:'a',from:4,to:6,skillSerial:42}],
    timeline:[{kind:'skill',index:0},{kind:'motion',index:0}]};
  const {beats}=racePlayback(before,next);
  assert.deepEqual(beats.map(b=>b.kind),['skill','motion','result']);
  for(const beat of beats)assert.deepEqual(turnCues(next,{playing:true,previousOwner:0,beat}),{kind:'race',owner:0,skill:1});
  assert.equal(beats[2].start,beats[1].end);
  assert.equal(turnCues(next).owner,1);
  assert.equal(turnCues({phase:'draft',draftOrder:[2,0],draftIndex:1}).owner,0);
  assert.equal(turnCues({phase:'draft'},{recruitingOwner:2}).owner,2);
});
test('好友房为每次招募留出演出时间，包括进入暗选前的最后一位',()=>{
  let state=race.newGame(['甲','乙','丙','丁'],721),count=0;
  while(state.phase==='draft'){
    const owner=race.actors(state)[0],next=race.act(state,owner,race.automatic(state,owner));
    assert.equal(roomMotionTime(state,next),RECRUIT_MS);
    state=next;count++;
  }
  assert.equal(count,16);
  const owner=race.actors(state)[0],next=race.act(state,owner,{roles:[state.players[owner].hand[0]]});
  assert.equal(roomMotionTime(state,next),0);
});
test('巨婴、半人马和芭芭雅嘎对多个目标共用一个动作段和一个结算',()=>{
  for(const [role,positions,n,targets] of [
    ['hugebaby',[1,5,5],4,[4,4]],
    ['centaur',[1,3,4],4,[1,2]],
    ['baba',[1,5,5],4,[5,5]],
  ]){
    const before=lineup([role,'legs','loser']);
    before.random=dieSeed(n);
    for(const [owner,pos] of positions.entries())before.runners.find(r=>r.owner===owner).pos=pos;
    const next=decide(before,'roll');
    assert.deepEqual(['legs','loser'].map(id=>next.runners.find(r=>r.id===id).pos),targets,role);
    const {beats}=racePlayback(before,next);
    const related=beats.filter(b=>(b.skillSource??b.event)?.id===role);
    assert.deepEqual(related.map(b=>b.kind),['skill',role==='baba'?'skill':'motion','result']);
    const [cast,impact,result]=related;
    const ids=impact.slips?.map(s=>s.id)??impact.events.map(e=>e.id);
    assert.deepEqual(ids.sort(),['legs','loser']);
    assert.deepEqual(cast.event.impacts.map(x=>x.id).sort(),ids);
    assert.deepEqual(result.event.impacts.map(x=>x.id).sort(),ids);
    assert.equal(result.start,impact.end);
    assert.equal(result.end-result.start,RESULT_HOLD);
    if(impact.events){
      const sample=sampleSequence({steps:[impact]},(impact.start+impact.end)/2,{});
      assert.deepEqual([...sample.walks.keys()].sort(),ids);
    }
  }
});
test('派对动物从不同格拉近两位选手，使用同一段位移和同一个结果',()=>{
  const before=lineup(['party','romantic','loser']);
  before.pending=null;
  for(const [owner,pos] of [8,4,12].entries())before.runners.find(r=>r.owner===owner).pos=pos;
  const next=structuredClone(before);
  next.events=[];next.skillEvents=[];next.timeline=[];
  next.queue=[{type:'startPower',id:'party',first:true}];
  race.drain(next);
  const {beats}=racePlayback(before,next);
  const moves=beats.find(b=>b.kind==='motion'&&b.skillSource?.id==='party');
  assert.deepEqual(moves.events.map(e=>[e.from,e.to]).sort((a,b)=>a[0]-b[0]),[[4,5],[12,11]]);
  assert.equal(beats.filter(b=>b.kind==='result'&&b.event.id==='party').length,1);
});
test('同一群体技能里的重复位移保留原顺序，结果仍只显示一次',()=>{
  const previous={phase:'race',race:0};
  const batch='同一次踢退';
  const event={kind:'skill',id:'centaur',batch,impacts:[{id:'suckerfish',text:'连续跟随并后退'}]};
  const next={...previous,skillEvents:[event],events:[
    {kind:'move',id:'suckerfish',from:7,to:5,batch},
    {kind:'move',id:'legs',from:7,to:5,batch},
    {kind:'move',id:'suckerfish',from:5,to:3,batch},
  ],timeline:[{kind:'skill',index:0},...[0,1,2].map(index=>({kind:'motion',index}))]};
  const {beats}=racePlayback(previous,next);
  assert.deepEqual(beats.map(b=>b.kind),['skill','motion','motion','result']);
  assert.equal(beats[1].events.length,2);
  assert.equal(beats[2].events[0].from,5);
});
test('火箭普通移动无喷焰，点火和倍速位移衔接，落地绊倒后才结算',()=>{
  const opening=lineup(['rocket','coach','hare']);
  opening.random=dieSeed(3);
  for(const [i,pos] of [1,15,19].entries())opening.runners.find(r=>r.owner===i).pos=pos;
  const offered=decide(opening,'roll');
  assert.equal(decisionDuration(offered),10000);
  const plain=decide(offered,'keep'),boosted=decide(offered,'double');
  assert.deepEqual(plain.events.map(e=>[e.from,e.to,e.style]),[[1,4,undefined]]);
  assert.deepEqual(boosted.events.map(e=>[e.from,e.to,e.style]),[[1,7,'rocket']]);
  const beats=racePlayback(offered,boosted).beats;
  assert.deepEqual(beats.map(b=>b.kind),['skill','motion','skill','result']);
  assert.equal(beats[0].event.formula,'3 × 2 = 6 格');
  assert.equal(beats[2].event.kind,'slip');
  assert.equal(beats[3].start,beats[2].end);
});
test('固定跨步先支撑，再抵达真实落点，黏液与赛道箭头保留各自的事件',()=>{
  for(const [roles,course,to] of [
    [['legs','hare','coach'],0,7],
    [['legs','gunk','coach'],0,6],
    [['legs','hare','coach'],1,7],
  ]){
    const before=lineup(roles,course);
    for(const [i,pos] of [2,15,19].entries())before.runners.find(r=>r.owner===i).pos=pos;
    const next=decide(before,'five');
    const steps=racePlayback(before,next).beats.filter(b=>b.kind==='motion');
    const first=steps[0],sequence={steps};
    assert.deepEqual(first.events.map(e=>[e.from,e.to,e.style]),[[2,to,'stride']]);
    for(const [p,expectHeight,expectDistance] of [[.12,false,0],[.49,true,null],[.81,false,to-2]]){
      const walk=sampleSequence(sequence,first.start+(first.end-first.start)*p,{legs:2}).walks.get('legs');
      assert.equal(walk.style,'stride');
      assert.equal(walk.height>.01,expectHeight);
      if(expectDistance!==null)assert.equal(walk.distance,expectDistance);
    }
    if(roles.includes('gunk'))assert.equal(next.skillEvents.find(e=>e.ability==='gunk').formula,'5 − 1 = 4 格');
    if(course)assert.deepEqual(steps[1].events.map(e=>[e.from,e.to,e.style]),[[7,10,'course-arrow']]);
  }
});
test('六位数字房号解析到正确游戏的实际房间，不影响已有字母房号',async()=>{
  const fake=async path=>{
    assert.equal(path,'/api/room-hub/resolve?code=351902');
    return Response.json({name:'电力公司',game:'power-grid',code:'PG123456'});
  };
  assert(validRoomCode(' 351902 '));
  assert(!validRoomCode('12345'));
  assert.equal(await gameRoomCode('351902','power-grid',fake),'PG123456');
  assert.equal(await gameRoomCode('pg123456','power-grid',fake),'PG123456');
  await assert.rejects(gameRoomCode('351902','splendor',fake),/电力公司/);
});
test('多人对局全部退出后保留原局面，回来的真人可接回席位',()=>{
  const room={kind:'power-grid',host:'a',seats:[{id:'a',tokenHash:'a'},{id:'b',tokenHash:'b'},{id:'bot',ai:'professional'}],
    game:{phase:'playing',players:[{id:'a'},{id:'b'}]},replay:{savedAt:123},aiPending:true,gridHistory:{history:[]}};
  changeMembership(room,'a','leave');
  assert.equal(room.host,'b');
  assert.equal(room.game.phase,'playing');
  changeMembership(room,'b','leave');
  assert(!room.closed);
  assert.equal(room.host,null);
  assert.equal(room.game.phase,'playing');
  assert.equal(room.replay.savedAt,123);
  changeMembership(room,'a','resume');
  assert.equal(room.host,'a');
  assert.equal(room.seats[0].away,false);
});
