const themes={
 'magical-athlete':['赛道喊话','🏁','#ffe0a1','#1a3332','#83d8bf','race',['🎲','🏆','💨','🙌'],['冲线见','好险！']],
 'food-chain':['点餐小票','🍔','#ffe1b0','#362522','#f3a56e','receipt',['🍕','🍔','🥤','🍟'],['招牌上桌','好热闹']],
 'power-grid':['电网电台','⚡','#e1eeff','#172a3b','#efbf70','grid',['🔌','💡','🏭','⚡'],['电力十足','这回合精彩']],
 holdem:['牌桌闲聊','♠','#e9f8eb','#163229','#dfc27d','felt',['♠️','♥️','🃏','👏'],['好牌','打得漂亮']],
 splendor:['宝石柜台','💎','#f4eaff','#2e2340','#d7a4eb','facets',['💎','👑','🪙','✨'],['闪闪发光','漂亮的一手']],
 'island-trade':['港口信号','⚓','#e6faff','#14313f','#8dd3e5','waves',['⛵','🧭','⚓','🐚'],['顺风顺水','好买卖']],
 'guild-workshop':['工坊便笺','⚒','#fff1d5','#312821','#eac183','wood',['⚒️','🧰','🪙','✨'],['大功告成','手艺不错']],
 'valley-rail':['铁路调度','🚂','#eeffd6','#273625','#b5ce82','rail',['🚂','🚉','⛏️','⛰️'],['下一站见','一路顺风']],
 'card-chaos':['混沌频道','✦','#f6eaff','#321c42','#ed9bd9','burst',['🃏','💥','🎯','✨'],['好连招！','还有变数']],
 'sichuan-mahjong':['茶馆闲聊','🀄','#ecffe4','#1c3c32','#a8deb0','tile',['🀄','🍵','👏','💰'],['打得漂亮','来杯茶']],
 sports:['赛场播报','🎲','#e9f9ff','#1b344c','#a1daff','race',['🧢','🎲','🎉','🏆'],['加把劲','这步漂亮']],
 richman:['街坊信箱','✉','#fff3d7','#3c2933','#f8bc93','street',['🏠','🎲','💰','🤝'],['生意兴隆','回头见']],
 werewolf:['村庄发言','☾','#f4efff','#26233c','#c4b7f1','moon',['🌙','🐺','🔮','🕯️'],['我有疑问','我来补充']],
 avalon:['圆桌发言','♜','#fff3da','#2a354b','#e3c385','crest',['⚔️','🛡️','👑','📜'],['我想听听理由','我来补充']],
 'cheese-thief':['鼠洞发言','🧀','#fff0d2','#3b2a31','#f3ca7c','cheese',['🧀','🐭','🐾','🔎'],['我来补充','这个时间点很关键']],
 werewords:['真言会谈','✧','#eff5d6','#283529','#d1d795','paper',['📜','🔮','💡','🔎'],['我有个问题','我来补充']],
};

export function tableChatTheme(kind){
 const row=themes[kind];
 if(!row)return null;
 const [title,mark,ink,surface,accent,pattern,emojis,replies]=row;
 return {title,mark,ink,surface,accent,pattern,emojis,replies};
}
