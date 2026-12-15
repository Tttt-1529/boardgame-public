import { CARDS } from './catalog.mjs';
import { marketContext } from './ai-market.mjs';
import {FCM_POLICY_PROFILE} from './learning/policy-profiles.mjs';
export const STRATEGIES=['rush','training','recruit_train','recruit_price','balanced'];
export const STRATEGY_NAMES={rush:'快速营业',training:'培训发展',recruit_train:'招聘与培训',recruit_price:'招聘与降价',balanced:'招聘、培训与降价',counter_menu:'应对需求 · 补齐菜单',counter_price:'应对竞争 · 调整定价'};
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
// Stable per-seat opening inclination; public observations only, never opponent reserves.
export function strategyFor(g,id,{opening}={}){
 const p=g.players.find(p=>p.id===id),kinds=p.employees.map(e=>e.kind),bots=g.players.filter(p=>['expert','master','professional'].includes(p.ai));
 const chosen=opening??(p.ai==='professional'?FCM_POLICY_PROFILE?.opening:undefined);
 let base=chosen??STRATEGIES[hash(`${g.seed}:${id}`)%STRATEGIES.length];
 // Stratify opening preferences within a table; do not coordinate actions or share private data.
 if(!chosen&&bots.length>=2&&bots.some(p=>p.id===id)){
  const trainingSeat=hash(`${g.seed}:training-seat`)%bots.length,index=(bots.findIndex(p=>p.id===id)-trainingSeat+bots.length)%bots.length;
  const others=['rush','recruit_train','recruit_price','balanced'],offset=hash(`${g.seed}:opening-mix`)%others.length;
  base=index===0?'training':others[(offset+index-1)%others.length];
 }
 const market=marketContext(g,id);
 if(g.round>=3&&market.menuGap>0)return 'counter_menu';
 if(g.round>=3&&market.blockedValue>5)return 'counter_price';
 if(g.round>5&&g.bank<70&&g.board.houses.some(h=>h.demand.length))return 'rush';
 if(kinds.includes('guru'))return base==='balanced'?'balanced':'training';
 return base;
}
export function strategyBias(g,p,a,style){
 const early=Math.max(0,1-(g.round-1)/9),owns=k=>p.employees.some(e=>e.kind===k),train=['training','recruit_train','balanced'].includes(style),price=['recruit_price','balanced'].includes(style);
 if(a.type==='reserve'){
  const desired={rush:100,training:300,recruit_train:300,recruit_price:200,balanced:300}[style]??200;
  const houses=g.board.houses.length,spacing=p.restaurants.length?g.players.filter(o=>o.id!==p.id).flatMap(o=>o.restaurants).reduce((n,r)=>n+Math.abs(r.x-p.restaurants[0].x)+Math.abs(r.y-p.restaurants[0].y),0):0;
  return 25-Math.abs(a.value-desired)/4+(a.value/100-1)*(houses<4?3:0)+(spacing<8&&style==='rush'&&a.value===100?6:0);
 }
 if(a.type==='recruit'){
  if(style==='counter_price'&&a.kind==='pricing_manager'&&marketContext(g,p.id).blockedValue>5)return 60;
  if(['counter_menu','counter_price'].includes(style)&&['recruiting_girl','waitress','management_trainee','trainer'].includes(a.kind))return -25;
  if(a.kind==='trainer'&&['recruit_train','balanced'].includes(style)&&owns('recruiting_girl')&&!p.employees.some(e=>CARDS[e.kind].train))return early*125;
  if(a.kind==='recruiting_girl'&&train&&owns('recruiting_girl')&&!p.employees.some(e=>CARDS[e.kind].train))return early*-60;
  if(a.kind==='trainer'&&!p.employees.some(e=>CARDS[e.kind].train))return early*(style==='training'?100:train?65:-35);
  if(a.kind==='recruiting_girl')return early*(style==='training'?-85:style==='rush'?-25:35);
  if(a.kind==='management_trainee'&&train&&owns('trainer')&&!p.employees.some(e=>CARDS[e.kind].slots))return early*110;
  if(a.kind==='pricing_manager'&&price&&!owns('pricing_manager'))return early*(g.round>=3?90:10);
  if(a.kind==='waitress'&&train)return early*-40;
  if(['marketing_trainee','kitchen_trainee'].includes(a.kind)&&style==='rush')return early*40;
 }
 if(a.type==='restructure'&&train){
  const active=new Set(a.org.map(x=>x.id)),teachers=p.employees.filter(e=>active.has(e.id)&&CARDS[e.kind].train);
  const target=p.employees.find(e=>!active.has(e.id)&&e.status!=='busy'&&['management_trainee','junior_vp','vice_president'].includes(e.kind));
  if(teachers.length&&target&&!owns('guru')&&g.stock.guru>0)return early*(style==='training'?65:30);
 }
 if(a.type==='train'&&train){const to=a.path.at(-1);if(['junior_vp','vice_president','guru','coach'].includes(to))return early*(style==='training'?70:40);if(price&&to==='discount_manager')return early*40;}
 return 0;
}
