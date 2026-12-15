// Sichuan blood-battle (introductory table rules): 108 suited tiles, exchange three,
// declare a missing suit, no chi, pong/kong, self-draw and discard wins. No stakes.
export class MahjongError extends Error{}
const check=(ok,message)=>{if(!ok)throw new MahjongError(message);};
export const SUITS=['m','s','p'];
export const SUIT_NAMES={m:'万',s:'条',p:'筒'};
const sort=(a,b)=>SUITS.indexOf(a[0])-SUITS.indexOf(b[0])||Number(a[1])-Number(b[1]);
export const sortedTiles=tiles=>[...tiles].sort(sort);
const tally=tiles=>{const counts=new Map();for(const tile of tiles)counts.set(tile,(counts.get(tile)??0)+1);return counts;};
const tiles=()=>SUITS.flatMap(s=>Array.from({length:9},(_,n)=>Array(4).fill(s+(n+1))).flat());
const randomIndex=max=>crypto.getRandomValues(new Uint32Array(1))[0]%max;
const shuffle=items=>{const result=[...items];for(let i=result.length-1;i>0;i--){const j=randomIndex(i+1);[result[i],result[j]]=[result[j],result[i]];}return result;};
const player=(g,id)=>g.players.find(p=>p.id===id);
const log=(g,text)=>{g.log.push(text);if(g.log.length>120)g.log.shift();};
const active=g=>g.players.filter(p=>!p.won);
const nextAfter=(g,id)=>{const index=g.players.findIndex(p=>p.id===id);for(let offset=1;offset<=g.players.length;offset++){const next=(index+offset)%g.players.length;if(!g.players[next].won)return next;}return -1;};
const hasMissing=p=>p.hand.some(t=>t[0]===p.missing)||p.melds.some(m=>m.tile[0]===p.missing);
function groupsOf(counts,needed,tripletsOnly=false){
 const first=[...counts.keys()].sort(sort).find(tile=>(counts.get(tile)??0)>0);
 if(!first)return needed===0;
 if(needed<=0)return false;
 const n=counts.get(first);
 if(n>=3){counts.set(first,n-3);if(groupsOf(counts,needed-1,tripletsOnly)){counts.set(first,n);return true;}counts.set(first,n);}
 if(!tripletsOnly&&Number(first[1])<=7){const a=first[0]+(Number(first[1])+1),b=first[0]+(Number(first[1])+2);if((counts.get(a)??0)>0&&(counts.get(b)??0)>0){counts.set(first,n-1);counts.set(a,counts.get(a)-1);counts.set(b,counts.get(b)-1);if(groupsOf(counts,needed-1,false)){counts.set(first,n);counts.set(a,counts.get(a)+1);counts.set(b,counts.get(b)+1);return true;}counts.set(first,n);counts.set(a,counts.get(a)+1);counts.set(b,counts.get(b)+1);}}
 return false;
}
function standardWin(hand,meldCount,tripletsOnly=false){const counts=tally(hand);for(const [pair,n] of counts){if(n<2)continue;counts.set(pair,n-2);if(groupsOf(counts,4-meldCount,tripletsOnly)){counts.set(pair,n);return true;}counts.set(pair,n);}return false;}
export function winningPattern(p,extra=null){const hand=extra?[...p.hand,extra]:p.hand;
 if(!p.missing||hand.some(t=>t[0]===p.missing)||p.melds.some(m=>m.tile[0]===p.missing)||hand.length+3*p.melds.length!==14)return null;
 const sevenPairs=p.melds.length===0&&[...tally(hand).values()].every(n=>n===2||n===4)&&[...tally(hand).values()].reduce((sum,n)=>sum+n/2,0)===7;
 const standard=standardWin(hand,p.melds.length);
 if(!sevenPairs&&!standard)return null;
 const allTriplets=standard&&standardWin(hand,p.melds.length,true)&&p.melds.every(m=>['pong','kong'].includes(m.type));
 const suitSet=new Set([...hand,...p.melds.map(m=>m.tile)].map(t=>t[0]));
 const patterns=[sevenPairs?'七对':allTriplets?'碰碰胡':'平胡'];
 if(suitSet.size===1)patterns.push('清一色');
 const points=2*(sevenPairs?2:1)*(allTriplets?2:1)*(suitSet.size===1?2:1);
 return {patterns,points};
}
function finish(g,reason){g.phase='finished';g.ranking=g.players.map(p=>({id:p.id,name:p.name,score:p.score,won:p.won,patterns:p.winInfo?.patterns??[]})).sort((a,b)=>b.score-a.score||Number(b.won)-Number(a.won));log(g,`本局结束：${reason}`);}
function draw(g){if(g.wall.length===0){finish(g,'牌墙摸尽。');return;}const p=g.players[g.turn],tile=g.wall.pop();p.hand.push(tile);p.hand=sortedTiles(p.hand);g.phase='playing';g.lastDraw=tile;log(g,`${p.name} 摸牌。`);}
export function createSichuan(seats){check(seats.length===4,'四川血战需要四位玩家');check(new Set(seats.map(s=>s.id)).size===4,'玩家编号重复');const wall=shuffle(tiles()),players=seats.map(s=>({id:s.id,name:s.name,ai:!!s.ai,hand:[],melds:[],discards:[],missing:null,won:false,score:0,winInfo:null}));for(let i=0;i<13;i++)for(const p of players)p.hand.push(wall.pop());for(const p of players)p.hand=sortedTiles(p.hand);
 const g={kind:'sichuan-mahjong',phase:'exchange',players,wall,exchange:{},direction:1+randomIndex(3),turn:0,offers:[],offerIndex:0,lastDiscard:null,lastDraw:null,log:[],ranking:[]};log(g,'开局：先换三张同花色的牌，然后定缺。');return g;}
