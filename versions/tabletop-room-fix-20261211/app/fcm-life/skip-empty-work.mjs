import{automaticPhaseAction}from'./automatic-phases.mjs';
// Original per-step actions remain server-validated. Intermediate snapshots are
// held by the caller so a group of empty steps produces one visible transition.
export async function skipEmptyWork(initial,exchange,{forceFirst=false,isCurrent=()=>Boolean(true),onRoom=(_room)=>{}}={}){
 const identity=[initial.code,initial.myId,initial.game?.round,initial.game?.order?.[initial.game?.workPlayer]].join('|');let room=initial,skipped=0,conflicts=0,first=forceFirst;
 for(let n=0;n<16;n++){
  const g=room?.game,key=[room?.code,room?.myId,g?.round,g?.order?.[g?.workPlayer]].join('|');
  if(!isCurrent()||key!==identity||g?.phase!=='work'||g.workStep>=5||room.membership?.away||!g.pendingPlayers?.includes(room.myId))return{room,skipped,conflicts};
  const action=automaticPhaseAction(room);if(!first&&action?.type!=='next')return{room,skipped,conflicts};first=false;
  const response=await exchange(room,{type:'next'});if(!isCurrent())return{room,skipped,conflicts};
  if(!response?.room||response.room.code!==initial.code||response.room.version<room.version)throw Error('阶段同步失败，请刷新后重试');
  if(response.conflict)conflicts++;else skipped++;
  room=response.room;onRoom(room);
 }
 throw Error('其他设备正在操作，请等待同步后继续');
}
