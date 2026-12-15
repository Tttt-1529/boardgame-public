import {CARDS,PRODUCTS} from './catalog.mjs';
import {validateOrg} from './game.mjs';
import {forecast} from './ai-sales.mjs';
import {promotions} from './catalog.mjs';
const has=(p,k)=>p.milestones[k]!==undefined;
// Bounded local beam. Seeds preserve the development plans, then explore staff
// swaps and complete-menu pairs missing from the six fixed sort orders.
export function revenueOrganizations(g,p,seeds,{budget=100,width=6}={}){
 const available=p.employees.filter(e=>e.status!=='busy'&&!e.virtual),staff=available.filter(e=>!CARDS[e.kind].slots),managerSets=new Map();
 for(const seed of seeds){const ids=seed.org.filter(x=>available.some(e=>e.id===x.id&&CARDS[e.kind].slots)).map(x=>x.id).sort();managerSets.set(ids.join(','),ids);}
 const layout=(managers,ids)=>{const org=managers.map(id=>({id,parent:'ceo'})),slots=Array(Math.max(0,g.ceoSlots-managers.length)).fill('ceo');for(const id of managers)slots.push(...Array(CARDS[p.employees.find(e=>e.id===id).kind].slots).fill(id));ids.forEach((id,i)=>{if(i<slots.length)org.push({id,parent:slots[i]});});return org;};
 const memo=new Map();
 const score=org=>{const key=JSON.stringify([...org].sort((a,b)=>a.id.localeCompare(b.id)));if(memo.has(key))return memo.get(key);if(memo.size>=budget||!validateOrg(g,p,org).valid)return null;
  const ids=new Set(org.map(x=>x.id)),copy={...p,employees:p.employees.map(e=>({...e,status:e.status==='busy'?'busy':ids.has(e.id)?'work':'beach'}))};
  const income=forecast({...g,players:g.players.map(o=>o.id===p.id?copy:o)}),on=copy.employees.filter(e=>e.status==='work');let future=0;
  for(const e of on){const c=CARDS[e.kind];if(c.train){const trainees=copy.employees.filter(t=>t.status==='beach'&&promotions[t.kind].length);future+=trainees.length?(has(p,'train')?3:14)+c.train*2:-8;}if(c.recruit)future+=Math.max(0,6-g.round)*c.recruit*1.5;}
  const row={type:'restructure',org,score:income[p.id]+future};memo.set(key,row);return row;
 };
 let beam=seeds.map(s=>score(s.org)).filter(Boolean).sort((a,b)=>b.score-a.score).slice(0,width);
 // Demand combinations supply seeds for complementary two-worker menus, where
 // replacing just one waitress would initially lose tips and stall hill climbing.
 for(const managers of [...managerSets.values()].slice(0,4)){
  const capacity=g.ceoSlots-managers.length+managers.reduce((n,id)=>n+CARDS[p.employees.find(e=>e.id===id).kind].slots,0);
  const relevant=staff.filter(e=>CARDS[e.kind].produce||CARDS[e.kind].drinks||CARDS[e.kind].price).slice(0,14);
  for(let i=0;i<relevant.length;i++)for(let j=i+1;j<relevant.length;j++){
   const ids=[relevant[i].id,relevant[j].id];for(const e of staff.filter(e=>e.kind==='waitress'))if(ids.length<capacity)ids.push(e.id);const row=score(layout(managers,ids));if(row)beam.push(row);
  }
 }beam=beam.sort((a,b)=>b.score-a.score).slice(0,width);
 for(let depth=0;depth<3&&memo.size<budget;depth++){const next=[...beam];
  for(const row of beam){const managers=row.org.filter(x=>CARDS[p.employees.find(e=>e.id===x.id).kind].slots).map(x=>x.id),ids=row.org.filter(x=>!managers.includes(x.id)).map(x=>x.id),capacity=g.ceoSlots-managers.length+managers.reduce((n,id)=>n+CARDS[p.employees.find(e=>e.id===id).kind].slots,0);
   for(const e of staff.filter(e=>!ids.includes(e.id))){const sets=ids.length<capacity?[[...ids,e.id]]:ids.map(id=>ids.map(v=>v===id?e.id:v));for(const chosen of sets){const candidate=score(layout(managers,chosen));if(candidate)next.push(candidate);}}
   for(const id of ids){const candidate=score(layout(managers,ids.filter(v=>v!==id)));if(candidate)next.push(candidate);}
  }beam=[...new Map(next.map(r=>[JSON.stringify(r.org),r])).values()].sort((a,b)=>b.score-a.score).slice(0,width);
 }
 return [...memo.values()].sort((a,b)=>b.score-a.score).slice(0,8).map(({score,...a})=>a);
}
