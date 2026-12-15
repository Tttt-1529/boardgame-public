// Original, play-chip-only Texas Hold'em implementation. No deposits, prizes or payouts.
import {publicHoldemScene} from './presence.mjs';
import {uncalledRefund,holdemSettlement,settlementText} from './settlement.mjs';
import {tableOptions,buyInAmount,tableEvent,resetActionClock} from './table-options.mjs';
export class HoldemError extends Error{}
const need=(ok,message)=>{if(!ok)throw new HoldemError(message);};
const R='23456789TJQKA',S='♠♥♦♣';
const deck=()=>[...S].flatMap(s=>[...R].map(r=>r+s));
const player=(g,id)=>g.players.find(p=>p.id===id);
const log=(g,text)=>{g.log.push({hand:g.hand,text});if(g.log.length>250)g.log.shift();};
const rank=c=>R.indexOf(c[0])+2;
const compare=(a,b)=>{for(let i=0;i<Math.max(a.length,b.length);i++){const d=(a[i]??0)-(b[i]??0);if(d)return d;}return 0;};
export function scoreFive(cards){need(cards.length===5,'需要五张牌');const ranks=cards.map(rank).sort((a,b)=>b-a),counts=new Map();for(const n of ranks)counts.set(n,(counts.get(n)??0)+1);const groups=[...counts].sort((a,b)=>b[1]-a[1]||b[0]-a[0]),flush=cards.every(c=>c[1]===cards[0][1]),unique=[...new Set(ranks)],straight=unique.length===5?(unique[0]-unique[4]===4?unique[0]:unique.join(',')==='14,5,4,3,2'?5:0):0;
 if(flush&&straight)return [8,straight];if(groups[0][1]===4)return [7,groups[0][0],groups[1][0]];if(groups[0][1]===3&&groups[1][1]===2)return [6,groups[0][0],groups[1][0]];if(flush)return [5,...ranks];if(straight)return [4,straight];if(groups[0][1]===3)return [3,groups[0][0],...groups.slice(1).map(x=>x[0]).sort((a,b)=>b-a)];if(groups[0][1]===2&&groups[1][1]===2)return [2,Math.max(groups[0][0],groups[1][0]),Math.min(groups[0][0],groups[1][0]),groups[2][0]];if(groups[0][1]===2)return [1,groups[0][0],...groups.slice(1).map(x=>x[0]).sort((a,b)=>b-a)];return [0,...ranks];}
