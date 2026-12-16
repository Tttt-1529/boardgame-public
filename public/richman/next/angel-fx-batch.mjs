// Identical small drawables used by the effect stage. Geometry and materials
// remain stage-owned; only one matrix buffer per group is updated on use.
export function makeAngelMicroBatch(T,geometry,material,capacity,name,order=0){
 const mesh=new T.InstancedMesh(geometry,material,capacity),pose=new T.Object3D();
 mesh.name=name;mesh.renderOrder=order;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 // The stage moves between board cells; a stale auto sphere would cull the
 // next effect at a previous cell. Actual clipping remains a GPU operation.
 mesh.frustumCulled=false;mesh.visible=false;mesh.count=0;
 let n=0;
 return {
  mesh,pose,
  begin(){n=0;},
  push(){if(n<capacity){pose.updateMatrix();mesh.setMatrixAt(n++,pose.matrix);}},
  commit(){mesh.count=n;mesh.visible=n>0;if(n)mesh.instanceMatrix.needsUpdate=true;return n;},
  clear(){n=0;mesh.visible=false;mesh.count=0;}
 };
}
