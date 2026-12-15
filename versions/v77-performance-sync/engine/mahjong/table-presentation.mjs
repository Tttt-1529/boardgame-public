import {MOTION_PROFILE,MAHJONG_DEAL,MAHJONG_ACTION} from '../../public/tabletop-presence-timing.mjs';
import {mahjongActor,mahjongOptions,botMahjongAction,applySichuan} from './sichuan.mjs';
import {mahjongActionNotice} from './tile-art.mjs';
export function exchangeTriplet(hand,index){
 if(!hand[index])return[];const same=hand.map((t,i)=>({t,i})).filter(x=>x.t[0]===hand[index][0]&&x.i!==index);
 return same.length<2?[]:[index,...same.slice(0,2).map(x=>x.i)];
}
export function presentMahjong(before,next,id,action,now=Date.now()){
 const g=structuredClone(next),events=[];let until=now;
 const add=(kind,actor,duration,tile=null,label=null)=>{events.push({seq:events.length,kind,motionProfile:MOTION_PROFILE,actor,tile,label,startedAt:until,endsAt:until+duration,duration});until+=duration;};
 if(!before)add('deal',g.players[0].id,MAHJONG_DEAL.duration);
 else{
  if(action.type==='discard')add('discard',id,MAHJONG_ACTION.discard,action.tile);
  else if(action.type==='exchange'){add('exchange',id,MAHJONG_ACTION.exchange);if(g.phase!=='exchange')add('receive',id,MAHJONG_ACTION.receive);}
  else if(action.type==='missing')add('missing',id,MAHJONG_ACTION.missing,null,'定缺');
  const notice=mahjongActionNotice(before,g);if(notice&&['胡','碰','杠'].includes(notice.label))add(action.type==='win'?'win':action.type==='kong'?'kong':'pong',id,MAHJONG_ACTION.claim,g.lastDiscard?.tile??action.tile,notice.label);
  if(g.wall.length<before.wall.length&&g.lastDraw)add('draw',g.players[g.turn].id,MAHJONG_ACTION.draw);
 }
 const actor=mahjongActor(g),startedAt=until;
 const prior=before?structuredClone(before):null;if(prior)delete prior.presentation;
 g.presentation={version:3,before:prior,action:{...action},serial:(before?.presentation?.serial??0)+1,events,until,clock:actor?{id:actor,startedAt,deadline:startedAt+15000,duration:15000}:null};
 return g;
}
export function resumeMahjong(g,now=Date.now()){
 if(g.presentation?.version===3)return g;
 const next=structuredClone(g),id=mahjongActor(next);next.presentation={version:3,serial:0,events:[],until:now,clock:id?{id,startedAt:now,deadline:now+15000,duration:15000}:null};return next;
}
export function mahjongTimeoutAction(g,id){
 const options=mahjongOptions(g,id);
 if(g.phase==='playing')return options.find(a=>a.type==='discard'&&a.tile===g.lastDraw)??botMahjongAction(g,id);
 if(g.phase==='claim')return{type:'pass'};
 return botMahjongAction(g,id);
}
export function timedMahjongStep(g,id,action,now=Date.now()){
 if(now<(g.presentation?.until??0))throw Error('请等待桌上动作结束。');
 return presentMahjong(g,applySichuan(g,id,action),id,action,now);
}
export function advanceMahjongTimeout(g,now=Date.now()){
 const clock=g.presentation?.clock;
 if(g.phase==='finished'||!clock||now<clock.deadline)return{game:g,changed:false};
 const next=timedMahjongStep(g,clock.id,mahjongTimeoutAction(g,clock.id),now);
 return{game:next,changed:true};
}
