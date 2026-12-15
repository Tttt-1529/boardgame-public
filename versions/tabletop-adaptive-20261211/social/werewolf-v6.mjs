import{roleList,ROLE_NAMES,isWolf,req,shuffle,speechOrder,WOLF_BOARDS}from'./config-v6.mjs';
const p=(g,id)=>{const x=g.players.find(p=>p.id===id);req(x,'席位不存在');return x;},alive=g=>g.players.filter(p=>p.alive),log=(g,text)=>{g.log.push({text,at:Date.now()});g.log=g.log.slice(-100);},duration=(g,key)=>g.settings[key]*1000;
function phase(g,name,now,key='nightSeconds'){
 g.phase=name;
 g.deadline=name.startsWith('night-')&&g.nightSchedule?g.nightSchedule[g.nightStep].until:now+duration(g,key);
 g.eventSeq++;
}
export const WITCH_NIGHT_MS={heal:15000,poison:25000};
const NIGHT_ACTION_MS={'night-seer':15000,'night-pureseer':15000,'night-wolfwitch':15000,'night-gargoyle':15000,
 'night-wolves':30000,'night-witch':WITCH_NIGHT_MS.heal+WITCH_NIGHT_MS.poison,'night-hunter':5000,'night-guard':7000};
const firstNightOnly=new Set(['night-robber','night-cupid']);
function scheduleNight(plan,now){
 return plan.map((phase,i)=>{
  const starts=now,darkUntil=starts+(i===0?1000:0);
  if(phase==='night-dawn')return {phase,starts,darkUntil,opens:starts,closes:starts,until:starts+1000};
  const opens=darkUntil+1000,closes=opens+(NIGHT_ACTION_MS[phase]??10000);
  now=closes+1000;
  return {phase,starts,darkUntil,opens,closes,until:now};
 });
}
export function resumeNightSchedule(g){
 if(g.kind!=='werewolf'||!g.phase.startsWith('night-'))return;
 const slot=g.nightSchedule?.[g.nightStep];
 if(!slot||!Number.isFinite(g.deadline))return;
 const offset=g.deadline-slot.until;
 if(!offset)return;
 for(const cue of g.nightSchedule.slice(g.nightStep)){
  for(const key of ['starts','darkUntil','opens','closes','until'])if(Number.isFinite(cue[key]))cue[key]+=offset;
 }
 if(g.phase==='night-witch'&&g.witchWindow)g.witchWindow.at+=offset;
}
export function publicNightCue(g,now){
 const cue=g.phase.startsWith('night-')?g.nightSchedule?.[g.nightStep]:null;
 if(!cue)return null;
 const step=cue.phase==='night-dawn'?'dawn':now<cue.opens?(now<(cue.darkUntil??cue.starts+900)&&g.nightStep===0?'dark':'open'):now>=cue.closes?'close':'act';
 const role=cue.phase==='night-wolves'?'狼人':cue.phase==='night-gift'?'幸运儿':ROLE_NAMES[cue.phase.slice(6)]??'夜间角色';
 return {step,darkUntil:cue.darkUntil??cue.starts+900,opens:cue.opens,closes:cue.closes,role,ends:g.nightSchedule.at(-1).until};
}
export function hunterNightStatus(g,id){
 const hunter=g.players.find(p=>p.id===id&&p.role==='hunter'&&p.alive);
 if(g.phase!=='night-hunter'||!hunter)return null;
 const deaths=nightDeaths(g),lover=g.advanced.lovers?.includes(id)?g.advanced.lovers.find(other=>other!==id):null;
 const cause=deaths[id]??(lover&&deaths[lover]?'heartbreak':null);
 return !winnerFor(g,survivorsAfter(g,deaths))&&!blocked(g,hunter)&&!['poison','explode','white-explode','dream','heartbreak','beauty'].includes(cause);
}
export const wolfCanSelectNight=(g,now)=>{const cue=publicNightCue(g,now);return !cue||cue.step==='act';};

