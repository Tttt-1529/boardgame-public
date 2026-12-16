import {lanternSurface,lanternSidePlots,LANTERN_GATE_IDS} from './lantern-side-plots.mjs';

export function createLanternNightscape(T,map){
 const U=95,V=74,W=U+1,X=34.7,Z=28;
 const xyz=new Float32Array((U+1)*(V+1)*3),day=xyz.slice(),night=xyz.slice(),mask=new Float32Array((U+1)*(V+1)),faces=[];
 const violetDay=new T.Color(0xb39b9b),gardenDay=new T.Color(0xc0a9a0),canalDay=new T.Color(0x6f96a1),sideDay=new T.Color(0x787085),
 violetNight=new T.Color(0x5e597c),gardenNight=new T.Color(0x767089),canalNight=new T.Color(0x365770),sideNight=new T.Color(0x3a3d5f),
 seam=new T.Color(0x654c68),shade=new T.Color(0x433c55),out=new T.Color();
 for(let i=0,k=0;i<=V;i++)for(let j=0;j<=U;j++,k++){
  const x=X*(j/U-.5),z=Z*(i/V-.5),s=lanternSurface(map,x,z);
  const pattern=.42+.28*Math.cos(x*.47-z*.57)+.19*Math.cos(z*1.20+x*.79);
  const u=x/3.6-Math.round(x/3.6),v=(z+1.1)/2.35-Math.round((z+1.1)/2.35);
  const p=Math.max(0,1-8.2*Math.min(Math.abs(u),Math.abs(v)))*(1-s.stream);
  out.copy(violetDay).lerp(gardenDay,pattern).lerp(seam,p*.19).lerp(canalDay,s.stream**1.24).lerp(sideDay,(1-s.land)*.86);
  xyz.set([x,s.y,z],3*k);day.set(out.toArray(),3*k);
  out.copy(violetNight).lerp(gardenNight,pattern).lerp(shade,p*.24).lerp(canalNight,s.stream**1.22).lerp(sideNight,(1-s.land)*.94);
  night.set(out.toArray(),3*k);mask[k]=s.land;
 }
 const pos=Array.from(xyz),colorD=Array.from(day),colorN=Array.from(night),list=new Map(),limit=.029;
 const cut=(a,b)=>{
  const k=Math.min(a,b)+':'+Math.max(a,b);if(list.has(k))return list.get(k);
  const f=(limit-mask[a])/(mask[b]-mask[a]),i=pos.length/3;
  for(const [array,copy] of [[xyz,pos],[day,colorD],[night,colorN]])for(let j=0;j<3;j++)copy.push(array[3*a+j]+f*(array[3*b+j]-array[3*a+j]));
  list.set(k,i);return i;
 };
 for(let i=0;i<V;i++)for(let j=0;j<U;j++){
  const k=i*W+j;
  for(const face of [[k,k+W,k+1],[k+1,k+W,k+W+1]]){
   const q=[];
   for(let n=0;n<3;n++){const a=face[n],b=face[(n+1)%3],inside=mask[a]>=limit,outside=mask[b]>=limit;if(inside)q.push(a);if(inside!==outside)q.push(cut(a,b));}
   for(let n=1;n+1<q.length;n++)faces.push(q[0],q[n],q[n+1]);
  }
 }
 const shape=new T.BufferGeometry(),dayBuffer=new T.Float32BufferAttribute(colorD,3),nightBuffer=new T.Float32BufferAttribute(colorN,3),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.93});
 shape.setAttribute('position',new T.Float32BufferAttribute(pos,3));shape.setAttribute('color',dayBuffer);shape.setIndex(faces);shape.computeVertexNormals();
 const shell=new T.Mesh(shape,mat);shell.name='Lantern Street | unchanged ground, different day and night materials';
 const group=new T.Group();group.add(shell);
 // Same two low pools remain confined inside the planned station pad:
 // one transparent draw, no global colored light on any player or roof.
 const haloGeo=new T.CircleGeometry(1,24),haloMat=new T.MeshBasicMaterial({color:0xe8ad79,transparent:true,opacity:.23,depthWrite:false,toneMapped:false});
 const halo=new T.InstancedMesh(haloGeo,haloMat,4),o=new T.Object3D();
 let n=0;const plan=lanternSidePlots(map);
 for(const id of LANTERN_GATE_IDS){
  const s=plan.sites.get(id);
  if(!s)continue;
  o.position.set(s.x,s.y+.119,s.z+.032);o.rotation.x=-Math.PI*.5;o.scale.set(s.hx*.80,s.hz*.72,1);o.updateMatrix();halo.setMatrixAt(n++,o.matrix);
 }
 halo.count=n;halo.visible=false;halo.computeBoundingSphere();group.add(halo);
 let memo;
 group.userData.setNight=on=>{
  if(memo===on)return;
  memo=on;shape.setAttribute('color',on?nightBuffer:dayBuffer);halo.visible=on;
 };
 group.userData.halos=()=>halo.visible?halo.count:0;
 group.userData.dispose=()=>{shape.dispose();mat.dispose();halo.dispose();haloGeo.dispose();haloMat.dispose();};
 return group;
}
