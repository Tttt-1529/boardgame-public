import * as Previous from './engine-v20.mjs';
import {ROLE_NAMES} from './words-config.mjs';
import {req} from './config-v6.mjs';
import {assignTestRoles} from './test-roles.mjs';
import {isRoleDeal,queueRoleDeal,dealView} from './role-deal.mjs';
import {isNewCheese,prepareCheese,startCheeseRoll,advanceCheese,tickCheese,cheeseView,cheeseSilent,cheeseChatAllowed} from './cheese-night.mjs';
import {isWordTable,createWordTable,advanceWordTable,tickWordTable,viewWordTable,speakWordTable,wordBot} from './werewords-v28.mjs';

export {CATALOG,ROLE_NAMES,ROLE_OPTIONS,roleList,validatePreset,recommendedRoles,upgradeWordsPreset,CUSTOM_COUNT_GAMES} from './words-config.mjs';
export {TEST_BOTS_ENABLED,presets} from './engine-v20.mjs';

import {isWordsNight} from './werewords-night.mjs';
export {isWordTable};

export function create(kind,seats,variant='classic',now=Date.now(),preset={}) {
  const game=kind==='werewords'?createWordTable(seats,variant,now,preset):Previous.create(kind,seats,variant,now,preset);
  if(preset.testMode)assignTestRoles(game,seats);
  if(kind==='cheese-thief')prepareCheese(game);
  queueRoleDeal(game,now);
  return game;
}
export function advance(game,id,action,host,now=Date.now()) {
  req(!isRoleDeal(game),'请等待身份牌发完');
  if(isNewCheese(game))return advanceCheese(game,id,action,host,now,Previous.advance);
  return isWordTable(game) ? advanceWordTable(game,id,action,now) : Previous.advance(game,id,action,host,now);
}
function finishRoleDeal(game,now){
  if(isNewCheese(game)){startCheeseRoll(game,now);return;}
  game.phase='reveal';game.phaseStartedAt=now;game.phaseDurationMs=null;game.deadline=null;game.eventSeq++;
  if(game.judge){game.judge.at=now;game.judge.until=now+5000;}
  const host=game.players[0].id;
  for(const {id} of game.players){
    if(game.phase!=='reveal')break;
    if(isWordTable(game))advanceWordTable(game,id,{type:'ack'},now);
    else Previous.advance(game,id,{type:'ack'},host,now);
  }
}
export function tick(game,now=Date.now()) {
  if(isRoleDeal(game)){
    if(now<game.deadline)return false;
    finishRoleDeal(game,now);
    return true;
  }
  if(game.phase==='reveal'&&game.roleDeal){
    finishRoleDeal(game,now);
    return true;
  }
  if(isNewCheese(game))return tickCheese(game,now,Previous.advance,Previous.tick);
  return isWordTable(game) ? tickWordTable(game,now) : Previous.tick(game,now);
}
export function view(game,id,now=Date.now()) {
  if(isRoleDeal(game))return dealView(game,id,now,ROLE_NAMES);
  if(isNewCheese(game))return cheeseView(game,id,now,Previous.view(game,id,now));
  return isWordTable(game) ? viewWordTable(game,id,now) : Previous.view(game,id,now);
}
export function canSpeak(game,id) {
  if(isRoleDeal(game))return false;
  if(isNewCheese(game)&&(cheeseSilent(game.phase)||game.phase==='accuse'))return cheeseChatAllowed(game,id);
  return isWordTable(game) ? speakWordTable(game,id) : Previous.canSpeak(game,id);
}
export function voiceChannel(game,id) {
  if(isRoleDeal(game))return 'silent';
  if(isNewCheese(game)&&(cheeseSilent(game.phase)||game.phase==='accuse'))return cheeseChatAllowed(game,id)?'cheese:partners':'silent';
  if (!isWordTable(game)) return Previous.voiceChannel(game,id);
  if (game.phase==='find-seer' && id!==game.mayor && game.players.some(p=>p.id===id&&(p.copiedRole??p.role)==='wolf')) return 'wolves:words';
  if (game.wordsVersion>=32 && (isWordsNight(game.phase)||game.phase==='reveal')) return 'silent';
  if (['night-copy','night-touch','word-reveal'].includes(game.phase) && !(id===game.mayor&&game.settings.mayorCanSpeak)) return 'silent';
  return 'public';
}
export function botAction(state,id) {
  if(state.phase==='deal-roles')return null;
  if(isNewCheese(state)){
    if(state.cheeseStage?.canRoll)return {type:'roll-dice'};
    if(state.cheeseStage?.canChoose)return {type:'choose-wake',hour:state.dice[0]};
    if(state.cheeseStage?.canSteal)return {type:'steal'};
    if(state.cheeseStage?.canRecruit)return {type:'choose-partner',target:state.players.find(p=>p.id!==id).id};
    if(state.cheeseStage&&state.phase!=='night')return null;
  }
  return isWordTable(state) ? wordBot(state,id) : Previous.botAction(state,id);
}
export function fastForward(game,now=Date.now()) {
  if (isRoleDeal(game)||isNewCheese(game)&&(game.phase.startsWith('cheese-')||['night','discussion'].includes(game.phase)))return false;
  if (!isWordTable(game)) return Previous.fastForward(game,now);
  return game.deadline ? tickWordTable(game,Math.max(now,game.deadline)) : false;
}
