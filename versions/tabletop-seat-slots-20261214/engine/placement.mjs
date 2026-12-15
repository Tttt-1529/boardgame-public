import { applyAction } from './game.mjs';
import { rect, campaignShape, gardenCells } from './board.mjs';

// A read-only preview of the exact action sent to the server. applyAction clones
// the observation, so validation shares the rules without committing anything.
export function placementPreview(g,p,action){
 let cells=[],door=null,airplane=null,label='';
 if(['placeRestaurant','expand'].includes(action.type)){
  cells=rect(action.x,action.y,2,2);door=cells[action.door];label='餐厅 2×2';
 }else if(action.type==='campaign'){
  const medium=g.marketingSupply.find(m=>m.id===action.tileId);if(!medium)return null;
  const shape=campaignShape(medium,action);
  if(medium.kind==='airplane'){airplane=shape;label=`${medium.id} 号飞机 · 覆盖 ${shape.width} ${shape.axis==='row'?'行':'列'}`;}
  else {cells=shape.cells;label=`${medium.id} 号${{billboard:'广告牌',mailbox:'邮箱',radio:'广播'}[medium.kind]} ${action.rotate?medium.h:medium.w}×${action.rotate?medium.w:medium.h}`;}
 }else if(action.type==='develop'){
  if(action.houseId!==undefined){const h=g.board.houses.find(h=>h.id===action.houseId);cells=h?gardenCells(h,action.side)??[]:[];label=`住宅 ${action.houseId} 的花园`;}
  else {cells=rect(action.x,action.y,action.rotate?3:2,action.rotate?2:3);label=`住宅及花园 ${action.rotate?'3×2':'2×3'}`;}
 }else return null;
 let error='';try{applyAction(g,p.id,action);}catch(e){error=e.message;}
 return {cells,door,airplane,label,valid:!error,error};
}
