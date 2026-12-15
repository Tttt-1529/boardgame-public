import { CARDS, promotions, PRODUCTS, LEVELS, WORK_STEPS } from './catalog.mjs';
import { applyAction, validateOrg, wages, actorIds, viewFor } from './game.mjs';
import { restaurantOptions, campaignOptions, campaignHouses, campaignShape, rect, chainDistance } from './board.mjs';
import { kitchenActions } from './ai-kitchen.mjs';

const has=(p,k)=>p.milestones[k]!==undefined;
const count=(p,k)=>p.employees.filter(e=>e.kind===k).length;
const active=p=>p.employees.filter(e=>e.status==='work');
export function autoOrg(g,p){
 const available=p.employees.filter(e=>!['busy'].includes(e.status));
 const managers=available.filter(e=>CARDS[e.kind].slots).sort((a,b)=>CARDS[b.kind].slots-CARDS[a.kind].slots).slice(0,g.ceoSlots);
 const importance=e=>({trainer:110,guru:115,coach:113,marketing_trainee:100,campaign_manager:99,brand_manager:98,brand_director:97,burger_cook:90,pizza_cook:89,burger_chef:100,pizza_chef:99,errand_boy:75,waitress:65,recruiting_girl:60,pricing_manager:40,discount_manager:42,luxuries_manager:10})[e.kind]??50;
 const rest=available.filter(e=>!CARDS[e.kind].slots).sort((a,b)=>importance(b)-importance(a)||a.id.localeCompare(b.id));
 const org=managers.map(e=>({id:e.id,parent:'ceo'}));let slots=[...Array(g.ceoSlots-managers.length).fill('ceo')];for(const e of managers)slots.push(...Array(CARDS[e.kind].slots).fill(e.id));
 for(let i=0;i<Math.min(slots.length,rest.length);i++)org.push({id:rest[i].id,parent:slots[i]});return org;
}
export function promotionPaths(kind,depth=3,path=[]){const out=[];if(depth===0)return out;for(const k of promotions[kind]){const p=[...path,k];out.push(p,...promotionPaths(k,depth-1,p));}return out;}
export function candidateActions(g,id){
 const kitchen=kitchenActions(g,id);if(kitchen)return kitchen;
 const p=g.players.find(p=>p.id===id),out=[];
 if(g.phase==='setup')return restaurantOptions(g,p,true).map(r=>({type:'placeRestaurant',...r}));
 if(g.phase==='reserve')return [100,200,300].map(value=>({type:'reserve',value}));
 if(g.phase==='restructure')return [{type:'restructure',org:autoOrg(g,p)},{type:'restructure',org:[]}];
 if(g.phase==='order')return g.chosenOrder.flatMap((v,position)=>v===null?[{type:'order',position}]:[]);
 if(['dinner','marketing'].includes(g.phase))return [{type:'resolve'}];
 if(g.phase==='cleanup'){const keep={};let n=0;if(has(p,'freezer')&&p.milestones.freezer<g.round)for(const k of PRODUCTS){keep[k]=Math.min(p.inventory[k],10-n);n+=keep[k];}return [{type:'cleanup',keep}];}
 if(g.phase==='payday'){
   const copy=structuredClone(p),fire=[];
   // Fire CFO when required and reduce unaffordable payroll, keeping free entry workers.
   for(const e of [...copy.employees].sort((a,b)=>CARDS[b.kind].salary-CARDS[a.kind].salary)){
     if(e.kind==='cfo'&&has(copy,'cash100')||(wages(g,copy)>copy.cash&&e.status!=='busy'&&CARDS[e.kind].salary>0)){fire.push(e.id);copy.employees=copy.employees.filter(x=>x.id!==e.id);}
   }
   for(const e of [...copy.employees])if(e.status==='busy'&&wages(g,copy)>copy.cash){fire.push(e.id);copy.employees=copy.employees.filter(x=>x.id!==e.id);}
   return [{type:'pay',fire}];
 }
 if(g.phase!=='work')return [];
 const step=WORK_STEPS[g.workStep];
 if(step==='recruit'){
   const recruiters=[{id:'ceo',cap:1},...active(p).filter(e=>CARDS[e.kind].recruit).map(e=>({id:e.id,cap:CARDS[e.kind].recruit}))];
   const canTrainVirtual=active(p).some(e=>CARDS[e.kind].train&&(p.usage[e.id]??0)<CARDS[e.kind].train);
   for(const r of recruiters)if((p.usage[r.id]??0)<r.cap)for(const [kind,c] of Object.entries(CARDS))if(c.entry&&(g.stock[kind]>0||canTrainVirtual))out.push({type:'recruit',kind,recruiter:r.id});
 }else if(step==='train'){
   for(const e of p.employees.filter(e=>e.status==='beach'))for(const t of active(p).filter(t=>CARDS[t.kind].train)){
     const n=CARDS[t.kind].train-(p.usage[t.id]??0);for(const path of promotionPaths(e.kind,n))out.push({type:'train',employee:e.id,path,trainers:Array(path.length).fill(t.id)});
   }
 }else if(step==='campaign'){
   for(const e of active(p).filter(e=>CARDS[e.kind].marketing)){
    // Bound expensive candidate generation; rank by coverage without reading hidden state.
    const opts=campaignOptions(g,p,e).map(o=>{const m=g.marketingSupply.find(m=>m.id===o.tileId);return {o,coverage:campaignHouses(g.board,campaignShape(m,o)).length};}).sort((a,b)=>b.coverage-a.coverage).slice(0,12);
    for(const {o} of opts)for(const product of PRODUCTS)out.push({type:'campaign',employee:e.id,...o,product,duration:CARDS[e.kind].duration});
   }
 }else if(step==='produce')for(const e of active(p).filter(e=>!p.usage[e.id])){const c=CARDS[e.kind];if(c.produce)for(const product of c.product?[c.product]:['burger','pizza'])out.push({type:'produce',employee:e.id,product});else if(e.kind==='errand_boy')for(const product of ['beer','soda','lemonade'])out.push({type:'produce',employee:e.id,product});}
 out.push({type:'next'});return out;
}
function score(g,p,a){
 if(a.type==='placeRestaurant')return -g.board.houses.reduce((n,h)=>n+Math.min(10,chainDistance({...g,players:g.players.map(o=>o.id===p.id?{...p,restaurants:[{...a,open:true}]}:o)},{...p,restaurants:[{...a,open:true}]},h.cells)),0);
 if(a.type==='reserve')return a.value===200?100:0;
 if(a.type==='restructure')return a.org.length*10;
 if(a.type==='order')return -a.position;
 if(a.type==='recruit'){
  let desired;
  if(!count(p,'trainer')&&!has(p,'train'))desired='trainer';
  else if(!p.employees.some(e=>CARDS[e.kind].produce))desired='kitchen_trainee';
  else if(!p.employees.some(e=>CARDS[e.kind].marketing))desired='marketing_trainee';
  else if(p.employees.length>3&&!p.employees.some(e=>CARDS[e.kind].slots))desired='management_trainee';
  else if(!count(p,'errand_boy'))desired='errand_boy';
  else if(!count(p,'waitress'))desired='waitress';
  else if(p.employees.filter(e=>CARDS[e.kind].slots).length<2&&p.employees.length>5)desired='management_trainee';
  else if(!count(p,'kitchen_trainee')&&!p.employees.some(e=>e.kind==='pizza_cook'))desired='kitchen_trainee';
  else desired='waitress';
  return a.kind===desired?100:5-count(p,a.kind)*10;
 }
 if(a.type==='train'){
  const final=a.path.at(-1),source=p.employees.find(e=>e.id===a.employee).kind;
  if(final==='burger_cook'&&!count(p,'burger_cook'))return 95;
  if(final==='pizza_cook'&&!count(p,'pizza_cook')&&p.cash>=10)return 90;
  if(['junior_vp','vice_president','senior_vp'].includes(final)&&p.employees.length>5)return 70;
  if(['burger_chef','pizza_chef'].includes(final)&&p.cash>30)return 65;
  // Do not lock the sole marketer in an advanced campaign while unable to pay salaries.
  if(CARDS[final].group==='marketing'&&p.cash>40)return 50;
  if(source==='management_trainee'&&final==='new_business_developer')return -20;
  return -10;
 }
 if(a.type==='campaign'){
  const capable=p.employees.reduce((n,e)=>n+(CARDS[e.kind].product===a.product?CARDS[e.kind].produce: e.kind==='kitchen_trainee'&&['burger','pizza'].includes(a.product)?1:e.kind==='errand_boy'&&!['burger','pizza'].includes(a.product)?2:0),0);
  const m=g.marketingSupply.find(m=>m.id===a.tileId),cm=campaignShape(m,a),houses=campaignHouses(g.board,cm);
  return capable?30+Math.min(capable,houses.length)*7-houses.reduce((n,h)=>n+Math.min(8,chainDistance(g,p,h.cells)),0): -20;
 }
 if(a.type==='produce'){const demand=g.board.houses.reduce((n,h)=>n+h.demand.filter(k=>k===a.product).length,0);return 30+demand*8-p.inventory[a.product];}
 if(a.type==='next')return 0;return 10;
}
export function chooseAction(observation,id,level='normal'){
 const profile=LEVELS[level];if(!profile?.available)throw new Error('该 AI 档位尚未实现');
 const p=observation.players.find(p=>p.id===id);
 // The bot sees exactly the public projection. It must never access room secrets or other submissions.
 const g=structuredClone(observation);g.submissions={};
 if(g.phase==='restructure')for(const q of g.players)for(const e of q.employees)if(e.status==='available')e.status='beach';
 const candidates=candidateActions(g,id),scored=[];
 for(const a of candidates){try{applyAction(g,id,a);scored.push({a,value:score(g,p,a)});}catch{/* reject through authoritative rules */}}
 if(!scored.length)throw new Error(`AI 无合法候选：${g.phase}`);
 if(level==='easy'){
   // A small scripted policy: one-step evaluation only, no opponent response simulation.
   if(g.phase==='work'&&WORK_STEPS[g.workStep]==='train')return scored.find(x=>x.a.type==='next')?.a??scored[0].a;
   if(g.phase==='reserve')return scored.find(x=>x.a.value===100).a;
   if(g.phase==='setup')return scored[(g.round+g.order.indexOf(id)*7)%scored.length].a;
 }
 scored.sort((a,b)=>b.value-a.value);return scored[0].a;
}
