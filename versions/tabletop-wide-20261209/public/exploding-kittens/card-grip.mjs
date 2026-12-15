function rotate(x,y,degrees){
 const angle=degrees*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle);
 return {x:x*cos-y*sin,y:x*sin+y*cos};
}
// Upper center toe where the paw supports a card from underneath.
export const THUMB=Object.freeze({x:64,y:45});
export function cardGrip(x,y,width,height,angle,{side=0,bottom=.49}={}){
 const at=rotate(side*width*.43,height*bottom,angle);
 return {x:x+at.x,y:y+at.y};
}
export function placeGrip(el,contact,width,rotation,{mirror=false}={}){
 el.style.left=contact.x+'px';
 el.style.top=contact.y+'px';
 el.style.width=width+'px';
 el.style.height=width*200/130+'px';
 el.style.transformOrigin='0 0';
 el.style.transform='rotate('+rotation+'deg) '+(mirror?'scaleX(-1) ':'')+'translate('+(-THUMB.x*width/130)+'px,'+(-THUMB.y*width/130)+'px)';
}
export function cardGeometry(el){
 const b=el?.getBoundingClientRect();
 if(!b?.width||!b.height)return null;
 let angle=0,scale=1;
 const style=getComputedStyle(el);
 if(style.transform!=='none'){
  const m=new DOMMatrixReadOnly(style.transform);angle=Math.atan2(m.b,m.a)*180/Math.PI;scale=Math.hypot(m.a,m.b);
 }
 return {x:b.left+b.width/2,y:b.top+b.height/2,w:(el.offsetWidth||b.width)*scale,h:(el.offsetHeight||b.height)*scale,angle};
}
export const mix=(a,b,t)=>a+(b-a)*t;
export const clamp=t=>Math.max(0,Math.min(1,t));
export function ease(t){t=clamp(t);return t*t*(3-2*t);}
export function poseBetween(a,b,t,lift=0){
 const q=ease(t);
 return{x:mix(a.x,b.x,q),y:mix(a.y,b.y,q)-Math.sin(Math.PI*q)*lift,w:mix(a.w,b.w,q),h:mix(a.h,b.h,q),angle:mix(a.angle??0,b.angle??0,q)};
}
export function visibleRevealPoint(point,origin={x:0,y:0}){
 const marginX=Math.min(88,innerWidth/2),marginY=Math.min(110,innerHeight/2);
 return {
  x:Math.max(marginX,Math.min(innerWidth-marginX,point.x+origin.x))-origin.x,
  y:Math.max(marginY,Math.min(innerHeight-marginY,point.y+origin.y))-origin.y
 };
}
export function observedDrawStop(deck,avatar,drawFrom,origin){
 const x=deck.x+(drawFrom==='bottom'?10:0),y=deck.y+(drawFrom==='bottom'?9:0);
 return visibleRevealPoint({x:mix(x,avatar.x,.76),y:mix(y,avatar.y,.76)},origin);
}
