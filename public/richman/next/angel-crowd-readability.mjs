import {SEAT_LOOK} from './ownership.mjs';

const finite=n=>Number.isFinite(n);
const rect=r=>r&&[r.x,r.y,r.width,r.height].every(finite)&&r.width>0&&r.height>0?r:null;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const box=(x,y,width,height)=>({x,y,width,height});
const expand=(r,p)=>box(r.x-p,r.y-p,r.width+2*p,r.height+2*p);
const cross=(a,b)=>Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x))*
 Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y));
function union(all){
 let x=Infinity,y=Infinity,right=-Infinity,bottom=-Infinity;
 for(const r of all){x=Math.min(x,r.x);y=Math.min(y,r.y);right=Math.max(right,r.x+r.width);bottom=Math.max(bottom,r.y+r.height);}
 return box(x,y,right-x,bottom-y);
}
const near=(a,b,threshold)=>!!a&&!!b&&cross(a,b)/Math.min(a.width*a.height,b.width*b.height)>=threshold;
const visible=(r,bounds)=>!!r&&cross(r,bounds)>=r.width*r.height*.60;
const compare=(a,b)=>a.slot-b.slot||String(a.id).localeCompare(String(b.id));
const px2=x=>Math.round(x*.5)*2;
const appearance=['50%','4px','polygon(50% 0,100% 50%,50% 100%,0 50%)','polygon(50% 0,100% 100%,0 100%)','polygon(4% 27%,25% 43%,50% 7%,75% 43%,96% 27%,87% 89%,13% 89%)'];
const defaultRadius={courier:.40,fox:.53,pilot:.47,garden:.56};
const clean=k=>String(k??'').replace(/^char-/,'');

// The caller has already finalized its optical crop + camera matrices. This
// function only reads the camera; it does not reset zoom, move pawns, or change
// tile/route picking. All outputs are CSS-local pixels, independent of DPR.
export function createAngelCrowdProjector(T){
 const v=new T.Vector3(),right=new T.Vector3(),world=new T.Vector3(),probe=new T.Vector3();
 const from=(o,to)=>Array.isArray(o)?to.set(...o):o?.isVector3?to.copy(o):null;
 const sample=(position,camera,width,height)=>{
  probe.copy(position).project(camera);
  return {x:(probe.x+1)*width*.5,y:(1-probe.y)*height*.5,depth:probe.z};
 };
 return function project(camera,viewport,pawn){
  const width=viewport?.width,height=viewport?.height;
  if(!camera?.isCamera||!finite(width)||!finite(height)||width<=0||height<=0||
      !pawn||pawn.visible===false||!from(pawn.head,world))return null;
  const k=finite(pawn.scale)&&pawn.scale>0?pawn.scale:1;
  const radius=(finite(pawn.faceRadius)&&pawn.faceRadius>0?pawn.faceRadius:defaultRadius[clean(pawn.role)]??.43)*k;
  // Authored GLB fallback head pivot is below the observed eye/crown center.
  if(pawn.headIsCentered!==true)world.y+=.19*k;
  const h=sample(world,camera,width,height);
  if(![h.x,h.y,h.depth].every(finite)||Math.abs(h.depth)>1)return null;
  right.setFromMatrixColumn(camera.matrixWorld,0).normalize();
  const plus=sample(v.copy(world).addScaledVector(right,radius),camera,width,height);
  const minus=sample(v.copy(world).addScaledVector(right,-radius),camera,width,height);
  const diameter=Math.abs(plus.x-minus.x);
  const tall=diameter*(finite(pawn.faceAspect)&&pawn.faceAspect>0?pawn.faceAspect:.84);
  if(diameter<3||tall<3)return null;
  const face=box(h.x-diameter*.5,h.y-tall*.5,diameter,tall);
  const foot=from(pawn.foot,v)?sample(v,camera,width,height):null;
  const size=pawn.markerPixels;
  const marker=pawn.markerVisible!==false&&finite(size)&&size>0&&from(pawn.marker,v)?sample(v,camera,width,height):null;
  const badge=marker&&Math.abs(marker.depth)<=1?box(marker.x-size*.50,marker.y-size*.30,size,size*.60):null;
  return {id:pawn.id,tile:pawn.tile,slot:pawn.slot,settled:pawn.settled!==false,active:pawn.active===true,visible:true,face,foot,badge};
 };
}
function collision(a,b){
 return near(a.face,b.face,.18)||near(a.badge,b.badge,.22)||near(a.face,b.badge,.30)||near(a.badge,b.face,.30);
}
function chooseBox({bounds,faces,pin,desiredTop,w,h,protectedRects,selected}){
 const maxX=bounds.width-w-6,maxY=bounds.height-h-6;
 if(maxX<6||maxY<6)return null;
 const clampHere=(x,y)=>box(clamp(px2(x),6,maxX),clamp(px2(y),6,maxY),w,h);
 const top=desiredTop-h-5;
 const candidates=[
  clampHere(pin.x-w*.5,top),clampHere(pin.x-w*.5-w*.32,top),clampHere(pin.x-w*.5+w*.32,top),
  clampHere(faces.x-w-5,faces.y-1),clampHere(faces.x+faces.width+5,faces.y-1),
  clampHere(pin.x-w*.5,top-14),
  clampHere(faces.x-w-5,faces.y+faces.height*.62),clampHere(faces.x+faces.width+5,faces.y+faces.height*.62)
 ];
 const obstacles=[...protectedRects,...selected].map(r=>expand(r,3));
 const gap=(r)=>Math.hypot(Math.max(r.x-pin.x,0,pin.x-r.x-r.width),Math.max(r.y-pin.y,0,pin.y-r.y-r.height));
 return candidates.find(r=>!obstacles.some(o=>cross(r,o)>0)&&gap(r)<=Math.min(82,bounds.width*.23))??null;
}
export function layoutAngelCrowds({viewport,pawns=[],protectedRects=[],routeChoice=false}={}){
 const width=viewport?.width,height=viewport?.height;
 if(routeChoice||!finite(width)||!finite(height)||width<190||height<125)return [];
 const bounds=box(0,0,width,height);
 const onBoard=pawns.filter(p=>p&&p.visible!==false&&(visible(rect(p.face),bounds)||visible(rect(p.badge),bounds)));
 const groups=new Map(),placed=[],result=[];
 for(const p of onBoard){
  if(!(Number.isInteger(p.tile)&&p.tile>=0&&Number.isInteger(p.slot)&&p.slot>=1&&p.slot<=5)||p.settled===false)continue;
  if(!visible(rect(p.face),bounds))continue;
  const list=groups.get(p.tile)??[];
  if(!list.some(q=>q.slot===p.slot))list.push({...p,face:rect(p.face),badge:rect(p.badge)});
  groups.set(p.tile,list);
 }
 const sorted=[...groups.entries()].sort(([d,a],[e,b])=>Number(b.some(p=>p.active))-Number(a.some(p=>p.active))||d-e);
 const obstacles=[...protectedRects.filter(rect),...onBoard.flatMap(p=>[rect(p.face),rect(p.badge)].filter(Boolean))];
 const puck=width<460?18:21,spacing=4,px=5,py=4;
 for(const [tile,group] of sorted){
  group.sort(compare);
  if(group.length<2||!group.some((p,i)=>group.slice(i+1).some(q=>collision(p,q))))continue;
  const faces=union(group.map(p=>p.face));
  const w=2*px+group.length*puck+(group.length-1)*spacing,h=2*py+puck;
  // A single local strip points at the crowd as a whole, not at invented
  // individual world positions. Head coordinates already include parcelStand.
  const pin={x:px2(faces.x+faces.width*.5),y:px2(faces.y+faces.height*.50)};
  const placement=chooseBox({bounds,faces,pin,desiredTop:faces.y,w,h,protectedRects:obstacles,selected:placed});
  if(!placement)continue;
  placed.push(placement);
  result.push({tile,ids:group.map(p=>p.id),anchor:pin,rect:placement,puck,spacing,padding:[py,px],
   seats:group.map(({slot})=>({slot,color:SEAT_LOOK[slot-1].color,shape:SEAT_LOOK[slot-1].shape,...(slot===5?{label:'王'}:{})}))});
 }
 return result;
}

