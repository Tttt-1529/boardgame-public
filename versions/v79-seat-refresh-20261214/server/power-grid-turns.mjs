import {actor, applyGrid, GridError} from '../engine/power-grid/game.mjs';
import {captureReplayAction} from './replay.mjs';

// Snapshots stay server-side, including the deck/RNG. Replaying a build cannot reroll a draw.
export function gridUndoView(room,id){
 const h=room.gridHistory;
 return {available:!!(h?.id===id&&h.entries.length),count:h?.id===id?h.entries.length:0,
  label:h?.id===id?h.entries.at(-1)?.label:null};
}
export function applyGridRoom(room,id,action){
 const before=room.game, next=applyGrid(before,id,action);
 if(room.gridHistory?.id!==id)room.gridHistory=null;
 if(['resources','building'].includes(before.phase)&&['buy','build','pass'].includes(action.type)){
  room.gridHistory??={id,entries:[]};
  room.gridHistory.entries.push({game:before,label:action.type==='buy'?'购买资源':action.type==='build'?'建设城市':before.phase==='resources'?'结束采购':'结束建设'});
 }else room.gridHistory=null;
 room.game=next;
 captureReplayAction(room,before,id,action);
}
export function undoGridRoom(room,id){
 const before=room.game;
 if(!gridUndoView(room,id).available)throw new GridError('下一名玩家已行动，或没有可撤回的操作');
 room.game=room.gridHistory.entries.pop().game;
 if(!room.gridHistory.entries.length)room.gridHistory=null;
 captureReplayAction(room,before,id,{type:'undo'});
}
const clockKey=g=>g?.auction&&!g.pendingDiscard?`${g.round}:${g.auction.plant}:${g.auction.bid}:${actor(g)}`:null;
export function syncGridClock(room,now=Date.now()){
 const key=clockKey(room.game);
 if(!key){room.auctionClock=null;return;}
 if(room.auctionClock?.key!==key)room.auctionClock={key,playerId:actor(room.game),deadline:now+(room.bidSeconds??10)*1000};
}
export function expireGridClock(room,now=Date.now()){
 syncGridClock(room,now);
 if(!room.auctionClock||now<room.auctionClock.deadline)return false;
 const id=actor(room.game),name=room.game.players.find(p=>p.id===id).name;
 applyGridRoom(room,id,{type:'pass'});
 room.game.log.push({round:room.game.round,text:`${name} 竞价超时（${room.bidSeconds??10} 秒），自动退出本次竞拍。`});
 if(room.replayPending?.length)room.replayPending.at(-1).summary+=` · 超时 ${room.bidSeconds??10} 秒自动退出`;
 syncGridClock(room,now);return true;
}
