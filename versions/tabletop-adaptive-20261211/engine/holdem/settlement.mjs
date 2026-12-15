// A uniquely highest contribution has an unmatched excess. This is the
// player's own money, not a won side pot, even when that player's hand loses.
export function uncalledRefund(players=[]){
 const ordered=[...players].sort((a,b)=>(b.contribution??0)-(a.contribution??0));
 if(!ordered.length)return [];
 const amount=(ordered[0].contribution??0)-(ordered[1]?.contribution??0);
 return amount>0?[{id:ordered[0].id,amount}]:[];
}

export function holdemSettlement(game){
 const total=(game?.players??[]).reduce((sum,p)=>sum+(p.contribution??0),0);
 if(!game||!['between','finished'].includes(game.phase))return {winners:[],refunds:[],pot:total};
 const received=game.lastWinners??[],legacy=!Array.isArray(game.lastRefunds);
 // Old saved hands already paid both winnings and refunds. Correct only their
 // presentation, never their balances or receipts, and never pay them again.
 const refunds=(legacy?uncalledRefund(game.players).filter(r=>received.some(w=>w.id===r.id&&w.amount>=r.amount)):game.lastRefunds).map(r=>({...r}));
 const refunded=new Map(refunds.map(r=>[r.id,r.amount]));
 const winners=received.map(w=>({...w,amount:w.amount-(legacy?(refunded.get(w.id)??0):0)})).filter(w=>w.amount>0);
 return {winners,refunds,pot:total-refunds.reduce((sum,r)=>sum+r.amount,0)};
}

export function settlementText(game){
 const {winners,refunds}=holdemSettlement(game),name=id=>game.players.find(p=>p.id===id)?.name??'玩家';
 return `本手结算：${[...winners.map(w=>`${name(w.id)} 赢得底池 ${w.amount}`),...refunds.map(r=>`${name(r.id)} 退回未跟注筹码 ${r.amount}`)].join('，')}。`;
}
