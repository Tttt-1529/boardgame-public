const floor=-.041;
const clamp=n=>Math.max(0,Math.min(1,n));
const tau=Math.PI*2;

export function createStickyGel(T,parent,groundContacts){
 const segments=28,rings=[0,.46,.78,1];
 const material=new T.MeshPhysicalMaterial({vertexColors:true,color:0xffffff,roughness:.25,clearcoat:.95,
  clearcoatRoughness:.19,transparent:true,opacity:.86,depthWrite:false,side:T.DoubleSide});
 const filament=new T.MeshStandardMaterial({color:0xaad455,emissive:0x284005,emissiveIntensity:.24,roughness:.29});
 const coat=new T.MeshPhysicalMaterial({color:0xa5cf50,roughness:.22,clearcoat:1,transparent:true,opacity:.84,depthWrite:false});
 const beadGeometry=new T.SphereGeometry(1,12,8);
 const getGeometry=(phase)=>{
  const points=[],colors=[],indices=[];
  const inside=new T.Color(0xb9dd68),rim=new T.Color(0x466a19);
  for(const r of rings)for(let i=0;i<segments;i++){
   const a=tau*i/segments,shore=1+.13*Math.sin(3*a+phase)+.07*Math.cos(7*a-phase)+.055*Math.sin(5*a);
   const x=Math.cos(a)*shore*r,z=Math.sin(a)*shore*r;
   points.push(x,(1-r*r)*.036,z);
   const c=inside.clone().lerp(rim,Math.pow(r,3)*.91);
   colors.push(c.r,c.g,c.b);
  }
  for(let k=0;k<rings.length-1;k++)for(let i=0;i<segments;i++){
   const a=k*segments+i,b=k*segments+(i+1)%segments,c=a+segments,d=b+segments;
   indices.push(a,b,c,b,d,c);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();
  return g;
 };
 const pools=[getGeometry(.7),getGeometry(2.3)];
 const group=new T.Group();parent.add(group);
 const feet=Array.from({length:12},(_,i)=>{
  const puddle=new T.Mesh(pools[i%2],material),sole=new T.Mesh(beadGeometry,coat);
  puddle.renderOrder=3;sole.renderOrder=4;
  const tube=new T.CylinderGeometry(1,1,1,7);
  const strand=Array.from({length:4},()=>{
   const line=new T.Mesh(tube,filament);group.add(line);return line;
  });
  group.add(puddle,sole);
  return {puddle,sole,strand,tube,plant:new T.Vector3(),owner:null,attached:false,rest:0};
 });
 const left=new T.Vector3(),right=new T.Vector3(),delta=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),up=new T.Vector3(0,1,0);
 function segment(mesh,from,to,width){
  delta.subVectors(to,from);const size=delta.length();
  mesh.position.copy(from).lerp(to,.5);mesh.scale.set(width,size,width);
  if(size>1e-5)mesh.quaternion.setFromUnitVectors(up,delta.multiplyScalar(1/size));
  mesh.visible=true;
 }
 function fill(foot,point,{model,move,owner,source,t,index}){
  const height=Math.max(0,point.y-(model.hover??0)*model.fit-floor);
  const same=foot.owner===owner;
  if(!same){foot.owner=owner;foot.attached=false;foot.rest=height;}
  if(!move||!same)foot.rest=height;
  const lift=Math.max(0,height-foot.rest);
  let stretch=Math.hypot(foot.plant.x-point.x,foot.plant.z-point.z);
  if(move&&same&&stretch>.56&&stretch<1.1){
   foot.plant.x=point.x+(foot.plant.x-point.x)*.43/stretch;
   foot.plant.z=point.z+(foot.plant.z-point.z)*.43/stretch;
   stretch=.43;
  }
  const glued=move&&same&&stretch<.56&&(lift>.044||stretch>.048);
  const planted=point.y<floor+.1||!move;
  if(!glued){
   foot.plant.set(point.x,floor,point.z);
   foot.attached=true;
  }
  const flow=source?Math.sin(Math.PI*source.progress):0;
  const spread=(index%2?.27:.29)*(1+.18*flow);
  foot.puddle.visible=true;
  foot.puddle.position.copy(foot.plant);
  foot.puddle.rotation.y=model.root.rotation.y+(index%2?.16:-.13);
  foot.puddle.scale.set(spread*(glued?.72:1),1,spread*(move?1.55:1.23));
  foot.sole.visible=true;
  foot.sole.position.copy(point);foot.sole.position.y+=.016;
  foot.sole.scale.set(.087,planted?.028:.043,.14);
  foot.sole.rotation.y=model.root.rotation.y;
  foot.strand.forEach(line=>line.visible=false);
  if(!glued||!foot.attached)return false;
  a.copy(foot.plant);a.y+=.019;
  for(let i=0;i<4;i++){
   const q=(i+1)/4;
   b.copy(foot.plant).lerp(point,q);
   b.y=floor+.025+Math.max(0,point.y-floor)*q*q+Math.sin(Math.PI*q)*Math.min(.07,stretch*.15);
   const sway=Math.sin(t*7+index)*Math.sin(Math.PI*q)*.018;
   b.x+=sway;
   const thickness=(.025*(1-.45*clamp(stretch/.55)))*(.65+.35*Math.abs(2*q-1));
   segment(foot.strand[i],a,b,thickness);a.copy(b);
  }
  return true;
 }
 function draw(rows,cue,t){
  let depth=0;
  for(let i=0;i<6;i++){
   const pair=feet.slice(i*2,i*2+2),entry=rows[i];
   if(!entry){
    for(const f of pair){f.owner=null;f.puddle.visible=f.sole.visible=false;f.strand.forEach(line=>line.visible=false);}
    continue;
   }
   const {model,walk,key}=entry,source=cue?.ability==='gunk'?cue:null;
   if(!groundContacts(model,left,right)){
    [left,right].forEach((p,j)=>{p.copy(model.root.position);p.x+=.22*(2*j-1);p.y=floor;});
   }
   [left,right].forEach((point,j)=>{
    if(fill(pair[j],point,{model,move:walk?.style==='sticky'||!!walk?.sticky,owner:key,source,t,index:i*2+j}))depth++;
   });
  }
  return depth;
 }
 return {draw,dispose(){for(const g of [...pools,beadGeometry,...feet.map(f=>f.tube)])g.dispose();material.dispose();filament.dispose();coat.dispose();}};
}
