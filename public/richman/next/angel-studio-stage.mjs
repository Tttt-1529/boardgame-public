// A self-contained turntable for the optional viewer. No dependency on board
// state, renderer, time, seat colours, or mutable shared scene resources.
const top={'char-courier':3.00,'char-fox':2.44,'char-pilot':2.58,'char-garden':2.58};
const key=o=>String(o.userData?.name??o.name).replace(/[._]?0\d{2}$/,'').replaceAll(' ','_');
const floorY=-.008;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export function studioCamera(camera,role,angle,aspect){
 const height=top[role]??3.0,bottom=-.315,mid=(height+bottom)/2;
 const offset=role==='char-garden'?.19:0;
 const width=Math.max(3.12,(height-bottom)*aspect),halfH=width/aspect*.50;
 camera.left=-width*.5;camera.right=width*.5;camera.top=halfH;camera.bottom=-halfH;
 camera.position.set(offset+Math.sin(angle)*8,mid+1.27,Math.cos(angle)*8);
 camera.lookAt(offset,mid,0);camera.updateProjectionMatrix();
}

// A static 40x40 feather used by each actual contact patch, not an expensive
// shadow pass over the preview or a dynamic image reallocating every tick.
function contactTexture(T){
 const n=40,d=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4,r=((x+.5)/n*2-1)**2+((y+.5)/n*2-1)**2;
  d[i]=d[i+1]=d[i+2]=255;d[i+3]=Math.round(Math.max(0,1-r)**2*255);
 }
 const m=new T.DataTexture(d,n,n,T.RGBAFormat);m.magFilter=m.minFilter=T.LinearFilter;m.needsUpdate=true;return m;
}
export function makeStudioStage(T,scene){
 const dock=new T.Group();dock.name='studio-turntable';scene.add(dock);
 const materials=[],padGeometry=new T.PlaneGeometry(1,1),map=contactTexture(T);
 function layer(radius,base,h,y,color,metalness){
  const mat=new T.MeshStandardMaterial({color,metalness,roughness:.47});
  const mesh=new T.Mesh(new T.CylinderGeometry(radius,base,h,72),mat);
  mesh.position.y=y;dock.add(mesh);materials.push(mat);return mat;
 }
 const body=layer(1.05,.99,.114,-.107,0x2b5860,.19);
 layer(1.057,1.055,.018,-.064,0xb77c3b,.45);
 layer(1.02,1.05,.048,floorY-.024,0xdcbf94,.13);
 layer(.969,.97,.003,floorY+.0015,0xecdcbc,.04);
 function shadow(w,h,y){
  const mat=new T.MeshBasicMaterial({color:0x131c20,transparent:true,depthWrite:false,map,toneMapped:false});
  const o=new T.Mesh(padGeometry,mat);o.rotation.x=-Math.PI*.5;o.position.y=y;o.scale.set(w,h,1);
  dock.add(o);materials.push(mat);return o;
 }
 const broad=shadow(1.70,1.35,-.004),pads=Array.from({length:4},()=>shadow(.55,.81,-.002));
 const spot=new T.Vector3();
 let supports=[],minRest=0,disposed=false;
 function bind(root,tone){
  body.color.set(tone);supports=[];
  root.traverse(n=>{
   if(!n.isMesh||!['shoe','dress_shoe','rubber_wheel'].includes(key(n)))return;
   const vertices=n.geometry?.attributes.position;
   if(vertices)supports.push({n,vertices,y:0});
  });
  root.position.y=0;
  minRest=measure(root);
  pads.forEach((p,i)=>{p.visible=!!supports[i];p.scale.set(supports.length===4?.48:.58,supports.length===4?.59:.82,1);});
  return supports.length;
 }
 function measure(root){
  root.updateWorldMatrix(true,true);let lowest=Infinity;
  for(const s of supports){
   const m=s.n.matrixWorld.elements,v=s.vertices;let lo=Infinity;
   for(let j=0;j<v.count;j++)lo=Math.min(lo,m[1]*v.getX(j)+m[5]*v.getY(j)+m[9]*v.getZ(j)+m[13]);
   s.y=lo;lowest=Math.min(lo,lowest);
  }
  return Number.isFinite(lowest)?lowest:0;
 }
 function pose(root){
  // Remove only rest-pose levitation and floor penetration. An authored
  // airborne cheer stays airborne, with softer shadows under the actual shoes.
  root.position.y=0;
  const min=measure(root),lift=Math.max(0,min-minRest);
  root.position.y=lift-min-.005;
  broad.material.opacity=.32-.19*clamp(lift/.32,0,1);
  for(let i=0;i<Math.min(pads.length,supports.length);i++){
   const s=supports[i],pad=pads[i];spot.setFromMatrixPosition(s.n.matrixWorld);
   pad.position.x=spot.x;pad.position.z=spot.z;
   pad.material.opacity=.83/(1+Math.max(0,s.y-min+lift)*16);
  }
  return lift;
 }
 function dispose(){
  if(disposed)return;disposed=true;
  supports=[];dock.removeFromParent();
  for(const g of new Set(dock.children.map(o=>o.geometry)))g.dispose();
  materials.forEach(m=>m.dispose());map.dispose();dock.clear();
 }
 return {bind,pose,dispose};
}
