// Authored DEVELOPMENT opponents, not expert demonstrations or release policy.
// Independent action evaluation: never calls ai-search, ai-value, jointTraining
// or their opening priors. Enumeration/rules/menu forecasting are shared code.
import {CARDS,PRODUCTS,promotions,emptyInventory} from './catalog.mjs';
import {applyAction,validateOrg,wages} from './game.mjs';
import {tacticalCandidates} from './ai-actions.mjs';
import {economicView,companyWithOrg,economicHorizon} from './ai-economy.mjs';
import {forecastOutcome} from './ai-sales.mjs';
import {marketing} from './rules/marketing.mjs';
import {chainDistance} from './board.mjs';
import {trainingContinuations} from './ai-training-plans.mjs';

const definitions=[
 ['rush-market',{growth:0,teaching:0,price:1,reserve:100}],
 ['guru-progression',{growth:1,teaching:2,price:0,reserve:300}],
 ['coach-revenue',{growth:1,teaching:1,price:0,reserve:200}],
 ['hire-market-train',{growth:2,teaching:1,price:0,reserve:200}],
 ['price-pressure',{growth:0,teaching:0,price:2,reserve:200}],
 ['short-bank-cashout',{growth:0,teaching:0,price:0,reserve:100}]
];
export const FCM_DEVELOPMENT_OPPONENTS=Object.freeze(definitions.map(([id,weights])=>Object.freeze({id,revision:2,weights:Object.freeze(weights),qualified:false})));
const own=(g,id)=>g.players.find(p=>p.id===id),has=(p,k)=>p.milestones[k]!==undefined;
const replace=(g,p)=>({...g,players:g.players.map(o=>o.id===p.id?p:o)});
const available=p=>p.employees.filter(e=>e.status!=='busy'&&!e.virtual);
const count=(p,predicate)=>p.employees.filter(predicate).length;
const family=(p,key)=>count(p,e=>!!CARDS[e.kind][key]);

