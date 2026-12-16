// A passing actor can be hidden by three different layers: the ownership seal,
// the card booth (separate geometry) and foreground SVG ink. All coordinates
// are from this frame. The room, camera, ownership and hit surfaces don't move.
import {BOARD_UNIT,framing,projectTile} from './board-projection.mjs';
const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=v=>{const u=clamp(v);return u*u*(3-2*u);};
const ok=Number.isFinite;
export function streetSubject({root,head,scale,pitch}={}){
 if(!root||!head||![root.x,root.y,root.z,head.x,head.y,head.z,scale,pitch].every(ok)||scale<=0||pitch<40||pitch>=50.1)return null;
 const f=framing(pitch);
 const point=(v,dy)=>[550+v.x/BOARD_UNIT,370+f.down+(v.z*f.sin-(v.y+dy)*f.cos)/BOARD_UNIT];
 return {foot:point(root,.30*scale),face:point(head,.09*scale),root,scale,pitch,tan:f.sin/f.cos};
}

// The shop model is separate from the ownership geometry; the teal
// canopy is .85 wide on each side and 1.462 above its base. Account
// for the rotated overhang without changing any adjacent dwelling.
// This is a spatial feather, not a timer. A missed animation frame can
// neither leave the shop down nor cause a delayed obstructed step.
export function streetSlice(site,subject,motion,now){
 if(!subject||!Array.isArray(site?.position)||!site.position.every(ok)||site.position.length!==3||
    motion?.kind!=='walk'||!motion.path?.length||!ok(now)||!(now>=motion.start&&now<motion.end))return null;
 const {root,scale,tan}=subject,[x,y,z]=site.position;
 const dx=Math.abs(root.x-x),dz=root.z-z;
 const side=smooth((.79+.39*scale-dx)/.39);
 const front=smooth((.82+.16*scale-dz)/.64);
 if(!side||!front)return null;
 const fall=Math.max(0,-.70-dz);
 const ray=root.y+.32*scale+fall*tan;
 // A turn starting or ending on the shop needs the open counter at
 // rest. Stay inside the authored step window, including its last settle.
 const enter=motion.from===site.tile?smooth((now-motion.start)/95):1;
 const exit=motion.path.at(-1)===site.tile?smooth((motion.end-now)/145):1;
 const strength=side*front*smooth((y+1.462+.025-ray)/.62)*enter*exit;
 if(strength<.01)return null;
 return {tile:site.tile,strength};
}

function near(s,x,y){
 const [a,b]=s.face,[c,d]=s.foot,dx=c-a,dy=d-b;
 const u=clamp(((x-a)*dx+(y-b)*dy)/Math.max(.0001,dx*dx+dy*dy));
 return Math.hypot(x-a-u*dx,y-b-u*dy);
}
export function streetInk(tile,owned,threat,subject){
 if(!subject||threat||!owned&&tile?.type!=='shop')return null;
 const [x,y]=projectTile(tile,subject.pitch);
 if(Math.abs(subject.foot[0]-x)>76||Math.abs(subject.foot[1]-y)>126)return null;
 const r=15.5*subject.scale;
 if(!owned){
  const shade=smooth((r+11-near(subject,x,y+16))/10);
  if(shade<.02)return null;
  return {id:tile.id,ink:+(.86*(1-shade)).toFixed(2)};
 }
 // Keep the owner and story number together on the far side of their
 // own lot. Splitting the two or pushing the seal outward can place it
 // over the sea or on the neighbouring shop. Never fade either one.
 const a=near(subject,x-18,y+14),b=near(subject,x+22,y+14);
 if(a>r+7&&b>r+3)return null;
 return {id:tile.id,dock:a<=b?26:-26};
}
export function createStreetInk(){
 let last=null,key='',marked=[];
 function style(el,name,value){
  marked.push([el,name,el.style.getPropertyValue(name),el.style.getPropertyPriority(name)]);
  el.style.setProperty(name,value);
 }
 function clear(){
  for(const [el,name,value,priority] of marked){
   if(value)el.style.setProperty(name,value,priority);
   else el.style.removeProperty(name);
  }
  marked=[];key='';last=null;
 }
 function show(host,rows){
  if(!rows.length){if(last)clear();return;}
  const svg=host?.querySelector('svg.board'),stamp=JSON.stringify(rows);
  if(last===svg&&stamp===key)return;
  clear();if(!svg)return;
  last=svg;key=stamp;
  for(const row of rows){
   const tile=svg.querySelector('[data-tile="'+row.id+'"]');
   if(!tile)continue;
   const el=tile.querySelector('.tile-kind');
   if(el&&ok(row.ink))style(el,'opacity',String(row.ink));
   if(row.dock){
    const a=tile.querySelector('.tile-owner-mark'),b=tile.querySelector('.tile-level');
    if(a)style(a,'transform','translate('+row.dock+'px,0px)');
    if(b){style(b,'transform','translateX('+(row.dock-22)+'px)');style(b,'pointer-events','none');}
   }
  }
 }
 return {show,clear};
}
