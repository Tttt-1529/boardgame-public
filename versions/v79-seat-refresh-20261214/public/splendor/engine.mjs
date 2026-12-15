import {COLORS,LABELS,CARDS,NOBLES} from './data.mjs';
export {COLORS,LABELS,CARDS,NOBLES};
export const VERSION='1.0.0',TARGET=15,TOKEN_LIMIT=10,RESERVE_LIMIT=3;
export const ALL_COLORS=[...COLORS,'gold'];
const clone=x=>structuredClone(x),check=(ok,message)=>{if(!ok)throw Error(message);};
export const emptyTokens=()=>Object.fromEntries(ALL_COLORS.map(c=>[c,0]));
export const total=t=>ALL_COLORS.reduce((n,c)=>n+(t[c]||0),0);
export const player=(s,id)=>s.players.find(p=>p.id===id);
export const actorId=s=>s.phase==='playing'?(s.pending?.id||s.players[s.active].id):null;
export function bonuses(p){const out=Object.fromEntries(COLORS.map(c=>[c,0]));for(const id of p.cards)out[CARDS[id].color]++;return out;}
export function score(p){return p.cards.reduce((n,id)=>n+CARDS[id].points,0)+p.nobles.length*3;}
const addLog=(s,text)=>{s.log.push({turn:s.turnCount+1,round:s.round,text});if(s.log.length>200)s.log.shift();};
function random(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296;}
function shuffled(s,values){const ids=[...values];for(let i=ids.length-1;i>0;i--){const j=Math.floor(random(s)*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}return ids;}
export function createGame({players=2,name='你',seed=Date.now(),first=0}={}){
  const n=Number(players);check(Number.isInteger(n)&&n>=2&&n<=4,'基础版支持2–4人');
  first=Number(first);check(Number.isInteger(first)&&first>=0&&first<n,'先手席位无效');
  const tokenCount=({2:4,3:5,4:7})[n],s={version:VERSION,seed:Number(seed)>>>0,rng:Number(seed)>>>0,phase:'playing',active:first,first,turnCount:0,round:1,pending:null,finalRound:null,trigger:null,finishReason:'',winners:[],passes:0,bank:{...Object.fromEntries(COLORS.map(c=>[c,tokenCount])),gold:5},initialSupply:{...Object.fromEntries(COLORS.map(c=>[c,tokenCount])),gold:5},decks:{1:[],2:[],3:[]},market:{1:[],2:[],3:[]},nobles:[],unusedNobles:[],players:Array.from({length:n},(_,i)=>({id:'p'+i,name:i?['你','阿柚','青禾','小满'][i]:String(name||'你').slice(0,24),ai:i!==0,tokens:emptyTokens(),cards:[],reserved:[],nobles:[]})),log:[]};
  for(const tier of[1,2,3]){s.decks[tier]=shuffled(s,Object.keys(CARDS).filter(id=>CARDS[id].tier===tier));s.market[tier]=Array.from({length:4},()=>s.decks[tier].pop());}
  const nobles=shuffled(s,Object.keys(NOBLES));s.nobles=nobles.slice(0,n+1);s.unusedNobles=nobles.slice(n+1);addLog(s,s.players[first].name+'先手。每回合只选1个主行动，15分触发最后一轮。');assertState(s);return s;
}
export function netCost(p,card){const b=bonuses(p);return Object.fromEntries(COLORS.map(c=>[c,Math.max(0,card.cost[c]-b[c])]));}
export function payment(p,card){const need=netCost(p,card),pay=emptyTokens();for(const c of COLORS){pay[c]=Math.min(p.tokens[c],need[c]);pay.gold+=need[c]-pay[c];}return pay.gold<=p.tokens.gold?pay:null;}
export function canBuy(p,card){return !!payment(p,card);}
export function eligibleNobles(s,p){const b=bonuses(p);return s.nobles.filter(id=>COLORS.every(c=>b[c]>=NOBLES[id].need[c]));}
function combinations(values,n){const out=[];function walk(start,chosen){if(chosen.length===n){out.push(chosen);return;}for(let i=start;i<=values.length-(n-chosen.length);i++)walk(i+1,[...chosen,values[i]]);}walk(0,[]);return out;}
export function legalActions(s,id){
  if(actorId(s)!==id)return[];const p=player(s,id);
  if(s.pending?.kind==='return')return[{type:'return',count:s.pending.count}];
  if(s.pending?.kind==='noble')return s.pending.choices.map(noble=>({type:'noble',noble}));
  const out=[],available=COLORS.filter(c=>s.bank[c]>0),n=Math.min(3,available.length);
  if(n)for(const colors of combinations(available,n))out.push({type:'take',colors});
  for(const color of COLORS)if(s.bank[color]>=4)out.push({type:'double',color});
  for(const tier of[1,2,3]){
    for(const card of s.market[tier].filter(Boolean)){
      if(canBuy(p,CARDS[card]))out.push({type:'buy',card,pay:payment(p,CARDS[card])});
      if(p.reserved.length<RESERVE_LIMIT)out.push({type:'reserve',card});
    }
    if(p.reserved.length<RESERVE_LIMIT&&(s.decks?.[tier]?.length??s.deckCounts?.[tier])>0)out.push({type:'reserveBlind',tier});
  }
  for(const r of p.reserved)if(r.card&&canBuy(p,CARDS[r.card]))out.push({type:'buy',card:r.card,pay:payment(p,CARDS[r.card])});
  if(!out.length)out.push({type:'pass'});return out;
}
function finish(s,reason){s.phase='finished';s.finishReason=reason;s.pending=null;s.winners=[];if(reason==='target'){
  const best=Math.max(...s.players.map(score)),tied=s.players.filter(p=>score(p)===best),fewest=Math.min(...tied.map(p=>p.cards.length));s.winners=tied.filter(p=>p.cards.length===fewest).map(p=>p.id);
  addLog(s,'终局结算：'+s.winners.map(id=>player(s,id).name).join('、')+(s.winners.length>1?'共同获胜。':'获胜。'));
}else addLog(s,reason==='stalled'?'全桌均无合法主行动，安全流局，不按最高分判胜。':'达到安全回合上限，未判正式胜负。');}
function completeTurn(s){
  const p=s.players[s.active];if(score(p)>=TARGET&&s.finalRound===null){s.finalRound=s.round;s.trigger=p.id;addLog(s,p.name+'达到'+score(p)+'分，触发最后一轮；所有人完成相同回合数后结算。');}
  s.turnCount++;
  if(s.turnCount%s.players.length===0&&s.finalRound!==null)return finish(s,'target');
  if(s.passes>=s.players.length)return finish(s,'stalled');
  if(s.turnCount>=600)return finish(s,'safety');
  s.active=(s.active+1)%s.players.length;s.round=1+Math.floor(s.turnCount/s.players.length);
}
function awardNoble(s,id){const p=s.players[s.active],i=s.nobles.indexOf(id);check(i>=0,'贵族已离开');s.nobles.splice(i,1);p.nobles.push(id);addLog(s,p.name+'迎来'+NOBLES[id].name+'，获得3分。');s.pending=null;completeTurn(s);}
function checkNoble(s){const p=s.players[s.active],choices=eligibleNobles(s,p);if(choices.length===1)awardNoble(s,choices[0]);else if(choices.length>1)s.pending={kind:'noble',id:p.id,choices};else completeTurn(s);}
function afterAction(s){const p=s.players[s.active];if(total(p.tokens)>TOKEN_LIMIT)s.pending={kind:'return',id:p.id,count:total(p.tokens)-TOKEN_LIMIT};else checkNoble(s);}
function removeMarket(s,id){for(const tier of[1,2,3]){const i=s.market[tier].indexOf(id);if(i>=0){s.market[tier][i]=s.decks[tier].pop()||null;return true;}}return false;}
function validCounts(x){return x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(c=>ALL_COLORS.includes(c))&&ALL_COLORS.every(c=>Number.isSafeInteger(x[c]??0)&&(x[c]??0)>=0);}
export function act(input,id,a){
  assertState(input);check(actorId(input)===id,'请等待自己的回合或选择');check(a&&typeof a==='object','行动格式错误');const s=clone(input),p=player(s,id);
  if(s.pending?.kind==='return'){
    check(a.type==='return'&&validCounts(a.tokens),'请选择退回的宝石');const counts={...emptyTokens(),...a.tokens};check(total(counts)===s.pending.count,'必须恰好退回'+s.pending.count+'枚');check(ALL_COLORS.every(c=>counts[c]<=p.tokens[c]),'不能退回没有的宝石');for(const c of ALL_COLORS){p.tokens[c]-=counts[c];s.bank[c]+=counts[c];}addLog(s,p.name+'退回'+total(counts)+'枚，保留10枚。');s.pending=null;checkNoble(s);assertState(s);return s;
  }
  if(s.pending?.kind==='noble'){check(a.type==='noble'&&s.pending.choices.includes(a.noble),'请选择可拜访的贵族');awardNoble(s,a.noble);assertState(s);return s;}
  const options=legalActions(s,id);let chosen;
  if(a.type==='buy')chosen=options.find(x=>x.type==='buy'&&x.card===a.card);
  else if(a.type==='take')chosen=options.find(x=>x.type==='take'&&Array.isArray(a.colors)&&new Set(a.colors).size===a.colors.length&&JSON.stringify([...x.colors].sort())===JSON.stringify([...a.colors].sort()));
  else chosen=options.find(x=>x.type===a.type&&x.card===a.card&&x.color===a.color&&x.tier===a.tier);
  check(chosen,'当前不能执行这个行动');s.passes=a.type==='pass'?s.passes+1:0;
  if(a.type==='take'||a.type==='double'){
    const colors=a.type==='double'?[a.color,a.color]:chosen.colors;for(const c of colors){s.bank[c]--;p.tokens[c]++;}addLog(s,p.name+'拿取'+colors.map(c=>LABELS[c]).join('、')+'。');
  }else if(a.type==='reserve'||a.type==='reserveBlind'){
    const card=a.type==='reserve'?a.card:s.decks[a.tier].pop();check(card,'该层牌堆已空');if(a.type==='reserve')check(removeMarket(s,card),'明牌已不在桌上');p.reserved.push({card,hidden:a.type==='reserveBlind',tier:CARDS[card].tier});const gold=s.bank.gold>0;if(gold){s.bank.gold--;p.tokens.gold++;}
    addLog(s,p.name+(a.type==='reserveBlind'?'盲预留了第'+a.tier+'层1张牌（仅本人可见）':'预留了第'+CARDS[card].tier+'层'+LABELS[CARDS[card].color]+'牌 '+card)+(gold?'，拿取1枚黄金。':'；黄金已空，仍可预留。'));
  }else if(a.type==='buy'){
    const card=CARDS[a.card],pay=a.pay===undefined?chosen.pay:a.pay,need=netCost(p,card);check(validCounts(pay),'支付格式错误');const counts={...emptyTokens(),...pay};check(ALL_COLORS.every(c=>counts[c]<=p.tokens[c]),'宝石不足');check(COLORS.every(c=>counts[c]<=need[c])&&counts.gold===COLORS.reduce((n,c)=>n+need[c]-counts[c],0),'支付须恰好满足折扣后的费用');
    const reserved=p.reserved.findIndex(r=>r.card===a.card);if(reserved>=0)p.reserved.splice(reserved,1);else check(removeMarket(s,a.card),'不能购买别人的预留牌');for(const c of ALL_COLORS){p.tokens[c]-=counts[c];s.bank[c]+=counts[c];}p.cards.push(a.card);addLog(s,p.name+'购入'+a.card+'，永久增加1个'+LABELS[card.color]+'折扣'+(card.points?'，获得'+card.points+'分':'')+'。');
  }else addLog(s,p.name+'没有合法主行动，跳过本回合。');
  afterAction(s);assertState(s);return s;
}
export function viewFor(s,id){
  return {version:s.version,phase:s.phase,active:s.active,first:s.first,turnCount:s.turnCount,round:s.round,pending:clone(s.pending),finalRound:s.finalRound,trigger:s.trigger,finishReason:s.finishReason,winners:[...s.winners],bank:clone(s.bank),market:clone(s.market),deckCounts:Object.fromEntries([1,2,3].map(t=>[t,s.decks[t].length])),nobles:[...s.nobles],log:clone(s.log),players:s.players.map(p=>({id:p.id,name:p.name,ai:p.ai,tokens:clone(p.tokens),cards:[...p.cards],bonuses:bonuses(p),score:score(p),nobles:[...p.nobles],reserved:p.reserved.map(r=>({tier:r.tier,hidden:r.hidden,...(p.id===id||!r.hidden?{card:r.card}:{})}))}))};
}
export function assertState(s){
  check(s?.version===VERSION&&Array.isArray(s.players)&&s.players.length>=2&&s.players.length<=4,'不是兼容的璀璨宝石存档');check(['playing','finished'].includes(s.phase)&&Number.isInteger(s.active)&&s.active>=0&&s.active<s.players.length,'回合状态无效');check(Number.isSafeInteger(s.turnCount)&&s.turnCount>=0&&s.round===1+Math.floor(Math.max(0,s.phase==='finished'?s.turnCount-1:s.turnCount)/s.players.length),'轮数无效');check(Number.isInteger(s.first)&&s.first>=0&&s.first<s.players.length&&s.active===(s.first+(s.phase==='finished'?s.turnCount-1:s.turnCount))%s.players.length,'顺位无效');
  const cards=[],nobles=[...s.nobles,...s.unusedNobles],n=s.players.length,expected=({2:4,3:5,4:7})[n];check(validCounts(s.bank),'供应池无效');for(const c of ALL_COLORS)check(s.initialSupply[c]===(c==='gold'?5:expected),'宝石总量无效');
  for(const tier of[1,2,3]){check(Array.isArray(s.decks[tier])&&s.market[tier].length===4,'牌层无效');for(const id of[...s.decks[tier],...s.market[tier].filter(Boolean)])check(CARDS[id]?.tier===tier,'发展牌层级不符');cards.push(...s.decks[tier],...s.market[tier].filter(Boolean));}
  check(new Set(s.players.map(p=>p.id)).size===n,'玩家身份重复');
  s.players.forEach(p=>{check(Array.from({length:n},(_,i)=>'p'+i).includes(p.id)&&validCounts(p.tokens)&&typeof p.ai==='boolean'&&p.reserved.length<=RESERVE_LIMIT,'玩家状态无效');check(total(p.tokens)<=TOKEN_LIMIT||(s.pending?.kind==='return'&&s.pending.id===p.id),'超限宝石须等待退回');for(const r of p.reserved)check(CARDS[r.card]?.tier===r.tier&&typeof r.hidden==='boolean','预留状态无效');cards.push(...p.cards,...p.reserved.map(r=>r.card));nobles.push(...p.nobles);});
  check(cards.length===90&&new Set(cards).size===90&&cards.every(id=>CARDS[id]),'发展牌不守恒');check(nobles.length===10&&new Set(nobles).size===10&&nobles.every(id=>NOBLES[id]),'贵族不守恒');for(const c of ALL_COLORS)check(s.bank[c]+s.players.reduce((sum,p)=>sum+p.tokens[c],0)===s.initialSupply[c],'宝石不守恒');
  if(s.pending){check(s.phase==='playing'&&s.pending.id===s.players[s.active].id,'选择者无效');check(['noble','return'].includes(s.pending.kind),'待选状态无效');if(s.pending.kind==='return')check(s.pending.count===total(s.players[s.active].tokens)-10&&s.pending.count>0,'退回数量无效');else check(s.pending.choices.length>1&&s.pending.choices.every(id=>eligibleNobles(s,s.players[s.active]).includes(id)),'贵族选择无效');}
  if(s.phase==='finished'){check(['target','stalled','safety'].includes(s.finishReason),'结束原因无效');if(s.finishReason==='target'){check(s.finalRound!==null&&s.turnCount%n===0&&s.players.some(p=>score(p)>=TARGET),'终局须补齐本轮');const best=Math.max(...s.players.map(score)),min=Math.min(...s.players.filter(p=>score(p)===best).map(p=>p.cards.length)),w=s.players.filter(p=>score(p)===best&&p.cards.length===min).map(p=>p.id);check(JSON.stringify(w)===JSON.stringify(s.winners),'平分结算无效');}else check(s.winners.length===0,'安全结束不是正式获胜');}
  return true;
}
export function botAction(v,id){
  const p=player(v,id),options=legalActions(v,id);check(options.length,'没有电脑行动');
  function desire(card){const need=netCost(p,card),missing=COLORS.reduce((n,c)=>n+Math.max(0,need[c]-p.tokens[c]),0);const b=bonuses(p),noble=Math.max(0,...v.nobles.map(n=>{const need=NOBLES[n].need;return need[card.color]>b[card.color]?2/(1+COLORS.reduce((sum,c)=>sum+Math.max(0,need[c]-b[c]),0)):0;}));return card.points*2.7+4/(1+COLORS.reduce((n,c)=>n+need[c],0))+noble+Math.max(0,3-b[card.color])*.7-missing*.7;}
  if(v.pending?.kind==='return'){
    const keep={...p.tokens},tokens=emptyTokens(),targets=[...p.reserved.map(r=>r.card),...Object.values(v.market).flat()].filter(Boolean).map(id=>CARDS[id]).sort((a,b)=>desire(b)-desire(a)).slice(0,2),needs=Object.fromEntries(COLORS.map(c=>[c,Math.max(0,...targets.map(card=>netCost(p,card)[c]))]));
    for(let i=0;i<v.pending.count;i++){const color=[...ALL_COLORS].filter(c=>keep[c]>0).sort((a,b)=>(a==='gold'?100:needs[a]-keep[a])-(b==='gold'?100:needs[b]-keep[b]))[0];tokens[color]++;keep[color]--;}return{type:'return',tokens};
  }
  if(v.pending?.kind==='noble')return options[0];
  const buy=options.filter(a=>a.type==='buy');if(buy.length)return buy.reduce((a,b)=>desire(CARDS[b.card])+(score(p)+CARDS[b.card].points>=15?100:0)>desire(CARDS[a.card])+(score(p)+CARDS[a.card].points>=15?100:0)?b:a);
  const targets=[...p.reserved.map(r=>r.card),...Object.values(v.market).flat()].filter(Boolean).map(id=>CARDS[id]).sort((a,b)=>desire(b)-desire(a));
  const target=targets[0],need=target?netCost(p,target):Object.fromEntries(COLORS.map(c=>[c,1]));
  function value(a){if(a.type==='take'||a.type==='double'){const cs=a.type==='take'?a.colors:[a.color,a.color],gained=emptyTokens();for(const c of cs)gained[c]++;return COLORS.reduce((n,c)=>n+Math.min(gained[c],Math.max(0,need[c]-p.tokens[c]))*4,0)+cs.length*.3-Math.max(0,total(p.tokens)+cs.length-10)*2;}
    if(a.type==='reserve'){const card=CARDS[a.card],cost=netCost(p,card),gap=COLORS.reduce((n,c)=>n+Math.max(0,cost[c]-p.tokens[c]),0);return (v.bank.gold>0?4:0)+card.points*.2+(gap<=p.tokens.gold+1?5:0)-p.reserved.length*2;}
    return -100;}
  return options.reduce((a,b)=>value(b)>value(a)?b:a);
}
