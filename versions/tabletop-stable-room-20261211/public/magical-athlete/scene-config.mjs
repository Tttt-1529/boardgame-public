import {RACERS as roster} from './roster.mjs';
import {TRACKS} from './rules.mjs';
export const RACERS=roster;
export const COURSES=TRACKS.map((t,i)=>({...t,theme:i?'canyon':'meadow',boost:Object.keys(t.arrows).map(Number).filter(n=>t.arrows[n]>0),mud:Object.keys(t.arrows).map(Number).filter(n=>t.arrows[n]<0),star:t.stars,relay:t.trip}));
// Reuse the original diorama renderer, with the base game's two long straights.
export function coordinate(i){if(i<=12)return{x:-12+i*2,z:-5.8};if(i<=15)return{x:12,z:-5.8+(i-12)*3.87};return{x:12-(i-15)*1.72,z:5.8};}
export function tileAt(c,i){if(!i)return'start';if(i===c.finish)return'finish';if(c.trip.includes(i))return'relay';if(c.stars.includes(i))return'star';if(c.arrows[i])return c.arrows[i]>0?'boost':'mud';return'plain';}
