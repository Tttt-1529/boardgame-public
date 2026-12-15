import {coordinate} from './scene-config.mjs';

export function duelField(at,finish){
 const start=Math.max(0,Math.min(at,finish)),tile=coordinate(start);
 const prev=coordinate(Math.max(0,start-1)),next=coordinate(Math.min(finish,start+1));
 const span=Math.hypot(next.x-prev.x,next.z-prev.z)||1;
 const forward={x:(next.x-prev.x)/span,z:(next.z-prev.z)/span};
 const inward={x:-forward.z,z:forward.x};
 const center={x:tile.x+2.18*inward.x,z:tile.z+2.18*inward.z};
 const slots=[-.84,.84].map(d=>({x:center.x+forward.x*d,z:center.z+forward.z*d}));
 return {center,slots,forward,inward,yaw:Math.atan2(forward.x,forward.z)};
}

export function duelDieStates(duel,roll){
 if(!duel)return [];
 return [duel.challenger,duel.opponent].map((id,index)=>{
  const rolling=roll?.duel&&roll.runner===id&&!Number.isInteger(duel.values[index]);
  const value=duel.values[index];
  return {value,rolling:!!rolling,shown:rolling||Number.isInteger(value),lost:duel.loser===id};
 });
}

export function visibleDuel(pending,playback,beat,elapsed,diceSpin,runners){
 const resolved=playback.findLast(item=>item.kind==='skill'&&item.event.duel&&elapsed>=item.start&&elapsed<item.end)?.event;
 const throwing=beat?.duel&&beat.pairing;
 const match=throwing||resolved?.duel||pending;
 if(!match)return null;
 const landed=throwing&&elapsed-beat.start>=diceSpin;
 const values=[match.firstRoll,match.secondRoll??null];
 if(throwing)values[beat.id===match.challenger?0:1]=landed?beat.value:null;
 return {...match,at:match.at??resolved?.at??runners.find(r=>r.id===match.challenger)?.pos??0,
  values,loser:resolved&&!throwing?match.loser:null};
}
