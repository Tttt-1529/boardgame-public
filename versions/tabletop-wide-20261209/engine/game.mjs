import { RuleError, requireRule, int, has, working, active, log } from './rules/support.mjs';
import { grant, removeEmployee, validateOrg, trainEmployee, virtualTrainingFeasible } from './rules/employees.mjs';
import { award } from './rules/milestones.mjs';
import { price, payIncome, dinner } from './rules/dinner.mjs';
import { wages } from './rules/payroll.mjs';
import { cleanup } from './rules/inventory.mjs';
import { startCampaign, marketing } from './rules/marketing.mjs';
import { produce } from './rules/production.mjs';
import { develop, expand } from './rules/expansion.mjs';
export { RuleError, grant, award, validateOrg, trainEmployee, price, dinner, wages, marketing, cleanup };
import { CARDS, promotions, PRODUCTS, MILESTONES, emptyInventory, stockFor, WORK_STEPS } from './catalog.mjs';
import { randomBoard, marketingSupply, rect, key, same, tile, adjacent, crossing, inside, road, restaurantCells, entrances, validRestaurant, restaurantPlacementError, chainDistance, emptyArea, campaignHouses } from './board.mjs';

function shuffled(a,seed){let z=(seed>>>0)||1;const rnd=()=>{z^=z<<13;z^=z>>>17;z^=z<<5;return (z>>>0)/4294967296;};for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}

