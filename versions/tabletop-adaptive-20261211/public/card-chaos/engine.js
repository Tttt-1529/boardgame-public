/* 牌局失控 v0.4：末位专属补满、有限补牌、两次单出与可反制的攻击。 */
(function(root,factory){const api=factory();root.CardChaos=api;if(typeof module==='object'&&module.exports)module.exports=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const VERSION='0.4.0',GOAL=8,HAND_LIMIT=9,DRAW_LIMIT=2,SINGLE_LIMIT=2,BASE_SUPPLY=2,REFILL_HAND=8,ATTACK_FLOOR=2;
 const SUITS=[{key:'S',symbol:'♠',name:'黑桃'},{key:'H',symbol:'♥',name:'红桃'},{key:'C',symbol:'♣',name:'梅花'},{key:'D',symbol:'♦',name:'方块'}];
 const SKILLS={
  4:{name:'断粮',text:'指定对手获得封摸：下次轮到他时，不能主动摸牌。可被破招或移祸。',effect:'control',status:'draw',target:true},
  5:{name:'稳手',text:'本次自己的回合，抵消下一张摸到的负面；与援护共用1次，不叠加。',effect:'brace'},
  6:{name:'回旋',text:'先反转方向，再从一名对手随机偷1张；破招只抵消偷牌，不恢复方向。',effect:'reverse',target:true},
  7:{name:'搅局',text:'先把剩余牌堆与弃牌重洗，再让一名对手自选弃1张（保留2张底牌）；破招只挡弃牌。',effect:'shuffle',target:true}
 };
 const SPECIAL={
  disarm:{name:'拆台',icon:'✂',count:3,text:'指定对手自选弃最多3张，攻击弃牌保留2张底牌。可被破招。',effect:'disarm',target:true},
  counter:{name:'破招',icon:'⊘',count:4,text:'反应时抵消对自己的一次单牌攻击或组合附加攻击；自己回合也可解除一项封手/封摸。',effect:'counter'},
  swap:{name:'换手',icon:'⇄',count:2,text:'与任意一名对手交换全部手牌，不交换分数和状态。可被破招。',effect:'swap',target:true},
  transfer:{name:'移祸',icon:'↗',count:3,text:'把自己的一项封手或封摸转移给对手；被封手时仍可打。被破招则负面留在自己身上。',effect:'transfer',target:true},
  shield:{name:'护体',icon:'⬡',count:3,text:'本次自己的回合内，摸到的负面牌全部抵消；回合结束失效，不防直接攻击。',effect:'shield'},
  scout:{name:'探路',icon:'◈',count:1,text:'私下看顶3张，可将其中1张放到牌底，其余顺序不变。',effect:'scout'},
  pressure:{name:'逼牌',icon:'↓',count:2,text:'指定对手强制摸1张实体牌，负面正常触发。可被破招。',effect:'pressure',target:true}
 };
 const BAD={
  loss1:{name:'鞭炮',icon:'−1',count:10,text:'立即失去1分，最低0分。',loss:1},
  loss2:{name:'炸弹',icon:'−2',count:4,text:'立即失去2分，最低0分。',loss:2},
  loss3:{name:'核弹',icon:'−3',count:2,text:'立即失去3分，最低0分。',loss:3},
  playLock:{name:'封手',icon:'☾',count:2,text:'不能常规单出或组合；仍可用移祸、破招自救。',status:'play'},
  drawLock:{name:'封摸',icon:'⊘',count:2,text:'不能主动摸牌，但可以出牌，也仍须结算强制摸牌。',status:'draw'},
  drop1:{name:'手滑',icon:'〰',count:2,text:'立即自选弃1张手牌，没有牌则不弃。'}
 };
 const COMBOS={
  quad:{name:'四条',points:3,text:'4张同点数：+3分，所有对手各弃到2张。没有群体停行动。'},
  triple:{name:'豹子',points:3,text:'3张同点数：+3分，再摸2张实体牌。每名对手可用一组235反击。'},
  straightFlush:{name:'同花顺',points:2,text:'同花色连续3张：+2分，所有对手各自选弃2张。'},
  straight:{name:'顺子',points:1,text:'杂色连续3张：+1分，所有对手各自选弃1张。'},
  flush:{name:'同花',points:1,text:'同花色、不连续3张：+1分，再摸1张实体牌。'},
  pair:{name:'对子',points:0,text:'2张同点数：从一名对手手中随机偷1张，不得分。'}
 };
 const CARDS={};
 for(const suit of SUITS)for(let rank=1;rank<=10;rank++){const id=suit.key+rank;CARDS[id]={id,rank,suit:suit.key,symbol:suit.symbol,label:suit.symbol+(rank===1?'A':rank),red:['H','D'].includes(suit.key),...(SKILLS[rank]||{name:'白板',text:'可用于组合；单出只弃这张牌，不摸回、不加分。',effect:'none',blank:true})};}
 for(const [kind,c]of Object.entries(SPECIAL))for(let i=1;i<=c.count;i++){const id='X-'+kind+'-'+i;CARDS[id]={...c,id,kind,special:true,rank:null,suit:null,label:c.name,symbol:c.icon};}
 for(const [kind,c]of Object.entries(BAD))for(let i=1;i<=c.count;i++){const id='B-'+kind+'-'+i;CARDS[id]={...c,id,kind,bad:true,rank:null,suit:null,label:c.name,symbol:c.icon};}
 const CARD_COUNT=Object.keys(CARDS).length,clone=v=>JSON.parse(JSON.stringify(v));
 const requireRule=(ok,text)=>{if(!ok)throw Error(text);};
 function player(s,id){const p=s.players.find(q=>q.id===id);requireRule(!!p,'玩家不存在');return p;}
 const activeId=s=>typeof s.active==='number'?s.players[s.active].id:s.active;
 const handCount=p=>p.hand?p.hand.length:p.handCount;
 function isSoleLast(s,id){const p=player(s,id);return s.players.every(q=>q.id===id||q.score>p.score);}
 function supplyPlan(s,id){const p=player(s,id),before=handCount(p),catchup=isSoleLast(s,id);return{catchup,count:Math.max(0,(catchup?REFILL_HAND:Math.min(REFILL_HAND,before+BASE_SUPPLY))-before)};}
 function random(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296;}
 function shuffle(s,arr){for(let i=arr.length-1;i>0;i--){const j=Math.floor(random(s)*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}return arr;}
 function log(s,text,type='action',cards=[]){s.log.push({id:++s.eventId,turn:s.turnCount+1,text,type,cards:[...cards]});if(s.log.length>220)s.log.shift();}
 function gain(s,p,n,reason){const before=p.score;p.score=Math.max(0,p.score+n);log(s,`${p.name}${p.score>=before?'获得':'失去'}${Math.abs(p.score-before)}分 · ${reason}`,'score');}
 function rawDraw(s){if(!s.deck.length&&s.discard.length){s.deck=shuffle(s,s.discard.splice(0));log(s,'弃牌重新洗入摸牌堆。','system');}return s.deck.shift()||null;}
 function statuses(s,id){const p=player(s,id),current=activeId(s)===id;return['play','draw'].filter(k=>p[k==='play'?'nextPlayBlock':'nextDrawBlock']||(current&&s.turn[k==='play'?'blockPlay':'blockDraw']));}
 function removeStatus(s,id,status){const p=player(s,id);p[status==='play'?'nextPlayBlock':'nextDrawBlock']=false;if(activeId(s)===id)s.turn[status==='play'?'blockPlay':'blockDraw']=false;}
 function applyControl(s,id,status,reason){
  const p=player(s,id);if(p.guard){log(s,`${p.name}处于调息保护，不会连续被封锁。`,'shield');return;}
  const current=activeId(s)===id,remaining=status==='play'?(s.turn.singlesUsed<SINGLE_LIMIT||!s.turn.comboUsed):s.turn.drawn<DRAW_LIMIT;
  if(current&&remaining){s.turn[status==='play'?'blockPlay':'blockDraw']=true;s.turn.controlled=true;}
  else p[status==='play'?'nextPlayBlock':'nextDrawBlock']=true;
  log(s,`${p.name}获得${status==='play'?'封手':'封摸'}${current&&remaining?'（本回合）':'（下次自己的回合）'} · ${reason}`,'control');
 }
 function createGame(o={}){
  const n=Math.max(3,Math.min(5,Math.trunc(Number(o.players)||4))),seed=Number(o.seed)||Date.now();
  const s={version:VERSION,seed:seed>>>0,rng:seed>>>0||1,goal:GOAL,players:Array.from({length:n},(_,i)=>({id:'p'+i,name:i?['阿柚','团子','小墨','可可'][i-1]:(String(o.name||'你').trim().slice(0,12)||'你'),bot:i>0,score:0,hand:[],nextPlayBlock:false,nextDrawBlock:false,guard:false,aid:0})),active:0,direction:1,turnCount:0,turnLimit:n*18,phase:'playing',turn:null,queue:[],pending:null,ending:false,deck:[],discard:[],log:[],eventId:0,winners:[],finishReason:'',stats:{manualDraws:0,forcedDraws:0,refill:0,attacks:0,counters:0,responses235:0,bad:0}};
  if(o.seats){requireRule(o.seats.length===n,'席位人数无效');s.players.forEach((p,i)=>Object.assign(p,{id:o.seats[i].id,name:o.seats[i].name,bot:!!o.seats[i].ai}));}
  if(o.randomStart)shuffle(s,s.players);
  s.deck=shuffle(s,Object.keys(CARDS).filter(id=>!CARDS[id].bad));
  for(let i=0;i<REFILL_HAND;i++)for(const p of s.players)p.hand.push(s.deck.shift());
  s.deck=shuffle(s,s.deck.concat(Object.keys(CARDS).filter(id=>CARDS[id].bad)));
  log(s,'v0.4：先到8分；普通补给至多2张，只有唯一最低分者补满8张；单出至多2次、组合1次、风险摸2张。','system');startTurn(s);assertState(s);return s;
 }
 function startTurn(s){
  const p=s.players[s.active];s.ending=false;
  s.turn={drawn:0,singlesUsed:0,comboUsed:false,rescueUsed:false,shield:false,aidGuard:false,attackRewardUsed:false,blockPlay:!p.guard&&p.nextPlayBlock,blockDraw:!p.guard&&p.nextDrawBlock,controlled:false};
  s.turn.controlled=s.turn.blockPlay||s.turn.blockDraw;p.nextPlayBlock=false;p.nextDrawBlock=false;
  if(!isSoleLast(s,p.id))p.aid=0;
  if(isSoleLast(s,p.id)&&Math.max(...s.players.map(q=>q.score))-p.score>=3&&!p.aid){p.aid=1;log(s,`${p.name}获得1枚援护（唯一最低分且落后最高分至少3分）。`,'aid');}
  const plan=supplyPlan(s,p.id);let refilled=0;
  while(refilled<plan.count){
   let index=s.deck.findIndex(id=>!CARDS[id].bad);
   if(index<0&&s.discard.length){s.deck.push(...shuffle(s,s.discard.splice(0)));index=s.deck.findIndex(id=>!CARDS[id].bad);}
   if(index<0)break;
   p.hand.push(s.deck.splice(index,1)[0]);refilled++;
  }
  s.stats.refill+=refilled;if(refilled)log(s,`${p.name}${plan.catchup?'末位应援':'普通补给'}${refilled}张正面牌，现有${p.hand.length}张；${plan.catchup?'只有唯一最低分者补至8张':'普通补给至多2张、不补满'}。`,'system');
  log(s,`轮到${p.name}：可先出牌，也可先摸牌，不必用满额度。`,'turn');
 }
 function finishTurn(s){
  const p=s.players[s.active];p.guard=s.turn.controlled;s.turn.shield=false;s.turn.aidGuard=false;s.turnCount++;
  if(s.turnCount>=s.turnLimit){s.phase='finished';s.finishReason='draw';log(s,'到达安全回合上限，仍无人8分，流局。','finish');return;}
  s.active=(s.active+s.direction+s.players.length)%s.players.length;startTurn(s);
 }
 function checkGoal(s){const winner=s.players.find(p=>p.score>=GOAL);if(!winner)return false;s.phase='finished';s.finishReason='goal';s.winners=[winner.id];s.turn.shield=false;s.turn.aidGuard=false;s.turnCount++;log(s,`${winner.name}在反应与强制效果全部结算后，以${winner.score}分获胜！`,'finish');return true;}
 function opponents(s,id){const i=s.players.findIndex(p=>p.id===id),out=[];for(let n=1;n<s.players.length;n++)out.push(s.players[(i+n*s.direction+s.players.length*2)%s.players.length].id);return out;}
 function canCounter(p){return p.hand.some(id=>CARDS[id].effect==='counter');}
 function needed(s,e){const p=player(s,e.target);if(e.effect==='discard')return p.hand.length>ATTACK_FLOOR;if(e.effect==='cap')return p.hand.length>e.keep;if(e.effect==='steal')return p.hand.length>0;if(e.effect==='control'||e.effect==='transfer')return!p.guard;return true;}
 function attack(s,attacker,target,effect,extra={}){s.stats.attacks++;return{kind:'attack',attacker,target,effect,...extra};}
 function pump(s){
  let safety=0;while(!s.pending&&s.phase==='playing'){
   requireRule(++safety<1000,'结算超出安全上限');
   if(s.queue.length){const e=s.queue.shift();
    if(e.kind==='draw'){
     const p=player(s,e.id),id=rawDraw(s);if(!id){log(s,'牌堆暂时无牌可摸。','system');continue;}
     if(e.count>1)s.queue.unshift({...e,count:e.count-1});const c=CARDS[id];if(!e.manual)s.stats.forcedDraws++;
     if(!c.bad){p.hand.push(id);log(s,`${p.name}摸1张牌 · ${e.reason}`,'draw');continue;}
     s.discard.push(id);s.stats.bad++;log(s,`${p.name}翻到${c.name}：${c.text}`,'bad',[id]);
     if(activeId(s)===p.id&&s.turn.shield){log(s,`${p.name}的本回合护体抵消${c.name}。`,'shield');continue;}
     if(activeId(s)===p.id&&s.turn.aidGuard){s.turn.aidGuard=false;log(s,`${p.name}的单次保护抵消这张负面。`,'shield');continue;}
     if(c.loss)gain(s,p,-c.loss,c.name);
     else if(c.status)applyControl(s,p.id,c.status,c.name);
     else if(c.kind==='drop1')s.queue.unshift({kind:'discard',id:p.id,count:1,reason:'手滑'});
    }else if(e.kind==='attack'){
     if(!needed(s,e))continue;
     if(canCounter(player(s,e.target)))s.pending={kind:'react',id:e.target,attack:e};
     else s.queue.unshift({...e,kind:'resolveAttack'});
    }else if(e.kind==='resolveAttack'){
     const p=player(s,e.target),a=player(s,e.attacker);
     const effective=e.effect==='control'||e.effect==='transfer'?!statuses(s,p.id).includes(e.status)&&!p.guard:e.effect==='swap'?a.hand.length+p.hand.length>0:needed(s,e);
     if(e.origin==='single'&&effective&&!s.turn.attackRewardUsed&&!isSoleLast(s,p.id)){s.turn.attackRewardUsed=true;gain(s,a,1,'进攻（不对唯一末位刷分）');}
     if(e.effect==='discard'||e.effect==='cap'){const count=e.effect==='cap'?Math.max(0,p.hand.length-e.keep):Math.min(e.count,Math.max(0,p.hand.length-ATTACK_FLOOR));if(count)s.queue.unshift({kind:'discard',id:p.id,count,reason:e.reason});}
     else if(e.effect==='pressure')s.queue.unshift({kind:'draw',id:p.id,count:1,reason:'逼牌（强制）'});
     else if(e.effect==='swap'){const old=a.hand;a.hand=p.hand;p.hand=old;log(s,`${a.name}与${p.name}交换全部手牌；分数、状态不变。`);}
     else if(e.effect==='control')applyControl(s,p.id,e.status,e.reason);
     else if(e.effect==='transfer'){if(statuses(s,a.id).includes(e.status)){removeStatus(s,a.id,e.status);applyControl(s,p.id,e.status,'移祸');}else log(s,'原封锁已经不存在，移祸不再生效。','system');}
     else if(e.effect==='steal'&&p.hand.length){a.hand.push(p.hand.splice(Math.floor(random(s)*p.hand.length),1)[0]);log(s,`${a.name}从${p.name}处随机偷1张牌，具体牌不公开。`);}
    }else if(e.kind==='discard'){
     const p=player(s,e.id),count=Math.min(e.count,p.hand.length);if(count)s.pending={kind:'discard',id:p.id,count,reason:e.reason};
    }else if(e.kind==='tripleResponse'){
     if(counter235Combos(player(s,e.id).hand).length)s.pending={kind:'tripleResponse',id:e.id,attacker:e.attacker};
    }else if(e.kind==='scout'){
     if(s.deck.length<3&&s.discard.length)s.deck.push(...shuffle(s,s.discard.splice(0)));
     if(s.deck.length)s.pending={kind:'scout',id:e.id,cards:s.deck.slice(0,3)};
    }
    continue;
   }
   for(const p of s.players)if(!isSoleLast(s,p.id))p.aid=0;
   const over=s.players.find(p=>p.hand.length>HAND_LIMIT);if(over){s.pending={kind:'discard',id:over.id,count:over.hand.length-HAND_LIMIT,reason:'手牌上限9张'};break;}
   if(checkGoal(s))break;
   if(s.ending){finishTurn(s);continue;}
   break;
  }
 }
 function classify(ids){
  if(!Array.isArray(ids)||new Set(ids).size!==ids.length||ids.some(id=>!CARDS[id]||CARDS[id].rank===null))return[];
  const c=ids.map(id=>CARDS[id]),r=c.map(p=>p.rank).sort((a,b)=>a-b);
  if(c.length===4)return r[0]===r[3]?['quad']:[];
  if(c.length===2)return r[0]===r[1]?['pair']:[];
  if(c.length!==3)return[];if(r[0]===r[2])return['triple'];const flush=c.every(q=>q.suit===c[0].suit),straight=r[1]===r[0]+1&&r[2]===r[1]+1;
  return straight?[flush?'straightFlush':'straight']:flush?['flush']:[];
 }
 function subsets(hand,n){const out=[];function walk(from,ids){if(ids.length===n){out.push(ids);return;}for(let i=from;i<=hand.length-(n-ids.length);i++)walk(i+1,[...ids,hand[i]]);}walk(0,[]);return out;}
 function possibleCombos(hand){const out=[];for(const n of[2,3,4])for(const ids of subsets(hand.filter(id=>CARDS[id].rank!==null),n))for(const kind of classify(ids))out.push({kind,ids,points:COMBOS[kind].points});return out.sort((a,b)=>b.points-a.points||b.ids.length-a.ids.length);}
 function is235(ids){return Array.isArray(ids)&&ids.length===3&&new Set(ids).size===3&&ids.every(id=>CARDS[id]?.rank!==null)&&ids.map(id=>CARDS[id]?.rank).sort((a,b)=>a-b).join(',')==='2,3,5';}
 function counter235Combos(hand){return subsets(hand.filter(id=>[2,3,5].includes(CARDS[id].rank)),3).filter(is235);}
 function targets(s,id,spec={}){return s.players.filter(p=>p.id!==id&&(!spec.hasHand||handCount(p)>0)&&(!spec.minHand||handCount(p)>=spec.minHand)&&(!spec.control||!p.guard)).map(p=>p.id);}
 function legalActions(s,id){
  if(s.phase!=='playing')return[];const p=player(s,id),hand=p.hand||[],q=s.pending;
  if(q){if(q.id!==id)return[];
   if(q.kind==='discard')return[{type:'chooseDiscard',ids:[...hand].sort((a,b)=>cardValue(a,hand)-cardValue(b,hand)).slice(0,q.count)}];
   if(q.kind==='react')return[{type:'pass'},...hand.filter(card=>CARDS[card].effect==='counter').map(card=>({type:'counter',card}))];
   if(q.kind==='tripleResponse')return[{type:'pass'},...counter235Combos(hand).map(ids=>({type:'counter235',ids}))];
   if(q.kind==='scout')return[{type:'chooseScout',card:null},...q.cards.map(card=>({type:'chooseScout',card}))];return[];
  }
  if(activeId(s)!==id||s.ending)return[];const t=s.turn,out=[{type:'end'}],locks=statuses(s,id);
  if(t.drawn<DRAW_LIMIT&&!t.blockDraw)out.push({type:'draw'});
  if(p.aid&&isSoleLast(s,id)){if(!t.aidGuard)out.push({type:'aid',mode:'guard'});for(const status of locks)out.push({type:'aid',mode:'clean',status});}
  for(const card of hand){const c=CARDS[card],rescue=t.blockPlay&&['counter','transfer'].includes(c.effect)&&!t.rescueUsed;
   if(t.blockPlay&&!rescue||!t.blockPlay&&t.singlesUsed>=SINGLE_LIMIT)continue;
   if(c.effect==='counter'){for(const status of locks)out.push({type:'single',ids:[card],status});}
   else if(c.effect==='transfer'){for(const status of locks)for(const target of targets(s,id,{control:true}))out.push({type:'single',ids:[card],status,target});}
   else if(c.target){for(const target of targets(s,id,{minHand:['disarm','shuffle'].includes(c.effect)?ATTACK_FLOOR+1:0,hasHand:c.effect==='reverse',control:c.effect==='control'}))out.push({type:'single',ids:[card],target});}
   else out.push({type:'single',ids:[card]});
  }
  if(!t.blockPlay&&t.singlesUsed<SINGLE_LIMIT)for(const n of[1,2])for(const ids of subsets(hand,n))out.push({type:'rest',ids});
  if(!t.blockPlay&&!t.comboUsed)for(const c of possibleCombos(hand)){
   if(c.kind==='pair')for(const target of targets(s,id,{hasHand:true}))out.push({type:'combo',kind:c.kind,ids:c.ids,target});
   else out.push({type:'combo',kind:c.kind,ids:c.ids});
  }
  return out;
 }
 function equalAction(a,b){return a.type===b.type&&a.kind===b.kind&&a.target===b.target&&a.status===b.status&&a.mode===b.mode&&a.card===b.card&&((!a.ids&&!b.ids)||(Array.isArray(a.ids)&&Array.isArray(b.ids)&&a.ids.length===b.ids.length&&a.ids.every(id=>b.ids.includes(id))));}
 function act(state,id,a){
  const s=clone(state);requireRule(s.phase==='playing','本局已结束');const p=player(s,id);requireRule(a&&typeof a==='object','行动无效');
  const q=s.pending;
  if(q){requireRule(q.id===id,'等待另一名玩家处理');
   if(q.kind==='discard'){
    requireRule(a.type==='chooseDiscard'&&Array.isArray(a.ids)&&a.ids.length===q.count&&new Set(a.ids).size===a.ids.length&&a.ids.every(card=>p.hand.includes(card)),'请选择规定数量的手牌');
    p.hand=p.hand.filter(card=>!a.ids.includes(card));s.discard.push(...a.ids);log(s,`${p.name}自选弃${a.ids.length}张 · ${q.reason}`,'discard',a.ids);
   }else if(q.kind==='react'){
    requireRule(a.type==='pass'||a.type==='counter'&&p.hand.includes(a.card)&&CARDS[a.card].effect==='counter','请用破招或放行');
    if(a.type==='counter'){p.hand.splice(p.hand.indexOf(a.card),1);s.discard.push(a.card);s.stats.counters++;log(s,`${p.name}打出破招，抵消对自己的「${q.attack.reason}」，没有反制套娃。`,'counter',[a.card]);}
    else{s.queue.unshift({...q.attack,kind:'resolveAttack'});log(s,`${p.name}放行「${q.attack.reason}」。`);}
   }else if(q.kind==='tripleResponse'){
    requireRule(a.type==='pass'||a.type==='counter235'&&is235(a.ids)&&a.ids.every(card=>p.hand.includes(card)),'请选择一组2、3、5，或放行');
    if(a.type==='counter235'){p.hand=p.hand.filter(card=>!a.ids.includes(card));s.discard.push(...a.ids);s.stats.responses235++;log(s,`${p.name}用235反击豹子：${player(s,q.attacker).name}−1分并弃1张。`,'counter',a.ids);gain(s,player(s,q.attacker),-1,'235反击');s.queue.unshift({kind:'discard',id:q.attacker,count:1,reason:'235反击（不再反制）'});}
    else log(s,`${p.name}放弃本次235反击。`);
   }else if(q.kind==='scout'){
    requireRule(a.type==='chooseScout'&&(a.card===null||q.cards.includes(a.card)),'只能移动看到的牌或保留原序');if(a.card!==null){s.deck.splice(s.deck.indexOf(a.card),1);s.deck.push(a.card);}log(s,`${p.name}查看预告，${a.card?'将1张移到底部':'保留原序'}。`);
   }else throw Error('未知待处理动作');
   s.pending=null;pump(s);assertState(s);return s;
  }
  requireRule(activeId(s)===id,'还没轮到你');requireRule(legalActions(s,id).some(valid=>equalAction(a,valid)),'当前额度、封锁、目标或牌型不允许这个行动');
  if(a.type==='end'){log(s,`${p.name}结束回合。`,'turn');s.ending=true;}
  else if(a.type==='draw'){s.turn.drawn++;s.stats.manualDraws++;s.queue.push({kind:'draw',id,count:1,manual:true,reason:`主动摸牌 ${s.turn.drawn}/${DRAW_LIMIT}`});}
  else if(a.type==='aid'){p.aid=0;if(a.mode==='clean'){removeStatus(s,id,a.status);log(s,`${p.name}用援护解除${a.status==='play'?'封手':'封摸'}。`,'aid');}else{s.turn.aidGuard=true;log(s,`${p.name}启用援护，本回合可挡下一张负面；不增加摸牌额度。`,'aid');}}
  else if(a.type==='rest'){s.turn.singlesUsed++;p.hand=p.hand.filter(card=>!a.ids.includes(card));s.discard.push(...a.ids);log(s,`${p.name}整备：弃${a.ids.length}张，不补牌；占用1次单出额度。`,'discard',a.ids);}
  else if(a.type==='single'){
   const card=a.ids[0],c=CARDS[card];if(s.turn.blockPlay)s.turn.rescueUsed=true;else s.turn.singlesUsed++;
   p.hand.splice(p.hand.indexOf(card),1);s.discard.push(card);log(s,`${p.name}单出${c.rank===null?c.name:c.label+' · '+c.name}。`,'play',[card]);
   const hostile=(effect,extra={})=>s.queue.push(attack(s,id,a.target,effect,{reason:c.name,origin:'single',sourceCard:card,...extra}));
   if(c.effect==='disarm')hostile('discard',{count:3});
   else if(c.effect==='pressure')hostile('pressure');
   else if(c.effect==='swap')hostile('swap');
   else if(c.effect==='control')hostile('control',{status:c.status});
   else if(c.effect==='transfer')hostile('transfer',{status:a.status});
   else if(c.effect==='counter'){removeStatus(s,id,a.status);log(s,`${p.name}用破招解除自己的${a.status==='play'?'封手':'封摸'}。`,'counter');}
   else if(c.effect==='brace'){s.turn.aidGuard=true;log(s,`${p.name}稳手：本回合可挡下一张负面，与援护不叠加。`,'shield');}
   else if(c.effect==='shield'){s.turn.shield=true;log(s,`${p.name}开启护体，仅本次自己的回合有效。`,'shield');}
   else if(c.effect==='reverse'){s.direction*=-1;log(s,`方向变为${s.direction===1?'顺时针':'逆时针'}；偷牌可被破招。`);hostile('steal');}
   else if(c.effect==='shuffle'){s.deck=shuffle(s,s.deck.concat(s.discard.splice(0)));log(s,'剩余牌堆与弃牌重洗；搅局弃牌可被破招。');hostile('discard',{count:1});}
   else if(c.effect==='scout')s.queue.push({kind:'scout',id});
  }else if(a.type==='combo'){
   s.turn.comboUsed=true;p.hand=p.hand.filter(card=>!a.ids.includes(card));s.discard.push(...a.ids);const c=COMBOS[a.kind];log(s,`${p.name}打出${c.name}。`,'play',a.ids);if(c.points)gain(s,p,c.points,c.name);
   if(a.kind==='pair')s.queue.push(attack(s,id,a.target,'steal',{reason:'对子偷牌',origin:'combo'}));
   else if(a.kind==='quad')for(const target of opponents(s,id))s.queue.push(attack(s,id,target,'cap',{keep:2,reason:'四条重创',origin:'combo'}));
   else if(a.kind==='straightFlush'||a.kind==='straight')for(const target of opponents(s,id))s.queue.push(attack(s,id,target,'discard',{count:a.kind==='straightFlush'?2:1,reason:c.name+'干扰',origin:'combo'}));
   else if(a.kind==='triple'){for(const target of opponents(s,id))s.queue.push({kind:'tripleResponse',id:target,attacker:id});s.queue.push({kind:'draw',id,count:2,reason:'豹子奖励（强制）'});}
   else if(a.kind==='flush')s.queue.push({kind:'draw',id,count:1,reason:'同花奖励（强制）'});
  }
  pump(s);assertState(s);return s;
 }
 function assertState(s){
  requireRule(s&&s.version===VERSION,'存档版本不兼容');requireRule(Array.isArray(s.players)&&s.players.length>=3&&s.players.length<=5,'玩家数量无效');
  requireRule(Number.isInteger(s.active)&&s.active>=0&&s.active<s.players.length&&[1,-1].includes(s.direction),'行动者/方向无效');
  const ids=[...s.deck,...s.discard,...s.players.flatMap(p=>p.hand)];requireRule(ids.length===CARD_COUNT&&new Set(ids).size===CARD_COUNT&&ids.every(id=>CARDS[id]),'牌数量或唯一性异常');
  requireRule(['playing','finished'].includes(s.phase)&&Array.isArray(s.queue)&&Number.isInteger(s.turnCount)&&s.turnCount>=0,'阶段无效');
  for(const p of s.players){requireRule(Number.isInteger(p.score)&&p.score>=0&&[0,1].includes(p.aid),'分数/应援无效');requireRule(p.hand.every(id=>!CARDS[id].bad),'负面不能留手');for(const k of['nextPlayBlock','nextDrawBlock','guard'])requireRule(typeof p[k]==='boolean','封锁状态无效');}
  requireRule(s.turn&&Number.isInteger(s.turn.drawn)&&s.turn.drawn>=0&&s.turn.drawn<=DRAW_LIMIT,'摸牌额度异常');requireRule(Number.isInteger(s.turn.singlesUsed)&&s.turn.singlesUsed>=0&&s.turn.singlesUsed<=SINGLE_LIMIT,'单出额度异常');for(const k of['comboUsed','rescueUsed','shield','aidGuard','attackRewardUsed','blockPlay','blockDraw','controlled'])requireRule(typeof s.turn[k]==='boolean','回合标记无效');
  if(s.pending){requireRule(s.players.some(p=>p.id===s.pending.id),'待处理者不存在');requireRule(['discard','react','tripleResponse','scout'].includes(s.pending.kind),'待处理类型无效');}
  if(s.phase==='finished')requireRule(s.finishReason==='goal'?s.winners.length===1&&player(s,s.winners[0]).score>=GOAL:s.finishReason==='draw'&&s.winners.length===0,'终局无效');return true;
 }
 function viewFor(s,id){const pending=s.pending?clone(s.pending):null;if(pending&&pending.id!==id)delete pending.cards;
  return{version:s.version,active:activeId(s),phase:s.phase,goal:s.goal,turn:clone(s.turn),turnCount:s.turnCount,turnLimit:s.turnLimit,direction:s.direction,ending:s.ending,finishReason:s.finishReason,winners:[...s.winners],deckCount:s.deck.length,discard:[...s.discard],stats:clone(s.stats),pending,players:s.players.map(p=>({id:p.id,name:p.name,bot:p.bot,score:p.score,handCount:p.hand.length,nextPlayBlock:p.nextPlayBlock,nextDrawBlock:p.nextDrawBlock,guard:p.guard,aid:p.aid,...(p.id===id?{hand:[...p.hand]}:{})})),log:clone(s.log)};
 }
 function cardValue(id,hand=[]){const c=CARDS[id];if(c.special){const copies=hand.filter(other=>CARDS[other].kind===c.kind);if(copies.indexOf(id)>0)return .5;return({counter:4,transfer:2,shield:5,swap:3,disarm:3,scout:1,pressure:3})[c.kind];}let value=c.blank?2:3;if([2,3,5].includes(c.rank))value+=1;const peers=hand.filter(other=>other!==id&&CARDS[other].rank===c.rank).length,sameSuit=hand.filter(other=>CARDS[other].suit===c.suit).length;return value+peers*3+(sameSuit>=3?3:0);}
 function botAction(view,id){
  const p=player(view,id),hand=p.hand||[],q=view.pending,actions=legalActions(view,id);requireRule(actions.length>0,'电脑没有可用行动');
  if(q){
   if(q.kind==='discard')return actions[0];
   if(q.kind==='scout')return actions.find(a=>a.card&&CARDS[a.card].bad)||actions[0];
   if(q.kind==='tripleResponse')return actions.find(a=>a.type==='counter235')||actions[0];
   if(q.kind==='react'){const e=q.attack,worth=e.effect==='swap'?possibleCombos(hand).some(c=>c.points>=2):e.effect==='cap'?hand.length>3:e.effect==='discard'?e.count>=2||possibleCombos(hand).some(c=>c.points>0):true;return worth?(actions.find(a=>a.type==='counter')||actions[0]):actions[0];}
  }
  const t=view.turn,combos=actions.filter(a=>a.type==='combo'),best=combos.sort((a,b)=>COMBOS[b.kind].points-COMBOS[a.kind].points||b.ids.length-a.ids.length)[0];
  const single=effect=>actions.find(a=>a.type==='single'&&CARDS[a.ids[0]].effect===effect);
  const leaders=[...view.players].filter(q=>q.id!==id).sort((a,b)=>b.score-a.score||b.handCount-a.handCount),lead=leaders[0];
  if(t.blockPlay||t.blockDraw){const transfer=single('transfer');if(transfer)return actions.find(a=>a.type==='single'&&CARDS[a.ids[0]].effect==='transfer'&&a.target===lead.id)||transfer;const clean=single('counter');if(clean)return clean;const aid=actions.find(a=>a.type==='aid'&&a.mode==='clean');if(aid)return aid;}
  const shield=single('shield')||single('brace');if(shield&&!t.shield&&!t.aidGuard&&((best&&['triple','flush'].includes(best.kind))||actions.some(a=>a.type==='draw')))return shield;
  if(best&&p.score+COMBOS[best.kind].points>=GOAL)return best;
  if(t.singlesUsed<SINGLE_LIMIT&&!t.blockPlay){
   const disarm=actions.filter(a=>a.type==='single'&&CARDS[a.ids[0]].effect==='disarm').sort((a,b)=>{const x=player(view,a.target),y=player(view,b.target);return(y.score*2+y.handCount)-(x.score*2+x.handCount);})[0];if(disarm&&player(view,disarm.target).handCount>=3)return disarm;
   const swap=single('swap');if(swap&&handCount(lead)>=hand.length+2)return actions.find(a=>a.type==='single'&&CARDS[a.ids[0]].effect==='swap'&&a.target===lead.id)||swap;
   const pressure=single('pressure');if(pressure&&lead.score>=3)return actions.find(a=>a.type==='single'&&CARDS[a.ids[0]].effect==='pressure'&&a.target===lead.id)||pressure;
   const disruptive=single('reverse')||single('shuffle');if(disruptive)return actions.find(a=>a.type==='single'&&CARDS[a.ids[0]].effect===CARDS[disruptive.ids[0]].effect&&a.target===lead.id)||disruptive;
   const control=single('control');if(control)return actions.find(a=>a.type==='single'&&CARDS[a.ids[0]].effect==='control'&&a.target===lead.id)||control;
  }
  if(best&&COMBOS[best.kind].points>0)return best;
  const cleanup=actions.filter(a=>a.type==='rest').sort((a,b)=>Math.max(...a.ids.map(id=>cardValue(id,hand)))-Math.max(...b.ids.map(id=>cardValue(id,hand)))||b.ids.length-a.ids.length)[0];
  if(cleanup&&hand.length>=8&&cleanup.ids.every(id=>cardValue(id,hand)<=2))return cleanup;
  if(t.comboUsed||t.attackRewardUsed)return actions.find(a=>a.type==='end');
  if(best?.kind==='pair'&&(t.drawn>=2||hand.length>=8||t.blockDraw))return combos.find(a=>a.kind==='pair'&&a.target===lead.id)||best;
  const badLeft=Object.values(BAD).reduce((n,c)=>n+c.count,0)-view.discard.filter(id=>CARDS[id].bad).length;
  const risk=view.deckCount?badLeft/view.deckCount:view.discard.filter(id=>CARDS[id].bad).length/Math.max(1,view.discard.length);
  const draw=actions.find(a=>a.type==='draw');if(draw&&(t.shield||t.aidGuard||p.score===0||risk<.4)&&(hand.length<8||t.shield)&&!(p.score>=6&&hand.length>=6&&!t.shield)){
   const aid=actions.find(a=>a.type==='aid'&&a.mode==='guard');if(aid&&!t.aidGuard)return aid;const scout=single('scout');if(scout)return scout;return draw;
  }
  const opportunistic=single('pressure')||single('disarm')||single('swap');if(opportunistic)return opportunistic;
  return actions.find(a=>a.type==='end');
 }
 return{VERSION,GOAL,HAND_LIMIT,DRAW_LIMIT,SINGLE_LIMIT,BASE_SUPPLY,REFILL_HAND,ATTACK_FLOOR,SUITS,SKILLS,SPECIAL,BAD,COMBOS,CARDS,CARD_COUNT,createGame,act,classify,possibleCombos,is235,counter235Combos,targets,statuses,isSoleLast,supplyPlan,legalActions,viewFor,botAction,assertState};
});
