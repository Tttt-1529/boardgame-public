import { CARDS, PRODUCTS, PRODUCT_NAMES } from '../catalog.mjs';
import { key, same, tile, adjacent, crossing, road, entrances, roadNeighbors, roadTurnAllowed } from '../board.mjs';
import { RuleError, requireRule, int, has, active, log } from './support.mjs';
import { award } from './milestones.mjs';

export function produce(g,p,a){
  const e=active(p,a.employee),c=CARDS[e.kind];requireRule(!p.usage[e.id],'该员工本轮已行动');
  const before={...p.inventory};
  if(c.produce){const product=c.product??a.product;requireRule(['burger','pizza'].includes(product),'厨房学徒只能生产汉堡或披萨');p.inventory[product]+=c.produce;award(g,p,`${product}_produced`);}
  else if(e.kind==='errand_boy'){requireRule(['soda','beer','lemonade'].includes(a.product),'请选择一种饮料');p.inventory[a.product]+=has(p,'errand')?2:1;}
  else if(c.drinks){const r=p.restaurants.find(r=>r.id===a.restaurant&&r.open);requireRule(r,'请选择已开业餐厅');const route=a.route;requireRule(Array.isArray(route)&&route.length>0&&route.length<=g.board.width*g.board.height*4,'请选择有效采购路线');
    let sources=[];
    if(c.flight){const startTiles=entrances(p,r).map(tile);requireRule(route.every(v=>Array.isArray(v)&&v.length===2&&int(v[0],0,g.board.width/5-1)&&int(v[1],0,g.board.height/5-1)),'飞艇路线须为地图板块坐标');requireRule(startTiles.some(t=>same(t,route[0])),'飞艇须从餐厅板块开始');requireRule(new Set(route.map(key)).size===route.length,'飞艇不能重复经过同一板块');requireRule(route.every((v,i)=>i===0||adjacent(route[i-1]).some(q=>same(q,v))),'飞艇每步须进入正交相邻板块');requireRule(route.length-1<=c.range+(has(p,'cart')?1:0),'超出飞艇射程');sources=g.board.drinks.filter(d=>route.some(t=>same(t,tile([d.x,d.y]))));}
    else{requireRule(route.every(v=>Array.isArray(v)&&road(g.board,v)),'采购路线必须沿道路');const starts=entrances(p,r).filter(s=>adjacent(s).some(q=>same(q,route[0])));requireRule(starts.length,'路线须从餐厅入口旁的道路开始');let range=Math.min(...starts.map(s=>crossing(s,route[0])));for(let i=1;i<route.length;i++){requireRule(roadNeighbors(g.board,route[i-1]).some(q=>same(q,route[i])),'路线须沿相连的道路');requireRule(i<2||roadTurnAllowed(g.board,route[i-2],route[i-1],route[i]),'立交桥的两条道路不相通，不能在桥上转弯');requireRule(i<2||!same(route[i],route[i-2]),'采购路线不能掉头');range+=crossing(route[i-1],route[i]);}requireRule(range<=c.range+(has(p,'cart')?1:0),'超出采购射程');sources=g.board.drinks.filter(d=>route.some(t=>adjacent(t).some(q=>same(q,[d.x,d.y]))));}
    for(const d of sources)p.inventory[d.product]+=c.drinks+(has(p,'errand')?1:0);
  }else throw new RuleError('该员工没有生产能力');p.usage[e.id]=1;
  const added=PRODUCTS.filter(k=>p.inventory[k]>before[k]).map(k=>`${PRODUCT_NAMES[k]} ${p.inventory[k]-before[k]}`).join('、');
  log(g,`${p.name} 的${c.name} ${c.produce?'生产':'采购'}${added||'：未取得饮料'}`);
}
