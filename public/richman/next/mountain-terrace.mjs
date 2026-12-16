import {mountainSurface} from './mountain-side-plots.mjs';
export function createMountainTerrace(T,map){
 const U=93,V=73,row=U+1,width=34.4,depth=27;
 const coords=new Float32Array((U+1)*(V+1)*3),colors=coords.slice(),visible=new Float32Array((U+1)*(V+1)),ix=[];
 const moss=new T.Color(0x8caa74),ferns=new T.Color(0x667d59),slate=new T.Color(0x877963),calcium=new T.Color(0xac9c7f),
 river=new T.Color(0x478678),bank=new T.Color(0x798c58),ocean=new T.Color(0x478782),c=new T.Color();
 for(let iy=0,k=0;iy<=V;iy++)for(let j=0;j<=U;j++,k++){
  const x=width*(j/U-.5),z=depth*(iy/V-.5),s=mountainSurface(map,x,z);
  const folia=.52+.26*Math.sin(x*.86+z*1.28)+.17*Math.cos(z*.77-x*.36);
  const stratum=.50+.39*Math.cos((s.y*2.9+.13*x-.16*z)*Math.PI);
  const cliff=Math.min(.86,.11+Math.abs(s.grade-s.y)*.37+(s.bank>0?.15:0));
  c.copy(moss).lerp(ferns,folia).lerp(calcium,cliff).lerp(slate,cliff*stratum*.83);
  c.lerp(bank,s.wet*.48).lerp(river,s.wet*s.wet*.96).lerp(ocean,(1-s.land)*.94);
  visible[k]=s.land;coords.set([x,s.y,z],3*k);colors.set(c.toArray(),3*k);
 }
 for(let i=0;i<V;i++)for(let j=0;j<U;j++){
  const k=i*row+j;
  for(const face of [[k,k+row,k+1],[k+1,k+row,k+row+1]])if(face.some(n=>visible[n]>.026))ix.push(...face);
 }
 const geom=new T.BufferGeometry(),mat=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.93});
 geom.setIndex(ix);geom.setAttribute('position',new T.BufferAttribute(coords,3));geom.setAttribute('color',new T.BufferAttribute(colors,3));geom.computeVertexNormals();
 const group=new T.Group(),body=new T.Mesh(geom,mat);
 body.name='Mountain | surveyed terraced massif and carved creek';group.add(body);
 group.userData.dispose=()=>{geom.dispose();mat.dispose();};return group;
}
