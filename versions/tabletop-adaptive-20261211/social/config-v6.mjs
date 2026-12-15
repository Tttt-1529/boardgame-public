import * as Previous from './config.mjs';
export const {req,shuffle,speechOrder}=Previous;
export const ROLE_NAMES={...Previous.ROLE_NAMES,dreamer:'摄梦人',knight:'骑士',wolfbeauty:'狼美人',gargoyle:'石像鬼',gravekeeper:'守墓人',nightmare:'噩梦之影',bloodmoon:'赤月使徒',demonhunter:'猎魔人',pureseer:'纯白之女',wolfwitch:'狼巫',darkknight:'恶夜骑士',merchant:'奇迹商人',cupid:'丘比特',robber:'盗贼',apprentice:'学徒先知',beholder:'观察者',mason:'共济会成员',thing:'夜中怪物',wordminion:'爪牙',fortune:'占卜师',doppel:'模仿者'};
export const WOLF_ROLES=['wolf','wolfking','whitewolf','wolfbeauty','gargoyle','nightmare','bloodmoon','wolfwitch','darkknight'];
export const isWolf=r=>WOLF_ROLES.includes(r),evil=r=>isWolf(r)||Previous.evil(r)||['lunatic','brute','revealer'].includes(r);
const board=(special,gods)=>[...Array(3).fill('wolf'),special,...gods,...Array(4).fill('villager')];
export const WOLF_BOARDS={
 dream12:{name:'狼王摄梦人',roles:board('wolfking',['seer','witch','hunter','dreamer'])},
 nightmare12:{name:'噩梦之影',roles:board('nightmare',['seer','witch','hunter','dreamer'])},
 beauty12:{name:'狼美人骑士',roles:board('wolfbeauty',['seer','witch','knight','guard'])},
 gargoyle12:{name:'石像鬼守墓人',roles:board('gargoyle',['seer','witch','hunter','gravekeeper'])},
 blood12:{name:'赤月猎魔人',roles:board('bloodmoon',['seer','witch','demonhunter','idiot'])},
 pure12:{name:'纯白夜影',roles:board('wolfwitch',['pureseer','witch','hunter','guard'])},
 dark12:{name:'恶夜骑士',roles:board('darkknight',['seer','witch','hunter','guard'])},
 merchant12:{name:'奇迹商人',roles:board('wolfking',['seer','witch','guard','merchant'])},
 cupid12:{name:'爱神局 · 2017规则',roles:['robber','cupid','wolfking','wolf','wolf','seer','witch','hunter','idiot',...Array(5).fill('villager')],candidateDeck:true}
};
export const WOLF_PENDING=new Set(['beauty12','dark12','cupid12','merchant12']);
export const CATALOG=structuredClone(Previous.CATALOG);
CATALOG.werewolf.variants.splice(3,0,...Object.entries(WOLF_BOARDS).filter(([id])=>!WOLF_PENDING.has(id)).map(([id,b])=>[id,'12人 · '+b.name]));
CATALOG.werewolf.pendingVariants=[['beauty12','狼美人骑士','魅惑触发、自刀与自爆边界待核实'],['dark12','恶夜骑士','同夜反伤优先级待核实'],['cupid12','爱神局','盗贼候选牌池限制待核实'],['merchant12','奇迹商人','幸运儿与原技能的交互细则待完整核实']];
for(const name of ['永序之轮','迷雾鸦影','动物梦境','时波之乱','猎日逐光','寻香识命','镜隐迷踪','觉醒之夜','觉醒女巫','暗夜星辰','觉醒骑士','狼王计划','10人连连看（限时）','孤独少女','觉醒狼王','觉醒摄梦人','千年之恋','12人闹闹派对','觉醒孤独少女'])CATALOG.werewolf.pendingVariants.push(['pending-'+CATALOG.werewolf.pendingVariants.length,name,'完整技能、阵容或交互结算尚待核实']);
CATALOG.avalon.pendingVariants=['双兰斯洛特','湖中仙女','王者之剑','剧情牌','巫师与盗贼','信使','欺骗者与戏法师'].map((name,i)=>['pending-avalon-'+i,name,'扩展模块交互规则待完整接入与验收']);
CATALOG.avalon.variants.splice(2,0,['mordred','进阶 · 莫德雷德'],['oberon','进阶 · 奥伯伦'],['both','进阶 · 双隐身份']);
Object.assign(ROLE_NAMES,{lunatic:'疯子',brute:'莽夫',revealer:'暴露者',cleric:'牧师'});
CATALOG.avalon.variants.splice(-1,0,['lunatic','进阶 · 疯子'],['brute','进阶 · 莽夫'],['revealer','进阶 · 暴露者'],['cleric','进阶 · 牧师']);
const newWolves=['dreamer','gargoyle','gravekeeper','nightmare','bloodmoon','demonhunter','pureseer','wolfwitch'];
export const ROLE_OPTIONS={...Previous.ROLE_OPTIONS,werewolf:[...Previous.ROLE_OPTIONS.werewolf,...newWolves],werewords:[...Previous.ROLE_OPTIONS.werewords,'apprentice','beholder','mason','thing','wordminion','fortune','doppel']};
ROLE_OPTIONS.avalon=[...Previous.ROLE_OPTIONS.avalon,'lunatic','brute','revealer','cleric'];
CATALOG.werewords.variants.splice(1,0,['deluxe','进阶 · 学徒与观察者'],['masonic','进阶 · 共济会'],['touch','进阶 · 夜中怪物'],['minion','进阶 · 爪牙'],['doppel','进阶 · 模仿者'],['fortune','进阶 · 占卜师（英文词库）']);
export function roleList(kind,n,variant='classic',custom){
 if(kind==='avalon'&&(['lunatic','brute','revealer','cleric'].includes(variant)||variant==='custom'&&Object.keys(custom??{}).some(r=>!Previous.ROLE_OPTIONS.avalon.includes(r)))){
  req(n>=5&&n<=10,'需要5–10位玩家');let roles;
  if(variant==='custom'){req(custom&&Object.keys(custom).every(r=>ROLE_OPTIONS.avalon.includes(r)),'包含未实现角色');roles=[];for(const r of ROLE_OPTIONS.avalon){const c=custom[r]??0;req(Number.isInteger(c)&&c>=0&&c<=n,'角色数量无效');roles.push(...Array(c).fill(r));}}
  else{roles=Previous.roleList(kind,n,'classic');req(variant==='cleric'||n>=7,'此扩展建议至少7人，当前版型需要7–10人');const at=roles.indexOf(variant==='cleric'?'loyal':'minion');req(at>=0,'没有可替换的对应阵营席位');roles[at]=variant;}
  req(roles.length===n,'角色总数必须等于人数');req(roles.filter(evil).length==={5:2,6:2,7:3,8:3,9:3,10:4}[n],'阵营人数须符合该人数规则');for(const r of ROLE_OPTIONS.avalon.filter(r=>!['loyal','minion'].includes(r)))req(roles.filter(x=>x===r).length<=1,'特殊角色不能重复');req(roles.includes('merlin')&&roles.includes('assassin'),'必须有梅林和刺客');return roles;
 }
 if(kind==='werewords'&&(['deluxe','masonic','touch','minion','doppel','fortune'].includes(variant)||variant==='custom'&&Object.keys(custom??{}).some(r=>!Previous.ROLE_OPTIONS.werewords.includes(r)))){
  req(Number.isInteger(n)&&n>=4&&n<=10,'需要4–10位玩家');let roles;
  if(variant==='custom'){req(custom&&Object.keys(custom).every(r=>ROLE_OPTIONS.werewords.includes(r)),'包含未实现角色');roles=[];for(const r of ROLE_OPTIONS.werewords){const c=custom[r]??0;req(Number.isInteger(c)&&c>=0&&c<=n,'角色数量无效');roles.push(...Array(c).fill(r));}}
  else{roles=Previous.roleList(kind,n,'classic');const add=variant==='deluxe'?['apprentice','beholder']:variant==='masonic'?['mason','mason']:variant==='touch'?['thing']:variant==='minion'?['wordminion']:variant==='doppel'?['doppel']:[];if(variant==='fortune')roles[roles.indexOf('wordseer')]='fortune';for(const r of add){const at=roles.lastIndexOf('villager');req(at>=0,'人数不足，请增加人数');roles[at]=r;}}
  req(roles.length===n,'角色总数须等于人数');req(roles.includes('wordseer')||roles.includes('fortune'),'至少需要先知或占卜师');req(roles.includes('wolf')&&roles.filter(r=>['wolf','wordminion'].includes(r)).length<n/2,'狼人阵营须少于半数');for(const r of ROLE_OPTIONS.werewords.filter(r=>!['wolf','villager','mason'].includes(r)))req(roles.filter(x=>x===r).length<=1,'特殊角色每种最多1名');req(roles.filter(x=>x==='mason').length<=2,'共济会成员最多2名');return roles;
 }
 if(kind==='werewolf'&&WOLF_BOARDS[variant]){req(!WOLF_PENDING.has(variant),'该版型待补齐规则，尚未开放');req(n===12,'该版型固定12人，请更换版型或补齐人数');const b=WOLF_BOARDS[variant];return [...b.roles];}
 if(kind==='werewolf'&&variant==='custom'&&Object.keys(custom??{}).some(r=>!Previous.ROLE_OPTIONS.werewolf.includes(r))){
  req(custom&&Object.keys(custom).every(r=>ROLE_OPTIONS.werewolf.includes(r)),'包含未实现角色');const roles=[];for(const r of ROLE_OPTIONS.werewolf){const c=custom[r]??0;req(Number.isInteger(c)&&c>=0&&c<=12,'角色数量无效');roles.push(...Array(c).fill(r));}
  req(roles.length===n&&n>=6&&n<=12,'角色总数必须等于版型人数');
  // New interactions are enabled only for independently checked board families.
  req(!roles.includes('robber'),'盗贼需要14张候选牌，请选择爱神局');
  const advanced=roles.filter(r=>!Previous.ROLE_OPTIONS.werewolf.includes(r));
  req(Object.entries(WOLF_BOARDS).some(([id,b])=>!WOLF_PENDING.has(id)&&advanced.every(r=>b.roles.includes(r))&&roles.every(r=>b.roles.includes(r))),'这些新技能尚未验证同场组合，请使用对应预设版型');
  for(const r of ROLE_OPTIONS.werewolf.filter(r=>!['wolf','villager'].includes(r)))req(roles.filter(x=>x===r).length<=1,'特殊角色每种最多1名');req(roles.some(isWolf)&&roles.includes('villager')&&roles.some(r=>!isWolf(r)&&r!=='villager'),'屠边配置须包含狼、民和神职');return roles;
 }
 if(kind==='avalon'&&['mordred','oberon','both'].includes(variant)){const base=Previous.roleList(kind,n,'classic');const count=['both'].includes(variant)?2:1;req(n>=(count===2?10:7),'该扩展需要足够的邪恶席位，请增加人数或更换版型');let at=base.indexOf('minion');req(at>=0,'没有可替换的邪恶席位');base[at]=variant==='oberon'?'oberon':'mordred';if(variant==='both'){at=base.indexOf('minion');req(at>=0,'双隐身份至少需要10人');base[at]='oberon';}return base;}
 return Previous.roleList(kind,n,variant,custom);
}
export function validatePreset(kind,preset,n){roleList(kind,preset.count||n,preset.variant,preset.roles);req(['named','anonymous'].includes(preset.teamVote??'named'),'组队投票方式无效');return true;}
