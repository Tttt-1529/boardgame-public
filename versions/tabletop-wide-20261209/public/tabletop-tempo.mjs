import {CAT_ACTION} from './tabletop-presence-timing.mjs';
// Public presentation timings; never carries hidden cards or client acknowledgements.
export const POKER_MS={bet:1650,call:1650,check:1350,fold:1150,allin:1900,board:2850,timebank:0};
export function pokerMotionMs(kind,details={}){if(kind==='deal')return 3600+(details.players?.length??2)*2*270;if(kind==='board')return Math.max(2850,1400+(details.count-details.from)*380);return POKER_MS[kind]??0;}
export const CAT_MS=CAT_ACTION;
export function span(until,now,duration){const startedAt=Math.max(until??0,now);return{startedAt,endsAt:startedAt+duration,duration};}
export function motionBusy(game,now=Date.now()){return now<(game?.motionUntil??0);}
export function actionSeconds(clock,now=Date.now()){return clock?Math.max(0,Math.ceil((clock.deadline-Math.max(now,clock.startedAt))/1000)):0;}
