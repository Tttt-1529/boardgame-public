export const gameCategories=[
 {id:'party',name:'聚会竞技',description:'技能、运气与欢乐'},
 {id:'deduction',name:'身份推理',description:'语音讨论与秘密身份'},
 {id:'economy',name:'经济经营',description:'竞争、投资与经营'},
 {id:'strategy',name:'策略建设',description:'资源管理与路线规划'},
 {id:'classic',name:'经典牌桌',description:'牌型与攻防'},
];
export const games=[
 {id:'magical-athlete',name:'胡闹运动会',category:'party',art:0,href:'/sports/index.html',players:'2–6 人',online:true,local:true,terms:'Magical Athlete 魔法运动员 骰子 运动会 骰子运动会',description:'选秀、掷骰与选手技能竞速'},
 {id:'exploding-kittens',name:'拆弹猫',category:'party',art:1,href:'/exploding-kittens',players:'2–5 人',online:true,local:true,terms:'Exploding Kittens 爆炸猫 猫咪',description:'出牌避雷，把炸弹留给对手'},
 {id:'card-chaos',name:'牌局失控',category:'party',art:2,href:'/card-chaos/index.html',players:'3–5 人',online:true,local:true,terms:'Card Chaos 扑克 实验版',description:'牌型对抗与技能反制'},
 {id:'werewolf',name:'狼人杀',category:'deduction',art:3,href:'/werewolf',players:'6–12 人',online:true,voice:true,terms:'Werewolf 预言家 女巫 猎人',description:'昼夜行动，推理隐藏阵营'},
 {id:'avalon',name:'阿瓦隆',category:'deduction',art:4,href:'/avalon',players:'5–10 人',online:true,voice:true,terms:'Avalon 梅林 莫甘娜',description:'组队、表决与秘密任务'},
 {id:'cheese-thief',name:'奶酪大盗',category:'deduction',art:5,href:'/cheese-thief',players:'4–8 人',online:true,voice:true,terms:'Cheese Thief 老鼠 奶酪',description:'秘密观察，找出偷奶酪的大盗'},
 {id:'werewords',name:'狼人真言',category:'deduction',art:6,href:'/werewords',players:'4–10 人',online:true,voice:true,terms:'Werewords 魔法词 市长',description:'是非问答与身份推理'},
 {id:'food-chain',name:'快餐连锁大亨',category:'economy',art:7,href:'/food-chain',players:'2–5 人',online:true,terms:'Food Chain Magnate FCM 餐厅 食物链',description:'招聘、营销与餐饮竞争'},
 {id:'power-grid',name:'电力公司',category:'economy',art:8,href:'/power-grid',players:'2–6 人',online:true,terms:'Power Grid Funkenschlag 发电 电厂',description:'竞拍电厂，扩张城市电网'},
 {id:'richman',name:'大富翁',category:'economy',art:9,href:'/richman/index.html',players:'2–4 人',online:true,local:true,terms:'Richman 大富翁11 地产 骰子 骑士庄园 天使岛',description:'购买地产，争夺财富'},
 {id:'splendor',name:'璀璨宝石',category:'strategy',art:10,href:'/splendor',players:'2–4 人',online:true,local:true,terms:'Splendor 宝石 贵族 珠宝',description:'收集宝石，建立永久折扣'},
 {id:'tideglass',name:'潮港宝石工坊',category:'strategy',art:10,cover:'/tideglass/mark.svg',href:'/tideglass/index.html',players:'2 人',online:true,local:false,terms:'Tideglass Workshop 宝石 工坊 双人 珍珠 冠印',description:'潮盘取材、建工坊，任选三条胜路'},
 {id:'island-trade',name:'群岛商路',category:'strategy',art:11,href:'/island-trade',players:'2–4 人',online:true,terms:'Island Trade 海岛 航海 贸易 卡坦',description:'航海贸易，建立商站'},
 {id:'guild-workshop',name:'工坊行会',category:'strategy',art:12,href:'/guild-workshop',players:'2–4 人',online:true,local:true,terms:'Workshop Guild 工人放置',description:'抢占行动位，完成委托'},
 {id:'valley-rail',name:'山谷铁道',category:'strategy',art:13,href:'/valley-rail',players:'2–4 人',online:true,local:true,terms:'Valley Railways 铁路 货运',description:'铺设线路，连通城市'},
 {id:'holdem',name:'德州扑克',category:'classic',art:14,href:'/holdem',players:'2–8 人',online:true,terms:'Texas Holdem Poker 扑克',description:'四轮下注，比较最佳牌型'},
 {id:'sichuan-mahjong',name:'四川麻将',category:'classic',art:15,href:'/sichuan-mahjong',players:'4 人',online:true,local:true,terms:'Mahjong 血战到底 换三张 定缺',description:'换三张、定缺，血战到底'},
];
export const findGame=id=>games.find(g=>g.id===id);
export const gameAtPath=path=>games.find(g=>path===g.href||path===g.href.replace(/\/index.html$/,'')||path.startsWith(g.href.replace(/\/index.html$/,'')+'/'));
