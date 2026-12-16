// CSS overlay and native orthographic lens share a geometric focus contract.
// No network state, scaling of the actual 3D pixel buffer or physics involved.
import {angelCamera} from './angel-direction.mjs';
import {projectFlat,projectTile} from './board-projection.mjs';
import {groundXY,sampleWalk} from './movement.mjs';
const sane=(x,f)=>Number.isFinite(x)?x:f;
const keep=(x,l,h)=>Math.max(l,Math.min(h,x));
export function cleanFocus(focus){
 return {zoom:keep(sane(focus?.zoom,1),1,1.65),x:keep(sane(focus?.x,50),0,100),y:keep(sane(focus?.y,50),0,100),beat:focus?.beat??'overview'};
}
export function sampleAngelFocus(game,map,now,pitch,reduced=false){
 const tile=i=>map?.tiles?.[i]?projectTile(map.tiles[i],pitch):null;
 return cleanFocus(angelCamera(game,now,{
  tile,
  actor:id=>tile(game?.players?.find(p=>p.id===id)?.position),
  walk:m=>{
   const p=game?.players?.find(x=>x.id===m.actor);
   const pos=p&&sampleWalk(m,p,map,now,groundXY,true);
   return pos?projectFlat(pos.x,pos.z,pos.y,pitch):null;
  }
 },reduced));
}
export function focusPoint(u,v,focus){
 const {zoom,x,y}=cleanFocus(focus);
 return [u*zoom+x*(1-zoom),v*zoom+y*(1-zoom)];
}
export function setNativeFocus(camera,focus,width,height){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return false;
 const {zoom,x,y}=cleanFocus(focus);
 if(zoom===1){
  if(camera.view?.enabled)camera.clearViewOffset();
  return false;
 }
 const inverse=1/zoom,w=width*inverse,h=height*inverse;
 const dx=(width-w)*x*.01,dy=(height-h)*y*.01;
 const v=camera.view;
 if(!v?.enabled||v.fullWidth!==width||v.fullHeight!==height||v.width!==w||v.height!==h||v.offsetX!==dx||v.offsetY!==dy)
  camera.setViewOffset(width,height,dx,dy,w,h);
 return true;
}
