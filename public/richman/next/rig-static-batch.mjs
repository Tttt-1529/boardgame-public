/**
 * Conservative static geometry batching for the original rigid character
 * rigs only. Caller must run once on a freshly loaded model, before cloning
 * or creating a mixer. Existing material objects and animation data are shared
 * but never mutated. Geometry is merged solely in its immediate pivot space.
 */
import {mergeGeometries} from '../../magical-athlete/presentation-v49/BufferGeometryUtils.js';

// The garden cast shoes are sole-control contacts, not static skirt detail.
const STOP=/^(?:socket_|seat_|angel_|rig_batch_|(?:dress_shoe|short_legs|expressive_hand|fitted_sleeve|dress_edge|trumpet_shaped_skirt|embroidered_skirt_pleat|leaf_petticoat_border)(?:\.?0\d{2})?$)/;
function meshCount(root){
 let n=0;root.traverseVisible(o=>{if(o.isMesh)n+=Array.isArray(o.material)?Math.max(1,o.geometry?.groups?.length??0):1;});return n;
}
function attrLayout(g){
 const parts=[];
 for(const [name,a] of Object.entries(g.attributes).sort(([x],[y])=>x.localeCompare(y))){
  if(a.isInterleavedBufferAttribute||!a.array||a.isInstancedBufferAttribute)return null;
  parts.push([name,a.itemSize,a.normalized,a.array.constructor.name,a.gpuType].join(':'));
 }
 return (g.index?'I':'N')+parts.join(';');
}
function eligible(o,pinned){
 if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||o.isBatchedMesh||o.children.length||!o.visible||pinned.has(o)||STOP.test(o.name))return false;
 const m=o.material,g=o.geometry;
 if(!m||Array.isArray(m)||m.transparent||m.opacity!==1||m.alphaTest>0||m.alphaHash||m.alphaToCoverage||m.transmission>0||m.depthWrite===false||m.wireframe)return false;
 if(!g?.attributes?.position||g.groups?.length||o.morphTargetInfluences?.length||Object.keys(g.morphAttributes??{}).length||o.customDepthMaterial||o.customDistanceMaterial)return false;
 if(g.drawRange.start!==0||g.drawRange.count!==Infinity||o.matrixWorldNeedsUpdate&&!o.matrixAutoUpdate)return false;
 if(o.matrixAutoUpdate)o.updateMatrix();
 return o.matrix.determinant()>0;
}
export function batchRigidModel(T,root,clips=[]){
 const before=meshCount(root),empty={before,after:before,batches:0,mergedMeshes:0};
 const referenced=new Set();
 for(const clip of clips){
  for(const track of clip.tracks){
   try{
    const binding=T.PropertyBinding.parseTrackName(track.name);
    // Unsupported binding types can address arbitrary members of a hierarchy.
    // Do not risk removing a possible target. Rigid models use direct paths.
    if(binding.objectName||binding.objectIndex||binding.propertyIndex||!['position','quaternion','scale','rotation','visible'].includes(binding.propertyName))return empty;
    if(binding.nodeName)referenced.add(binding.nodeName);
   }catch{return empty;}
  }
 }
 const parents=[],pinned=new Set();
 root.traverse(o=>{if(o.children.length>=2)parents.push(o);if(referenced.has(o.name)||referenced.has(o.uuid))pinned.add(o);});
 let batches=0,mergedMeshes=0;
 for(const parent of parents){
  const byMaterial=new Map();
  for(const o of parent.children){
   if(!eligible(o,pinned))continue;
   const format=attrLayout(o.geometry);if(!format)continue;
   const state=[format,o.castShadow,o.receiveShadow,o.renderOrder,o.layers.mask,o.frustumCulled].join('|');
   let states=byMaterial.get(o.material);if(!states)byMaterial.set(o.material,states=new Map());
   let group=states.get(state);if(!group)states.set(state,group=[]);
   group.push(o);
  }
  for(const [material,states] of byMaterial)for(const group of states.values()){
   if(group.length<2)continue;
   const parts=group.map(o=>o.geometry.clone().applyMatrix4(o.matrix));
   let geo;
   try{geo=mergeGeometries(parts,false);}catch{/* leave intact */}
   finally{for(const temp of parts)temp.dispose();}
   if(!geo)continue;
   const first=group[0],mesh=new T.Mesh(geo,material);
   mesh.name='rig_batch_'+batches;mesh.castShadow=first.castShadow;mesh.receiveShadow=first.receiveShadow;
   mesh.renderOrder=first.renderOrder;mesh.layers.mask=first.layers.mask;mesh.frustumCulled=first.frustumCulled;
   geo.computeBoundingSphere();parent.remove(...group);parent.add(mesh);
   batches++;mergedMeshes+=group.length;
  }
 }
 return {before,after:meshCount(root),batches,mergedMeshes};
}
