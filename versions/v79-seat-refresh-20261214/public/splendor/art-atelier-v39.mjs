import {developmentArt as fallbackArt} from './landscapes.mjs?v=home-kittens-effects-v23-20261117';
import {preparedGameArt} from '/asset-entry.mjs';

const framing={
  1:{white:75,blue:55,green:68,red:76,black:73},
  2:{white:58,blue:55,green:57,red:65,black:63},
  3:{white:53,blue:49,green:61,red:57,black:46},
};

export function developmentArt(card){
  const position=framing[card.tier]?.[card.color];
  if(position===undefined)return fallbackArt(card);
  const asset=preparedGameArt('/splendor/illustrations/cards/'+card.id+'.webp');
  return fallbackArt(card)+'<i class="development-illustration" data-illustration="'+card.id+'" aria-hidden="true" style="--art-image:url('+asset+');--art-position:'+(card.tier===1?Math.min(position,64):position)+'%"></i>';
}
