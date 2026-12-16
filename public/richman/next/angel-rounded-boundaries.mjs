// Scene-native geometry shared by the road slabs and parcel edge, not a
// flat board/path overlay. Coordinates normalize to [-.5,+.5] in X and Z.
const mix=(a,b,t)=>a+(b-a)*t;
const point=(x,z,r,i)=>[x+r*Math.cos(i),z+r*Math.sin(i)];
export function roundLoop(half=.5,r=.115,steps=4){
 const r0=Math.min(half*.92,Math.max(.001,r)),a=half-r0,out=[];
 for(const [x,z,start] of [[a,a,0],[-a,a,Math.PI/2],[-a,-a,Math.PI],[a,-a,3*Math.PI/2]]){
  for(let j=0;j<=steps;j++)out.push(point(x,z,r0,start+j*Math.PI*.5/steps));
 }
 return out;
}
function lengths(points){
 let len=0;
 const spans=points.map(([x,z],i)=>{const q=points[(i+1)%points.length],start=len;
  len+=Math.hypot(x-q[0],z-q[1]);return [start,len];
 });
 return {len,spans};
}
export function angelFrameSegments({dash=false,outerHalf=.495,width=.076,corner=.12,bands=9,gap=.35}={}){
 const o=roundLoop(outerHalf,corner),i=roundLoop(outerHalf-width,Math.max(.035,corner-width));
 const {len,spans}=lengths(o);
 // Equal footprint distance rather than one dash per polygon edge. Near
 // corners arcs stay smooth and leave a real gap, on phones as on desktop.
 const ranges=dash?Array.from({length:bands},(_,k)=>[(k+gap*.5)*len/bands,(k+1-gap*.5)*len/bands]):[[0,len]];
 const parts=[];
 for(const [j,[a,b]] of spans.entries()){
  const end=(j+1)%spans.length,jump=(side,t)=>[mix(side[j][0],side[end][0],t),mix(side[j][1],side[end][1],t)];
  for(const [start,stop] of ranges){
   const k=Math.max(a,start),l=Math.min(b,stop);if(l<=k+.0001)continue;
   const u=(k-a)/(b-a),v=(l-a)/(b-a);
   parts.push({outer:[jump(o,u),jump(o,v)],inner:[jump(i,u),jump(i,v)],span:[k,l]});
  }
 }
 return {parts,ranges,len};
}
function pack(T,p,c=null){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 if(c)g.setAttribute('color',new T.Float32BufferAttribute(c,3));
 g.computeVertexNormals();return g;
}
function tops(parts,y,p,ink){
 for(const {outer:[a,b],inner:[c,d]} of parts){
  for(const [x,z] of [a,c,b,b,c,d]){p.push(x,y,z);ink?.();}
 }
}
function slab(parts,y,floor,p,paint=()=>{}){
 for(let j=0;j<parts.length;j++){
  const a=parts[j],b=parts[(j+1)%parts.length];
  for(const [x,z] of [[0,0],b,a]){p.push(x,y,z);paint(0);}
  for(const [q,l] of [[a,floor],[a,y],[b,y],[a,floor],[b,y],[b,floor]]){
   p.push(q[0],l,q[1]);paint(1);
  }
 }
}
export function createAngelRoundPlot(T,corner=.115){
 const p=[];slab(roundLoop(.5,corner),.5,-.5,p);return pack(T,p);
}
export function createAngelDashedPlot(T){
 const p=[];tops(angelFrameSegments({dash:true,corner:.129,bands:8,gap:.43,width:.097}).parts,0,p);return pack(T,p);
}
export function createAngelRoadTiles(T,scene){
 const p=[],c=[],colors=[new T.Color(0xc6ad8b),new T.Color(0xa99178),new T.Color(0xd6bd9e)];
 const ink=i=>c.push(colors[i].r,colors[i].g,colors[i].b);
 slab(roundLoop(.5,.115),0,-.14,p,ink);
 tops(angelFrameSegments({corner:.115,width:.049}).parts,.0040,p,()=>ink(2));
 const geo=pack(T,p,c),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.89});
 const mesh=new T.InstancedMesh(geo,mat,52),pose=new T.Object3D(),color=new T.Color();
 mesh.name='Angel Island | solid rounded walking rims';mesh.visible=false;mesh.count=0;mesh.frustumCulled=false;scene.add(mesh);
 function draw(rows){
  mesh.count=Math.min(52,rows.length);mesh.visible=mesh.count>0;
  for(let i=0;i<mesh.count;i++){
   const s=rows[i];pose.position.set(s.x,s.y,s.z);pose.scale.set(s.w,1,s.d);pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);
   const hue=s.kind==='hazard'?0xe2a991:s.kind==='start'?0xdce7c8:s.tone??(s.waterside?0xdde8ee:0xffffff);
   mesh.setColorAt(i,color.setHex(hue));
  }
  mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
 }
 return {draw,dispose(){mesh.removeFromParent();mesh.dispose();geo.dispose();mat.dispose();},triangles:geo.attributes.position.count/3};
}
