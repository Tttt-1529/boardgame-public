import {
  RACERS, COURSES, TEAM_NAMES, TEAM_COLORS, PLACE_POINTS, newCup, draftSeat, draft, dispatchSeat,
  reserveChoices, dispatch, nextCourse, resolveTurn, canSkill, choosesSkill, standings, coordinate, tileAt,
  SKILL_RACERS, draftChoices, canForecast, canReroll, validGuess, baseDistance,
  revisedTiming, racerInfo, needsRecovery, recoverTurn, hopDestination,
  canFixedStride, swapChoices, automaticManeuver, swapPositions, hasMoveSkill,
} from './board-rules.mjs';
import {createBoardFallback} from './board-fallback.mjs';
import {openFriendRoom} from './friend-room.mjs';

const get=id=>document.getElementById(id);
const reduced=false;
const text=(id,value)=>{get(id).textContent=value;};
const hide=(id,value)=>{get(id).hidden=value;};
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const allRacers=RACERS.map((_,id)=>id);
const castSize=12;
const positions=new Map();
const pickDice=[...document.querySelectorAll('#number-forecast [data-guess]')];
let canvas=get('board'), graphics, cup, selected=0, phase='setup', pending=0;
let roll=null, effect=null, walk=null, visual, message='', history=[], lastFrame=0;
let onlineRoom=null, displayedVersion=0, motionId=0, moveRendering=false, expiresAt=0;
let lastMove=null,rollPower=null,rerolls=0;
const online=openFriendRoom(syncRoom);
const labelFor=id=>onlineRoom?.seats[id]?.name??TEAM_NAMES[id];
const canPlay=team=>!online.active?team?.human:!!team&&onlineRoom?.myId===onlineRoom?.seats[team.id]?.id&&!onlineRoom.seats[team.id].away;
const isHost=()=>!online.active||onlineRoom?.host===onlineRoom?.myId;

function selectionSeat(){
  if(phase==='draft')return draftSeat(cup);
  if(phase==='dispatch')return dispatchSeat(cup);
}
function choices(){
  if(phase==='dispatch')return reserveChoices(cup,cup.teams[dispatchSeat(cup)]);
  return cup?draftChoices(cup):allRacers;
}

function castPage(){
  const all=choices();
  const page=Math.floor(Math.max(0,all.indexOf(selected))/castSize);
  return {all,page,pages:Math.ceil(all.length/castSize),items:all.slice(page*castSize,(page+1)*castSize)};
}
function browseCast(offset){
  const {all,page}=castPage();
  const id=all[(page+offset)*castSize];
  if(id!=null){selected=id;refresh();}
}
function updateVisual(){
  if(phase==='setup'||phase==='draft'||phase==='dispatch'){
    const racers=(phase==='dispatch'?cup.teams.flatMap(team=>team.racer==null?[]:[team.racer]):castPage().items)
      .filter(id=>id!==selected);
    const lineup=[selected,...racers].filter(id=>id!=null);
    visual={course:cup?.course??0,turn:0,order:[],racers:lineup.map((id,position)=>({id,position}))};
    return;
  }
  visual={
    course:cup.course,turn:cup.turn,over:cup.over,traps:cup.traps,beacon:cup.beacon,
    order:cup.order.map(id=>cup.teams[id].racer),
    racers:cup.teams.map(team=>({id:team.racer,position:positions.get(team.id)??team.position,shield:team.shield,tripped:team.tripped})),
  };
}

const cast=RACERS.map((r,id)=>{
  const button=document.createElement('button');
  const icon=document.createElement('span'), label=document.createElement('div');
  const name=document.createElement('strong'), animal=document.createElement('small');
  button.type='button';button.dataset.role=String(id);
  button.setAttribute('aria-label',r.name+' · '+r.animal);
  icon.textContent=r.icon;icon.setAttribute('aria-hidden','true');
  name.textContent=r.name;animal.textContent=r.animal;label.append(name,animal);
  button.style.setProperty('--racer',r.color);button.append(icon,label);
  button.onclick=()=>{selected=id;refresh();};
  get('cast').append(button);
  return button;
});

