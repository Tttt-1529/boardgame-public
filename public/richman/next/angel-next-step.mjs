import {routeName} from './island.mjs';
import {matchLook} from './ownership.mjs';
const valid=n=>Number.isInteger(n)&&n>=0;
const actions={
 buy:'用现金买下这块空地，也可以直接跳过。',
 full:'已经满级，这一回合不用再加盖。',
 funds:'现金不够买下这块地；银行存款不会自动取出。',
 cost:'现金不够支付本次升级；可以保留现有建筑。',
 raise:'选择合法的升级选项，或保留现有建筑。',
 takeover:'可买下现楼；跳过会按原规则结算租金。',
 bank:'可按按钮存入或取出现金，不操作也能结束回合。',
 shop:'可在补给柜比较卡牌和价格。',
 merchant:'看商人带来的卡牌，不必购买。',
 magic:'选择这一格的赐福。',
 switch:'可切换机关，也可以保留现状。',
 lotto:'可以选一个号码，或跳过。',
 rest:'继续当前回合。'
};
const labels={bank:'银行',shop:'补给商店',merchant:'白衣商人',magic:'魔法选择',switch:'地图机关',lotto:'彩票',arcade:'游艺挑战',transport:'交通机关',robot:'清扫方向'};
export function angelNextStep(game,map,myId){
 const q=game?.pending;
 if(game?.mapId!=='angel'||game.phase!=='playing'||game.motion||game.result||!q||!Array.isArray(map?.tiles))return null;
 const actor=game.players?.find(p=>p.id===game.actor);
 if(!actor||actor.bankrupt)return null;
 const tile=valid(q.tile)?q.tile:valid(actor.position)?actor.position:null,t=map.tiles[tile];
 if(!t)return null;
 const mine=actor.id===myId,legal=mine&&Array.isArray(game.legalActions)?game.legalActions:[];
 const wait='等待 '+actor.name+' 操作，不会替对方选择。';
 if(q.kind==='route'){
  const seen=new Set();
  const routes=(q.options??[]).flatMap((target,i)=>{
   const dest=valid(target)?map.tiles[target]:null;if(!dest||seen.has(target))return [];
   seen.add(target);
   return [{rank:i+1,target,segment:routeName(map,tile,target)??(i===0?'沿主路':'走支路'),name:dest.name}];
  });
  if(!routes.length)return null;
  const remaining=valid(game.remaining)?game.remaining:0;
  return {kind:'route',tile,name:t.name,mine,remaining,routes,title:mine?'请选择下一段':'对手正在选路',
   hint:mine?'路线指向下一格，不是本回合最终落点。':wait};
 }
 if(q.kind==='estate'||q.kind==='takeover'){
  const deed=game.properties?.[tile];if(!deed)return null;
  const owner=game.players.find(p=>p.id===deed.owner),look=owner?matchLook(game.players,owner):null;
  const on=(type)=>!!legal&&legal.some(x=>x.type===type&&(x.tile===tile||x.tile===undefined));
  const offer=!mine||!on('done')?'wait':q.kind==='takeover'?(on('takeover')?'takeover':'rent'):
   deed.owner?(on('upgrade')?'raise':deed.level>=4?'full':'cost'):(on('buy')?'buy':'funds');
  const title={buy:'可购买空地',raise:'可以加盖',full:'楼层已满',cost:'现金不足以升级',funds:'现金不足以买地',takeover:'先决定是否收购',rent:'结算租金',wait:mine?'查看当前地产':'对手正在处理地产'}[offer];
  return {kind:q.kind,tile,name:t.name,mine,offer,title,level:deed.level,owner:owner?.name??'',label:look?.label??'',color:look?.color??'',
   hint:offer==='wait'?(mine?'房间还没给出可用操作。':wait):offer==='rent'?'结束选择后，按原规则结算此格租金。':actions[offer]};
 }
 if(!Object.hasOwn(labels,q.kind)||['robot','transport','arcade'].includes(q.kind))return null;
 return {kind:q.kind,tile,name:t.name,mine,title:labels[q.kind],hint:mine?actions[q.kind]??actions.rest:wait};
}
