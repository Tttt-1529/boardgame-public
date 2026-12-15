import { CARDS } from '../catalog.mjs';
import { has } from './support.mjs';

export function wages(g,p){
  const total=p.employees.reduce((n,e)=>n+(CARDS[e.kind].group==='marketing'&&has(p,'billboard')?0:CARDS[e.kind].salary),0);
  return Math.max(0,total-(has(p,'train')?15:0)-(p.salaryCredit??0));
}
