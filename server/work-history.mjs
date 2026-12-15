import { applyAction } from '../engine/game.mjs';
import { requireRule } from '../engine/rules/support.mjs';
import { CARDS, WORK_STEPS, STEP_NAMES } from '../engine/catalog.mjs';
import {captureReplayAction} from './replay.mjs';

// Keep one private starting state and an action journal outside the rules engine.
// AI searches never clone this history; room views expose only the undo label.
const ownsTurn=(g,id)=>g?.phase==='work'&&g.order[g.workPlayer]===id&&!g.players.find(p=>p.id===id)?.ai;
function currentHistory(room,id){
 const h=room.workHistory,g=room.game;
 return h&&h.playerId===id&&ownsTurn(g,id)&&h.base.round===g.round&&h.base.workPlayer===g.workPlayer?h:null;
}
function actionLabel(g,a){
 if(a.type==='next')return `完成${STEP_NAMES[WORK_STEPS[g.workStep]]}`;
 if(a.type==='recruit')return `招聘${CARDS[a.kind].name}`;
 if(a.type==='train')return `培训为${CARDS[a.path.at(-1)].name}`;
 return {campaign:'发起营销',produce:'生产 / 采购',develop:'建设住宅 / 花园',expand:'开店 / 移动餐厅'}[a.type]??'营业行动';
}
export function undoView(room,id){
 const h=currentHistory(room,id),last=h?.entries.at(-1);
 return last?{available:true,label:last.label,count:h.entries.length}:{available:false,label:null,count:0};
}
export function applyRoomAction(room,id,action){
 const before=room.game,after=applyAction(before,id,action);
 if(ownsTurn(before,id)&&ownsTurn(after,id)&&before.round===after.round&&before.workPlayer===after.workPlayer){
  const h=currentHistory(room,id)??{playerId:id,base:structuredClone(before),entries:[]};
  h.entries.push({action:structuredClone(action),label:actionLabel(before,action)});room.workHistory=h;
 }else delete room.workHistory;
 room.game=after;
 captureReplayAction(room,before,id,action);
}
export function undoRoomAction(room,id){
 const before=room.game;
 requireRule(ownsTurn(room.game,id),'只能在自己的营业行动中撤回；结束营业后不能回退');
 const h=currentHistory(room,id);requireRule(h?.entries.length,'当前没有可撤回的营业行动');
 const entries=h.entries.slice(0,-1);
 // Replaying through the authoritative engine restores gifts, stock, IDs, usage,
 // campaigns, logs and milestones together, rather than guessing inverse effects.
 let restored=structuredClone(h.base);
 for(const entry of entries)restored=applyAction(restored,id,entry.action);
 room.game=restored;
 if(entries.length)room.workHistory={...h,entries};else delete room.workHistory;
 room.aiSearch=null;room.aiThinking=null;
 captureReplayAction(room,before,id,{type:'undo'});
}
