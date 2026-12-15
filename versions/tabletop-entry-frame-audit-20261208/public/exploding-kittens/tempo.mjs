import{DRAW23,INSERT23,TRANSFER23}from"./draw-timing.mjs";
import {MOTION_PROFILE,CAT_DEAL} from "../tabletop-presence-timing.mjs";
import {catBefore} from "./presence.mjs";
import {CAT_MS,span} from "../tabletop-tempo.mjs";
import {futureSchedule} from "./future.mjs";
// Motion metadata is deliberately limited to actors, public plays and card counts.
export function catMotion(s,kind,actor,target,now,cards=[],drawFrom=null){
 if(!s.rules?.cinematic)return;
 const bombDraw=kind==='draw'&&(s.pending?.kind==='insert'||s.players.find(p=>p.id===actor)?.alive===false);
 const duration=kind==='deal'?CAT_DEAL.lead+s.players.reduce((sum,p)=>sum+p.hand.length,0)*CAT_DEAL.step+CAT_DEAL.tail:kind==='draw'?(bombDraw?DRAW23.bombDuration:DRAW23.duration):kind==='insert'?INSERT23.duration:['give','steal'].includes(kind)?TRANSFER23.duration:kind==='future'?futureSchedule(Math.min(3,s.deck.length)).duration:kind==='seer'?3000:CAT_MS[kind]??1100;
 const time=span(s.motionUntil,now,duration);
 s.motionUntil=time.endsAt;s.motionSeq=(s.motionSeq??0)+1;
 (s.tableMotions??=[]).push({seq:s.motionSeq,kind,motionProfile:MOTION_PROFILE,actor,target:target??null,turn:s.turnCount,...time,...(kind==='deal'?{cardsPerPlayer:s.players[0].hand.length}:{}),...(kind==='draw'?{drawVersion:23,drawOutcome:s.pending?.kind==='insert'||s.players.find(p=>p.id===actor)?.alive===false?'bomb':'card',resultSeq:s.eventSeq,...drawFrom==='bottom'?{drawFrom:'bottom'}:{}}:{}),...(kind==='insert'?{insertVersion:23}:{}),...(['give','steal'].includes(kind)?{transferVersion:23,resultSeq:s.eventSeq}:{}),...(['explode','defuse'].includes(kind)?{bombVersion:22}:{}),...(kind==='play'||kind==='nope'?{cards:[...cards]}:{}),...(['future','seer'].includes(kind)?{resultSeq:s.eventSeq}:{}),...(kind==='future'?{count:Math.min(3,s.deck.length)}:{})});
 s.tableMotions=s.tableMotions.slice(-36);
}
export function catClock(s,now){
 if(!s.rules?.cinematic||s.phase!=='playing'||s.pending?.kind==='reaction'){s.turnClock=null;return;}
 const startedAt=Math.max(now,s.motionUntil??0),id=s.pending?.id??s.players[s.active].id;
 s.turnClock={id,startedAt,deadline:startedAt+15000,duration:15000};
}
export function choreographCat(before,s,id,a,now,type){
 if(!s.rules?.cinematic)return s;
 const firstSeq=(s.motionSeq??0)+1;
 if(a.type==='draw'){
  catMotion(s,'draw',id,null,now);
  if(s.pending?.kind==='insert')catMotion(s,'defuse',id,null,now);
  else if(before.players.find(p=>p.id===id)?.alive&&!s.players.find(p=>p.id===id)?.alive)catMotion(s,'explode',id,null,now);
 }else if(a.type==='play'||a.type==='pair'||a.type==='triple')catMotion(s,'play',id,s.publicPlays.at(-1)?.target??a.target,now,a.cards??[a.card]);
 else if(a.type==='nope')catMotion(s,'nope',id,s.publicPlays.at(-1)?.target,now,[a.card]);
 else if(a.type==='take')catMotion(s,'steal',id,before.pending.target,now);
 else if(a.type==='give')catMotion(s,'give',id,before.pending.to,now);
 else if(a.type==='insert')catMotion(s,'insert',id,null,now);
 const e=before.pending?.kind==='reaction'?before.pending.effect:!before.pending&&['play','pair','triple'].includes(a.type)?{kind:a.type==='play'?type(a.card):a.type,actor:id,target:a.target}:null;
 const resolved=e&&s.pending?.kind!=='reaction'&&!(before.pending?.kind==='reaction'&&(before.pending.nopeCount+(a.type==='nope'?1:0))%2);
 if(resolved&&e.kind==='bottom'){catMotion(s,'draw',e.actor,null,now,[],'bottom');if(s.pending?.kind==='insert')catMotion(s,'defuse',e.actor,null,now);else if(before.players.find(p=>p.id===e.actor)?.alive&&!s.players.find(p=>p.id===e.actor)?.alive)catMotion(s,'explode',e.actor,null,now);}
 if(resolved&&['shuffle','swap'].includes(e.kind))catMotion(s,e.kind,e.actor,e.target,now);
 if(resolved&&['future','seer'].includes(e.kind))catMotion(s,e.kind,e.actor,null,now);
 if(resolved&&['pair','triple'].includes(e.kind)&&s.log.at(-1)?.kind==='steal')catMotion(s,'steal',e.actor,e.target,now);
 if((s.motionSeq??0)>=firstSeq)s.presence={version:3,firstSeq,lastSeq:s.motionSeq,endsAt:s.motionUntil,before:catBefore(before)};
 catClock(s,now);return s;
}
