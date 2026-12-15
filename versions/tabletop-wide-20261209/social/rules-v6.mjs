// Saved games without this rules marker continue to use the frozen prior engine.
import * as Old from './engine-v2.mjs';
import * as Wolf from './werewolf-v6.mjs';
import * as Words from './werewords-v6.mjs';
import * as Avalon from './avalon-v6.mjs';
import * as Config from './config-v6.mjs';
export const {CATALOG,ROLE_NAMES,ROLE_OPTIONS,roleList,validatePreset}=Config;
export const TEST_BOTS_ENABLED=Old.TEST_BOTS_ENABLED,presets=kind=>CATALOG[kind];
const advanced=g=>g?.advancedRules==='netease-reference-v6';
const deluxe=g=>g?.advancedRules==='werewords-deluxe-v6';
const bigbox=g=>g?.advancedRules==='avalon-bigbox-v6';
export function create(kind,seats,variant='classic',now=Date.now(),preset={}){
 if(kind==='avalon'&&(['lunatic','brute','revealer','cleric'].includes(variant)||variant==='custom'&&Object.keys(preset.roles??{}).some(r=>!Old.ROLE_OPTIONS.avalon.includes(r))))return Avalon.createAvalon(seats,variant,preset,now);
 if(kind==='werewords'&&(!['classic','custom'].includes(variant)||variant==='custom'&&Object.keys(preset.roles??{}).some(r=>!Old.ROLE_OPTIONS.werewords.includes(r))))return Words.createWords(seats,variant,{...preset,speechSeconds:90},now);
 if(kind==='werewolf')return Wolf.createWolf(seats,variant,{roles:preset.roles??null,sheriff:preset.sheriff!==false,nightSeconds:preset.testMode?12:20,speechSeconds:120,voteSeconds:20,drawOffset:0,testMode:!!preset.testMode,teamVote:'named'},now);
 if(kind==='avalon'&&['mordred','oberon','both'].includes(variant)){const roles=Config.roleList(kind,seats.length,variant),g=Old.create(kind,seats,'custom',now,{...preset,roles:Object.fromEntries(roles.map(r=>[r,roles.filter(v=>v===r).length]))});g.variant=variant;return g;}
 return Old.create(kind,seats,variant,now,preset);
}
export function advance(g,id,a,host,now=Date.now()){return bigbox(g)?Avalon.actAvalon(g,id,a,host,now):deluxe(g)?Words.actWords(g,id,a,now):advanced(g)?Wolf.actWolf(g,id,a,now):Old.advance(g,id,a,host,now);}
export function tick(g,now=Date.now()){return bigbox(g)?Avalon.tickAvalon(g,now):deluxe(g)?Words.tickWords(g,now):advanced(g)?Wolf.tickWolf(g,now):Old.tick(g,now);}
export function view(g,id){return bigbox(g)?Avalon.viewAvalon(g,id):deluxe(g)?Words.viewWords(g,id):advanced(g)?Wolf.wolfView(g,id):Old.view(g,id);}
export function canSpeak(g,id){return bigbox(g)?Avalon.speakAvalon(g,id):deluxe(g)?Words.speakWords(g,id):advanced(g)?Wolf.wolfCanSpeak(g,id):Old.canSpeak(g,id);}
export function voiceChannel(g,id){if(deluxe(g))return ['night-copy','night-touch','word-reveal'].includes(g.phase)?'silent':'public';if(!advanced(g))return Old.voiceChannel(g,id);const v=view(g,id);return v.wolfChat?'wolves:'+g.round:g.phase.startsWith('night-')?'silent':'public';}
export function botAction(v,id){
 if(v.kind==='avalon'&&v.rulesVersion===6&&v.phase==='quest-vote'&&v.team.includes(id)&&!v.hasQuestCard)return{type:'quest',success:v.mustFail?false:v.mustSucceed?true:!Config.evil(v.myRole)};
 if(v.kind==='werewords'&&v.rulesVersion===6){if(v.actions?.length)return{type:'target',target:v.actions[0].targets[0]};if(v.phase==='find-seer')return v.canAccuse&&!v.hasAccused?{type:'target',target:v.players.find(p=>p.id!==id)?.id}:null;}
 if(v.rulesVersion===6){if(v.actions?.length&&!v.hasNightAction){const a=v.actions[0];if(a.type==='spare')return{type:'spare',index:a.choices[0].index};if(a.type==='couple')return{type:'couple',ids:a.targets.slice(0,2)};if(a.type==='gift')return{type:'gift',target:a.targets[0],skill:'seer'};return{type:'target',target:a.targets[0]??null};}
 if(v.phase.startsWith('night-')&&!['night-guard','night-wolves','night-witch','night-seer'].includes(v.phase))return null;
 }
 return Old.botAction(v,id);
}
