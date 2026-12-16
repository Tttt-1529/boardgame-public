// The other player's private setup write can advance the room version while
// this seat still owes the exact same move. Retry only that same intent once.
export function retryPrivateSetupSubmission(before,current,action){
 const phase=action?.type;
 if(phase!=='reserve'&&phase!=='restructure')return false;
 if(!before?.code||before.code!==current?.code||!before.myId||before.myId!==current.myId)return false;
 if(before.membership?.away||current.membership?.away)return false;
 if(!Number.isSafeInteger(before.version)||!Number.isSafeInteger(current.version)||current.version<=before.version)return false;
 const a=before.game,b=current.game;
 return a?.phase===phase&&b?.phase===phase&&a.round===b.round&&
  a.pendingPlayers?.includes(before.myId)===true&&b.pendingPlayers?.includes(current.myId)===true;
}
