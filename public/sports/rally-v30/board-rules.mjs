export const RACERS = [
  { name:'铃耳', animal:'邮差兔', icon:'✉', color:'#ff8b77', skill:'快递接力', help:'自己多走 2 格，离你最近的落后对手也前进 1 格。' },
  { name:'滚烫', animal:'锅炉车', icon:'⚙', color:'#ffc26a', skill:'蒸汽回吹', help:'让前方 6 格内最近的对手后退 2 格。' },
  { name:'墨团', animal:'章鱼', icon:'●', color:'#cf9bfb', skill:'墨水脚印', help:'在离开的格子留一团墨，下一个踩中的对手退 2 格。本场起点不可放置。' },
  { name:'铲铲', animal:'矿工鼹鼠', icon:'⛏', color:'#e9a47b', skill:'钻地抄近路', help:'掷到 1–3 点时可改走 5 格，并跳过落格效果。' },
  { name:'风兜', animal:'飞鼠', icon:'✦', color:'#7fdce7', skill:'借风翼', help:'经过任意青色加速格时，飞到能让你走得更远的最后一处加速格，再前进 2 格。' },
  { name:'折折', animal:'纸翼鹤', icon:'◇', color:'#ffe8bb', skill:'纸翼转弯', help:'前方 7 格内有弯角时，飞到弯角后一格。只有比骰点走得远时可用。' },
  { name:'刺鼓', animal:'仙人掌', icon:'♫', color:'#9ce57b', skill:'抢拍鼓点', help:'最近的未冲线对手下次骰点最多按 3 点计算。' },
  { name:'潜潜', animal:'潜水龟', icon:'◉', color:'#89aafb', skill:'潜水护壳', help:'获得护壳，抵消一次后退或限步。若落到水洼，改为前进 2 格并消耗护壳。' },
  {name:'噗嗒', animal:'弹簧袋鼠', icon:'↻', color:'#f7b865', skill:'弹簧重掷', help:'掷到 1–3 点时，可重掷一次并采用新骰点。若新骰是 1，按 2 格走。'},
  {name:'北北', animal:'星图猫头鹰', icon:'☾', color:'#bda6ff', skill:'占风猜骰', help:'掷骰前猜单或双。猜中多走 3 格，猜错少走 1 格，最少走 1 格。'},
  {name:'啵啵', animal:'灯笼鱼', icon:'✹', color:'#5fe4ce', skill:'挤浪穿行', help:'本次骰点覆盖的前方路线上，每有一格站着对手就多走 1 格，最多 2 格。'},
  {name:'滑滑', animal:'滑板水獭', icon:'⤴', color:'#ff9d87', skill:'并排推板', help:'与对手同格时，自己多走 2 格，同时让接下来最先轮到的同格对手立刻前进 1 格。'},
  {name:'响响', animal:'电台蝙蝠', icon:'≋', color:'#91bbff', skill:'收音助跑', help:'打开收音机。下一位最终骰点为 5 或 6 的对手走完后，你前进 2 格。'},
  {name:'砂砂', animal:'沙钟狐', icon:'⌛', color:'#f8d38c', skill:'存步冲刺', help:'掷到 4–6 点且这一步还未到终点时，可少走 2 格，下次自己的回合多走 3 格。受限步时不能蓄力。'},
  {name:'刻刻',animal:'发条鸵鸟',icon:'◴',color:'#e8bf74',skill:'定步行进',help:'掷骰前可直接以五格作为主移动。仍受同格助跑和黏滞减速影响。'},
  {name:'照照',animal:'镜匣花栗鼠',icon:'⇄',color:'#dfb0eb',skill:'隔空换位',help:'掷骰前可和一位未冲线的对手同时交换位置，以此结束主行动。换位后结算目的格效果。'},
  {name:'团团',animal:'泡沫水母',icon:'≈',color:'#a7eddf',skill:'黏滞浪',help:'尚在赛道上时，其他选手的主移动少走一格。骰面与额外移动保持原值。'},
  {name:'蹦蹦',animal:'哨帽小海豹',icon:'♪',color:'#b2c9ff',skill:'回合末追步',help:'任意选手在回合结束时离该回合开始的位置至多一格，自己前进两格。自己的回合与绊倒恢复也可触发。'},
];

