export const ROOM_GAMES=[
 {id:'magical-athlete',name:'胡闹运动会',endpoint:'/api/magical-athlete',min:2,max:6,ai:true},
 {id:'food-chain',name:'快餐连锁',endpoint:'/api/rooms',min:2,max:5,ai:true},
 {id:'power-grid',name:'电力公司',endpoint:'/api/power-grid',min:2,max:6,ai:true},
 {id:'holdem',name:'德州扑克',endpoint:'/api/holdem',min:2,max:8,ai:true},
 {id:'splendor',name:'璀璨宝石',endpoint:'/api/table-rooms/splendor',min:2,max:4,ai:true},
 {id:'exploding-kittens',name:'拆弹猫',endpoint:'/api/table-rooms/exploding-kittens',min:2,max:5,ai:true},
 {id:'island-trade',name:'群岛商路',endpoint:'/api/island-trade',min:2,max:4,ai:true},
 {id:'guild-workshop',name:'工坊行会',endpoint:'/api/guild-workshop',min:2,max:4,ai:true},
 {id:'valley-rail',name:'山谷铁道',endpoint:'/api/valley-rail',min:2,max:4,ai:true},
 {id:'card-chaos',name:'牌局失控',endpoint:'/api/card-chaos',min:3,max:5,ai:true},
 {id:'sichuan-mahjong',name:'四川麻将',endpoint:'/api/sichuan-mahjong',min:4,max:4,ai:true},
 {id:'sports',name:'骰子运动会',endpoint:'/api/sports',min:2,max:4,ai:true},
 {id:'richman',name:'大富翁',endpoint:'/api/richman',min:2,max:4,ai:true},
 {id:'werewolf',name:'狼人杀',endpoint:'/api/social',min:6,max:12,ai:false},
 {id:'avalon',name:'阿瓦隆',endpoint:'/api/social',min:5,max:10,ai:false},
 {id:'cheese-thief',name:'奶酪大盗',endpoint:'/api/social',min:4,max:8,ai:false},
 {id:'werewords',name:'狼人真言',endpoint:'/api/social',min:4,max:10,ai:false},
];
export const roomGame=id=>ROOM_GAMES.find(g=>g.id===id);
// Settled history may still contain explicitly departed seats. They are
// not part of a new game's party or its capacity calculation.
export const seatsForGameSwitch=seats=>seats.filter(seat=>!seat.away);
export function switchOptions(seats){const active=seatsForGameSwitch(seats),humans=active.filter(p=>p.human||p.tokenHash||!p.ai).length,bots=active.length-humans;return ROOM_GAMES.map(g=>{const disabled=humans>g.max,removedBots=g.ai?Math.max(0,humans+bots-g.max):bots;return{...g,disabled,removedBots,reason:disabled?`已有${humans}位真人，${g.name}最多${g.max}人`:'',hint:removedBots?`自动移除${removedBots}位电脑`:humans+bots<g.min?`至少${g.min}人开局，可先换游戏再邀请朋友`:''};});}