export function bestFive(cards){need(cards.length===7,'需要七张牌');let best=null;for(let a=0;a<3;a++)for(let b=a+1;b<4;b++)for(let c=b+1;c<5;c++)for(let d=c+1;d<6;d++)for(let e=d+1;e<7;e++){const hand=[cards[a],cards[b],cards[c],cards[d],cards[e]],score=scoreFive(hand);if(!best||compare(score,best.score)>0)best={cards:hand,score};}return best;}
export function bestSeven(cards){return bestFive(cards).score;}
const next=(g,after,predicate)=>{for(let i=1;i<=g.players.length;i++){const at=(after+i)%g.players.length;if(predicate(g.players[at]))return at;}return -1;};
const inHand=p=>p.hole?.length===2&&!p.folded;
const canAct=p=>inHand(p)&&p.stack>0;
function pay(p,n){const amount=Math.min(p.stack,n);p.stack-=amount;p.streetBet+=amount;p.contribution+=amount;return amount;}
function shuffle(cards){for(let i=cards.length-1;i>0;i--){const j=crypto.getRandomValues(new Uint32Array(1))[0]%(i+1);[cards[i],cards[j]]=[cards[j],cards[i]];}return cards;}
export function createHoldem(seats,options={},now=Date.now()){need(seats.length>=2&&seats.length<=8,'需要 2–8 位玩家');const settings=tableOptions(options);const g={kind:'holdem',tableOptions:settings,phase:'between',hand:0,button:-1,smallBlind:settings.smallBlind,bigBlind:settings.bigBlind,players:seats.map(s=>({id:s.id,name:s.name,ai:s.ai??null,stack:buyInAmount(s.buyIn??1000),totalBuyIn:buyInAmount(s.buyIn??1000),pendingBuyIn:0,timeCards:settings.timeCards,hole:[],folded:false,streetBet:0,contribution:0})),deck:[],board:[],turn:null,currentBet:0,minRaise:settings.bigBlind,acted:[],raiseLocked:[],log:[],lastWinners:[],lastRefunds:[],lastShowdown:false,tableEvents:[],animationSeq:0};return startHand(g,now);}
export function startHand(state,now=Date.now()){const g=structuredClone(state);need(['between','finished'].includes(g.phase)||g.hand===0,'本手尚未结束');for(const p of g.players){p.stack+=p.pendingBuyIn??0;p.pendingBuyIn=0;}const alive=g.players.filter(p=>p.stack>0);need(alive.length>=2,'至少两位玩家有筹码才能发下一手');g.hand++;g.button=next(g,g.button,p=>p.stack>0);g.deck=shuffle(deck());g.board=[];g.burned=[];g.nextHandAt=null;g.phase='preflop';g.acted=[];g.raiseLocked=[];g.minRaise=g.bigBlind;g.lastWinners=[];g.lastRefunds=[];
 for(const p of g.players){p.hole=p.stack>0?[g.deck.pop(),g.deck.pop()]:[];p.folded=p.stack<=0;p.streetBet=0;p.contribution=0;}
 const opening=publicHoldemScene(g);const sb=alive.length===2?g.button:next(g,g.button,p=>p.stack>0),bb=next(g,sb,p=>p.stack>0);pay(g.players[sb],g.smallBlind);pay(g.players[bb],g.bigBlind);g.currentBet=g.bigBlind;g.turn=next(g,bb,canAct);g.lastShowdown=false;log(g,`第 ${g.hand} 手开始；${g.players[sb].name} 下小盲，${g.players[bb].name} 下大盲。`);tableEvent(g,'deal',{players:Array.from({length:g.players.length},(_,i)=>g.players[(g.button+1+i)%g.players.length]).filter(p=>p.hole.length).map(p=>p.id),blinds:[sb,bb].map(i=>({id:g.players[i].id,amount:g.players[i].contribution})),before:opening,after:publicHoldemScene(g)},now);if(g.turn<0)advance(g,now);resetActionClock(g,now);return g;}
function award(g,now){const beforeScene=publicHoldemScene(g);g.lastShowdown=g.phase==='showdown';if(g.lastShowdown)tableEvent(g,'showdown',{before:beforeScene,after:publicHoldemScene(g)},now);g.lastRefunds=uncalledRefund(g.players);for(const refund of g.lastRefunds)player(g,refund.id).stack+=refund.amount;const levels=[...new Set(g.players.map(p=>p.contribution).filter(Boolean))].sort((a,b)=>a-b);let prior=0;const awards=Object.fromEntries(g.players.map(p=>[p.id,0]));for(const level of levels){const contributed=g.players.filter(p=>p.contribution>=level),pot=(level-prior)*contributed.length,eligible=contributed.filter(inHand);prior=level;if(contributed.length===1||!eligible.length)continue;let winners;if(eligible.length===1)winners=eligible;else{const scores=eligible.map(p=>({p,score:bestSeven([...p.hole,...g.board])})),top=scores.reduce((best,x)=>compare(x.score,best)>0?x.score:best,scores[0].score);winners=scores.filter(x=>compare(x.score,top)===0).map(x=>x.p);}const share=Math.floor(pot/winners.length);for(const p of winners){p.stack+=share;awards[p.id]+=share;}let extra=pot%winners.length;for(let i=1;extra&&i<=g.players.length;i++){const p=g.players[(g.button+i)%g.players.length];if(winners.includes(p)){p.stack++;awards[p.id]++;extra--;}}}
 g.lastWinners=Object.entries(awards).filter(([,n])=>n>0).map(([id,amount])=>({id,amount}));tableEvent(g,'winner',{before:beforeScene,after:beforeScene,winners:g.lastWinners.map(w=>w.id)},now);g.phase=g.players.filter(p=>p.stack>0).length<2?'finished':'between';g.turn=null;g.actionClock=null;log(g,settlementText(g));tableEvent(g,'settle',{before:beforeScene,after:publicHoldemScene(g),payouts:[...g.lastWinners,...g.lastRefunds]},now);g.nextHandAt=g.players.filter(p=>p.stack+(p.pendingBuyIn??0)>0).length>=2?Math.max(now,g.motionUntil??0)+10000:null;}
