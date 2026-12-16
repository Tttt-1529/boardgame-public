import {duneSurface,duneStormAnchor} from './dune-side-plots.mjs';
// Three narrow sand ribbons are a real part of the 3D scene, off the
// walkway. The same rendering works statically in low-motion mode.
export function createDuneSandscape(T,map){
 const U=94,V=72,W=U+1,X=34.7,Z=28;
 const xyz=new Float32Array((U+1)*(V+1)*3),rgb=xyz.slice(),mask=new Float32Array((U+1)*(V+1)),faces=[];
 const sand=new T.Color(0xd3aa75),gold=new T.Color(0xe5cda2),rock=new T.Color(0xa68265),pool=new T.Color(0x43877e),
 shore=new T.Color(0x80a795),water=new T.Color(0x9f876f),tone=new T.Color();
 for(let i=0,k=0;i<=V;i++)for(let j=0;j<=U;j++,k++){
  const x=X*(j/U-.5),z=Z*(i/V-.5),s=duneSurface(map,x,z);
  const dune=.46+.32*Math.cos(z*.97+x*.43)+.18*Math.cos(z*.68-x*.37);
  const layers=.43+.41*Math.sin(s.y*19.6+z*.62+x*.307),expose=Math.min(.72,.13+Math.abs(s.grade-s.y)*.69+Math.max(0,s.beach)*.08);
  tone.copy(sand).lerp(gold,dune).lerp(rock,expose*layers);
  tone.lerp(shore,Math.min(1,s.water*1.55)*.65).lerp(pool,s.water*s.water*.89).lerp(water,(1-s.land)*.90);
  xyz.set([x,s.y,z],3*k);rgb.set(tone.toArray(),3*k);mask[k]=s.land;
 }
 const verts=Array.from(xyz),tones=Array.from(rgb),clip=.029,border=new Map();
 const lim=(a,b)=>{
  const key=Math.min(a,b)+':'+Math.max(a,b);if(border.has(key))return border.get(key);
  const f=(clip-mask[a])/(mask[b]-mask[a]),i=verts.length/3;
  for(let j=0;j<3;j++){verts.push(xyz[a*3+j]+f*(xyz[b*3+j]-xyz[a*3+j]));tones.push(rgb[a*3+j]+f*(rgb[b*3+j]-rgb[a*3+j]));}
  border.set(key,i);return i;
 };
 for(let i=0;i<V;i++)for(let j=0;j<U;j++){
  const k=i*W+j;
  for(const face of [[k,k+W,k+1],[k+1,k+W,k+W+1]]){
   const q=[];
   for(let n=0;n<3;n++){const a=face[n],b=face[(n+1)%3],ma=mask[a]>=clip,mb=mask[b]>=clip;if(ma)q.push(a);if(ma!==mb)q.push(lim(a,b));}
   for(let n=1;n+1<q.length;n++)faces.push(q[0],q[n],q[n+1]);
  }
 }
 const geometry=new T.BufferGeometry(),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.92});
 geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3));geometry.setAttribute('color',new T.Float32BufferAttribute(tones,3));geometry.setIndex(faces);geometry.computeVertexNormals();
 const group=new T.Group(),terrain=new T.Mesh(geometry,mat);terrain.name='Desert | narrow green shore, dune folds and terrace footings';group.add(terrain);
 const sandWind=new T.Group(),mats=[0xe0ab66,0xf6ddb8,0x9e684b].map((color,i)=>new T.MeshBasicMaterial({color,transparent:true,opacity:[.84,.87,.62][i],depthWrite:false,side:T.DoubleSide,toneMapped:false}));
 const ribbons=[];
 for(let line=0;line<3;line++){
  const pts=Array.from({length:29},(_,i)=>{
   const f=i/28,r=.145+.439*f,a=f*2.13*Math.PI+line*2.094;
   return new T.Vector3(r*Math.cos(a),.18+.88*f,r*Math.sin(a));
  });
  const geo=new T.TubeGeometry(new T.CatmullRomCurve3(pts),32,[.037,.032,.020][line],5,false),mesh=new T.Mesh(geo,mats[line]);
  mesh.renderOrder=line+2;ribbons.push(geo);sandWind.add(mesh);
 }
 group.add(sandWind);sandWind.visible=false;
 group.userData.storm=(id,ms,reduced)=>{
  const a=duneStormAnchor(map,id);sandWind.visible=!!a;
  if(!a)return null;
  sandWind.position.set(a.x,a.y,a.z);sandWind.rotation.y=reduced?.18:(ms/1000*.89)%Math.PI;
  return [a.id,a.x,+a.y.toFixed(3),a.z,+sandWind.rotation.y.toFixed(3)];
 };
 group.userData.dispose=()=>{geometry.dispose();mat.dispose();for(const m of mats)m.dispose();for(const g of ribbons)g.dispose();};
 return group;
}
