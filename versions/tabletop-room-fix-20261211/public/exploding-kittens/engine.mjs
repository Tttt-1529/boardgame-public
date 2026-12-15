import {privateCatBefore,catBefore} from './presence.mjs';
import {catMotion,catClock,choreographCat} from './tempo.mjs';
// Saved decks retain their exact profile; only new rooms use the two-cat bottom-draw deck.
export const VERSION='1.0.0';
export const REACTION_MS=5000;
export const DECK_PROFILE='compact-5card-v4';
export const SWAPPED_DECK_PROFILE='tactical-2cats-bottom5-nope4-v3';
export const PREVIOUS_DECK_PROFILE='tactical-2cats-bottom-v2';
export const THREE_CAT_DECK_PROFILE='tactical-3cats-v1';
export const LEGACY_DECK_PROFILE='original-v1';
export const TYPES={
 explode:{name:'炸弹',count:4,icon:'bomb',help:'BOOM！抽到立即公开；有拆弹自动使用，否则出局。'},
 defuse:{name:'拆弹',count:6,icon:'shield',help:'自动救命，再由你秘密选择炸弹放回的位置。'},
 nope:{name:'不许出',count:5,icon:'nope',help:'效果结算前反制；可再反制另一张不许出。不能阻止炸弹或拆弹。'},
 attack:{name:'攻击',count:6,icon:'attack',help:'不抽牌，转给下家2次行动；被攻击时再出，剩余次数再加2。'},
 redirect:{name:'甩锅',count:4,icon:'redirect',help:'不抽牌，把2次行动转给任意其他存活玩家；被攻击时，将剩余次数加2再转嫁。可被不许出反制。'},
 bottom:{name:'抽底',count:5,icon:'bottom',help:'从牌堆底部抽1张，结束1次行动；炸弹照常拆弹或出局。可被不许出反制。'},
 skip:{name:'跳过',count:6,icon:'skip',help:'不抽牌，结束1次行动。攻击债务不会被一次全部清空。'},
 favor:{name:'索要',count:4,icon:'favor',help:'指定一名玩家，由对方选择给你1张牌。'},
 swap:{name:'交换',count:2,icon:'swap',help:'与任意一名存活玩家交换整手牌；可被不许出反制。'},
 seer:{name:'先知',count:2,icon:'seer',help:'秘密查看下一张炸弹距牌堆顶部第几张；不改变牌序。'},
 reverse:{name:'转向',count:2,icon:'reverse',help:'反转行动顺序，并结束自己1次行动；两人局相当于跳过。被攻击时只抵消1次摸牌。'},
 shuffle:{name:'洗牌',count:4,icon:'shuffle',help:'随机重洗牌堆，旧的未来牌笔记失效。'},
 future:{name:'预见未来',count:5,icon:'future',help:'秘密查看顶部最多3张，依次翻开后按原顺序放回；请自己记住。'},
 taco:{name:'卷饼猫',count:4,icon:'taco',help:'猫牌不能单出；同名2张随机偷1张，同名3张点名索取。'},
 melon:{name:'西瓜猫',count:4,icon:'melon',help:'猫牌不能单出；也可以保留，作为被索要时给出的牌。'},
 potato:{name:'土豆猫',count:4,icon:'potato',help:'凑齐同名猫牌时，界面直接提供组合按钮。'},
 rainbow:{name:'彩虹猫',count:4,icon:'rainbow',help:'同名2张随机偷牌；同名3张指定要哪种牌。'},
 beard:{name:'胡子猫',count:4,icon:'beard',help:'普通猫牌没有单独效果。组合不再叠加卡牌原本效果。'},
};
export const CARDS=Object.fromEntries(Object.entries(TYPES).flatMap(([type,c])=>Array.from({length:c.count},(_,i)=>{const id=type+'-'+i;return[id,{id,type,...c}];})));
const LEGACY_COUNTS=Object.fromEntries(Object.entries(TYPES).map(([t,c])=>[t,['redirect','bottom'].includes(t)?0:['attack','skip'].includes(t)?4:c.count]));
const TACTICAL_COUNTS={...LEGACY_COUNTS,attack:6,skip:6,redirect:4,rainbow:0,beard:0};
export function cardIdsFor(stateOrRules={}){
 const rules=stateOrRules.rules??stateOrRules,profile=rules.deckProfile??LEGACY_DECK_PROFILE;
 if(![DECK_PROFILE,SWAPPED_DECK_PROFILE,PREVIOUS_DECK_PROFILE,THREE_CAT_DECK_PROFILE,LEGACY_DECK_PROFILE].includes(profile))throw Error('未知牌组版本');
 // Catalogue keeps five NOPE IDs for older saves; each profile fixes its exact counts.
 const n=stateOrRules.players?.length??rules.initialPlayers??5;
 const compact={2:[3,3,2,3,2,2,2,3,3,3],3:[3,3,2,4,3,2,2,3,3,3],4:[4,4,3,4,3,3,2,3,3,3],5:[4,4,3,5,4,2,2,3,3,3]}[n];
 if(profile===DECK_PROFILE&&!compact)throw Error('轻量牌组支持2–5人');
 const compactCounts={...TACTICAL_COUNTS,potato:0,...Object.fromEntries(["attack","skip","redirect","bottom","nope","favor","shuffle","future","taco","melon"].map((t,i)=>[t,compact?.[i]??0]))};
 const counts=profile===DECK_PROFILE?compactCounts:profile===SWAPPED_DECK_PROFILE?{...TACTICAL_COUNTS,potato:0,bottom:5,nope:4}:profile===PREVIOUS_DECK_PROFILE?{...TACTICAL_COUNTS,potato:0,bottom:4,nope:5}:profile===THREE_CAT_DECK_PROFILE?TACTICAL_COUNTS:LEGACY_COUNTS;
 return Object.entries(counts).flatMap(([t,n])=>['swap','seer','reverse'].includes(t)&&!rules[t]?[]:Array.from({length:n},(_,i)=>t+'-'+i));
}
export const cardTypes=s=>[...new Set(cardIdsFor(s).map(id=>CARDS[id].type))];
const clone=x=>structuredClone(x),check=(ok,message)=>{if(!ok)throw Error(message);};
export const player=(s,id)=>s.players.find(p=>p.id===id);
const type=id=>CARDS[id]?.type;
const alive=s=>s.players.filter(p=>p.alive);
function random(s){if(s.entropy?.length)return s.entropy.pop()/4294967296;s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296;}
function shuffle(s,items){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(random(s)*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function log(s,text,kind='play'){s.eventSeq++;s.log.push({seq:s.eventSeq,turn:s.turnCount+1,text,kind});if(s.log.length>100)s.log.shift();}
function recordPlay(s,actor,cards,kind='play',target=null){(s.publicPlays??=[]).push({seq:s.eventSeq,turn:s.turnCount,actor,cards:[...cards],kind,target});s.publicPlays=s.publicPlays.slice(-50);}
function privateCard(s,id,card,kind){s.privateEvents[id]={seq:s.eventSeq,card,kind};}
export function nextIndex(s){let i=s.active;do{i=(i+(s.direction??1)+s.players.length)%s.players.length;}while(!s.players[i].alive);return i;}
function finishTurn(s){s.turnCount++;s.turnsDue--;if(s.turnsDue<=0){s.active=nextIndex(s);s.turnsDue=1;s.attacked=false;}}
function winner(s){const a=alive(s);if(a.length===1){s.phase='finished';s.winners=[a[0].id];s.pending=null;log(s,a[0].name+'是最后幸存的猫咪，赢得本局。','win');return true;}return false;}
function invalidate(s){for(const p of s.players)s.knowledge[p.id]={top:[],bombIndex:null};}
function shiftKnowledge(s,card){for(const p of s.players){const k=s.knowledge[p.id];if(k.top.length){if(k.top[0]===card)k.top.shift();else k.top=[];}if(k.bombIndex!==null)k.bombIndex=k.bombIndex>0?k.bombIndex-1:null;}}
export function createGame({players=2,name='你',seed=Date.now(),first=0,seats,entropy,swap=false,seer=false,reverse=false,cinematic=false,deckProfile=DECK_PROFILE,now=Date.now()}={}){
 const n=seats?.length??Number(players);check(Number.isInteger(n)&&n>=2&&n<=5,'基础版支持2–5人');check(Number.isInteger(first)&&first>=0&&first<n,'先手席位无效');
 const s={version:VERSION,rng:Number(seed)>>>0,seed:Number(seed)>>>0,...(entropy?{entropy:[...entropy]}:{}),phase:'playing',active:first,first,turnsDue:1,attacked:false,turnCount:0,eventSeq:0,pending:null,winners:[],deck:[],discard:[],unused:[],knowledge:{},privateEvents:{},players:Array.from({length:n},(_,i)=>({id:'p'+i,name:String(seats?.[i]?.name??(i?['你','豆包','橘子','阿狸','团子'][i]:name)).slice(0,24),ai:seats?!!seats[i].ai:i!==0,alive:true,hand:['defuse-'+i]})),log:[]};
 s.rules={swap:!!swap,seer:!!seer,reverse:!!reverse,cinematic:!!cinematic,deckProfile,...(deckProfile===DECK_PROFILE?{initialPlayers:n}:{})};s.publicPlays=[];s.direction=1;
 const cardSet=cardIdsFor(s);
 let ordinary=shuffle(s,cardSet.filter(id=>!['explode','defuse'].includes(type(id))));for(const p of s.players)p.hand.push(...ordinary.splice(0,deckProfile===DECK_PROFILE?4:7));
 const extras=deckProfile===DECK_PROFILE?1:n<=3?2:6-n;s.deck=shuffle(s,[...ordinary,...Array.from({length:extras},(_,i)=>'defuse-'+(n+i)),...Array.from({length:n-1},(_,i)=>'explode-'+i)]);
 s.unused=cardSet.filter(id=>!s.deck.includes(id)&&!s.players.some(p=>p.hand.includes(id)));invalidate(s);log(s,s.players[first].name+'先手；可连续出牌，抽1张结束1次行动。','start');if(cinematic){catMotion(s,'deal',s.players[first].id,null,now);const b=catBefore(s);for(const p of b.players)p.handCount=0;b.hands=Object.fromEntries(s.players.map(p=>[p.id,[]]));b.deckCount+=s.players.reduce((total,p)=>total+p.hand.length,0);s.presence={version:3,firstSeq:s.motionSeq,lastSeq:s.motionSeq,endsAt:s.motionUntil,before:b};catClock(s,now);}assertState(s);return s;
}
const waiting=s=>s.pending?.kind!=='reaction'?[]:s.pending.canRespond!==undefined?(s.pending.canRespond?s.players.filter(p=>p.hand).map(p=>p.id):[]):s.players.filter(p=>p.alive&&p.hand.some(id=>type(id)==='nope')&&!s.pending.passed.includes(p.id)).map(p=>p.id);
const reactionActor=q=>q.lastResponder??q.actor;
function canSkipReaction(q,id){
 if(id===reactionActor(q))return false;
 const skipped=q.skipped??q.passed;
 return skipped?!skipped.includes(id):q.canRespond===true;
}
export function actorId(s){if(s.phase!=='playing')return null;if(s.pending?.kind==='reaction')return waiting(s)[0]??s.pending.actor;if(s.pending)return s.pending.id;return s.players[s.active].id;}
export function legalActions(s,id){
 const p=player(s,id);if(!p?.alive||s.phase!=='playing')return[];
 if(s.pending?.kind==='reaction'){
  if(!canSkipReaction(s.pending,id))return [];
  return [{type:'pass'},...(waiting(s).includes(id)?p.hand.filter(c=>type(c)==='nope').map(card=>({type:'nope',card})):[])];
 }
 if(s.pending)return s.pending.id!==id?[]:s.pending.kind==='give'?p.hand.map(card=>({type:'give',card})):s.pending.kind==='steal'?Array.from({length:s.pending.count??player(s,s.pending.target).hand.length},(_,position)=>({type:'take',position})):Array.from({length:(s.deck?.length??s.deckCount)+1},(_,position)=>({type:'insert',position}));
 if(s.players[s.active].id!==id)return[];
 const out=[{type:'draw'}],groups={};for(const card of p.hand)(groups[type(card)]??=[]).push(card);
 const targets=s.players.filter(x=>x.alive&&x.id!==id&&(x.hand?.length??x.handCount)>0);
 for(const [t,cards]of Object.entries(groups)){
  if(['skip','attack','shuffle','future','bottom'].includes(t)||t==='seer'&&s.rules?.seer||t==='reverse'&&s.rules?.reverse)out.push({type:'play',card:cards[0]});
  if(t==='favor'||t==='redirect'||t==='swap'&&s.rules?.swap)for(const target of(t==='swap'||t==='redirect'?s.players.filter(x=>x.alive&&x.id!==id):targets))out.push({type:'play',card:cards[0],target:target.id});
  if(t!=='explode'&&cards.length>=2)for(const target of targets)out.push({type:'pair',cards:cards.slice(0,2),target:target.id});
  if(t!=='explode'&&cards.length>=3)for(const target of targets)for(const ask of cardTypes(s).filter(t=>t!=='explode'))out.push({type:'triple',cards:cards.slice(0,3),target:target.id,ask});
 }return out;
}
function removeHand(s,id,cards){const p=player(s,id);check(new Set(cards).size===cards.length&&cards.every(c=>p.hand.includes(c)),'不能使用不在手中的牌');for(const c of cards)p.hand.splice(p.hand.indexOf(c),1);s.discard.push(...cards);}
function drawOne(s,id,fromBottom){
 const p=player(s,id);
  check(s.deck.length>0,'牌堆已空');const card=fromBottom?s.deck.pop():s.deck.shift();
  if(fromBottom){for(const x of s.players){const k=s.knowledge[x.id];k.top=k.top.slice(0,s.deck.length);if(k.bombIndex===s.deck.length)k.bombIndex=null;}}else shiftKnowledge(s,card);
  if(type(card)==='explode'){
   const defuse=p.hand.find(c=>type(c)==='defuse');
   if(defuse){removeHand(s,id,[defuse]);s.pending={kind:'insert',id,card};log(s,p.name+'抽到炸弹，已自动使用拆弹。请秘密放回炸弹。','defuse');}
   else{p.alive=false;s.discard.push(card,...p.hand);p.hand=[];log(s,p.name+'抽到炸弹且没有拆弹，出局。','explode');if(!winner(s)){s.turnCount++;s.active=nextIndex(s);s.turnsDue=1;s.attacked=false;}}
  }else{p.hand.push(card);log(s,p.name+(fromBottom?'从牌堆底抽了':'抽了')+'1张牌（身份保密）。','draw');privateCard(s,id,card,'draw');finishTurn(s);}
}
function effect(s,e){
 const p=player(s,e.actor),target=e.target?player(s,e.target):null;
 if(e.kind==='bottom'){drawOne(s,e.actor,true);}
 else if(e.kind==='skip'){log(s,p.name+'跳过1次行动，不用抽牌。','skip');finishTurn(s);}
 else if(e.kind==='reverse'){s.direction=-(s.direction??1);log(s,p.name+'反转行动顺序，结束1次行动。','reverse');finishTurn(s);}
 else if(e.kind==='attack'||e.kind==='redirect'){const due=s.attacked?s.turnsDue+2:2;s.turnCount++;s.active=e.kind==='redirect'?s.players.findIndex(x=>x.id===e.target):nextIndex(s);s.turnsDue=due;s.attacked=true;log(s,p.name+'转移攻击；'+s.players[s.active].name+'需完成'+due+'次行动。','attack');}
 else if(e.kind==='shuffle'){s.deck=shuffle(s,s.deck);invalidate(s);log(s,p.name+'洗了牌，所有旧牌序笔记失效。','shuffle');}
 else if(e.kind==='future'){s.knowledge[p.id].top=s.deck.slice(0,3);log(s,p.name+'秘密查看顶部最多3张牌。','future');s.privateEvents[p.id]={seq:s.eventSeq,kind:'future',cards:[...s.knowledge[p.id].top]};}
 else if(e.kind==='seer'){const index=s.deck.findIndex(c=>type(c)==='explode');s.knowledge[p.id].bombIndex=index<0?null:index;log(s,p.name+'使用先知，秘密查看了下一张炸弹的位置。','seer');s.privateEvents[p.id]={seq:s.eventSeq,kind:'seer',position:index<0?null:index+1};}
 else if(e.kind==='favor'){if(target.hand.length){s.pending={kind:'give',id:target.id,to:p.id};log(s,target.name+'需要亲自选择给'+p.name+'哪张牌。','favor');}else log(s,target.name+'没有可给出的牌。','favor');}
 else if(e.kind==='swap'){[p.hand,target.hand]=[target.hand,p.hand];s.privateEvents[p.id]={seq:s.eventSeq,kind:'swap'};s.privateEvents[target.id]={seq:s.eventSeq,kind:'swap'};log(s,p.name+'与'+target.name+'交换整手牌（身份保密）。','swap');}
 else if(e.kind==='pair'){if(target.hand.length){if(e.chooseCard){s.pending={kind:'steal',id:p.id,target:target.id,order:shuffle(s,Array.from({length:target.hand.length},(_,i)=>i))};log(s,p.name+'请从'+target.name+'的暗牌中盲抽1张。','steal-choice');}else{const card=target.hand.splice(Math.floor(random(s)*target.hand.length),1)[0];p.hand.push(card);log(s,p.name+'随机拿走'+target.name+'的1张牌（身份保密）。','steal');privateCard(s,p.id,card,'steal');}}}
 else if(e.kind==='triple'){const i=target.hand.findIndex(c=>type(c)===e.ask);if(i>=0){const card=target.hand.splice(i,1)[0];p.hand.push(card);log(s,p.name+'向'+target.name+'点名索取了1张'+TYPES[e.ask].name+'。','steal');privateCard(s,p.id,card,'steal');}else log(s,target.name+'没有被点名的'+TYPES[e.ask].name+'，此次没有拿到牌。','miss');}
}
function resolveReaction(s){const q=s.pending;s.pending=null;if(q.nopeCount%2)log(s,'反制生效；原行动取消，出过的牌不返还。','nope');else effect(s,q.effect);}
function beginEffect(s,e){const q={kind:'reaction',actor:e.actor,effect:e,nopeCount:0,passed:[e.actor],serial:s.eventSeq};s.pending=q;if(!waiting(s).length)resolveReaction(s);}
function actCore(input,id,a){
 assertState(input);check(a&&typeof a==='object'&&!Array.isArray(a),'行动格式错误');const p0=player(input,id);check(p0?.alive&&input.phase==='playing','本席位不能行动');const s=clone(input),p=player(s,id),q=s.pending;
 if(q?.kind==='reaction'){
  check(['pass','nope'].includes(a.type),'现在只能反制或放行');
  check(a.type==='pass'?canSkipReaction(q,id):waiting(s).includes(id),'请等待当前反制结算');
  if(a.type==='pass')q.passed.push(id);else{check(type(a.card)==='nope','需要不许出牌');const target=q.lastResponder??q.effect.actor;removeHand(s,id,[a.card]);q.nopeCount++;q.passed=[id];q.lastResponder=id;log(s,p.name+'打出不许出，当前效果'+(q.nopeCount%2?'将被取消':'恢复生效')+'。','nope');q.serial=s.eventSeq;recordPlay(s,id,[a.card],'nope',target);}
  if(!waiting(s).length)resolveReaction(s);assertState(s);return s;
 }
 if(q){check(q.id===id,'请等待指定玩家选择');
  if(q.kind==='give'){check(a.type==='give'&&p.hand.includes(a.card),'请选择自己的一张牌');p.hand.splice(p.hand.indexOf(a.card),1);player(s,q.to).hand.push(a.card);s.pending=null;log(s,p.name+'给出了1张牌（身份保密）。','give');privateCard(s,q.to,a.card,'give');}
  else if(q.kind==='steal'){check(a.type==='take'&&Number.isInteger(a.position)&&a.position>=0&&a.position<q.order.length,'请选择一张暗牌');const target=player(s,q.target),card=target.hand.splice(q.order[a.position],1)[0];p.hand.push(card);s.pending=null;log(s,p.name+'盲抽了'+target.name+'的1张牌（身份保密）。','steal');privateCard(s,id,card,'steal');}
  else{check(a.type==='insert','请选择炸弹放回位置');const position=a.position==='random'?Math.floor(random(s)*(s.deck.length+1)):a.position;check(Number.isInteger(position)&&position>=0&&position<=s.deck.length,'位置必须在牌堆顶部至底部之间');const ownTop=[...s.knowledge[id].top];invalidate(s);s.deck.splice(position,0,q.card);s.knowledge[id].bombIndex=position;if(ownTop.length){if(position<=ownTop.length)ownTop.splice(position,0,q.card);s.knowledge[id].top=ownTop.slice(0,3);}s.pending=null;log(s,p.name+'秘密放回炸弹；其他人不知道位置。剩余摸牌结束。','defuse');s.turnsDue=1;finishTurn(s);}
  assertState(s);return s;
 }
 check(s.players[s.active].id===id,'还没轮到你');
 if(a.type==='draw'){
  check(a.discard===undefined,'手牌上限已取消，请刷新后直接摸牌');
  drawOne(s,id,false);
 }else{
  const combo=a.type==='pair'||a.type==='triple',cards=combo?a.cards:[a.card];check(Array.isArray(cards)&&cards.every(c=>typeof c==='string'),'请选择手中的牌');
  let kind=combo?a.type:type(a.card);check(combo||a.type==='play','未知行动');check(combo?cards.length===(a.type==='pair'?2:3)&&cards.every(c=>type(c)===type(cards[0]))&&type(cards[0])!=='explode':['skip','attack',...(cardTypes(s).includes('redirect')?['redirect']:[]),...(cardTypes(s).includes('bottom')?['bottom']:[]),'shuffle','future','favor',...(s.rules?.swap?['swap']:[]),...(s.rules?.seer?['seer']:[]),...(s.rules?.reverse?['reverse']:[])].includes(kind),'这些牌不能这样使用');
  if(['favor','pair','triple','swap','redirect'].includes(kind))check(a.target!==id&&player(s,a.target)?.alive,'请选择其他存活玩家');if(kind==='triple')check(cardTypes(s).includes(a.ask)&&a.ask!=='explode','请选择要索取的牌名');
  removeHand(s,id,cards);log(s,p.name+'打出'+(combo?(kind==='pair'?'同名对子':'同名三张'):TYPES[kind].name)+'。','play');recordPlay(s,id,cards,kind,kind==='attack'?s.players[nextIndex(s)].id:a.target??null);beginEffect(s,{kind,actor:id,...(a.target?{target:a.target}:{}),...(kind==='triple'?{ask:a.ask}:{}),...(kind==='pair'&&a.chooseCard===true?{chooseCard:true}:{})});
 }
 assertState(s);return s;
}
export function act(input,id,a,now=Date.now()){
 check(!input.rules?.cinematic||now>=(input.motionUntil??0),'请等待上一段动画结束');
 return choreographCat(input,actCore(input,id,a),id,a,now,type);
}
export function enableTimedGame(input,now=Date.now()){
 const s=clone(input);s.rules={...s.rules,cinematic:true};s.motionUntil??=now;s.tableMotions??=[];s.motionSeq??=0;if(!s.turnClock)catClock(s,now);return s;
}
export function advanceTimedGame(input,now=Date.now()){
 if(!input.rules?.cinematic||input.phase!=='playing')return{game:input,changed:false};
 let s=input,changed=false;if(!s.turnClock&&s.pending?.kind!=='reaction'){s=clone(s);catClock(s,now);changed=true;}
 for(let guard=0;guard<24&&s.phase==='playing'&&s.turnClock&&now>=s.turnClock.deadline;guard++){
  const id=s.turnClock.id,at=now,action=!s.pending?{type:'draw'}:s.pending.kind==='insert'?{type:'insert',position:'random'}:botAction(viewFor(s,id),id);
  s=act(s,id,action,at);log(s,player(s,id).name+'的15秒操作时间结束，已自动'+(!action||action.type==='draw'?'摸牌':'完成当前选择')+'。','timeout');changed=true;
 }
 return{game:s,changed};
}
export function viewFor(s,id){
 const p=player(s,id),q=s.pending,publicPending=q?.kind==='reaction'?{kind:q.kind,actor:q.actor,effect:clone(q.effect),nopeCount:q.nopeCount,lastResponder:q.lastResponder??null,serial:q.serial,canRespond:waiting(s).includes(id),skipped:q.passed.filter(seat=>seat!==reactionActor(q))}:q?{kind:q.kind,id:q.id,...(q.kind==='give'?{to:q.to}:{}),...(q.kind==='steal'?{target:q.target,count:player(s,q.target).hand.length}:{})}:null;
 return {version:s.version,presence:s.presence?{...s.presence,before:privateCatBefore(s.presence.before,id)}:null,rules:{swap:!!s.rules?.swap,seer:!!s.rules?.seer,reverse:!!s.rules?.reverse,cinematic:!!s.rules?.cinematic,deckProfile:s.rules?.deckProfile??LEGACY_DECK_PROFILE,...(s.rules?.initialPlayers?{initialPlayers:s.rules.initialPlayers}:{})},direction:s.direction??1,motionUntil:s.motionUntil??0,tableMotions:clone(s.tableMotions??[]),motionSeq:s.motionSeq??0,turnClock:clone(s.turnClock??null),publicPlays:clone(s.publicPlays??[]),phase:s.phase,active:s.active,first:s.first,turnsDue:s.turnsDue,attacked:s.attacked,turnCount:s.turnCount,eventSeq:s.eventSeq,winners:[...s.winners],deckCount:s.deck.length,bombsInDeck:s.deck.filter(c=>type(c)==='explode').length,discard:[...s.discard],pending:publicPending,log:clone(s.log),players:s.players.map(x=>({id:x.id,name:x.name,ai:x.ai,alive:x.alive,handCount:x.hand.length,...(x.id===id?{hand:[...x.hand]}:{})})),knowledge:p?clone(s.knowledge[id]):{top:[],bombIndex:null},privateEvent:p?clone(s.privateEvents[id]??null):null};
}
export function botAction(v,id){
 const p=player(v,id),q=v.pending,options=legalActions(v,id);check(options.length,'没有合法电脑行动');
 if(q?.kind==='reaction'){const adverse=q.effect.target===id||q.effect.kind==='attack'&&v.players[nextIndex(v)]?.id===id;return options.find(a=>a.type==='nope'&&adverse&&q.nopeCount%2===0)||options.find(a=>a.type==='pass');}
 if(q?.kind==='give'){const priority={defuse:100,nope:50,attack:30,redirect:30,skip:25,future:15,shuffle:12,favor:8};return options.reduce((a,b)=>(priority[type(b.card)]??0)<(priority[type(a.card)]??0)?b:a);}
 if(q?.kind==='steal')return options[0];
 if(q?.kind==='insert')return{type:'insert',position:v.turnsDue>1?Math.min(1,v.deckCount):0};
 const known=v.knowledge?.top?.[0],danger=type(known)==='explode'||!known&&v.bombsInDeck/Math.max(1,v.deckCount)>.27,hasDefuse=p.hand.some(c=>type(c)==='defuse');
 if(danger){for(const t of['attack','redirect','skip','shuffle']){const a=options.find(a=>a.type==='play'&&type(a.card)===t);if(a)return a;}}
 if(!known){const a=options.find(a=>a.type==='play'&&type(a.card)==='future'&&(danger||v.deckCount<15));if(a)return a;}
 if(!hasDefuse||v.deckCount<12){const combo=options.find(a=>a.type==='triple'&&type(a.cards[0])!=='defuse'&&a.ask==='defuse')||options.find(a=>a.type==='pair'&&['taco','melon','potato','rainbow','beard'].includes(type(a.cards[0])));if(combo)return combo;}
 if(p.hand.length>10){const a=options.find(a=>a.type==='play'&&type(a.card)==='favor');if(a)return a;}
 return {type:'draw'};
}
export function assertState(s){
 check(s?.version===VERSION&&Array.isArray(s.players)&&s.players.length>=2&&s.players.length<=5,'不是兼容的炸弹猫存档');check(['playing','finished'].includes(s.phase)&&Number.isInteger(s.active)&&s.active>=0&&s.active<s.players.length,'回合状态无效');check(Number.isInteger(s.turnsDue)&&s.turnsDue>=1&&typeof s.attacked==='boolean','抽牌债务无效');
 check(s.direction===undefined||s.direction===1||s.direction===-1,'行动方向无效');
 const expected=new Set(cardIdsFor(s)),count=expected.size,ids=[...s.deck,...s.discard,...s.unused,...s.players.flatMap(p=>p.hand),...(s.pending?.kind==='insert'?[s.pending.card]:[])];check(ids.length===count&&new Set(ids).size===count&&ids.every(c=>CARDS[c]&&expected.has(c))&&(s.rules?.swap||ids.every(c=>type(c)!=='swap'))&&(s.rules?.seer||ids.every(c=>type(c)!=='seer'))&&(s.rules?.reverse||ids.every(c=>type(c)!=='reverse')),`${count}张实体牌不守恒`);
 if(s.rules?.deckProfile===DECK_PROFILE){check(s.rules.initialPlayers===s.players.length,'初始人数设置失效');}
 s.players.forEach((p,i)=>{check(p.id==='p'+i&&typeof p.alive==='boolean'&&typeof p.ai==='boolean','席位无效');check(p.alive||p.hand.length===0,'出局玩家不能留手牌');check(!p.hand.some(c=>type(c)==='explode'),'炸弹不能藏在手牌');check(Array.isArray(s.knowledge[p.id]?.top)&&s.knowledge[p.id].top.every((c,i)=>s.deck[i]===c),'未来牌笔记失真');const k=s.knowledge[p.id].bombIndex;check(k===null||Number.isInteger(k)&&k>=0&&type(s.deck[k])==='explode','炸弹位置笔记失真');});
 if(s.phase==='playing'){check(s.players[s.active].alive&&alive(s).length>=2,'当前玩家已出局');check(s.deck.filter(c=>type(c)==='explode').length+(s.pending?.kind==='insert'?1:0)===alive(s).length-1,'剩余炸弹与存活人数不符');}
 else check(s.winners.length===1&&alive(s).length===1&&s.winners[0]===alive(s)[0].id,'胜者结算无效');
 if(s.pending){check(['reaction','give','insert','steal'].includes(s.pending.kind),'待选步骤无效');if(s.pending.kind!=='reaction')check(player(s,s.pending.id)?.alive,'待选玩家无效');if(s.pending.kind==='steal')check(player(s,s.pending.target)?.alive&&s.pending.order.length===player(s,s.pending.target).hand.length,'暗牌选择已失效');}
 return true;
}
