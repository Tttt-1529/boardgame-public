import {randomInt} from 'node:crypto';
import {req} from './config-v6.mjs';
import {wordsRoleList, ROLE_NAMES} from './words-config.mjs';
import {createWords, actWords, tickWords, night, knowing, wordBank, viewWords as legacyNightView} from './werewords-v6.mjs';

import {isWordsNight,wordNightWindows,wordNightStep,WORD_NIGHT_LEAD_MS} from './werewords-night.mjs';

export const WORDS_VERSION = 32;
export const isWordTable = game => game?.wordsVersion===28 || game?.wordsVersion===WORDS_VERSION;
const timedNight = game => game.wordsVersion===WORDS_VERSION;
const MAYOR_WORD_MS = 60000;
const QUESTION_MS = 66000;
const ANSWERS = ['yes','no','maybe','close','far','correct'];
const role = player => player.copiedRole ?? player.role;
const wolves = game => game.players.filter(player => role(player) === 'wolf').map(player => player.id);
const playerAt = (game,id) => game.players.find(player => player.id === id);
const setPhase = (game,phase,now,ms = null) => {
  game.phase = phase;
  game.phaseStartedAt = now;
  game.phaseDurationMs = ms;
  game.deadline = ms === null ? null : now + ms;
  game.eventSeq++;
};
function note(game,text,now) {
  game.log = [...game.log,{text,at:now}].slice(-100);
}

export function createWordTable(seats,variant,now,preset) {
  const settings = {roles:preset.roles, testMode:!!preset.testMode, mayorCanSpeak:preset.mayorCanSpeak === true};
  const game = createWords(seats,variant,settings,now,wordsRoleList(seats.length,variant,preset.roles));
  Object.assign(game, {wordsVersion:WORDS_VERSION, tokens:null, mayor:game.players.find(p=>p.role==='mayor').id, firstDraw:null});
  setPhase(game,'reveal',now);
  return game;
}

function beginQuestions(game,now,roll) {
  if (timedNight(game)) {
    const eligible = game.players.filter(player=>player.id!==game.mayor);
    const start = game.players.indexOf(eligible[roll(0,eligible.length)]);
    const order = game.players.map((_,i)=>game.players[(start-i+game.players.length)%game.players.length].id);
    game.firstDraw = {direction:'counterclockwise',order};
  }
  game.questionOrder = game.firstDraw.order.filter(id=>id!==game.mayor);
  const n = game.questionOrder.length;
  game.questionLeft = Object.fromEntries(game.questionOrder.map((id,i)=>[id,Math.floor(40/n)+(i<40%n?1:0)]));
  game.questionIndex = 0;
  game.questionRound = 1;
  setPhase(game,'guess',now,QUESTION_MS);
}
function beginSpeech(game,after,now) {
  const final = after === 'find-seer';
  game.speech = {
    order:game.firstDraw.order.filter(id=>final || id!==game.mayor),
    index:0, reason:final?'猜对了 · 最后一轮发言':'未猜中 · 讨论狼人身份', after, final
  };
  setPhase(game,'speech',now,final?30000:90000);
}
function finish(game,winner,text,now) {
  game.winner = winner;
  game.winners = game.players.filter(p=>p.id!==game.mayor && (winner==='evil')===['wolf','wordminion'].includes(role(p))).map(p=>p.id);
  setPhase(game,'finished',now);
  note(game,text,now);
}
function finishSpeech(game,now) {
  const speech = game.speech;
  if (++speech.index < speech.order.length) {
    setPhase(game,'speech',now,speech.final?30000:90000);
    return;
  }
  game.speech = null;
  if (speech.after === 'find-seer') {
    game.accusations = {};
    game.confirmedKills = [];
    setPhase(game,'find-seer',now,15000);
  } else {
    game.votes = {};
    setPhase(game,'word-vote',now,10000);
  }
}
function judgeKill(game,now) {
  const votes = Object.values(game.accusations).filter(Boolean);
  const aligned = votes.length >= 2 && votes.every(target=>target===votes[0]);
  const hit = aligned && ['wordseer','fortune'].includes(role(playerAt(game,votes[0])));
  finish(game,hit?'evil':'good',hit?'狼人统一刀口并命中先知，狼人获胜。':aligned?'刺杀未命中先知，好人获胜。':'狼人未能统一有效刀口，刺杀无效，好人获胜。',now);
}
function judgeVote(game,now) {
  const tally = new Map();
  for (const target of Object.values(game.votes)) if (target) tally.set(target,(tally.get(target)??0)+1);
  const highest = Math.max(0,...tally.values());
  game.accused = [...tally].filter(([,count])=>count===highest).map(([id])=>id);
  const hit = game.accused.length < game.players.length-1 && game.accused.some(id=>wolves(game).includes(id));
  finish(game,hit?'good':'evil',hit?'指认命中狼人，好人获胜。':'未能指认出狼人，狼人获胜。',now);
}

