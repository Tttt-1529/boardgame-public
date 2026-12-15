import {RESOURCES} from './data.mjs';
import {fits,powerPlans,resourcePrice} from './game.mjs';

// Suggest only a quantity the player can actually pay for and store. Among
// those, prefer the smallest purchase that unlocks additional generation.
export function suggestFuelPurchase(g,p){
 const currentPower=Math.max(0,...powerPlans(p).map(plan=>plan.power));
 const affordable=[];
 for(const resource of RESOURCES){
  let first=null,unlock=null;
  for(let quantity=1;quantity<=g.resources[resource];quantity++){
   const cost=resourcePrice(g,resource,quantity);
   if(cost>p.cash)break;
   const fuel={...p.fuel,[resource]:p.fuel[resource]+quantity};
   if(!fits(p.plants,fuel))break;
   const option={resource,quantity,unitPrice:resourcePrice(g,resource,1),cost};
   first??=option;
   if(Math.max(0,...powerPlans({...p,fuel}).map(plan=>plan.power))>currentPower){unlock=option;break;}
  }
  if(first)affordable.push({first,unlock});
 }
 const candidates=affordable.filter(item=>item.unlock).map(item=>item.unlock);
 if(!candidates.length)candidates.push(...affordable.map(item=>item.first));
 candidates.sort((a,b)=>a.unitPrice-b.unitPrice||a.cost-b.cost||RESOURCES.indexOf(a.resource)-RESOURCES.indexOf(b.resource));
 const choice=candidates[0];
 return choice?{resource:choice.resource,quantity:choice.quantity}:null;
}
