import{cardArtCatalog}from'./card-art.mjs';
export const RULES_VERSION='home-original-1.0.0';
export const COLORS=['#ce799b','#62a6b2','#d5b04b','#83ab69','#9d7ec1'];
export const CHARACTERS=[
 ['xiaomei','孙小美','租金收益提高20%'],['atubo','阿土伯','支付租金减少20%'],['qian','钱夫人','神仙附身时免疫拾取、查账'],['shalong','沙隆巴斯','对自己用乌龟卡获得香蕉皮，乌龟射程加倍'],['beibei','金贝贝','好神仙持续多3回合，附身时免疫送神'],['ninja','忍太郎','天使/恶魔多持续2回合，附身时获机器娃娃'],['cheater','千哥','工人与工程车有25%互相返还'],['sarah','莎拉公主','免疫穷神、衰神、糊涂神'],['wumi','乌咪','转向卡不限距离，离开监狱获传送卡'],['miyamoto','宫本宝藏','神仙附身多1回合，初始多1张送神卡'],['danny','小丹尼','免疫梦游；香蕉与果冻射程加倍'],['tangtang','糖糖','进商店买卡后获1张随机普通卡'],['john','约翰乔','路障卡有25%返还；射程加倍'],['wumeila','舞美拉','停留卡有25%返还；射程加倍'],['ludwig','路德维希','被偷卡或触发陷阱弃牌时给一名存活队友1张卡'],['eleven','十一','买卡价格八折，离店额外获1张普通卡']
].map(([id,name,talent])=>({id,name,talent}));
export const LORDS=[['doctor','神秘博士','付租或爆炸损失的25%反伤给对手；继承破产者地与牌'],['octopus','章鱼王','卡牌不限距离；出牌有25%获得拾取卡'],['bear','小熊','租金提高50%；每10天额外提高10%；首次破产恢复初始资金'],['yuan','圆圆','奖励与能源收入增加50%，利息15%；对手付款后另收5%附加费'],['dudu','怼怼','免疫指向自己的卡（传送除外）；25%使对手地格卡失效；对手每回合限1张卡'],['sherry','雪莉','每3回合获得好神仙，附身时获飞弹与查账；两卡效果翻倍']].map(([id,name,talent])=>({id,name,talent}));
export const GODS=[['fortune','财神','经过己方地产免建造费一次；对手向你支付1000×物价'],['poverty','穷神','每回合支付1000×物价'],['luck','福神','免租金；每回合获得一张普通卡'],['badluck','衰神','付租和爆炸损失提高50%'],['angel','天使','附身时己方一处建筑升一级'],['devil','恶魔','附身时你的一处建筑降一级'],['land','土地公','落在对手地产可按地价买入'],['confusion','糊涂神','行走分岔由系统随机选择'],['war','武神','卡牌作用距离增加3格'],['blessing','小福神','支付租金和爆炸损失减少50%']].map(([id,name,effect])=>({id,name,effect}));
export const BUILDINGS=[['residence','住宅','停留收取租金'],['chain','连锁店','路过也收取普通租金的一半'],['hotel','大饭店','收租并让对手度假1回合'],['mall','商业中心','租金提高50%'],['energy','能源中心','己方回合收入600×等级×物价，买卡对手付5%附加费'],['bookstore','书店','买卡后每级10%概率获额外卡'],['research','研究所','每3个本人回合获得一张普通卡'],['estate','地产公司','己方付租减少每级5%，最多25%'],['park','公园','不收租，经过者获得500×物价']].map(([id,name,description])=>({id,name,description}));
const effectText={
 'buy-land':'按当前售价买入目标地产，建筑保留','swap-property':'交换自己与目标的一处地产','rebuild':'将自己的地产改为所选建筑；敌人地产改为公园','business-close':'目标地产停业3天','bulldozer':'目标建筑降低一级','monster':'目标建筑回到空地','remote-dice':'下一次掷骰固定为选择的1–6点','tortoise':'目标连续3回合只走1步','turn':'让目标下一回合反向行走','stay':'自己或目标本回合不走格，再触发当前位置','sleepwalk':'目标2回合自动行走且不能用主动卡','hibernate':'目标2回合暂停行动','barrier':'布置路障，经过者停下并结束余步','mine':'布置地雷；触发损失2000×物价、住院1回合','time-bomb':'目标携带定时炸弹，走满12步后损失4000×物价并住院','missile':'目标损失2000×物价并住院1回合','invite-god':'随机召唤一位神仙附身3回合','dismiss-god':'移除目标神仙','free-pass':'被收租时使用，免除本次租金','audit':'目标向你支付现金的15%','equal-poor':'与目标平分现金，余数归使用者','equal-rich':'存活者平分全部现金，余数归使用者','steal':'随机获得目标的一张卡','frame':'让目标入狱2回合','same-fate':'受到指向型攻击时，将效果反给出牌者','transfer':'收租时转由另一名敌人支付','negate':'抵消本次指向型卡牌效果','banana':'经过者向前滑3格，期间不停留功能格','trap':'经过者丢弃1张卡并停下','price-rise':'目标地产租金加倍5天','robot':'清除自己附近3格的道具和NPC','worker':'目标己方地产免费升级一级','quantum-missile':'目标及相邻玩家损失5000×物价，附近房屋降一级','explosive':'自己脚下及相邻玩家损失3000×物价','super-dice':'下一次掷骰固定为选择的1–12点','jelly-wall':'经过者反向并停下','portal':'在脚下放置随意门，下一位经过者随机传送','teleport':'将目标传送到选择的地图格','motorcycle':'改用两颗骰子','car':'改用三颗骰子','magic':'随机获得两张普通卡','activate':'切换天使岛通道，或庄园所有公园获得额外收益','rapid-missile':'所有敌人损失3000×物价并住院1回合','glory':'全部己方地产租金提高50%共5天','distress':'全部敌人地产停业2天','greening':'清空地图上的道具和负面神仙','calamity':'全部敌人建筑降低一级','divine-favor':'自己与队友获得福神3回合'};
