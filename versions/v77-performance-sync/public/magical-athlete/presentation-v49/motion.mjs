import {coordinate} from './scene-config.mjs';

const clamp=n=>Math.min(1,Math.max(0,n));
const smooth=n=>n*n*(3-2*n);
const fallen={offsetX:0,lift:.33,yaw:0,lean:-Math.PI/2,hop:0,ground:1};

export function tripPose(tripped,cue){
  if(cue?.kind==='slip'){
    const p=clamp(cue.progress);
    if(p===1)return fallen;
    const t=clamp(p/.43),fall=1-(1-t)*(1-t);
    return {
      offsetX:0,
      lift:fallen.lift*fall,
      hop:0,
      ground:smooth(clamp(p/.16)),
      yaw:0,
      lean:fallen.lean*fall,
    };
  }
  if(cue?.kind==='recover'){
    const rest=1-smooth(clamp(cue.progress));
    return {...fallen,lift:fallen.lift*rest,lean:rest?fallen.lean*rest:0,ground:smooth(clamp(rest/.28))};
  }
  return tripped?fallen:null;
}

// Reused models resolve this pose independently of the previous frame.
export function poseTripBody(body,pose){
  body.position.x=pose?.offsetX??0;
  body.rotation.y=pose?.yaw??0;
  if(pose){
    body.position.y=pose.lift;
    body.rotation.z=pose.lean;
  }
}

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
  const stride=e.style==='stride',rocket=e.style==='rocket',kicked=e.style==='kick';
  const airborne=stride?clamp((p-.18)/.58):rocket?clamp((p-.13)/.76):p;
  const advance=stride?smooth(airborne):rocket?1-(1-airborne**1.6)**1.8:p;
  const slipStart=e.slipAt==null?Infinity:Math.abs(e.slipAt-e.from);
  const distance=advance*length,sliding=distance>=slipStart;
  const remaining=length-slipStart;
  const glide=sliding&&remaining>0?clamp((distance-slipStart)/remaining):0;
  const travel=sliding?slipStart+remaining*(1-(1-glide)**1.32):distance;
  const start=Math.min(length-1,Math.floor(travel)),u=travel-start;
  const a=coordinate(e.from+start*direction),b=coordinate(e.from+(start+1)*direction);
  const dx=b.x-a.x,dz=b.z-a.z,t=u*.72+smooth(u)*.28;
  const bumped=e.kind==='bump',bounce=Math.sin(Math.PI*p);
  const flight=!sliding?(rocket?.90*Math.sin(Math.PI*airborne):stride?(e.sticky?.25:.58)*Math.sin(Math.PI*airborne):e.style==='blimp'?.28*bounce:0):0;
  const strideDistance=sliding?0:travel;
  const contact=e.contacts?.reduce((force,tile)=>Math.max(force,Math.max(0,1-Math.abs(travel-Math.abs(tile-e.from))/.68)),0)??0;
  return {x:a.x+dx*t,z:a.z+dz*t,height:flight+(bumped?.27*bounce:0),yaw:Math.atan2(dx,dz),
    progress:p,distance:strideDistance,retreat:direction<0,style:sliding?'slide':bumped?'bump':stride?'stride':rocket?'rocket':kicked?'kick':e.sticky?'sticky':direction<0?'recoil':'walk',
    stride:airborne,sticky:e.sticky,contact,from:e.from,to:e.to,slipAt:sliding?e.slipAt:null,
    trail:sliding?'slide':e.style,wind:e.wind,scale:1,offsetX:lane,offsetZ:0};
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
    const paths=new Map();
    for(const event of events){
      const key=event.from+':'+event.to;
      const path=paths.get(key)??[];
      path.push(event);
      paths.set(key,path);
    }
    for(const path of paths.values()){
      path.forEach((event,i)=>walks.set(event.id,frameAt(event,p,(i-(path.length-1)/2)*.50)));
    }
    const warp=events[0].kind==='warp';
    const point=warp?events[0][p<.5?'from':'to']:events[0].to;
    return {positions,walks,effect:{at:point,age:warp?(.5-Math.abs(p-.5))*1.8:Math.max(0,(p-.78)/.22),kind:warp?'warp':'land',
      visible:warp||p>=.78,push:events[0].kind==='bump'}};
  }
  return {positions,walks,effect:null};
}

export function playbackRunners(runners,previous,moving,bites,biteIndex){
 const pendingVictims=new Set(bites.slice(Math.max(0,biteIndex)).map(bite=>bite.target));
 return runners.filter(runner=>runner.id===bites[biteIndex]?.id||pendingVictims.has(runner.id)||!runner.out||moving&&previous.some(old=>old.id===runner.id&&!old.out&&!old.place));
}