export function createWolf(seats,variant,settings,now){let roles=shuffle(roleList('werewolf',seats.length,variant,settings.roles)),spares=[];if(variant==='cupid12'){const deck=shuffle(WOLF_BOARDS.cupid12.roles.filter(r=>r!=='robber'));spares=deck.splice(0,2);roles=shuffle(['robber',...deck]);}const draw=speechOrder(seats,now+settings.drawOffset);return{rulesVersion:6,advancedRules:'netease-reference-v6',spares,roleDeck:variant==='cupid12'?[...WOLF_BOARDS.cupid12.roles]:[...roles],advanced:{},kind:'werewolf',variant,settings,phase:'reveal',deadline:null,eventSeq:1,players:seats.map((s,i)=>({id:s.id,name:s.name,role:roles[i],alive:true,knowledge:[]})),round:1,acks:[],winner:null,winners:[],createdAt:now,firstDraw:draw,log:[{text:'身份已秘密发放，请各自确认。',at:now}],potions:{heal:true,poison:true},night:{},nightStep:0,lastGuard:null,lastDeaths:[],votes:{},voteHistory:[],sheriff:null,badgeDestroyed:false,election:{done:!settings.sheriff,explosions:0,candidates:[],off:[],answers:{}},shotQueue:[],lastWords:[],revealed:{}};}
function survivorsAfter(g,deaths){
 const removed=new Set(Object.keys(deaths)),lovers=g.advanced.lovers??[];
 if(lovers.some(id=>removed.has(id)))for(const id of lovers)removed.add(id);
 return alive(g).filter(player=>!removed.has(player.id));
}
function winnerFor(g,survivors){
 const wolves=survivors.some(x=>isWolf(x.role));
 const edgeGone=!survivors.some(x=>x.role==='villager')||!survivors.some(x=>!isWolf(x.role)&&x.role!=='villager');
 if(edgeGone&&!wolves)return 'evil';
 const lovers=g.advanced.lovers??[],cupid=g.players.find(x=>x.role==='cupid');
 if(g.advanced.thirdParty&&lovers.length===2&&lovers.every(id=>survivors.some(x=>x.id===id))&&survivors.every(x=>lovers.includes(x.id)||x.id===cupid?.id))return 'lovers';
 return edgeGone?'evil':wolves?null:'good';
}
function win(g){
 const winner=winnerFor(g,alive(g));
 if(!winner)return false;
 const lovers=g.advanced.lovers??[],cupid=g.players.find(x=>x.role==='cupid'),third=g.advanced.thirdParty??false;
 g.phase='finished';g.deadline=null;g.winner=winner;
 g.hunter=null;g.shotQueue=[];g.lastWords=[];
 g.winners=g.players.filter(x=>winner==='lovers'?lovers.includes(x.id)||x.id===cupid?.id:(!third||!lovers.includes(x.id)&&x.id!==cupid?.id)&&((winner==='evil')===isWolf(x.role))).map(x=>x.id);
 log(g,winner==='lovers'?'第三方情侣达成胜利条件。':winner==='good'?'所有狼人出局，好人获胜。':'平民或神职已全部出局，狼人屠边获胜。');
 return true;
}
function night(g,now){g.night={wolves:{}};g.nightStep=0;g.shotQueue=[];g.nightPlan=nightPlan(g);g.nightSchedule=scheduleNight(g.nightPlan,now);phase(g,g.nightPlan[0],now);log(g,'第'+g.round+'夜，请闭眼。');}
function speech(g,ids,reason,after,now){const ordered=g.firstDraw.order.filter(id=>ids.includes(id));g.speech={order:ordered,index:0,reason,after};if(!ordered.length)return afterSpeech(g,after,now);phase(g,'speech',now,'speechSeconds');}
function afterSpeech(g,after,now){g.speech=null;if(after==='day-vote'||after==='election-vote'||after==='election-pk-vote'){g.votes={};phase(g,after==='election-pk-vote'?'election-vote':after,now,'voteSeconds');}else if(after==='election-withdraw'){g.election.withdraw={};phase(g,after,now,'voteSeconds');}else if(after==='after-deaths')continueDeaths(g,now);}
function day(g,now){if(g.sheriff&&p(g,g.sheriff).alive){phase(g,'choose-order',now,'voteSeconds');}else speech(g,alive(g).map(x=>x.id),'白天发言','day-vote',now);}
function afterDeaths(g,now){if(g.afterDeaths==='night'){g.round++;night(g,now);}else day(g,now);}
function markDeath(g,id,cause){const x=p(g,id);if(!x.alive)return;x.alive=false;x.cause=cause;if(['hunter','wolfking'].includes(x.role)&&!['poison','explode','white-explode','dream','heartbreak','beauty'].includes(cause)&&g.night.fear!==id&&!g.advanced.seal)g.shotQueue.push(id);const lovers=g.advanced.lovers??[];if(lovers.includes(id)){const other=lovers.find(v=>v!==id);if(other)markDeath(g,other,'heartbreak');}if(x.role==='wolfbeauty'&&['vote','shot'].includes(cause)&&g.advanced.charmed)markDeath(g,g.advanced.charmed,'beauty');}
function continueDeaths(g,now){if(win(g))return;if(g.shotQueue.length){g.hunter=g.shotQueue.shift();phase(g,'hunter',now,'voteSeconds');return;}g.hunter=null;if(g.sheriff&&!p(g,g.sheriff).alive){g.badgeOwner=g.sheriff;phase(g,'badge-transfer',now,'voteSeconds');return;}if(g.lastWords.length){g.lastWordId=g.lastWords.shift();phase(g,'last-words',now,'speechSeconds');return;}afterDeaths(g,now);}
function announce(g,now,next='day'){g.lastDeaths=[];for(const[id,cause]of Object.entries(g.pendingDeaths??{})){if(p(g,id).alive){markDeath(g,id,cause);g.lastDeaths.push(id);if(g.round===1)g.lastWords.push(id);}}g.pendingDeaths={};g.afterDeaths=next;log(g,g.lastDeaths.length?'天亮了，'+g.lastDeaths.map(id=>p(g,id).name).join('、')+'出局。':'天亮了，昨夜平安。');continueDeaths(g,now);}
function electDone(g,id,now){g.sheriff=id;g.election.done=true;if(id)log(g,p(g,id).name+'获得警徽。');else log(g,'本局没有警长。');announce(g,now);}
function closeSignup(g,now){g.election.candidates=g.players.filter(x=>g.election.answers[x.id]).map(x=>x.id);g.election.off=g.players.filter(x=>!g.election.answers[x.id]).map(x=>x.id);if(!g.election.candidates.length||!g.election.off.length)return electDone(g,null,now);if(g.election.candidates.length===1)return electDone(g,g.election.candidates[0],now);speech(g,g.election.candidates,'警长竞选','election-withdraw',now);}
export function recordSheriffWithdrawal(g,id){
 const retired=g.election.retired??(g.election.retired=[]);
 if(!retired.includes(id))retired.push(id);
}
function finishWithdraw(g,now){for(const id of g.election.candidates)if(g.election.withdraw[id])recordSheriffWithdrawal(g,id);g.election.candidates=g.election.candidates.filter(id=>p(g,id).alive&&!g.election.withdraw[id]);if(g.election.candidates.length<=1)return electDone(g,g.election.candidates[0]??null,now);g.votes={};phase(g,'election-vote',now,'voteSeconds');}
function voteEligible(g){if(g.phase==='election-vote'){
 const retired=new Set(g.election.retired??[]);
 const voters=g.election.pk?[...new Set([...g.election.off,...retired])]:g.election.off.filter(id=>!retired.has(id));
 return voters.filter(id=>p(g,id).alive&&!g.election.candidates.includes(id));
 }return alive(g).filter(x=>!x.noVote&&!(g.pk??[]).includes(x.id)).map(x=>x.id);}