function startDice(game,ids,now,roll) {
  game.dice = ids.map(id=>({id,value:roll(1,7)}));
  setPhase(game,'mayor-dice',now,2000);
}
function finishOffer(game,now,roll) {
  const ids = Object.keys(game.volunteers).filter(id=>game.volunteers[id]);
  if (ids.length > 1) startDice(game,ids,now,roll);
  else chooseMayor(game,ids[0],now);
}
function chooseMayor(game,id,now) {
  if (id) {
    const previous = playerAt(game,game.mayor), successor = playerAt(game,id);
    previous.role = successor.role;
    successor.role = 'mayor';
    game.mayor = id;
    note(game,successor.name+'接任市长。',now);
  }
  setPhase(game,'choose-word',now,timedNight(game)?MAYOR_WORD_MS:null);
}
function lockWord(game,word,now) {
  game.word = word;
  game.language = /^[a-z ]+$/i.test(word)?'en':'zh';
  if (timedNight(game)) setPhase(game,'night-wordfall',now,WORD_NIGHT_LEAD_MS);
  else {
    night(game,now);
    syncClock(game,now);
  }
}
function resumeNight(game,now) {
  if (timedNight(game) && game.phase==='word-reveal') {
    game.wordNight = wordNightWindows(game.players,now);
    setPhase(game,'night-words',now,game.wordNight.ends-now);
  } else syncClock(game,now);
}
function placeAnswer(game,answer,now) {
  const id = game.questionOrder[game.questionIndex];
  game.questionLeft[id]--;
  game.answers.push({id, index:game.answers.length+1, round:game.questionRound, answer});
  const next = game.questionOrder.findIndex((id,i)=>i>game.questionIndex&&game.questionLeft[id]>0);
  if (answer==='correct') {
    game.resumeQuestion = next;
    setPhase(game,'question-review',now,5000);
  } else if (next >= 0) {
    game.questionIndex = next;
    setPhase(game,'guess',now,QUESTION_MS);
  } else setPhase(game,'question-review',now,5000);
}
function advanceQuestions(game,now) {
  const resume = game.resumeQuestion;
  delete game.resumeQuestion;
  if (game.answers.some(row=>row.round===game.questionRound&&row.answer==='correct')) {
    note(game,'猜中魔法词，开始最后一轮发言。',now);
    beginSpeech(game,'find-seer',now);
    return;
  }
  if (resume>=0) {
    game.questionIndex = resume;
    setPhase(game,'guess',now,QUESTION_MS);
    return;
  }
  game.questionIndex = game.questionOrder.findIndex(id=>game.questionLeft[id]>0);
  if (game.questionIndex < 0) beginSpeech(game,'word-vote',now);
  else {
    game.questionRound++;
    setPhase(game,'guess',now,QUESTION_MS);
  }
}