function dealStreet(g,now){
 const beforeBurn=publicHoldemScene(g);(g.burned??=[]).push(g.deck.pop());
 tableEvent(g,'burn',{before:beforeBurn,after:publicHoldemScene(g)},now);
 const beforeScene=publicHoldemScene(g),prior=g.board.length;
 g.phase=prior===0?'flop':prior===3?'turn':'river';for(let i=0;i<(prior===0?3:1);i++)g.board.push(g.deck.pop());
 for(const p of g.players)p.streetBet=0;g.currentBet=0;g.minRaise=g.bigBlind;g.acted=[];g.raiseLocked=[];g.turn=next(g,g.button,canAct);
 tableEvent(g,'board',{from:prior,count:g.board.length,before:beforeScene,after:publicHoldemScene(g)},now);log(g,`${g.phase==='flop'?'翻牌':g.phase==='turn'?'转牌':'河牌'}发出。`);
}
function advance(g,now){if(g.players.filter(inHand).length===1){award(g,now);return;}const active=g.players.filter(canAct);if(active.length<=1){while(g.board.length<5)dealStreet(g,now);g.phase='showdown';award(g,now);return;}
 if(g.phase==='river'){g.phase='showdown';award(g,now);return;}dealStreet(g,now);}
export function applyHoldem(state,id,action,now=Date.now()){const g=structuredClone(state),p=player(g,id),index=g.players.indexOf(p);need(!g.tableOptions?.cinematic||now>=(g.motionUntil??0),'请等待上一段动画结束');need(p&&g.turn===index,'还没有轮到你');need(action&&typeof action.type==='string','操作无效');const beforeScene=publicHoldemScene(g),beforeStack=p.stack,toCall=Math.max(0,g.currentBet-p.streetBet);let fullRaise=false,shortRaise=false;
 if(action.type==='fold'){p.folded=true;log(g,`${p.name} 弃牌。`);}else if(action.type==='check'){need(toCall===0,'需要跟注或弃牌');log(g,`${p.name} 过牌。`);}else if(action.type==='call'){need(toCall>0,'当前无需跟注');const amount=pay(p,toCall);log(g,`${p.name} 跟注 ${amount}${amount<toCall?'（全下）':''}。`);}else if(action.type==='raise'){const to=action.to,maximum=p.streetBet+p.stack;need(Number.isSafeInteger(to)&&to>g.currentBet&&to<=maximum,'加注金额无效');need(!g.raiseLocked.includes(id),'未达到完整加注额，不能再次加注');const delta=to-g.currentBet;need(delta>=g.minRaise||to===maximum,'低于最小加注额');pay(p,to-p.streetBet);g.currentBet=to;if(delta>=g.minRaise){g.minRaise=delta;fullRaise=true;}else shortRaise=true;log(g,`${p.name} 加注至 ${to}${shortRaise?'（短额全下）':''}。`);}else throw new HoldemError('请选择过牌、跟注、加注或弃牌');
 tableEvent(g,p.stack===0&&beforeStack>0&&action.type!=='fold'?'allin':action.type==='raise'?'bet':action.type,{actor:id,amount:beforeStack-p.stack,before:beforeScene,after:publicHoldemScene(g)},now);
 if(fullRaise){g.acted=[id];g.raiseLocked=[];}else{if(shortRaise)g.raiseLocked=[...new Set([...g.raiseLocked,...g.acted])];g.acted.push(id);}if(g.players.filter(inHand).length===1){award(g,now);return g;}
 const pending=g.players.some(o=>canAct(o)&&(!g.acted.includes(o.id)||o.streetBet<g.currentBet));if(!pending)advance(g,now);else g.turn=next(g,index,canAct);resetActionClock(g,now);return g;}
