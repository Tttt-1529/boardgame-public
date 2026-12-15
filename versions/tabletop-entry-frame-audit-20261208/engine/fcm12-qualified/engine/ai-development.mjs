import {planningCheckpoint,rethrowPlanningBudget} from './ai-planning-budget.mjs';
import {CARDS,promotions} from './catalog.mjs';

// Public career graph only. This is an experimental opportunity estimate,
// never money, a terminal reward, a peek at reserves, or a forced opening.
const distances={guru:0};let changed=true;
while(changed){
 changed=false;
 for(const [kind,next] of Object.entries(promotions)){
  const known=next.filter(k=>distances[k]!==undefined);
  if(!known.length)continue;
  const d=1+Math.min(...known.map(k=>distances[k]));
  if(distances[kind]===undefined||d<distances[kind]){distances[kind]=d;changed=true;}
 }
}
const has=(p,k)=>p.milestones?.[k]!==undefined;
export function trainingTrajectoryValue(g,p){planningCheckpoint();
 if(p.employees.some(e=>e.kind==='guru'&&e.status!=='busy'))return 100;
 if(!(g.stock.guru>0))return 0;
 const teachers=p.employees.filter(e=>e.status!=='busy'&&CARDS[e.kind].train);let best=0;
 for(const e of p.employees){const steps=distances[e.kind];if(!steps||e.status==='busy')continue;
  // An employee already trained by one teacher cannot silently switch teachers
  // before the real salary milestone; public/own history is respected if known.
  const previous=p.trained?.[e.id]??[],eligible=has(p,'salary20')?teachers:teachers.filter(t=>!previous.length||previous.every(id=>id===t.id));
  const capacity=has(p,'salary20')?eligible.reduce((n,t)=>n+CARDS[t.kind].train,0):Math.max(0,...eligible.map(t=>CARDS[t.kind].train));
  if(!capacity)continue;const turns=Math.ceil(steps/capacity);
  best=Math.max(best,48/(1+turns)+12*(3-steps));
 }
 // Only the public final-bank condition shortens the investment horizon.
 return best*(g.breaks>0&&g.bank<=30?.25:1);
}
export function developmentActionBonus(g,p,a){planningCheckpoint();
 let next=p;
 if(a.type==='recruit')next={...p,employees:[...p.employees,{id:'development-projection',kind:a.kind,status:'beach'}]};
 else if(a.type==='train')next={...p,employees:p.employees.map(e=>e.id===a.employee?{...e,kind:a.path.at(-1)}:e)};
 else if(a.type==='restructure'){
  const active=new Set(a.org.map(row=>row.id)),teachers=p.employees.some(e=>active.has(e.id)&&CARDS[e.kind].train);
  const target=p.employees.some(e=>!active.has(e.id)&&e.status!=='busy'&&distances[e.kind]>0);
  return teachers&&target&&g.stock.guru>0?20:0;
 }else return 0;
 let score=2*(trainingTrajectoryValue(g,next)-trainingTrajectoryValue(g,p));
 // Once an opponent owns the unique Guru, recruiting support alone is not a
 // competing income engine. Retain normal menu/price scores; only encourage a
 // missing production/marketing link, not endless extra copies of either.
 if(g.players.some(o=>o.id!==p.id&&o.employees.some(e=>e.kind==='guru'))&&!p.employees.some(e=>e.kind==='guru')&&a.type==='recruit'){
  const food=p.employees.some(e=>CARDS[e.kind].produce),marketing=p.employees.some(e=>CARDS[e.kind].marketing)||g.campaigns.some(c=>c.owner===p.id);
  if(a.kind==='kitchen_trainee'&&!food&&(marketing||g.board.houses.some(h=>h.demand.length)))score+=35;
  if(a.kind==='marketing_trainee'&&!marketing&&food&&!g.board.houses.some(h=>h.demand.length))score+=30;
 }
 return score;
}