export const SKILL_RACERS={reroll:8,forecast:9,crowd:10,skate:11,echo:12,charge:13,fixed:14,swap:15,goop:16,chase:17};
const printedSkills={
  8:['弹簧重掷','每个回合都可重掷至多两次，接受最后一次骰点。'],
  9:['定点预报','掷骰前可以猜一个具体点数。命中后，本回合走完立即再来一回合。'],
  10:['跃过人群','每次走棋时跳过有其他选手的格子，该格不消耗步数。向后走时也生效。'],
  11:['同格助跑','水獭和与水獭同格的选手，各自在主移动时多走一格。'],
  12:['六点响应','其他选手的最终移动骰点为 6 时，蝙蝠先前进两格。'],
  13:['翻倍冲刺','掷骰后可把骰点翻倍走完，然后绊倒。下一回合只起身，跳过掷骰和主移动。'],
};
export const revisedTiming=cup=>cup?.skillTiming===2||cup?.skillTiming===3;
export const extendedRoster=cup=>cup?.skillTiming===3;
export function racerInfo(cup,id){
  const racer=RACERS[id],skill=printedSkills[id];
  if(!racer||!skill||cup&&!revisedTiming(cup))return racer;
  return {...racer,skill:skill[0],help:skill[1]};
}
const allAthletes=RACERS.map((_,i)=>i);
const oldAthletes=allAthletes.slice(0,8),previousAthletes=allAthletes.slice(0,14);
export const COURSES = [
  {name:'风车草甸', tag:'草甸', theme:'meadow', finish:28, boost:[5,17,23], mud:[10,21], star:[7,14,25], relay:[]},
  {name:'糖霜峡谷', tag:'峡谷', theme:'canyon', finish:31, boost:[4,15,25], mud:[7,13,22,28], star:[10,19,29], relay:[17,26]},
  {name:'灯塔港湾', tag:'港湾', theme:'harbor', finish:34, boost:[6,14,27], mud:[9,17,24,30], star:[4,12,21,32], relay:[8,19,29]},
];
export const PLACE_POINTS=[6,4,2,1];
export const TEAM_NAMES=['珊瑚队','麦芽队','蓝莓队','松叶队'];
export const TEAM_COLORS=['#ff8673','#ffc87a','#b9a5ff','#8fdbc0'];

export function newCup(humanCount,expanded=true,skillTiming=3){
  if(!Number.isInteger(humanCount)||humanCount<1||humanCount>4)throw Error('请选择同屏人数。');
  return {
    course:0, turn:0, order:[], traps:[], over:false, phase:'draft',
    picks:[], dispatch:[], ...(expanded&&skillTiming?{skillTiming}:{}), roster:[...(!expanded?oldAthletes:skillTiming===3?allAthletes:previousAthletes)], teams:TEAM_NAMES.map((_,id)=>({
      id,human:id<humanCount,crew:[],spent:[],racer:null,position:0,
      points:0,stars:0,claimed:[],used:false,limp:false,shield:false,
    })),
  };
}
const draftOrder=[0,1,2,3,3,2,1,0];
export function draftSeat(cup){return draftOrder[cup.picks.length];}
export function draftChoices(cup){return (cup.roster??oldAthletes).filter(id=>!cup.picks.includes(id));}
export function reserveChoices(cup,team){
  return cup.course===2?team.crew:team.crew.filter(id=>!team.spent.includes(id));
}
export function draft(cup,id){
  if(cup.phase!=='draft'||!Number.isInteger(id)||!draftChoices(cup).includes(id))throw Error('该角色不能选。');
  const next=structuredClone(cup);
  next.teams[draftSeat(cup)].crew.push(id);next.picks.push(id);
  if(next.picks.length===8){next.phase='dispatch';next.dispatch=[0,1,2,3];}
  return next;
}
export function dispatchSeat(cup){return cup.dispatch[0];}
export function dispatch(cup,id){
  const team=cup.teams[dispatchSeat(cup)];
  if(cup.phase!=='dispatch'||!team||!reserveChoices(cup,team).includes(id))throw Error('该角色本场不能上场。');
  const next=structuredClone(cup),racer=next.teams[next.dispatch.shift()];
  racer.racer=id;racer.spent.push(id);
  if(!next.dispatch.length)next.phase='play';
  return next;
}

