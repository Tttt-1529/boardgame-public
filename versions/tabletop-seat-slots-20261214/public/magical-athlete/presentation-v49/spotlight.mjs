import {AWARD_MS,RECRUIT_MS,TRANSFORM_MS,SWALLOW_MS} from './race-timing.mjs?v=69';
import {prizeIcon} from './presentation-icons.mjs';

const MODEL_HOLD=520;

export function createSpotlight(panel,{reduced,onChange,showRole,clearRole}){
 const art=panel.querySelector('.spotlight-art');
 const heading=panel.querySelector('strong'),name=panel.querySelector('.spotlight-name');
 const title=panel.querySelector('.spotlight-title'),skill=panel.querySelector('.spotlight-skill'),prize=panel.querySelector('.spotlight-prize');
 const portrait=panel.querySelector('.spotlight-art > img'),victim=panel.querySelector('.swallow-victim');
 let queue=[],active=null;
 function extend(){
  if(active?.revealAt==null||active.unavailable)return;
  const end=active.revealAt+MODEL_HOLD;
  const delta=end-active.ends;
  if(delta<=0)return;
  active.ends=end;
  for(const cue of queue){cue.starts+=delta;cue.ends+=delta;}
 }
 function next(time){
  extend();
  const expired=active&&time>=active.ends;
  if(expired){active=null;clearRole();}
  while(queue.length&&queue[0].ends<=time)queue.shift();
  const cue=queue[0];
  if(!active&&cue&&cue.starts<=time){
   active=queue.shift();
   panel.hidden=false;panel.dataset.show=active.kind;panel.dataset.athlete=active.role.id;panel.dataset.beat='card';
   panel.style.setProperty('--spotlight-color',active.tint?.color??active.role.color);
   title.textContent={recruit:'招募',award:'领奖',transform:'复刻',swallow:'吞噬'}[active.kind];
   heading.textContent=active.player;
   name.textContent=active.kind==='transform'?active.original.name:active.role.name;
   portrait.src=(active.original??active.role).image;
   skill.textContent=active.skill?.text??'';
   if(active.victim){victim.src=active.victim.image;victim.alt=active.victim.name;}
   prize.innerHTML=active.kind==='award'?prizeIcon(active.rank,active.value):'';
   art.dataset.model='portrait';
   onChange();
  }else if(expired){
   panel.hidden=true;
   onChange();
  }
 }
 panel.querySelector('button').onclick=()=>{
  if(!active)return;
  const now=performance.now(),delta=Math.max(0,active.ends-now);
  active.unavailable=true;
  active.ends=now;
  for(const cue of queue){cue.starts-=delta;cue.ends-=delta;}
  next(now);onChange();
 };
 return {
  enqueue(cues,start){
   let end=Math.max(start,queue.at(-1)?.ends??active?.ends??0);
   for(const cue of cues){
    const duration=reduced?570:cue.kind==='award'?AWARD_MS:cue.kind==='transform'?TRANSFORM_MS:cue.kind==='swallow'?SWALLOW_MS:RECRUIT_MS;
    queue.push({...cue,starts:end,ends:end+duration});end+=duration;
   }
   return end;
  },
  delayQueued(ms){for(const cue of queue){cue.starts+=ms;cue.ends+=ms;}},
  update(time){
   next(time);
   if(!active)return;
   const elapsed=time-active.starts;
   if(active.kind==='swallow')return;
   if(!active.unavailable&&elapsed>=(reduced?150:400)){
    const modelTime=active.revealAt==null||reduced?0:(time-active.revealAt)/1000;
    let status;
    try{status=showRole(art,active.role.id,modelTime,active.kind==='award',time,active.tint?.id);}
    catch(error){console.warn('角色展示异常',error);status='unavailable';clearRole();}
    if(status==='unavailable')active.unavailable=true;
    if(status==='ready'&&active.revealAt==null){
     active.revealAt=time;
     art.dataset.model='glb';
     extend();
    }
   }
   const revealed=active.revealAt!=null;
   const beat=revealed?'model':elapsed>=400?'hold':!reduced&&elapsed>200?'flip':'card';
   const phase=active.kind==='award'&&(revealed||active.unavailable)&&(reduced||elapsed>690)?'award':beat;
   if(panel.dataset.beat!==phase){
    if(active.kind==='transform'&&phase==='model'){
     portrait.src=active.role.image;
     name.textContent=active.role.name;
    }
    panel.dataset.beat=phase;
    if(phase==='award')onChange();
   }
  },
  get visible(){return Boolean(active);},
  get recruitingOwner(){return active?.kind==='recruit'?active.owner:null;},
  get blocking(){return Boolean(active||queue.length);},
  get end(){return queue.at(-1)?.ends??active?.ends??0;},
  awardRevealed(id){return !this.keepsRunner(id)||active?.runner===id&&panel.dataset.beat==='award';},
  keepsRunner(id){return active?.runner===id||queue.some(c=>c.runner===id);},
  pendingPoints(owner){
   return [panel.dataset.beat==='award'?null:active,...queue].filter(c=>c?.kind==='award'&&c.owner===owner).reduce((total,c)=>total+c.value,0);
  },
  reset(){queue=[];active=null;panel.hidden=true;clearRole();},
 };
}
