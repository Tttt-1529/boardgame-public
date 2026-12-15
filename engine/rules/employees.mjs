import { CARDS, promotions } from '../catalog.mjs';
import { requireRule, has, active, log } from './support.mjs';
import { award } from './milestones.mjs';

export function grant(g,p,kind,{virtual=false}={}){
  requireRule(CARDS[kind],'未知员工');requireRule(!CARDS[kind].unique||!p.employees.some(e=>e.kind===kind),'每人只能持有一张此 x1 员工');
  requireRule(virtual||g.stock[kind]>0,'公共牌堆已无该员工');
  if(!virtual)g.stock[kind]--;const e={id:`e${g.nextId++}`,kind,status:'beach',virtual};p.employees.push(e);return e;
}

export function removeEmployee(g,p,e){if(!e.virtual)g.stock[e.kind]++;p.employees=p.employees.filter(x=>x.id!==e.id);for(const m of g.campaigns)if(m.employee===e.id)m.employee=null;}

export function validateOrg(g,p,org){
  if(!Array.isArray(org))return {valid:false,reason:'组织列表格式错误',open:0};
  const ids=new Set(org.map(a=>a.id));if(ids.size!==org.length)return {valid:false,reason:'员工不能重复安排',open:0};
  const byId=new Map(p.employees.map(e=>[e.id,e]));
  let ceo=0,capacity=g.ceoSlots;
  for(const a of org){const e=byId.get(a.id);if(!e||e.status==='busy'||e.virtual)return {valid:false,reason:'员工不存在或正忙于营销',open:0};
    const c=CARDS[e.kind];if(a.parent==='ceo'){ceo++;capacity+=c.slots;}
    else{const parent=byId.get(a.parent),pa=org.find(x=>x.id===a.parent);if(c.slots||!pa||pa.parent!=='ceo'||!CARDS[parent?.kind]?.slots)return {valid:false,reason:'经理只能向 CEO 汇报，普通员工须有有效上级',open:0};}
  }
  if(ceo>g.ceoSlots)return {valid:false,reason:'CEO 汇报槽超载',open:0};
  for(const a of org){const c=CARDS[byId.get(a.id).kind];if(c.slots&&org.filter(b=>b.parent===a.id).length>c.slots)return {valid:false,reason:'经理槽位超载',open:0};}
  return {valid:true,open:capacity-org.length};
}

export function trainEmployee(g,p,a){
  const e=p.employees.find(e=>e.id===a.employee);requireRule(e&&e.status==='beach','只能培训沙滩员工；在岗或 busy 员工不可培训');
  requireRule(Array.isArray(a.path)&&a.path.length>0&&a.path.length<=8,'请选择有效晋升路线');
  requireRule(Array.isArray(a.trainers)&&a.trainers.length===a.path.length,'每一级必须指定一个培训者');
  let kind=e.kind;for(const next of a.path){requireRule(promotions[kind]?.includes(next),`不合法的晋升路径：${CARDS[kind]?.name} → ${CARDS[next]?.name??next}`);kind=next;}
  requireRule(g.stock[kind]>0,'晋升终点牌堆为空');requireRule(!CARDS[kind].unique||!p.employees.some(x=>x.id!==e.id&&x.kind===kind),'不能重复持有 x1 员工');requireRule(kind!=='cfo'||!has(p,'cash100'),'已有首次 $100 里程碑，不能再培训 CFO');
  const previous=p.trained[e.id]??[],all=new Set([...previous,...a.trainers]);requireRule(has(p,'salary20')||all.size===1,'不同培训者叠加需要首次实付 $20 工资里程碑');
  const counts={};for(const id of a.trainers){const t=active(p,id),cap=CARDS[t.kind].train??0;counts[id]=(counts[id]??0)+1;requireRule((p.usage[id]??0)+counts[id]<=cap,'培训点数不足');}
  for(const [id,n] of Object.entries(counts))p.usage[id]=(p.usage[id]??0)+n;
  if(!e.virtual)g.stock[e.kind]++;g.stock[kind]--;e.kind=kind;e.virtual=false;p.trained[e.id]=[...previous,...a.trainers];award(g,p,'train');log(g,`${p.name} 培训得到 ${CARDS[kind].name}（下轮可工作）`);
}

// A depleted entry deck is legal only if immediate training remains possible.
// Recheck after every action so a player cannot accidentally spend the last required
// training point elsewhere and strand a virtual intermediate card forever.
export function virtualTrainingFeasible(g,p){
  const pending=p.employees.filter(e=>e.virtual);
  if(!pending.length)return true;
  const capacities=p.employees.filter(e=>e.status==='work'&&CARDS[e.kind].train).map(e=>CARDS[e.kind].train-(p.usage[e.id]??0));
  const stock={...g.stock},owned=new Set(p.employees.map(e=>e.kind));
  const choices=(kind,max,depth=0)=>{const out=[];if(depth>=max)return out;for(const next of promotions[kind]){out.push({kind:next,steps:depth+1},...choices(next,max,depth+1));}return out;};
  function visit(index,caps){
    if(index===pending.length)return true;
    const max=has(p,'salary20')?caps.reduce((n,v)=>n+v,0):Math.max(0,...caps);
    for(const choice of choices(pending[index].kind,Math.min(max,8))){
      if(stock[choice.kind]<=0||(CARDS[choice.kind].unique&&owned.has(choice.kind))||(choice.kind==='cfo'&&has(p,'cash100')))continue;
      const allocations=[];
      if(has(p,'salary20')){const remaining=[...caps];let needed=choice.steps;for(let i=0;i<remaining.length;i++){const used=Math.min(remaining[i],needed);remaining[i]-=used;needed-=used;}if(!needed)allocations.push(remaining);}
      else for(let i=0;i<caps.length;i++)if(caps[i]>=choice.steps){const remaining=[...caps];remaining[i]-=choice.steps;allocations.push(remaining);}
      for(const remaining of allocations){stock[choice.kind]--;const newlyOwned=!owned.has(choice.kind);owned.add(choice.kind);const ok=visit(index+1,remaining);stock[choice.kind]++;if(newlyOwned)owned.delete(choice.kind);if(ok)return true;}
    }
    return false;
  }
  return visit(0,capacities);
}