export function tileAt(course,index){
  if(index===0)return 'start';
  if(index===course.finish)return 'finish';
  if(course.boost.includes(index))return 'boost';
  if(course.mud.includes(index))return 'mud';
  if(course.star.includes(index))return 'star';
  if(course.relay.includes(index))return 'relay';
  return 'plain';
}
function opponents(cup,team){return cup.teams.filter(other=>other.id!==team.id&&!cup.order.includes(other.id));}
function ahead(cup,team){
  return opponents(cup,team).filter(other=>other.position>team.position&&other.position-team.position<=6).sort((a,b)=>a.position-b.position)[0];
}
function nearest(cup,team){
  return opponents(cup,team).sort((a,b)=>Math.abs(a.position-team.position)-Math.abs(b.position-team.position)||a.id-b.id)[0];
}
function behind(cup,team){
  return opponents(cup,team).filter(other=>other.position<team.position).sort((a,b)=>b.position-a.position)[0];
}
function allowedDistance(team,roll){return team.limp?Math.min(3,roll):roll;}

function crossed(cup,team,roll){
  const edge=team.position+allowedDistance(team,roll);
  const occupied=opponents(cup,team).filter(p=>p.position>team.position&&p.position<=edge);
  return Math.min(2,new Set(occupied.map(p=>p.position)).size);
}
function skatePartner(cup,team){
  const count=cup.teams.length;
  const shared=opponents(cup,team).filter(p=>p.position===team.position);
  const inOrder=p=>(p.id-team.id+count)%count;
  return shared.sort((a,b)=>inOrder(a)-inOrder(b))[0];
}
export function canForecast(cup){
  const team=cup.teams[cup.turn];
  return cup.phase==='play'&&team.racer===SKILL_RACERS.forecast&&(revisedTiming(cup)||!team.used);
}
export function validGuess(cup,value){
  return canForecast(cup)&&(revisedTiming(cup)?Number.isInteger(value)&&value>=1&&value<=6:value==='odd'||value==='even');
}
export function canReroll(cup,roll,power=null,count=0){
  const team=cup.teams[cup.turn];
  if(cup.phase!=='play'||team.racer!==SKILL_RACERS.reroll||!Number.isInteger(roll)||roll<1||roll>6)return false;
  return revisedTiming(cup)?Number.isInteger(count)&&count>=0&&count<2:!team.used&&!power&&roll<=3;
}

