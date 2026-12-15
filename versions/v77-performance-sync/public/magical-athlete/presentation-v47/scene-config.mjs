import {RACERS as roster} from './roster.mjs';
import {TRACKS} from './rules.mjs';

export const RACERS=roster;
export const COURSES=TRACKS.map((t,i)=>({...t,theme:i?'storm':'garden'}));
const laneRadius=4.9,cornerSteps=8,straightSteps=11,cornerX=8.9;
const angleStep=Math.PI/cornerSteps;
const spacing=2*laneRadius*Math.sin(angleStep/2);
export function coordinate(index){
  if(index<=straightSteps)return {x:cornerX+(index-straightSteps)*spacing,z:-laneRadius};
  if(index>=straightSteps+cornerSteps)return {x:cornerX-(index-straightSteps-cornerSteps)*spacing,z:laneRadius};
  const angle=(index-straightSteps)*angleStep;
  return {x:cornerX+laneRadius*Math.sin(angle),z:-laneRadius*Math.cos(angle)};
}
export function arrowHeading(index,steps,project=point=>point){
 if(!steps)return 0;
 const from=project(coordinate(index)),next=project(coordinate(index+Math.sign(steps)));
 return Math.atan2(next.z-from.z,next.x-from.x)+Math.PI/2;
}
export function tileAt(c,i){
  if(!i)return 'start';
  if(i===c.finish)return 'finish';
  if(c.trip.includes(i))return 'relay';
  if(c.stars.includes(i))return 'star';
  if(c.arrows[i])return c.arrows[i]>0?'boost':'mud';
  return 'plain';
}
