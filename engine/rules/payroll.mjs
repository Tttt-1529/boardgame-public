import { CARDS } from '../catalog.mjs';
import { has, requireRule } from './support.mjs';

export function wageBeforeDiscounts(p,e){
  return CARDS[e.kind].group==='marketing'&&has(p,'billboard')?0:CARDS[e.kind].salary;
}
export function wages(_g,p){
  return Math.max(0,p.employees.reduce((n,e)=>n+wageBeforeDiscounts(p,e),0)-(has(p,'train')?15:0)-(p.salaryCredit??0));
}
export function canDismissBusy(g,p,e){
  return e.status==='busy'&&!has(p,'billboard')&&wageBeforeDiscounts(p,e)>0&&wages(g,p)>p.cash&&
    !p.employees.some(x=>x.status!=='busy'&&wageBeforeDiscounts(p,x)>0);
}
// One simultaneous decision: resolve ordinary layoffs before the exceptional
// layoff of a busy marketer, independent of the submitted checkbox order.
export function planPayday(g,p,fire=[]){
  requireRule(Array.isArray(fire),'请提交发薪选择');
  const ids=new Set(fire);
  requireRule(ids.size===fire.length,'不能重复解雇');
  requireRule([...ids].every(id=>p.employees.some(e=>e.id===id)),'员工不存在');
  const ordinary=p.employees.filter(e=>ids.has(e.id)&&e.status!=='busy');
  const busy=p.employees.filter(e=>ids.has(e.id)&&e.status==='busy');
  const simulated={...p,employees:p.employees.filter(e=>e.status==='busy'||!ids.has(e.id))};
  for(const e of busy){
    requireRule(!has(p,'billboard'),'永久营销或有营销免薪里程碑的忙碌员工不可解雇');
    requireRule(wageBeforeDiscounts(p,e)>0,'无工资的忙碌员工不能提前解雇');
    requireRule(canDismissBusy(g,simulated,e),'只有先解雇所有其他带薪员工后仍无力支付，才可强制解雇带薪的忙碌员工');
    simulated.employees=simulated.employees.filter(x=>x.id!==e.id);
  }
  requireRule(!has(p,'cash100')||!simulated.employees.some(e=>e.kind==='cfo'),'首次 $100 后必须解雇 CFO');
  const amount=wages(g,simulated);
  requireRule(p.cash>=amount,'现金不足，请先选择解雇员工');
  return {amount,dismissed:[...ordinary,...busy]};
}
