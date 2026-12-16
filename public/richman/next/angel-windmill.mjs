import {staticIslandParts} from './angel-board-static-props.mjs';
const cache=new WeakMap(),spinID=/^(coastal sail|sail spar)(?:[ .]?0\d{2})?$/;
const key=n=>String(n.userData?.name??n.name).toLowerCase().replaceAll('_',' ');
export const ANGEL_WINDMILL_ID='landmark-island-windmill';
export const ANGEL_WIND_AXLE_CLEARANCE=.022;
export function islandWindmillParts(T,asset){
 if(!asset?.model)return null;
 if(cache.has(asset))return cache.get(asset);
 const parts=[],wings=[],spar=[];let hub=null;
 asset.model.updateMatrixWorld(true);
 asset.model.traverse(o=>{
  if(!o.isMesh||!o.geometry||!o.material)return;
  parts.push(o);
  const n=key(o),match=n.match(spinID);
  if(key(o)==='windmill hub')hub=o;
  if(match)(match[1]==='coastal sail'?wings:spar).push(o);
 });
 // Keep the blade plane a fraction ahead of the roof eave on every turn;
 // the spar feet still overlap the original hub, not a second pivot.
 if(!hub||wings.length!==4||spar.length!==4||parts.some(o=>Array.isArray(o.material))){cache.set(asset,null);return null;}
 const core=new T.Group(),rotor=new T.Group(),origin=hub.getWorldPosition(new T.Vector3()), shift=new T.Matrix4().makeTranslation(-origin.x,-origin.y,-origin.z+ANGEL_WIND_AXLE_CLEARANCE);
 const moving=new Set([...wings,...spar]);
 for(const mesh of parts){
  const copy=mesh.clone(false);
  copy.matrixAutoUpdate=false;
  if(moving.has(mesh)){
   copy.matrix.multiplyMatrices(shift,mesh.matrixWorld);
   rotor.add(copy);
  }else{copy.matrix.copy(mesh.matrixWorld);core.add(copy);}
 }
 const result={origin,body:staticIslandParts(T,{model:core}).entries,rotor:staticIslandParts(T,{model:rotor}).entries,blades:wings.length,moving:moving.size};
 cache.set(asset,result);return result;
}
export function addIslandWindmillRotor(T,source,placement){
 if(!source?.rotor?.length)return null;
 const base=new T.Group(),spin=new T.Group();
 base.name='Windmill | retained authored hub';spin.name='Windmill | cloth and cedar spars';
 base.matrixAutoUpdate=false;base.matrix.copy(placement);base.add(spin);spin.position.copy(source.origin);
 for(const {geometry,material,matrix} of source.rotor){
  const part=new T.Mesh(geometry,material);part.matrixAutoUpdate=false;part.matrix.copy(matrix);spin.add(part);
 }
 return {base,spin,blades:source.blades,parts:source.rotor.length};
}
const TWO_PI=Math.PI*2;
export function sampleAngelWindAngle(seconds){
 const t=Number.isFinite(seconds)?Math.max(0,seconds):0;
 return (t*.46+Math.sin(t*.83)*.105+Math.sin(t*.38)*.084)%TWO_PI;
}
export function makeAngelWindClock(){
 let elapsed=0,last=null,angle=0,previous=false;
 return {
  tick(ms,paused=false){
   if(!Number.isFinite(ms))return angle;
   if(!paused&&previous&&last!==null)elapsed+=Math.max(0,Math.min(ms-last,120))/1000;
   last=ms;previous=!paused;
   if(!paused)angle=sampleAngelWindAngle(elapsed);
   return angle;
  },
  suspend(){last=null;previous=false;},
  reset(){elapsed=angle=0;last=null;previous=false;},
 };
}
