import {randomInt} from 'node:crypto';
import {req} from './config-v6.mjs';
import {startCheeseNight,advance as advanceBase} from './base-engine.mjs';

const ROLL_MS=5000;
export const DICE_SETTLE_MS=1600;
const DICE_READ_MS=3000;
const NIGHT_SLOT_MS=7000;
const CHEESE_GRAB_LEAD_MS=600;
export const CHEESE_GRAB_MS=1750;
const NIGHT_SETTLE_MS=CHEESE_GRAB_LEAD_MS+CHEESE_GRAB_MS+100;
const NIGHT_CLOSE_MS=950;
const PARTNER_PICK_MS=7000;
const PARTNER_CHAT_MS=15000;
const PARTNER_SHUT_MS=1300;
const FREE_DISCUSSION_MS=100000;

const awake=game=>game.players.filter(player=>player.wake.includes(game.hour));
const thiefOf=game=>game.players.find(player=>player.role==='thief');
const duringNight=phase=>['cheese-dark','night','cheese-settle','cheese-shut','cheese-recruit','cheese-chat','cheese-partners-shut','cheese-dawn'].includes(phase);
export const isNewCheese=game=>game?.cheeseFlowVersion===33;
export const isCheeseIntro=phase=>['cheese-roll','cheese-wake','cheese-dice','cheese-table'].includes(phase);

