import test from 'node:test';
import assert from 'node:assert/strict';
import { applyAction,createGame,grant,award,wages } from '../engine/game.mjs';
import { CARDS,WORK_STEPS,promotions } from '../engine/catalog.mjs';
import { trainingOptions } from '../engine/interaction.mjs';

function start(phase='work'){
 const g=createGame([{id:'a'},{id:'b'}],{seed:47});
 Object.assign(g,{phase,round:3,order:['a','b'],workPlayer:0,workStep:WORK_STEPS.indexOf('train')});return g;
}
const row=(g,id='a')=>g.players.find(p=>p.id===id);
function staff(g,kind,status='beach',id='a'){const e=grant(g,row(g,id),kind);e.status=status;return e;}
const campaign=(g,e,id=7)=>g.campaigns.push({id,kind:'mailbox',owner:'a',employee:e.id,product:'burger',cells:[[0,0]],eternal:false,remaining:2});
const pay=(g,fire,id='a')=>applyAction(g,id,{type:'pay',fire});

test('同一发薪选择不受解雇顺序影响，忙碌者离职广告继续',()=>{
 const g=start('payday'),paid=staff(g,'campaign_manager','busy'),cook=staff(g,'burger_cook');
 campaign(g,paid);
 assert.throws(()=>pay(g,[paid.id]),/先解雇/);
 const a=pay(g,[cook.id,paid.id]);assert.deepEqual(pay(g,[paid.id,cook.id]),a);
 assert.equal(a.campaigns[0].employee,null);assert.equal(a.campaigns[0].remaining,2);assert.equal(row(a).lastSalary,0);
 assert.equal(row(g).employees.length,2);assert.equal(g.campaigns[0].employee,paid.id);
});
test('免薪忙碌实习生不能借其他广告欠薪提前释放',()=>{
 const g=start('payday'),free=staff(g,'marketing_trainee','busy'),paid=staff(g,'campaign_manager','busy');
 campaign(g,free);campaign(g,paid,8);
 assert.throws(()=>pay(g,[free.id,paid.id]),/无工资/);
 const a=pay(g,[paid.id]);assert.equal(a.campaigns[0].employee,free.id);assert.equal(a.campaigns[1].employee,null);
});
test('培训仅发生在沙滩；多名讲师叠加需里程碑，空中间牌不阻碍',()=>{
 const g=start(),a=staff(g,'trainer','work'),b=staff(g,'trainer','work'),c=staff(g,'trainer'),e=staff(g,'management_trainee');
 const act=(state,path,trainers)=>applyAction(state,'a',{type:'train',employee:e.id,path,trainers});
 const path=['junior_vp','vice_president'];
 assert.deepEqual(promotions.trainer,[]);assert.deepEqual(promotions.coach,[]);
 assert.deepEqual(promotions.vice_president.filter(x=>x==='guru'),['guru']);
 assert.deepEqual(promotions.hr_director,[]);
 assert.throws(()=>act(g,path,[a.id,b.id]),/叠加/);assert.throws(()=>act(g,path.slice(0,1),[c.id]),/不在岗/);
 const one=act(g,path.slice(0,1),[a.id]);assert.equal(row(one).employees.find(x=>x.id===e.id).status,'beach');
 assert.throws(()=>act(one,path.slice(1),[b.id]),/叠加/);
 g.stock.junior_vp=0;
 const guru=staff(g,'guru','work'),triple=act(g,[...path,'senior_vp'],[guru.id,guru.id,guru.id]);
 assert.equal(row(triple).employees.find(x=>x.id===e.id).kind,'senior_vp');
 award(g,row(g),'salary20');
 assert(trainingOptions(g,row(g),e).some(x=>x.path.join(',')===path.join(',')));
 assert.equal(row(act(g,path,[a.id,b.id])).employees.find(x=>x.id===e.id).kind,'vice_president');
});
test('CFO 首次 $100 不叠加：当轮 3+2，必须解雇，下一轮 CEO 才接任',()=>{
 const g=start('dinner'),cfo=staff(g,'cfo','work');staff(g,'waitress','work');row(g).cash=95;
 const reached=applyAction(g,'a',{type:'resolve'});
 assert.equal(row(reached).cash,100);assert.equal(row(reached).lastIncome,5);assert.equal(row(reached).milestones.cash100,3);
 assert.throws(()=>pay(reached,[]),/必须解雇 CFO/);
 const next=pay(reached,[cfo.id]);Object.assign(next,{round:4,phase:'dinner'});
 assert.equal(row(applyAction(next,'a',{type:'resolve'})).lastIncome,5);
 next.phase='work';const teacher=staff(next,'trainer','work'),e=staff(next,'senior_vp');
 assert.throws(()=>applyAction(next,'a',{type:'train',employee:e.id,path:['cfo'],trainers:[teacher.id]}),/不能再培训 CFO/);
});
test('工资折扣与实付里程碑；x1 是每家持有上限，公共库存另算',()=>{
 const g=start('payday');g.players.forEach(p=>p.cash=100);
 for(let j=0;j<4;j++){staff(g,'burger_cook',j%2?'work':'beach');staff(g,'pizza_cook',j%2?'work':'beach','b');}
 award(g,row(g),'train');assert.equal(wages(g,row(g)),5);assert.equal(wages(g,row(g,'b')),20);
 const state=pay(pay(g,[]),[],'b');assert.equal(row(state).milestones.salary20,undefined);assert.equal(row(state,'b').milestones.salary20,3);
 assert.equal(state.bank,g.bank+25);assert.equal(CARDS.pricing_manager.salary,0);
 const x=createGame(['a','b','c','d'].map(id=>({id})));
 assert.equal(x.stock.brand_director,2);
 staff(x,'brand_director');assert.throws(()=>staff(x,'brand_director'),/每人/);
 staff(x,'brand_director','beach','b');assert.equal(x.stock.brand_director,0);
});
test('永久广告及同轮共享：低编号先落，满需求不丢；有限广告照常结束',()=>{
 const g=start('marketing');
 const x=staff(g,'marketing_trainee','busy'),y=staff(g,'campaign_manager','busy','b');
 award(g,row(g),'billboard');award(g,row(g,'b'),'billboard');
 g.board={width:5,height:5,roads:[],houses:[{id:7,cells:[[1,1]],garden:false,demand:['beer','pizza']},{id:8,cells:[[4,4]],garden:false,demand:['soda']}]};
 g.campaigns=[{id:14,kind:'billboard',owner:'a',employee:x.id,product:'burger',cells:[[1,2]],eternal:true,remaining:null},
  {id:11,kind:'billboard',owner:'b',employee:y.id,product:'lemonade',cells:[[1,0]],eternal:false,remaining:1}];
 const a=applyAction(g,'a',{type:'resolve'});
 assert.deepEqual(a.board.houses.map(h=>h.demand),[['beer','pizza','lemonade'],['soda']]);
 assert.equal(a.campaigns[0].remaining,null);assert.equal(row(a).employees[0].status,'busy');assert.equal(row(a,'b').employees[0].status,'beach');
 const n=applyAction(applyAction(a,'a',{type:'cleanup',keep:{}}),'b',{type:'cleanup',keep:{}});
 assert.equal(n.closed.billboard,true);assert.equal(n.round,4);
 assert.equal(award(n,{milestones:{}},'billboard'),false);
});

