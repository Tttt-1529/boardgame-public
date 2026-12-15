import {choreography} from "./choreography.mjs?v=home-kittens-effects-v23-20261117";
import {chipStack,cardStockHint} from "./tokens.mjs?v=home-kittens-effects-v23-20261117";
import {CARDS,total} from "./engine.mjs?v=home-kittens-effects-v23-20261117";

// Follow the table's existing animation clock. Neither room state nor the
// animation renderer takes input from this display.
export function followMotionBalances(event,players,viewer){
 const layer=document.querySelector('.splendor-motion-layer[data-motion="'+CSS.escape(event.id)+'"]');
 const actor=players.find(player=>player.id===event.actor);
 const {tokens}=choreography(event);
 if(!layer||!actor||!tokens.length)return ()=>{};
 const seat='[data-seat="'+CSS.escape(actor.id)+'"]';
 const publicSeat=document.querySelector('.atelier-seat'+seat);
 const guild=viewer===actor.id?document.querySelector('.guild-panel'+seat):null;
 const publicGems=[...publicSeat?.querySelectorAll('.seat-stone[data-stone]')??[]];
 const guildGems=[...guild?.querySelectorAll('[data-owned-gem]')??[]];
 const walletTotal=guild?.querySelector('[data-wallet-total]');
 const prices=guild?[...document.querySelectorAll('.market .dev-card[data-card],.guild-panel .reserve-mini[data-card]')]:[];
 const textBefore=new Map(),classBefore=new Map(),ariaBefore=new Map(),pileBefore=new Map();
 const setText=(node,text)=>{
  if(!node||node.textContent===text)return;
  if(!textBefore.has(node))textBefore.set(node,node.textContent);
  node.textContent=text;
 };
 let lastStage='';
 const update=()=>{
  const elapsed=Number(layer.dataset.elapsed);
  if(!Number.isFinite(elapsed))return;
  const uses=tokens.map(token=>elapsed>=token.releaseAt?2:elapsed>=token.pickAt?1:0);
  const stage=uses.join('');
  if(stage===lastStage)return;
  lastStage=stage;
  const balance={...actor.tokens};
  for(const [i,token]of tokens.entries()){
   if(uses[i]>0&&token.from.startsWith('own:'))balance[token.color]-=token.count;
   if(uses[i]===2&&token.to.startsWith('own:'))balance[token.color]+=token.count;
  }
  for(const gem of publicGems){
   const count=balance[gem.dataset.stone];
   setText(gem.querySelector('b'),String(count));
   if(!classBefore.has(gem))classBefore.set(gem,gem.classList.contains('is-empty'));
   gem.classList.toggle('is-empty',!count);
   const label=gem.getAttribute('aria-label');
   if(label){
    if(!ariaBefore.has(gem))ariaBefore.set(gem,label);
    gem.setAttribute('aria-label',label.replace(/\d+(?=\s*枚)/,String(count)));
   }
  }
  // The original player carries a reserved card's gold on its back.
  // Its gold count lands with the card.
  for(const pile of guildGems){
   const color=pile.dataset.ownedGem,count=balance[color],counter=pile.querySelector('.owned-chip-count');
   if(!counter||Number(counter.textContent)===count)continue;
   if(!pileBefore.has(pile))pileBefore.set(pile,{html:pile.innerHTML,empty:pile.classList.contains('no-chips')});
   const stack=pile.querySelector('.gem-chip-stack');
   if(stack)stack.outerHTML=chipStack(color,count);
   counter.textContent=String(count);
   pile.classList.toggle('no-chips',!count);
  }
  setText(walletTotal,String(total(balance)));
  const holder={...actor,tokens:balance};
  for(const card of prices){
   const info=CARDS[card.dataset.card];
   if(info)setText(card.querySelector('[data-card-stock-hint]'),cardStockHint(holder,info,{reserved:card.classList.contains('reserve-mini')}));
  }
 };
 const observer=new MutationObserver(update);
 observer.observe(layer,{attributes:true,attributeFilter:['data-elapsed']});
 update();
 return ()=>{
  observer.disconnect();
  for(const [node,text]of textBefore)node.textContent=text;
  for(const [node,empty]of classBefore)node.classList.toggle('is-empty',empty);
  for(const [node,label]of ariaBefore)node.setAttribute('aria-label',label);
  for(const [node,saved]of pileBefore){node.innerHTML=saved.html;node.classList.toggle('no-chips',saved.empty);}
 };
}