function refresh(){
  updateVisual();
  const index=cup?.course??0, course=COURSES[index];
  const selection=phase==='setup'||selectionSeat()!=null;
  document.body.dataset.phase=phase;
  document.body.dataset.course=String(index+1);
  text('course',(index+1)+' / '+COURSES.length);text('map-name',course.name);
  hide('relay-legend',!course.relay.length);
  hide('setup',phase!=='setup'||online.active);hide('lineup',!selection);hide('match',!cup);
  get('view').disabled=!graphics;get('begin').disabled=!graphics;
  if(selection){
    const {items:legal,page,pages,all}=castPage(), team=cup?.teams[selectionSeat()];
    hide('cast-pager',pages<=1);
    text('cast-position',(page+1)+' / '+pages+'  ·  '+all.length+' 名可选');
    get('cast-prev').disabled=page===0;get('cast-next').disabled=page===pages-1;
    text('selection-title',team?labelFor(team.id)+(phase==='draft'?' · 选人':' · 派谁上场'):'选手预览');
    text('selection-note',team&&!canPlay(team)?(team.human?'等待选择…':'电脑正在选择…'):phase==='draft'?'已选 '+team.crew.length+' / 2':phase==='dispatch'?'本场可派 '+legal.length+' 人，选择 1 人':'');
    cast.forEach((button,id)=>{
      button.hidden=!legal.includes(id);
      button.disabled=(!online.active&&team?.human===false)||online.busy;
      button.setAttribute('aria-pressed',String(id===selected));
    });
    const ready=racerInfo(cup,selected);
    text('starter-skill',ready?ready.skill+' · '+ready.help:'');
    hide('select-athlete',!canPlay(team));
    get('select-athlete').disabled=online.busy;
    text('select-athlete',phase==='draft'?'招募 '+(ready?.name??''):'派 '+(ready?.name??'')+' 上场');
  }
  if(!cup){hide('headline',true);return;}
  const actor=cup.teams[cup.turn],spec=racerInfo(cup,actor.racer),finished=phase==='result';
  const final=index===COURSES.length-1;
  hide('play-heading',selection);hide('actions',selection);

  const onReady=phase==='roll'&&canPlay(actor)&&!needsRecovery(cup);
  hide('roll',!onReady);
  const fixed=onReady&&canFixedStride(cup),swap=onReady?swapChoices(cup):[];
  hide('fixed-step',!fixed);
  get('fixed-step').disabled=online.busy;
  if(fixed)text('fixed-step','定步行进 · 走 '+baseDistance(cup,null)+' 格');
  hide('swap-tools',!swap.length);
  if(!swap.length)get('swap-tools').open=false;
  get('swap-seats').replaceChildren(...swap.map(target=>{
    const button=document.createElement('button');
    button.type='button';button.className='secondary';button.disabled=online.busy;
    button.textContent='与 '+labelFor(target.id)+' 换位 · 第 '+target.position+' 格';
    button.onclick=()=>void maneuver('swap',target.id);
    return button;
  }));hide('move',phase!=='choose'||!canPlay(actor));
  
  const chooseMove=phase==='choose'&&canPlay(actor);
  
  const updated=revisedTiming(cup);
  const rollSpecial=[SKILL_RACERS.reroll,SKILL_RACERS.forecast].includes(actor.racer);
  const passive=updated&&[SKILL_RACERS.crowd,SKILL_RACERS.skate,SKILL_RACERS.echo,SKILL_RACERS.fixed,SKILL_RACERS.swap,SKILL_RACERS.goop,SKILL_RACERS.chase].includes(actor.racer);
  const guess=phase==='roll'&&canPlay(actor)&&canForecast(cup);
  hide('forecast',!guess||updated);
  hide('number-forecast',!guess||!updated);
  hide('reroll',!chooseMove||!canReroll(cup,pending,rollPower,rerolls));
  text('reroll',updated?'重掷 · 剩 '+(2-rerolls)+' 次':'弹簧重掷');
  hide('skill',!chooseMove||rollSpecial||passive||!hasMoveSkill(actor.racer));
  for(const id of ['guess-odd','guess-even','reroll'])get(id).disabled=online.busy;
  for(const button of pickDice)button.disabled=online.busy;hide('next',!finished||!isHost());
  get('roll').disabled=online.busy;get('move').disabled=online.busy;get('next').disabled=online.busy;
  get('skill').disabled=online.busy||!canSkill(cup,pending);
  text('skill',actor.used?'本场技能已用':spec?.skill??'');
  get('skill').title=spec?.help??'';
  const stride=pending?baseDistance(cup,pending,rollPower):0;
  const hasStep=pending&&stride&&hopDestination(cup,actor.position+stride)!==actor.position;
  text('move',pending?(hasStep?'走 '+stride+' 格':'原地结束回合'):'走棋');text('points',pending?String(pending):'');
  const ranked=standings(cup);
  const winners=ranked.filter(team=>team.points===ranked[0].points&&team.stars===ranked[0].stars);
  text('turn',finished?(final?'总成绩':'本场结束'):labelFor(actor.id)+' · '+(spec?.name??''));
  text('status',finished?cup.order.map((id,i)=>labelFor(id)+' +'+PLACE_POINTS[i]+' 分').join(' / '):message||spec?.help||'');
  text('next',final?(online.active?'再来一局':'重新选队'):'下一场 · '+(COURSES[index+1]?.name??''));
  const banner=finished?(final?winners.map(team=>labelFor(team.id)).join('、')+(winners.length>1?'并列夺冠':'夺冠'):labelFor(cup.order[0])+'率先冲线'):'';
  hide('headline',!banner);text('headline',banner);
  get('roster').replaceChildren(...(finished?ranked:cup.teams).map(team=>{
    const li=document.createElement('li'),dot=document.createElement('i');
    const name=document.createElement('div'),detail=document.createElement('small'),score=document.createElement('b');
    name.append(document.createTextNode(labelFor(team.id)+(online.active?(onlineRoom.seats[team.id]?.id===onlineRoom.myId?' · 你':onlineRoom.seats[team.id]?.away?' · 托管':''):(team.human?'':' · 电脑'))),detail);
    const names=team.crew.map(id=>RACERS[id].name).join('、');
    const place=cup.order.indexOf(team.id);
    const racer=racerInfo(cup,team.racer);
    detail.textContent=selection?(names||'待选人'):
      racer.name+' · '+(place>=0?'第 '+(place+1)+' 名':'第 '+team.position+' 格')+' · '+(team.used?'已用技能':racer.skill)+(team.shield?' · 护壳':'')+(team.echoArmed?' · 收音开启':'')+(team.charge?' · 下轮多走 3 格':'')+(team.tripped?' · 绊倒':'')+(team.storedSteps?' · 存步 '+team.storedSteps:'')+(team.gripped?' · 已抵挡后退':'');
    score.textContent=team.points+' 分 / ★ '+team.stars;
    li.style.setProperty('--racer',TEAM_COLORS[team.id]);
    li.dataset.active=String(!cup.over&&(selection?selectionSeat():cup.turn)===team.id);
    li.append(dot,name,score);return li;
  }));
  hide('recap',!history.length);
  get('history').replaceChildren(...history.map(line=>{const li=document.createElement('li');li.textContent=line;return li;}));
}

