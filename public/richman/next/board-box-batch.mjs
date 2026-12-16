// Road shafts, strips, railings and bridge planks are transformed instances of one box.
// Each call returns a transform handle only, not a full WebGL mesh. Color is shared without changing light response.
export function boxBatch(T,geometry,material){
 const list=[],tmp=new T.Object3D(),color=new T.Color();
 return {
  add(w,h,d,p,hex){
   const x={position:new T.Vector3(...p),quaternion:new T.Quaternion(),scale:new T.Vector3(w,h,d),hex};
   list.push(x);return x;
  },
  finish(){
   if(!list.length)return null;
   const mesh=new T.InstancedMesh(geometry,material,list.length);mesh.name='batched board connectors';
   list.forEach(({position,quaternion,scale,hex},i)=>{
    tmp.position.copy(position);tmp.quaternion.copy(quaternion);tmp.scale.copy(scale);tmp.updateMatrix();
    mesh.setMatrixAt(i,tmp.matrix);mesh.setColorAt(i,color.set(hex));
   });
   mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();
   return mesh;
  }
 };
}
