const STAR_SCORE_REVEAL_MS=810;
export const LANDING_NOTE_HOLD_MS=3300;

// Link only actual playback events for the same runner and destination.
export function slipAndStarReceipt(beats){
 const slips=new Map();
 let receipt=null;
 for(const beat of beats){
  if(beat.kind!=='skill')continue;
  if(beat.event?.kind==='slip'){
   for(const slip of beat.slips??[beat.event]){
    if(slip.ability==='banana'&&Number.isInteger(slip.at))slips.set(slip.id+':'+slip.at,{slip,end:beat.end});
   }
  }else if(beat.event?.kind==='star'&&Number.isInteger(beat.event.at)){
   const {id,at,owner}=beat.event,key=id+':'+at,previous=slips.get(key);
   if(previous&&beat.start>=previous.end){
    receipt={id,at,owner,slippedAt:previous.slip.slipAt??null,revealAt:beat.start+STAR_SCORE_REVEAL_MS};
   }
  }
 }
 return receipt;
}
export const starScoreRevealOffset=STAR_SCORE_REVEAL_MS;