function nextSelection(){
  phase=cup.phase;
  if(phase==='play'){readyTurn();return;}
  const legal=choices(), team=cup.teams[selectionSeat()];
  selected=legal[0];refresh();
  if(!team.human){
    const pick=legal[Math.floor(Math.random()*legal.length)];
    setTimeout(()=>choose(pick),reduced?18:345);
  }
}
function choose(id){
  if(selectionSeat()==null||!choices().includes(id))return;
  cup=phase==='draft'?draft(cup,id):dispatch(cup,id);
  nextSelection();
}
get('begin').onclick=()=>{
  if(phase!=='setup'||!graphics)return;
  cup=newCup(Number(get('players').value));history=[];nextSelection();
};
get('cast-prev').onclick=()=>browseCast(-1);
get('cast-next').onclick=()=>browseCast(1);
get('select-athlete').onclick=()=>online.active?online.action(phase,{role:selected}):choose(selected);
get('view').onclick=()=>text('view','镜头 · '+graphics.flip());
get('roll').onclick=()=>throwDice(null);
get('fixed-step').onclick=()=>void maneuver('fixed');
get('guess-odd').onclick=()=>throwDice('odd');
get('guess-even').onclick=()=>throwDice('even');
get('reroll').onclick=()=>throwDice('reroll');
for(const button of pickDice)button.onclick=()=>throwDice(Number(button.dataset.guess));
async function maneuver(action,target){
  if(phase!=='roll'||(action==='fixed'?!canFixedStride(cup):!swapChoices(cup).some(team=>team.id===target)))return;
  if(online.active)return online.action(action,target==null?{}:{target});
  const actor=cup.teams[cup.turn],result=action==='fixed'?resolveTurn(cup,null):swapPositions(cup,target);
  const skill=racerInfo(cup,actor.racer).skill;
  const note=labelFor(actor.id)+' · '+skill+' · 到第 '+result.position+' 格';
  await animateLocalAction(result,note,skill);
}
function throwDice(power){
  if(!online.active)return void rollTurn(power);
  return power==='reroll'?online.action('reroll'):online.action('roll',{guess:power});
}
get('move').onclick=()=>online.active?online.action('move',{skill:false}):void moveTurn(false);
get('skill').onclick=()=>online.active?online.action('move',{skill:true}):void moveTurn(true);
get('next').onclick=()=>{
  if(phase!=='result')return;
  if(online.active){
    if(cup.course+1===COURSES.length)void online.rematch();
    else void online.action('next');
    return;
  }
  history=[];effect=null;
  if(cup.course+1===COURSES.length){cup=null;selected=0;phase='setup';refresh();return;}
  cup=nextCourse(cup);nextSelection();
};

