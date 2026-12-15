import {RACERS as roster} from './roster.mjs';
import {TRACKS} from './rules.mjs';

export const RACERS=roster;
export const COURSES=TRACKS.map((t,i)=>({...t,theme:i?'storm':'garden'}));
export function coordinate(index){
  if(index<=12)return {x:-12.55+index*1.97,z:-5.55};
  if(index>=16)return {x:11.09-(index-16)*1.69,z:5.55};
  const angle=(index-12)*Math.PI/4;
  return {x:11.09+3.15*Math.sin(angle),z:-5.55*Math.cos(angle)};
}
export function tileAt(c,i){
  if(!i)return 'start';
  if(i===c.finish)return 'finish';
  if(c.trip.includes(i))return 'relay';
  if(c.stars.includes(i))return 'star';
  if(c.arrows[i])return c.arrows[i]>0?'boost':'mud';
  return 'plain';
}

