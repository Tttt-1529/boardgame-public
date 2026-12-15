import { CARDS } from '../catalog.mjs';
export class RuleError extends Error {constructor(message,code='ILLEGAL_ACTION'){super(message);this.code=code;}}
export const requireRule=(ok,message)=>{if(!ok)throw new RuleError(message);};
export const int=(x,min=0,max=1000000)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
export const sum=o=>Object.values(o).reduce((a,b)=>a+b,0);
export const has=(p,k)=>p.milestones[k]!==undefined;
export const working=p=>p.employees.filter(e=>e.status==='work');
export const active=(p,id)=>{const e=p.employees.find(e=>e.id===id);requireRule(e&&e.status==='work','该员工本轮不在岗');return e;};
export const log=(g,text)=>{g.log.push({round:g.round,phase:g.phase,text});if(g.log.length>200)g.log.shift();};
