import {coordinate} from './scene-config.mjs';

const clamp=n=>Math.min(1,Math.max(0,n));
const smooth=n=>n*n*(3-2*n);
function simultaneous(a,b){
  if(a.id===b.id||a.kind!==b.kind)return false;
  return a.kind==='warp' ? a.from===b.to&&a.to===b.from : a.from===b.from&&a.to===b.to;
}

export function makeSequence(events,available){
  const groups=[];
  for(const event of events){
    if(event.from===event.to)continue;
    const last=groups.at(-1);
    if(last&&last.every(other=>simultaneous(event,other)))last.push(event);
    else groups.push([event]);
  }
  const weights=groups.map(([e])=>e.kind==='warp'?370:e.kind==='bump'?300:Math.min(820,185+Math.abs(e.to-e.from)*88));
  const total=weights.reduce((sum,n)=>sum+n,0);
  const duration=Math.min(available,total);
  let elapsed=0;
  const factor=duration/(total||1);
  const steps=groups.map((events,i)=>{
    const start=elapsed;
    elapsed+=weights[i]*factor;
    return {start,end:elapsed,events};
  });
  return {steps,duration};
}
function frameAt(e,p,lane){
  if(e.kind==='warp'){
    const point=coordinate(p<.5?e.from:e.to);
    return {...point,style:'warp',height:0,scale:Math.max(.035,Math.abs(Math.cos(Math.PI*p))),yaw:.28,progress:p,offsetX:lane,offsetZ:0};
  }
  const length=Math.abs(e.to-e.from),direction=Math.sign(e.to-e.from);
  const travel=clamp(p)*length,start=Math.min(length-1,Math.floor(travel)),u=travel-start;
  const a=coordinate(e.from+start*direction),b=coordinate(e.from+(start+1)*direction);
  const dx=b.x-a.x,dz=b.z-a.z,t=u*.72+smooth(u)*.28;
  const bounce=Math.sin(Math.PI*u),bumped=e.kind==='bump';
  return {x:a.x+dx*t,z:a.z+dz*t,height:bounce*(bumped?.63:e.sticky?.15:direction<0?.25:.41),yaw:Math.atan2(dx,dz),
    progress:p,style:direction<0?'recoil':e.sticky?'sticky':'walk',scale:bumped?1+.10*bounce:1,offsetX:lane,offsetZ:0};
}
export function sampleSequence(sequence,elapsed,initial){
  const positions={...initial},walks=new Map();
  for(const {start,end,events} of sequence.steps){
    if(elapsed<start)break;
    if(elapsed>=end){
      for(const e of events)positions[e.id]=e.to;
      continue;
    }
    const p=clamp((elapsed-start)/(end-start));
    events.forEach((e,i)=>walks.set(e.id,frameAt(e,p,events.length>1?(i-(events.length-1)/2)*.50:0)));
    const warp=events[0].kind==='warp';
    const point=warp?events[0][p<.5?'from':'to']:events[0].to;
    return {positions,walks,effect:{at:point,age:warp?(.5-Math.abs(p-.5))*1.8:Math.max(0,(p-.78)/.22),kind:warp?'warp':'land',
      visible:warp||p>=.78,push:events[0].kind==='bump'}};
  }
  return {positions,walks,effect:null};
}
