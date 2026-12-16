import {ANGEL_REMOTE_CONTACT} from './angel-remote-dial.mjs';
import {matchLook} from './ownership.mjs';
const bank=Object.freeze({
 shield:Object.freeze({name:'护盾',motif:'bastion',tone:'#B7DCE2',ink:'#274B57',rim:'#3B767E',activation:.34}),
 reverse:Object.freeze({name:'转向',motif:'switchback',tone:'#E0D5ED',ink:'#573F68',rim:'#866897',activation:.37}),
 remote:Object.freeze({name:'定点骰',motif:'remote-dial',tone:'#CCD9C6',ink:'#315258',rim:'#A98959',activation:ANGEL_REMOTE_CONTACT}),
 audit:Object.freeze({name:'查账卡',motif:'ledger',tone:'#F1D6A8',ink:'#6D5231',rim:'#AD804C',activation:.38}),
});
const scope=(v,a,b)=>Math.max(a,Math.min(b,v));
const ramp=(t,a,b)=>{const u=scope((t-a)/(b-a),0,1);return u*u*(3-2*u);};
export function angelCardCue(g,cue){
 const m=g?.motion,card=m?.card,s=Object.hasOwn(bank,card)?bank[card]:null;
 if(g?.mapId!=='angel'||m?.kind!=='effect'||!s||m.serial!==cue?.id||m.actor!==cue.actor||m.fx?.key!==cue.key||
    cue.variant==='blocked'||!Number.isFinite(cue.phase)||cue.phase<0||cue.phase>=1||!Array.isArray(g.players))return null;
 const player=g.players.find(p=>p.id===m.actor);
 if(!player||player.bankrupt||card==='audit'&&(!(cue.amount>0)||!g.players.some(p=>p.id===cue.target&&p.id!==player.id)))return null;
 const point=card==='remote'&&Number.isInteger(cue.value)&&cue.value>=1&&cue.value<=6&&m.fx.value===cue.value?cue.value:null;
 if(card==='remote'&&point===null)return null;
 const look=matchLook(g.players,player);
 return {type:card,...s,actor:player.id,nameOfActor:player.name,slot:player.id==='lord'?5:g.players.indexOf(player)+1,label:look.label,color:look.color,phase:cue.phase,serial:m.serial,...(point!==null?{point}:{})};
}
export function sampleAngelCardBeat(t){
 if(!Number.isFinite(t)||t<.058||t>=.91)return null;
 const stage=t<.19?'hand':t<.30?'open':t<.66?'read':'resolve';
 return {stage,move:ramp(t,.18,.36),in:ramp(t,.058,.14),out:1-ramp(t,.67,.91)};
}
export function angelCardTitle(card){return card?String(card.label)+(card.label==='主'?'':'号')+' '+Array.from(card.nameOfActor??'').slice(0,13).join('')+' · '+card.name+(card.point?' · '+card.point+' 点':''):'';}

// On a renderer missing whole phases, prioritize the readable object instead
// of a single thumbnail at the hand. No simulation/ordinary FX time is touched.
export function makeAngelCardClock(){
 let last=null;
 function clear(){last=null;}
 function read({game,cue,now,frameGap=0,enabled=true}={}){
  const m=game?.motion;
  if(!enabled||!game||game.phase!=='playing'||!Number.isFinite(now)){clear();return null;}
  if(cue){
   if(last?.card.serial!==cue.serial||last.card.actor!==cue.actor)last={card:cue,end:m.end,round:game.round,seen:false,phase:null,readFloor:0,profile:''};
   const advances=last.phase!==cue.phase;last.phase=cue.phase;
   // Audit must identify the payer/recipient even when the renderer gets
   // one pass before cash settlement. It leads with a fully readable ledger.
   if(!last.seen&&cue.type==='audit'&&cue.phase<.395){last.readFloor=.395;last.profile='receipt-priority';}
   if(!last.seen&&advances&&frameGap>=82&&cue.phase>=.055&&(cue.phase<.30||cue.phase>=.66)){
    last.readFloor=.395;last.profile='slow-frame';
    if(cue.phase>=.66)return {...cue,phase:.62,catchUp:last.profile};
   }
   return cue.phase<last.readFloor?{...cue,phase:last.readFloor,catchUp:last.profile}:cue;
  }
  if(!last||m||game.actor!==last.card.actor||game.round!==last.round||game.stage!=='turn'||now<last.end||now>last.end+540){clear();return null;}
  return last.seen?null:{...last.card,phase:.448,catchUp:'end-frame'};
 }
 function shown(card,proof){if(last&&last.card.serial===card?.serial&&proof?.stage==='read')last.seen=true;}
 return {read,shown,clear};
}
