import {CAST, EVENTS, points, createRace, advanceRace, racerOrder} from './race.mjs';
import {createFallback} from './fallback.mjs';

const byId = id => document.getElementById(id);
let canvas=byId('world'), player=0, leg=0, phase='ready', race=createRace(0,0), graphics;
let start=0, previous=0, frameTime=0, accumulator=0, shift=0, jump=false;
let standings=[], awardTime=0, scores=CAST.map(()=>({points:0,time:0})), signalUntil=0;
let sound=false, audio, lastCount=null;
const icons=['🐰','🦊','🐼','🐸'];
const reduced=false;
const controls=[...document.querySelectorAll('[data-key]')];
const cast=CAST.map((spec,id)=>{
  const button=document.createElement('button');
  button.type='button';button.setAttribute('aria-label',spec.name+' · '+spec.animal);
  button.style.setProperty('--kit','#'+spec.color.toString(16));
  const icon=document.createElement('span');icon.textContent=icons[id];icon.setAttribute('aria-hidden','true');
  button.append(icon,document.createTextNode(spec.name));
  button.onclick=()=>{player=id;race=createRace(leg,player);refresh();};
  byId('cast').append(button);
  return button;
});
const program=EVENTS.map(event=>{
  const item=document.createElement('span');item.textContent=event.short;
  byId('program').append(item);return item;
});
const mapDots=CAST.map(spec=>{
  const row=document.createElement('div');row.className='strip';
  const dot=document.createElement('i');dot.style.setProperty('--kit','#'+spec.color.toString(16));
  row.append(dot);byId('progress').append(row);return dot;
});

function playTone(frequency,duration=.17,slide=1){
  if(!sound||audio?.state!=='running')return;
  const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
  osc.type='sine';osc.frequency.setValueAtTime(frequency,t);
  osc.frequency.exponentialRampToValueAtTime(frequency*slide,t+duration);
  gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(.12,t+.026);
  gain.gain.exponentialRampToValueAtTime(.001,t+duration);
  osc.connect(gain).connect(audio.destination);osc.start(t);osc.stop(t+duration+.02);
}
byId('sound').onclick=async()=>{
  sound=!sound;
  if(sound){try{audio??=new AudioContext();await audio.resume();}catch{sound=false;}}
  byId('sound').textContent=sound?'声音开':'声音关';
  byId('sound').setAttribute('aria-pressed',String(sound));
  playTone(550);
};
function choose(command){
  if(phase!=='running'||race.racers[player].finishTime!==null)return;
  if(command==='jump')jump=true;
  else shift=command==='left'?-1:1;
}
controls.forEach(button=>button.onclick=()=>choose(button.dataset.key));
document.addEventListener('keydown',event=>{
  if(phase!=='running'||event.altKey||event.ctrlKey||event.metaKey)return;
  const key={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'jump',KeyW:'jump',Space:'jump'}[event.code];
  if(!key||event.code==='Space'&&event.target instanceof HTMLButtonElement)return;
  event.preventDefault();
  if(!event.repeat) choose(key);
});
document.addEventListener('visibilitychange',()=>{previous=0;accumulator=0;});

function refresh(){
  document.body.dataset.phase=phase;
  byId('leg').textContent=(leg+1)+' / '+EVENTS.length;
  byId('event').textContent=race.event.name;
  byId('welcome').hidden=phase!=='ready';
  byId('scoreboard').hidden=phase!=='results';
  byId('live').hidden=phase!=='running';
  byId('progress').hidden=phase!=='running';
  byId('cue').hidden=true;
  byId('tip').hidden=phase!=='countdown';
  byId('tip').textContent=race.event.description;
  if(phase!=='running'&&phase!=='countdown')byId('message').textContent='';
  cast.forEach((button,id)=>button.setAttribute('aria-pressed',String(id===player)));
  program.forEach((item,id)=>{item.classList.toggle('current',id===leg);item.setAttribute('aria-current',id===leg?'step':'false');});
  controls.forEach(button=>{button.disabled=phase!=='running'||race.racers[player].finishTime!==null;});
}

