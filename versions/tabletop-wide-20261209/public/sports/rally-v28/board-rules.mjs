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
];

export const SKILL_RACERS={reroll:8,forecast:9,crowd:10,skate:11,echo:12,charge:13};
const allAthletes=RACERS.map((_,i)=>i);
const oldAthletes=allAthletes.slice(0,8);
export const COURSES = [
  {name:'风车草甸', tag:'草甸', theme:'meadow', finish:28, boost:[5,17,23], mud:[10,21], star:[7,14,25], relay:[]},
  {name:'糖霜峡谷', tag:'峡谷', theme:'canyon', finish:31, boost:[4,15,25], mud:[7,13,22,28], star:[10,19,29], relay:[17,26]},
  {name:'灯塔港湾', tag:'港湾', theme:'harbor', finish:34, boost:[6,14,27], mud:[9,17,24,30], star:[4,12,21,32], relay:[8,19,29]},
];
export const PLACE_POINTS=[6,4,2,1];
export const TEAM_NAMES=['珊瑚队','麦芽队','蓝莓队','松叶队'];
export const TEAM_COLORS=['#ff8673','#ffc87a','#b9a5ff','#8fdbc0'];

export function newCup(humanCount,expanded=true){
  if(!Number.isInteger(humanCount)||humanCount<1||humanCount>4)throw Error('请选择同屏人数。');
  return {
    course:0, turn:0, order:[], traps:[], over:false, phase:'draft',
    picks:[], dispatch:[], roster:expanded?[...allAthletes]:[...oldAthletes], teams:TEAM_NAMES.map((_,id)=>({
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
  return cup.phase==='play'&&team.racer===SKILL_RACERS.forecast&&!team.used;
}
export function canReroll(cup,roll,power=null){
  const team=cup.teams[cup.turn];
  return cup.phase==='play'&&team.racer===SKILL_RACERS.reroll&&!team.used&&!power&&Number.isInteger(roll)&&roll>=1&&roll<=3;
}
export function baseDistance(cup,roll,power=null){
  const team=cup.teams[cup.turn];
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
  if(cup.phase!=='play'||team.used||!Number.isInteger(roll)||roll<1||roll>6)return false;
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
  if(team.racer===SKILL_RACERS.charge)return remaining>roll+5;
  return true;
}

export function resolveTurn(cup,roll,skill=false,power=null){
  if(cup.phase!=='play'||!Number.isInteger(roll)||roll<1||roll>6)throw Error('当前不能走棋。');
  if(skill&&!canSkill(cup,roll))throw Error('当前技能条件未满足。');

  const usingForecast=power==='odd'||power==='even';
  if(power!=null&&(
    skill||(usingForecast?!canForecast(cup):power!=='reroll'||!canReroll(cup,1))
  ))throw Error('掷骰技能条件未满足。');
  const original=cup.teams[cup.turn];
  const next=structuredClone(cup),team=next.teams[next.turn],course=COURSES[next.course],events=[];
  const hit=(racer,count,label)=>{
    if(racer.shield){
      racer.shield=false;
      events.push({kind:'fx',at:racer.position,label:'护壳挡住了'+label});return;
    }
    step(racer,racer.position-count,'recoil',label);
  };
  const step=(racer,to,style,label)=>{
    if(next.order.includes(racer.id))return;
    const from=racer.position;
    to=Math.max(0,Math.min(course.finish,to));
    if(from===to)return;
    racer.position=to;
    events.push({kind:'move',id:racer.racer,team:racer.id,from,to,style,label});
    if(to===course.finish)next.order.push(racer.id);
  };
  let amount=baseDistance(cup,roll,power),movement='walk',ignoreTile=false;
  if(team.charge){
    events.push({kind:'fx',at:team.position,label:'沙钟翻转，兑现储存的 3 格'});
    delete team.charge;
  }
  if(power){
    team.used=true;
    const guess=usingForecast&&((roll%2===1)===(power==='odd'));
    const label=usingForecast?(guess?'猜中骰点，多走 3 格':'猜错骰点，少走 1 格，至少走一格'):
      (roll===1?'弹簧托底，新骰 1 按两格走':'采用弹簧重掷的新骰点');
    events.push({kind:'fx',at:team.position,label});
  }
  if(team.limp)events.push({kind:'fx',at:team.position,label:'鼓点限步，本次骰点最多 3 点。'});
  team.limp=false;
  if(skill){
    team.used=true;
    const racer=RACERS[team.racer];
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
    if(team.racer===SKILL_RACERS.crowd){amount+=crossed(cup,original,roll);movement='lift';}
    if(team.racer===SKILL_RACERS.skate){
      amount+=2;
      const partner=skatePartner(next,team);
      step(partner,partner.position+1,'walk','同格推板，一起出发');
    }
    if(team.racer===SKILL_RACERS.echo)team.echoArmed=true;
    if(team.racer===SKILL_RACERS.charge){amount-=2;team.charge=3;}
  }
  step(team,team.position+amount,movement);
  const landed=team.position,kind=tileAt(course,landed);
  if(!ignoreTile&&!next.order.includes(team.id)){
    if(kind==='boost')step(team,landed+2,'lift','加速带，前进 2 格');
    if(kind==='mud'){
      if(team.racer===7&&team.shield){team.shield=false;step(team,landed+2,'lift','护壳冲过水洼，前进 2 格');}
      else hit(team,2,'水洼');
    }
    if(kind==='star'&&!team.claimed.includes(landed)){
      team.claimed.push(landed);team.stars++;
      events.push({kind:'fx',at:landed,label:'收下一颗星星！'});
    }
    if(kind==='relay'){
      const follower=behind(next,team);
      if(follower)step(follower,follower.position+2,'lift','接力格，落后队伍前进 2 格');
    }
    const trapIndex=next.traps.findIndex(trap=>trap.at===landed&&trap.owner!==team.id);
    if(trapIndex>=0&&!next.order.includes(team.id)){
      next.traps.splice(trapIndex,1);
      hit(team,2,'墨水脚印');
    }
  }
  if(roll>=5){
    for(const other of opponents(next,team)){
      if(!other.echoArmed)continue;
      delete other.echoArmed;
      step(other,other.position+2,'lift','收音机响了，蝙蝠向前 2 格');
    }
  }
  if(next.order.length>=next.teams.length-1){
    for(const entry of next.teams)if(!next.order.includes(entry.id))next.order.push(entry.id);
    for(const [place,id] of next.order.entries())next.teams[id].points+=PLACE_POINTS[place];
    next.over=true;next.phase='result';
  }else{
    do{next.turn=(next.turn+1)%next.teams.length;}while(next.order.includes(next.turn));
  }
  return {next,events,team:team.id,landed,position:team.position};
}

export function nextCourse(cup){
  if(!cup.over||cup.course+1>=COURSES.length)throw Error('没有下一场。');
  const next=structuredClone(cup);
  next.turn=next.order.at(-1);
  next.dispatch=[...next.order].reverse();next.course++;
  next.over=false;next.order=[];next.traps=[];next.phase='dispatch';
  for(const team of next.teams){
    Object.assign(team,{racer:null,position:0,used:false,claimed:[],limp:false,shield:false});
    delete team.echoArmed;delete team.charge;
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


