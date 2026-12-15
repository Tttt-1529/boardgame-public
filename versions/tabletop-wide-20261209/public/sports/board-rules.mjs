export const RACERS = [
  { name:'风铃', animal:'信使兔', icon:'🐰', color:'#ff7767', skill:'弹簧鞋', help:'本次骰点加 2。' },
  { name:'焰尾', animal:'戏法狐', icon:'🦊', color:'#ffd162', skill:'双面骰', help:'再掷一次，采用新点数。' },
  { name:'团墨', animal:'维修熊猫', icon:'🐼', color:'#b9a2ff', skill:'工具护盾', help:'本次多走 1 格，落到泥地也不后退。' },
  { name:'浪鼓', animal:'划艇蛙', icon:'🐸', color:'#61e4be', skill:'顺风跳', help:'追赶前方 7 格内最近的对手，跳到它前面 1 格。需要比原骰点走得更远。' },
];

export const COURSES = [
  {name:'风车草甸', tag:'草甸', theme:'meadow', finish:28, boost:[5,17,23], mud:[10,21], star:[7,14,25]},
  {name:'糖霜峡谷', tag:'峡谷', theme:'canyon', finish:31, boost:[4,15,25], mud:[7,13,22,28], star:[10,19,29]},
  {name:'灯塔港湾', tag:'港湾', theme:'harbor', finish:34, boost:[6,14,27], mud:[9,17,24,30], star:[4,12,21,32]},
];
export const PLACE_POINTS=[5,3,2,1];

export function newCup(ids,humanCount){
  if(ids.length<2||ids.length>4||new Set(ids).size!==ids.length||
    ids.some(id=>!Number.isInteger(id)||!RACERS[id])||humanCount<1||humanCount>ids.length)
    throw Error('请选择 2–4 位不同的选手。');
  return {
    schema:1, course:0, turn:0, order:[], over:false,
    racers:ids.map((id,i)=>({id,human:i<humanCount,position:0,points:0,stars:0,claimed:[],used:false})),
  };
}
export function tileAt(course,index){
  if(index===0)return 'start';
  if(index===course.finish)return 'finish';
  if(course.boost.includes(index))return 'boost';
  if(course.mud.includes(index))return 'mud';
  if(course.star.includes(index))return 'star';
  return 'plain';
}
export function canSkill(cup,roll){
  const racer=cup.racers[cup.turn];
  if(cup.over||racer.used)return false;
  if(racer.id!==3)return true;
  return leadingGap(cup,racer)>roll;
}
function leadingGap(cup,racer){
  const candidates=cup.racers.filter(other=>other.position>racer.position&&!cup.order.includes(other.id));
  const distance=Math.min(...candidates.map(other=>other.position-racer.position));
  return distance<=7?distance+1:0;
}
export function previewLanding(cup,roll){
  const course=COURSES[cup.course];
  return tileAt(course,Math.min(course.finish,cup.racers[cup.turn].position+roll));
}
export function choosesSkill(cup,roll){
  if(!canSkill(cup,roll))return false;
  const racer=cup.racers[cup.turn],course=COURSES[cup.course];
  const remaining=course.finish-racer.position;
  if(roll>=remaining)return false;
  if(racer.id===0)return remaining<=roll+2||roll===5;
  if(racer.id===1)return roll<=2;
  if(racer.id===2)return previewLanding(cup,roll)==='mud'||remaining===roll+1;
  return leadingGap(cup,racer)-roll>=2;
}

export function resolveTurn(cup,{roll,skill=false,reroll}){
  if(cup.over||!Number.isInteger(roll)||roll<1||roll>6)throw Error('当前不能走棋。');
  if(skill&&!canSkill(cup,roll))throw Error('当前不能发动技能。');
  const next=structuredClone(cup),racer=next.racers[next.turn],course=COURSES[next.course];
  const from=racer.position;
  let amount=roll, ward=false;
  if(skill){
    racer.used=true;
    if(racer.id===0)amount+=2;
    if(racer.id===1){
      if(!Number.isInteger(reroll)||reroll<1||reroll>6)throw Error('重掷点数无效。');
      amount=reroll;
    }
    if(racer.id===2){amount++;ward=true;}
    if(racer.id===3)amount=leadingGap(cup,cup.racers[cup.turn]);
  }
  const main=Math.min(course.finish,from+amount);
  const kind=tileAt(course,main);
  let to=main, star=false;
  if(kind==='boost')to=Math.min(course.finish,main+2);
  if(kind==='mud'&&!ward)to=Math.max(0,main-2);
  if(kind==='star'&&!racer.claimed.includes(main)){
    racer.claimed.push(main);racer.stars++;star=true;
  }
  racer.position=to;
  if(to>=course.finish) next.order.push(racer.id);
  if(next.order.length===next.racers.length-1){
    const last=next.racers.find(r=>!next.order.includes(r.id));
    next.order.push(last.id);
    next.order.forEach((id,index)=>{next.racers.find(r=>r.id===id).points+=PLACE_POINTS[index];});
    next.over=true;
  }else{
    do{next.turn=(next.turn+1)%next.racers.length;}
    while(next.order.includes(next.racers[next.turn].id));
  }
  return {next,id:racer.id,from,main,to,kind,skill,star};
}
export function nextCourse(cup){
  if(!cup.over||cup.course+1>=COURSES.length)throw Error('没有下一场。');
  const next=structuredClone(cup);
  next.turn=next.racers.findIndex(r=>r.id===next.order.at(-1));
  next.course++;next.over=false;next.order=[];
  for(const racer of next.racers)Object.assign(racer,{position:0,used:false,claimed:[]});
  return next;
}
export function standings(cup){
  return [...cup.racers].sort((a,b)=>b.points-a.points||b.stars-a.stars);
}

// Four parallel straights, linked by a rounded switchback every nine spaces.
export function coordinate(index){
  const row=Math.floor(index/9),col=index%9,forward=row%2===0;
  if(col===8&&row<3)return {x:(forward?1:-1)*11.36,z:(row-1.5)*4.05+2.025};
  return {x:(forward?col-3.5:3.5-col)*2.76,z:(row-1.5)*4.05};
}

