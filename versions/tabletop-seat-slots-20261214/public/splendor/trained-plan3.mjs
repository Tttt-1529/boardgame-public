import * as G from './engine.mjs';import {candidateAction as greedy,PROFILES as GREEDY}from'./trained-base3.mjs';
export const PROFILES=Object.freeze([{id:'belief-one',samples:1,cycles:1,engine:2.4},{id:'belief-two',samples:2,cycles:1,engine:2.4},{id:'belief-engine',samples:1,cycles:2,engine:3.2},{id:'belief-race',samples:2,cycles:2,engine:1.8}].map(Object.freeze));
function randomFrom(v,sample){let z=2166136261;for(const c of JSON.stringify(v))z=Math.imul(z^c.charCodeAt(0),16777619);z^=Math.imul(sample+1,0x9e3779b9);return()=>{z^=z<<13;z^=z>>>17;z^=z<<5;return(z>>>0)/4294967296;};}
export function samplePublicBelief(v,id,sample=0){
 for(const key of ['decks','rng','seed','entropy'])if(Object.hasOwn(v,key))throw Error('Only filtered observation enters beliefs');
 const rnd=randomFrom(v,sample),s=G.createGame({players:v.players.length,seed:1,first:v.first}),known=new Set([...Object.values(v.market).flat().filter(Boolean),...v.players.flatMap(p=>[...p.cards,...p.reserved.map(r=>r.card).filter(Boolean)])]),pool={1:[],2:[],3:[]};
 for(const card of Object.values(G.CARDS))if(!known.has(card.id))pool[card.tier].push(card.id);
 for(const tier of [1,2,3]){for(let i=pool[tier].length-1;i>0;i--){const k=Math.floor(rnd()*(i+1));[pool[tier][i],pool[tier][k]]=[pool[tier][k],pool[tier][i]];}}
 Object.assign(s,structuredClone(v));s.players=s.players.map(p=>({...p,reserved:p.reserved.map(r=>({...r,card:r.card??pool[r.tier].pop()}))}));s.decks=pool;s.passes=0;s.rng=1;s.seed=1;s.unusedNobles=Object.keys(G.NOBLES).filter(n=>!s.nobles.includes(n)&&!s.players.some(p=>p.nobles.includes(n)));
 for(const tier of [1,2,3])if(s.decks[tier].length!==v.deckCounts[tier])throw Error('Belief deck mass mismatch');G.assertState(s);
 // Hypothetical hidden cards must preserve the exact acting-player observation.
 if(JSON.stringify(G.viewFor(s,id))!==JSON.stringify(v))throw Error('Belief changed actor information');return s;
}
const finishTurn=(state,id,first)=>{let s=G.act(state,id,first),guard=0;while(s.phase==='playing'&&G.actorId(s)===id&&s.pending&&guard++<4)s=G.act(s,id,greedy(G.viewFor(s,id),id,GREEDY[0]));return s;};
function utility(s,id,w){const p=G.player(s,id);if(s.phase==='finished')return s.winners.includes(id)?10000/s.winners.length:-10000;const opponents=s.players.filter(q=>q.id!==id),score=G.score(p),bonus=G.bonuses(p),engine=G.COLORS.reduce((n,c)=>n+Math.min(4,bonus[c]),0),noble=Math.max(0,...s.nobles.map(n=>{const need=G.NOBLES[n].need;return G.COLORS.reduce((n,c)=>n+Math.min(need[c],bonus[c]),0)/G.COLORS.reduce((n,c)=>n+need[c],0);}));return score*14-Math.max(...opponents.map(G.score))*10+engine*w.engine+noble*3+G.total(p.tokens)*.2+p.tokens.gold*.4;}
function staticValue(v,id,a){const p=G.player(v,id);if(a.type==='buy'){const c=G.CARDS[a.card];return 50+c.points*10+1/(1+G.total(a.pay));}if(a.type==='reserve'){const c=G.CARDS[a.card],urgent=v.players.some(q=>q.id!==id&&G.canBuy(q,c)&&G.score(q)+c.points>=15);return urgent?100:Math.max(0,c.points)-5;}if(a.type==='take')return .5;if(a.type==='double')return .4;return-100;}
export function candidateAction(v,id,w=PROFILES[0]){
 for(const key of ['decks','rng','seed','entropy'])if(Object.hasOwn(v,key))throw Error('Only filtered observation enters candidate');
 if(v.pending)return greedy(v,id,GREEDY[0]);
 const base=greedy(v,id,GREEDY[0]),options=G.legalActions(v,id),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),short=[base,...options.filter(a=>!same(a,base)).sort((a,b)=>staticValue(v,id,b)-staticValue(v,id,a)).slice(0,11)];
 const samples=Array.from({length:w.samples},(_,i)=>samplePublicBelief(v,id,i));let best=base,bestValue=-Infinity;
 for(const action of short){let sum=0;for(const sample of samples){let s=finishTurn(sample,id,action);for(let cycle=0;cycle<w.cycles&&s.phase==='playing';cycle++){let turns=0;do{const actor=G.actorId(s);s=finishTurn(s,actor,actor===id?greedy(G.viewFor(s,actor),actor,GREEDY[0]):G.botAction(G.viewFor(s,actor),actor));turns++;}while(s.phase==='playing'&&turns<s.players.length);}sum+=utility(s,id,w);}const value=sum/samples.length;if(value>bestValue+1e-12){best=action;bestValue=value;}}
 return best;
}