function onCourse(cup,role){
  return cup.teams.find(team=>team.racer===role&&!cup.order.includes(team.id));
}
function goopPenalty(cup,team){
  const source=extendedRoster(cup)?onCourse(cup,SKILL_RACERS.goop):null;
  return source&&source.id!==team.id?1:0;
}
export function canFixedStride(cup){
  return extendedRoster(cup)&&cup.phase==='play'&&!needsRecovery(cup)&&cup.teams[cup.turn].racer===SKILL_RACERS.fixed;
}
export function swapChoices(cup){
  if(!extendedRoster(cup)||cup.phase!=='play'||needsRecovery(cup))return [];
  const team=cup.teams[cup.turn];
  return team.racer===SKILL_RACERS.swap?opponents(cup,team):[];
}
export function automaticManeuver(cup){
  if(canFixedStride(cup))return {action:'fixed'};
  const team=cup.teams[cup.turn],targets=swapChoices(cup);
  const target=targets.sort((a,b)=>b.position-a.position||a.id-b.id)[0];
  if(target&&target.position-team.position>6)return {action:'swap',target:target.id};
  return null;
}
function skateBonus(cup,team){
  return Number(cup.teams.some(other=>other.racer===SKILL_RACERS.skate&&other.position===team.position&&!cup.order.includes(other.id)));
}
export function needsRecovery(cup){
  return revisedTiming(cup)&&cup.phase==='play'&&cup.teams[cup.turn].tripped===true;
}
export function baseDistance(cup,roll,power=null){
  const team=cup.teams[cup.turn];
  if(revisedTiming(cup))return Math.max(0,(roll===null?5:allowedDistance(team,roll))+skateBonus(cup,team)-goopPenalty(cup,team));
  const adjusted=power==='reroll'?Math.max(roll,2):roll;
  const bonus=power==='odd'||power==='even'?((roll%2===1)===(power==='odd')?3:-1):0;
  return Math.max(1,allowedDistance(team,adjusted)+bonus+(team.charge??0));
}
function caughtBoost(course,team,roll){
  const edge=team.position+allowedDistance(team,roll);
  return course.boost.filter(n=>n>team.position&&n<=edge&&n+2>edge).at(-1);
}
function cornerShortcut(team,roll){
  return [8,17,26].find(n=>n>team.position&&n-team.position<=7&&n+1>team.position+allowedDistance(team,roll));
}
export function canSkill(cup,roll){
  const team=cup.teams[cup.turn],course=COURSES[cup.course];
  if(cup.phase!=='play'||needsRecovery(cup)||!Number.isInteger(roll)||roll<1||roll>6)return false;
  if(revisedTiming(cup)&&team.racer>=SKILL_RACERS.reroll)return team.racer===SKILL_RACERS.charge;
  if(team.used)return false;
  if(team.racer===1)return !!ahead(cup,team);
  if(team.racer===2)return team.position>0&&!cup.traps.some(trap=>trap.at===team.position);
  if(team.racer===3)return roll<=3;
  if(team.racer===4)return caughtBoost(course,team,roll)!=null;
  if(team.racer===5)return cornerShortcut(team,roll)!=null;
  if(team.racer===6)return opponents(cup,team).length>0;
  if(team.racer===SKILL_RACERS.reroll||team.racer===SKILL_RACERS.forecast)return false;
  if(team.racer===SKILL_RACERS.crowd)return crossed(cup,team,roll)>0;
  if(team.racer===SKILL_RACERS.skate)return !!skatePartner(cup,team);
  if(team.racer===SKILL_RACERS.charge)return roll>=4&&!team.limp&&(course.finish-team.position)>roll;
  return true;
}
export function choosesSkill(cup,roll){
  if(!canSkill(cup,roll))return false;
  const team=cup.teams[cup.turn],course=COURSES[cup.course],remaining=course.finish-team.position;
  if(team.racer===0)return remaining<=roll+2||team.position>10;
  if(team.racer===1)return (ahead(cup,team)?.position??0)>12;
  if(team.racer===2)return team.position>=8;
  if(team.racer===6)return team.position>=5;
  if(team.racer===7)return tileAt(course,team.position+roll)==='mud'||team.position>=12;
  if(team.racer===SKILL_RACERS.skate)return team.position>0||roll>=4;
  if(team.racer===SKILL_RACERS.echo)return team.position>=7;
  if(team.racer===SKILL_RACERS.charge)return revisedTiming(cup)?remaining<=roll*2||roll>=5:remaining>roll+5;
  return true;
}

