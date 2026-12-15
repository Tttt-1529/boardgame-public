import {holdemMotionDuration} from './presence.mjs';
import {MOTION_PROFILE} from '../../public/tabletop-presence-timing.mjs';
import {span} from '../../public/tabletop-tempo.mjs';
// Play chips only. A table owns its blind/clock rules; a seat owns its buy-in.
export const DEFAULT_TABLE_OPTIONS=Object.freeze({smallBlind:10,bigBlind:20,thinkSeconds:60,timeCards:10,timeCardSeconds:30,cinematic:false});
export function holdemInteger(value,name,min,max){if(!Number.isSafeInteger(value)||value<min||value>max)throw Error(`${name}须为${min}–${max}的整数`);return value;}
export function tableOptions(input={}){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('牌桌设置格式错误');
 const v={...DEFAULT_TABLE_OPTIONS,...input};
 const result={cinematic:v.cinematic===true,smallBlind:holdemInteger(v.smallBlind,'小盲',1,1000000),bigBlind:holdemInteger(v.bigBlind,'大盲',1,1000000),
  thinkSeconds:holdemInteger(v.thinkSeconds,'思考秒数',5,3600),timeCards:holdemInteger(v.timeCards,'时间牌张数',0,100),timeCardSeconds:holdemInteger(v.timeCardSeconds,'延时秒数',5,600)};
 if(result.smallBlind>result.bigBlind)throw Error('小盲不能大于大盲');return result;
}
export const buyInAmount=value=>holdemInteger(value,'虚拟带入筹码',1,10000000);
export function tableEvent(g,kind,details={},now=Date.now()){const time=span(g.motionUntil,now,g.tableOptions?.cinematic?holdemMotionDuration(kind,details):0);g.motionUntil=time.endsAt;g.animationSeq=(g.animationSeq??0)+1;(g.tableEvents??=[]).push({seq:g.animationSeq,hand:g.hand,kind,presenceVersion:4,motionProfile:MOTION_PROFILE,...details,...time});g.tableEvents=g.tableEvents.slice(-40);}
export function resetActionClock(g,now=Date.now()){
 if(!Number.isInteger(g.turn)||g.turn<0||!g.players[g.turn]||['between','finished'].includes(g.phase)){g.actionClock=null;return;}
 const seconds=g.tableOptions?.thinkSeconds??60;now=Math.max(now,g.motionUntil??0);g.actionClock={playerId:g.players[g.turn].id,startedAt:now,deadline:now+seconds*1000,duration:seconds*1000};
}
