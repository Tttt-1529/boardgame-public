import {test} from 'node:test';
import assert from 'node:assert/strict';
import {create,view,tick} from '../social/engine.mjs';
import {privateVisions,VISION_FACES} from '../social/identity-visions.mjs';
import {wordNightWindows} from '../social/werewords-night.mjs';

const seats=Array.from({length:6},(_,index)=>({id:'seat'+index,name:'玩家'+index}));
const group=(view,id)=>privateVisions(view,id).map(({target,type,role})=>[target,type,role]);

test('affiliation checks never use the actual role roster or decorative colours',()=>{
 const game={kind:'werewolf',phase:'night-seer',myRole:'seer',
  players:[{id:'self'},{id:'a',role:'wolfking'},{id:'b',role:'witch'},{id:'c',role:'gargoyle'}],
  knowledgeColors:{a:'red',b:'blue',c:'red'},knowledge:[
   {target:'a',round:1,wolf:true},{target:'b',round:2,wolf:false},{target:'self',wolf:false},
  ]};
 assert.deepEqual(group(game,'self'),[['a','wolf-alignment',undefined],['b','good-alignment',undefined]]);
 assert.deepEqual(privateVisions({...game,knowledge:[]},'self'),[]);
 assert.deepEqual(privateVisions({...game,phase:'finished'},'self'),[]);
 assert.deepEqual(privateVisions({...game,myRole:null},'self'),[]);
 assert(!JSON.stringify(privateVisions(game,'self')).includes('wolfking'));
 assert.equal(Object.keys(VISION_FACES).length,5);
 game.knowledge.push({target:'a',round:3,kind:'exact',role:'wolfking'},{target:'a',round:4,wolf:true});
 assert.deepEqual(group(game,'self'),[['a','exact','wolfking'],['b','good-alignment',undefined]]);
});

test('Avalon respects each role’s authorized groups after the opening deal',()=>{
 const game=create('avalon',seats,'advanced',1000,{});
 tick(game,game.roleDeal.until+1);
 const check=role=>{
  const actor=game.players.find(player=>player.role===role);
  assert(actor);
  return [actor,view(game,actor.id,game.roleDeal.until+2)];
 };
 const [merlin,m]=check('merlin'),[percival,p]=check('percival'),[loyal,l]=check('loyal');
 assert.deepEqual(group(m,merlin.id),m.knownEvil.map(id=>[id,'avalon-evil',undefined]));
 assert.deepEqual(group(p,percival.id),p.merlinCandidates.map(id=>[id,'merlin-or-morgana',undefined]));
 assert(m.knownEvil.length>0&&p.merlinCandidates.length===2);
 assert(!m.merlinCandidates);
 assert.deepEqual(group(l,loyal.id),[]);
});

test('Werewords observer and minion clues begin at their assigned windows and stay private',()=>{
 const game=create('werewords',seats,'minion',1000,{});
 const observer=game.players.find(p=>p.role==='beholder'),minion=game.players.find(p=>p.role==='wordminion');
 const wolf=game.players.find(p=>p.role==='wolf'),seer=game.players.find(p=>p.role==='wordseer');
 assert(observer&&minion&&wolf&&seer);
 game.phase='night-words';game.word='机密词';game.wordNight=wordNightWindows(game.players,10000);
 game.deadline=game.wordNight.ends;
 const observerAt=game.wordNight.windows.find(w=>w.id==='observer').opens;
 const minionAt=game.wordNight.windows.find(w=>w.id==='minion').opens;
 assert.deepEqual(group(view(game,observer.id,observerAt-1),observer.id),[]);
 assert.deepEqual(group(view(game,minion.id,minionAt-1),minion.id),[]);
 const o=view(game,observer.id,observerAt);
 assert.deepEqual(group(o,observer.id),[[seer.id,'seer-order',undefined]]);
 assert(!o.word);
 assert.equal(o.players.find(p=>p.id===seer.id).role,undefined);
 assert.deepEqual(group(view(game,minion.id,minionAt),minion.id),[[wolf.id,'wolf-alignment',undefined]]);
 assert.deepEqual(group(view(game,wolf.id,minionAt),wolf.id),[]);
 const next=game.wordNight.ends+5000;
 tick(game,next);
 assert.equal(game.phase,'guess');
 assert.deepEqual(group(view(game,observer.id,next),observer.id),[[seer.id,'seer-order',undefined]]);
 assert.deepEqual(group(view(game,minion.id,next),minion.id),[[wolf.id,'wolf-alignment',undefined]]);
});
