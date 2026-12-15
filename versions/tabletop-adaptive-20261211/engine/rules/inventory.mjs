import { PRODUCTS, emptyInventory } from '../catalog.mjs';
import { requireRule, int, sum, has } from './support.mjs';
import { award } from './milestones.mjs';

export function cleanup(g,p,keep={}){
  requireRule(keep&&typeof keep==='object'&&!Array.isArray(keep),'库存选择格式错误');requireRule(Object.keys(keep).every(k=>PRODUCTS.includes(k)),'未知商品');
  for(const k of PRODUCTS)requireRule(int(keep[k]??0,0,p.inventory[k]),'保留库存不能超过现有库存');
  const oldFreezer=has(p,'freezer')&&p.milestones.freezer<g.round;requireRule(sum(keep)<=(oldFreezer?10:0),oldFreezer?'冰箱只能放 10 件':'本轮没有可用冰箱，必须丢弃全部库存');
  if(sum(p.inventory)>sum(keep))award(g,p,'freezer');p.inventory={...emptyInventory(),...keep};
}