export function advanceWordTable(game,id,action,now,roll=randomInt) {
  const player = playerAt(game,id);
  req(player && action && typeof action.type==='string','无效操作');
  req(!game.deadline || now<game.deadline,'行动时间已结束，请等待下一阶段');
  const isMayor = id === game.mayor;
  const {type,target} = action;
  switch (game.phase) {
    case 'reveal':
      req(timedNight(game)&&type==='ack','请先确认身份');
      if (!game.acks.includes(id)) game.acks.push(id);
      if (game.acks.length===game.players.length) {
        note(game,'市长翻牌。',now);
        setPhase(game,'mayor-setup',now,20000);
      }
      return;
    case 'mayor-setup':
      req(isMayor && ['keep-mayor','offer-mayor'].includes(type),'请等待市长选择');
      if (type==='offer-mayor') {
        game.volunteers = {};
        setPhase(game,'mayor-offer',now,15000);
      } else chooseMayor(game,null,now);
      return;
    case 'mayor-offer':
      req(!isMayor && type==='volunteer-mayor' && typeof action.yes==='boolean' && !Object.hasOwn(game.volunteers,id),'请选择是否报名');
      game.volunteers[id] = action.yes;
      if (Object.keys(game.volunteers).length===game.players.length-1) finishOffer(game,now,roll);
      return;
    case 'choose-word': {
      req(isMayor && type==='word' && typeof action.word==='string','由市长选择魔法词');
      const word = action.word.trim().normalize('NFC');
      req(word.length>0 && word.length<=32 && !/[\p{C}]/u.test(word),'魔法词须为1–32字，且不能包含控制字符');
      lockWord(game,word,now);
      return;
    }
    case 'night-copy':
    case 'night-touch': {
      const phase = game.phase;
      actWords(game,id,action,now);
      if (game.phase!==phase) resumeNight(game,now);
      return;
    }
    case 'word-reveal':
      req(type==='ack','请先确认身份与线索');
      if (!game.acks.includes(id)) game.acks.push(id);
      if (game.acks.length===game.players.length) beginQuestions(game,now,roll);
      return;
    case 'guess':
    case 'question-review':
      req(isMayor,'由市长发放或修改判词');
      if (game.phase==='question-review' && type==='next-questions') return advanceQuestions(game,now);
      req(ANSWERS.includes(action.answer),'判词无效');
      if (type==='revise-answer') {
        const answer = game.answers.find(row=>row.index===action.index && row.round===game.questionRound);
        req(answer,'只能修改本轮已发出的判词');
        answer.answer = action.answer;
        if (answer.answer==='correct' && game.phase==='guess') {
          game.resumeQuestion = game.questionIndex;
          setPhase(game,'question-review',now,5000);
        }
      } else {
        req(type==='answer' && game.phase==='guess','请先进入下一轮');
        placeAnswer(game,action.answer,now);
      }
      return;
    case 'speech':
      req(type==='end-speech' && game.speech.order[game.speech.index]===id,'尚未轮到你发言');
      finishSpeech(game,now);
      return;
    case 'find-seer': {
      const pack = wolves(game);
      req(pack.includes(id) && !game.confirmedKills.includes(id),'只有尚未确认的狼人可以选择');
      if (type==='select-target' || type==='target') {
        req(target===null || !!playerAt(game,target),'目标无效');
        const eligible = target && target!==game.mayor && !pack.includes(target);
        game.accusations[id] = eligible && (type==='target'||game.accusations[id]!==target)?target:null;
      } else if (type==='clear-target') game.accusations[id] = null;
      else req(type==='confirm-target','请点选刺杀目标');
      if (type==='confirm-target' || type==='target') {
        if (action.skip) game.accusations[id] = null;
        game.confirmedKills.push(id);
        if (pack.every(wolf=>game.confirmedKills.includes(wolf))) judgeKill(game,now);
      }
      return;
    }
    case 'word-vote':
      req(!isMayor && type==='target' && !Object.hasOwn(game.votes,id),'你已经投票或没有投票权');
      req(target===null || target!==id && target!==game.mayor && !!playerAt(game,target),'请选择其他猜词玩家');
      game.votes[id] = target;
      if (Object.keys(game.votes).length===game.players.length-1) judgeVote(game,now);
      return;
  }
  req(false,'当前不能操作');
}

function syncClock(game,now) {
  game.phaseStartedAt = now;
  game.phaseDurationMs = game.deadline===null?null:game.deadline-now;
}
export function tickWordTable(game,now,roll=randomInt) {
  if (!game.deadline || now<game.deadline) return false;
  switch (game.phase) {
    case 'mayor-setup': chooseMayor(game,null,now); break;
    case 'mayor-offer': finishOffer(game,now,roll); break;
    case 'mayor-dice': {
      const max = Math.max(...game.dice.map(row=>row.value));
      const tied = game.dice.filter(row=>row.value===max).map(row=>row.id);
      if (tied.length===1) chooseMayor(game,tied[0],now);
      else startDice(game,tied,now,roll);
      break;
    }
    case 'choose-word': lockWord(game,game.wordOptions[0],now); break;
    case 'night-wordfall': night(game,now); resumeNight(game,now); break;
    case 'night-copy':
    case 'night-touch':
      tickWords(game,now);
      resumeNight(game,now);
      break;
    case 'night-words': beginQuestions(game,now,roll); break;
    case 'guess': placeAnswer(game,'maybe',now); break;
    case 'question-review': advanceQuestions(game,now); break;
    case 'speech': finishSpeech(game,now); break;
    case 'find-seer': judgeKill(game,now); break;
    case 'word-vote': judgeVote(game,now); break;
    default: return false;
  }
  return true;
}

