// Rules: Splotter base game, 3rd printing, printed page 5. No inferred promotion edges.
const c=(name,group,options={})=>({name,group,salary:5,entry:false,unique:false,slots:0,...options});
export const CARDS={
  waitress:c('服务员','service',{entry:true,salary:0,tips:3}),
  management_trainee:c('管理培训生','management',{entry:true,salary:0,slots:2}),
  junior_vp:c('初级副总裁','management',{slots:3}),
  vice_president:c('副总裁','management',{slots:4}),
  senior_vp:c('高级副总裁','management',{slots:5}),
  executive_vp:c('执行副总裁','management',{slots:10,unique:true}),
  pricing_manager:c('定价经理','price',{entry:true,salary:0,price:-1}),
  luxuries_manager:c('奢侈品经理','price',{price:10,unique:true}),
  discount_manager:c('折扣经理','price',{price:-3}),
  recruiting_girl:c('招聘专员','people',{entry:true,salary:0,recruit:1}),
  recruiting_manager:c('招聘经理','people',{recruit:2,salaryCredit:true}),
  hr_director:c('人力资源总监','people',{recruit:4,salaryCredit:true,unique:true}),
  trainer:c('培训讲师','people',{entry:true,salary:0,train:1}),
  coach:c('培训指导员','people',{train:2}),
  guru:c('培训专家','people',{train:3,unique:true}),
  new_business_developer:c('业务开发员','expansion',{develop:true}),
  local_manager:c('地区经理','expansion',{restaurant:true,range:3}),
  regional_manager:c('区域经理','expansion',{restaurant:true,range:Infinity,unique:true}),
  cfo:c('财务总监','service',{unique:true}),
  errand_boy:c('跑腿伙计','buyer',{entry:true,salary:0,drinks:1}),
  cart_operator:c('手推车操作员','buyer',{drinks:2,range:2}),
  truck_driver:c('卡车司机','buyer',{drinks:3,range:3}),
  zeppelin_pilot:c('飞艇驾驶员','buyer',{drinks:2,range:4,flight:true,unique:true}),
  marketing_trainee:c('营销实习生','marketing',{entry:true,salary:0,marketing:1,duration:2,range:2}),
  campaign_manager:c('营销经理','marketing',{marketing:2,duration:3,range:3}),
  brand_manager:c('品牌经理','marketing',{marketing:3,duration:4,range:Infinity}),
  brand_director:c('品牌总监','marketing',{marketing:4,duration:5,range:Infinity,unique:true}),
  kitchen_trainee:c('厨房学徒','kitchen',{entry:true,salary:0,produce:1}),
  burger_cook:c('汉堡厨师','kitchen',{produce:3,product:'burger'}),
  burger_chef:c('汉堡主厨','kitchen',{produce:8,product:'burger',unique:true}),
  pizza_cook:c('披萨厨师','kitchen',{produce:3,product:'pizza'}),
  pizza_chef:c('披萨主厨','kitchen',{produce:8,product:'pizza',unique:true}),
};
export const promotions=Object.fromEntries(Object.keys(CARDS).map(k=>[k,[]]));
Object.assign(promotions,{
  management_trainee:['new_business_developer','junior_vp','luxuries_manager'],
  junior_vp:['local_manager','vice_president','discount_manager','recruiting_manager','coach'],
  vice_president:['regional_manager','senior_vp','guru'],
  senior_vp:['cfo','executive_vp','hr_director'],
  errand_boy:['cart_operator'],cart_operator:['truck_driver'],truck_driver:['zeppelin_pilot'],
  marketing_trainee:['campaign_manager'],campaign_manager:['brand_manager'],brand_manager:['brand_director'],
  kitchen_trainee:['burger_cook','pizza_cook'],burger_cook:['burger_chef'],pizza_cook:['pizza_chef'],
});
export const PRODUCTS=['burger','pizza','soda','beer','lemonade'];
export const PRODUCT_NAMES={burger:'汉堡',pizza:'披萨',soda:'汽水',beer:'啤酒',lemonade:'柠檬水'};
export const MILESTONES={train:'首次培训',hire3:'单轮招聘三人',burger_marketed:'首次营销汉堡',pizza_marketed:'首次营销披萨',drink_marketed:'首次营销饮料',billboard:'首次放置广告牌',errand:'首次打出跑腿伙计',cart:'首次打出手推车',burger_produced:'首次生产汉堡',pizza_produced:'首次生产披萨',waitress:'首次打出服务员',lower:'首次降价',airplane:'首次飞机广告',radio:'首次广播广告',freezer:'首次丢弃食物',cash20:'首次持有 $20',cash100:'首次持有 $100',salary20:'首次实付 $20 工资'};
export const PHASE_NAMES={setup:'开店选址',reserve:'选择储备',restructure:'重组公司',order:'选择顺位',work:'营业行动',dinner:'晚餐结算',payday:'发放工资',marketing:'营销结算',cleanup:'库存清理',finished:'对局结束'};
export const WORK_STEPS=['recruit','train','campaign','produce','develop','restaurant'];
export const STEP_NAMES={recruit:'招聘',train:'培训',campaign:'发起营销',produce:'生产 / 采购',develop:'住宅 / 花园',restaurant:'餐厅扩张'};
export const emptyInventory=()=>Object.fromEntries(PRODUCTS.map(p=>[p,0]));
// Non-x1 numbers are a development component fixture, pending physical inventory audit.
export const stockFor=n=>Object.fromEntries(Object.entries(CARDS).map(([k,c])=>[k,c.unique?Math.max(1,n-2):c.entry?(['waitress','management_trainee'].includes(k)?18:12):6]));
export const LEVELS={
 easy:{name:'简单',available:true,nodes:1,description:'基础经营策略，不主动培训'},
 normal:{name:'一般',available:true,nodes:160,description:'单步评估产能、营销和现金'},
 expert:{name:'专家',available:true,nodes:600,description:'精简近期经营推演，优先快速决策'},
 master:{name:'大师',available:true,nodes:1800,description:'筛选较强候选，模拟对手与隐藏信息'},
 professional:{name:'职业',available:true,nodes:3500,description:'集中评估关键决策，整回合限时后继续按战术评分行动'},
};