// Read-only always. Existing seat rows remain the accessible source of truth,
// so this purely redundant visual aid is aria-hidden and never focusable.
export function createAngelCrowdOverlay(doc=globalThis.document){
 let root,hostRef,last='',disposed=false;
 function clear(){last='';if(root){root.hidden=true;root.replaceChildren();}}
 function show(host,groups){
  if(disposed||!doc||!host||!groups?.length){clear();return;}
  if(!root){root=doc.createElement('div');root.className='angel-crowd-seat-overlay';root.setAttribute('aria-hidden','true');
   Object.assign(root.style,{position:'absolute',inset:'0',zIndex:'2',pointerEvents:'none',overflow:'hidden'});}
  if(host!==hostRef||root.parentNode!==host){host.append(root);hostRef=host;}
  const signature=groups.map(g=>[g.tile,g.rect.x,g.rect.y,g.puck,...g.seats.map(s=>s.slot)].join(':')).join('|');
  if(signature===last&&!root.hidden)return;
  root.hidden=false;last=signature;
  const fragment=doc.createDocumentFragment();
  for(const g of groups){
   const strip=doc.createElement('span');strip.className='angel-crowd-seat-strip';strip.dataset.tile=String(g.tile);
   Object.assign(strip.style,{position:'absolute',left:g.rect.x+'px',top:g.rect.y+'px',width:g.rect.width+'px',height:g.rect.height+'px',display:'flex',alignItems:'center',justifyContent:'center',gap:g.spacing+'px',boxSizing:'border-box',pointerEvents:'none',borderRadius:'8px',background:'#101f29f4',border:'1px solid #d3e4d58c',boxShadow:'0 2px 5px #09202888'});
   for(const seat of g.seats){
    const badge=doc.createElement('span'),shape=doc.createElement('span'),digit=doc.createElement('b');
    badge.dataset.seat=String(seat.slot);
    Object.assign(badge.style,{display:'grid',placeItems:'center',position:'relative',width:g.puck+'px',height:g.puck+'px',pointerEvents:'none'});
    const form=appearance[seat.slot-1];
    Object.assign(shape.style,{position:'absolute',inset:'0',backgroundColor:seat.color,
     ...(seat.slot<3?{borderRadius:form}:{clipPath:form})});
    digit.textContent=seat.label??String(seat.slot);
    Object.assign(digit.style,{position:'relative',color:'#14212b',font:'900 '+(g.puck<20?11:12)+'px/1 system-ui,sans-serif',
     textShadow:'0 0 2px #fff7dc',transform:seat.slot>=4?'translateY(2px)':''});
    badge.append(shape,digit);strip.append(badge);
   }
   fragment.append(strip);
  }
  root.replaceChildren(fragment);
 }
 function dispose(){clear();root?.remove();disposed=true;root=null;hostRef=null;}
 return {show,clear,dispose};
}