function setPhase(game,phase,now,ms){
  game.phase=phase;
  game.deadline=now+ms;
  game.phaseStartedAt=now;
  game.phaseDurationMs=ms;
  game.eventSeq++;
  game.sceneSeq++;
  game.judge=null;
}
export function prepareCheese(game){
  game.cheeseFlowVersion=33;
  game.cheeseRolls={};
  for(const p of game.players){p.dice=[];p.wake=[];}
}
export function startCheeseRoll(game,now){
  setPhase(game,'cheese-roll',now,ROLL_MS);
}
function rollDice(game,p,now,roll){
  p.dice=Array.from({length:game.players.length===4?2:1},()=>roll(1,7));
  game.cheeseRolls[p.id]=now;
  const distinct=[...new Set(p.dice)];
  if(game.players.length!==4||p.role==='thief'||distinct.length===1)p.wake=distinct;
}
function showDice(game,now){
  const lastRoll=Math.max(...Object.values(game.cheeseRolls));
  setPhase(game,'cheese-dice',now,Math.max(0,lastRoll+DICE_SETTLE_MS-now)+DICE_READ_MS);
}
function afterRolls(game,now){
  if(game.players.some(p=>!p.wake.length)){
    const latest=Math.max(...Object.values(game.cheeseRolls));
    setPhase(game,'cheese-wake',now,10000+Math.max(0,latest+DICE_SETTLE_MS-now));
  }
  else showDice(game,now);
}
const partners = game => [thiefOf(game).id,...game.followers];
export const cheeseChatAllowed = (game,id) => game.phase==='cheese-chat'&&partners(game).includes(id);
function choosePartner(game,target,now){
  game.followers=[target.id];
  target.role='follower';
  game.cheeseDawnAt=now+PARTNER_CHAT_MS+PARTNER_SHUT_MS;
  setPhase(game,'cheese-chat',now,PARTNER_CHAT_MS);
}
export function advanceCheese(game,id,action,host,now,next,roll=randomInt){
  const p=game.players.find(player=>player.id===id);
  req(p,'席位不存在');
  const {phase}=game;
  if(isCheeseIntro(phase)||duringNight(phase)||phase==='discussion')req(now<game.deadline,'行动时间已结束');
  if(phase==='cheese-roll'){
    req(action.type==='roll-dice'&&!Object.hasOwn(game.cheeseRolls,id),'本轮只能掷一次骰');
    rollDice(game,p,now,roll);
    if(game.players.every(player=>Object.hasOwn(game.cheeseRolls,player.id)))afterRolls(game,now);
    return;
  }
  if(phase==='cheese-wake'){
    req(action.type==='choose-wake'&&!p.wake.length&&now>=game.cheeseRolls[id]+DICE_SETTLE_MS&&p.dice.includes(action.hour),'骰子落定后，请选择自己的骰点');
    p.wake=[action.hour];
    if(game.players.every(player=>player.wake.length))showDice(game,now);
    return;
  }
  if(phase==='cheese-recruit'){
    const target=game.players.find(player=>player.id===action.target&&player.id!==id);
    req(p.role==='thief'&&action.type==='choose-partner'&&target,'只有奶酪大盗可以选择一位同伙');
    choosePartner(game,target,now);
    return;
  }
  if(phase==='night'){
    req(['steal','peek'].includes(action.type),'请等待当前阶段结束');
    next(game,id,action,host,now);
    if(action.type==='steal')game.cheeseGrab={actor:id,hour:game.hour,at:now+CHEESE_GRAB_LEAD_MS};
    return;
  }
  req(!isCheeseIntro(phase)&&!duringNight(phase)&&phase!=='discussion','本阶段自动推进');
  next(game,id,action,host,now);
  if(phase==='speech'&&game.phase==='discussion')setPhase(game,'discussion',now,FREE_DISCUSSION_MS);
}
export function tickCheese(game,now,next,tick,roll=randomInt){
  const {phase,deadline}=game;
  if(phase==='speech'){
    const changed=tick(game,now);
    if(changed&&game.phase==='discussion')setPhase(game,'discussion',now,FREE_DISCUSSION_MS);
    return changed;
  }
  if(!isCheeseIntro(phase)&&!duringNight(phase)&&phase!=='discussion')return tick(game,now);
  if(!deadline||now<deadline)return false;
  const at=deadline, first=game.players[0].id;
  switch(phase){
    case 'cheese-roll':
      for(const p of game.players)if(!Object.hasOwn(game.cheeseRolls,p.id))rollDice(game,p,at,roll);
      afterRolls(game,at);
      break;
    case 'cheese-wake':
      for(const p of game.players)if(!p.wake.length)p.wake=[p.dice[0]];
      showDice(game,at);
      break;
    case 'cheese-dice': setPhase(game,'cheese-table',at,1750); break;
    case 'cheese-table':
      game.cheeseDawnAt=at+1700+6*(NIGHT_SLOT_MS+NIGHT_SETTLE_MS+NIGHT_CLOSE_MS)+PARTNER_PICK_MS+PARTNER_CHAT_MS+PARTNER_SHUT_MS;
      setPhase(game,'cheese-dark',at,1700);
      break;
    case 'cheese-dark':
      startCheeseNight(game,at);
      setPhase(game,'night',at,NIGHT_SLOT_MS);
      break;
    case 'night': {
      const thief=thiefOf(game);
      if(!game.stolenAt&&thief.wake.includes(game.hour)){
        advanceBase(game,thief.id,{type:'steal'},null,at);
        game.cheeseGrab={actor:thief.id,hour:game.hour,at:at+CHEESE_GRAB_LEAD_MS};
      }
      setPhase(game,'cheese-settle',at,NIGHT_SETTLE_MS);
      break;
    }
    case 'cheese-settle': setPhase(game,'cheese-shut',at,NIGHT_CLOSE_MS); break;
    case 'cheese-shut':
      if(game.hour===6){setPhase(game,'cheese-recruit',at,PARTNER_PICK_MS);break;}
      game.phase='night';
      tick(game,at);
      setPhase(game,'night',at,NIGHT_SLOT_MS);
      break;
    case 'cheese-recruit': {
      const candidates=game.players.filter(player=>player.role!=='thief');
      choosePartner(game,candidates[roll(0,candidates.length)],at);
      break;
    }
    case 'cheese-chat': setPhase(game,'cheese-partners-shut',at,PARTNER_SHUT_MS); break;
    case 'cheese-partners-shut': setPhase(game,'cheese-dawn',at,1600); break;
    case 'cheese-dawn':
      game.phase='night';
      tick(game,at);
      break;
    case 'discussion':
      game.deadline=null;
      next(game,first,{type:'open-vote'},first,at);
      break;
  }
  return true;
}