function readyTurn(){
  
  
  roll=null;pending=0;rollPower=null;rerolls=0;message='';phase='roll';
  const actor=cup.teams[cup.turn];
  if(needsRecovery(cup)){
    void animateLocalAction(recoverTurn(cup),labelFor(actor.id)+' · '+RACERS[actor.racer].name+' · 起身，跳过移动','绊倒后起身');
    return;
  }
  refresh();
  if(!actor.human){
    
    const guess=canForecast(cup)?(revisedTiming(cup)?1+Math.floor(Math.random()*6):
      actor.position>=7?(Math.random()<.5?'odd':'even'):null):null;
    
    const special=automaticManeuver(cup);
    setTimeout(()=>special?void maneuver(special.action,special.target):void rollTurn(guess),reduced?22:410);
  }
}
async function rollTurn(power=null){
  const reroll=power==='reroll';
  if(reroll?(phase!=='choose'||!canReroll(cup,pending,rollPower,rerolls)):(phase!=='roll'||(power!=null&&!validGuess(cup,power))))return;
  rollPower=power;
  if(reroll)rerolls++;
  const value=1+Math.floor(Math.random()*6);
  phase='rolling';message=rollingMessage(power);refresh();
  roll={start:performance.now(),duration:reduced?36:740,value};
  await delay(roll.duration+24);
  pending=value;phase='choose';
  const actor=cup.teams[cup.turn],course=COURSES[cup.course];
  const goal=Math.min(course.finish,hopDestination(cup,actor.position+baseDistance(cup,value,power)));
  const landing={boost:'加速带',mud:'水洼',star:'星星',finish:'终点',relay:'接力格'}[tileAt(course,goal)];
  message=diceMessage(value,power)+(landing?'，将落在'+landing:'')+'。';
  refresh();
  
  if(!actor.human){
    await delay(reduced?16:440);
    if(value<=2&&canReroll(cup,value,power,rerolls))await rollTurn('reroll');
    else await moveTurn(choosesSkill(cup,value));
  }
}


