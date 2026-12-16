import {snowSurface} from './snow-side-plots.mjs';
export function createSnowRailTerrain(T,map){
 const N=70,M=58,w=N+1,x0=-17.84,z0=-13.82,spanX=35.68,spanZ=27.52;
 const xyz=new Float32Array((N+1)*(M+1)*3),rgb=xyz.slice(),support=new Float32Array((N+1)*(M+1)),tri=[];
 const snow=new T.Color(0xe8eef2),blue=new T.Color(0x9db4c3),ice=new T.Color(0x75b2c8),water=new T.Color(0x4c7998),mix=new T.Color();
 for(let j=0,n=0;j<=M;j++)for(let i=0;i<=N;i++,n++){
  const x=x0+i*spanX/N,z=z0+j*spanZ/M,s=snowSurface(map,x,z);
  const fleck=.05*Math.sin(x*.8+z*.3)+.065*Math.sin(z*1.2-x*.39);
  mix.copy(snow).lerp(blue,.18+fleck+Math.min(.20,Math.abs(s.grade-s.y)*.25));
  mix.lerp(ice,s.ice*.91);mix.lerp(water,(1-s.land)*.93);
  support[n]=s.land;xyz.set([x,s.y,z],n*3);rgb.set([mix.r,mix.g,mix.b],n*3);
 }
 for(let j=0;j<M;j++)for(let i=0;i<N;i++){
  const k=j*w+i;
  for(const face of [[k,k+w,k+1],[k+1,k+w,k+w+1]])if(face.some(n=>support[n]>.018))tri.push(...face);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(xyz,3));geo.setAttribute('color',new T.BufferAttribute(rgb,3));geo.setIndex(new T.BufferAttribute(Uint16Array.from(tri),1));geo.computeVertexNormals();
 const mat=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.86});
 const group=new T.Group(),mesh=new T.Mesh(geo,mat);mesh.name='Snow | original frozen basin and shoulder mesh';group.add(mesh);
 group.userData.dispose=()=>{geo.dispose();mat.dispose();};return group;
}