export function cheeseView(game,id,now,out){
  const p=game.players.find(player=>player.id===id),phase=game.phase;
  out.cheeseFlowVersion=game.cheeseFlowVersion;
  if(cheeseSilent(phase)||phase==='accuse')out.canSpeak=cheeseChatAllowed(game,id);
  if(isCheeseIntro(phase)){
    const rolledAt=game.cheeseRolls[id]??null;
    const settled=rolledAt!==null&&now>=rolledAt+DICE_SETTLE_MS;
    out.cheeseStage={kind:phase,rolledAt,diceCount:game.players.length===4?2:1,
      canRoll:phase==='cheese-roll'&&rolledAt===null,canChoose:phase==='cheese-wake'&&settled&&!p.wake.length};
    if(!settled){out.dice=[];out.wake=[];}
    out.activeIds=phase==='cheese-roll'?game.players.filter(p=>!Object.hasOwn(game.cheeseRolls,p.id)).map(p=>p.id)
      :phase==='cheese-wake'?game.players.filter(p=>!p.wake.length).map(p=>p.id):[];
  }else if(duringNight(phase)){
    const isSlot=phase==='night'||phase==='cheese-settle', group=isSlot?awake(game):[];
    const seeing=group.some(player=>player.id===id), action=seeing&&phase==='night';
    const grab=seeing&&game.cheeseGrab?.hour===game.hour&&now<game.cheeseGrab.at+CHEESE_GRAB_MS?game.cheeseGrab:null;
    const peek=seeing&&p.knowledge.findLast(row=>row.hour===game.hour&&row.peek);
    const canRecruit=phase==='cheese-recruit'&&p.role==='thief', talking=cheeseChatAllowed(game,id);
    const party=talking?partners(game):[];
    const awakeThief=seeing&&group.find(player=>player.role==='thief');
    out.knowledgeColors={...out.knowledgeColors,...(awakeThief&&{[awakeThief.id]:'red'}),
      ...Object.fromEntries(party.filter(other=>other!==id).map(other=>[other,'red']))};
    out.cheeseStage={kind:phase,hour:game.hour,dawnAt:game.cheeseDawnAt,
      ...(seeing&&{cheesePresent:!game.stolenAt,cheeseMissing:!!game.stolenAt&&p.role!=='thief',grab,peek:peek||null,canSteal:action&&p.role==='thief'&&!game.stolenAt}),
      ...(canRecruit&&{canRecruit:true}),...(talking&&{talking:true})};
    out.activeIds=action?group.map(player=>player.id):canRecruit?[id]:party;
    out.awake=action||canRecruit||talking;
    if(talking)out.awakePlayers=party;
    out.peekAvailable=Boolean(action&&p.role==='sleeper'&&group.length===1&&!game.peeked[id]);
    out.targetAction=null;
    out.knowledge=[];
    if(!action&&!canRecruit&&!talking){
      out.deadline=null;out.phaseDurationMs=null;out.phaseStartedAt=null;
      delete out.awakePlayers;delete out.recruitCandidates;delete out.followers;delete out.stolen;delete out.thief;delete out.fellows;
    }
  }else if(phase==='discussion'){out.activeIds=game.players.map(p=>p.id);out.cheeseStage={kind:phase};}
  else if(phase==='recruit'&&p.role==='thief')out.activeIds=[id];
  if(!duringNight(phase)&&game.followers.includes(id))out.thief=thiefOf(game).id;
  return out;
}
export const cheeseSilent = phase => isCheeseIntro(phase)||duringNight(phase);