function rollingMessage(power){
  if(power==='reroll')return '弹簧重掷中…';
  const prediction=typeof power==='number'?power+' 点':power==='odd'?'单':'双';
  return power!=null?'已猜 '+prediction+'，骰子滚动中…':'骰子滚动中…';
}
function diceMessage(value,power){
  if(power==='reroll')return '重掷得 '+value+' 点'+(!revisedTiming(cup)&&value===1?'，按 2 格走':'');
  if(typeof power==='number')return '掷出 '+value+' 点 · '+(value===power?'猜中，走完再行动一次':'未猜中');
  if(power==='odd'||power==='even'){
    const correct=(power==='odd')===(value%2===1);
    return '掷出 '+value+' 点 · 猜'+(power==='odd'?'单':'双')+(correct?'成功，多走 3 格':'失败，少走 1 格');
  }
  return '掷出 '+value+' 点';
}
async function travel(event){
  const {id,team,from,to,style}=event;
  const count=Math.abs(to-from);
  if(!count)return;
  if(reduced||document.hidden){positions.set(team,to);updateVisual();return;}
  const dir=Math.sign(to-from),start=performance.now();
  const duration=style==='walk'?count*140:Math.max(340,count*80);
  const same=visual.racers.filter(r=>r.position===from).findIndex(r=>r.id===id);
  const offsetX=(same%2-.5)*.90,offsetZ=(Math.floor(same/2)-.5)*.76;
  await new Promise(resolve=>{
    function animate(now){
      const progress=Math.min(1,Math.max(0,(now-start)/duration));
      const scaled=progress*count,segment=Math.min(count-1,Math.floor(scaled)),p=scaled-segment;
      const a=coordinate(from+dir*segment),b=coordinate(from+dir*(segment+1));
      const height=style==='walk'?.21*Math.sin(p*Math.PI):Math.sin(progress*Math.PI)*(style==='dig'?-.48:style==='lift'?1.28:.41);
      walk={id,x:a.x+(b.x-a.x)*p,z:a.z+(b.z-a.z)*p,yaw:Math.atan2(b.x-a.x,b.z-a.z),height,progress,style,offsetX:offsetX*(1-progress),offsetZ:offsetZ*(1-progress)};
      if(progress===1)resolve();else requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
  });
  positions.set(team,to);walk=null;updateVisual();
}

async function moveTurn(skill){
  if(phase!=='choose'||skill&&!canSkill(cup,pending))return;
  const actor=cup.teams[cup.turn],spec=racerInfo(cup,actor.racer),value=pending;

  const action=resolveTurn(cup,value,skill,rollPower);
  const note=labelFor(actor.id)+' · '+spec.name+' · '+value+' 点'+(skill||rollPower?' · '+spec.skill:'')+
    ' · 到第 '+action.position+' 格';
  await animateLocalAction(action,note,skill?spec.skill+'发动！':'走棋中…');
}
async function animateLocalAction(action,note,status){
  phase='moving';roll=null;message=status;refresh();
  for(const event of action.events)await animateEvent(event);
  history=[note,...history].slice(0,24);
  cup=action.next;positions.clear();walk=null;pending=0;
  if(cup.over){
    phase='result';effect={at:COURSES[cup.course].finish,start:performance.now()};refresh();
  }else readyTurn();
}
async function animateEvent(event){
  if(event.label){text('status',event.label);effect={at:event.at??event.from,start:performance.now()};}
  if(event.kind==='swap'){
    await delay(reduced?0:255);
    for(const change of event.changes)positions.set(change.team,change.to);
    updateVisual();
    effect={at:event.changes[0].to,start:performance.now()};
    await delay(reduced?0:360);
  }else if(event.kind==='move')await travel(event);
  else await delay(reduced?0:310);
}
function recordOnlineMove(result){
  if(!result||result.id===lastMove?.id)return;
  lastMove=result;
  
  const racer=racerInfo(cup,result.role);
  const move=result.recovered?'起身，跳过移动':result.maneuver?racer.skill+' · 到第 '+result.position+' 格':result.die+' 点'+(result.skill||result.rollPower?' · '+racer.skill:'')+
    ' · 到第 '+result.position+' 格';
  history=[labelFor(result.team)+' · '+racer.name+' · '+move,...history].slice(0,24);
}
function syncRoom(room){
  onlineRoom=room;
  if(!room?.game){
    cup=null;phase='setup';roll=null;pending=0;expiresAt=0;history=[];lastMove=null;
    displayedVersion=room?.version??0;refresh();
    return;
  }
  if(moveRendering)return;
  const game=room.game,motion=game.motion;
  rollPower=game.rollPower??null;
  rerolls=game.rerolls??0;
  if(displayedVersion===room.version){refresh();return;}
  const previous=displayedVersion;
  displayedVersion=room.version;
  // Server times are converted to this device's clock; absolute clocks need not agree.
  expiresAt=game.phase==='finished'||motion?0:Date.now()+Math.max(0,game.deadline-room.serverTime);
  if(cup?.course!==game.cup.course)history=[];
  if(motion?.kind==='dice'){
    if(motion.id!==motionId){
      roll={value:game.die,start:performance.now()-Math.max(0,room.serverTime-motion.start),duration:reduced?36:740};
      motionId=motion.id;
    }
    cup=game.cup;pending=0;phase='rolling';
    message=rollingMessage(rollPower);
    refresh();
    return;
  }
  if(motion?.kind==='move'&&motion.id!==motionId&&previous&&!document.hidden){
    moveRendering=true;motionId=motion.id;cup=motion.from;
    roll=null;pending=0;phase='moving';message='走棋中…';refresh();
    void animateOnlineMove(motion,game.lastMove);
    return;
  }
  roll=null;cup=game.cup;pending=game.die??0;
  if(motion?.kind==='move'){
    motionId=motion.id;phase='moving';pending=0;message='走棋中…';
  }else{
    phase=cup.phase==='play'?game.action:cup.phase;
    message=phase==='choose'?diceMessage(pending,rollPower)+'。':needsRecovery(cup)?'绊倒后起身…':'';
    if(phase==='draft'||phase==='dispatch'){
      if(!choices().includes(selected))selected=choices()[0];
    }
  }
  if(game.lastMove&&(!lastMove||game.lastMove.id!==lastMove.id))recordOnlineMove(game.lastMove);
  refresh();
}
async function animateOnlineMove(motion,result){
  try{
    for(const event of motion.events){
      if(document.hidden)break;
      await animateEvent(event);
    }
  }finally{
    recordOnlineMove(result);
    positions.clear();walk=null;moveRendering=false;displayedVersion=0;
    if(onlineRoom)syncRoom(onlineRoom);
  }
}
if(online.active)setInterval(()=>{
  const seconds=Math.ceil(Math.max(0,expiresAt-Date.now())/1000);
  hide('sports-clock',!expiresAt);
  if(expiresAt)text('sports-clock',seconds+' 秒');
},250);
function draw(now){
  requestAnimationFrame(draw);
  if(document.hidden||now-lastFrame<28)return;
  lastFrame=now;
  graphics.draw({cup:visual,roll,walk,effect,previewId:phase==='setup'||selectionSeat()!=null?selected:null},reduced?0:now/1000);
}
function useFallback(){
  graphics?.dispose?.();
  const next=canvas.cloneNode(false);canvas.replaceWith(next);canvas=next;
  graphics=createBoardFallback(canvas);text('view','镜头 · 全图');
}
updateVisual();
try{
  const {createBoardScene}=await import('./board-scene.mjs');
  graphics=createBoardScene(canvas);
  graphics.draw({cup:visual,previewId:selected},0);
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();useFallback();},{once:true});
}catch(error){console.warn('立体画面初始化失败。',error);useFallback();}
refresh();
requestAnimationFrame(draw);



