import { CARDS, WORK_STEPS } from './catalog.mjs';

// AI policy only: humans retain the rulebook's optional production action.
// Finish fixed-output cooks before trainees choose a product, so the trainee
// evaluates the inventory the other cooks actually made. Each employee's usage
// prevents duplicate production across requests, reloads and parallel workers.
export function kitchenActions(g,id){
 if(g.phase!=='work'||WORK_STEPS[g.workStep]!=='produce')return null;
 const p=g.players.find(p=>p.id===id);
 const pending=p.employees.filter(e=>e.status==='work'&&CARDS[e.kind].produce&&!p.usage?.[e.id]);
 const e=pending.find(e=>CARDS[e.kind].product)??pending[0];
 if(!e)return null;
 const product=CARDS[e.kind].product;
 return (product?[product]:['burger','pizza']).map(product=>({type:'produce',employee:e.id,product}));
}
