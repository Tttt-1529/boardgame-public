import * as Old from './engine-v8.mjs';import {targetAction,buildAction} from './target-actions-v9.mjs';import {req,evil} from './config-v6.mjs';import {wolfCanSelectNight,WITCH_NIGHT_MS} from './werewolf-v6.mjs';
export const {CATALOG,ROLE_NAMES,ROLE_OPTIONS,roleList,validatePreset,TEST_BOTS_ENABLED,presets,canSpeak,voiceChannel}=Old;
const modern=g=>g.interactionVersion===9,epoch=g=>[g.phase,g.round,g.quest,g.hour,g.sceneSeq,g.speech?.index].join(':'),witch=g=>g.kind==='werewolf'&&g.phase==='night-witch';
function clock(g,now,ms){g.deadline=now+ms;g.phaseStartedAt=now;g.phaseDurationMs=ms;}
function witchTiming(g,now){
 const slot=g.nightSchedule?.[g.nightStep],length=slot?slot.closes-slot.opens:null;
 const healMs=length===14000?6000:length===20000?10000:WITCH_NIGHT_MS.heal;
 return {at:slot?.opens??g.phaseStartedAt??now,healMs,poisonMs:length===null?WITCH_NIGHT_MS.poison:length-healMs};
}
function sync(g,before,now){if(!modern(g))return;if(epoch(g)!==before){g.targetDrafts={};g.skillModes={};if(witch(g)){const timing=witchTiming(g,now);if(!g.nightSchedule)clock(g,now,timing.healMs+timing.poisonMs);g.witchWindow={...timing,heal:null,poison:null};}else g.witchWindow=null;if(g.kind==='cheese-thief'&&g.phase==='recruit'&&!g.deadline)clock(g,now,20000);}}
export function create(...args){const g=Old.create(...args);g.interactionVersion=9;g.targetDrafts={};return g;}
function ownMode(g,id){const m=g.skillModes?.[id];return m?.epoch===epoch(g)?m:null;}
function ownSpec(g,id,now){return targetAction(Old.view(g,id,now),id,ownMode(g,id)?.type);}
function ownDraft(g,id){const d=g.targetDrafts?.[id];return d?.epoch===epoch(g)?d:null;}
function assassinate(g,id,target,now){const me=g.players.find(p=>p.id===id),p=g.players.find(p=>p.id===target);req(g.phase==='assassinate'&&me?.role==='assassin'&&p&&p.id!==id,'请选择刺杀目标');g.winner=p.role==='merlin'?'evil':'good';g.winners=g.players.filter(p=>(g.winner==='evil')===evil(p.role)).map(p=>p.id);g.phase='finished';g.deadline=null;g.phaseDurationMs=null;g.phaseStartedAt=now;g.sceneSeq++;g.log.push({at:now,text:p.role==='merlin'?'刺客找到了梅林，邪恶阵营获胜。':'刺杀未命中梅林，好人阵营获胜。'});}
function execute(g,id,a,host,now){const before=epoch(g);if(g.kind==='avalon'&&g.phase==='assassinate'&&a.type==='target')assassinate(g,id,a.target,now);else Old.advance(g,id,a,host,now);sync(g,before,now);}
function choice(g,id,a,now){const v=Old.view(g,id,now);req(v.phase==='night-witch'&&v.myRole==='witch'&&v.witch,'当前不能使用女巫技能');const w=g.witchWindow,timing=witchTiming(g,now),healEnd=w.at+(w.healMs??timing.healMs);const stage=now<healEnd?'heal':'poison';req(now<healEnd+(w.poisonMs??timing.poisonMs),'用药时间已结束');if(a.type==='witch-heal'){req(stage==='heal'&&typeof a.yes==='boolean','解药选择时间已结束');if(a.yes){req(w.heal!==false,'本夜已取消解药');const copy=structuredClone(g);Old.advance(copy,id,{type:'potion',heal:true},null,now);}w.heal=a.yes;if(a.yes)w.poison=null;return;}
 req(stage==='poison'&&!w.heal,'当前不能使用毒药');if(a.type==='witch-poison-select'){req(a.target===null||v.witch.poison&&v.players.some(p=>p.id===a.target&&p.id!==id&&p.alive!==false),'毒药目标无效');if(a.target){const copy=structuredClone(g);Old.advance(copy,id,{type:'potion',poison:a.target},null,now);}w.poison=w.poison===a.target?null:a.target;w.confirmed=false;return;}
 req(a.type==='witch-poison-confirm'&&typeof a.yes==='boolean','请选择是否使用毒药');if(a.yes)req(w.poison,'请先点选目标');else w.poison=null;w.confirmed=a.yes;
}
export function advance(g,id,a,host,now=Date.now()){
 if(!modern(g))return Old.advance(g,id,a,host,now);
 if(ownMode(g,id)&&now>=ownMode(g,id).until){tick(g,now);req(false,'技能选择时间已结束');}
 if(witch(g)&&!g.witchWindow)sync(g,'initial',now);
 if(g.deadline&&now>=g.deadline&&!['speech','last-words'].includes(g.phase)){tick(g,now);req(false,'行动时间已结束，请等待下一阶段');}
 if(g.kind==='werewolf'&&g.phase.startsWith('night-'))req(wolfCanSelectNight(g,now),'请等法官宣布行动');
 if(g.kind==='werewolf'&&g.phase==='night-wolves'&&a.type==='select-target')return execute(g,id,{type:'target',target:a.target},host,now);
 if(a.type.startsWith('witch-'))return choice(g,id,a,now);
 if(a.type==='arm-skill'){req(['duel','explode'].includes(a.skill)&&targetAction(Old.view(g,id,now),id,a.skill),'当前不能发动该技能');g.skillModes??={};req(!ownMode(g,id),'技能已经进入选择阶段');g.skillModes[id]={epoch:epoch(g),type:a.skill,until:now+15000};delete g.targetDrafts[id];return;}
 if(a.type==='cancel-skill'){if(g.skillModes)delete g.skillModes[id];delete g.targetDrafts[id];return;}
 if(g.kind==='avalon'&&g.phase==='propose'&&['draft-team','confirm-team'].includes(a.type)){
  req(g.players[g.leader].id===id,'只有队长可以选人');const d=g.draftTeam??[],size=Old.view(g,id,now).teamSize;
  if(a.type==='confirm-team'){req(d.length===size,'请选满本轮所需人数');return execute(g,id,{type:'team',ids:[...d]},host,now);}
  req(g.players.some(p=>p.id===a.target),'请选择本桌玩家');req(d.includes(a.target)||d.length<size,'人数已满，请先取消一位');g.draftTeam=d.includes(a.target)?d.filter(x=>x!==a.target):[...d,a.target];return;
 }
 if(['select-target','confirm-target','clear-target'].includes(a.type)){
  const spec=ownSpec(g,id,now);req(spec,'当前没有可点选的行动');g.targetDrafts??={};let d=ownDraft(g,id)??{epoch:epoch(g),ids:[],skill:spec.skills?.[0]};
  if(a.type==='select-target'){req(spec.targets.includes(a.target),'不能选择该玩家');const ids=d.ids.includes(a.target)?d.ids.filter(x=>x!==a.target):spec.count===1?[a.target]:[...d.ids,a.target];req(ids.length<=spec.count,'请先取消一位目标');if(a.skill!==undefined)req(spec.skills?.includes(a.skill),'技能选项无效');g.targetDrafts[id]={...d,ids,skill:a.skill??d.skill};return;}
  if(a.type==='clear-target'){delete g.targetDrafts[id];return;}
  req(a.skip?spec.optional:d.ids.length===spec.count,'请先点选目标');const action=buildAction(spec,a.skip?[]:d.ids,a.skill??d.skill);execute(g,id,action,host,now);if(g.targetDrafts)delete g.targetDrafts[id];if(g.skillModes)delete g.skillModes[id];return;
 }
 req(!(witch(g)&&a.type==='potion'),'请使用分段用药操作');execute(g,id,a,host,now);
}
export function tick(g,now=Date.now()){
 if(!modern(g))return Old.tick(g,now);let skillChanged=false;const initial=epoch(g);for(const p of g.players){const m=ownMode(g,p.id);if(m&&now>=m.until){const d=ownDraft(g,p.id),s=ownSpec(g,p.id,now);if(d&&s&&d.ids.length===s.count)execute(g,p.id,buildAction(s,d.ids,d.skill),null,now);else{delete g.skillModes[p.id];delete g.targetDrafts[p.id];}skillChanged=true;if(epoch(g)!==initial)return true;}}if(!g.deadline||now<g.deadline)return skillChanged;const before=epoch(g);
 if(witch(g)){
  const w=g.witchWindow,me=g.players.find(p=>p.role==='witch'),v=me?Old.view(g,me.id,now):null;
  if(v?.phase==='night-witch'&&v.witch&&!v.hasNightAction){const a=w?.heal?{type:'potion',heal:true}:w?.poison?{type:'potion',poison:w.poison}:{type:'potion'};Old.advance(g,me.id,a,null,now);}
  const changed=Old.tick(g,now);sync(g,before,now);return changed;
 }
 let applied=false;for(const p of g.players){if(epoch(g)!==before)break;if(ownMode(g,p.id))continue;const d=ownDraft(g,p.id),spec=ownSpec(g,p.id,now);if(d&&spec&&d.ids.length===spec.count){execute(g,p.id,buildAction(spec,d.ids,d.skill),null,now);applied=true;}}
 if(epoch(g)!==before)return true;
 if(g.kind==='cheese-thief'&&g.phase==='recruit'){const p=g.players.find(p=>p.role==='thief'),v=Old.view(g,p.id,now);execute(g,p.id,{type:'followers',ids:v.recruitCandidates.slice(0,v.followersNeeded)},null,now);return true;}
 const changed=Old.tick(g,now);sync(g,before,now);return changed||applied;
}
export function view(g,id,now=Date.now()){
 const v=Old.view(g,id,now);if(!modern(g))return v;v.interactionVersion=9;const mode=ownMode(g,id);v.targetAction=targetAction(v,id,mode?.type);v.targetSelection=v.wolfChat&&v.wolfChoices?.[id]?[v.wolfChoices[id]]:ownDraft(g,id)?.ids??[];if(mode){v.targetDeadline=mode.until;v.skillMode=mode.type;}
 if(witch(g)&&v.phase==='night-witch'&&v.witch){const w=g.witchWindow,timing=witchTiming(g,now),at=w?.at??timing.at,healMs=w?.healMs??timing.healMs,poisonMs=w?.poisonMs??timing.poisonMs,healStage=now<at+healMs;v.witchWindow={stage:healStage?'heal':'poison',deadline:healStage?at+healMs:at+healMs+poisonMs,totalMs:healStage?healMs:poisonMs,heal:w?.heal??null,poison:w?.poison??null,confirmed:!!w?.confirmed};v.deadline=v.witchWindow.deadline;v.phaseDurationMs=v.witchWindow.totalMs;v.actionEpoch+=':'+v.witchWindow.stage;v.targetAction=null;}
 if(v.targetAction&&!v.activeIds.includes(id))v.activeIds=[...v.activeIds,id];return v;
}
export function botAction(v,id){if(v.interactionVersion!==9)return Old.botAction(v,id);if(v.kind==='avalon'&&v.phase==='propose')return v.leader===id?(v.draftTeam.length===v.teamSize?{type:'confirm-team'}:{type:'draft-team',target:v.players.find(p=>!v.draftTeam.includes(p.id)).id}):null;
 if(v.witchWindow){if(v.witchWindow.stage==='heal'&&v.witchWindow.heal===null)return{type:'witch-heal',yes:!!(v.witch.heal&&v.witch.victim&&v.witch.victim!==id)};return null;}
 if(v.wolfChat){if(v.targetSelection?.length)return null;const target=Object.values(v.wolfChoices??{}).find(Boolean)??v.targetAction?.targets?.[0];return target?{type:'select-target',target}:null;}
 if(v.targetAction){const a=v.targetAction,d=v.targetSelection??[];return d.length===a.count?{type:'confirm-target'}:a.targets.some(x=>!d.includes(x))?{type:'select-target',target:a.targets.find(x=>!d.includes(x))}:null;}return Old.botAction(v,id);}
export function fastForward(g,now=Date.now()){if(!modern(g))return Old.fastForward(g,now);if(witch(g)||g.phase==='table-reveal'||!g.deadline)return false;if(g.kind==='werewolf'&&g.phase.startsWith('night-'))return false;g.deadline=now;return tick(g,now);}