const playerTargets=new Set(['tortoise','turn','stay','sleepwalk','hibernate','time-bomb','missile','dismiss-god','audit','equal-poor','steal','frame','quantum-missile','teleport']);
const tileTargets=new Set(['buy-land','swap-property','rebuild','business-close','bulldozer','monster','barrier','mine','banana','trap','price-rise','worker','jelly-wall']);
export const PASSIVE=['free-pass','same-fate','transfer','negate'];
export const CARDS=cardArtCatalog.map((c,i)=>({...c,price:c.super?7000:800+(i%7)*350,range:c.super?99:4,target:playerTargets.has(c.id)?'player':tileTargets.has(c.id)?'tile':['remote-dice','super-dice'].includes(c.id)?'die':'self',passive:PASSIVE.includes(c.id),effect:effectText[c.id]}));
export const RECIPES=[['missile','rapid-missile'],['price-rise','glory'],['business-close','distress'],['dismiss-god','greening'],['monster','calamity'],['invite-god','divine-favor']];
const streetNames=['橄榄路','玫瑰街','钟楼街','湖畔路','石桥街','枫叶路','学院街','花园街','旧城区','灯塔路','水车街','香草街','滨海路','棕榈街','珊瑚路','金色湾','贝壳街','椰风路','月光街','海鸥路'];
function makeMap(id){const angel=id==='angel',tiles=[],streets=[];
 const loop=(n,vertices)=>{for(let i=0;i<n;i++){const edge=Math.floor(i/(n/4)),t=(i%(n/4))/(n/4),a=vertices[edge],b=vertices[(edge+1)%4];tiles.push({id:'t'+tiles.length,x:Math.round(a[0]+(b[0]-a[0])*t),y:Math.round(a[1]+(b[1]-a[1])*t),type:'property',neighbors:[],large:false});}};
 loop(64,[[550,70],[1020,385],[550,700],[80,385]]);loop(32,[[550,225],[795,385],[550,545],[305,385]]);
 const join=(a,b)=>{const A=tiles[a],B=tiles[b];if(!A.neighbors.includes(B.id))A.neighbors.push(B.id);if(!B.neighbors.includes(A.id))B.neighbors.push(A.id);};for(let i=0;i<64;i++)join(i,(i+1)%64);for(let i=64;i<96;i++)join(i,64+(i-64+1)%32);
 for(let k=0;k<4;k++){const a=k*16,b=64+k*8;let prev=a;for(let j=1;j<=2;j++){const A=tiles[a],B=tiles[b],i=tiles.length;tiles.push({id:'t'+i,x:Math.round(A.x+(B.x-A.x)*j/3),y:Math.round(A.y+(B.y-A.y)*j/3),type:j===1?'cash':'property',amount:angel?1500:1000,neighbors:[],large:true});join(prev,i);prev=i;}join(prev,b);}
 const special={0:'start',4:'lottery',8:'bank',12:'event',16:'shop',20:'cash',24:'minigame',28:'event',32:'hospital',36:'cash',40:'magic',44:'lottery',48:'shop',52:'event',56:'prison',60:'cash',64:'bank',68:'event',72:'shop',76:'minigame',80:'magic',84:'cash',88:'shop',92:'event'};if(angel){special[12]='gate';special[44]='gate';special[76]='gate';special[92]='gate';}
 for(const[k,type]of Object.entries(special)){tiles[Number(k)].type=type;if(type==='cash')tiles[Number(k)].amount=Number(k)%3?-1000:3000;}
 const props=tiles.filter(t=>t.type==='property');for(let i=0;i<props.length;i++){const group=Math.floor(i/3),sid='s'+group;if(!streets[group])streets[group]={id:sid,name:streetNames[(group+(angel?10:0))%streetNames.length],color:['#d28ca9','#9cba82','#dfb864','#82b4c8','#b6a1c6','#d29c72'][group%6],tiles:[]};const t=props[i];t.street=sid;t.base=1200+(group%6)*500;t.name=streets[group].name+' '+(i%3+1)+'号';streets[group].tiles.push(t.id);}
 return{id,name:angel?'天使岛':'骑士庄园',layout:'original-home-v1',viewBox:[20,0,1060,765],tiles,streets,gates:angel?['t12','t44','t76','t92']:[],starts:['t0','t16','t32','t48'],description:angel?'海风、棕榈与可切换的岛屿通道':'环绕中庭的庄园双环与四条捷径',originalGeometry:true};}