export function speakWordTable(game,id) {
  if (timedNight(game) && (game.phase==='reveal'||isWordsNight(game.phase))) return false;
  if (id===game.mayor) return game.settings.mayorCanSpeak;
  if (game.phase==='speech') return game.speech.order[game.speech.index]===id;
  if (game.phase==='guess') return game.questionOrder[game.questionIndex]===id;
  if (game.phase==='find-seer') return wolves(game).includes(id);
  return ['mayor-setup','mayor-offer','finished'].includes(game.phase);
}

function wordNightClue(game,me,now) {
  const windows = game.wordNight?.windows;
  if (!windows) return {};
  const step = wordNightStep(windows,now), currentRole = role(me), colors = {}, identityClues = [];
  const disclosed = (stageId,targets,label,tone,type) => {
    const window = windows.find(window=>window.id===stageId);
    if (!window) return;
    if (now>=window.opens) {
      for (const {id} of targets) identityClues.push({target:id,type,source:stageId});
    }
    if (now>=window.closes) {
      for (const player of targets) colors[player.id]=tone;
      return;
    }
    if (step.step!=='act'||step.id!==stageId) return;
    const seats = targets.map(player=>(game.players.indexOf(player)+1)+'号').join('、');
    return {id:stageId,until:window.closes,label:'你的线索',text:seats?seats+'为'+label:'场上没有'+label};
  };
  let clue;
  if (currentRole==='beholder') {
    clue=disclosed('observer',game.players.filter(player=>['wordseer','fortune','apprentice'].includes(role(player))),'先知','blue','seer-order');
  } else if (currentRole==='wordminion') {
    clue=disclosed('minion',game.players.filter(player=>role(player)==='wolf'),'狼人','red','wolf-alignment');
  } else if (step.step==='act') {
    const mode = knowing(game,me);
    if (step.id==='wolves'&&currentRole==='wolf'||step.id==='seer'&&mode==='word') {
      clue={id:step.id,until:step.closes,label:'魔法词',text:game.word};
    } else if (step.id==='seer'&&mode==='letters') {
      clue={id:step.id,until:step.closes,label:'魔法词首字',text:wordHint(game.word)};
    }
  }
  const wolfWindow=windows.find(window=>window.id==='wolves');
  return {clue,colors,identityClues,wolfSeen:!!wolfWindow&&now>=wolfWindow.opens};
}
const wordHint = word => word.split(' ').filter(Boolean).map(part=>Array.from(part)[0]).join(' · ').toUpperCase();

