import {GEAR_CENTER,gearSurface} from './gear-side-plots.mjs';
// One static mesh for the original foundry outline instead of circular
// islands at every few cells. Visual seams don't count as routes.
export function createGearFoundryFloor(T,map){
 const U=86,V=68,W=U+1,X=34.4,Z=27;
 const xyz=new Float32Array((U+1)*(V+1)*3),rgb=xyz.slice(),vis=new Float32Array((U+1)*(V+1)),idx=[];
 const navy=new T.Color(0x556271),zinc=new T.Color(0x7d8190),seam=new T.Color(0x535c69),basin=new T.Color(0x333b4b),base=new T.Color(0x526884),cur=new T.Color();
 for(let i=0,k=0;i<=V;i++)for(let j=0;j<=U;j++,k++){
  const x=X*(j/U-.5),z=Z*(i/V-.5),s=gearSurface(map,x,z);
  const band=.45+.26*Math.sin(x*.68-z*.32)+.16*Math.cos(z*.80+x*.18);
  const xj=Math.abs(x/3.7-Math.round(x/3.7)),zj=Math.abs((z+.70)/3.20-Math.round((z+.70)/3.20));
  const panel=Math.max(0,1-9*Math.min(xj,zj));
  cur.copy(navy).lerp(zinc,band*.81).lerp(seam,panel*.24).lerp(basin,s.pit*.97).lerp(base,(1-s.land)*.82);
  vis[k]=s.land;xyz.set([x,s.y,z],k*3);rgb.set(cur.toArray(),k*3);
 }
 // Clip each rim triangle to the continuous silhouette. Merely keeping
 // every touching cell made a saw-tooth palette edge at the 44-degree tryout.
 const level=.027,verts=Array.from(xyz),tones=Array.from(rgb),boundary=new Map();
 const iso=(a,b)=>{
  const key=Math.min(a,b)+':'+Math.max(a,b);if(boundary.has(key))return boundary.get(key);
  const f=(level-vis[a])/(vis[b]-vis[a]),k=verts.length/3;
  for(let t=0;t<3;t++){verts.push(xyz[3*a+t]+f*(xyz[3*b+t]-xyz[3*a+t]));tones.push(rgb[3*a+t]+f*(rgb[3*b+t]-rgb[3*a+t]));}
  boundary.set(key,k);return k;
 };
 for(let i=0;i<V;i++)for(let j=0;j<U;j++){
  const k=i*W+j;
  for(const face of [[k,k+W,k+1],[k+1,k+W,k+W+1]]){
   const points=[];
   for(let n=0;n<3;n++){
    const a=face[n],b=face[(n+1)%3],isA=vis[a]>=level,isB=vis[b]>=level;
    if(isA)points.push(a);if(isA!==isB)points.push(iso(a,b));
   }
   for(let n=1;n+1<points.length;n++)idx.push(points[0],points[n],points[n+1]);
  }
 }
 const group=new T.Group(),geom=new T.BufferGeometry(),material=new T.MeshStandardMaterial({vertexColors:true,roughness:.91});
 geom.setAttribute('position',new T.Float32BufferAttribute(verts,3));geom.setAttribute('color',new T.Float32BufferAttribute(tones,3));geom.setIndex(idx);geom.computeVertexNormals();
 const shell=new T.Mesh(geom,material);shell.name='Mechanic | continuous foundry floor';group.add(shell);
 const parts=[];
 const gear=(r,h,n,y,color)=>{
  const g=new T.CylinderGeometry(r,r,h,n),m=new T.MeshStandardMaterial({color,roughness:.73,metalness:.21}),o=new T.Mesh(g,m);
  o.position.set(GEAR_CENTER[0],y,GEAR_CENTER[1]);group.add(o);parts.push([g,m]);
 };
 gear(1.53,.068,32,-.337,0x77717c);gear(1.17,.175,28,-.219,0x9d7d63);gear(.65,.09,22,-.103,0x4f5766);
 const teeth=new T.BoxGeometry(),metal=new T.MeshStandardMaterial({color:0xffffff,roughness:.75}),pulley=new T.InstancedMesh(teeth,metal,16),p=new T.Object3D(),tint=new T.Color();
 pulley.position.set(GEAR_CENTER[0],0,GEAR_CENTER[1]);
 for(let i=0;i<16;i++){
  const a=Math.PI*i/8;
  p.position.set(1.247*Math.cos(a),-.192,1.247*Math.sin(a));
  p.scale.set(.37,.138,.25);p.rotation.y=-a;p.updateMatrix();pulley.setMatrixAt(i,p.matrix);pulley.setColorAt(i,tint.setHex(i%8===0?0xd6b07c:0xa48564));
 }
 pulley.computeBoundingSphere();group.add(pulley);group.userData.gearDetent=angle=>{pulley.rotation.y=angle;};group.userData.dispose=()=>{geom.dispose();material.dispose();for(const [g,m] of parts){g.dispose();m.dispose();}pulley.dispose();teeth.dispose();metal.dispose();};
 return group;
}
