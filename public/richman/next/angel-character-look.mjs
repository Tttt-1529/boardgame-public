import {fitCourierCut} from './angel-courier-cut.mjs';
import {applyAngelFaceSculpt} from './angel-face-sculpt.mjs';
import {createAngelCastFinish} from './angel-cast-finish.mjs';
const keys=['char-courier','char-fox','char-pilot','char-garden'];
// The old courier's rigid cuffs ended ~0.04 units before both mittens.
// Extend only the authored sleeve axis. Preserve the shoulder point, original
// palm, IK reach, geometry, material, and the rider's sleeve visibility switch.
function tailorCourier(T,object){
 const saved=[];
 object.traverse(arm=>{
  if(!/^pivot_arm_[01]$/.test(arm.name))return;
  const palm=arm.children.find(o=>o.isMesh&&/^expressive_hand(?:001)?$/.test(o.name));
  const sleeve=arm.children.find(o=>o.isMesh&&/^fitted_sleeve(?:001)?$/.test(o.name));
  if(!palm||!sleeve)return;
  const direction=new T.Vector3(0,1,0).applyQuaternion(sleeve.quaternion);
  const axis=sleeve.position.dot(direction),reach=palm.position.dot(direction);
  if(!(axis>.18&&axis<.25&&reach>2*axis+.11&&reach<2*axis+.17))return;
  const extent=(reach-.068)/2;
  saved.push({sleeve,p:sleeve.position.clone(),s:sleeve.scale.clone()});
  sleeve.position.addScaledVector(direction,extent-axis);sleeve.scale.y*=extent/axis;
 });
 return ()=>{for(const {sleeve,p,s} of saved){sleeve.position.copy(p);sleeve.scale.copy(s);}};
}
export function applyAngelCharacterLook(T,object,key,quality='standard',character=null){
 const avatar=keys.indexOf(key);
 if(avatar<0)return null;
 const material=createAngelCastFinish(T,object,key,{quality});
 const cut=avatar===0?fitCourierCut(T,object,{avatar:character,quality}):null;
 const face=applyAngelFaceSculpt(T,object,{avatar});
 const undoCuffs=avatar===0?tailorCourier(T,object):null;
 return {face:face?.id??'',finished:material?.count??0,setQuality(next){cut?.setQuality(next);material?.setQuality(next);},dispose(){cut?.dispose();undoCuffs?.();face?.dispose();material?.dispose();}};
}
