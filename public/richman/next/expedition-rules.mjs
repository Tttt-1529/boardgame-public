// v1.4 independent rules. Public feature references: HK Nintendo title 70010000055756
// and Softstar 2022-10-14 newsroom topic 883. Tunings are this project's own, not an extraction.
export const LORDS=Object.freeze({
 harbor:{name:'旧规则 · 让一名电脑任领主',icon:'⚓',avatar:0,info:'沿用 v1.3 房间；需要给领主保留一个电脑席位。'},
 doctor:{name:'镜术博士',icon:'🪞',avatar:4,info:'把攻击造成的实际损失平摊反弹；更高难度加手牌，困难可接收破产者遗牌。'},
 kraken:{name:'深湾触手王',icon:'🐙',avatar:5,info:'不能成为拾取卡目标；由它打出的拾取、冲击卡不限制距离。'},
 bear:{name:'山谷电熊',icon:'⚙️',avatar:6,info:'原创难度校准：部分伤害转收益，困难第一次资不抵债时触发超载保命。'},
 moon:{name:'月团掌柜',icon:'🌙',avatar:7,info:'原创难度校准：强化连锁租金，高难定期补充护盾。'}
});
export const routeLabel={local:'本地规则 · 存款炒股',online:'线上规则 · 不开放股票',legacy:'以前版本 · 现金炒股'};
export const EXPANSION_CARDS=Object.freeze({
 barrier:['路障卡','摆在脚下；对手走到这格立即结束剩余步数','🚧'],
 mine:['地雷卡','摆在脚下；对手踩中损失现金，未被护盾挡住时休息一回合','💣'],
 timebomb:['定时炸弹卡','给范围内对手挂玩具炸弹，累计走满 12 格触发','⏱'],
 slow:['乌龟卡','使范围内对手接下来三次掷骰只能走一格','🐢'],
 sleep:['冬眠卡','使一名范围内对手休息两回合','💤'],
 steal:['拾取卡','从范围内的一名对手随机拿一张牌','🧤'],
 robot:['机器娃娃','走三格清除陷阱和快递事件；遇到岔路由你选','🤖'],
 summon:['请神卡','随机请到一位地图神仙','🔔'],
 dismiss:['送神卡','送走自己或范围内对手所附的神仙','🕊'],
 bike:['机车卡','升级为两颗骰子；不影响已锁定的点数','🛵'],
 car:['汽车卡','升级为三颗骰子；不影响已锁定的点数','🚗'],
 teleport:['传送卡','移动到选择的功能格，不触发沿途格','🌀'],
 audit:['查账卡','范围内目标向你支付现金的 15%','🧾'],
 rebuild:['改建卡','将名下用地改为商场，或让范围内敌方土地成为公园','🧱'],
 takeover:['购地卡','支付报价并买下近处敌方地产，保留建筑等级','🏘'],
 glory:['荣耀卡','己方阵营未来五天租金提高 50%','🏅'],
 superdice:['超级定点骰','由两张定点骰合成，锁定下次总点数 1–12','🎲'],
 superlaunch:['多重冲击','由两张冲击弹合成，击中指定对手及周围敌方','🎇'],
 superclean:['净路机器人','由两张机器娃娃合成，可选岔路并清扫六格','🦾']
});
export const COMBOS=Object.freeze({remote:'superdice',launch:'superlaunch',robot:'superclean'});
export const CARD_FX=Object.freeze({
 barrier:'trap',mine:'trap',timebomb:'trap',slow:'reverse',sleep:'fog',steal:'reward',robot:'supply',summon:'fortune',dismiss:'fortune',bike:'reverse',
 car:'reverse',teleport:'reverse',audit:'debit',rebuild:'build',takeover:'purchase',glory:'fortune',superdice:'remote',superlaunch:'launch',superclean:'supply'
});
export const CLASSIC_CARDS=['remote','build','reverse','shield','launch','trap','fortune','barrier','mine','timebomb','slow','sleep','steal','robot','summon','dismiss','bike','car','teleport','audit','rebuild','takeover','glory'];
export const HEAT_CARDS=['remote','reverse','shield','launch','trap','barrier','mine','timebomb','slow','steal','robot','teleport'];
export const TARGET_CARDS=new Set(['launch','timebomb','slow','sleep','steal','audit','superlaunch','dismiss']);
export const SPIRIT_BOOK=Object.freeze({
 sun:{icon:'☀',name:'晴铃 · 好运神',description:'附身后减半租金'},
 fog:{icon:'☂',name:'雾伞 · 迷路神',description:'接下来的回合支付迷路开销'},
 sprout:{icon:'❧',name:'芽芽 · 掌叶神',description:'经过时得到一张手牌'},
 wealth:{icon:'♜',name:'财神',description:'附身中起点收入加倍'},
 poor:{icon:'⚑',name:'穷神',description:'接下来两次个人回合额外扣款'},
 luck:{icon:'✦',name:'福神',description:'附身中免租并在回合开始补牌'},
 misfortune:{icon:'◇',name:'衰神',description:'附身中支付租金或伤害增加 50%'},
 angelic:{icon:'◈',name:'天使',description:'附身时立即免费提升一块自家地产'},
 devil:{icon:'⬙',name:'恶魔',description:'附身时立即降低一块自家地产'},
 earth:{icon:'⛺',name:'土地公',description:'附身时落在敌方地产可跳过租金选购'},
 confused:{icon:'⌘',name:'糊涂神',description:'附身时岔路随机决定'},
 warrior:{icon:'⚔',name:'武神',description:'附身时卡牌选择范围增加'}
});
export const ACTIVE_SPIRITS=['sun','fog','sprout','wealth','poor','luck','misfortune','angelic','devil','earth','confused','warrior'];
export const TEAM_OPTIONS={solo:'自由／各自竞赛',pairs:'四人两队',coop:'挑战合作打领主'};
// Breadth follows playable connected roads (treat direction as discoverable both ways when targeting).
export function streetDistance(links,from,to){
 if(from===to)return 0;
 const edges=new Map();
 for(const {a,b} of links){
  if(!edges.has(a))edges.set(a,[]);if(!edges.has(b))edges.set(b,[]);
  edges.get(a).push(b);edges.get(b).push(a);
 }
 const seen=new Set([from]),queue=[[from,0]];
 for(let i=0;i<queue.length;i++){
  const [a,depth]=queue[i];for(const b of edges.get(a)??[]){
   if(b===to)return depth+1;if(!seen.has(b)){seen.add(b);queue.push([b,depth+1]);}
  }
 }
 return Infinity;
}