function finishTurn(cup,extraTurn=false){
  if(cup.order.length>=cup.teams.length-1){
    for(const entry of cup.teams)if(!cup.order.includes(entry.id))cup.order.push(entry.id);
    for(const [place,id] of cup.order.entries())cup.teams[id].points+=PLACE_POINTS[place];
    cup.over=true;cup.phase='result';
  }else if(!extraTurn||cup.order.includes(cup.turn)){
    do{cup.turn=(cup.turn+1)%cup.teams.length;}while(cup.order.includes(cup.turn));
  }
}
export function recoverTurn(cup){
  if(!needsRecovery(cup))throw Error('当前选手没有绊倒。');

  const next=structuredClone(cup),team=next.teams[next.turn],start=team.position;
  const events=[{kind:'fx',at:start,label:'起身，本回合跳过掷骰和主移动'}];
  delete team.tripped;
  triggerChase(next,start,events);
  finishTurn(next);
  return {next,events,team:team.id,position:team.position,recovered:true};
}
function skipOccupied(cup,racer,to,finish){
  const direction=Math.sign(to-racer.position);
  const occupied=new Set(opponents(cup,racer).map(other=>other.position));
  let steps=Math.abs(to-racer.position),cursor=racer.position;
  while(steps>0){
    cursor+=direction;
    if(cursor<=0||cursor>=finish)return cursor;
    if(!occupied.has(cursor))steps--;
  }
  return cursor;
}
export function hopDestination(cup,to){
  const racer=cup.teams[cup.turn],finish=COURSES[cup.course].finish;
  return revisedTiming(cup)&&racer.racer===SKILL_RACERS.crowd?skipOccupied(cup,racer,to,finish):to;
}