export function createGame(players,{seed=1,mode='fixture'}={}){
  requireRule(mode==='fixture','正式模式尚未解锁：地图和组件清单需完成实体核验');
  requireRule(players.length>=2&&players.length<=5,'需要 2–5 名玩家');
  requireRule(new Set(players.map(p=>p.id)).size===players.length,'玩家身份不能重复');
  const order=shuffled(players.map(p=>p.id),seed);
  return {version:1,ruleset:'splotter-base-2015-third-print',componentStatus:'fixture-unverified',marketingGeometryVersion:2,mode,seed,round:1,phase:'setup',ceoSlots:3,nextCeoSlots:3,bank:players.length*50,breaks:0,stock:stockFor(players.length),nextId:1,board:randomBoard(players.length,seed),marketingSupply:marketingSupply(players.length),campaigns:[],closed:{},submissions:{},ready:[],order,setupQueue:[...order].reverse(),setupPass:[],setupSecond:false,orderQueue:[],chosenOrder:[],workPlayer:0,workStep:0,log:[],players:players.map(p=>({id:p.id,name:p.name??p.id,ai:p.ai??null,cash:0,inventory:emptyInventory(),employees:[],restaurants:[],milestones:{},reserve:null,usage:{},trained:{},salaryCredit:0}))};
}
function reveal(g){
  for(const p of g.players){const org=g.submissions[p.id],validation=validateOrg(g,p,org);p.org=validation.valid?org:[];if(!validation.valid)log(g,`${p.name} 组织不合法，所有员工回到沙滩`);
    for(const e of p.employees)if(e.status!=='busy')e.status=p.org.some(a=>a.id===e.id)?'work':'beach';
    p.openSlots=(validation.valid?validation.open:g.ceoSlots)+(has(p,'airplane')?2:0);p.usage={};p.trained={};p.salaryCredit=0;
    for(const e of working(p)){const milestone={pricing_manager:'lower',discount_manager:'lower',errand_boy:'errand',cart_operator:'cart',waitress:'waitress'}[e.kind];if(milestone)award(g,p,milestone);}
  }
  g.orderQueue=[...g.order].sort((a,b)=>g.players.find(p=>p.id===b).openSlots-g.players.find(p=>p.id===a).openSlots);g.chosenOrder=Array(g.players.length).fill(null);g.submissions={};g.phase='order';log(g,'全部组织已公开，按空槽数选择行动顺位');
}
function finishRound(g){
  for(const p of g.players){for(const [m,r] of Object.entries(p.milestones))if(r===g.round)g.closed[m]=true;for(const r of p.restaurants)r.open=true;for(const e of p.employees)if(e.status!=='busy')e.status='beach';}
  g.ceoSlots=g.nextCeoSlots;g.round++;g.phase='restructure';g.ready=[];g.submissions={};log(g,`第 ${g.round} 轮开始`);
}
export function actorIds(g){
  if(g.phase==='setup')return [g.setupQueue[0]];
  if(g.phase==='reserve')return g.players.filter(p=>p.reserve===null).map(p=>p.id);
  if(g.phase==='restructure')return g.players.filter(p=>!g.submissions[p.id]).map(p=>p.id);
  if(g.phase==='order')return [g.orderQueue[0]];
  if(g.phase==='work')return [g.order[g.workPlayer]];
  if(['payday','cleanup'].includes(g.phase))return g.players.filter(p=>!g.ready.includes(p.id)).map(p=>p.id);
  if(['dinner','marketing'].includes(g.phase))return g.players.map(p=>p.id);return [];
}
export function applyAction(state,playerId,a){
  const g=structuredClone(state),p=g.players.find(p=>p.id===playerId);requireRule(p,'不是本局玩家');if(a?.type==='withdrawRestructure'){requireRule(g.phase==='restructure'&&Object.hasOwn(g.submissions,p.id),'只能在重组尚未全部提交时撤回自己的已提交组织');delete g.submissions[p.id];log(g,`${p.name} 撤回重组，正在重新安排`);return g;}requireRule(actorIds(g).includes(playerId),'当前须等待其他玩家');requireRule(a&&typeof a.type==='string','无效操作');
  if(g.phase==='setup'){
    requireRule(a.type==='placeRestaurant'||a.type==='pass','请选择餐厅位置');if(a.type==='pass'){requireRule(!g.setupSecond,'第二轮选址不能再跳过');g.setupPass.push(p.id);}else{const r={x:a.x,y:a.y,door:a.door,id:`r${g.nextId++}`,open:true};const error=restaurantPlacementError(g,p,r,true);requireRule(!error,error);p.restaurants.push(r);log(g,`${p.name} 放置首家餐厅`);}g.setupQueue.shift();if(!g.setupQueue.length){if(g.setupPass.length&&!g.setupSecond){g.setupSecond=true;g.setupQueue=g.order.filter(id=>g.setupPass.includes(id));}else g.phase='reserve';}
  }else if(g.phase==='reserve'){
    requireRule(a.type==='reserve'&&[100,200,300].includes(a.value),'储备请选择 $100 / $200 / $300');p.reserve=a.value;if(g.players.every(p=>p.reserve!==null))g.phase='restructure';
  }else if(g.phase==='restructure'){
    requireRule(a.type==='restructure'&&Array.isArray(a.org),'请提交组织架构');requireRule(a.org.length<=p.employees.length&&a.org.every(x=>x&&typeof x.id==='string'&&typeof x.parent==='string'),'组织架构格式错误');g.submissions[p.id]=a.org;if(g.players.every(p=>g.submissions[p.id]))reveal(g);
  }else if(g.phase==='order'){
    requireRule(a.type==='order'&&int(a.position,0,g.players.length-1)&&g.chosenOrder[a.position]===null,'顺位已被选择或无效');g.chosenOrder[a.position]=p.id;g.orderQueue.shift();if(!g.orderQueue.length){g.order=g.chosenOrder;g.phase='work';g.workPlayer=0;g.workStep=0;}
  }else if(g.phase==='work'){
    const step=WORK_STEPS[g.workStep];if(a.type==='next'){
      if(step==='train')requireRule(!p.employees.some(e=>e.virtual),'库存为空时招聘的员工必须在本培训阶段晋升');
      if(++g.workStep>=WORK_STEPS.length){p.salaryCredit=working(p).filter(e=>CARDS[e.kind].salaryCredit).reduce((n,e)=>n+(CARDS[e.kind].recruit-(p.usage[e.id]??0))*5,0);g.workStep=0;if(++g.workPlayer>=g.order.length)g.phase='dinner';}
    }else if(step==='recruit'&&a.type==='recruit'){
      requireRule(CARDS[a.kind]?.entry,'只能直接招聘入门员工');const recruiter=a.recruiter??'ceo',cap=recruiter==='ceo'?1:CARDS[active(p,recruiter).kind].recruit??0;requireRule((p.usage[recruiter]??0)<cap,'招聘次数已用完');
      const virtual=g.stock[a.kind]===0;requireRule(!virtual||working(p).some(e=>CARDS[e.kind].train),'该牌库存为空，且没有培训能力');grant(g,p,a.kind,{virtual});p.usage[recruiter]=(p.usage[recruiter]??0)+1;p.hiredRound=(p.hiredRound??0)+1;if(p.hiredRound>=3)award(g,p,'hire3');log(g,`${p.name} 招聘 ${CARDS[a.kind].name}`);
    }else if(step==='train'&&a.type==='train')trainEmployee(g,p,a);
    else if(step==='campaign'&&a.type==='campaign')startCampaign(g,p,a);
    else if(step==='produce'&&a.type==='produce')produce(g,p,a);
    else if(step==='develop'&&a.type==='develop')develop(g,p,a);
    else if(step==='restaurant'&&a.type==='expand')expand(g,p,a);
    else throw new RuleError('行动不属于当前子阶段');
  }else if(g.phase==='dinner'){requireRule(a.type==='resolve','请结算晚餐');dinner(g);}
  else if(g.phase==='payday'){
    requireRule(a.type==='pay'&&Array.isArray(a.fire??[]),'请提交发薪选择');const fire=a.fire??[];requireRule(new Set(fire).size===fire.length,'不能重复解雇');
    for(const id of fire){const e=p.employees.find(e=>e.id===id);requireRule(e,'员工不存在');if(e.status==='busy'){requireRule(!has(p,'billboard'),'永久营销人员不能解雇');requireRule(wages(g,p)>p.cash&&!p.employees.some(x=>x.status!=='busy'&&CARDS[x.kind].salary>0),'只有先解雇所有其他带薪员工后仍无力支付，才可强制解雇 busy 员工');}removeEmployee(g,p,e);}
    requireRule(!has(p,'cash100')||!p.employees.some(e=>e.kind==='cfo'),'首次 $100 后必须解雇 CFO');const amount=wages(g,p);requireRule(p.cash>=amount,'现金不足，请先选择解雇员工');p.cash-=amount;g.bank+=amount;p.lastSalary=amount;if(amount>=20)award(g,p,'salary20');g.ready.push(p.id);log(g,`${p.name} 支付工资 $${amount}`);if(g.ready.length===g.players.length){g.phase='marketing';g.ready=[];}
  }else if(g.phase==='marketing'){requireRule(a.type==='resolve','请结算营销');marketing(g);}
  else if(g.phase==='cleanup'){requireRule(a.type==='cleanup','请选择保留库存');cleanup(g,p,a.keep??{});g.ready.push(p.id);if(g.ready.length===g.players.length){for(const p of g.players)p.hiredRound=0;finishRound(g);}}
  for(const player of g.players)requireRule(virtualTrainingFeasible(g,player),'空牌堆招聘必须保留可完成的当轮晋升路线和培训点');
  return g;
}
export function viewFor(state,id){
  const g=structuredClone(state),viewer=g.players.find(p=>p.id===id);g.pendingPlayers=actorIds(state);
  const seeReserves=state.breaks>0||(viewer&&has(viewer,'cash20'));
  for(const p of g.players){if(p.id!==id&&!seeReserves)delete p.reserve;if(g.phase==='restructure'){delete p.org;for(const e of p.employees)if(e.status!=='busy')e.status='available';}if(p.id!==id)delete p.trained;}
  g.mySubmission=state.submissions?.[id]??null;g.submitted=Object.keys(g.submissions??{});delete g.submissions;return g;
}