function begin(index){
  leg=index;race=createRace(leg,player);phase='countdown';start=performance.now();
  lastCount=null;shift=0;jump=false;accumulator=0;signalUntil=0;
  refresh();
}
byId('start').onclick=()=>begin(0);
byId('next').onclick=()=>{
  if(leg<EVENTS.length-1)begin(leg+1);
  else{
    leg=0;phase='ready';scores=CAST.map(()=>({points:0,time:0}));
    race=createRace(leg,player);refresh();
  }
};
function finish(now){
  const order=racerOrder(race.racers);
  order.forEach((racer,rank)=>{scores[racer.id].points+=points[rank];scores[racer.id].time+=racer.finishTime;});
  const final=leg===EVENTS.length-1;
  standings=final?CAST.map((_,id)=>id).sort((a,b)=>scores[b].points-scores[a].points||scores[a].time-scores[b].time||a-b):order.map(racer=>racer.id);
  byId('result-title').textContent=final?CAST[standings[0]].name+'夺冠':race.event.name+'成绩';
  byId('results').replaceChildren(...standings.map((id,index)=>{
    const item=document.createElement('li');
    const rank=document.createElement('span'),name=document.createElement('strong'),summary=document.createElement('span');
    rank.textContent=String(index+1);name.textContent=CAST[id].name+(id===player?' · 你':'');
    name.style.setProperty('--kit','#'+CAST[id].color.toString(16));
    summary.textContent=final?scores[id].points+' 分 · '+scores[id].time.toFixed(2)+' 秒':race.racers[id].finishTime.toFixed(2)+' 秒 · +'+points[index]+' 分';
    item.append(rank,name,summary);return item;
  }));
  byId('next').textContent=final?'再办一届 →':'下一场 · '+EVENTS[leg+1].name+' →';
  phase='results';awardTime=now;playTone(final?850:650,.35,1.5);
  refresh();
}
function onRaceStep(now){
  const own=race.racers[player];
  const signal=race.signals.find(entry=>entry.id===player);
  if(signal){
    graphics.effect?.(signal.kind,own);
    if(signal.kind==='jump')playTone(390,.15,1.55);
    if(signal.kind==='boost')playTone(530,.24,1.8);
    if(signal.kind==='bump')playTone(200,.2,.4);
    if(signal.kind==='clear')playTone(590,.17,1.25);
    const tip={boost:'加速！',bump:'撞到障碍',clear:'漂亮！',finish:'冲线！'}[signal.kind];
    if(tip){byId('tip').textContent=tip;byId('tip').hidden=false;signalUntil=now+900;}
    if(signal.kind==='finish')controls.forEach(button=>{button.disabled=true;});
  }
  if(signalUntil&&now>signalUntil){byId('tip').hidden=true;signalUntil=0;}
}
function frame(now){
  requestAnimationFrame(frame);
  if(document.hidden||now-frameTime<24)return;
  frameTime=now;
  const dt=previous?Math.min(.20,(now-previous)/1000):0;
  previous=now;
  if(phase==='countdown'){
    const left=Math.max(0,3-Math.floor((now-start)/1000));
    if(lastCount!==left){lastCount=left;byId('message').textContent=left?String(left):'跑！';playTone(left?475:830,.2);}
    if(!left){phase='running';refresh();signalUntil=now+550;}
  }
  if(phase==='running'){
    accumulator+=dt;
    while(accumulator>=1/120){
      advanceRace(race,1/120,{shift,jump});shift=0;jump=false;
      accumulator-=1/120;
      onRaceStep(now);
      if(race.done){finish(now);break;}
    }
    if(phase==='running'){
      if(race.time>.55)byId('message').textContent='';
      const playerState=race.racers[player];
      const obstacle=race.event.features.find(mark=>mark.lane===playerState.lane&&mark.at-playerState.z>0&&mark.at-playerState.z<=8);
      const cue=byId('cue');
      cue.hidden=!obstacle||playerState.finishTime!==null;
      if(obstacle){
        const distance=obstacle.at-playerState.z;
        const jumpNow=obstacle.kind==='hurdle'&&distance<=3.65&&distance>=1.2&&playerState.height<=0;
        cue.dataset.active=String(jumpNow);
        cue.textContent=jumpNow?'现在跳！':({hurdle:'栏杆',cone:'换道避障',boost:'加速带'}[obstacle.kind]+' · '+Math.ceil(distance)+' 米');
      }
      const order=racerOrder(race.racers);
      byId('rank').textContent='第 '+(order.findIndex(r=>r.id===player)+1)+' 名';
      byId('time').textContent=(race.racers[player].finishTime??race.time).toFixed(1)+' 秒';
      race.racers.forEach(r=>mapDots[r.id].style.setProperty('--at',(Math.min(1,r.z/race.event.finish)*97)+'%'));
    }
  }
  const animationTime=reduced?(phase==='running'?race.time*.45:0):phase==='results'?(now-awardTime)/1000:now/1000;
  graphics.draw(race,phase,animationTime,standings);
}
function useFallback(){
  const replacement=canvas.cloneNode(false);
  canvas.replaceWith(replacement);canvas=replacement;
  graphics=createFallback(canvas);
  byId('help').textContent='已切换简化画面。方向键换道，↑ 或空格跳跃，也可以用屏幕按钮。';
}
try{
  const {createScene}=await import('./scene.mjs');
  graphics=createScene(canvas);
  graphics.draw(race,phase,0);
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();useFallback();},{once:true});
}catch{useFallback();}
refresh();
requestAnimationFrame(frame);