function movePiece(cup,racer,to,style,label,events){
  if(cup.order.includes(racer.id))return;
  const finish=COURSES[cup.course].finish,from=racer.position;
  if(revisedTiming(cup)&&racer.racer===SKILL_RACERS.crowd&&to!==from){
    const skipped=skipOccupied(cup,racer,to,finish);
    if(skipped!==Math.max(0,Math.min(finish,to))){style='lift';label=label??'灯笼鱼跳过被占的格子';}
    to=skipped;
  }
  to=Math.max(0,Math.min(finish,to));
  if(from===to)return;
  racer.position=to;
  events.push({kind:'move',id:racer.racer,team:racer.id,from,to,style,label});
  if(to===finish)cup.order.push(racer.id);
}
function hitPiece(cup,racer,count,label,events){
  if(racer.shield){
    racer.shield=false;
    events.push({kind:'fx',at:racer.position,label:'护壳挡住了'+label});
  }else movePiece(cup,racer,racer.position-count,'recoil',label,events);
}
function applyLanding(cup,team,events){
  if(cup.order.includes(team.id))return;
  const landed=team.position,kind=tileAt(COURSES[cup.course],landed);
  const move=(racer,to,style,label)=>movePiece(cup,racer,to,style,label,events);
  if(kind==='boost')move(team,landed+2,'lift','加速带，前进 2 格');
  if(kind==='mud'){
    if(team.racer===7&&team.shield){
      team.shield=false;
      move(team,landed+2,'lift','护壳冲过水洼，前进 2 格');
    }else hitPiece(cup,team,2,'水洼',events);
  }
  if(kind==='star'&&!team.claimed.includes(landed)){
    team.claimed.push(landed);team.stars++;
    events.push({kind:'fx',at:landed,label:'收下一颗星星！'});
  }
  if(kind==='relay'){
    const follower=behind(cup,team);
    if(follower)move(follower,follower.position+2,'lift','接力格，落后队伍前进 2 格');
  }
  const trap=cup.traps.findIndex(item=>item.at===landed&&item.owner!==team.id);
  if(trap>=0&&!cup.order.includes(team.id)){
    cup.traps.splice(trap,1);
    hitPiece(cup,team,2,'墨水脚印',events);
  }
}
function triggerChase(cup,start,events){
  if(!extendedRoster(cup)||cup.order.length>=cup.teams.length-1)return;
  const mover=cup.teams[cup.turn],chaser=onCourse(cup,SKILL_RACERS.chase);
  if(chaser&&Math.abs(mover.position-start)<=1)
    movePiece(cup,chaser,chaser.position+2,'lift','听见收哨，海豹追两格',events);
}
export function swapPositions(cup,targetId){
  if(!swapChoices(cup).some(team=>team.id===targetId))throw Error('这名选手不能换位。');
  const next=structuredClone(cup),team=next.teams[next.turn],other=next.teams[targetId],start=team.position;
  [team.position,other.position]=[other.position,team.position];
  const events=[{kind:'swap',at:start,label:'镜匣打开，双人同时换位',changes:[
    {team:team.id,from:start,to:team.position},{team:other.id,from:team.position,to:start},
  ]}];
  if(team.position!==start){applyLanding(next,team,events);applyLanding(next,other,events);}
  triggerChase(next,start,events);
  finishTurn(next);
  return {next,events,team:team.id,position:team.position,maneuver:'swap'};
}
export function resolveTurn(cup,roll,skill=false,power=null){
  const fixed=roll===null&&canFixedStride(cup);
  if(cup.phase!=='play'||needsRecovery(cup)||(!fixed&&(!Number.isInteger(roll)||roll<1||roll>6)))throw Error('当前不能走棋。');
  if(skill&&!canSkill(cup,roll))throw Error('当前技能条件未满足。');

  const timing=revisedTiming(cup),usingForecast=validGuess(cup,power);
  if(power!=null&&(skill||(!usingForecast&&(power!=='reroll'||!canReroll(cup,1)))))throw Error('掷骰技能条件未满足。');
  const extraTurn=timing&&usingForecast&&power===roll;
  const original=cup.teams[cup.turn];
  const next=structuredClone(cup),team=next.teams[next.turn],course=COURSES[next.course],events=[];
  const step=(racer,to,style,label)=>movePiece(next,racer,to,style,label,events);
  const hit=(racer,count,label)=>hitPiece(next,racer,count,label,events);
  if(timing&&roll===6){
    for(const other of opponents(next,team)){
      if(other.racer===SKILL_RACERS.echo)step(other,other.position+2,'lift','六点响应，蝙蝠先走两格');
    }
  }
  const coaching=timing?skateBonus(next,team):0,goop=goopPenalty(next,team);
  let amount=timing?(fixed?5:allowedDistance(team,roll)):baseDistance(next,roll,power),movement='walk',ignoreTile=false;
  if(team.charge){
    events.push({kind:'fx',at:team.position,label:'沙钟翻转，兑现储存的 3 格'});
    delete team.charge;
  }
  if(timing&&usingForecast){
    events.push({kind:'fx',at:team.position,label:extraTurn?'命中预报，本回合后再行动一次':'没有命中，按当前骰点走'});
  }else if(power&&!timing){
    team.used=true;
    const guess=usingForecast&&((roll%2===1)===(power==='odd'));
    const label=usingForecast?(guess?'猜中骰点，多走 3 格':'猜错骰点，少走 1 格，至少走一格'):
      (roll===1?'弹簧托底，新骰 1 按两格走':'采用弹簧重掷的新骰点');
    events.push({kind:'fx',at:team.position,label});
  }
  if(fixed)events.push({kind:'fx',at:team.position,label:'定步行进，主移动以五格起算'});
  else{
    if(team.limp)events.push({kind:'fx',at:team.position,label:'鼓点限步，本次骰点最多 3 点。'});
    team.limp=false;
  }
  if(skill){
    if(!timing||team.racer<SKILL_RACERS.reroll)team.used=true;
    const racer=racerInfo(cup,team.racer);
    events.push({kind:'fx',at:team.position,label:racer.name+'发动「'+racer.skill+'」'});
    if(team.racer===0){amount+=2;const follower=behind(next,team);if(follower)step(follower,follower.position+1,'lift','接到邮包，前进 1 格');}
    if(team.racer===1){const target=ahead(next,team);hit(target,2,'蒸汽回吹');}
    if(team.racer===2)next.traps.push({at:team.position,owner:team.id});
    if(team.racer===3){amount=Math.max(amount,5);movement='dig';ignoreTile=true;}
    if(team.racer===4){amount=caughtBoost(course,cup.teams[cup.turn],roll)+2-team.position;movement='lift';ignoreTile=true;}
    if(team.racer===5){amount=cornerShortcut(cup.teams[cup.turn],roll)+1-team.position;movement='lift';}
    if(team.racer===6){
      const target=nearest(next,team);
      if(target.shield){target.shield=false;events.push({kind:'fx',at:target.position,label:'护壳挡住了鼓点'});}
      else{target.limp=true;events.push({kind:'fx',at:target.position,label:TEAM_NAMES[target.id]+'下次掷骰最多走 3 格'});}
    }
    if(team.racer===7)team.shield=true;
    if(!timing&&team.racer===SKILL_RACERS.crowd){amount+=crossed(cup,original,roll);movement='lift';}
    if(!timing&&team.racer===SKILL_RACERS.skate){
      amount+=2;
      const partner=skatePartner(next,team);
      step(partner,partner.position+1,'walk','同格推板，一起出发');
    }
    if(!timing&&team.racer===SKILL_RACERS.echo)team.echoArmed=true;
    if(team.racer===SKILL_RACERS.charge){
      if(timing)amount=allowedDistance(original,roll)*2;
      else{amount-=2;team.charge=3;}
    }
  }
  if(coaching)events.push({kind:'fx',at:team.position,label:'同格助跑，主移动多走一格'});
  if(goop)events.push({kind:'fx',at:team.position,label:'遇到黏滞浪，主移动少走一格'});
  const from=team.position;
  step(team,from+Math.max(0,amount+coaching-goop),movement);
  const landed=team.position;
  if(landed!==from&&!ignoreTile)applyLanding(next,team,events);
  if(timing&&skill&&team.racer===SKILL_RACERS.charge&&!next.order.includes(team.id)){
    team.tripped=true;
    events.push({kind:'fx',at:team.position,label:'冲刺后绊倒，下次只起身'});
  }
  if(!timing&&roll>=5){
    for(const other of opponents(next,team)){
      if(!other.echoArmed)continue;
      delete other.echoArmed;
      step(other,other.position+2,'lift','收音机响了，蝙蝠向前 2 格');
    }
  }
  triggerChase(next,original.position,events);
  finishTurn(next,extraTurn);
  return {next,events,team:team.id,landed,position:team.position,...(fixed?{maneuver:'fixed'}:{})};
}

export function nextCourse(cup){
  if(!cup.over||cup.course+1>=COURSES.length)throw Error('没有下一场。');
  const next=structuredClone(cup);
  next.turn=next.order.at(-1);
  next.dispatch=[...next.order].reverse();next.course++;
  next.over=false;next.order=[];next.traps=[];next.phase='dispatch';
  for(const team of next.teams){
    Object.assign(team,{racer:null,position:0,used:false,claimed:[],limp:false,shield:false});
    delete team.echoArmed;delete team.charge;delete team.tripped;
  }
  return next;
}
export function standings(cup){
  return [...cup.teams].sort((a,b)=>b.points-a.points||b.stars-a.stars);
}

// A serpentine route, with a corner piece between each pair of straights.
export function coordinate(index){
  const row=Math.floor(index/9),col=index%9,forward=row%2===0;
  if(col===8&&row<3)return {x:(forward?1:-1)*11.36,z:(row-1.5)*4.05+2.025};
  return {x:(forward?col-3.5:3.5-col)*2.76,z:(row-1.5)*4.05};
}


