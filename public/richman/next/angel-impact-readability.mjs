// Original perimeter-only Angel impact stage. Geometry uses local CSS pixels.
// Feed face/floor/source/board anchors as projected without the focal crop;
// use focus for that same frame's camera, and strips in a fixed SVG layer.
// protectedRects are already screen-aligned; no rules or timing are mutated.
import {angelImpact} from './angel-expressive-rig.mjs';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{const u=clamp(x);return u*u*(3-2*u);};
const lerp=(a,b,k)=>a+(b-a)*k;
const pulse=(p,a,b,c)=>smooth((p-a)/(b-a))*(1-smooth((p-b)/(c-b)));
const palettes=Object.freeze({
 hit:Object.freeze({core:'#FFF1C9',edge:'#F8664E',glyph:'impact',label:'命中',stroke:2.2}),
 guard:Object.freeze({core:'#E9FFFD',edge:'#39BED2',glyph:'guard',label:'护盾抵挡',stroke:2.6})
});
const validPoint=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y);
const validRect=r=>validPoint(r)&&Number.isFinite(r?.width)&&r.width>0&&Number.isFinite(r?.height)&&r.height>0;
const grow=(r,n)=>({x:r.x-n,y:r.y-n,width:r.width+2*n,height:r.height+2*n});
export function angelReadableBeat(cue,motion){
 const target=cue?.target??(motion?.kind==='walk'?motion.actor:cue?.actor);
 if(!cue||!target||!Number.isFinite(cue.phase))return null;
 if(cue.key==='block')return {kind:'guard',target,id:cue.id,phase:clamp(cue.phase)};
 // Use the same 0.61 incoming-to-contact boundary as the recipient's pose.
 const impact=angelImpact(cue,target,motion);
 return impact?{kind:'hit',target,id:impact.id,phase:impact.progress}:null;
}
function inside(p,r,margin=0){
 return p.x>=r.x+margin&&p.x<=r.x+r.width-margin&&p.y>=r.y+margin&&p.y<=r.y+r.height-margin;
}
function pixel(p,f,viewport){
 const x=viewport.width*f.x*.01,y=viewport.height*f.y*.01;
 return {x:lerp(x,p.x,f.zoom),y:lerp(y,p.y,f.zoom)};
}
function rectAt(r,f,v){
 const p=pixel(r,f,v);return {...p,width:r.width*f.zoom,height:r.height*f.zoom};
}
function constrainFocus(wanted,points,view){
 const boundary={x:0,y:0,width:view.width,height:view.height};
 const margin=Math.min(11,view.width*.025,view.height*.025);
 if(points.some(p=>!inside(p,boundary,margin)))return {...wanted,zoom:1};
 if(points.every(p=>inside(pixel(p,wanted,view),boundary,margin)))return wanted;
 let low=1,high=wanted.zoom;
 for(let i=0;i<12;i++){
  const zoom=(low+high)*.5;
  if(points.every(p=>inside(pixel(p,{...wanted,zoom},view),boundary,margin)))low=zoom;else high=zoom;
 }
 return {...wanted,zoom:low};
}
// Liang-Barsky intersection in line-parameter space. Both viewport clipping
// and punched-out face/HUD masks use one geometric test, with stroke margins.
function section(a,b,r){
 const dx=b.x-a.x,dy=b.y-a.y;let lo=0,hi=1;
 for(const [p,q] of [[-dx,a.x-r.x],[dx,r.x+r.width-a.x],[-dy,a.y-r.y],[dy,r.y+r.height-a.y]]){
  if(p===0){if(q<0)return null;continue;}
  const t=q/p;
  if(p<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);
  if(lo>hi)return null;
 }
 return [lo,hi];
}
function punch(out,raw,clip,holes,alpha){
 const visible=section(raw.a,raw.b,clip);if(!visible)return;
 let spans=[visible];
 for(const r of holes){
  const hit=section(raw.a,raw.b,r);if(!hit)continue;
  spans=spans.flatMap(([l,h])=>hit[1]<=l||hit[0]>=h?[[l,h]]:
   [[l,Math.max(l,hit[0])],[Math.min(h,hit[1]),h]].filter(([i,j])=>j-i>1e-6));
 }
 const length=Math.hypot(raw.b.x-raw.a.x,raw.b.y-raw.a.y);
 for(const [l,h] of spans)if((h-l)*length>=4){
  const lerpP=t=>({x:lerp(raw.a.x,raw.b.x,t),y:lerp(raw.a.y,raw.b.y,t)});
  out.push({from:lerpP(l),to:lerpP(h),alpha,layer:raw.layer});
 }
}
export function sampleAngelImpactReadability({
 cue,motion,face,source,floor,viewport,baseFocus,protectedRects=[],boardAnchors=[],reduced=false,routeChoice=false
}={}){
 const beat=angelReadableBeat(cue,motion);
 if(!beat||routeChoice||!validRect(face)||!(viewport?.width>=40&&viewport?.height>=40))return null;
 const p=beat.phase,guard=beat.kind==='guard',palette=palettes[beat.kind];
 const neutral={zoom:1,x:50,y:50,beat:'overview'};
 const fader=pulse(p,0,guard?.20:.24,1);
 const alpha=reduced?.83:pulse(p,0,.18,.95)*.94;
 const faceCenter={x:face.x+face.width*.5,y:face.y+face.height*.5};
 // No virtual pan or crop in light motion; the same perspective is restored
 // after the beat in full motion and can never clip passed scoring/choice anchors.
 const baseline=!reduced&&validPoint(baseFocus)&&Number.isFinite(baseFocus.zoom)?{
  x:clamp(baseFocus.x,0,100),y:clamp(baseFocus.y,0,100),
  zoom:clamp(baseFocus.zoom,1,1.65),beat:baseFocus.beat??'overview'
 }:neutral;
 const desired=reduced||fader===0?baseline:{
  zoom:lerp(baseline.zoom,1+(guard?.075:.105),fader),
  x:lerp(baseline.x,clamp(faceCenter.x/viewport.width*100,12,88),fader),
  y:lerp(baseline.y,clamp(faceCenter.y/viewport.height*100,12,88),fader),
  beat:guard?'impact-guard':'impact-hit'
 };
 const points=boardAnchors.filter(validPoint).concat([
  {x:face.x,y:face.y},{x:face.x+face.width,y:face.y+face.height}
 ]);
 const focus=constrainFocus(desired,points,viewport),box=rectAt(face,focus,viewport);
 const center={x:box.x+box.width*.5,y:box.y+box.height*.5};
 const ground=validPoint(floor)?pixel(floor,focus,viewport):{x:center.x,y:box.y+box.height+15};
 const incoming=validPoint(source)?pixel(source,focus,viewport):null;
 const side=incoming&&Math.abs(incoming.x-center.x)>4?Math.sign(incoming.x-center.x):-1;
 const gap=clamp(box.width*.22,9,22);
 const arm=clamp(box.width*.34,9,20);
 const edge=guard?gap:gap+(reduced?0:10*p);
 const raw=[],line=(x,y,u,v,layer='perimeter')=>raw.push({a:{x,y},b:{x:u,y:v},layer});
 if(guard){
  // A double corner brace has visible topology even in grayscale; no sphere,
  // center stroke, tint, or leaf may cross the eyes or hide the actor.
  for(const s of [-1,1]){
   const x=center.x+s*(box.width*.5+edge),y=center.y;
   line(x,y-arm,x+s*arm*.55,y-arm*.54);
   line(x+s*arm*.55,y-arm*.54,x+s*arm*.55,y+arm*.56);
   line(x+s*arm*.55,y+arm*.56,x,y+arm);
   if(!reduced)line(x+s*(arm*.55+5),y-arm*.40,x+s*(arm*.55+5),y+arm*.40);
  }
 }else{
  // One-sided diagonal strokes point into, but stop well outside, the face.
  const x=center.x+side*(box.width*.5+edge+1),y=center.y;
  for(let k=0;k<(reduced?2:3);k++){
   line(x+side*(arm+5*k),y-17+12*k,x,y-7+9*k);
  }
 }
 // Ground parentheses are separate and never filled. Faces/labels are
 // excluded by the same mask even if the stage's projection is unusually low.
 for(const s of [-1,1]){
  const x=ground.x+s*(box.width*.55+12);
  line(x+s*5,ground.y-2,x+s*11,ground.y+2,'ground');
  line(x+s*11,ground.y+2,x+s*5,ground.y+6,'ground');
 }
 const strips=[];
 const clip={x:3,y:3,width:viewport.width-6,height:viewport.height-6};
 const holes=[grow(box,6),...protectedRects.filter(validRect).map(r=>grow(r,4))];
 if(alpha>.008)for(const segment of raw)punch(strips,segment,clip,holes,alpha);
 return {...beat,focus,strips,face:box,palette,reduced:!!reduced};
}
