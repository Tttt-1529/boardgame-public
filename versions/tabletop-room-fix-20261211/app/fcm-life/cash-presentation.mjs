const clamp=t=>Math.max(0,Math.min(1,t)),ease=t=>{t=clamp(t);return t*t*(3-2*t);};
// Only reconstruct the public, already-completed settlement receipt for display.
// No hidden reserves, new reward calculation, or game decisions are consulted.
export function settlementTimeline(rows,audit,order){let clock=450;for(const row of rows){row.startMs=clock;row.durationMs=row.path?Math.max(5600,Math.min(8500,3000+row.path.length*10)):1800;clock+=row.durationMs+350;}const summaryMs=clock,bonuses=[];for(const kind of['tips','cfo'])for(const id of order){const amount=audit.players.find(p=>p.id===id)?.[kind]??0;if(amount!==0){bonuses.push({id:id+':'+kind,playerId:id,kind,amount,startMs:clock+100,endMs:clock+900});clock+=1100;}}
 const duration=Math.max(clock+300,summaryMs+2000);for(const row of rows){row.start=row.startMs/duration;row.travel=row.durationMs/duration;row.paymentStart=row.start+row.travel*.58;row.settle=row.start+row.travel*.66;}const bonusEvents=bonuses.map(b=>({...b,start:b.startMs/duration,end:b.endMs/duration}));return{duration,rows,summaryAt:summaryMs/duration,bonusEvents,moneyEvents:[...rows.filter(r=>r.winner).map(r=>({id:'house-'+r.houseId,playerId:r.winner,kind:'sale',amount:r.income,start:r.paymentStart,end:r.settle})),...bonusEvents]};
}
export function cashAt(scene,t){const before=scene.before,after=scene.after,cash=Object.fromEntries(before.players.map(p=>[p.id,p.cash]));let bank=before.bank,breaks=before.breaks,nextCeoSlots=before.nextCeoSlots;
 if(scene.kind==='payday'){const f=ease((t-.25)/.55);for(const p of before.players){const end=after.players.find(q=>q.id===p.id);cash[p.id]+=Math.round((end.cash-p.cash)*f);}bank+=Math.round((after.bank-before.bank)*f);return{cash,bank,breaks,nextCeoSlots};}
 const events=scene.moneyEvents??[],reserveAdded=before.breaks===0&&after.breaks>0?(after.bank-before.bank)+events.reduce((n,e)=>n+e.amount,0):0;
 for(const e of events){if(t<e.start)continue;const amount=Math.round(e.amount*ease((t-e.start)/(e.end-e.start)));cash[e.playerId]+=amount;bank-=amount;if(bank<0&&breaks===0){bank+=reserveAdded;breaks=1;nextCeoSlots=after.nextCeoSlots;}if(bank<0&&breaks===1)breaks=2;}
 return{cash,bank,breaks,nextCeoSlots};
}
