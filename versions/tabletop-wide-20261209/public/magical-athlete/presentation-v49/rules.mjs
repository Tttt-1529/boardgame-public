import {RACERS,BY_ID} from './roster.mjs';
import {runnerForm} from './race-timing.mjs';
export {RACERS,BY_ID};
export const EDITION='cmyk-base-2026-08-v1';
export const SECOND_BEND=19;
export const TRACKS=[{name:'温和赛道',finish:30,corner:SECOND_BEND,stars:[],trip:[],arrows:{}},{name:'狂野赛道',finish:30,corner:SECOND_BEND,stars:[1,13],trip:[5,17,26],arrows:{7:3,11:1,16:-4,23:2,24:-2}}];
export const PRIZES=[[3,1],[4,2],[4,2],[5,3]];
const check=(v,m)=>{if(!v)throw Error(m);};
const ids=()=>RACERS.map(r=>r.id);
const live=s=>s.runners.filter(r=>!r.place&&!r.out);
const racer=(s,id)=>s.runners.find(r=>r.id===id);
const track=s=>TRACKS[s.race%2];
const ordered=s=>[...s.runners.slice(s.turn),...s.runners.slice(0,s.turn)];
const log=(s,text)=>{s.serial++;s.log.push({id:s.serial,text});s.log=s.log.slice(-100);};
function random(s,n){let x=s.random>>>0;x^=x<<13;x^=x>>>17;x^=x<<5;s.random=x>>>0;return s.random%n;}
const die=s=>random(s,6)+1;
function shuffle(s,a){a=[...a];for(let i=a.length-1;i>0;i--){const j=random(s,i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
const push=(s,...q)=>s.queue.unshift(...q.filter(Boolean));
function emitMotion(s,event,task){
 if(task?.cue?.serial!=null)event.skillSerial=task.cue.serial;
 if(task?.cue?.batch)event.batch=task.cue.batch;
 if(task?.modifiers?.length)event.modifiers=task.modifiers;
 s.timeline?.push({kind:'motion',index:s.events.length});
 s.events.push(event);
}
function emitSkill(s,event){
 if(!s.skillEvents)return;
 s.timeline?.push({kind:'skill',index:s.skillEvents.length});
 s.skillEvents.push(event);
}
function recordImpact(s,t,r,text){
 const source=t?.cue;
 if(!source||!r||!s.skillEvents)return;
 let event=s.skillEvents.find(x=>x.kind==='skill'&&x.serial===source.serial);
 if(!event){event={...source,impacts:[]};emitSkill(s,event);}
 event.impacts.push({id:r.id,text});
}
const rollsDice=option=>option.tasks.some(t=>['roll','reroll','duelRoll'].includes(t.type));
const pureRoll=options=>options.length===1&&rollsDice(options[0]);
function choice(s,owner,title,options,duel){if(!options.length)return;s.pending={id:++s.serial,owner,title,options,rollStep:pureRoll(options),...(duel&&{duel})};}
const opt=(id,label,...tasks)=>({id:String(id),label,tasks});
function point(s,r,n){const p=s.players[r.owner];p.score=Math.max(0,p.score+n);log(s,`${p.name} ${n>0?'+':''}${n}分`);}
function base(s,r){return r?.copied??r?.role;}
function copycatLeaders(s,r){
 const others=live(s).filter(x=>x.id!==r.id),top=Math.max(r.pos,...others.map(x=>x.pos));
 return others.filter(x=>x.pos===top);
}
function resolvedAbility(s,r,seen){
 if(!r||r.place||r.out)return null;
 const power=base(s,r);
 if(power!=='copycat')return {power,source:r};
 if(seen.includes(r.id))return null;
 const leaders=copycatLeaders(s,r),preferred=leaders.find(x=>x.id===r.copyTarget),trail=[...seen,r.id];
 for(const target of preferred?[preferred,...leaders.filter(x=>x!==preferred)]:leaders){
  const result=resolvedAbility(s,target,trail);
  if(result&&!['egg','twin'].includes(result.power))return result;
 }
 return null;
}
export function ability(s,r,seen=[]){
 return resolvedAbility(s,r,seen)?.power??null;
}
export function runnerAppearance(s,r){
 const source=base(s,r)==='copycat'?resolvedAbility(s,r,[])?.source:null;
 const model=runnerForm(source??r);
 return {model,tint:model!==r?.role&&['twin','copycat','egg'].includes(r?.role)?r.role:null};
}
export function runnerCard(s,r){
 const {model,tint}=runnerAppearance(s,r);
 return {role:model,tint,roleLabel:tint?BY_ID[tint].name+'·'+BY_ID[model].name:BY_ID[model]?.name,
  skill:ability(s,r)??base(s,r)??model};
}
export function championForm(winner){
 const model=winner.form??winner.role;
 return model==='egg'&&winner.power?winner.power:model;
}
const has=(s,r,a)=>ability(s,r)===a;
function effect(s,r,label,...tasks){
 if(!r||r.out||r.place)return tasks;
 log(s,`${BY_ID[r.role].name} · ${label}`);
 const batch=tasks[0]?.batch;
 const contactAt=tasks[0]?.contactAt;
 const cue={kind:'skill',serial:s.serial,id:r.id,owner:r.owner,role:r.role,ability:ability(s,r)??base(s,r),at:r.pos,label,...(batch&&{batch}),...(contactAt!=null&&{contactAt})};
 emitSkill(s,{...cue,impacts:[]});
 const scooch=ordered(s).filter(x=>x.id!==r.id&&has(s,x,'scoocher')).map(x=>({type:'powerMove',id:x.id,n:1,label:'蹭蹭'}));
 return [...tasks.map(task=>({...task,cue})),...scooch];
}
function boardNotice(s,r,label,impacts=[]){
 emitSkill(s,{kind:'skill',id:r.id,owner:r.owner,role:r.role,ability:ability(s,r)??base(s,r),at:r.pos,label,impacts});
}
function power(s,r,label,...tasks){push(s,...effect(s,r,label,...tasks));}
function modifier(s,source,target,label,text,batch){
 const tasks=effect(s,source,label);
 const cue=s.skillEvents?.at(-1);
 if(cue?.id===source.id){
  cue.impacts.push({id:target.id,text});
  if(batch)cue.batch=batch;
 }
 return tasks;
}
function finish(s,r){
 if(r.place||r.out||s.phase!=='race')return;
 r.place=s.results.length+1;s.results.push(r.id);point(s,r,PRIZES[s.race][r.place-1]??0);
 log(s,`${BY_ID[r.role].name} 获得第${r.place}名`);
 if(r.place===1){
  s.winners.push({role:r.role,power:base(s,r),form:runnerForm(r),race:s.race});
  const prophets=ordered(s).filter(x=>has(s,x,'mastermind')&&x.prediction===r.id);
  // A successful self-prediction is allowed to claim both prizes.
  if(base(s,r)==='mastermind'&&r.prediction===r.id)prophets.unshift(r);
  if(prophets.length){const p=prophets[0];s.results.push(p.id);point(s,p,PRIZES[s.race][1]);if(!p.place)p.place=2;endRace(s);return;}
 }
 if(s.results.length>=2)endRace(s);
}
function remaining(s){if(s.phase==='race'&&live(s).length===1){finish(s,live(s)[0]);if(s.phase==='race')endRace(s);}else if(s.phase==='race'&&!live(s).length)endRace(s);}
function endRace(s){
 const eliminated=s.runners.filter(x=>x.out).sort((a,b)=>a.out-b.out),last=eliminated[0]??live(s).sort((a,b)=>a.pos-b.pos)[0]??s.runners.findLast(r=>r.place===s.results.length)??s.runners.at(-1);
 s.nextStarter=last?.owner??0;
 if(s.players.length===2){const delta=s.players.map((p,i)=>p.score-s.raceBefore[i]);s.nextStarter=delta[0]===delta[1]?random(s,2):delta[0]<delta[1]?0:1;}
 s.phase='raceResult';s.pending=null;s.queue=[];
 s.history.push({race:s.race,results:[...s.results],scores:s.players.map(x=>x.score)});
 if(s.race===3){s.phase='finished';const best=Math.max(...s.players.map(p=>p.score));s.champions=s.players.filter(p=>p.score===best).map(p=>p.id);}
}
function tieChoice(s,t){
 const r=racer(s,t.id);
 if(!r||r.out||r.place||base(s,r)!=='copycat'||t.copyReady||t.copyDone?.includes(r.id))return false;
 const leads=copycatLeaders(s,r).map(target=>({target,power:ability(s,target,[r.id])}))
  .filter(({power})=>power&&!['egg','twin'].includes(power));
 if(leads.some(({target})=>target.id===r.copyTarget)||new Set(leads.map(x=>x.power)).size<2)return false;
 const continuation={...t,copyReady:true};
 choice(s,r.owner,'模仿猫：选择复制的领先者',leads.map(({target})=>
  opt(target.id,runnerCard(s,target).roleLabel,{type:'set',id:r.id,key:'copyTarget',value:target.id},continuation)));
 return true;
}
function skipTripped(s,r){r.tripped=false;log(s,`${BY_ID[r.role].name} 起身，本次不掷骰`);emitSkill(s,{kind:'recover',id:r.id,owner:r.owner,at:r.pos,label:'起身 · 跳过掷骰'});}
function startTurn(s,r){
 if(!r||r.out||r.place){push(s,{type:'next'});return;}
 s.turn=s.runners.indexOf(r);s.turnCount++;s.turnStart=r.pos;s.nextId=null;s.extra=null;s.roll=null;s.rerolls=0;s.marketUsed=false;s.guess=null;s.rollCancelled=false;s.duels=[];s.chainSeen=[];
 s.blimpBonus=has(s,r,'blimp')?(r.pos<track(s).corner?3:-1):0;
 s.hareSkip=has(s,r,'hare')&&live(s).every(x=>x.id===r.id||x.pos<r.pos);
 const first=!r.started;r.started=true;
 push(s,{type:'startPower',id:r.id,first},{type:'main',id:r.id},{type:'end',id:r.id});
 log(s,`${s.players[r.owner].name} · ${BY_ID[r.role].name}的回合`);
}
function startPower(s,r,t){
 const a=ability(s,r),others=live(s).filter(x=>x.id!==r.id);
 if(a==='loser'&&others.every(x=>x.pos>r.pos)){point(s,r,1);push(s,...modifier(s,r,r,'独自末位','+1 分'));}
 if(a==='mastermind'&&t.first)choice(s,r.owner,'谋划家：预测本场冠军',live(s).map(x=>opt(x.id,BY_ID[x.role].name,{type:'set',id:r.id,key:'prediction',value:x.id},{type:'announce',id:r.id,label:'预测冠军',target:x.id,detail:'被选为预测冠军'})));
 if(a==='cheerleader')choice(s,r.owner,'啦啦队长：为末位加油？',[opt('yes','末位前进2格，自己再前进1格',{type:'cheer',id:r.id}),opt('no','不发动')]);
 if(a==='hypnotist')choice(s,r.owner,'催眠师：将一位选手传送过来',[...others.map(x=>opt(x.id,BY_ID[x.role].name,{type:'powerWarp',id:r.id,target:x.id,to:r.pos})),opt('no','不发动')]);
 if(a==='thirdwheel'){
  const spaces=[...new Set(live(s).filter(x=>x.id!==r.id).map(x=>x.pos))].filter(p=>live(s).filter(x=>x.pos===p).length===2);
  if(spaces.length)choice(s,r.owner,'电灯泡：选择传送落点',[...spaces.map(p=>opt(p,`第${p}格`,{type:'powerWarp',id:r.id,target:r.id,to:p})),opt('no','不发动')]);
 }
 if(a==='party')power(s,r,'派对吸引',{type:'pull',id:r.id});
}
function main(s,r){
 if(r.tripped){skipTripped(s,r);return;}
 if(s.hareSkip){log(s,'野兔独自领先，跳过主移动');boardNotice(s,r,'独自领先，跳过主要移动');return;}
 const a=ability(s,r);
 if(a==='legs'){choice(s,r.owner,'长腿：掷骰还是固定走5格？',[opt('five','固定5格',{type:'fixed',id:r.id}),opt('roll','掷骰',{type:'roll',id:r.id})]);return;}
 if(a==='flipflop'){
  choice(s,r.owner,'翻转蛙：掷骰或交换位置',[opt('roll','掷骰',{type:'roll',id:r.id}),...live(s).filter(x=>x.id!==r.id).map(x=>opt(x.id,`与${BY_ID[x.role].name}交换`,{type:'swap',id:r.id,target:x.id}))]);return;
 }
 if(a==='genius'){
  const ask={type:'askRoll',id:r.id};
  choice(s,r.owner,'天才：预测最终骰点',[...Array.from({length:6},(_,i)=>opt(i+1,`猜${i+1}点`,{type:'guess',id:r.id,n:i+1},ask)),opt('none','不预测',ask)]);return;
 }
 choice(s,r.owner,'轮到你掷骰',[opt('roll','掷骰',{type:'roll',id:r.id})]);
}
function rolled(s,r){
 s.roll=die(s);log(s,`${BY_ID[r.role].name} 掷出 ${s.roll}`);
 s.timeline?.push({kind:'dice',value:s.roll,id:r.id});
 offerRoll(s,r);
}
function askDuelRoll(s,duel){
 const r=racer(s,duel.firstRoll===null?duel.challenger:duel.opponent);
 choice(s,r.owner,'决斗 · '+BY_ID[r.role].name+'掷骰',[opt('roll','掷决斗骰',{type:'duelRoll',id:r.id,duel})],duel);
}
function offerRoll(s,r){
 const magic=has(s,r,'magician')&&s.rerolls<2;
 const mongers=ordered(s).filter(x=>has(s,x,'dicemonger'));
 const market=!s.marketUsed&&mongers.length>0;
 if(!magic&&!market){push(s,{type:'finalRoll',id:r.id,n:s.roll});return;}
 const options=[opt('accept',`使用${s.roll}点`,{type:'finalRoll',id:r.id,n:s.roll})];
 if(magic)options.push(opt('magic','魔术重掷',{type:'reroll',id:r.id,source:r.id,mode:'magic'}));
 if(market)options.push(opt('market','使用骰子商人重掷',{type:'reroll',id:r.id,source:mongers[0].id,mode:'market'}));
 choice(s,r.owner,`骰点 ${s.roll}${magic?' · 可再重掷'+(2-s.rerolls)+'次':''}`,options);
}
function finalRoll(s,r,n){
 if(has(s,r,'genius')&&s.guess===n){s.extra=r.id;push(s,...modifier(s,r,r,'猜中','获得额外回合'));}
 const responses=[];
 for(const x of ordered(s)){
  if(has(s,x,'inchworm')&&x.id!==r.id&&n===1){s.rollCancelled=true;responses.push(...effect(s,x,'蠕动',{type:'move',id:x.id,n:1}));s.skillEvents?.at(-1)?.impacts.push({id:r.id,text:'本次主移动取消'});}
  if(has(s,x,'lackey')&&x.id!==r.id&&n===6)responses.push(...effect(s,x,'六点跟随',{type:'move',id:x.id,n:2}));
  if(has(s,x,'skipper')&&n===1&&!(base(s,x)==='copycat'&&live(s).some(y=>y.id!==x.id&&base(s,y)==='skipper'))){s.nextId=x.id;responses.push(...modifier(s,x,x,'抢先行动','下一个回合由这位选手行动'));}
 }
 push(s,...responses,{type:'rollChoice',id:r.id,n});
}
function rollChoice(s,r,n){
 if(s.rollCancelled){log(s,'蠕虫取消此次主移动');return;}
 if(has(s,r,'sisyphus')&&n===6){point(s,r,-1);power(s,r,'巨石滚落',{type:'warp',id:r.id,to:0});return;}
 if(has(s,r,'alchemist')&&n<=2){choice(s,r.owner,'炼金术士：转化骰点？',[opt('four','改走4格',{type:'announce',id:r.id,label:'炼金转化',detail:'本次改走 4 格'},{type:'mainMove',id:r.id,n:4}),opt('keep',`保留${n}格`,{type:'mainMove',id:r.id,n})]);return;}
 if(has(s,r,'rocket')){choice(s,r.owner,'火箭科学家：翻倍冲刺？',[opt('double',`翻倍为${n*2}格，然后绊倒`,{type:'rocketLaunch',id:r.id,n}),opt('keep',`正常${n}格`,{type:'mainMove',id:r.id,n})]);return;}
 push(s,{type:'mainMove',id:r.id,n});
}
function mainMove(s,r,t){
 let n=t.n,sticky=false;const mods=[],modifiers=[];
 for(const x of ordered(s)){
  const a=ability(s,x);
  if(a==='gunk'&&x.id!==r.id){
   const before=n;n--;sticky=true;
   mods.push(...modifier(s,x,r,'黏液减速',`${before} − 1 = ${n} 格`));
   const cue=s.skillEvents?.at(-1);
   if(cue){cue.formula=`${before} − 1 = ${n} 格`;modifiers.push(cue.serial);}
  }
  if(a==='coach'&&x.pos===r.pos){n++;mods.push(...modifier(s,x,r,'教练助跑','本次移动 +1 格'));}
  if(x.id===r.id&&a==='hare'){n+=2;mods.push(...modifier(s,x,r,'野兔加速','本次移动 +2 格'));}
  if(x.id===r.id&&a==='blimp'){n+=s.blimpBonus;mods.push(...modifier(s,x,r,s.blimpBonus>0?'顺风助推':'逆风减速',`本次移动 ${s.blimpBonus>=0?'+':''}${s.blimpBonus} 格`));}
  if(x.id===r.id&&a==='party'){const k=live(s).filter(z=>z.id!==r.id&&z.pos===r.pos).length;n+=k;if(k)mods.push(...modifier(s,x,r,'派对助跑',`本次移动 +${k} 格`));}
 }
 const style=t.trip?'rocket':t.cue?.label==='固定五格'?'stride':has(s,r,'blimp')?'blimp':null;
 const movement={leap:has(s,r,'leaptoad'),exact:live(s).some(x=>x.id!==r.id&&has(s,x,'stickler'))};
 push(s,...mods,{type:'move',id:r.id,n,sticky,style,wind:s.blimpBonus,cue:t.cue,modifiers,movement},...(t.trip?[{type:'trip',id:r.id,ability:'rocket',cue:t.cue}]:[]));
}
function destination(s,r,n,occupied,movement){
 const from=r.pos,direction=Math.sign(n);let to=from,skips=0;
 const leap=movement?.leap??has(s,r,'leaptoad');
 if(leap)for(let i=0;i<Math.abs(n);i++){to+=direction;while(to>0&&to<track(s).finish&&occupied.has(to)){to+=direction;skips++;}if(to<0){to=0;break;}}
 else to=Math.max(0,from+n);
 const blocked=to>track(s).finish&&(movement?.exact??live(s).some(x=>x.id!==r.id&&has(s,x,'stickler')));
 return{to:Math.min(track(s).finish,to),skips,blocked};
}
function move(s,r,t){
 const alive=live(s);if(!t.n){recordImpact(s,t,r,'停在原格');return;}
 if(!t.followChecked){
  const fish=ordered(s).find(x=>x.id!==r.id&&!t.asked?.includes(x.id)&&x.pos===r.pos&&has(s,x,'suckerfish'));
  if(fish){t.asked=[...(t.asked??[]),fish.id];choice(s,fish.owner,`吸盘鱼：跟随${BY_ID[r.role].name}移动？`,[opt('yes','跟随',{...t,riders:[...(t.riders??[]),fish.id]}),opt('no','留在原地',t)]);return;}
 }
 const from=r.pos,occupied=new Set(alive.filter(x=>x.id!==r.id).map(x=>x.pos));
 const {to,skips,blocked}=destination(s,r,t.n,occupied,t.movement);
 if(blocked){recordImpact(s,t,r,'超过终点，移动取消');log(s,'较真怪：超过终点，整段移动取消');const guard=live(s).find(x=>x!==r&&has(s,x,'stickler'));if(guard)boardNotice(s,guard,'阻止超越终点',[{id:r.id,text:'本次移动取消'}]);return;}
 const group=[r,...(t.riders??[]).map(id=>racer(s,id)).filter(x=>x&&!x.place&&!x.out)];
 const before=alive.map(x=>({id:x.id,pos:x.pos}));
 for(const x of group){x.pos=to;recordImpact(s,t,x,to===from?'停在原格':`${from} → ${to} 格`);emitMotion(s,{kind:'move',id:x.id,from,to,...(t.sticky?{sticky:true}:{}),...(x===r&&t.style?{style:t.style,wind:t.wind}:{})},t);}
 log(s,`${BY_ID[r.role].name} ${from} → ${to}`);
 const follow=group.map(x=>({type:'land',id:x.id,from,expected:to,before,group:group.map(z=>z.id),moving:true}));
 for(const x of group.slice(1))follow.push({type:'announce',id:x.id,label:'搭便车'});
 if(skips)for(let i=0;i<skips;i++)follow.push({type:'announce',id:r.id,label:'跳过占用格'});
 push(s,...follow);
}
function warp(s,r,to,group=[],task){const from=r.pos;r.pos=to;recordImpact(s,task,r,`传送 ${from} → ${to} 格`);emitMotion(s,{kind:'warp',id:r.id,from,to},task);log(s,`${BY_ID[r.role].name} 传送到${to}格`);push(s,{type:'land',id:r.id,from,expected:to,group,moving:false});}
function land(s,r,t){
 if(t.expected!==undefined&&r.pos!==t.expected)return;
 if(r.pos>=track(s).finish){finish(s,r);return;}
 const at=r.pos,here=track(s),tasks=[];
 if(here.stars.includes(at))tasks.push({type:'point',id:r.id,n:1,star:true});
 if(here.trip.includes(at))tasks.push({type:'trip',id:r.id});
 if(here.arrows[at])tasks.push({type:'move',id:r.id,n:here.arrows[at],style:'course-arrow'});
 tasks.push({...t,type:'landingPowers',at});
 push(s,...tasks);
}
function landingPowers(s,r,t){
 const tasks=[],a=ability(s,r);
 const others=live(s).filter(x=>x.id!==r.id),group=t.group??[r.id];
 const allShared=r.pos===t.at?others.filter(x=>x.pos===t.at):[];
 const shared=allShared.filter(x=>!group.includes(x.id));
 const passed=t.moving?others.filter(x=>{const p=t.before?.find(z=>z.id===x.id)?.pos??x.pos;return(t.from<p&&t.at>p)||(t.from>p&&t.at<p);}):[];
 const groupEffect=(targets,source,type,task)=>{
  const batch=targets.length>1?`${s.serial}:${r.id}:${source.id}:${type}`:undefined;
  for(const target of targets)tasks.push({...task(target),batch});
 };
 for(const x of ordered(s)){
  if(x.out||x.place)continue;const b=ability(s,x);
  if(b==='banana'&&passed.some(y=>y.id===x.id))tasks.push({type:'triggerTrip',id:x.id,target:r.id});
  if(x.id===r.id&&b==='centaur')groupEffect(passed,x,b,y=>({type:'powerMove',id:y.id,n:-2,source:r.id,label:'半人马踢退',contactAt:t.before?.find(z=>z.id===y.id)?.pos??y.pos}));
  if(b==='hugebaby'&&r.pos!==0&&((x.id===r.id&&allShared.length)||(x.id!==r.id&&allShared.some(y=>y.id===x.id)))){
   const bumped=(x.id===r.id?allShared:[r]).filter(y=>!(base(s,x)==='copycat'&&base(s,y)==='hugebaby'));
   groupEffect(bumped,x,b,y=>({type:'bump',id:y.id,source:x.id,to:Math.max(0,x.pos-1)}));
  }
  if(b==='baba'){
   if(x.id===r.id)groupEffect(shared,x,b,y=>({type:'triggerTrip',id:x.id,target:y.id}));
   else if(shared.some(y=>y.id===x.id))tasks.push({type:'triggerTrip',id:x.id,target:r.id});
  }
  if(b==='mouth'&&x.id===r.id&&shared.length===1&&live(s).filter(z=>z.pos===r.pos).length===2)tasks.push({type:'eat',id:r.id,target:shared[0].id});
  if(b==='duelist'){
   const rivals=x.id===r.id?shared:shared.some(y=>y.id===x.id)?[r]:[];
   for(const y of rivals)tasks.push({type:'duelAsk',id:x.id,target:y.id,at:r.pos});
  }
  if(b==='romantic'&&shared.length===1&&live(s).filter(z=>z.pos===r.pos).length===2)tasks.push({type:'powerMove',id:x.id,n:2,label:'浪漫同格'});
 }
 push(s,...tasks);
}
function endTurn(s,r){
 const tasks=[];
 if(Math.abs(r.pos-s.turnStart)<=1)for(const x of ordered(s))if(has(s,x,'heckler'))tasks.push({type:'powerMove',id:x.id,n:2,label:'起哄追赶'});
 push(s,...tasks,{type:'next'});
}
function next(s){
 remaining(s);if(s.phase!=='race')return;
 let r=s.nextId?racer(s,s.nextId):s.extra?racer(s,s.extra):null;
 if(!r||r.out||r.place){for(let i=1;i<=s.runners.length;i++){const x=s.runners[(s.turn+i)%s.runners.length];if(!x.out&&!x.place){r=x;break;}}}
 push(s,{type:'begin',id:r.id});
}
function prepareRace(s){
 s.phase='select';s.selections={};s.queue=[];s.pending=null;s.runners=[];s.results=[];s.roll=null;
 log(s,`第${s.race+1}场：${track(s).name} · 冠军${PRIZES[s.race][0]}分 / 亚军${PRIZES[s.race][1]}分`);
}
function launchRace(s){
 const order=rotation(s,s.nextStarter);
 s.phase='race';s.raceBefore=s.players.map(p=>p.score);s.outCount=0;s.turnCount=0;
 s.runners=order.flatMap(owner=>s.selections[owner].map(role=>({id:role,role,owner,pos:0,place:0,out:0,tripped:false,started:false})));
 s.turn=0;s.queue=s.runners.map(x=>({type:'prerace',id:x.id}));s.queue.push({type:'begin',id:s.runners[0].id});s.selections={};drain(s);
}
function prerace(s,r,t){
 if(t.stage==='after')return;
 const a=base(s,r);
 if(a==='sisyphus'){point(s,r,4);boardNotice(s,r,'赛前加分',[{id:r.id,text:'+4 分'}]);return;}
 if(a==='egg'){
  const choices=s.deck.splice(0,3);if(!choices.length)return;
  choice(s,r.owner,'鸡蛋：选择本场获得的能力',choices.map(id=>opt(id,BY_ID[id].name,{type:'copyPower',id:r.id,role:id})));return;
 }
 if(a==='twin'&&s.winners.length)choice(s,r.owner,'双胞胎：选择此前冠军的能力',[...s.winners.map((x,i)=>opt(i,BY_ID[x.role].name,{type:'copyPower',id:r.id,role:x.power,form:championForm(x)})),opt('none','不复制')]);
}
function run(s,t){
 const r=racer(s,t.id);
 if(t.id&&(!r||((r.out||r.place)&&!['end','set','point'].includes(t.type))))return;
 switch(t.type){
  case 'begin':startTurn(s,r);break;
  case 'startPower':startPower(s,r,t);break;
  case 'main':main(s,r);break;
  case 'set':r[t.key]=t.value;if(t.key==='copyTarget')boardNotice(s,r,'复制领先选手',[{id:t.value,text:'本次能力来源'}]);break;
  case 'guess':s.guess=t.n;boardNotice(s,r,'预测骰点',[{id:r.id,text:'猜 '+t.n+' 点'}]);break;
  case 'announce':{
   const target=racer(s,t.target)??r;
   push(s,...modifier(s,r,target,t.label,t.detail??'发动该能力'));break;
  }
  case 'roll':rolled(s,r);break;
  case 'askRoll':choice(s,r.owner,'轮到你掷骰',[opt('roll','掷骰',{type:'roll',id:r.id})]);break;
  case 'reroll':{
   if(t.mode==='magic')s.rerolls++;else s.marketUsed=true;
   const src=racer(s,t.source),tasks=modifier(s,src,r,'重掷骰子','丢弃上一次骰点，重新掷骰');
   if(t.mode==='market'&&src.id!==r.id)tasks.unshift({type:'move',id:src.id,n:1});
   push(s,...tasks,{type:'roll',id:r.id});break;
  }
  case 'finalRoll':finalRoll(s,r,t.n);break;
  case 'rollChoice':rollChoice(s,r,t.n);break;
  case 'fixed':power(s,r,'固定五格',{type:'mainMove',id:r.id,n:5});break;
  case 'rocketLaunch':{
   const reactions=effect(s,r,'火箭推进');
   const cue=s.skillEvents?.at(-1);
   if(cue)cue.formula=`${t.n} × 2 = ${t.n*2} 格`;
   push(s,...reactions,{type:'mainMove',id:r.id,n:t.n*2,trip:true,cue});
   break;
  }
  case 'mainMove':mainMove(s,r,t);break;
  case 'move':move(s,r,t);break;
  case 'land':land(s,r,t);break;
  case 'landingPowers':landingPowers(s,r,t);break;
  case 'warp':warp(s,r,t.to,t.group,t);break;
  case 'powerWarp':power(s,r,'传送',{type:'warp',id:t.target,to:t.to});break;
  case 'powerMove':{const src=racer(s,t.source??r.id);power(s,src,t.label,{type:'move',id:r.id,n:t.n,batch:t.batch,contactAt:t.contactAt,style:t.label==='半人马踢退'?'kick':null});break;}
  case 'trip':r.tripped=true;recordImpact(s,t,r,'绊倒，下次行动跳过掷骰');log(s,`${BY_ID[r.role].name} 绊倒`);emitSkill(s,{kind:'slip',id:r.id,owner:r.owner,at:r.pos,ability:t.cue?.ability??t.ability,skillSerial:t.cue?.serial,batch:t.cue?.batch,...(t.slipAt!=null&&{slipAt:t.slipAt,source:t.cue?.id}),label:'绊倒 · 下次跳过掷骰'});break;
  case 'triggerTrip':power(s,r,'绊倒',{type:'trip',id:t.target,batch:t.batch,...(ability(s,r)==='banana'&&{slipAt:r.pos})});break;
  case 'point':point(s,r,t.n);recordImpact(s,t,r,`${t.n>0?'+':''}${t.n} 分`);if(t.star)emitSkill(s,{kind:'star',id:r.id,owner:r.owner,at:r.pos,label:'踩中星格 · +1 分'});break;
  case 'bump':{
   if(r.pos!==racer(s,t.source)?.pos||r.pos===0)break;
   const from=r.pos;r.pos=t.to;
   const before=s.skillEvents?.length;
   const reactions=modifier(s,racer(s,t.source),r,'巨大婴儿挤开',`被挤退 ${from} → ${t.to} 格`,t.batch);
   push(s,...reactions,{type:'land',id:r.id,from,expected:t.to,group:[r.id],moving:false});
   const cue=s.skillEvents?.[before];
   emitMotion(s,{kind:'bump',id:r.id,from,to:t.to},{cue});break;
  }
  case 'eat':{
   const x=racer(s,t.target);if(!x||x.out||x.place||x.pos!==r.pos||live(s).filter(z=>z.pos===r.pos).length!==2)break;
   emitSkill(s,{kind:'swallow',id:r.id,target:x.id,at:r.pos});
   x.out=++s.outCount;push(s,...modifier(s,r,x,'吞噬','被吞噬，本场淘汰'));remaining(s);break;
  }
  case 'duelAsk':{
   const x=racer(s,t.target);if(!x||x.out||x.place||x.pos!==r.pos)break;
   const key=[r.id,x.id].sort().join(':')+':'+r.pos+':'+s.runners.map(z=>[z.pos,z.out,z.place].join(',')).join(';');
   if(s.duels.includes(key))break;s.duels.push(key);
   choice(s,r.owner,'决斗家：发起挑战？',[opt('yes','发起决斗',{type:'duel',id:r.id,opponent:x.id}),opt('no','不决斗')],{challenger:r.id,opponent:x.id,firstRoll:null});break;
  }
  case 'duel':{
   const opponent=racer(s,t.opponent??t.target);
   if(!opponent||opponent.out||opponent.place||opponent.pos!==r.pos)break;
   boardNotice(s,r,'发起决斗',[{id:opponent.id,text:'应战 · 双方各掷一次'}]);
   askDuelRoll(s,{id:s.serial,at:r.pos,challenger:r.id,opponent:opponent.id,firstRoll:null});break;
  }
  case 'duelRoll':{
   const {challenger,opponent,firstRoll}=t.duel;
   const aRunner=racer(s,challenger),bRunner=racer(s,opponent),value=die(s);
   const match={...t.duel,at:t.duel.at??aRunner.pos};
   s.timeline?.push({kind:'dice',value,id:r.id,duel:true,match});
   if(firstRoll===null){askDuelRoll(s,{...match,firstRoll:value});break;}
   const a=firstRoll,b=value,winner=a>=b?aRunner:bRunner;
   log(s,`决斗 ${a} : ${b}`);
   const tasks=effect(s,aRunner,'决斗',{type:'move',id:winner.id,n:2}),cue=s.skillEvents?.at(-1);
   if(cue)cue.duel={...match,secondRoll:b,winner:winner.id,loser:winner===aRunner?opponent:challenger};
   cue?.impacts.push({id:challenger,text:`掷出 ${a} 点${winner===aRunner?'，赢得决斗':''}`},{id:opponent,text:`掷出 ${b} 点${winner===bRunner?'，赢得决斗':''}`});
   push(s,...tasks);break;
  }
  case 'cheer':{const low=Math.min(...live(s).map(x=>x.pos)),targets=ordered(s).filter(x=>!x.out&&!x.place&&x.pos===low);power(s,r,'加油',{type:'multiMove',moves:targets.map(x=>({id:x.id,n:2}))},{type:'move',id:r.id,n:1});break;}
  case 'pull':{
   const moves=ordered(s).filter(x=>!x.out&&!x.place&&x.id!==r.id&&x.pos!==r.pos).map(x=>({id:x.id,n:Math.sign(r.pos-x.pos)}));
   push(s,{type:'multiMove',moves,cue:t.cue});break;
  }
  case 'multiMove':{
   // All selected racers arrive together: no pair-on-arrival powers between them.
   const group=t.moves.map(x=>x.id),before=live(s).map(x=>({id:x.id,pos:x.pos})),lands=[];
   const plans=t.moves.map(m=>{const x=racer(s,m.id);if(!x||x.out||x.place)return null;return{x,from:x.pos,...destination(s,x,m.n,new Set(before.filter(y=>y.id!==x.id).map(y=>y.pos)))};}).filter(Boolean);
   for(const plan of plans){const {x,from,to,blocked,skips}=plan;if(blocked){recordImpact(s,t,x,'超过终点，移动取消');continue;}x.pos=to;recordImpact(s,t,x,to===from?'停在原格':`${from} → ${to} 格`);emitMotion(s,{kind:'move',id:x.id,from,to,together:t.cue?.serial},t);lands.push({type:'land',id:x.id,from,expected:to,before,group,moving:true});for(let i=0;i<skips;i++)lands.push({type:'announce',id:x.id,label:'跳过占用格'});}
   push(s,...lands);break;
  }
  case 'swap':{
   const x=racer(s,t.target),from=r.pos,to=x.pos;
   const extra=modifier(s,r,r,'同时换位',`${from} → ${to} 格`);s.skillEvents?.at(-1)?.impacts.push({id:x.id,text:`${to} → ${from} 格`});
   const visual={cue:s.skillEvents?.at(-1)};
   r.pos=to;x.pos=from;emitMotion(s,{kind:'warp',id:r.id,from,to},visual);emitMotion(s,{kind:'warp',id:x.id,from:to,to:from},visual);
   push(s,...extra,{type:'land',id:r.id,from,expected:to,group:[r.id,x.id],moving:false},{type:'land',id:x.id,from:to,expected:from,group:[r.id,x.id],moving:false});break;
  }
  case 'prerace':prerace(s,r,t);break;
  case 'copyPower':r.copied=t.role;if(t.form)r.copyForm=t.form;log(s,`${BY_ID[r.role].name} 获得${BY_ID[t.role].name}的能力`);emitSkill(s,{kind:'skill',id:r.id,owner:r.owner,role:r.role,ability:r.role,at:r.pos,label:'复刻',impacts:[{id:r.id,text:`获得${BY_ID[t.role].name}的能力`}]});push(s,{type:'prerace',id:r.id});break;
  case 'end':endTurn(s,r);break;
  case 'next':next(s);break;
 }
}
export function drain(s){
 let visited=new Set(s.chainSeen??[]);let steps=0;
 while(s.phase==='race'&&s.queue.length&&!s.pending){
  if(++steps>3000)throw Object.assign(Error('能力结算超过安全边界；原状态保留'),{diagnostic:{log:s.log.slice(-8),queue:s.queue.slice(0,5),runners:s.runners}});
  const t=s.queue.shift();
  // A repeated identical action and complete board state is an actual cycle.
  const {cue,batch,style,wind,star,contactAt,modifiers,ability:visualAbility,...ruleTask}=t;
  const key=JSON.stringify([ruleTask,s.turn,s.runners.map(r=>[r.id,r.pos,r.tripped,r.place,r.out,r.copied,r.copyTarget]),s.random,s.nextId,s.extra]);
  if(visited.has(key)){log(s,'重复能力循环已结算一轮，停止该次重复');if(['next','begin'].includes(t.type))endRace(s);continue;}visited.add(key);
  if(t.type==='begin'&&tieChoice(s,t))continue;
  run(s,t);if(t.type==='begin')visited=new Set();s.chainSeen=[...visited];
 }
 return s;
}
export function newGame(names,seed=Date.now()){
 check(names.length>=2&&names.length<=6,'请选择2至6队');
 const s={edition:EDITION,random:(seed>>>0)||1,phase:'draft',race:0,players:names.map((name,id)=>({id,name,score:0,hand:[],used:[]})),deck:[],draftPool:[],draftWave:0,draftIndex:0,draftOrder:[],starter:0,nextStarter:0,runners:[],queue:[],pending:null,log:[],serial:0,events:[],selections:{},winners:[],history:[],results:[],duels:[]};
 s.deck=shuffle(s,ids());s.starter=random(s,names.length);s.nextStarter=random(s,names.length);s.seatOrder=shuffle({random:((s.random^0x2c42b5ed)>>>0)||1},names.map((_,i)=>i));startDraft(s);return s;
}
function rotation(s,starter,offset=0){
 const seats=s.seatOrder??s.players.map(p=>p.id);
 const start=(seats.indexOf(starter)+offset)%seats.length;
 return [...seats.slice(start),...seats.slice(0,start)];
}
export function raceSeatOrder(s){
 // During the heat the engine's roster is the authoritative physical order.
 if(['race','raceResult','finished'].includes(s.phase)&&s.runners.length)return [...new Set(s.runners.map(r=>r.owner))];
 return rotation(s,s.nextStarter);
}
function startDraft(s){
 const n=s.players.length,k=n===2?4:2,order=rotation(s,s.starter,s.draftWave);
 s.draftOrder=[];for(let i=0;i<k/2;i++)s.draftOrder.push(...order,...[...order].reverse());
 s.draftPool=s.deck.splice(0,n*k);s.draftIndex=0;
}
export function actors(s){if(s.phase==='draft')return [s.draftOrder[s.draftIndex]];if(s.phase==='select')return s.players.filter(p=>!s.selections[p.id]).map(p=>p.id);if(s.pending)return [s.pending.owner];if(s.phase==='raceResult')return [s.nextStarter];return [];}
const targetId=task=>task?.target??task?.opponent??(task?.key==='copyTarget'||task?.key==='prediction'?task.value:task?.riders?.length?task.id:null);
function recommendedInteraction(s,options){
 const candidates=options.flatMap(option=>{
  const task=option.tasks.find(task=>targetId(task)!=null);
  const source=task&&racer(s,task.id),target=task&&racer(s,targetId(task));
  return source&&target&&!target.out&&!target.place?[{id:option.id,source,target,task}]:[];
 });
 const first=candidates[0];
 if(!first)return null;
 if(['powerWarp','swap'].includes(first.task.type)){
  const other=candidates.filter(({source,target})=>target.id!==source.id);
  if(!other.length&&first.task.type==='powerWarp')return candidates.reduce((best,current)=>current.task.to>best.task.to?current:best).id;
  const rivals=other.filter(({source,target})=>target.owner!==source.owner);
  return (rivals.length?rivals:other).reduce((best,current)=>!best||current.target.pos>best.target.pos?current:best,null)?.id??null;
 }
 if(first.task.key==='copyTarget'){
  const copyable=candidates.filter(({source,target})=>{
   const power=ability(s,target,[source.id]);
   return power!=null&&!['egg','twin'].includes(power);
  });
  return (copyable.find(({source,target})=>source.copyTarget===target.id)??copyable[0]??first).id;
 }
 if(first.task.key==='prediction'){
  return candidates.reduce((best,current)=>current.target.pos>best.target.pos?current:best).id;
 }
 if(first.task.type==='duel')return first.id;
 if(first.task.riders?.length)return first.id;
 return null;
}
export function commands(s,owner){
 if(!actors(s).includes(owner))return [];
 if(s.phase==='draft')return s.draftPool.map(id=>({id,label:BY_ID[id].name,role:id}));
 if(s.phase==='select')return s.players[owner].hand.filter(id=>!s.players[owner].used.includes(id)).map(id=>({id,label:BY_ID[id].name,role:id}));
 if(s.pending){
  const options=s.pending.options,recommended=recommendedInteraction(s,options);
  return options.map(({tasks,...option})=>{
   const pick=tasks.find(task=>task.type==='copyPower'||targetId(task)!=null);
   const target=pick&&racer(s,targetId(pick));
   const interaction=target&&(target.id!==pick.id||pick.key==='prediction'||pick.riders?.length);
   const role=pick?.form??pick?.role;
   const info=role?{role,skill:pick.role}:interaction?runnerCard(s,target):{};
   return {...option,...info,...(interaction&&{targetOwner:target.owner}),...(option.id===recommended&&{recommended:true})};
  });
 }
 if(s.phase==='raceResult')return [{id:'next',label:'准备下一场'}];return [];
}
export function act(state,owner,input){
 const s=structuredClone(state);s.events=[];s.skillEvents=[];s.timeline=[];s.lastRaceAction=null;
 check(actors(s).includes(owner),'当前没有轮到你的选择');
 if(s.phase==='draft'){
  check(s.draftPool.includes(input.id),'该选手已被选走');s.players[owner].hand.push(input.id);s.draftPool=s.draftPool.filter(x=>x!==input.id);s.draftIndex++;
  log(s,`${s.players[owner].name} 招募${BY_ID[input.id].name}`);
  if(!s.draftPool.length){s.draftWave++;if(s.draftWave<2)startDraft(s);else prepareRace(s);}
 }else if(s.phase==='select'){
  const selected=input.roles??[input.id],need=s.players.length===2?2:1,p=s.players[owner];
  check(Array.isArray(selected)&&selected.length===need&&new Set(selected).size===need&&selected.every(id=>p.hand.includes(id)&&!p.used.includes(id)),'请选择本场未使用的不同选手');
  s.selections[owner]=selected;
  if(Object.keys(s.selections).length===s.players.length){for(const p of s.players)p.used.push(...s.selections[p.id]);launchRace(s);}
 }else if(s.phase==='raceResult'){check(input.id==='next','请选择下一场');s.race++;s.duels=[];prepareRace(s);
 }else{
  check(input.pendingId===s.pending.id,'技能选择已更新');const option=s.pending.options.find(o=>o.id===String(input.id));check(option,'技能选项无效');
  const rolls=rollsDice(option);
  const skipped=['no','none','keep'].includes(option.id);
  s.lastRaceAction={id:s.pending.id,owner,kind:rolls?'roll':skipped?'skip':option.id==='accept'?'move':'skill'};
  s.pending=null;push(s,...option.tasks);drain(s);
 }
 return s;
}
export function publicGame(s,owner){
 const out=structuredClone(s);delete out.random;delete out.deck;delete out.queue;delete out.chainSeen;
 const available=commands(s,owner);
 out.pending=s.pending?{id:s.pending.id,owner:s.pending.owner,title:s.pending.title,rollStep:pureRoll(s.pending.options),...(s.pending.duel&&{duel:s.pending.duel}),options:s.pending.owner===owner?available:[]}:null;
 out.selections=Object.fromEntries(Object.entries(s.selections).map(([key,value])=>[key,Number(key)===owner?value:true]));
 for(const runner of out.runners??[])if(runner.owner!==owner)delete runner.prediction;
 out.activeOwners=actors(s);out.commands=available;
 return out;
}
export function automatic(s,owner,{timedOut=false}={}){
 const list=commands(s,owner);if(s.phase==='select')return{roles:list.slice(0,s.players.length===2?2:1).map(x=>x.id)};
 const recommended=timedOut&&(list.find(option=>option.recommended)??list.find(option=>['yes','four','five','double','magic','market'].includes(option.id)||option.role));
 if(recommended)return {id:recommended.id,pendingId:s.pending?.id};
 if(list.some(x=>x.id==='no')&&!list.some(x=>x.id==='yes'))return{id:'no',pendingId:s.pending?.id};
 let item=list.find(x=>x.id==='accept');
 if(item&&s.roll<=2)item=list.find(x=>['magic','market'].includes(x.id))??item;
 if(!item)item=list.find(x=>x.id==='roll')??list.find(x=>x.id==='five')??list.find(x=>x.id==='four')??list.find(x=>x.id==='double')??list.find(x=>x.id==='yes')??list[0];
 return{id:item?.id,pendingId:s.pending?.id};
}