export function mahjongActor(g){if(g.phase==='exchange')return g.players.find(p=>!g.exchange[p.id])?.id??null;if(g.phase==='dingque')return g.players.find(p=>!p.missing)?.id??null;if(g.phase==='claim')return g.offers[g.offerIndex]?.id??null;if(g.phase==='playing')return g.players[g.turn]?.id??null;return null;}
function exchange(g,id,chosen){const p=player(g,id);check(Array.isArray(chosen)&&chosen.length===3&&chosen.every(t=>typeof t==='string'&&t[0]===chosen[0][0]),'请选择三张同花色的牌');const counts=tally(p.hand);for(const t of chosen){check((counts.get(t)??0)>0,'所选牌不在手中');counts.set(t,counts.get(t)-1);}g.exchange[id]=chosen;
 if(Object.keys(g.exchange).length===4){const outgoing=g.players.map(p=>g.exchange[p.id]);for(let i=0;i<4;i++){const hand=[...g.players[i].hand];for(const t of outgoing[i])hand.splice(hand.indexOf(t),1);g.players[i].hand=sortedTiles([...hand,...outgoing[(i+4-g.direction)%4]]);}g.phase='dingque';log(g,`换三张完成（${g.direction===1?'顺时针':g.direction===2?'对家':'逆时针'}），请依次选择缺门。`);}
}
function dingque(g,id,suit){check(SUITS.includes(suit),'请选择万、条或筒');player(g,id).missing=suit;if(g.players.every(p=>p.missing)){g.turn=0;draw(g);log(g,'定缺完成。缺门牌必须优先打出，不能吃牌。');}}
function discardChoices(p){const missing=p.hand.filter(t=>t[0]===p.missing);return missing.length?[...new Set(missing)]:[...new Set(p.hand)];}
export function mahjongOptions(g,id){if(mahjongActor(g)!==id)return [];
 if(g.phase==='exchange')return [{type:'exchange'}];
 if(g.phase==='dingque')return SUITS.map(suit=>({type:'missing',suit}));
 if(g.phase==='claim')return [...g.offers[g.offerIndex].options.map(type=>({type})),{type:'pass'}];
 const p=player(g,id),options=discardChoices(p).map(tile=>({type:'discard',tile}));
 if(winningPattern(p))options.unshift({type:'win'});
 if(!hasMissing(p))for(const [tile,n] of tally(p.hand))if(n===4)options.push({type:'kong',tile});
 return options;
}
function claimOffers(g,tile,from){const offers=[],index=g.players.findIndex(p=>p.id===from);for(let offset=1;offset<=3;offset++){const p=g.players[(index+offset)%4];if(p.won)continue;const options=[];if(winningPattern(p,tile))options.push('win');if(!hasMissing(p)&&tile[0]!==p.missing){const count=p.hand.filter(t=>t===tile).length;if(count>=3)options.push('kong');if(count>=2)options.push('pong');}if(options.length)offers.push({id:p.id,options});}
 offers.sort((a,b)=>Number(b.options.includes('win'))-Number(a.options.includes('win')));return offers;
}
function continueAfterDiscard(g){const offer=g.offers[g.offerIndex];if(offer){g.phase='claim';return;}const from=g.lastDiscard.from;g.offers=[];g.offerIndex=0;g.turn=nextAfter(g,from);if(g.turn<0){finish(g,'已有三家胡牌。');return;}draw(g);}
function win(g,id,from=null){const p=player(g,id),tile=from?g.lastDiscard.tile:null,pattern=winningPattern(p,tile);check(pattern,'当前不能胡牌');if(tile){p.hand=sortedTiles([...p.hand,tile]);const discards=player(g,from).discards;discards.splice(discards.lastIndexOf(tile),1);g.lastDiscard.claimed=true;}p.won=true;p.winInfo={...pattern,selfDraw:!from,from,tile:tile??g.lastDraw};const payers=from?[player(g,from)]:active(g);for(const payer of payers){payer.score-=pattern.points;p.score+=pattern.points;}
 log(g,`${p.name}${from?'接炮':'自摸'}胡牌：${pattern.patterns.join('＋')}，得${pattern.points*payers.length}分。`);g.offers=[];g.offerIndex=0;
 if(active(g).length<=1){finish(g,'已有三家胡牌。');return;}g.turn=nextAfter(g,from??id);draw(g);
}
function claim(g,id,type){const p=player(g,id),tile=g.lastDiscard.tile,from=g.lastDiscard.from;if(type==='win'){win(g,id,from);return;}const remove=type==='kong'?3:2;for(let i=0;i<remove;i++)p.hand.splice(p.hand.indexOf(tile),1);p.melds.push({type,tile,from});const discards=player(g,from).discards;discards.splice(discards.lastIndexOf(tile),1);g.lastDiscard.claimed=true;g.offers=[];g.offerIndex=0;g.turn=g.players.indexOf(p);log(g,`${p.name}${type==='kong'?'杠':'碰'}了${SUIT_NAMES[tile[0]]}${tile[1]}。`);if(type==='kong')draw(g);else g.phase='playing';}
export function applySichuan(state,id,action){const g=structuredClone(state);check(mahjongActor(g)===id,'还没有轮到你');const options=mahjongOptions(g,id);check(action&&options.some(o=>o.type===action.type&&(o.tile??null)===(action.tile??null)&&(o.suit??null)===(action.suit??null)),'当前不能执行此操作');
 if(g.phase==='exchange'){exchange(g,id,action.tiles);return g;}
 if(g.phase==='dingque'){dingque(g,id,action.suit);return g;}
 if(g.phase==='claim'){if(action.type==='pass'){g.offerIndex++;continueAfterDiscard(g);}else claim(g,id,action.type);return g;}
 const p=player(g,id);
 if(action.type==='win'){win(g,id);return g;}
 if(action.type==='kong'){for(let i=0;i<4;i++)p.hand.splice(p.hand.indexOf(action.tile),1);p.melds.push({type:'kong',tile:action.tile,from:id});log(g,`${p.name} 暗杠${SUIT_NAMES[action.tile[0]]}${action.tile[1]}。`);draw(g);return g;}
 p.hand.splice(p.hand.indexOf(action.tile),1);p.discards.push(action.tile);g.lastDiscard={tile:action.tile,from:id,claimed:false};g.lastDraw=null;log(g,`${p.name} 打出${SUIT_NAMES[action.tile[0]]}${action.tile[1]}。`);g.offers=claimOffers(g,action.tile,id);g.offerIndex=0;continueAfterDiscard(g);return g;
}
export function botMahjongAction(g,id){const p=player(g,id);
 if(g.phase==='exchange'){const counts=SUITS.map(suit=>({suit,n:p.hand.filter(t=>t[0]===suit).length})).filter(x=>x.n>=3).sort((a,b)=>a.n-b.n);return {type:'exchange',tiles:p.hand.filter(t=>t[0]===counts[0].suit).slice(0,3)};}
 if(g.phase==='dingque'){const suit=SUITS.map(suit=>({suit,n:p.hand.filter(t=>t[0]===suit).length})).sort((a,b)=>a.n-b.n)[0].suit;return {type:'missing',suit};}
 if(g.phase==='claim'){const options=mahjongOptions(g,id);if(options.some(o=>o.type==='win'))return {type:'win'};if(options.some(o=>o.type==='kong'))return {type:'kong'};if(options.some(o=>o.type==='pong')&&p.hand.filter(t=>t[0]===g.lastDiscard.tile[0]).length>=4)return {type:'pong'};return {type:'pass'};}
 const options=mahjongOptions(g,id);if(options.some(o=>o.type==='win'))return {type:'win'};if(options.some(o=>o.type==='kong'))return options.find(o=>o.type==='kong');
 const choices=options.filter(o=>o.type==='discard');const rank=t=>Number(t[1]),count=t=>p.hand.filter(x=>x===t).length,adj=t=>p.hand.filter(x=>x[0]===t[0]&&Math.abs(rank(x)-rank(t))<=2).length;
 choices.sort((a,b)=>{const x=a.tile,y=b.tile;return (y[0]===p.missing?100:0)-(x[0]===p.missing?100:0)||count(x)-count(y)||adj(x)-adj(y)||rank(x)-rank(y);});return choices[0];
}
export function runMahjongBots(state,humanId){let g=state,steps=0;while(g.phase!=='finished'&&mahjongActor(g)!==humanId&&steps++<250){const id=mahjongActor(g);check(id,'找不到下一位玩家');g=applySichuan(g,id,botMahjongAction(g,id));}check(steps<250,'电脑行动超过安全步数');return g;}
export function mahjongView(state,id){const g=structuredClone(state);for(const p of g.players)if(p.id!==id&&!p.won)p.hand=Array(p.hand.length).fill('?');delete g.wall;g.wallCount=state.wall.length;delete g.exchange;if(g.presentation){delete g.presentation.before;delete g.presentation.action;}return g;}
