import {bestSeven} from './game.mjs';
const R='23456789TJQKA',S='♠♥♦♣',CARDS=[...S].flatMap(s=>[...R].map(r=>r+s));
function compare(a,b){for(let i=0;i<Math.max(a.length,b.length);i++){const d=(a[i]??0)-(b[i]??0);if(d)return d;}return 0;}
// Sample only unknown cards. The supplied view has the AI's own hole cards and
// public board, but no deck order or opponent hole cards.
export function estimateEquity(view,id,samples=160){const hero=view.players.find(p=>p.id===id),opponents=view.players.filter(p=>p.id!==id&&p.hole?.length!==2&&!p.folded&&p.stack+p.contribution>0);if(!hero||hero.hole.length!==2)return 0;if(!opponents.length)return 1;const known=new Set([...hero.hole,...view.board]),available=CARDS.filter(c=>!known.has(c)),need=5-view.board.length+2*opponents.length;if(need>available.length)return 0;let seed=crypto.getRandomValues(new Uint32Array(1))[0]||1,share=0;const random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed>>>0;};for(let trial=0;trial<samples;trial++){const cards=available.slice();for(let i=0;i<need;i++){const j=i+random()%(cards.length-i);[cards[i],cards[j]]=[cards[j],cards[i]];}const board=[...view.board,...cards.slice(0,5-view.board.length)],heroScore=bestSeven([...hero.hole,...board]);let tied=1,beaten=false,offset=5-view.board.length;for(const _ of opponents){const score=bestSeven([...cards.slice(offset,offset+2),...board]);offset+=2;const c=compare(heroScore,score);if(c<0){beaten=true;break;}if(c===0)tied++;}if(!beaten)share+=1/tied;}return share/samples;}
export function chooseHoldemAction(view,id){const p=view.players.find(x=>x.id===id);if(!p||view.players[view.turn]?.id!==id)return null;const opponents=view.players.filter(x=>x.id!==id&&!x.folded).length;const equity=estimateEquity(view,id,opponents>3?90:opponents>1?130:210),toCall=Math.max(0,view.currentBet-p.streetBet),pot=view.players.reduce((n,x)=>n+x.contribution,0),potOdds=toCall/(pot+toCall||1),maxTo=p.streetBet+p.stack,minTo=view.currentBet+view.minRaise,pressure=opponents>2?.05:0,risk=.04+pressure+(view.phase==='preflop'?.025:0),raiseThreshold=(opponents>2?.68:.60)+(view.phase==='preflop'?.025:0);
 if(toCall>0&&equity<potOdds+risk&&toCall>view.bigBlind&&toCall>p.stack*.03)return {type:'fold'};
 if(equity>raiseThreshold&&maxTo>view.currentBet&&!view.raiseLocked.includes(id)){
  const increment=Math.max(view.minRaise,Math.round(pot*(equity>.82?.85:.46))),target=Math.min(maxTo,view.currentBet+increment);
  if(target>=minTo||target===maxTo)return {type:'raise',to:target};
 }
 if(toCall>0)return {type:'call'};
 return {type:'check'};
}
