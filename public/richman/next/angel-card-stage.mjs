import {createAngelRemoteDial} from './angel-remote-dial.mjs';
import {sampleAngelCardBeat} from './angel-card-cue.mjs';
import {chooseAngelDeedPocket} from './angel-deed-pocket.mjs';
const cardBounds={min:[-.48,-.58,-.02],max:[.48,.58,.049]};
const width=.69,height=1.02;
const points=[[-.34,-.43],[-.29,-.51],[.291,-.51],[.35,-.44],[.35,.435],[.30,.51],[-.29,.51],[-.34,.442]];
const badge={
 bastion:[[[-.22,.24],[0,.32],[.22,.24],[.18,-.06],[0,-.25],[-.18,-.06],[-.22,.24]],[[-.128,.083],[-.025,-.024],[.12,.14]]],
 switchback:[[[.22,.252],[-.072,.252],[-.153,.20],[-.205,.12],[-.198,-.027],[-.143,-.131],[-.024,-.186],[.200,-.186]],[[.055,-.058],[.211,-.186],[.06,-.298]],[[.113,.383],[.22,.252],[.116,.135]]],
 'remote-dial':[[[-.15,-.247],[.15,-.247]], [[-.11,-.311],[.11,-.311]]],
 ledger:[[[-.215,.25],[.205,.25],[.205,-.22],[-.215,-.22],[-.215,.25]],[[-.116,.218],[-.116,-.19]],[[-.052,.109],[.092,.109]],[[-.052,.004],[.133,.004]],[[-.052,-.104],[.072,-.104]]],
};
const meshName=n=>String(n.userData?.name??n.name).replace(/[._]?0\d{2}$/,'').replaceAll(' ','_');
export function findAngelCardHands(object){
 const hands=[];
 object?.traverse?.(node=>{const n=meshName(node);if(n==='pivot_arm_0'||n==='pivot_arm_1'){
  const h=node.children.find(o=>o.isMesh&&meshName(o)==='expressive_hand');
  if(h)hands[+n.at(-1)]=h;
 }});
 return hands;
}
const rect=(x,y,w,h)=>({x:x-w*.5,y:y-h*.5,width:w,height:h});
const box=(a,b,p=0)=>a.x+a.width+p>b.x&&b.x+b.width+p>a.x&&a.y+a.height+p>b.y&&b.y+b.height+p>a.y;
const num=n=>+n.toFixed(3);
export function createAngelCardStage(T){
 const root=new T.Group();root.name='Angel Island | Origami Card Cast';root.visible=false;
 const shape=pts=>{const s=new T.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();return s;};
 const beams=(line,w)=>line.slice(1).map(([x,y],i)=>{
  const [a,b]=line[i],dx=x-a,dy=y-b,m=Math.hypot(dx,dy)||1,u=-dy*.5*w/m,v=dx*.5*w/m;
  return shape([[a+u,b+v],[x+u,y+v],[x-u,y-v],[a-u,b-v]]);
 });
 const leaf=new T.ExtrudeGeometry(shape(points),{depth:.031,bevelSize:.016,bevelThickness:.013,bevelSegments:1,curveSegments:1});
 leaf.translate(0,0,-.022);
 const face=new T.ShapeGeometry(shape(points.map(([a,b])=>[a*.925,b*.945])));
 const fields=Object.entries(badge).map(([key,paths])=>{
  const decor=[
   [[-.26,.365],[-.26,.413],[-.19,.413]],[[.19,.413],[.259,.413],[.259,.365]],
   [[-.26,-.329],[-.26,-.411],[-.19,-.411]],[[.19,-.411],[.26,-.411],[.26,-.329]],
   [[-.093,-.358],[.093,-.358]],
  ];
  const g=new T.ShapeGeometry([...paths.flatMap((p)=>beams(p,.043)),...decor.flatMap(p=>beams(p,.017))]);
  const body=new T.Mesh(g,null);body.position.z=.028;body.visible=false;return [key,body];
 });
 const edgeMat=new T.MeshStandardMaterial({roughness:.45,metalness:.20});
 const topMat=new T.MeshBasicMaterial({toneMapped:false});
 const inkMat=new T.MeshBasicMaterial({toneMapped:false});
 const inner=new T.Mesh(face,topMat);inner.position.z=.024;
 root.add(new T.Mesh(leaf,edgeMat),inner,...fields.map(([,body])=>{body.material=inkMat;return body;}));
 const remote=createAngelRemoteDial(T);root.add(remote.root);
 const centre=new T.Vector3(),probe=new T.Vector3(),up=new T.Vector3(),anchor=new T.Vector3(),hand=new T.Vector3(),turn=new T.Vector3();
 let chosen=null,lit='',receipted=null,locked=null,token=null,reason='';
 function clear(){root.visible=false;receipted=null;reason='';}
 function reject(tag){reason=tag;return null;}
 function mark(style){if(lit===style.type)return;lit=style.type;edgeMat.color.set(style.rim);topMat.color.set(style.tone);inkMat.color.set(style.ink);for(const [key,b] of fields)b.visible=key===style.motif;}
 function draw(style,{camera,viewport,protectedRects,source,sourceHands=[],preferSingle=false,preferredGrip,quality,reduced}={}){
  clear();const beat=style&&sampleAngelCardBeat(style.phase);
  if(!beat||!camera||!viewport||!source||!Array.isArray(protectedRects)||reduced||quality==='speed')return null;
  const {width:w,height:h}=viewport, ratio=w/(camera.right-camera.left)*(camera.view?.enabled?camera.view.fullWidth/camera.view.width:1);
  const screen=v=>({x:(v.x+1)*w*.5,y:(1-v.y)*h*.5});
  anchor.copy(source).project(camera);const base=screen(anchor);
  if(base.x<-12||base.x>w+12||base.y<-12||base.y>h+12)return reject('offscreen');
  const key=style.serial+':'+style.type+':'+style.actor+':'+w+':'+h;
  if(key!==token){token=key;chosen=null;locked=null;}
  const local=chooseAngelDeedPocket({anchor:base,viewport,bounds:cardBounds,ratio,protectedRects});
  if(!local)return reject('no-pocket');
  if(!chosen)chosen={side:local.side,x:local.x-base.x,y:local.y-base.y};
  // Preserve the physical pocket on display rotation, unless it would cover
  // a face/panel. Dropping the prop is preferable to covering action targets.
  let place={x:base.x+chosen.x,y:base.y+chosen.y,scale:local.scale};
  const area=rect(place.x,place.y,.96*ratio*place.scale,1.16*ratio*place.scale);
  if(area.x<6||area.y<6||area.x+area.width>w-6||area.y+area.height>h-6||protectedRects.some(v=>box(area,v,5))){
   if(beat.stage==='open')return reject('flight-no-pocket'); // no cross-screen jump in flight
   chosen={side:local.side,x:local.x-base.x,y:local.y-base.y};place=local;
  }
  turn.set(place.x/w*2-1,1-place.y/h*2,anchor.z-.018).unproject(camera);
  const candidate=(preferSingle?[sourceHands[0]]:sourceHands).filter(Boolean);
  if(locked&&!candidate.includes(locked))locked=null;
  if(!locked&&[0,1].includes(preferredGrip)&&candidate.includes(sourceHands[preferredGrip]))locked=sourceHands[preferredGrip];
  if(locked===null&&candidate.length){
   locked=candidate.map(v=>{v.getWorldPosition(probe);const q=screen(probe.project(camera));return {v,d:Math.hypot(q.x-place.x,q.y-place.y)};}).sort((a,b)=>a.d-b.d)[0].v;
  }
  let scale=(locked?(.29+.71*beat.move):(.68+.32*beat.move))*place.scale*beat.out*(.82+.18*beat.in);
  if(!(scale>.17))return reject('tiny');
  let palm=null,gap=null;
  if(locked){
   locked.getWorldPosition(hand);
   up.set(0,.51*scale,0).applyQuaternion(camera.quaternion);centre.copy(hand).add(up);
   centre.lerp(turn,beat.move);palm=hand.toArray().map(num);
   gap=probe.copy(centre).sub(up).distanceTo(hand);
  }else{
   if(beat.stage==='hand')return reject('no-hand');
   centre.copy(turn);
  }
  const q=screen(probe.copy(centre).project(camera));
  let current=rect(q.x,q.y,(width+.09)*scale*ratio,(height+.10)*scale*ratio);
  const clip=b=>b.x<3||b.y<3||b.x+b.width>w-3||b.y+b.height>h-3;
  if((beat.stage!=='hand'&&protectedRects.some(v=>box(current,v)))||clip(current)){
   if(beat.stage!=='read')return reject('path-obscured');
   // A pocket can become occupied while wallet/seat marks settle. Use
   // the freshly checked pocket rather than forcing the travelled pose.
   centre.set(local.x/w*2-1,1-local.y/h*2,anchor.z-.018).unproject(camera);
   current=rect(local.x,local.y,(width+.09)*scale*ratio,(height+.10)*scale*ratio);
   if(clip(current)||protectedRects.some(v=>box(current,v)))return reject('safety');
  }
  mark(style);const readDial=remote.pose(style.type==='remote'?style.point:null,style.phase);root.position.copy(centre);root.quaternion.copy(camera.quaternion);
  root.rotateZ(beat.stage==='hand'?0:(1-beat.move)*chosen.side*.091-.024*(1-beat.out));
  root.scale.setScalar(scale);root.visible=true;
  receipted={type:style.type,motif:style.motif,actor:style.actor,serial:style.serial,stage:beat.stage,slot:style.slot,
   grip:locked?sourceHands.indexOf(locked):null,
   ...(readDial?{dial:{locked:readDial.locked,point:readDial.reveal?readDial.value:null,angle:num(readDial.angle)}}:{}),
   phase:num(style.phase),catchUp:style.catchUp??'',palm,handGap:gap===null?null:num(gap),protected:!protectedRects.some(v=>box(current,v)),rect:current};
  return receipted;
 }
 return {root,draw,clear,read:()=>receipted,suppressed:()=>reason,dispose(){root.removeFromParent();leaf.dispose();face.dispose();for(const [,b] of fields)b.geometry.dispose();edgeMat.dispose();topMat.dispose();inkMat.dispose();remote.dispose();}};
}
