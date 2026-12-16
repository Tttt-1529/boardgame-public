import {sideBoardEnabled} from './side-board-scope.mjs';
import {shopCashPrice as shopPrice,shopOfferedCards} from './shop-terms.mjs';
import {seatLook} from './ownership.mjs';
import {LORDS,TEAM_OPTIONS,routeLabel,ACTIVE_SPIRITS,CLASSIC_CARDS,HEAT_CARDS,COMBOS,TARGET_CARDS,CARD_FX,streetDistance} from './expedition-rules.mjs';
import {edgeList,routeOpen} from './island.mjs';
import {ARCADE,createArcade,arcadeOptions,arcadePlay,arcadeView,arcadeBot,arcadeFor} from './arcade.mjs';
import { boardFor,routes,VERSION,PLAYERS,MAPS,MODES,CARDS,STOCKS,SPIRITS } from './catalog.mjs';
const controls=(ok,msg,status=409)=>{if(!ok)throw Object.assign(new Error(msg),{status});};
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n)), cardIds=['remote','build','reverse','shield','launch','trap','fortune'];
const base={initial:10000,deposit:7000,cards:3,limit:20,priceDays:5,turnSeconds:45,talents:true,difficulty:'normal',teams:'solo',lord:'harbor',campaign:false,market:'legacy',junction:'choice'};
const player=(g,id)=>g.players.find(p=>p.id===id);
const status=(g,stage,t,door=null)=>{
 g.stage=stage;g.pending=door;g.deadline=stage==='motion'||stage==='done'?0:t+g.settings.turnSeconds*1000;
};
const map=boardFor;
const postLeg=g=>edgeList(map(g)).filter(x=>x.kind!=='hidden'||routeOpen({hidden:true,closedWhen:x.closedWhen},g.mechanism));
const closeTo=(g,p,at,n=7)=>!(g.edition>=4)||streetDistance(postLeg(g),p.position,at)<=n+(p.spirit==='warrior'?3:0);
const modern=g=>g.edition>=4;
const isBoss=p=>p?.id==='lord'&&!!p.boss;
const upgradePrice=(g,p,t)=>Math.floor(t.base*g.priceIndex*.7*(g.settings.talents&&p.avatar===6?.9:1));
const buildings=v=>v?.building??'house';
const isEstate=t=>t?.type==='property'||t.type==='large';
const live=g=>g.players.filter(p=>!p.bankrupt);
const add=(g,text)=>{g.history=[...g.history.slice(-15),{id:++g.eventSerial,text}];};
function dice(g,s){let x=g.rng;x^=x<<13;x^=x>>>17;x^=x<<5;g.rng=x>>>0;return g.rng%s;}
const motion=(g,kind,now,duration,params={})=>{
 g.motion={kind,serial:++g.motionSerial,start:now,end:now+duration,actor:g.actor,...params};status(g,'motion',now);
};
function debt(g,p,amount,to,note,protect=false,reflected=false){
 let due=Math.max(0,Math.floor(amount));
 if(due&&protect&&p.shield){p.shield=false;add(g,p.name+' 的护盾抵消了'+note);return {paid:0,blocked:true,bankrupt:false};}
 if(due&&p.bless>0&&note==='租金')due=Math.floor(due/2);
 if(modern(g)&&due){
  if(p.spirit==='luck'&&note==='租金')due=0;
  if(p.spirit==='misfortune'&&(protect||note==='租金'))due=Math.floor(due*1.5);
  if(p.avatar===5&&g.settings.talents&&protect&&note!=='租金')due=Math.floor(due*.78);
  if(p.boss==='bear'&&protect&&note!=='租金'){
   if(g.settings.difficulty!=='easy'){const saved=Math.floor(due*.30);p.cash+=saved;due-=saved;add(g,p.name+' 超载吸收 '+saved);}
   if(g.settings.difficulty==='hard'&&!p.overloaded&&p.cash+p.deposit<due){p.overloaded=true;p.cash+=due+500;add(g,p.name+' 一次性超载保命');}
  }
 }
 if(p.cash+p.deposit<due&&g.mode!=='brawl')for(const stock of Object.keys(p.holdings)){
  const gap=due-p.cash-p.deposit;if(gap<=0)break;
  const sell=Math.min(p.holdings[stock],Math.ceil(gap/g.stocks[stock]));
  if(sell){p.holdings[stock]-=sell;p.cash+=sell*g.stocks[stock];add(g,p.name+' 为偿债卖出 '+sell+' 股 '+STOCKS[stock]);}
 }
 const paid=Math.min(p.cash+p.deposit,due),cash=Math.min(p.cash,paid);
 p.cash-=cash;p.deposit-=paid-cash;
 if(to)to.cash+=paid;
 if(due)add(g,p.name+' 支付 '+paid+'（'+note+'）');
 if(paid<due){
  p.bankrupt=true;
  const heir=g.players.find(q=>q.boss==='doctor'&&!q.bankrupt&&q!==p&&g.settings.difficulty==='hard');
  Object.values(g.properties).forEach(x=>{if(x.owner===p.id){x.owner=heir?.id??to?.id??null;if(!x.owner){x.level=0;x.building='house';}}});
  for(const k of Object.keys(p.holdings))p.holdings[k]=0;
  const doctor=g.players.find(q=>q.boss==='doctor'&&!q.bankrupt);
  if(doctor&&p!==doctor&&g.settings.difficulty==='hard'){
   const count=Math.min(16-doctor.hand.length,p.hand.length);if(count>0){doctor.hand.push(...p.hand.splice(0,count));add(g,doctor.name+' 收走 '+count+' 张遗留手牌');}
  }
  add(g,p.name+' 破产');
 }
 if(modern(g)&&!reflected&&p.boss==='doctor'&&paid>0&&protect){
  const team=live(g).filter(x=>!isBoss(x));const splash=Math.floor(paid*({easy:.35,normal:.65,hard:1}[g.settings.difficulty]??1));const share=Math.floor(splash/Math.max(1,team.length)),rem=splash%Math.max(1,team.length);
  team.forEach((x,i)=>debt(g,x,share+(i<rem?1:0),null,'领主镜像反噬',false,true));
  if(team.length)add(g,p.name+' 将 '+splash+' 点实际损失平摊反噬给所有挑战者');
 }
 return {paid,blocked:false,bankrupt:p.bankrupt};
}
function spiritEffect(g,p,k){
 const info=SPIRITS[k];if(!info)return;
 if(k==='sprout'){draw(g,p);add(g,p.name+' 遇到'+info.name+'：'+info.description);return;}
 clearSpirit(p);p.spirit=k;
 if(k==='sun')p.bless=4;
 else if(k==='fog')p.fog=2;
 else if(modern(g)){
  p.spiritTurns=4+(g.settings.talents&&p.avatar===12?1:0);
  if(k==='angelic'||k==='devil'){
   const target=Object.entries(g.properties).filter(([,a])=>a.owner===p.id&&(k==='angelic'?a.level<4:a.level>0)).sort((a,b)=>b[1].level-a[1].level)[0];
   if(target)target[1].level+=k==='angelic'?1:-1;
  }
 }
 add(g,p.name+' 遇到'+info.name+'：'+info.description);
}
function clearSpirit(p){p.spirit=null;p.spiritTurns=0;p.bless=0;p.fog=0;}
function draw(g,p,kind){
 const max=isBoss(p)&&p.boss==='doctor'&&g.settings.difficulty!=='easy'?16:12;
 if(p.hand.length>=max)return;
 const normal=modern(g)?(g.mode==='brawl'?HEAT_CARDS:CLASSIC_CARDS):g.mode==='brawl'?['remote','reverse','shield','launch','trap','launch','trap']:cardIds;
 const pool=g.mapId==='angel'||modern(g)&&map(g).mech?[...normal,'tide']:normal;
 const id=kind??pool[dice(g,pool.length)];
 if(!Object.hasOwn(CARDS,id))return;
 if(modern(g)&&COMBOS[id]&&p.hand.includes(id)){
  const n=p.hand.indexOf(id);p.hand.splice(n,1,COMBOS[id]);add(g,p.name+' 自动合成 '+CARDS[COMBOS[id]][0]);return;
 }
 p.hand.push(id);add(g,p.name+' 获得 '+CARDS[id][0]);
}
function ranking(g){
 const m=map(g);
 const row=g.players.map(p=>({id:p.id,name:p.name,team:p.team,bankrupt:p.bankrupt,assets:p.cash+p.deposit+Object.entries(p.holdings).reduce((n,[k,s])=>n+s*g.stocks[k],0)+Object.entries(g.properties).reduce((n,[k,a])=>n+(a.owner===p.id?m.tiles[k].base*g.priceIndex*(1+a.level*.55):0),0)}));
 return row.map(p=>({...p,assets:Math.floor(p.assets)})).sort((a,b)=>Number(a.bankrupt)-Number(b.bankrupt)||b.assets-a.assets);
}
function finish(g,reason,now){
 const rk=ranking(g),byTeam=new Map();
 for(const p of rk)if(!p.bankrupt)byTeam.set(p.team,(byTeam.get(p.team)??0)+p.assets);
 const best=Math.max(0,...byTeam.values());
 g.result={reason,at:now,winners:rk.filter(p=>byTeam.has(p.team)&&byTeam.get(p.team)===best).map(p=>p.id),ranking:rk};
 g.phase='finished';g.motion=null;status(g,'done',now);
}
function check(g,now){
 const lord=g.players.find(isBoss);
 if(lord?.bankrupt&&live(g).some(x=>x.id!=='lord')){finish(g,'领主破产，按存活阵营资产结算',now);return true;}
 if(new Set(live(g).map(p=>p.team)).size<=1){finish(g,'只剩一方未破产',now);return true;}
 if(g.settings.limit&&g.round>g.settings.limit){finish(g,'比赛天数已到，按资产排名',now);return true;}
 return false;
}
function turn(g,now){
 if(check(g,now))return;
 const before=player(g,g.actor);before.bless=Math.max(0,before.bless-1);
 if(modern(g)&&before.spiritTurns>0&&!--before.spiritTurns)clearSpirit(before);
 do {g.turnIndex++;
  if(g.turnIndex>=g.order.length){
   g.turnIndex=0;g.round++;
   if(g.round%g.settings.priceDays===0){g.priceIndex=Math.min(5,g.priceIndex+1);add(g,'城市物价升至 '+g.priceIndex+' 倍');}
   if(g.round%5===0)for(const p of live(g)){const gain=Math.floor(p.deposit*(g.settings.talents&&p.avatar===9?.08:.05));p.deposit+=gain;if(gain)add(g,p.name+' 收到存款利息 '+gain);}
   if(modern(g)){
    const m=map(g);
    if(m.mech?.kind==='storm'&&(g.round-1)%(m.mech.interval??2)===0){
     const track=m.mech.track??[];if(track.length){g.stormIndex=((g.stormIndex??-1)+1)%track.length;g.storm=track[g.stormIndex];add(g,'旋风移到 '+m.tiles[g.storm].name);}
    }
    if(g.mapId==='sleepless'&&g.round%3===0){g.mechanism=!g.mechanism;add(g,'灯阵昼夜交替，传送配对变动');}
    if(g.trader)g.trader.position=(g.trader.position+2+dice(g,4))%m.outer;
    if(g.round%5===0&&g.tickets?.length){
     const lucky=1+dice(g,6),winning=g.tickets.filter(t=>t.number===lucky&&live(g).some(x=>x.id===t.owner));
     add(g,'第 '+g.round+' 天开奖：'+lucky+' 号');
     if(winning.length){const n=Math.floor(g.lotteryPot/winning.length);for(const t of winning){const x=player(g,t.owner);x.cash+=n;add(g,x.name+' 彩票中奖 '+n);}g.lotteryPot=3000;}
     g.tickets=[];
    }
    for(const a of Object.values(g.properties))if(a.owner&&a.building==='energy'){const x=player(g,a.owner);if(x&&!x.bankrupt)x.cash+=180*g.priceIndex*Math.max(1,a.level);}

    if(g.settings.limit===0&&g.round>1000){finish(g,'达到服务器回合保护上限',now);return;}
   }
   for(const npc of (g.spirits??[]))npc.position=(npc.position+npc.dir*(1+dice(g,4))+map(g).outer)%map(g).outer;
   for(const k of Object.keys(g.stocks))g.stocks[k]=clamp(g.stocks[k]+dice(g,11)-5,10,200);
  }
  g.actor=g.order[g.turnIndex];
 } while(player(g,g.actor).bankrupt);
 if(check(g,now))return;
 g.usedCards=0;g.traded=0;g.remaining=0;const p=player(g,g.actor);
 if(p.fog>0){p.fog--;debt(g,p,500*g.priceIndex,null,'雾伞的迷路开销');if(p.bankrupt){if(!check(g,now))motion(g,'pause',now,450);return;}}
 if(modern(g)){
  if(p.spirit==='poor'){debt(g,p,650*g.priceIndex,null,'穷神开销');if(p.bankrupt){if(!check(g,now))motion(g,'pause',now,400);return;}}
  if(p.spirit==='luck')draw(g,p);
  if(p.boss==='moon'&&g.settings.difficulty!=='easy'&&g.round%3===0)p.shield=true;
 }
 if(modern(g)&&p.releasePending&&!(p.restTurns>0)){p.releasePending=false;const king=g.players.find(x=>x.boss==='kraken'&&!x.bankrupt);if(king&&g.settings.difficulty!=='easy'&&king.id!==p.id)draw(g,king,'sleep');}
 if(p.skip||p.restTurns>0){p.skip=false;if(p.restTurns>0)p.restTurns--;add(g,p.name+' 本回合休息'+(p.restTurns?'（余 '+p.restTurns+' 回合）':''));motion(g,'pause',now,500);}
 else status(g,'turn',now);
}
const legal=(type,extras)=>({type,...extras});
export function createGame({seats,mapId='harbor',mode='free',seed=1,now=Date.now(),settings={}}){
 const requested=settings.lord??'harbor',encounter=mode==='challenge'&&Object.hasOwn(LORDS,requested)&&requested!=='harbor';
 controls(Array.isArray(seats)&&seats.length>=(encounter?1:2)&&seats.length<=4,'需要2–4个座位',400);
 controls(Object.hasOwn(MODES,mode)&&Object.hasOwn(MAPS,mapId),'模式或地图无效',400);
 const s={...base,...settings};
 for(const [key,min,max] of [['initial',3000,100000],['deposit',0,100000],['cards',0,6],['limit',0,120],['priceDays',1,20],['turnSeconds',15,120]])
  controls(Number.isInteger(s[key])&&s[key]>=min&&s[key]<=max,'比赛参数无效：'+key,400);
 controls(Object.hasOwn(TEAM_OPTIONS,s.teams)&&Object.hasOwn(LORDS,s.lord)&&Object.hasOwn(routeLabel,s.market)&&['choice','stop'].includes(s.junction)&&typeof s.campaign==='boolean'&&typeof s.talents==='boolean'&&['easy','normal','hard'].includes(s.difficulty),'比赛参数无效',400);
 const g={schema:2,rulesVersion:VERSION,...(s.campaign||encounter?{edition:4}:{}),rng:(seed>>>0)||1,mapId,mode,settings:s,phase:'playing',stage:'turn',round:1,turnIndex:0,priceIndex:1,
  order:[],actor:null,players:[],properties:{},stocks:{tram:35,rivers:42,market:50},obstacles:{},mechanism:false,
  pending:null,motion:null,motionSerial:0,deadline:0,remaining:0,usedCards:0,traded:0,history:[],eventSerial:0,lastRoll:null,result:null,lotteryPot:3000,spirits:mode==='brawl'?[]:[{kind:'sun',position:11,dir:1},{kind:'fog',position:25,dir:-1},...(mapId==='angel'?[{kind:'sprout',position:4,dir:1}]:[])]};
 const m=map(g);
 if(modern(g)&&mode!=='brawl'){
  const n=m.outer;
  for(let k=0;k<Math.min(6,ACTIVE_SPIRITS.length);k++){
   const spirit=ACTIVE_SPIRITS[(k+(g.rng%ACTIVE_SPIRITS.length))%ACTIVE_SPIRITS.length];
   if(g.spirits.some(a=>a.kind===spirit))continue;
   g.spirits.push({kind:spirit,position:(3+k*4)%n,dir:k%2?-1:1});
  }
 }
 if(modern(g)){g.trader={position:Math.floor(m.outer*.31),dir:1};g.tickets=[];if(m.mech?.kind==='storm')g.storm=m.mech.track?.[0];}
 for(const t of m.tiles.filter(isEstate))g.properties[t.id]={owner:null,level:mode==='snatch'&&(t.id%3===0||t.inner&&t.id%2===0)?(t.type==='large'?2:1):0,building:'house'};
 const participants=encounter?[...seats,{id:'lord',avatar:LORDS[requested].avatar,name:LORDS[requested].name,ai:true}]:seats;
 participants.forEach((seat,i)=>{
  const avatar=Number.isInteger(seat.avatar)&&PLAYERS[seat.avatar]?seat.avatar:0;
  const team=encounter?(seat.id==='lord'?9:s.teams==='coop'?0:s.teams==='pairs'?i%2:i):s.teams==='pairs'&&seats.length===4?i%2:i;
  const p={id:seat.id,name:seat.name,avatar,team,color:seatLook(i,seat.id==='lord').color,position:Math.floor(i*m.outer/participants.length),cash:s.initial,deposit:s.deposit,hand:[],holdings:{tram:0,rivers:0,market:0},dir:1,shield:s.talents&&avatar===1,bless:0,fog:0,spirit:null,skip:false,bankrupt:false,nextRoll:null};
  if(modern(g))Object.assign(p,{spiritTurns:0,restTurns:0,vehicle:1,slow:0,bomb:null,gloryUntil:0});
  if(encounter&&seat.id==='lord')p.boss=requested;
  g.players.push(p); for(let j=0;j<s.cards+(s.talents&&avatar===3?1:0);j++)draw(g,p);
 });
 if(mode==='challenge'){
  const boss=encounter?player(g,'lord'):g.players.find(p=>seats.find(s=>s.id===p.id)?.ai);controls(boss,'挑战赛至少需要一个电脑席位',409);
  boss.name='领主 · '+(encounter?LORDS[requested].name:({harbor:'雾港掌舵人',ridge:'星岭筑城师',angel:'潮门守望者'}[mapId]??'地方守望者'));
  const chosen={easy:1,normal:2,hard:4}[s.difficulty];
  boss.cash=Math.floor(boss.cash*[1,1,1.25,1.45,1.6][chosen]);
  boss.deposit+=chosen*700;
  const estates=m.tiles.filter(isEstate);
  for(let i=0;i<chosen&&i*2<estates.length;i++)g.properties[estates[i*2].id]={owner:boss.id,level:chosen===4?2:1,building:'house'};
  draw(g,boss,'build');
  if(encounter){
   if(boss.boss==='doctor'&&s.difficulty!=='easy')for(let i=0;i<chosen;i++)draw(g,boss);
   if(boss.boss==='kraken'){draw(g,boss,'steal');draw(g,boss,'launch');}
   if(boss.boss==='moon')draw(g,boss,'shield');
  }
 }
 g.order=g.players.map(p=>p.id);g.actor=g.order[0];status(g,'turn',now);
 add(g,'比赛开始：'+MODES[mode]);return g;
}
function cost(g,t,p){return Math.floor(t.base*g.priceIndex*(g.settings.talents&&p.avatar===0?.85:1));}
function rent(g,t,p){const a=g.properties[t.id],owner=player(g,a?.owner);
 if(!owner||p.team===owner.team||owner.bankrupt||a.building==='park')return 0;
 const count=map(g).tiles.filter(x=>x.group===t.group&&g.properties[x.id]?.owner===owner.id).length;
 const glory=modern(g)&&g.players.some(q=>q.team===owner.team&&(q.gloryUntil??0)>=g.round)?1.5:1;
 const gain=owner.boss==='moon'?1.25:1;
 return Math.floor(t.base*g.priceIndex*(.34+.36*a.level)*(1+.2*Math.max(0,count-1))*(a.building==='mall'?1.4:1)*glory*gain);
}
function parkPlayer(g,p,turns,where){
 const m=map(g),destination=m.tiles.find(x=>x.type===where)?.id;
 p.restTurns=Math.max(turns,p.restTurns??0);p.releasePending=true;
 if(destination!==undefined){p.position=destination;p.visualFrom=null;}
}
function move(g,p,steps,first,now){
 const m=map(g),path=[],stepsFX=[],fromPrevious=p.visualFrom;
 while(steps>0){
  const opts=routes(m,p.position,p.dir,g.mechanism);
  const auto=modern(g)&&(g.settings.junction==='stop'||p.spirit==='confused');
  if(path.length&&opts.length>1&&!auto)break;
  const next=first??opts[(auto&&opts.length>1)?dice(g,opts.length):0];first=null;
  controls(opts.includes(next),'路口不可达');
  p.visualFrom=p.position;p.position=next;path.push(next);steps--;
  for(const npc of (g.spirits??[]))if(npc.position===next){spiritEffect(g,p,npc.kind);stepsFX.push({key:npc.kind==='sprout'?'sprout':['fog','poor','misfortune','devil','confused'].includes(npc.kind)?'fog':'fortune',tile:next,step:path.length,...(g.mapId==='angel'?{spirit:npc.kind==='sprout'?'sprout':['fog','poor','misfortune','devil','confused'].includes(npc.kind)?'fog':'sun',...(['wealth','poor'].includes(npc.kind)?{spiritForm:npc.kind}:{})}:{})});npc.position=(next+npc.dir*5+m.outer)%m.outer;}
  const t=m.tiles[next],ob=g.obstacles[next];
  if(t.type==='start'){const n=(g.settings.talents&&p.avatar===2?950:650)*g.priceIndex*(p.spirit==='wealth'?2:1);p.cash+=n;add(g,p.name+' 经过起点，获得 '+n);stepsFX.push({key:'reward',tile:next,amount:n,step:path.length});}
  if(ob&&ob.owner!==p.id&&player(g,ob.owner)?.team!==p.team){
   delete g.obstacles[next];
   if(ob.kind==='barrier'){steps=0;add(g,p.name+' 在路障前停止');stepsFX.push({key:'trap',tile:next,step:path.length});}
   else {const hit=debt(g,p,(ob.kind==='mine'?2100:1900)*g.priceIndex,player(g,ob.owner),ob.kind==='mine'?'地雷':'陷阱',true);
    // Identify a placed card for the renderer; ordinary hazards and mines keep their existing cue.
    stepsFX.push({key:hit.blocked?'block':'trap-hit',tile:next,actor:p.id,amount:hit.paid,step:path.length,...(g.mapId==='angel'&&(ob.kind===undefined||ob.kind==='trap')?{trapOwner:ob.owner}:{})});
    if(ob.kind==='mine'&&!hit.blocked&&!p.bankrupt){g.forcedCare='hospital';steps=0;}
    if(p.bankrupt||g.forcedCare)break;
   }
  }
  if(modern(g)&&g.storm===next){
   const n=debt(g,p,(m.mech?.damage??800)*g.priceIndex,null,'迁沙旋风',true);
   if(!n.blocked&&!p.bankrupt&&p.hand.length&&!(g.settings.talents&&p.avatar===13)){p.hand.splice(dice(g,p.hand.length),1);add(g,p.name+' 被旋风卷走一张牌');}
   stepsFX.push({key:n.blocked?'block':'fog',tile:next,amount:n.paid,step:path.length});if(p.bankrupt)break;
  }
  if(p.bomb&&--p.bomb.steps<=0){const bomb=p.bomb;p.bomb=null;const hit=debt(g,p,4000*g.priceIndex,player(g,bomb.owner),'定时玩具弹',true);stepsFX.push({key:hit.blocked?'block':'trap-hit',tile:next,amount:hit.paid,step:path.length});
   if(!hit.blocked&&!p.bankrupt){g.forcedCare='hospital';steps=0;}if(p.bankrupt||g.forcedCare)break;
  }
  if(modern(g)&&t.type==='lotto'&&!g.tickets?.some(a=>a.owner===p.id)&&p.cash>=400*g.priceIndex){g.offer='lotto';break;}
 }
 g.remaining=p.bankrupt?0:steps;
 const cadence=[250,285,243,304,261,272,313,292][p.avatar]??260;
 motion(g,'walk',now,path.length*cadence+145,{path,from:g.walkFrom,fromPrevious,stepsFX,cadence,land:145});
}
function flipTide(g){g.mechanism=!g.mechanism;const m=map(g);
 if(g.mapId==='angel')add(g,g.mechanism?'潮门开启：风塔至潮门的隐潮高桥可选':'潮门关闭：高桥不再进人，桥上玩家可继续走出');
 else add(g,(m.mech?.label??'地图机关')+'：'+(g.mechanism?'线路 B':'线路 A')+' 生效');
}
function stock(p,g){return modern(g)&&g.settings.market==='local'?'deposit':'cash';}
function isMerchant(g,t){return modern(g)&&(t.type==='merchant'||g.trader?.position===t.id)&&g.mode!=='brawl';}
function allowedTransport(g,t,p){
 const m=map(g);let lines=m.mech?.links??[];
 if(g.mapId==='sleepless'&&g.mechanism)lines=[[2,13],[22,31]];
 const fare=Math.floor((m.mech?.fare??200)*g.priceIndex*(g.settings.talents&&p.avatar===11?.5:1));
 return {fare,to:[...new Set(lines.filter(line=>line.includes(t.id)).map(line=>line.find(x=>x!==t.id)))]};
}
function shopOffer(g,v){
 const choices=['remote','build','shield','trap','barrier','summon','robot','slow','steal','bike','car','audit',...((g.mapId==='angel'||map(g).mech)?['tide']:[])];
 if(v)return ['remote','shield','slow','barrier'];
 const pick=[];while(pick.length<4){pick.push(choices.splice(dice(g,choices.length),1)[0]);}return pick;
}
const quoteTakeover=(g,t)=>Math.floor(t.base*g.priceIndex*(1+(g.properties[t.id]?.level??0)*.55));
function rewardBookstore(g,p){
 if(!modern(g))return;
 for(const x of live(g).filter(q=>q.team===p.team&&q.id!==p.id))
  if(Object.values(g.properties).some(t=>t.owner===x.id&&t.building==='bookstore')&&dice(g,10)<4)draw(g,x);
}
function robotStep(g,p,first,now){
 const m=map(g),r=g.robot;let next=first,steps=0;
 while(r.steps>0){
  const options=routes(m,r.position,p.dir,g.mechanism);
  if(options.length>1&&next===undefined)break;
  const t=next??options[0];next=undefined;
  if(t===undefined)break;
  r.path.push(t);r.position=t;r.steps--;steps++;
  if(g.obstacles[t]){delete g.obstacles[t];r.cleared++;}
 }
 if(r.steps>0){decision(g,'robot',now,{options:routes(m,r.position,p.dir,g.mechanism)});return;}
 add(g,p.name+' 的机器娃娃清扫了 '+r.cleared+' 个路面道具');
 motion(g,'effect',now,820,{fx:{key:'supply',tile:r.position,from:p.position},robotPath:r.path});g.robot=null;
}
function decision(g,kind,now,more={}){status(g,'choice',now,{kind,...more});}
function landing(g,now){
 const p=player(g,g.actor),m=map(g),t=m.tiles[p.position];
 if(check(g,now))return;
 if(p.bankrupt){turn(g,now);return;}
 if(g.forcedCare){const where=g.forcedCare;g.forcedCare=null;parkPlayer(g,p,1,where);add(g,p.name+' 休养一回合');turn(g,now);return;}
 if(g.offer){g.offer=null;decision(g,'lotto',now,{passing:true});return;}
 if(g.remaining>0&&modern(g)&&p.spirit==='confused'){g.walkFrom=p.position;move(g,p,g.remaining,undefined,now);return;}
 if(g.remaining>0){const options=routes(m,p.position,p.dir,g.mechanism);decision(g,'route',now,{options});return;}
 if(isMerchant(g,t)){if(g.settings.talents&&p.avatar===7)draw(g,p);decision(g,'merchant',now,{offer:shopOffer(g,true)});return;}
 if(t.type==='arcade'&&modern(g)){
  g.arcade=createArcade(arcadeFor(t.id),n=>dice(g,n));decision(g,'arcade',now);return;
 }
 if(t.type==='station'&&modern(g)){const dst=allowedTransport(g,t,p);if(dst.to.length)decision(g,'transport',now,dst);else turn(g,now);return;}
 if(isEstate(t)){
  const a=g.properties[t.id],owner=player(g,a.owner);
  if(!a.owner||a.owner===p.id||modern(g)&&owner?.team===p.team){decision(g,'estate',now,{tile:t.id});return;}
  if(owner.team!==p.team){
   if(modern(g)&&p.spirit==='earth'&&p.cash>=quoteTakeover(g,t)){decision(g,'takeover',now,{tile:t.id});return;}
   if(modern(g)&&a.building==='hotel'&&!p.shield)p.restTurns=Math.max(1,p.restTurns??0);
   const hit=debt(g,p,rent(g,t,p),owner,'租金',true);
   if(hit.paid||hit.blocked){motion(g,'settle',now,850,{fx:{key:hit.blocked?'block':'debit',tile:t.id,to:owner.position,target:p.id,amount:hit.paid}});return;}
  }
  turn(g,now);return;
 }
 if(t.type==='bank'||t.type==='shop'){
  if(g.mechanism&&g.mapId!=='angel'&&!m.mech){add(g,t.name+' 受机关影响，暂停营业');turn(g,now);}
  else decision(g,t.type,now,t.type==='shop'&&modern(g)?{offer:shopOffer(g,false)}:{});
  return;
 }
 if(t.type==='lotto'){if(modern(g)&&g.tickets?.some(q=>q.owner===p.id))turn(g,now);else decision(g,'lotto',now);return;}
 if(t.type==='magic'){decision(g,'magic',now);return;}
 if(t.type==='switch'){decision(g,'switch',now);return;}
 if(t.type==='news'){
  const n=[800,1200,-700][dice(g,3)]*g.priceIndex;
  if(n>=0){p.cash+=n;add(g,'新闻：'+p.name+' 获得 '+n+' 补贴');}else debt(g,p,-n,null,'城市维修税');
 }
 if(t.type==='supply'){draw(g,p);motion(g,'settle',now,700,{fx:{key:'supply',tile:t.id}});return;}
 if(t.type==='hazard'){const hit=debt(g,p,1300*g.priceIndex,null,'冲击格',true);if(!p.bankrupt)draw(g,p,'shield');motion(g,'settle',now,850,{fx:{key:hit.blocked?'block':'trap-hit',tile:t.id,target:p.id,amount:hit.paid}});return;}
 if(t.type==='rest'){p.cash+=350*g.priceIndex;add(g,p.name+' 在街角休息');}
 turn(g,now);
}
export function legalActions(g,id){
 if(g.phase!=='playing'||g.motion||g.actor!==id)return [];
 const p=player(g,id),m=map(g),q=g.pending;
 if(p.bankrupt)return [];
 const ops=[];
 if(g.stage==='turn'){
  ops.push({type:'roll'});
  if(modern(g)&&p.vehicle>1)for(let count=1;count<=p.vehicle;count++)if(count!==(p.preferredDice??p.vehicle))ops.push(legal('dice-count',{count}));
  if(g.mode!=='brawl'&&g.traded<2&&g.settings.market!=='online')for(const k of Object.keys(g.stocks)){if(p[stock(p,g)]>=g.stocks[k]*10)ops.push(legal('stock',{stock:k,qty:10}));if(p.holdings[k])ops.push(legal('stock',{stock:k,qty:-Math.min(10,p.holdings[k])}));}
  if(g.usedCards<2)p.hand.forEach((c,index)=>{
   if(c==='tide'&&g.mapId!=='angel'&&(!modern(g)||!m.mech))return;
   if(c==='remote'||c==='superdice')for(let die=1;die<=(c==='superdice'?12:6);die++)ops.push(legal('card',{index,die}));
   else if(TARGET_CARDS.has(c))for(const x of live(g)){
    if(c==='dismiss'){if(x.spirit&&(x.id===id||closeTo(g,p,x.position)))ops.push(legal('card',{index,target:x.id}));continue;}
    if(x.team===p.team||c==='steal'&&(!x.hand.length||x.boss==='kraken')||c==='timebomb'&&x.bomb)continue;
    if(p.boss==='kraken'&&['steal','launch','superlaunch'].includes(c)||closeTo(g,p,x.position))ops.push(legal('card',{index,target:x.id}));
   }
   else if(['build','rebuild','takeover'].includes(c)){for(const [k,a] of Object.entries(g.properties)){
    const t=m.tiles[k],o=player(g,a.owner);
    if(c==='build'&&a.owner===id&&a.level<4||c==='rebuild'&&a.owner&&a.owner!==id&&o?.team!==p.team&&closeTo(g,p,+k)||c==='rebuild'&&a.owner===id||c==='takeover'&&o&&o.team!==p.team&&closeTo(g,p,+k)&&p.cash>=quoteTakeover(g,t))ops.push(legal('card',{index,tile:Number(k)}));
   }}
   else if(c==='teleport'){for(const t of m.tiles)if(t.id!==p.position&&['start','shop','bank','lotto','arcade','station','switch'].includes(t.type))ops.push(legal('card',{index,tile:t.id}));}
   else if(['trap','mine','barrier'].includes(c)&&g.obstacles[p.position])return;
   else if(c==='bike'&&p.vehicle>=2||c==='car'&&p.vehicle>=3)return;
   else ops.push(legal('card',{index}));
  });
  return ops;
 }
 if(q?.kind==='route')return q.options.map(target=>legal('direction',{target}));
 if(q?.kind==='robot')return q.options.map(target=>legal('robot-direction',{target}));
 if(q?.kind==='arcade')return arcadeOptions(g.arcade);
 if(q?.kind==='transport'&&p.cash>=q.fare)for(const tile of q.to)ops.push(legal('transport',{tile}));
 if(q?.kind==='takeover'&&p.cash>=quoteTakeover(g,m.tiles[q.tile]))ops.push(legal('takeover',{tile:q.tile}));
 if(q?.kind==='estate'){
  const t=m.tiles[q.tile],a=g.properties[q.tile],owner=player(g,a.owner);
  if(!a.owner&&p.cash>=cost(g,t,p))ops.push(legal('buy',{tile:t.id}));
  if((a.owner===id||modern(g)&&owner?.team===p.team)&&a.level<4&&p.cash>=upgradePrice(g,p,t)){
   for(const building of t.type==='large'?(modern(g)?['house','mall','park','bookstore','energy','hotel']:['house','mall','park']):['house'])ops.push(legal('upgrade',{tile:t.id,building}));
  }
 }
 if(q?.kind==='bank'){
  if(p.cash>0)ops.push(legal('bank',{amount:Math.min(p.cash,1000*g.priceIndex)}),legal('bank',{amount:p.cash}));
  if(p.deposit>0)ops.push(legal('bank',{amount:-Math.min(p.deposit,1000*g.priceIndex)}),legal('bank',{amount:-p.deposit}));
 }
 if(['shop','merchant'].includes(q?.kind)&&p.hand.length<12)for(const c of shopOfferedCards(g))if(p.cash>=shopPrice(g,p,q.kind==='merchant'))ops.push(legal('shop',{card:c}));
 if(q?.kind==='lotto'&&p.cash>=400*g.priceIndex&&(!modern(g)||!g.tickets?.some(x=>x.owner===id)))for(let n=1;n<=(modern(g)?6:3);n++)ops.push(legal('lotto',{number:n}));
 if(q?.kind==='magic')ops.push(legal('magic',{choice:'cards'}),legal('magic',{choice:'fortune'}));
 if(q?.kind==='switch')ops.push({type:'toggle'});
 ops.push({type:'done'});
 return [...new Map(ops.map(a=>[JSON.stringify(a),a])).values()];
}
function continueAfterTicket(g,p,now){
 if(g.remaining>0){
  const options=routes(map(g),p.position,p.dir,g.mechanism);
  if(options.length>1&&g.settings.junction==='choice'&&p.spirit!=='confused')decision(g,'route',now,{options});
  else{g.walkFrom=p.position;move(g,p,g.remaining,undefined,now);}
 }else turn(g,now);
}
function takeTitle(g,p,t){
 const a=g.properties[t.id],owner=player(g,a.owner),n=quoteTakeover(g,t);
 p.cash-=n;if(owner)owner.cash+=n;a.owner=p.id;add(g,p.name+' 按 '+n+' 收购 '+t.name+'，保留楼级');
 return n;
}
export function act(input,id,a,now=Date.now()){
 controls(a&&typeof a==='object'&&!Array.isArray(a),'操作无效',400);
 controls(legalActions(input,id).some(x=>Object.keys(x).length===Object.keys(a).length&&Object.entries(x).every(([k,v])=>a[k]===v)),'不是当前可执行的操作');
 const g=structuredClone(input),p=player(g,id),m=map(g);
 delete g.arrival;
 if(a.type==='roll'){
  const locked=p.nextRoll,count=Math.max(1,p.preferredDice??p.vehicle??1);
  const values=modern(g)&&p.slow>0?[1]:locked!==null&&locked!==undefined?[locked]:Array.from({length:modern(g)?count:1},()=>1+dice(g,6));
  if(p.slow>0)p.slow--;
  const n=values.reduce((x,y)=>x+y,0);p.nextRoll=null;g.lastRoll=n;g.remaining=n;add(g,p.name+' 掷出 '+(values.length>1?values.join(' + ')+' = ':'')+n+' 点');
  motion(g,'dice',now,1030,{value:n,values,fx:{key:'dice',tile:p.position,value:n,values}});
 }else if(a.type==='dice-count'){p.preferredDice=a.count;}
 else if(a.type==='direction'){g.walkFrom=p.position;move(g,p,g.remaining,a.target,now);}
 else if(a.type==='robot-direction'){robotStep(g,p,a.target,now);}
 else if(a.type==='transport'){
  p.cash-=g.pending.fare;p.position=a.tile;p.visualFrom=null;g.remaining=0;
  add(g,p.name+' 乘 '+(m.mech?.label??'交通')+' 抵达 '+m.tiles[a.tile].name);
  motion(g,'settle',now,860,{fx:{key:'reverse',tile:a.tile}});
 }else if(a.type==='arcade'){
  const result=arcadePlay(g.arcade,a);
  if(result.finished){
   const award=Math.floor(result.reward*g.priceIndex*(g.settings.talents&&p.avatar===8?1.2:1));p.cash+=award;g.lastArcade={kind:result.kind,reward:award,at:now,actor:p.id};g.arcade=null;
   add(g,p.name+' 完成小游戏，奖金 '+award);motion(g,'settle',now,720,{fx:{key:'reward',tile:p.position,amount:award}});
  }else decision(g,'arcade',now);
 }else if(a.type==='takeover'){
  const n=takeTitle(g,p,m.tiles[a.tile]);motion(g,'build',now,720,{fx:{key:'purchase',tile:a.tile,amount:n}});
 }else if(a.type==='done'){
  if(g.pending?.kind==='lotto'&&g.pending.passing)continueAfterTicket(g,p,now);
  else if(g.pending?.kind==='takeover'){
   const t=m.tiles[g.pending.tile],o=player(g,g.properties[t.id].owner),hit=debt(g,p,rent(g,t,p),o,'租金',true);
   motion(g,'settle',now,700,{fx:{key:hit.blocked?'block':'debit',tile:t.id,amount:hit.paid,target:p.id,to:o?.position}});
  }else{if(['shop','merchant'].includes(g.pending?.kind))rewardBookstore(g,p);turn(g,now);}
 } else if(a.type==='buy'){
  const t=m.tiles[a.tile],n=cost(g,t,p);p.cash-=n;g.properties[t.id].owner=id;add(g,p.name+' 买下 '+t.name+'，花费 '+n);motion(g,'build',now,790,{tile:t.id,fx:{key:'purchase',tile:t.id,amount:n,discount:g.settings.talents&&p.avatar===0}});
 }else if(a.type==='upgrade'){
  const t=m.tiles[a.tile],n=upgradePrice(g,p,t);p.cash-=n;const b=g.properties[t.id];b.level++;b.building=a.building;add(g,p.name+' 升级 '+t.name);motion(g,'build',now,830,{tile:t.id,fx:{key:'build',tile:t.id,amount:n}});
 }else if(a.type==='bank'){p.cash-=a.amount;p.deposit+=a.amount;add(g,p.name+(a.amount>0?' 存入 ':' 取出 ')+Math.abs(a.amount));turn(g,now);}
 else if(a.type==='shop'){p.cash-=shopPrice(g,p,g.pending?.kind==='merchant');draw(g,p,a.card);if(modern(g)&&g.pending?.kind==='shop'&&g.settings.talents&&p.avatar===10)draw(g,p);rewardBookstore(g,p);motion(g,'settle',now,690,{fx:{key:'supply',tile:p.position}});}
 else if(a.type==='lotto'){
  p.cash-=400*g.priceIndex;g.lotteryPot+=400*g.priceIndex;
  if(modern(g)){
   (g.tickets??=[]).push({owner:id,number:a.number});add(g,p.name+' 买入 '+a.number+' 号，逢 5 的倍数天开奖');
   motion(g,'ticket',now,660,{fx:{key:'ticket',tile:p.position}});return g;
  }
  const win=1+dice(g,6)===a.number,amount=win?g.lotteryPot:0;if(win){p.cash+=amount;add(g,p.name+' 中奖 '+amount);g.lotteryPot=3000;}else add(g,'彩票未中，下次再试');
  motion(g,'settle',now,810,{fx:{key:win?'reward':'ticket',tile:p.position,amount}});
 }else if(a.type==='magic'){if(a.choice==='cards'){draw(g,p);draw(g,p);}else {p.bless=4;add(g,p.name+' 获得好运祝福');}motion(g,'settle',now,840,{fx:{key:a.choice==='cards'?'supply':'fortune',tile:p.position}});}
 else if(a.type==='toggle'){
  if(g.mapId==='angel'||modern(g)&&m.mech)flipTide(g);
  else{g.mechanism=!g.mechanism;p.dir*=-1;add(g,'机关'+(g.mechanism?'开启：部分店面关门、支路关闭':'复位：店面与支路重新开放'));}
  if(g.mode==='brawl'&&g.mapId!=='angel'&&!m.mech){const obs=Object.entries(g.obstacles);g.obstacles=Object.fromEntries(obs.map(([k,v])=>[(Number(k)+2)%m.tiles.length,v]));}
  motion(g,'settle',now,780,{fx:{key:g.mapId==='angel'?'tide':'reverse',tile:p.position,variant:g.mechanism?'open':'closed'}});
 }else if(a.type==='stock'){
  p[stock(p,g)]-=g.stocks[a.stock]*a.qty;p.holdings[a.stock]+=a.qty;g.traded++;add(g,p.name+(a.qty>0?' 买入 ':' 卖出 ')+Math.abs(a.qty)+' 股 '+STOCKS[a.stock]);
 }else if(a.type==='card'){
  const [c]=p.hand.splice(a.index,1);g.usedCards++;add(g,p.name+' 使用 '+CARDS[c][0]);
  const victim=a.target?player(g,a.target):null,origin=p.position;
  let hit=null,key=CARD_FX[c]??c,target=undefined,estateChange;
  if(c==='remote'||c==='superdice')p.nextRoll=a.die;
  if(c==='reverse')p.dir*=-1;
  if(c==='shield')p.shield=true;
  if(['trap','barrier','mine'].includes(c))g.obstacles[p.position]={owner:id,...(c!=='trap'?{kind:c}:{})};
  if(c==='fortune')spiritEffect(g,p,'sun');
  if(c==='tide')flipTide(g);
  if(c==='build')g.properties[a.tile].level++;
  if(c==='launch'||c==='superlaunch'){
   hit=debt(g,victim,(c==='superlaunch'?3600:2400)*g.priceIndex,p,'冲击弹',true);target=victim.id;
   if(modern(g)&&!hit.blocked&&!victim.bankrupt&&c==='launch'&&victim.id!=='lord'){victim.restTurns=Math.max(victim.restTurns??0,1);victim.releasePending=true;}
   if(c==='superlaunch')for(const x of live(g))if(x.id!==victim.id&&x.team!==p.team&&streetDistance(postLeg(g),x.position,victim.position)<=2)debt(g,x,1450*g.priceIndex,p,'多重冲击余波',true);
  }
  if(c==='slow')victim.slow=3;
  if(c==='sleep')victim.restTurns=Math.max(2,victim.restTurns??0);
  if(c==='timebomb')victim.bomb={steps:12,owner:id};
  if(c==='steal'){const card=victim.hand.splice(dice(g,victim.hand.length),1)[0];draw(g,p,card);}
  if(c==='audit'){hit=debt(g,victim,Math.floor(victim.cash*.15),p,'查账卡',false);key='debit';target=victim.id;}
  if(c==='summon')spiritEffect(g,p,ACTIVE_SPIRITS[dice(g,ACTIVE_SPIRITS.length)]);
  if(c==='dismiss')clearSpirit(victim);
  if(c==='bike'||c==='car'){p.vehicle=c==='bike'?2:3;p.preferredDice=p.vehicle;}
  if(c==='teleport'){p.position=a.tile;p.visualFrom=null;}
  if(c==='rebuild'){
   const lot=g.properties[a.tile],from=buildings(lot),to=lot.owner===id?'mall':'park';
   if(sideBoardEnabled(g.mapId)&&lot.level>0&&from!==to)estateChange={tile:a.tile,level:lot.level,from,to};
   lot.building=to;
  }
  if(c==='takeover')takeTitle(g,p,m.tiles[a.tile]);
  if(c==='glory')p.gloryUntil=g.round+4;
  if(p.boss==='kraken'&&g.settings.difficulty==='hard'&&c!=='steal'&&dice(g,100)<25)draw(g,p,'steal');
  if(c==='robot'||c==='superclean'){g.robot={position:p.position,steps:c==='superclean'?6:3,path:[p.position],cleared:0};robotStep(g,p,undefined,now);return g;}
  const anchor=c==='tide'?(g.mapId==='angel'?17:m.mech?.switches?.[0]??p.position):a.tile??victim?.position??p.position;
  motion(g,'effect',now,hit?1250:960,{card:c,target:a.target,tile:a.tile,fx:{key,tile:anchor,from:origin,actor:id,
   ...(c==='remote'||c==='superdice'?{value:a.die}:{}),...(c==='tide'?{variant:g.mechanism?'open':'closed',mechanism:m.mech?.label}:{}),
   ...(hit?{target,amount:hit.paid,variant:hit.blocked?'blocked':'hit'}:{}),...(c==='audit'?{to:p.position}:{}),...(estateChange?{estateChange}:{})}});
 }
 return g;
}
export function tick(input,now=Date.now()){
 if(!input.motion||input.motion.end>now||input.phase!=='playing')return input;
 const g=structuredClone(input),m=g.motion,p=player(g,g.actor);g.motion=null;
 if(check(g,now))return g;
 if(m.kind==='dice'){
  const opts=routes(map(g),p.position,p.dir,g.mechanism);
  if(opts.length>1&&p.spirit!=='confused')decision(g,'route',now,{options:opts});else{g.walkFrom=p.position;move(g,p,g.remaining,p.spirit==='confused'?undefined:opts[0],now);}
 }else if(m.kind==='walk'){
  landing(g,now);
  // Preserve the public path only for its first decision. Never retain FX,
  // card data, future rolls or a movement that ended in a forced relocation.
  if(g.mapId==='angel'&&g.phase==='playing'&&!g.motion&&g.pending&&g.actor===m.actor&&p.position===m.path.at(-1)){
   g.arrival={actor:m.actor,serial:m.serial,from:m.from,path:m.path.slice(),end:m.end};
  }
 }
 else if(m.kind==='ticket')continueAfterTicket(g,p,now);
 else if(m.kind==='effect')status(g,'turn',now);
 else turn(g,now);
 return g;
}
// v1.5: only the expanded Angel Island classic economy uses this policy.
// No simulation mutates the room or reads the hidden RNG. The market model
// matches the public ±5 price steps; it is not a claim to predict the next draw.
const angelEconomy=g=>g.mapId==='angel'&&modern(g)&&['free','snatch'].includes(g.mode);
function priceOutcomes(price,days){
 let distribution=new Map([[price,1]]);
 for(let day=0;day<days;day++){
  const next=new Map();
  for(const [value,w] of distribution)for(let delta=-5;delta<=5;delta++){
   const price=clamp(value+delta,10,200);
   next.set(price,(next.get(price)??0)+w/11);
  }
  distribution=next;
 }
 return distribution;
}
// Public, deterministic estimates for the next decision; do not settle debt or consume RNG here.
function angelRentDue(g,p,t){
 let due=rent(g,t,p);
 if(p.spirit==='luck')return 0;
 if(p.bless>0)due=Math.floor(due/2);
 if(p.spirit==='misfortune')due=Math.floor(due*1.5);
 return due;
}
function angelHitDue(g,p,amount){
 let due=amount*g.priceIndex;
 if(p.spirit==='misfortune')due=Math.floor(due*1.5);
 if(p.avatar===5&&g.settings.talents)due=Math.floor(due*.78);
 return due;
}
const angelHoldingsValue=(g,p)=>Object.entries(p.holdings).reduce((sum,[sym,n])=>sum+n*g.stocks[sym],0);
function angelLanding(g,p,t){
 const a=g.properties[t.id],owner=player(g,a?.owner),bounds=g.priceIndex;
 if(a&&owner){
  if(owner.team!==p.team&&!owner.bankrupt){
   const due=angelRentDue(g,p,t);
   return p.shield?-Math.min(due,650*bounds):-due;
  }
  if(a.level<4&&a.building!=='park'&&p.cash>=upgradePrice(g,p,t)+1550*bounds)
   return (owner.id===p.id?390:240)*bounds;
  return 80*bounds;
 }
 if(a) return p.cash>=cost(g,t,p)+1550*bounds ? Math.min(1050*bounds,Math.floor(cost(g,t,p)*.54)) : 0;
 return ({magic:510,supply:330,arcade:330,rest:350,shop:150,merchant:160,bank:60,start:80,hazard:-1350,prison:-1200,hospital:-950}[t.type]??0)*bounds;
}
function angelForecast(g,p,m){
 const zones=new Set([p.position]);let front=[p.position],rentPeak=0,buyCost=0;
 // Reserve for the next roll, taking all legal directional branches into account.
 const range=(p.slow>0?1:p.nextRoll??6*(p.preferredDice??p.vehicle??1));
 for(let i=0;i<Math.min(18,range);i++){
  front=[...new Set(front.flatMap(pos=>routes(m,pos,p.dir,g.mechanism)))];
  for(const at of front){
   zones.add(at);
   const t=m.tiles[at],e=g.properties[at];if(!t)continue;
   const owner=player(g,e?.owner);
   if(e&&!owner)buyCost=Math.max(buyCost,cost(g,t,p));
   if(owner&&owner.team!==p.team)rentPeak=Math.max(rentPeak,rent(g,t,p));
  }
 }
 let pathRisk=p.bomb&&p.bomb.steps<=range?4000*g.priceIndex:0;
 for(const at of zones){
  const trap=g.obstacles[at],owner=player(g,trap?.owner);
  if(trap&&owner&&owner.team!==p.team&&trap.kind!=='barrier')pathRisk=Math.max(pathRisk,(trap.kind==='mine'?2100:1900)*g.priceIndex);
 }
 return {cashReserve:Math.max(1800*g.priceIndex,buyCost),reserve:Math.max(3200*g.priceIndex,buyCost+Math.max(1400*g.priceIndex,rentPeak+pathRisk)),maxRent:rentPeak};
}
export function angelBotTrade(g,id,actions=legalActions(g,id)){
 if(!angelEconomy(g)||g.stage!=='turn'||g.traded!==0||g.settings.market==='online')return null;
 const p=player(g,id);if(!p)return null;
 const m=map(g),wallet=stock(p,g),liquid=p.cash+p.deposit;
 const {cashReserve,reserve,maxRent}=angelForecast(g,p,m);
 const holding=Object.entries(p.holdings).reduce((sum,[sym,units])=>sum+units*g.stocks[sym],0);
 const capital=liquid+holding,days=Math.min(5,g.settings.limit?Math.max(0,g.settings.limit-g.round):5);
 const interest=wallet==='deposit'&&Math.floor((g.round+days)/5)>Math.floor(g.round/5)?(p.avatar===9&&g.settings.talents ? .08 : .05):0;
 const sell=actions.filter(a=>a.type==='stock'&&a.qty<0).sort((a,b)=>b.qty*-g.stocks[b.stock]-a.qty*-g.stocks[a.stock]);
 if(sell.length){
  const liquidityGap=liquid<reserve||(wallet==='cash'&&p.cash<cashReserve);
  const excess=holding>capital*.12;
  if(liquidityGap||excess)return {action:sell[0],reserve,cashReserve,maxRent,reason:liquidityGap?'liquidity':'exposure'};
 }
 if(days<2||p.cash<cashReserve)return null;
 let best=null;
 for(const a of actions){
  if(a.type!=='stock'||a.qty<=0)continue;
  const price=g.stocks[a.stock],amount=price*a.qty;
  if(amount>p[wallet]||liquid-amount<reserve||(wallet==='cash'&&p.cash-amount<cashReserve)||holding+amount>capital*.12||(p.holdings[a.stock]+a.qty)*price>capital*.075)continue;
  const outcomes=priceOutcomes(price,days);
  let gross=0,downside=0;
  for(const [outcome,w] of outcomes){
   const delta=(outcome-price)*a.qty;gross+=w*delta;downside+=w*Math.max(0,-delta);
  }
  const score=gross-downside*.45-amount*interest;
  if(score>=12&&(!best||score>best.score))best={action:a,reserve,cashReserve,maxRent,reason:'bounded-forecast',score,expectedGain:gross};
 }
 return best;
}
function angelFork(g,p,actions){
 const m=map(g),price=g.priceIndex,auto=g.settings.junction==='stop'||p.spirit==='confused';
 const cached=new Map(),assets=p.cash+p.deposit+angelHoldingsValue(g,p);
 const loss=-1e9;
 function path(at,steps,shield,bomb,delta,lookAhead){
  const key=[at,steps,shield,bomb,delta,lookAhead].join('/');
  if(cached.has(key))return cached.get(key);
  const result=scorePath(at,steps,shield,bomb,delta,lookAhead);
  cached.set(key,result);
  return result;
 }
 function scorePath(at,steps,shield,bomb,delta,lookAhead){
  const t=m.tiles[at];if(!t)return loss;
  let effect=0;
  const credit=t.type==='start'?(p.avatar===2&&g.settings.talents?950:650)*price*(p.spirit==='wealth'?2:1):0;
  delta+=credit;effect+=credit;
  const damage=(amount)=>{
   if(shield){shield=false;effect-=350*price;return false;}
   const due=angelHitDue(g,p,amount);
   effect-=due;delta-=due;return due>0;
  };
  const trap=g.obstacles[at],owner=player(g,trap?.owner);
  if(trap&&owner&&owner.team!==p.team){
   if(trap.kind==='barrier')steps=0;
   else if(damage(trap.kind==='mine'?2100:1900)){
    if(assets+delta<0)return loss;
    if(trap.kind==='mine')return effect-1100*price; // forced care stops movement before the bomb step
   }
  }
  if(bomb>0&&--bomb===0&&damage(4000))return assets+delta<0?loss:effect-1100*price;
  const alternatives=routes(m,at,p.dir,g.mechanism);
  if(steps>0&&alternatives.length){
   const values=alternatives.map(next=>path(next,steps-1,shield,bomb,delta,lookAhead));
   return effect+(auto?values.reduce((sum,x)=>sum+x,0)/values.length:Math.max(...values));
  }
  const due=angelRentDue(g,p,t);
  if(due>assets+delta&&!shield)return loss;
  const landing=angelLanding(g,{...p,shield,cash:Math.max(0,p.cash+delta)},t);
  if(!lookAhead||!alternatives.length)return effect+landing;
  // Pay the current landing before forecasting one more unknown 1–6 roll.
  if(due>0){if(shield)shield=false;else delta-=due;}
  const faces=Array.from({length:6},(_,n)=>Math.max(...alternatives.map(next=>path(next,n,shield,bomb,delta,false))));
  // Forecasted insolvency is a high downside, not the same as certain immediate bankruptcy.
  return effect+landing+.24*faces.reduce((sum,x)=>sum+Math.max(-12000*price,x),0)/6;
 }
 let best=null,score=-Infinity;
 for(const a of actions){
  const value=path(a.target,Math.max(0,g.remaining-1),p.shield,p.bomb?.steps??0,0,true);
  if(value>score){score=value;best=a;}
 }
 return best;
}
// Preserve only liquidity for visible next-roll obligations, not the separate
// speculative stock reserve for funding both hazards and a future plot purchase.
function angelCanSpendOnEstate(g,p,amount){
 const m=map(g),remainingCash=p.cash-amount;
 if(remainingCash<Math.min(1400*g.priceIndex,p.cash))return false;
 const range=Math.min(18,p.slow>0?1:p.nextRoll??6*(p.preferredDice??p.vehicle??1));
 const known=p.slow>0||p.nextRoll!=null;
 // Forecast each reachable lane in order. Removing the largest event
 // blindly would let a small trap consume the shield before a larger rent.
 // Keep the worst funded bill per (tile, available shield) to bound search.
 let front=[{at:p.position,shield:p.shield,due:0}],reserve=0;
 for(let i=1;i<=range&&front.length;i++){
  const forward=new Map();
  for(const prev of front)for(const at of routes(m,prev.at,p.dir,g.mechanism)){
   const next=m.tiles[at];if(!next)continue;
   let {shield,due}=prev,end=false,hospital=false;
   const pay=amount=>{
    if(amount<=0)return false;
    if(shield){shield=false;return false;}
    due+=amount;return true;
   };
   const trap=g.obstacles[at],owner=player(g,trap?.owner);
   if(trap&&owner&&owner.team!==p.team){
    if(trap.kind==='barrier')end=true;
    else if(pay(angelHitDue(g,p,trap.kind==='mine'?2100:1900))&&trap.kind==='mine')hospital=true;
   }
   if(!hospital&&p.bomb?.steps===i&&pay(angelHitDue(g,p,4000)))hospital=true;
   if(hospital||end||!known||i===range)reserve=Math.max(reserve,due+(hospital||shield?0:angelRentDue(g,p,next)));
   if(!hospital&&!end&&i<range){
    const key=at+'/'+Number(shield);
    if(!forward.has(key)||forward.get(key).due<due)forward.set(key,{at,shield,due});
   }
  }
  front=[...forward.values()];
 }
 return remainingCash+p.deposit>=reserve;
}
export function actorId(g){return g.actor;}
export function botAction(g,id){
 const a=legalActions(g,id),p=player(g,id);if(!a.length)return null;
 if(g.pending?.kind==='arcade')return arcadeBot(g.arcade)??a[0];
 if(g.pending?.kind==='robot')return a[0];
 if(g.stage==='turn'){
  const trade=angelBotTrade(g,id,a);
  if(trade)return trade.action;
  const card=a.find(o=>o.type==='card'&&(['launch','build','superlaunch','takeover','steal','car'].includes(p.hand[o.index])||p.hand[o.index]==='shield'&&!p.shield||p.hand[o.index]==='trap'&&g.mode==='brawl'));
  return card??a.find(o=>o.type==='roll');
 }
 if(g.pending?.kind==='route'&&angelEconomy(g))return angelFork(g,p,a);
 if(g.pending?.kind==='route'&&(g.mapId==='angel'||modern(g))){
  // A bot chooses by expected landing risk; ties favor alternate paths on odd days.
  const m=map(g);let best=null,bestScore=-Infinity;
  for(const op of a){let at=op.target;for(let i=1;i<g.remaining;i++){const next=routes(m,at,p.dir,g.mechanism)[0];if(next===undefined)break;at=next;}
   const t=m.tiles[at],e=g.properties[at],owner=player(g,e?.owner);
   const score=(owner&&owner.team!==p.team?-3-e.level:e&&!owner?3:t.type==='magic'||t.type==='supply'?2:1)+(op.target!==g.pending.options[0]&&g.round%2===1?.1:0);
   if(score>bestScore){best=op;bestScore=score;}
  }
  return best;
 }
 const estateOK=x=>{
  if(!angelEconomy(g))return true;
  const tile=map(g).tiles[x.tile],amount=x.type==='buy'?cost(g,tile,p):upgradePrice(g,p,tile);
  return angelCanSpendOnEstate(g,p,amount);
 };
 return a.find(x=>x.type==='buy'&&p.cash>1800*g.priceIndex&&estateOK(x))??a.find(x=>x.type==='upgrade'&&x.building!=='park'&&p.cash>3500*g.priceIndex&&estateOK(x))??a.find(x=>x.type==='direction')??a.find(x=>x.type==='magic')??a.find(x=>x.type==='transport'&&x.tile!==p.position&&p.cash>3500)??a.find(x=>x.type==='toggle')??a.find(x=>x.type==='shop'&&p.hand.length<4&&p.cash>2800*g.priceIndex)??a.find(x=>x.type==='done')??a[0];
}
export function viewFor(g,id){
 const v=structuredClone(g);
 if(g.arcade)v.arcade=arcadeView(g.arcade,id===g.actor);
 if(g.tickets)v.tickets=g.tickets.filter(x=>x.owner===id);
 delete v.rng;delete v.walkFrom; v.players.forEach((p,i)=>{p.color=seatLook(i,p.id==='lord').color;p.cardCount=p.hand.length;if(p.id!==id){delete p.hand;delete p.nextRoll;}});
 v.legalActions=legalActions(g,id);v.respondent=g.actor;
 v.assets=Object.fromEntries(ranking(g).map(p=>[p.id,p.assets]));return v;
}
export function assertState(g){
 const ok=(pass,msg)=>controls(pass,msg,400);
 ok(g.schema===2&&g.rulesVersion===VERSION&&Object.hasOwn(MAPS,g.mapId)&&Object.hasOwn(MODES,g.mode),'存档版本无效');
 const ids=g.players.map(p=>p.id),m=map(g);
 ok(ids.length>=2&&ids.length<=(g.players.some(isBoss)?5:4)&&new Set(ids).size===ids.length&&ids.includes(g.actor),'存档席位无效');
 for(const p of g.players){ok(m.tiles[p.position]&&Number.isSafeInteger(p.cash)&&p.cash>=0&&Number.isSafeInteger(p.deposit)&&p.deposit>=0&&p.hand.every(c=>Object.hasOwn(CARDS,c)),'存档玩家状态无效');}
 for(const [k,a] of Object.entries(g.properties))ok(isEstate(m.tiles[k])&&(!a.owner||ids.includes(a.owner))&&a.level>=0&&a.level<=4,'存档地产无效');
 return true;
}
