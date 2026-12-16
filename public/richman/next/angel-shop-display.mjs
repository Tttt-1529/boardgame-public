import {CARDS} from './catalog.mjs';
import {shopCashPrice,shopOfferedCards} from './shop-terms.mjs';

export function angelShopShelf(game,map,myId){
 if(game?.mapId!=='angel'||game.phase!=='playing'||game.stage!=='choice'||game.motion||game.result||
    game.pending?.kind!=='shop'||game.actor!==myId||!Array.isArray(game.legalActions))return null;
 const me=game.players?.find(p=>p.id===myId),tile=me?.position;
 if(!me||me.bankrupt||map?.tiles?.[tile]?.type!=='shop')return null;
 const done=game.legalActions.find(a=>a.type==='done');
 if(!done)return null; // away/locked/read-only; never infer permission.
 const quote=shopCashPrice(game,me),allowed=new Map(game.legalActions.filter(a=>a.type==='shop').map(a=>[a.card,a]));
 const rows=[...new Set(shopOfferedCards(game))].filter(id=>Object.hasOwn(CARDS,id)).map(id=>{
  const [name,use,mark]=CARDS[id];
  return {id,name,use,mark,action:allowed.get(id)??null};
 });
 if(!rows.length)return null;
 const taken=me.hand?.length??me.cardCount??0;
 const state=rows.some(r=>r.action)?'available':taken>=12?'full':me.cash<quote?'funds':'locked';
 const notice={available:'买一张后结束回合，不买也可离开。',full:'手牌已满（12/12），本回合不能买。',funds:'手头现金不够，存款不会自动扣取。',locked:'暂不可购买，可继续当前回合。'};
 return {tile,rows,quote,cash:me.cash,taken,done,state,notice:notice[state]};
}

export function angelShopMarkup(shelf,{esc,opbtn,money}){
 if(!shelf)return '';
 const price=money(shelf.quote),canBuy=shelf.state==='available';
 const exit=()=>'<div class="angel-shop-exit">'+opbtn(shelf.done,'不买 · 结束回合')+'</div>';
 return '<section class="angel-shop-shelf" data-angel-shop="'+shelf.tile+'" data-shop-state="'+shelf.state+'" aria-label="补给柜">'+
  '<header class="angel-shop-header"><b>本店补给</b><span>现金 '+money(shelf.cash)+' · 手牌 '+shelf.taken+'/12</span></header>'+
  '<p class="angel-shop-notice">'+shelf.notice+'</p>'+(canBuy?'':exit())+'<ul>'+
  shelf.rows.map(r=>'<li data-shop-card="'+esc(r.id)+'"><span class="angel-shop-mark" aria-hidden="true">'+esc(r.mark)+'</span>'+
   '<div class="angel-shop-copy"><b>'+esc(r.name)+'</b><small>'+esc(r.use)+'</small></div>'+
   (r.action?opbtn(r.action,'<strong>'+price+'</strong><small>购买</small>','aria-label="购买'+esc(r.name)+'，现金 '+price+'"'):
    '<span class="angel-shop-quote"><strong>'+price+'</strong><small>暂不可买</small></span>')+'</li>').join('')+
  '</ul>'+(canBuy?exit():'')+'</section>';
}
