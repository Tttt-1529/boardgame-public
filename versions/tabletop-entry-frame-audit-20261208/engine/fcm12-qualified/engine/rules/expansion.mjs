import { CARDS } from '../catalog.mjs';
import { rect, gardenCells, tile, adjacent, road, restaurantCells, validRestaurant, restaurantPlacementError, chainDistance, emptyArea } from '../board.mjs';
import { requireRule, int, active } from './support.mjs';

export function develop(g,p,a){
  const e=active(p,a.employee);requireRule(CARDS[e.kind].develop&&!p.usage[e.id],'业务开发员不可用');
  if(a.houseId!==undefined){const h=g.board.houses.find(h=>h.id===a.houseId);requireRule(h&&!h.garden,'该住宅不能再建花园');requireRule(g.gardensUsed<8||g.gardensUsed===undefined,'花园组件已用完');
    const cells=gardenCells(h,a.side);requireRule(cells&&emptyArea(g,cells),'花园必须占两格空地并与住宅形成 2×3');h.cells.push(...cells);h.garden=true;g.gardensUsed=(g.gardensUsed??0)+1;}
  else{requireRule(int(a.x)&&int(a.y),'住宅坐标无效');const id=a.id;requireRule(int(id,21,28)&&!g.board.houses.some(h=>h.id===id),'演示住宅编号须为可用的 21–28');const cells=rect(a.x,a.y,a.rotate?3:2,a.rotate?2:3);requireRule(emptyArea(g,cells)&&cells.some(c=>adjacent(c).some(d=>road(g.board,d))),'新住宅须完整放在临路空地');g.board.houses.push({id,cells,garden:true,demand:[],built:true});}p.usage[e.id]=1;
}

export function expand(g,p,a){
  const e=active(p,a.employee),c=CARDS[e.kind];requireRule(c.restaurant&&!p.usage[e.id],'餐厅经理不可用');const move=a.move? p.restaurants.find(r=>r.id===a.move):null;requireRule(!a.move||(e.kind==='regional_manager'&&move),'只有区域经理可以移动自己的餐厅');requireRule(move||p.restaurants.length<3,'最多三家餐厅');
  const r={x:a.x,y:a.y,door:a.door};const error=restaurantPlacementError(g,p,r,false,move?.id);requireRule(!error,error);
  if(e.kind==='local_manager'){// Placement range targets the entrance's tile, not necessarily the same road as the new entrance.
    const t=tile(restaurantCells(r)[r.door]),tileCells=rect(t[0]*5,t[1]*5,5,5);requireRule(chainDistance(g,p,tileCells)<=3,'地区经理只能在道路射程 3 内开店');}
  if(move)Object.assign(move,r,{open:true});else p.restaurants.push({...r,id:`r${g.nextId++}`,open:e.kind==='regional_manager'});p.usage[e.id]=1;
}
