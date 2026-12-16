// Shared existing cash quote and legacy shelf. No order, price or rule change.
// The room remains the only source of enabled purchases.
const classic=Object.freeze(['build','remote','fortune','shield']);
const heat=Object.freeze(['launch','trap','shield']);
const island=Object.freeze([...classic,'tide']);
export function shopCashPrice(game,player,merchant=false){
 return Math.floor((merchant?340:600)*game.priceIndex*(game.settings.talents&&player.avatar===4?.8:1));
}
export function shopOfferedCards(game){
 return game.pending?.offer??(game.mode==='brawl'?heat:game.mapId==='angel'?island:classic);
}
