import { MILESTONES } from '../catalog.mjs';
import { has, log } from './support.mjs';
import { grant } from './employees.mjs';

export function award(g,p,m){
  if(has(p,m)||g.closed[m])return false;p.milestones[m]=g.round;log(g,`${p.name} 获得「${MILESTONES[m]}」`);
  const rewards={hire3:['management_trainee','management_trainee'],burger_produced:['burger_cook'],pizza_produced:['pizza_cook']};
  for(const k of rewards[m]??[])if(g.stock[k]>0)grant(g,p,k);return true;
}
