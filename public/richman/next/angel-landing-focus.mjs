// Terminal Angel walk camera in board-local CSS px. It never owns pitch,
// move progress, timeout, branch, camera state, or input. Always sample from
// the existing unmodified focus; feeding this output back would accumulate.
import {cleanFocus} from './angel-camera-focus.mjs';
const limit=(x,min=0,max=1)=>Math.max(min,Math.min(max,x));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=x=>{const t=limit(x);return t*t*t*(t*(6*t-15)+10);};
const span=(v,a,b)=>limit((v-a)/Math.max(.001,b-a));
const pointOK=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y);
const uiOK=m=>pointOK(m)&&m.width>0&&m.height>0&&Number.isFinite(m.width)&&Number.isFinite(m.height);
function rectEntry(p,dx,dy,r){
 let lo=0,hi=1;
 for(const [x,v,l,h] of [[p.x,dx,r.x,r.x+r.width],[p.y,dy,r.y,r.y+r.height]]){
  if(!v){if(x<l||x>h)return;continue;}
  const a=(l-x)/v,b=(h-x)/v;
  lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
  if(lo>hi)return;
 }
 return lo;
}
function safeZoom(focus,viewport,points,noGo){
 const {width:w,height:h}=viewport;
 const ox=focus.x*w/100,oy=focus.y*h/100;
 let allowed=1;const z=focus.zoom-1;
 for(const p of points.filter(pointOK)){
  const r=Number.isFinite(p.radius)?limit(p.radius,0,56):0;
  const inset=Math.min(w,h)*.012+r;
  if(p.x<inset||p.x>w-inset||p.y<inset||p.y>h-inset)return 1;
  const dx=z*(p.x-ox),dy=z*(p.y-oy);
  if(dx>0)allowed=Math.min(allowed,(w-inset-p.x)/dx);
  else if(dx<0)allowed=Math.min(allowed,(inset-p.x)/dx);
  if(dy>0)allowed=Math.min(allowed,(h-inset-p.y)/dy);
  else if(dy<0)allowed=Math.min(allowed,(inset-p.y)/dy);
  for(const box of noGo.filter(uiOK)){
   const pad=r+4,m={x:box.x-pad,y:box.y-pad,width:box.width+2*pad,height:box.height+2*pad};
   const t=rectEntry(p,dx,dy,m);
   if(t!==undefined)allowed=Math.min(allowed,Math.max(0,t-.005));
  }
 }
 return 1+z*limit(allowed);
}
const priorityKinds=new Set(['impact-hit','impact-guard','launch','trap-hit','block','fortune','fog','sprout','spirit','purchase','build','victory']);
export function sampleAngelLandingFocus({
 motion,now,baseFocus,foot,landing,viewport,anchors=[],safeUI=[],reduced=false,routeChoice=false,priorityCue=false
}={}){
 const base=cleanFocus(baseFocus);
 // Priority order: authoritative route (clear crop), light accessibility
 // (fixed framing), active foreground cue's own camera, then terminal walk.
 if(routeChoice)return {zoom:1,x:50,y:50,beat:'choose'};
 if(reduced)return {zoom:1,x:50,y:50,beat:'overview'};
 if(priorityCue===true||priorityKinds.has(typeof priorityCue==='string'?priorityCue:priorityCue?.key))return base;
 if(motion?.kind!=='walk'||!motion.path?.length||!Number.isFinite(now)||
  !pointOK(foot)||!pointOK(landing)||!Number.isFinite(viewport?.width)||!Number.isFinite(viewport?.height)||
  !(viewport.width>0&&viewport.height>0))return base;
 const {start,end}=motion,duration=end-start;
 if(!Number.isFinite(duration)||duration<=0||now<start||now>=end)return base;
 const declared=motion.cadence>0&&Number.isFinite(motion.cadence)?motion.path.length*motion.cadence:
  duration-(Number.isFinite(motion.land)?limit(motion.land,0,duration):0);
 const travel=limit(declared,.001,duration),cadence=travel/motion.path.length,t=now-start;
 const lead=Math.min(232,cadence*.94),begin=travel-lead;
 if(t<=begin)return base;
 const lock=travel-Math.min(72,cadence*.26);
 const merge=smooth(span(t,begin,lock));
 const point={x:mix(foot.x,landing.x,merge),y:mix(foot.y,landing.y,merge)};
 const x=mix(base.x,limit(point.x/viewport.width*100,10,90),merge);
 const y=mix(base.y,limit(point.y/viewport.height*100,10,90),merge);
 const settleFrom=travel-Math.min(cadence*.45,116);
 const settleGain=mix(.105,.081,merge)*(1-smooth(span(t,settleFrom,duration)));
 const zoom=1+mix(base.zoom-1,settleGain,merge);
 const target={zoom,x,y,beat:t<travel?'landing-brake':'landing-rest'};
 // Bound the whole segment traveled by these protected points, not just
 // their last positions, so a nearby title plate cannot be swept over.
 target.zoom=safeZoom(target,viewport,[foot,landing,...anchors],safeUI);
 return target;
}