test('住宅用单价加距离而不是整单加距离；未吃齐不消需求，花园不翻倍营销奖金',()=>{
 const g=start('dinner');g.closed.lower=true;
 g.board={width:15,height:5,roads:Array.from({length:15},(_,x)=>x+',2'),drinks:[],
  houses:[{id:1,cells:[[0,3]],garden:true,demand:['burger','burger','beer']},{id:2,cells:[[1,3]],garden:false,demand:['pizza','soda']}]};
 const a=row(g),b=row(g,'b');
 a.restaurants=[{x:0,y:0,door:2,open:true}];b.restaurants=[{x:10,y:0,door:2,open:true}];
 a.inventory.burger=b.inventory.burger=2;a.inventory.beer=b.inventory.beer=1;
 award(g,a,'burger_marketed');staff(g,'pricing_manager','work','b');
 const state=applyAction(g,'a',{type:'resolve'}),[served,unserved]=state.lastDinnerAudit.houses;
 assert.deepEqual(served.offers.map(x=>[x.unitPrice,x.distance,x.total]),[[10,0,10],[9,2,11]]);
 assert(9*3+2<10*3,'整单加距离会给出反例中的错误赢家');
 assert.equal(served.winner,'a');assert.equal(served.income,70,'基价双倍，两个汉堡的营销奖各只加 $5');
 assert.deepEqual(state.board.houses[0].demand,[]);
 assert.equal(unserved.winner,null);assert.deepEqual(state.board.houses[1].demand,['pizza','soda']);
});
