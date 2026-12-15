// Pure screen-space geometry. A canonical right hand rotates, never mirrors, for every seat.
const clamp=n=>Math.max(0,Math.min(1,n));
const ease=n=>{const t=clamp(n);return t*t*(3-2*t);};
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const squeeze=(f,release)=>ease((f-.13)/.11)*(1-ease((f-release)/.14));
export function handAxis(seat,center){
 const dx=center.x-seat.x,dy=center.y-seat.y,length=Math.hypot(dx,dy)||1;
 const x=dx/length,y=dy/length;
 return{x,y,angle:Math.atan2(y,x)*180/Math.PI+90};
}
export function knockSpot(seat,axis){
 const right={x:-axis.y,y:axis.x},front=Math.abs(axis.x)*seat.w/2+Math.abs(axis.y)*seat.h/2;
 const side=Math.abs(right.x)*seat.w/2+Math.abs(right.y)*seat.h/2;
 // The player's right-front felt, beyond their HUD/cards instead of knocking on the hole cards.
 return{x:seat.x+axis.x*front*.45+right.x*(side+52),y:seat.y+axis.y*front*.45+right.y*(side+52)};
}
export function carryHandPose({owner,from,to,axis,f}){
 const q=ease((f-.24)/.52),position=mix(from,to,q),rest={x:owner.x-axis.x*88,y:owner.y-axis.y*88};
 // Approach and retreat belong to the ACTOR'S table edge, not always the bottom of the screen.
 const hand=f<.24?mix(rest,from,ease(f/.24)):f<.76?position:mix(to,rest,ease((f-.76)/.24));
 return{position,hand,angle:axis.angle,grip:squeeze(f,.76),carrying:f>=.24&&f<.76,opacity:clamp(Math.min(f*10,(1-f)*10))};
}
export function knockHandPose({owner,target,axis,f}){
 const rest={x:owner.x-axis.x*88,y:owner.y-axis.y*88};
 const point=f<.24?mix(rest,target,ease(f/.24)):f>.76?mix(target,rest,ease((f-.76)/.24)):target;
 const tap=f>.24&&f<.76?Math.abs(Math.sin((f-.24)/.52*2*Math.PI))*5:0;
 return{x:point.x+axis.x*tap,y:point.y+axis.y*tap,angle:axis.angle,opacity:clamp(Math.min(f*10,(1-f)*10))};
}
// Cards are held between pickup and release, then travel on their own to the muck.
export function foldHandPose({owner,from,to,axis,f}){
 const release=mix(from,to,.34),rest={x:owner.x-axis.x*88,y:owner.y-axis.y*88};
 const hand=f<.24?mix(rest,from,ease(f/.24)):f<.48?mix(from,release,ease((f-.24)/.24)):mix(release,rest,ease((f-.48)/.52));
 const card=f<.48?hand:mix(release,to,ease((f-.48)/.28));
 return{hand,card,angle:axis.angle,grip:squeeze(f,.48),held:f>=.24&&f<.48,inFlight:f>=.24&&f<.76,opacity:clamp(Math.min(f*10,(1-f)*10))};
}