function resolveVote(g,now){const election=g.phase==='election-vote',counts={};for(const[id,target]of Object.entries(g.votes))if(target)counts[target]=(counts[target]??0)+(!election&&g.sheriff===id?1.5:1);const max=Math.max(0,...Object.values(counts)),top=Object.keys(counts).filter(k=>counts[k]===max);g.voteHistory.push({round:g.round,kind:election?'警长投票':'放逐投票',votes:{...g.votes},counts});
 if(election){if(top.length>1&&!g.election.pk){g.election.pk=true;g.election.candidates=top;return speech(g,top,'警长平票PK','election-pk-vote',now);}return electDone(g,top.length===1?top[0]:null,now);}
 if(top.length>1&&!g.pk){g.pk=top;return speech(g,top,'平票PK','day-vote',now);}g.afterDeaths='night';g.pk=null;g.lastWords=[];if(top.length===1){const target=p(g,top[0]);g.advanced.lastExiled=target.id;if(target.role==='bloodmoon'&&alive(g).filter(x=>isWolf(x.role)).length===1){g.advanced.bloodDoom=target.id;g.revealed[target.id]='bloodmoon';log(g,'赤月使徒翻牌，将于次日天亮出局。');}else if(target.role==='idiot'&&!target.noVote){g.advanced.lastExiled=null;target.noVote=true;g.revealed[target.id]='idiot';if(g.sheriff===target.id){g.sheriff=null;g.badgeDestroyed=true;}log(g,target.name+'翻出白痴身份，免于放逐并失去投票权。');}else{markDeath(g,target.id,'vote');g.lastWords.push(target.id);log(g,target.name+'被放逐。');}}else log(g,'本轮无人被放逐。');continueDeaths(g,now);
}
function nightDeaths(g){
 const deaths={},victim=g.night.victim,guard=[g.night.guard,g.night.giftGuard].filter(Boolean),heal=g.night.heal,dream=g.night.dream;const immune=id=>id===dream||p(g,id).role==='darkknight';const hit=(id,cause)=>{if(id&&!immune(id))deaths[id]=cause;};
 if(victim&&((!guard.includes(victim)&&!heal)||(guard.includes(victim)&&heal)))hit(victim,'wolf');
 if(g.night.poison&&p(g,g.night.poison).role!=='demonhunter')hit(g.night.poison,'poison');
 for(const [id,cause]of Object.entries(g.night.extraDeaths??{}))hit(id,cause);
 if(dream&&dream===g.advanced.lastDream)deaths[dream]='dream';
 const dreamer=g.players.find(x=>x.role==='dreamer'&&x.alive);if(dreamer&&deaths[dreamer.id]&&dream)deaths[dream]='dream';
 if(g.advanced.merchantDoom)deaths[g.advanced.merchantDoom]='merchant';
 if(g.advanced.bloodDoom)deaths[g.advanced.bloodDoom]='blood-doom';
 return deaths;
}
function nightEnd(g,now){
 g.pendingDeaths=nightDeaths(g);g.lastGuard=g.night.guard??null;g.advanced.lastDream=g.night.dream??null;g.advanced.lastFear=g.night.fear??null;g.advanced.seal=false;
 const grave=g.players.find(x=>x.role==='gravekeeper'&&x.alive);if(grave&&g.advanced.lastExiled){const target=p(g,g.advanced.lastExiled);grave.knowledge.push({round:g.round,target:target.id,wolf:isWolf(target.role),kind:'grave'});}g.advanced.lastExiled=null;
 if(!g.election.done&&!winnerFor(g,survivorsAfter(g,g.pendingDeaths))){if(g.election.interrupted){g.election.interrupted=false;g.election.withdraw={};phase(g,'election-withdraw',now,'voteSeconds');}else{g.election.answers={};phase(g,'election-signup',now,'voteSeconds');}return;}announce(g,now);
}
function nextNightStep(g,now){const current=g.nightPlan[g.nightStep];if(current==='night-wolves'){const picks=new Set();if(!g.night.fear||!isWolf(p(g,g.night.fear).role))for(const[id,target]of Object.entries(g.night.wolves??{}))if(target&&canKnife(g,p(g,id)))picks.add(target);g.night.victim=picks.size===1?[...picks][0]:null;}if(g.round===1&&current==='night-robber'&&!g.night.robberDone){const robber=g.players.find(x=>x.role==='robber');if(robber)chooseSpare(g,robber,Math.max(0,g.spares.findIndex(isWolf)));}if(g.round===1&&current==='night-cupid'&&!g.advanced.lovers?.length){const c=g.players.find(x=>x.role==='cupid');if(c)couple(g,g.players.slice(0,2).map(x=>x.id));}if(current==='night-dreamer'&&!g.night.dream){const d=g.players.find(x=>x.role==='dreamer'&&x.alive);if(d&&!blocked(g,d))g.night.dream=alive(g).find(x=>x.id!==d.id)?.id;}g.nightStep++;if(g.nightStep>=g.nightPlan.length)return nightEnd(g,now);phase(g,g.nightPlan[g.nightStep],now);}
export function tickWolf(g,now){if(g.phase==='finished'||!g.deadline||now<g.deadline)return false;if(g.phase.startsWith('night-'))nextNightStep(g,now);else if(g.phase==='speech'){g.speech.index++;if(g.speech.index>=g.speech.order.length)afterSpeech(g,g.speech.after,now);else phase(g,'speech',now,'speechSeconds');}else if(g.phase==='election-signup')closeSignup(g,now);else if(g.phase==='election-withdraw')finishWithdraw(g,now);else if(g.phase==='election-vote'||g.phase==='day-vote'){for(const id of voteEligible(g))if(!Object.hasOwn(g.votes,id))g.votes[id]=null;resolveVote(g,now);}else if(g.phase==='choose-order')speech(g,alive(g).map(x=>x.id),'白天发言','day-vote',now);else if(g.phase==='hunter'||g.phase==='badge-transfer'||g.phase==='last-words')actWolf(g,g.phase==='hunter'?g.hunter:g.phase==='badge-transfer'?g.badgeOwner:g.lastWordId,{type:g.phase==='last-words'?'end-speech':'target',target:null},now);return true;}
export function actWolf(g,id,a,now){const me=p(g,id);req(g.phase!=='finished','本局已结束');if(advancedAction(g,me,a,now))return;if(a.type==='explode'){req(me.alive&&canExplode(g,me)&&(['election-withdraw','choose-order','election-signup'].includes(g.phase)||g.phase==='speech'),'只能在白天非投票环节自爆');if(me.role==='whitewolf'){req(a.target&&p(g,a.target).alive&&a.target!==id,'请选择带走的玩家');markDeath(g,a.target,'white-explode');}if(me.role==='bloodmoon')g.advanced.seal=true;markDeath(g,id,'explode');g.revealed[id]='wolf';g.lastWords=[];if(!g.election.done){g.election.explosions++;if(g.election.explosions>=2){g.election.done=true;g.badgeDestroyed=true;g.sheriff=null;}else{g.election.interrupted=true;if(!g.election.candidates.length){g.election.candidates=g.players.filter(x=>g.election.answers[x.id]&&x.alive).map(x=>x.id);g.election.off=g.players.filter(x=>!g.election.answers[x.id]&&x.alive).map(x=>x.id);}}}log(g,me.name+'自爆，白天结束。');announce(g,now,'night');return;}
 if(g.phase==='reveal'){req(a.type==='ack','请确认身份');if(!g.acks.includes(id))g.acks.push(id);if(g.acks.length===g.players.length)night(g,now);return;}
 if(g.phase.startsWith('night-')){req(me.alive&&!blocked(g,me),'本夜不能行动');if(g.phase==='night-guard'){req(me.role==='guard'&&a.type==='target','仅守卫行动');req(!Object.hasOwn(g.night,'guard'),'本夜已提交守护');req(a.target===null||p(g,a.target).alive&&a.target!==g.lastGuard,'不能连续守护同一人');g.night.guard=a.target;}
  else if(g.phase==='night-wolves'){req(canKnife(g,me)&&a.type==='target','仅狼人行动');req(a.target===null||p(g,a.target).alive,'请选择存活玩家或空刀');g.night.wolves[id]=g.night.wolves[id]===a.target?null:a.target;}
  else if(g.phase==='night-witch'){req(me.role==='witch'&&a.type==='potion'&&!g.night.witchDone,'仅女巫行动一次');req(!(a.heal&&a.poison),'同夜只能用一瓶药');if(a.heal){req(g.potions.heal&&g.night.victim&&g.night.victim!==id,'没有可用解药或不可自救');g.potions.heal=false;g.night.heal=true;}if(a.poison){req(g.potions.poison&&p(g,a.poison).alive&&a.poison!==id,'毒药目标无效');g.potions.poison=false;if(p(g,a.poison).role==='darkknight'){reflect(g,me.id);}else g.night.poison=a.poison;}g.night.witchDone=true;}
  else{req(g.phase==='night-seer'&&me.role==='seer'&&a.type==='target'&&!g.night.seerDone,'仅预言家查验一次');const target=p(g,a.target);req(target.alive&&target.id!==id,'请选择其他存活玩家');me.knowledge.push({round:g.round,target:target.id,wolf:isWolf(target.role)});if(target.role==='darkknight')reflect(g,me.id);g.night.seerDone=true;}return;
 }
 if(g.phase==='election-signup'){req(a.type==='signup'&&typeof a.yes==='boolean'&&!Object.hasOwn(g.election.answers,id),'请选择是否上警');g.election.answers[id]=a.yes;if(Object.keys(g.election.answers).length===g.players.length)closeSignup(g,now);return;}
 if(g.phase==='election-withdraw'){req(g.election.candidates.includes(id)&&a.type==='withdraw'&&typeof a.yes==='boolean','由警上玩家决定是否退水');g.election.withdraw[id]=a.yes;if(a.yes)recordSheriffWithdrawal(g,id);if(g.election.candidates.every(id=>Object.hasOwn(g.election.withdraw,id)))finishWithdraw(g,now);return;}
 if(g.phase==='speech'&&a.type==='withdraw-now'){
  req(!g.election.done&&g.speech.reason==='警长竞选'&&g.election.candidates.includes(id),'只有警上候选可以退水');
  recordSheriffWithdrawal(g,id);
  g.election.candidates=g.election.candidates.filter(candidate=>candidate!==id);
  const order=g.speech.order,index=order.indexOf(id);
  if(index<g.speech.index)return;
  order.splice(index,1);
  if(g.speech.index>=order.length)afterSpeech(g,g.speech.after,now);
  else if(index===g.speech.index)phase(g,'speech',now,'speechSeconds');
  return;
 }
 if(g.phase==='speech'){req(a.type==='end-speech'&&g.speech.order[g.speech.index]===id,'尚未轮到你发言');g.speech.index++;if(g.speech.index>=g.speech.order.length)afterSpeech(g,g.speech.after,now);else phase(g,'speech',now,'speechSeconds');return;}
 if(g.phase==='choose-order'){req(id===g.sheriff&&a.type==='direction'&&[1,-1].includes(a.direction),'由警长选择警左或警右');const start=g.players.findIndex(x=>x.id===id),ids=[];for(let i=1;i<=g.players.length;i++){const x=g.players[(start+i*a.direction+g.players.length)%g.players.length];if(x.alive)ids.push(x.id);}g.speech={order:ids,index:0,reason:'白天发言',after:'day-vote'};phase(g,'speech',now,'speechSeconds');return;}
 if(g.phase==='election-vote'||g.phase==='day-vote'){const eligible=voteEligible(g);req(eligible.includes(id)&&a.type==='target'&&!Object.hasOwn(g.votes,id),'当前没有投票权或已经投票');const targets=g.phase==='election-vote'?g.election.candidates:g.pk??alive(g).map(x=>x.id);req(a.target===null||targets.includes(a.target)&&a.target!==id,'投票目标无效');g.votes[id]=a.target;if(eligible.every(id=>Object.hasOwn(g.votes,id)))resolveVote(g,now);return;}
 if(g.phase==='hunter'){req(id===g.hunter&&a.type==='target','由技能持有人行动');if(win(g))return;if(a.target){req(p(g,a.target).alive,'目标已出局');markDeath(g,a.target,'shot');log(g,me.name+'开枪带走了'+p(g,a.target).name+'。');}continueDeaths(g,now);return;}
 if(g.phase==='badge-transfer'){req(id===g.badgeOwner&&a.type==='target','由警徽持有人移交');req(a.target===null||p(g,a.target).alive,'请选择存活玩家');g.sheriff=a.target;g.badgeOwner=null;if(!a.target)g.badgeDestroyed=true;log(g,a.target?p(g,a.target).name+'接过警徽。':'警徽被撕毁。');continueDeaths(g,now);return;}
 if(g.phase==='last-words'){req(id===g.lastWordId&&a.type==='end-speech','由遗言玩家发言');g.lastWordId=null;continueDeaths(g,now);return;}req(false,'当前不能操作');
}
export function wolfCanSpeak(g,id){const me=p(g,id);return g.phase==='finished'||g.phase==='speech'&&g.speech.order[g.speech.index]===id||g.phase==='last-words'&&g.lastWordId===id||g.phase==='night-wolves'&&me.alive&&canKnife(g,me);}
export function wolfView(g,id){const me=p(g,id),night=g.phase.startsWith('night-'),acting=(nightActor(g,me))&&me.alive&&!blocked(g,me),finished=g.phase==='finished';const out={rulesVersion:6,kind:g.kind,variant:g.variant,phase:night&&!acting?'night':g.phase,round:g.round,eventSeq:g.eventSeq,deadline:g.deadline,players:g.players.map(x=>({id:x.id,name:x.name,alive:x.alive,...(finished?{role:x.role}:g.revealed[x.id]?{role:g.revealed[x.id]}:{})})),myRole:me.role,myRoleName:ROLE_NAMES[me.role],knowledge:me.knowledge,confirmed:g.acks.includes(id),confirmedCount:g.acks.length,canSpeak:wolfCanSpeak(g,id),wolfChat:g.phase==='night-wolves'&&me.alive&&canKnife(g,me),log:g.log,winner:g.winner,winners:g.winners,lastDeaths:g.lastDeaths,sheriff:g.sheriff,badgeDestroyed:g.badgeDestroyed,firstDraw:g.firstDraw,speech:g.phase==='speech'?g.speech:null,lastWordId:g.phase==='last-words'?g.lastWordId:null,hunter:g.phase==='hunter'?g.hunter:null,badgeOwner:g.phase==='badge-transfer'?g.badgeOwner:null,voteHistory:g.voteHistory,hasVoted:Object.hasOwn(g.votes,id),votedCount:Object.keys(g.votes).length,eligibleVoters:['election-vote','day-vote'].includes(g.phase)?voteEligible(g):[],pk:g.pk??null,electionCandidates:(g.phase.startsWith('election')||g.phase==='speech'&&g.speech.reason==='警长竞选')?g.election.candidates:[],electionWithdrawn:[...(g.election.retired??[])],hasSignup:Object.hasOwn(g.election.answers,id),hasWithdraw:Object.hasOwn(g.election.withdraw??{},id)};
 if(isWolf(me.role)){if(!(me.role==='gargoyle'&&alive(g).some(x=>isWolf(x.role)&&x.id!==me.id))&&!(me.role==='nightmare'&&g.round===1&&g.phase==='night-nightmare'))out.allies=g.players.filter(x=>isWolf(x.role)&&x.role!=='gargoyle').map(x=>x.id);if(me.alive&&g.phase==='night-wolves'&&canKnife(g,me))out.wolfChoices=g.night.wolves;}
 if(me.alive&&me.role==='witch'&&g.phase==='night-witch')out.witch={...g.potions,victim:g.potions.heal?g.night.victim:null};if(me.role==='guard'&&g.phase==='night-guard')out.lastGuard=g.lastGuard;out.hasNightAction=me.role==='guard'?Object.hasOwn(g.night,'guard'):me.role==='seer'?!!g.night.seerDone:me.role==='witch'?!!g.night.witchDone:Object.hasOwn(g.night.wolves??{},id);out.hasNightAction ||= !!g.night.done?.[id];out.advancedRole=ROLE_NAMES[me.role];if(g.round===1&&g.phase==='night-robber'&&me.role==='robber')out.spares=g.spares;if(g.advanced.lovers?.includes(id))out.lover=g.advanced.lovers.find(x=>x!==id);if(me.role==='cupid')out.lovers=g.advanced.lovers??[];if(g.phase==='night-nightmare'&&me.role==='nightmare')out.lastFear=g.advanced.lastFear??null;if(g.phase==='night-gargoyle'&&me.role==='gargoyle')out.checked=(me.knowledge??[]).filter(x=>x.kind==='exact').map(x=>x.target);out.canDuel=me.alive&&me.role==='knight'&&!g.advanced.knightUsed&&g.election.done&&['speech','choose-order'].includes(g.phase);out.actions=me.alive&&nightActor(g,me)&&!blocked(g,me)?advancedActions(g,me):[];return out;
}