function publicState(observation,id){
 const g=economicView(observation,id);
 // These phase queues are public. No read of sealed orgs, reserve cards, logs,
 // future state, or other actors' training histories (even if passed getters).
 for(const key of ['setupQueue','setupPass','orderQueue','chosenOrder'])g[key]=[...(observation[key]??[])];
 g.setupSecond=!!observation.setupSecond;g.submissions={};
 for(const p of g.players){p.reserve=null;for(const e of p.employees)if(e.status==='available')e.status='beach';}
 return g;
}
const demand=g=>Object.fromEntries(PRODUCTS.map(k=>[k,g.board.houses.reduce((n,h)=>n+h.demand.filter(x=>x===k).length,0)]));
const goalValue=(kind,style)=>style.teaching===2?({management_trainee:8,junior_vp:24,vice_president:52,guru:100}[kind]??0):style.teaching===1?({management_trainee:8,junior_vp:26,coach:65}[kind]??0):0;
const goalOwned=(p,style)=>p.employees.some(e=>e.kind===(style.teaching===2?'guru':'coach'));
function priority(g,p,e,style){
 const c=CARDS[e.kind],needs=demand(g),food=needs.burger+needs.pizza,late=g.breaks>0&&g.bank<=30;
 if(c.train){const targets=available(p).some(x=>x.id!==e.id&&promotions[x.kind].length)||food>0&&g.stock.kitchen_trainee>0;return targets&&!late?(style.teaching?48+c.train*7:8):0;}
 if(c.recruit)return !late&&p.employees.length<13?(style.growth?46+c.recruit*3:12):0;
 if(c.produce)return 35+c.produce*2+Math.max(...(c.product?[c.product]:['burger','pizza']).map(k=>needs[k]*8));
 if(c.drinks)return 16+['beer','soda','lemonade'].reduce((n,k)=>n+needs[k]*7,0);
 if(c.marketing)return !late&&family(p,'produce')&&!g.campaigns.some(m=>m.owner===p.id)?55:4;
 if(c.price<0)return food?12+style.price*15:0;
 if(c.price>0)return food&&style.price===0?5:0;
 if(e.kind==='waitress')return 28;
 if(e.kind==='cfo')return (p.lastIncome??0)>20?55:0;
 return 0;
}
// A separately authored slot constructor. Excluding a career target is an
// explicit legal candidate, not a claim a manager can occupy a subordinate slot.
export function developmentOrganizations(g,p,style){
 const staff=available(p),out=[];
 const targets=staff.filter(e=>!CARDS[e.kind].train&&promotions[e.kind].length).sort((a,b)=>goalValue(b.kind,style)-goalValue(a.kind,style)||a.kind.localeCompare(b.kind));
 for(const mode of ['policy','sales','teaching'])for(const excluded of [null,...targets.slice(0,4)]){
  const remaining=staff.filter(e=>e.id!==excluded?.id),managers=remaining.filter(e=>CARDS[e.kind].slots).sort((a,b)=>CARDS[b.kind].slots-CARDS[a.kind].slots||a.kind.localeCompare(b.kind));
  const rest=remaining.filter(e=>!CARDS[e.kind].slots).map(e=>({e,score:priority(g,p,e,mode==='sales'?{...style,growth:0,teaching:0}:mode==='teaching'?{...style,teaching:style.teaching||1}:style)})).filter(row=>row.score>0).sort((a,b)=>b.score-a.score||a.e.kind.localeCompare(b.e.kind));
  const chosen=[];let slots=g.ceoSlots;
  for(const m of managers){if(chosen.length>=g.ceoSlots||slots-chosen.length>=rest.length)break;chosen.push(m);slots+=CARDS[m.kind].slots;}
  const org=chosen.map(e=>({id:e.id,parent:'ceo'})),parents=Array(g.ceoSlots-chosen.length).fill('ceo');
  for(const e of chosen)parents.push(...Array(CARDS[e.kind].slots).fill(e.id));
  rest.slice(0,parents.length).forEach(({e},i)=>org.push({id:e.id,parent:parents[i]}));out.push({type:'restructure',org});
 }
 out.push({type:'restructure',org:[]});
 return [...new Map(out.filter(a=>validateOrg(g,p,a.org).valid).map(a=>[a.org.map(x=>x.id).sort().join(','),a])).values()];
}
function credit(p){return p.employees.filter(e=>e.status==='work'&&CARDS[e.kind].salaryCredit).reduce((n,e)=>n+5*Math.max(0,CARDS[e.kind].recruit-(p.usage[e.id]??0)),0);}
function roleOptions(g,p,style){
 if(g.breaks>0&&g.bank<=30)return 0;
 const food=family(p,'produce'),ads=family(p,'marketing'),teachers=family(p,'train'),managers=family(p,'slots'),hires=family(p,'recruit');
 let value=Math.min(food,2)*7+Math.min(ads,1)*(food?13:3)+Math.min(managers,2)*(p.employees.length>3?8:2);
 if(style.growth)value+=Math.min(hires,2)*(g.round<4?12:3);
 if(style.teaching&&(style.teaching!==2||g.stock.guru>0||p.employees.some(e=>e.kind==='guru'))){
  const targets=goalOwned(p,style)?[]:available(p).filter(e=>!CARDS[e.kind].train&&goalValue(e.kind,style)>0);
  // No free career award for a lone unused teacher, nor for unavailable goals.
  if(teachers&&targets.length)value+=Math.max(...targets.map(e=>goalValue(e.kind,style)))*.45+Math.min(teachers,1)*8;
  if(p.employees.some(e=>e.kind===(style.teaching===2?'guru':'coach')))value+=18;
 }
 return value;
}
function nextScene(g,outcome){
 const next=publicState(g,'');for(const h of next.board.houses)if(outcome.served.some(row=>row.houseId===h.id))h.demand=[];
 for(const p of next.players){
  p.cash=Math.max(0,p.cash+outcome.money[p.id]-wages(g,{...p,salaryCredit:credit(p)}));
  for(const [key,r] of Object.entries(p.milestones))if(r===g.round)next.closed[key]=true;
 }
 marketing(next);
 for(const p of next.players){
  // Bounded no-retained-inventory scenario; no invented freezer purchases.
  p.inventory=emptyInventory();p.usage={};p.trained={};p.salaryCredit=0;p.hiredRound=0;
  for(const e of p.employees)if(e.status!=='busy')e.status='beach';
 }
 next.round++;next.ceoSlots=next.nextCeoSlots??next.ceoSlots;next.phase='restructure';return next;
}
function earningValue(g,id,style){
 const p=own(g,id),outcome=forecastOutcome(g),pay=wages(g,{...p,salaryCredit:credit(p)}),gap=Math.max(0,pay-p.cash-outcome.money[id]);
 const ends=g.breaks>0&&Object.values(outcome.money).reduce((n,v)=>n+v,0)>g.bank;
 let future=0;
 if(!gap&&!ends){
  let next=nextScene(g,outcome);
  // Public rival hypotheses. Each rival seeks its OWN sales; no joint target,
  // actual sealed arrangement or assumption of friendly skipped production.
  for(const rival of next.players.filter(o=>o.id!==id)){
   const a=developmentOrganizations(next,rival,{growth:0,teaching:0,price:1})[0];next=replace(next,companyWithOrg(next,rival,a.org));
  }
  const q=own(next,id),options=developmentOrganizations(next,q,style).slice(0,4);
  future=Math.max(...options.map(a=>{const arranged=companyWithOrg(next,q,a.org),scene=replace(next,arranged);return forecastOutcome(scene).money[id]-wages(scene,arranged);}),0);
 }
 return outcome.money[id]-pay+.65*future-gap*20+(!gap&&!ends?roleOptions(g,p,style):0);
}
function paidNextScene(g,id,outcome=null){
 // Current pay has ALREADY happened. Do not forecast this dinner again, deduct
 // its salary twice, or invent funding from a later profitable promotion.
 const next=publicState(g,id);
 if(outcome){const served=new Set(outcome.served.map(r=>r.houseId));for(const h of next.board.houses)if(served.has(h.id))h.demand=[];}
 marketing(next);
 for(const p of next.players){p.inventory=emptyInventory();p.usage={};p.trained={};p.salaryCredit=0;p.hiredRound=0;p.restaurants=p.restaurants.map(r=>({...r,open:true}));for(const e of p.employees)if(e.status!=='busy')e.status='beach';for(const [k,r] of Object.entries(p.milestones))if(r===next.round)next.closed[k]=true;}
 next.round++;next.ceoSlots=next.nextCeoSlots??next.ceoSlots;next.phase='restructure';next.ready=[];return next;
}
function salesRivals(g,id){
 for(const p of g.players.filter(o=>o.id!==id)){const org=developmentOrganizations(g,p,{growth:0,teaching:0,price:1})[0].org;g=replace(g,companyWithOrg(g,p,org));}return g;
}
export function developmentPaydayContinuation(g,id,style){
 // Separately authored, bounded business continuation for DEVELOPER opponents.
 // Shared LEGAL enumeration/menu rules, never candidate search/joint/value
 // scores. No badge bonus for owning, losing or re-training a particular role.
 const next=salesRivals(paidNextScene(g,id),id),p=own(next,id),ranked=developmentOrganizations(next,p,style).map(a=>({a,income:forecastOutcome(replace(next,companyWithOrg(next,p,a.org))).money[id]})).sort((a,b)=>b.income-a.income);
 const organizations=[ranked[0]],teaching=ranked.find(row=>companyWithOrg(next,p,row.a.org).employees.some(e=>e.status==='work'&&CARDS[e.kind].train));
 if(teaching&&teaching!==ranked[0])organizations.push(teaching);
 let best=0,evaluated=0;
 for(const row of organizations){const plans=trainingContinuations(next,id,{org:row.a.org,width:8,maxHires:1,maxPromotions:1}).plans;
  for(const plan of plans){
   const outcome=forecastOutcome(plan.state),horizon=economicHorizon(plan.state,outcome);if(horizon.terminal){best=Math.max(best,outcome.money[id]);evaluated++;continue;}
   const funded=publicState(plan.state,id),q=own(funded,id);q.cash+=outcome.money[id];q.salaryCredit=credit(q);q.lastIncome=outcome.money[id];
   if(q.cash>=100&&!has(q,'cash100')&&!funded.closed.cash100)q.milestones.cash100=funded.round;
   funded.phase='payday';funded.ready=[];
   const mandatory=q.employees.filter(e=>e.kind==='cfo'&&has(q,'cash100')).map(e=>e.id),teachers=q.employees.filter(e=>CARDS[e.kind].train&&e.status!=='busy').map(e=>e.id);
   const pays=[{type:'pay',fire:mandatory},{type:'pay',fire:[...new Set([...mandatory,...teachers])]},...tacticalCandidates(funded,id,{wide:false,revenue:false}).filter(a=>a.type==='pay').slice(0,3)];
   for(const a of pays){let paid;try{paid=applyAction(funded,id,a);}catch{continue;}evaluated++;
    const salary=q.cash-own(paid,id).cash,later=salesRivals(paidNextScene(paid,id,outcome),id),r=own(later,id);let future=0;
    if(!horizon.reserveUnknown)for(const org of developmentOrganizations(later,r,style).slice(0,4)){const arranged=companyWithOrg(later,r,org.org),state=replace(later,arranged),income=forecastOutcome(state).money[id];if(r.cash+income>=wages(state,arranged))future=Math.max(future,income-wages(state,arranged));}
    best=Math.max(best,outcome.money[id]-salary+.65*future);
   }
  }
 }
 return {value:best,evaluated,truncated:true,heuristic:true,settlementLabels:false,optimalityCertified:false};
}
function recruitmentScore(g,p,a,style){
 const food=family(p,'produce'),ads=family(p,'marketing'),teachers=family(p,'train'),managers=family(p,'slots'),hires=family(p,'recruit'),late=g.breaks>0&&g.bank<=30;
 if(late)return a.kind==='waitress'?2:-15;
 if(a.kind==='recruiting_girl')return style.growth===2&&!has(p,'hire3')?hires<2?26:0:style.growth&&hires<1?18:-10;
 if(a.kind==='kitchen_trainee')return food<1?22:food<2&&ads?10:-8;
 if(a.kind==='marketing_trainee')return ads<1&&food?24:ads<1?12:-12;
 if(a.kind==='management_trainee')return managers<1&&p.employees.length>=3?18:style.teaching&&teachers&&!p.employees.some(e=>goalValue(e.kind,style)>0)?20:-10;
 if(a.kind==='trainer')return !teachers&&style.teaching&&(style.growth!==2||has(p,'hire3')&&ads>0)&&(p.cash>=10||!g.closed.train)&&p.employees.some(e=>promotions[e.kind].length)?18:-15;
 if(a.kind==='pricing_manager')return style.price&&food&&count(p,e=>CARDS[e.kind].price<0)<style.price?14:-8;
 if(a.kind==='errand_boy')return g.board.drinks.length&&g.board.houses.some(h=>h.demand.some(k=>!['burger','pizza'].includes(k)))&&!family(p,'drinks')?18:-10;
 return a.kind==='waitress'?count(p,e=>e.kind==='waitress')<1?8:-8:0;
}
export function chooseDevelopmentFCMAction(observation,id,policyId){
 const definition=FCM_DEVELOPMENT_OPPONENTS.find(p=>p.id===policyId);if(!definition)throw Error('Unknown developer FCM policy');
 const g=publicState(observation,id),p=own(g,id),style=definition.weights;if(!p)throw Error('Unknown developer actor');
 const candidates=g.phase==='restructure'?developmentOrganizations(g,p,style):tacticalCandidates(g,id,{wide:false,economy:true,revenue:false});
 const scored=[];
 for(const a of candidates){let after;try{after=applyAction(g,id,a);}catch{continue;}let score=0;
  if(a.type==='restructure'){
   const scene=replace(g,companyWithOrg(g,p,a.org));
   for(const rival of scene.players.filter(o=>o.id!==id)){const org=developmentOrganizations(scene,rival,{growth:0,teaching:0,price:1})[0].org;scene.players=scene.players.map(o=>o.id===rival.id?companyWithOrg(g,rival,org):o);}
   score=earningValue(scene,id,style);
   const q=own(scene,id),canTrain=q.employees.some(e=>e.status==='work'&&CARDS[e.kind].train),targets=q.employees.filter(e=>e.status==='beach');
   if(canTrain&&!goalOwned(p,style))score+=Math.max(0,...targets.map(e=>goalValue(e.kind,style)*.5));
   // Recruiters occupy real slots; only a real pending hire3 race adds tempo.
   if(style.growth===2&&!has(p,'hire3')&&!g.closed.hire3)score+=Math.min(2,count(q,e=>e.status==='work'&&CARDS[e.kind].recruit))*12;
  }else if(g.phase==='work'){
   score=earningValue(after,id,style);
   if(a.type==='recruit')score+=recruitmentScore(g,p,a,style);
   if(a.type==='train'){
    const q=own(after,id),target=a.path.at(-1),before=p.employees.find(e=>e.id===a.employee);
    if(!goalOwned(p,style)&&!(g.breaks>0&&g.bank<=30)&&wages(after,q)<=q.cash+forecastOutcome(after).money[id])score+=(goalValue(target,style)-goalValue(before.kind,style))*.8;
   }
  }else if(a.type==='pay')score=own(after,id).cash+.65*developmentPaydayContinuation(after,id,style).value;
  else if(a.type==='reserve')score=a.value===style.reserve?1:0;
  else if(a.type==='placeRestaurant'){
   const q=own(after,id);score=-g.board.houses.reduce((n,h)=>n+Math.min(12,chainDistance(after,q,h.cells)),0);
  }else if(a.type==='order')score=-a.position;
  scored.push({a,score});
 }
 if(!scored.length)throw Error('No legal developer action: '+g.phase);
 scored.sort((a,b)=>b.score-a.score);return scored[0].a;
}

// Every style is covered at 2/3/4/5 players in DEVELOPMENT only. One authored
// rival; any remaining rivals still use the immutable v53 implementation.
export function fcmDevelopmentCurriculum(){return FCM_DEVELOPMENT_OPPONENTS.flatMap((policy,index)=>[2,3,4,5].map(count=>({family:100+index*4+count-2,count,policyId:policy.id})));}