export function rebuyHoldem(state,id,amount){const g=structuredClone(state),p=player(g,id);need(p,'没有此席位');amount=buyInAmount(amount);need((p.totalBuyIn??1000)+amount<=100000000,'累计带入过大');p.totalBuyIn=(p.totalBuyIn??1000)+amount;if(['between','finished'].includes(g.phase))p.stack+=amount;else p.pendingBuyIn=(p.pendingBuyIn??0)+amount;log(g,`${p.name} 补入 ${amount} 虚拟筹码${['between','finished'].includes(g.phase)?'':'（下一手到账，不改变本手下注）'}。`);return g;}
export function advanceHoldemTime(state,now=Date.now()){
 let g=structuredClone(state),changed=false;
 if(g.tableOptions&&g.tableOptions.cinematic===undefined){g.tableOptions.cinematic=true;g.motionUntil=now;return{game:g,changed:true};}
 if(!g.tableOptions){g.tableOptions=tableOptions({smallBlind:g.smallBlind,bigBlind:g.bigBlind,cinematic:true});for(const p of g.players){p.totalBuyIn??=1000;p.pendingBuyIn??=0;p.timeCards??=g.tableOptions.timeCards;}resetActionClock(g,now);return{game:g,changed:true};}
 if(['between','finished'].includes(g.phase)){
  const eligible=g.players.filter(p=>p.stack+(p.pendingBuyIn??0)>0).length>=2;
  if(!eligible){if(g.nextHandAt!=null){g.nextHandAt=null;changed=true;}return{game:g,changed};}
  if(g.nextHandAt==null){g.nextHandAt=Math.max(now,g.motionUntil??0)+10000;return{game:g,changed:true};}
  if(now>=g.nextHandAt)return{game:startHand(g,now),changed:true};
  return{game:g,changed};
 }
 for(let guard=0;guard<200&&g.actionClock&&now>=g.actionClock.deadline;guard++){
  const p=g.players[g.turn],at=g.actionClock.deadline;if(!p||p.id!==g.actionClock.playerId)break;
  if(p.timeCards>0){p.timeCards--;g.actionClock={...g.actionClock,startedAt:at,deadline:at+g.tableOptions.timeCardSeconds*1000,duration:g.tableOptions.timeCardSeconds*1000};tableEvent(g,'timebank',{actor:p.id,remaining:p.timeCards},at);log(g,`${p.name} 自动使用时间牌，延时 ${g.tableOptions.timeCardSeconds} 秒（剩余 ${p.timeCards} 张）。`);}
  else{const action={type:g.currentBet>p.streetBet?'fold':'check'};g=applyHoldem(g,p.id,action,at);log(g,`${p.name} 思考时间耗尽，自动${action.type==='check'?'过牌':'弃牌'}。`);}changed=true;
 }
 return{game:g,changed};
}
export function holdemView(g,id){const v=structuredClone(g);v.viewerId=id;v.burnCount=v.burned?.length??0;delete v.deck;delete v.burned;if(['between','finished'].includes(v.phase)){const {winners,refunds}=holdemSettlement(v);v.lastWinners=winners;v.lastRefunds=refunds;const endLog=[...v.log].reverse().find(row=>row.hand===v.hand&&row.text.startsWith('本手结算：'));if(endLog)endLog.text=settlementText(v);}for(const p of v.players){p.holeCount=p.hole.length;if(p.id!==id&&(!v.lastShowdown||!['between','finished'].includes(v.phase)||p.folded))p.hole=[];}return v;}