function blocked(g,me){return g.night.fear===me.id||g.advanced.seal&&!isWolf(me.role);}
function canKnife(g,me){return isWolf(me.role)&&(me.role!=='gargoyle'||!alive(g).some(x=>isWolf(x.role)&&x.id!==me.id));}
function canExplode(g,me){return isWolf(me.role)&&!['gargoyle','wolfbeauty','darkknight'].includes(me.role);}
function nightActor(g,me){if(g.phase==='night-dawn'||g.round>1&&firstNightOnly.has(g.phase))return false;return g.phase==='night-wolves'?canKnife(g,me):g.phase==='night-gift'?g.advanced.gift?.id===me.id&&!g.advanced.gift.used:g.phase==='night-'+me.role;}
function nightPlan(g){const has=r=>g.roleDeck.includes(r),a=[];if(has('robber'))a.push('night-robber');if(has('cupid'))a.push('night-cupid');for(const r of['nightmare','merchant','dreamer','guard'])if(has(r))a.push('night-'+r);if(has('merchant'))a.push('night-gift');if(has('seer'))a.push('night-seer');a.push('night-wolves');for(const r of['wolfbeauty','witch','pureseer','wolfwitch','gargoyle','demonhunter'])if(has(r))a.push('night-'+r);if(has('hunter'))a.push('night-hunter');return [...a,'night-dawn'];}
function reflect(g,target){if(g.advanced.reflectUsed)return;g.advanced.reflectUsed=true;g.night.extraDeaths??={};g.night.extraDeaths[target]='reflect';}
function chooseSpare(g,me,index){req(Number.isInteger(index)&&index>=0&&index<g.spares.length,'请选择候选身份');req(!g.spares.some(isWolf)||isWolf(g.spares[index]),'候选含狼人，必须选择狼人');me.role=g.spares[index];me.knowledge.push({round:1,kind:'robber',role:me.role});g.night.robberDone=true;}
function couple(g,ids){req(Array.isArray(ids)&&ids.length===2&&new Set(ids).size===2&&ids.every(id=>p(g,id).alive),'请选择两名不同玩家');g.advanced.lovers=[...ids];g.advanced.thirdParty=isWolf(p(g,ids[0]).role)!==isWolf(p(g,ids[1]).role);}
function advancedActions(g,me){const phase=g.phase,targets=alive(g).filter(x=>x.id!==me.id).map(x=>x.id),target=(label,extra={})=>[{type:'target',label,targets,...extra}];if(phase==='night-robber')return[{type:'spare',label:'选择候选身份',choices:g.spares.map((role,index)=>({role,index})).filter(x=>!g.spares.some(isWolf)||isWolf(x.role))}];if(phase==='night-cupid')return[{type:'couple',label:'连接情侣',targets:alive(g).map(x=>x.id),count:2}];if(phase==='night-nightmare')return target('恐惧目标',{targets:targets.filter(id=>id!==g.advanced.lastFear),optional:true});if(phase==='night-dreamer')return target('摄梦目标');if(phase==='night-wolfbeauty')return target('魅惑目标',{optional:true});if(phase==='night-gargoyle')return target('查验具体身份',{targets:targets.filter(id=>!me.knowledge.some(k=>k.kind==='exact'&&k.target===id))});if(phase==='night-pureseer')return target('纯白查验');if(phase==='night-wolfwitch')return target('查验好人身份',{targets:targets.filter(id=>!isWolf(p(g,id).role))});if(phase==='night-demonhunter')return g.round>=2?target('猎魔目标',{optional:true}):[];if(phase==='night-merchant')return g.advanced.merchantUsed?[]:[{type:'gift',label:'赠送幸运技能',targets,skills:['seer','poison','guard'],optional:true}];if(phase==='night-gift')return target('使用幸运技能',{targets:g.advanced.gift.skill==='guard'?alive(g).map(x=>x.id):targets,optional:true});return[];}
function advancedAction(g,me,a,now){
 if(a.type==='duel'){req(me.alive&&me.role==='knight'&&!g.advanced.knightUsed&&g.election.done&&['speech','choose-order'].includes(g.phase),'现在不能决斗');req(a.target&&a.target!==me.id&&p(g,a.target).alive,'请选择其他存活玩家');g.advanced.knightUsed=true;g.revealed[me.id]='knight';if(isWolf(p(g,a.target).role)){markDeath(g,a.target,'duel');g.afterDeaths='night';g.lastWords=[];log(g,me.name+'决斗成功，白天结束。');continueDeaths(g,now);}else{markDeath(g,me.id,'duel');log(g,me.name+'决斗失败而出局。');if(win(g))return true;if(g.speech?.order[g.speech.index]===me.id){g.speech.index++;if(g.speech.index>=g.speech.order.length)afterSpeech(g,g.speech.after,now);else phase(g,'speech',now,'speechSeconds');}}return true;}
 if(g.phase==='night-dawn'||!g.phase.startsWith('night-')||['night-guard','night-wolves','night-witch','night-seer'].includes(g.phase))return false;
 req(me.alive&&nightActor(g,me)&&!blocked(g,me),'本夜不能行动');req(!g.night.done?.[me.id],'本夜已提交');const ph=g.phase,skip=a.target===null;
 if(ph==='night-robber'){req(a.type==='spare','请选择候选身份');chooseSpare(g,me,a.index);}
 else if(ph==='night-cupid'){req(a.type==='couple','请选择两名情侣');couple(g,a.ids);}
 else if(ph==='night-merchant'){req(a.type==='gift'&&!g.advanced.merchantUsed,'幸运技能已使用');if(a.target){req(a.target!==me.id&&p(g,a.target).alive&&['seer','poison','guard'].includes(a.skill),'赠送目标或技能无效');g.advanced.merchantUsed=true;if(isWolf(p(g,a.target).role))g.advanced.merchantDoom=me.id;else g.advanced.gift={id:a.target,skill:a.skill,used:false};}}
 else{req(a.type==='target','请选择技能目标');const desc=advancedActions(g,me)[0];req(desc,'本夜没有可用技能');req(skip&&desc.optional||desc.targets.includes(a.target),'技能目标无效');if(ph==='night-nightmare'){req(skip||a.target!==g.advanced.lastFear,'不可连续恐惧同一人');g.night.fear=a.target;}
 else if(ph==='night-dreamer')g.night.dream=a.target;
 else if(ph==='night-wolfbeauty')g.advanced.charmed=a.target;
 else if(ph==='night-gargoyle'||ph==='night-pureseer'||ph==='night-wolfwitch'){me.knowledge.push({round:g.round,kind:'exact',target:a.target,role:p(g,a.target).role});g.night.extraDeaths??={};if(g.round>=2&&(ph==='night-pureseer'&&isWolf(p(g,a.target).role)||ph==='night-wolfwitch'&&p(g,a.target).role==='pureseer'))g.night.extraDeaths[a.target]='inspect';}
 else if(ph==='night-demonhunter'&&!skip){g.night.extraDeaths??={};g.night.extraDeaths[isWolf(p(g,a.target).role)?a.target:me.id]='hunt';}
 else if(ph==='night-gift'&&!skip){const gift=g.advanced.gift;req(!gift.used,'幸运技能已使用');gift.used=true;if(gift.skill==='seer')me.knowledge.push({round:g.round,target:a.target,wolf:isWolf(p(g,a.target).role),kind:'gift'});else if(gift.skill==='poison'){g.night.extraDeaths??={};if(p(g,a.target).role!=='demonhunter'){if(p(g,a.target).role==='darkknight')reflect(g,me.id);else g.night.extraDeaths[a.target]='poison';}}else g.night.giftGuard=a.target;}}
 g.night.done??={};g.night.done[me.id]=true;return true;
}