export const MAPS=[makeMap('knight'),makeMap('angel')];
export function mapById(id){const map=MAPS.find(m=>m.id===id);if(!map)throw Error('没有这张地图');return map;}
export const STOCKS=[['olive','橄榄快递',30],['hotel','海湾旅社',45],['energy','晨光能源',60],['books','繁星书局',25]].map(([id,name,price])=>({id,name,price}));
export const RULE_SUMMARY=[
 '本版参考《大富翁11》的玩法，地图未核实的连接、经济数值和触发概率采用原创设计；不是原版数据的一比一移植。',
 '2–4名玩家；开局随机座次。现金与存款默认各30000；经过起点收入4000×物价。每5天物价增加1，最高20。可选自由赛、抢房和领主挑战。',
 '住宅落地收租；连锁店路过收一半租金。同街每多拥有一块，租金增加25%；独占整条街再翻倍。租金还受建筑、角色和神仙影响。',
 '付款先扣现金、再扣存款、再出售股票；仍不足直接破产出局。普通情况下地产回市场、卡牌清空；神秘博士会继承破产者的地产与卡牌。',
 '空地购入仍为0级；以后停留可升级到5级。大地产可以建设大饭店、商业中心、能源中心、书店、研究所、地产公司或公园。',
 '每20天银行按存款10%结息并舍去小数；圆圆为15%。股票每个游戏日更新；原创网页版好友房也开放股票。',
 '默认每人最多12张卡；第五张同类先合成再检查容量，超限丢弃最旧普通卡。困难领主不合成超级卡；每回合最多用3张主动卡。',
 '反应窗口5秒，行动时限默认45秒；所有移动和付款动画结束后才开始下一项操作计时。超时由策略电脑处理，返回后可继续操作。',
 '限定天数结束时按现金、存款、股票市值及地产估值合计比较总资产，同资产并列。挑战赛领主破产时结算存活队伍的总资产。',
 '房主开局前可移除席位，其他真人须准备。对局开始后禁止踢人；离开由电脑接管，原浏览器可回来接管；最后一名真人退出则解散。'
];
