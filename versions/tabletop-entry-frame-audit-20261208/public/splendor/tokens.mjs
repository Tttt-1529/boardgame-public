import * as G from './engine.mjs';
export const shapes={white:'M12 2 22 10 12 22 2 10Z M2 10H22 M12 2 7 10 12 22 17 10Z',blue:'M7 2H17L22 8V16L17 22H7L2 16V8Z M7 2 5 8 5 16 7 22 M17 2 19 8 19 16 17 22 M2 8H22 M2 16H22',green:'M6 2H18V22H6Z M6 2 10 7H14L18 2 M6 22 10 17H14L18 22 M10 7V17 M14 7V17',red:'M12 2 22 8 18 21H6L2 8Z M2 8H22 M12 2 8 8 12 21 16 8Z',black:'M12 2 21 7V17L12 22 3 17V7Z M3 7 12 11 21 7 M12 11V22',gold:'M12 2 15 8 22 9 17 14 18 21 12 18 6 21 7 14 2 9 9 8Z'};
export function stoneArt(color){
 if(!G.ALL_COLORS.includes(color))return '';
 const path='/splendor/gems-v2/'+color+'.webp';
 let asset=path;
 try{asset=globalThis.window?.top.boardPreparedGameArt?.(path)??path;}catch{}
 return '<img class="cut-stone" data-piece="'+color+'" src="'+asset+'" width="192" height="152" alt="" draggable="false">';
}
export function seatStones(tokens){
 return G.ALL_COLORS.map(color=>{
  const n=tokens[color]??0;
  return `<span class="seat-stone ${n?'':'is-empty'}" data-stone="${color}" role="img" aria-label="${G.LABELS[color]} ${n} 枚"><i>${stoneArt(color)}</i><b>${n}</b></span>`;
 }).join('');
}
export function gemsMissing(player,card,net=G.netCost(player,card)){
 const missing=G.COLORS.reduce((sum,color)=>sum+Math.max(0,net[color]-player.tokens[color]),0);
 return Math.max(0,missing-player.tokens.gold);
}
export function cardStockHint(player,card,{reserved=false,net=G.netCost(player,card)}={}){
 const gap=gemsMissing(player,card,net);
 if(reserved)return gap?'还缺'+gap+'枚':'可购买';
 if(gap)return '还缺 '+gap+' 枚';
 if(!G.total(net))return '免费可买';
 return G.payment(player,card).gold?'含黄金可买':'可购买';
}
export function gem(c,n='',small=false){
 const label=(G.LABELS[c]+' '+n).trim();
 return `<span class="gem carved-gem ${small?'small':''}" data-color="${c}" role="img" aria-label="${label}" title="${label}">${stoneArt(c)}${n}</span>`;
}

export function chipStack(c,n){const layers=Math.min(Math.max(n,0),6);return '<span class="gem-chip-stack '+(n?'':'empty-stack')+'" data-color="'+c+'" style="--layers:'+Math.max(1,layers)+';--stock-count:'+n+'" aria-hidden="true">'+Array.from({length:Math.max(1,layers)},(_,i)=>'<i class="chip-layer" style="--chip-index:'+i+'"></i>').join('')+'<span class="chip-face">'+stoneArt(c)+'</span></span>';}
export function ownedChip(c,n,{small=false}={}){return '<span class="owned-chip '+(small?'compact ':'')+(n?'':'no-chips')+'" data-owned-gem="'+c+'" role="img" aria-label="持有'+G.LABELS[c]+'筹码'+n+'枚">'+chipStack(c,n)+'<b class="owned-chip-count">'+n+'</b></span>';}
export function discountBadge(c,n){return '<span class="discount-card '+(n?'':'no-discount')+'" data-discount="'+c+'" role="img" aria-label="'+G.LABELS[c]+'永久折扣'+n+'">'+gem(c,'',true)+'<b>−'+n+'</b></span>';}
