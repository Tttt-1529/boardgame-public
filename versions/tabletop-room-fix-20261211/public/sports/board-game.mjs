import {RACERS,COURSES,PLACE_POINTS,newCup,nextCourse,resolveTurn,canSkill,choosesSkill,standings,coordinate,previewLanding} from './board-rules.mjs';
import {createBoardFallback} from './board-fallback.mjs';

const get=id=>document.getElementById(id);
const reduced=false;
const shortSteps=reduced?16:188;
let canvas=get('board'),graphics,cup,selected=0,phase='setup',pending=0,roll=null,effect=null,walk=null;
let holdMessage='',history=[],lastFrame=0;
const die=()=>1+Math.floor(Math.random()*6);
const text=(id,value)=>{get(id).textContent=value;};
const hide=(id,value)=>{get(id).hidden=value;};
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const icons={boost:'加速带',mud:'泥地',star:'星星',finish:'终点'};
const setupCup=newCup([0,1,2,3],1);
setupCup.racers.forEach((r,i)=>{r.position=i;});
const cast=RACERS.map((r,id)=>{
  const button=document.createElement('button');button.type='button';
  button.setAttribute('aria-label',r.name+' · '+r.animal);
  const icon=document.createElement('span');icon.textContent=r.icon;icon.setAttribute('aria-hidden','true');
  const caption=document.createElement('div'),name=document.createElement('strong'),animal=document.createElement('small');
  name.textContent=r.name;animal.textContent=r.animal;caption.append(name,animal);
  button.style.setProperty('--racer',r.color);button.append(icon,caption);
  button.onclick=()=>{selected=id;setupCup.turn=id;refresh();};
  get('cast').append(button);return button;
});

function playerLabel(entry){
  const index=cup.racers.indexOf(entry)+1;
  return entry.human?'玩家 '+index:'电脑';
}
function refresh(){
  const board=cup??setupCup,course=COURSES[board.course];
  document.body.dataset.phase=phase;
  document.body.dataset.course=String(board.course+1);
  text('course',(board.course+1)+' / '+COURSES.length);text('map-name',course.name);
  hide('setup',phase!=='setup');hide('match',phase==='setup');
  get('view').disabled=!graphics;get('begin').disabled=!graphics;
  cast.forEach((button,id)=>button.setAttribute('aria-pressed',String(id===selected)));
  const ready=RACERS[selected];
  text('starter-skill',ready.skill+' · '+ready.help);
  if(phase==='setup'){hide('headline',true);return;}
  const actor=cup.racers[cup.turn],spec=RACERS[actor.id];
  const finished=phase==='result',final=cup.course===COURSES.length-1;
  hide('roll',phase!=='roll'||!actor.human);
  hide('move',phase!=='choose'||!actor.human);
  hide('skill',phase!=='choose'||!actor.human);
  hide('next',!finished);
  get('skill').disabled=!canSkill(cup,pending);
  text('skill',actor.used?'本场技能已用':spec.skill);
  get('skill').title=spec.help;
  text('points',pending?String(pending):'');
  const ranked=standings(cup);
  const winners=ranked.filter(r=>r.points===ranked[0].points&&r.stars===ranked[0].stars);
  text('turn',finished?(final?'总成绩':'本场结束'):spec.name+' · '+playerLabel(actor));
  text('status',finished?(final?'积分相同按星星排序。':cup.order.map((id,i)=>RACERS[id].name+' +'+PLACE_POINTS[i]+' 分').join(' / ')):holdMessage||spec.skill+' · '+spec.help);
  text('next',final?'重新选角':'下一场 · '+(COURSES[cup.course+1]?.name??''));
  const banner=finished?(final?winners.map(r=>RACERS[r.id].name).join('、')+(winners.length>1?'并列夺冠':'夺冠'):RACERS[cup.order[0]].name+'率先冲线'):'';
  hide('headline',!banner);text('headline',banner);
  get('roster').replaceChildren(...(finished?ranked:cup.racers).map(entry=>{
    const racer=RACERS[entry.id],li=document.createElement('li'),dot=document.createElement('i');
    const name=document.createElement('div'),detail=document.createElement('small'),score=document.createElement('b');
    name.append(document.createTextNode(racer.name+' · '+playerLabel(entry)),detail);
    detail.textContent=(cup.order.includes(entry.id)?'第 '+(cup.order.indexOf(entry.id)+1)+' 名':'第 '+entry.position+' 格')+' · '+(entry.used?'技能已用':racer.skill);
    score.textContent=entry.points+' 分 / ★ '+entry.stars;
    li.style.setProperty('--racer',racer.color);li.dataset.active=String(!cup.over&&cup.racers[cup.turn]===entry);
    li.append(dot,name,score);return li;
  }));
  get('history').replaceChildren(...history.map(line=>{const li=document.createElement('li');li.textContent=line;return li;}));
}

