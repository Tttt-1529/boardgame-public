import test from 'node:test';import assert from 'node:assert/strict';
import {uprightAngle,publicCardPose} from '../public/exploding-kittens/card-facing.mjs';
import {catMotionHTML,alignCatPresence} from '../public/exploding-kittens/paws.mjs';
import {physicalSceneHTML} from '../public/exploding-kittens/physical-table.mjs';
import {renderTable,bombFeedback} from '../public/exploding-kittens/ui.mjs';
import * as C from '../public/exploding-kittens/engine.mjs';
const modulo180=n=>((n%180)+180)%180;
test('公开出牌只在倒置时半转；2–5人所有席位、对子各张保持原倾斜和落点',()=>{
 for(const a of [-731,-270,-181,-180,-91,-90,-11,0,11,90,91,180,181,270,731]){const b=uprightAngle(a);assert.ok(b>=-90&&b<=90);assert.equal(modulo180(a),modulo180(b));}
 for(let count=2;count<=5;count++){const players=Array.from({length:count},(_,i)=>({id:'p'+i}));for(const viewer of players)for(const actor of players)for(let seq=1;seq<=60;seq++)for(let n=0;n<3;n++){
  const e={seq,actor:actor.id},pose=publicCardPose(e,n,players,viewer.id),relative=(players.indexOf(actor)-players.indexOf(viewer)+count)%count,raw=relative*360/count+((seq*37+n*19)%23)-11;
  assert.ok(pose.angle>=-90&&pose.angle<=90);assert.ok(Math.abs(modulo180(pose.angle)-modulo180(raw))<1e-8);assert.equal(pose.x,((seq*41+n*27)%65)-32);assert.equal(pose.y,((seq*31+n*17)%43)-21);
 }}
});
test('静态牌堆与每张飞行牌用同一姿态，客席正向且不改两张牌的叠放',()=>{
 const s=C.createGame({players:4,seed:123}),cards=['taco-0','taco-1'],e={seq:12,actor:'p2',turn:s.turnCount,cards};s.publicPlays=[e];
 for(const viewer of s.players){const v=C.viewFor(s,viewer.id),html=physicalSceneHTML(v,viewer.id,[],null,{now:0});for(let n=0;n<2;n++)assert.ok(html.includes('--drop-angle:'+publicCardPose(e,n,s.players,viewer.id).angle+'deg'));
  const props=new Map(),children=cards.map((_,n)=>({dataset:{payloadIndex:String(n)},style:{setProperty:(k,x)=>props.set(n+k,x)}})),cue={dataset:{motion:'8'},style:{setProperty:(k,x)=>props.set(k,x)},querySelectorAll:q=>q==='[data-payload-index]'?children:[]};
  const rect={left:0,top:0,width:900,height:660},scene={getBoundingClientRect:()=>rect,querySelector:q=>q==='.cat-action-layer'?{getBoundingClientRect:()=>rect}:null,querySelectorAll:()=>[cue]},root={getBoundingClientRect:()=>rect,querySelector:()=>scene};
  v.tableMotions=[{seq:8,startedAt:100,endsAt:1150,duration:1050,kind:'play',actor:e.actor,cards}];alignCatPresence(root,v,viewer.id);const first=publicCardPose(e,0,s.players,viewer.id);
  for(let n=0;n<2;n++){const pose=publicCardPose(e,n,s.players,viewer.id);assert.equal(props.get(n+'--face-angle'),pose.angle+'deg');assert.equal(props.get(n+'--face-x'),(pose.x-first.x)+'px');assert.equal(props.get(n+'--face-y'),(pose.y-first.y)+'px');}
 }
});
function bombGame({explode=false}={}){
 const s=C.createGame({players:3,seed:123,cinematic:true,now:0});if(explode){const p=s.players[0];s.deck.push(...p.hand.filter(c=>C.CARDS[c].type==='defuse'));p.hand=p.hand.filter(c=>C.CARDS[c].type!=='defuse');}
 const i=s.deck.findIndex(c=>C.CARDS[c].type==='explode');s.deck.unshift(...s.deck.splice(i,1));C.assertState(s);return{before:s,after:C.act(s,'p0',{type:'draw'},s.motionUntil+20)};
}
test('拆弹/出局爆圈都只在摸牌完成后显示，所有观察者可见，不泄漏牌序且不复播',()=>{
 for(const explode of [false,true]){const{before,after}=bombGame({explode}),cue=after.tableMotions.at(-1);assert.equal(cue.kind,explode?'explode':'defuse');
 for(const p of after.players){const v=C.viewFor(after,p.id),notice=bombFeedback(C.viewFor(before,p.id),v,p.id),early=catMotionHTML(v,p.id,cue.startedAt-1),active=catMotionHTML(v,p.id,cue.startedAt+200),later=catMotionHTML(v,p.id,cue.endsAt+1);
  assert.doesNotMatch(early,/cat-bomb-burst/);assert.match(active,/data-bomb-actor="p0"/);assert.equal((active.match(/class="cat-bomb-ember"/g)??[]).length,12);assert.match(active,new RegExp('cat-bomb-outcome '+(explode?'out':'saved')));assert.match(active,/--delay:-200ms/);assert.doesNotMatch(active,/explode-\d|bombIndex|position|BOOM!/);assert.doesNotMatch(later,/cat-bomb-burst/);assert.equal(notice.kind,explode?'exploded':'defused');
  const full=renderTable(v,{myId:p.id,bomb:notice,now:cue.startedAt+200});assert.match(full,/cat-bomb-burst/);assert.doesNotMatch(full,/bomb-compact|bomb-note|已自动使用1张拆弹|没有拆弹保护/);assert.equal(v.players.find(x=>x.id!==p.id).hand,undefined);
 }
 }
});
test('普通摸牌无爆圈；旧存档待放回炸弹只保留简短结果，不重复播放',()=>{
 let s=C.createGame({players:3,seed:123,cinematic:true,now:0});const i=s.deck.findIndex(c=>C.CARDS[c].type!=='explode');s.deck.unshift(...s.deck.splice(i,1));s=C.act(s,'p0',{type:'draw'},s.motionUntil+20);assert.doesNotMatch(catMotionHTML(C.viewFor(s,'p0'),'p0',s.motionUntil-200),/cat-bomb-burst/);
 const {after}=bombGame(),v=C.viewFor(after,'p1'),html=renderTable(v,{myId:'p1',bomb:bombFeedback(null,v,'p1'),now:after.motionUntil+1});assert.doesNotMatch(html,/cat-bomb-burst|bomb-fresh|bomb-compact|bomb-note/);
});
