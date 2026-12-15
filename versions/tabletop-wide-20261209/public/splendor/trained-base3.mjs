import * as G from './engine.mjs';
export const PROFILES=Object.freeze([
 {id:'goal-tempo',point:2.7,engine:.7,noble:1,missing:.7,race:10},
 {id:'mature-engine',point:2.4,engine:1,noble:2,missing:.8,race:10},
 {id:'public-race',point:3.5,engine:.6,noble:1.5,missing:.6,race:18},
 {id:'noble-path',point:2.7,engine:.8,noble:4,missing:.7,race:12}
].map(Object.freeze));
const cards=(v,p)=>[...p.reserved.map(r=>r.card),...Object.values(v.market).flat()].filter(Boolean).map(id=>G.CARDS[id]);
function metric(v,p,card,w){const need=G.netCost(p,card),bonus=G.bonuses(p),missing=G.COLORS.reduce((s,c)=>s+Math.max(0,need[c]-p.tokens[c]),0),noble=Math.max(0,...v.nobles.map(id=>{const n=G.NOBLES[id].need,dist=G.COLORS.reduce((s,c)=>s+Math.max(0,n[c]-bonus[c]),0);return n[card.color]>bonus[card.color]?2/(1+dist):0;}));
 const cost=G.COLORS.reduce((s,c)=>s+need[c],0),nobleNow=v.nobles.some(id=>G.COLORS.every(c=>bonus[c]+(c===card.color?1:0)>=G.NOBLES[id].need[c]));
 return{need,missing,nobleNow,value:card.points*w.point+4/(1+cost)+Math.max(0,3-bonus[card.color])*w.engine+noble*w.noble-missing*w.missing};}
export function candidateAction(v,id,w=PROFILES[0]){
 for(const k of ['decks','rng','seed','entropy'])if(Object.hasOwn(v,k))throw Error('Filtered observation required');
 const p=G.player(v,id),options=G.legalActions(v,id);if(!options.length)throw Error('Legal public action required');
 const goals=cards(v,p).sort((a,b)=>metric(v,p,b,w).value-metric(v,p,a,w).value||a.id.localeCompare(b.id));
 if(v.pending?.kind==='noble')return options[0];
 if(v.pending?.kind==='return'){const keep={...p.tokens},tokens=G.emptyTokens(),needs=Object.fromEntries(G.COLORS.map(c=>[c,Math.max(0,...goals.slice(0,2).map(card=>G.netCost(p,card)[c]))]));
  for(let i=0;i<v.pending.count;i++){const c=G.ALL_COLORS.filter(c=>keep[c]>0).sort((a,b)=>(a==='gold'?1e6:needs[a]-keep[a])-(b==='gold'?1e6:needs[b]-keep[b]))[0];keep[c]--;tokens[c]++;}return{type:'return',tokens};}
 // DEV1 showed that max-plan-delta comparisons skipped affordable purchases
 // and spent too many turns collecting. Buy-first is an explicit invariant.
 const buy=options.filter(a=>a.type==='buy');
 if(buy.length){const value=a=>{const c=G.CARDS[a.card],m=metric(v,p,c,w),points=c.points+(m.nobleNow?3:0);return m.value+(m.nobleNow?4:0)+(G.score(p)+points>=15?1000+points*10:0)+(v.finalRound!==null?points*100:0);};return buy.reduce((a,b)=>value(b)>value(a)?b:a);}
 const target=goals[0],need=target?G.netCost(p,target):Object.fromEntries(G.COLORS.map(c=>[c,1]));
 const threat=card=>v.players.some(q=>q.id!==id&&G.canBuy(q,card)&&G.score(q)+card.points>=15);
 function value(a){if(a.type==='take'||a.type==='double'){const cs=a.type==='take'?a.colors:[a.color,a.color],gained=G.emptyTokens();for(const c of cs)gained[c]++;return G.COLORS.reduce((s,c)=>s+Math.min(gained[c],Math.max(0,need[c]-p.tokens[c]))*4,0)+cs.length*.3-Math.max(0,G.total(p.tokens)+cs.length-10)*2;}
  if(a.type==='reserve'){const card=G.CARDS[a.card],m=metric(v,p,card,w);return(v.bank.gold>0?4:0)+card.points*.2+(m.missing<=p.tokens.gold+1?5:0)-p.reserved.length*2+(threat(card)?w.race:0);}
  return-100;}
 return options.reduce((a,b)=>value(b)>value(a)?b:a);
}