export function viewWordTable(game,id,now) {
  const me = playerAt(game,id), isMayor = game.mayor===id, pack = wolves(game);
  const finished = game.phase==='finished', hunting = game.phase==='find-seer', wolf = pack.includes(id);
  const offered = game.volunteers ?? {};
  const singleNight = timedNight(game), mayorRevealed = !singleNight||game.phase!=='reveal';
  const nightInfo = singleNight?wordNightClue(game,me,now):{};
  const mode = knowing(game,me), questioner = game.questionOrder?.[game.questionIndex];
  const showChoices = hunting && wolf;
  const votes = showChoices?Object.values(game.accusations).filter(Boolean):[];
  const activeIds = game.phase==='guess'?[questioner]:game.phase==='speech'?[game.speech.order[game.speech.index]]:hunting?pack:game.phase==='word-vote'?game.questionOrder:game.phase==='mayor-offer'?game.players.filter(p=>p.id!==game.mayor).map(p=>p.id):['mayor-setup','choose-word','question-review'].includes(game.phase)?[game.mayor]:[];
  const view = {
    kind:game.kind, rulesVersion:6, wordsVersion:game.wordsVersion, presentationVersion:3,
    variant:game.variant, createdAt:game.createdAt, phase:game.phase, round:game.questionRound??1, deadline:game.deadline, eventSeq:game.eventSeq,
    actionEpoch:game.createdAt+':words:'+game.eventSeq, serverNow:now, phaseStartedAt:game.phaseStartedAt,
    phaseDurationMs:game.phaseDurationMs, activeIds, canSpeak:speakWordTable(game,id),
    players:game.players.map(p=>({id:p.id,name:p.name,alive:true,...(finished?{role:p.role,copiedRole:p.copiedRole}:mayorRevealed&&p.id===game.mayor?{role:'mayor'}:hunting && pack.includes(p.id)?{role:'wolf'}:{})})),
    myRole:me.role, myRoleName:ROLE_NAMES[me.role], copiedRole:me.copiedRole, knowledge:singleNight&&isWordsNight(game.phase)?[]:me.knowledge,
    knowledgeColors:singleNight?nightInfo.colors??{}:Object.fromEntries(me.knowledge.flatMap(clue=>(clue.beholderSeats??[]).map(id=>[id,'blue']))),
    confirmed:game.acks.includes(id), confirmedCount:game.acks.length, log:game.log, speech:game.speech??null,
    firstDraw:game.firstDraw, winner:game.winner, winners:game.winners, mayor:mayorRevealed?game.mayor:null,
    mayorCanSpeak:game.settings.mayorCanSpeak, volunteered:Object.hasOwn(offered,id),
    volunteers:Object.keys(offered).filter(id=>offered[id]), mayorDice:game.phase==='mayor-dice'?game.dice:[],
    answers:game.answers, questionRound:game.questionRound, questionLeft:game.questionLeft, questioner,
    hasVoted:Object.hasOwn(game.votes,id), votedCount:Object.keys(game.votes).length,
    language:game.language, wolfChat:showChoices, canAccuse:showChoices, hasAccused:game.confirmedKills?.includes(id)??false,
    ...(showChoices?{wolfChoices:game.accusations, targetSelection:game.accusations[id]?[game.accusations[id]]:[], killMismatch:new Set(votes).size>1}:{}),
  };
  if (game.word && (finished || isMayor || !singleNight&&(wolf||mode==='word'))) view.word = game.word;
  else if (game.word && !singleNight && mode==='letters') view.wordHint = wordHint(game.word);
  if (isMayor && game.phase==='choose-word') {
    view.wordOptions = game.wordOptions;
    if (!singleNight) view.wordBank = wordBank(game.language);
  }
  if (!finished&&nightInfo.identityClues?.length)view.privateIdentityClues=nightInfo.identityClues;
  if (wolf&&(!singleNight||nightInfo.wolfSeen||finished)) view.allies = pack;
  if (game.phase==='night-wordfall') {
    view.nightCue={step:'dark',darkUntil:game.deadline,opens:game.deadline,closes:game.deadline,ends:null};
  } else if (game.phase==='night-words') {
    const {windows,ends}=game.wordNight;
    view.nightCue={...wordNightStep(windows,now),windows,ends};
    if (nightInfo.clue) view.nightClue=nightInfo.clue;
  } else if (['night-copy','night-touch'].includes(game.phase)) {
    const old = legacyNightView(game,id);
    view.phase = old.phase;
    view.actions = old.actions;
  }
  if (finished) view.votes=game.votes;
  return view;
}

export function wordBot(view,id) {
  const mayor = view.mayor===id;
  if (view.phase==='reveal' && view.wordsVersion===WORDS_VERSION && !view.confirmed) return {type:'ack'};
  if (view.actions?.length) return {type:'target',target:view.actions[0].targets[0]};
  if (view.phase==='mayor-setup' && mayor && (view.wordsVersion!==WORDS_VERSION||view.serverNow-view.phaseStartedAt>=900)) return {type:'keep-mayor'};
  if (view.phase==='mayor-offer' && !mayor && !view.volunteered) return {type:'volunteer-mayor',yes:false};
  if (view.phase==='choose-word' && mayor) return {type:'word',word:view.wordOptions[0]};
  if (view.phase==='word-reveal' && !view.confirmed) return {type:'ack'};
  if (view.phase==='guess' && mayor && view.answers.length<3) return {type:'answer',answer:view.answers.length===2?'correct':'maybe'};
  if (view.phase==='question-review' && mayor) return {type:'next-questions'};
  if (view.phase==='speech' && view.activeIds.includes(id)) return {type:'end-speech'};
  if (view.phase==='find-seer' && view.canAccuse && !view.hasAccused) {
    const target = Object.values(view.wolfChoices).find(Boolean)??view.players.find(p=>!view.allies.includes(p.id)&&p.id!==view.mayor)?.id;
    return {type:'target',target};
  }
  if (view.phase==='word-vote' && !mayor && !view.hasVoted) return {type:'target',target:view.players.find(p=>p.id!==id&&p.id!==view.mayor).id};
  return null;
}
