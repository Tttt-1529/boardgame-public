import {CARDS,player,legalActions} from './engine.mjs';
const white=t=>['taco','melon','potato','rainbow','beard'].includes(t);
export function handIntent(v,id,current,selection,card,{pair=false}={}){
 const hand=player(v,id)?.hand??[];if(!hand.includes(card))return{kind:'none'};
 const type=CARDS[card].type,same=hand.filter(c=>CARDS[c].type===type),selected=selection?.cards??(selection?.card?[selection.card]:[]);
 const inspect=(message,armed=false)=>({kind:'inspect',pick:{cards:white(type)&&same.length>=2?same.slice(0,2):[card],armed},message});
 if(v.pending?.kind==='give'&&v.pending.id===id)return{kind:'action',action:{type:'give',card}};
 // An alternative card cancels targeting without accidentally playing the replacement.
 if(selection){if(!selected.includes(card))return inspect(undefined,true);return{kind:'none'};}
 if(current?.armed&&!current.cards.includes(card))return inspect(undefined,true);
 const actions=legalActions(v,id),canAct=actions.some(a=>a.type==='draw');
 if(pair||white(type)){
  if(same.length<2)return inspect('同名牌不足两张，不能作为对子打出。');
  if(!canAct)return inspect('还没有轮到你，可以先查看手牌。');
  const next={mode:'pair',cards:same.slice(0,2)};if(!targetChoices(v,id,next).length)return inspect('没有持牌的可选对手。');return{kind:'target',pick:{cards:same.slice(0,2)},selection:next};
 }
 if(type==='nope'){
  if(!actions.some(a=>a.type==='nope'))return inspect('现在没有可反制的效果，不会反制你自己。');
  return{kind:'action',action:{type:'nope',card}};
 }
 if(!actions.some(a=>a.type==='play'&&CARDS[a.card]?.type===type))return inspect(type==='defuse'?'拆弹会在抽到炸弹时自动使用。':'还没有轮到你出这张牌。');
 if(type==='favor'||type==='swap'||type==='redirect')return{kind:'target',pick:{cards:[card]},selection:{mode:'play',card}};
 return{kind:'action',action:{type:'play',card}};
}
export function targetChoices(v,id,selection){
 if(!selection)return[];
 const swap=selection.mode==='play'&&['swap','redirect'].includes(CARDS[selection.card]?.type);
 return v.players.filter(p=>p.id!==id&&p.alive&&(swap||p.handCount>0));
}