function start(){
  if(phase!=='setup'||!graphics)return;
  const order=[selected,...RACERS.map((_,i)=>i).filter(i=>i!==selected)];
  const humans=Number(get('players').value);
  cup=newCup(order,humans);history=[];readyTurn();
}
get('begin').onclick=start;
get('view').onclick=()=>{const mode=graphics?.flip();if(mode)text('view','镜头 · '+mode);};
get('roll').onclick=()=>void rollTurn();
get('move').onclick=()=>void moveTurn(false);
get('skill').onclick=()=>void moveTurn(true);
get('next').onclick=()=>{
  if(phase!=='result')return;
  if(cup.course+1===COURSES.length){cup=null;phase='setup';history=[];holdMessage='';refresh();return;}
  cup=nextCourse(cup);history=[];readyTurn();
};

function readyTurn(){
  roll=null;pending=0;holdMessage='';phase='roll';refresh();
  if(!cup.racers[cup.turn].human)setTimeout(()=>void rollTurn(),reduced?35:440);
}
async function throwDie(word){
  const value=die();
  phase='rolling';pending=0;holdMessage=word;refresh();
  roll={start:performance.now(),duration:reduced?70:780,value};
  await delay(roll.duration+25);
  pending=value;
  return value;
}
async function rollTurn(){
  if(phase!=='roll')return;
  const value=await throwDie('骰子滚动中…');
  const landing=icons[previewLanding(cup,value)];
  phase='choose';holdMessage='掷出 '+value+' 点'+(landing?'，原定落在'+landing:'')+'。';refresh();
  const actor=cup.racers[cup.turn];
  if(!actor.human){
    await delay(reduced?25:530);
    await moveTurn(choosesSkill(cup,value));
  }
}
async function travel(id,from,to){
  const direction=Math.sign(to-from);
  for(let idx=from;idx!==to;idx+=direction){
    const a=coordinate(idx),b=coordinate(idx+direction),yaw=Math.atan2(b.x-a.x,b.z-a.z);
    const start=performance.now();
    walk={id,x:a.x,z:a.z,height:0,yaw};
    await new Promise(resolve=>{
      function animate(now){
        const p=Math.max(0,Math.min(1,(now-start)/shortSteps));
        walk={id,x:a.x+(b.x-a.x)*p,z:a.z+(b.z-a.z)*p,height:reduced?0:.24*Math.sin(p*Math.PI),yaw};
        if(p===1)resolve();else requestAnimationFrame(animate);
      }
      requestAnimationFrame(animate);
    });
  }
}

async function moveTurn(skill){
  if(phase!=='choose'||skill&&!canSkill(cup,pending))return;
  const original=pending,actor=cup.racers[cup.turn],spec=RACERS[actor.id];
  let reroll;
  if(skill&&actor.id===1)reroll=await throwDie('双面骰发动，重新掷骰…');
  phase='moving';roll=null;
  const action=resolveTurn(cup,{roll:original,skill,reroll});
  holdMessage=skill?spec.skill+'发动！':'按骰点走格。';refresh();
  if(skill){
    effect={at:action.from,start:performance.now()};
    await delay(reduced?0:250);
  }
  await travel(actor.id,action.from,action.main);
  if(action.kind==='boost'||action.kind==='mud'||action.star){
    effect={at:action.main,start:performance.now()};
    holdMessage=action.star?'收下一颗星星！':action.to===action.main?'护盾挡住了泥地。':action.kind==='boost'?'加速 2 格！':'泥地后退 2 格。';
    text('status',holdMessage);
    await delay(reduced?0:340);
  }
  await travel(actor.id,action.main,action.to);
  const note=spec.name+' · 掷出 '+original+(reroll?' → '+reroll:'')+(skill?' · '+spec.skill:'')+' · 到第 '+action.to+' 格'+(action.star?' · ★ +1':'');
  history=[note,...history].slice(0,24);
  cup=action.next;walk=null;pending=0;
  if(cup.over){
    phase='result';effect={at:COURSES[cup.course].finish,start:performance.now()};refresh();
  }else readyTurn();
}

function draw(now){
  requestAnimationFrame(draw);
  if(document.hidden||now-lastFrame<28)return;
  lastFrame=now;
  graphics.draw({cup:cup??setupCup,roll,walk,effect,previewId:phase==='setup'?selected:null},reduced?0:now/1000);
}
function useFallback(){
  graphics?.dispose?.();
  const next=canvas.cloneNode(false);canvas.replaceWith(next);canvas=next;
  graphics=createBoardFallback(canvas);text('view','镜头 · 全图');
}
try{
  const {createBoardScene}=await import('./board-scene.mjs');
  graphics=createBoardScene(canvas);
  graphics.draw({cup:setupCup,previewId:selected},0);
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();useFallback();},{once:true});
}catch{useFallback();}
refresh();
requestAnimationFrame(draw);

