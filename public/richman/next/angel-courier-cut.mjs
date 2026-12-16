// Original head and coat pattern for the messenger, using just two rigid
// batches. No attachment is driven by an independent animation or timestamp.
const TAU=Math.PI*2;
const sat=t=>Math.max(0,Math.min(1,t));
function pattern(T,parent,name,roughness){
 const positions=[],colours=[],index=[],swatch=new T.Color();
 // Clockwise circles when viewed from below, profiles ascending at the
 // visible side. Shared rows let the rounded edges catch the studio key light.
 function loft(n,profile,point){
  const base=positions.length/3;
  for(const [j,row] of profile.entries()){
   swatch.setHex(row.at(-1));
   for(let i=0;i<n;i++){
    const a=i*TAU/n,[x,y,z,tone=1]=point(a,row);
    positions.push(x,y,z);colours.push(swatch.r*tone,swatch.g*tone,swatch.b*tone);
    if(!j)continue;
    const u=base+n*(j-1),k=u+i,l=u+(i+1)%n;
    index.push(k,l,k+n,k+n,l,l+n);
   }
  }
 }
 function finish(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere();
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness,metalness:.015});
  const mesh=new T.Mesh(g,m);mesh.name=name;parent.add(mesh);return mesh;
 }
 return {loft,finish};
}
function windCut(T,head){
 const shell=pattern(T,head,'courier-wind-cut',.65);
 const ink=0x182d42,deep=0x0e2435,light=0x325165,low=0x18384b;
 // Scalp covers only the occiput and temples. A swept seam above the ears
 // leaves the eyelid, brow and ear pivots unobstructed.
 shell.loft(32,[[0,deep],[.12,low],[.45,ink],[.72,light],[1,deep]],(a,[u])=>{
  const nape=sat((.55-Math.cos(a))*1.1),h=.205-(.43+.022*Math.sin(5*a))*nape;
  const y=h+(.258-h)*u,r=Math.sqrt(1-(y/.40)**2);
  return [Math.sin(a)*.339*r,y,Math.cos(a)*.286*r-.011];
 });
 // Each ridge is a tapered volume following the head, not a sphere
 // scattered on its surface. Alternating tips break the rear silhouette.
 function lock(alpha,tip,wide,sweep,shade){
  shell.loft(8,[[0,.018,.004,deep],[.16,.62,.030,ink],[.45,1,.047,shade],
   [.70,.96,.042,low],[.93,.82,.032,ink],[1,.35,.012,deep]],(a,[t,w,r])=>{
   const y=tip+(.245-tip)*t,theta=alpha+sweep*(1-t)**1.6-.09*Math.sin(t*Math.PI);
   const radius=Math.sqrt(1-(y/.405)**2),c=Math.cos(theta),s=Math.sin(theta);
   const tx=Math.sin(a)*wide*w,tz=(Math.cos(a)+.28)*r;
   return [.341*s*radius+c*tx+s*tz,y,.289*c*radius-.012-s*tx+c*tz,.90+.28*Math.cos(a+.62)];
  });
 }
 for(const [i,d] of [-.22,-.267,-.212,-.284,-.232,-.270,-.208].entries()){
  lock(Math.PI+(i-3)*.347,d,.094,.22+.045*Math.cos(i),i%2===0?light:0x304858);
 }
 for(const side of [-1,1]){
  lock(Math.PI+side*1.34,-.16,.077,.132*side,light);
  lock(Math.PI+side*1.76,.006,.078,-.16*side,0x356079);
 }
 // Doubled fabric edge below the old crown. The visor, button and wings
 // remain authored meshes. No extra insignia or free-floating decals.
 shell.loft(32,[
  [.175,.279,.226,0x0b2838],[.155,.339,.286,0x102d3d],[.164,.36,.306,0x17475c],
  [.18,.365,.31,0x397a7f],[.195,.366,.309,0x0e3e51],[.235,.368,.31,0x17525d],
  [.24,.369,.312,0xd2a467],[.254,.369,.311,0xffe19b],[.258,.37,.31,0x174157],
  [.271,.371,.31,0x348785],[.278,.358,.297,0x155362],[.288,.283,.211,0x0a3f4a],
  [.351,.240,.185,0x113d4b]
 ],(a,[y,rx,rz])=>{
  const brow=sat((Math.cos(a)-.25)*1.35),top=sat((y-.24)*9);
  return [rx*Math.sin(a),y+.038*brow*(1-top)-.012*Math.sin(a),rz*Math.cos(a)*(1-brow*top*.42)-.017,
    .955+.045*Math.cos(a*8)];
 });
 return shell.finish();
}
function stormCoat(T,torso){
 const shell=pattern(T,torso,'courier-storm-coat',.93);
 // Rolled, raised back neck. The bright facing folds over the jacket and
 // turns down at the front so it cannot mask the face or the chest seal.
 shell.loft(32,[
  [1.553,.190,0x104a54],[1.567,.289,0x11566b],[1.588,.322,0x1a887f],
  [1.605,.333,0x35bca1],[1.627,.323,0x147f79],[1.662,.293,0x0e646c],
  [1.675,.291,0x68d6b8],[1.69,.286,0xb2efca],[1.693,.253,0x3e9e97],
  [1.684,.202,0x144251],[1.585,.146,0x112b39]
 ],(a,[h,r])=>{
  const fold=sat((h-1.56)*8);
  return [r*Math.sin(a),h+fold*(.034-.094*Math.cos(a)-.018*Math.sin(2*a)),r*Math.cos(a)-.034*fold];
 });
 // A split, turned-out hem. The rear panels continue along the original
 // taper and under the mail roll rather than covering the owner colour.
 shell.loft(32,[
  [.844,.219,0x123244],[.781,.271,0x122f3e],[.773,.283,0x0d3549],
  [.787,.289,0x36878a],[.802,.289,0x238280],[.805,.285,0x0d4857],
  [.840,.278,0x125067],[.982,.294,0x166373],[1.138,.308,0x15576b],[1.256,.306,0x0e4859]
 ],(a,[h,r])=>{
  const folded=sat((.98-h)*5),back=Math.max(0,-Math.cos(a)),front=Math.max(0,Math.cos(a));
  const y=h+folded*(.032*front-.084*back+.116*back**32);
  // The existing front placket, button relief and strap come forward of
  // the tapered jacket. Roll the front edge under them, not across them.
  const overlap=sat((h-.838)*8.5)*front**6;
  return [r*Math.sin(a),y,(r+folded*.035*back-.067*overlap)*Math.cos(a),1-.27*back**32-.17*front**40];
 });
 return shell.finish();
}
export function fitCourierCut(T,root,{avatar,quality='standard'}={}){
 if(avatar!==0||!root?.getObjectByName||root.getObjectByName('courier-wind-cut'))return null;
 const head=root.getObjectByName('pivot_head'),torso=root.getObjectByName('pivot_performance');
 if(!head?.getObjectByName('ridged_tall_messenger_cap')||!torso?.getObjectByName('tailored_coat'))return null;
 const meshes=[windCut(T,head),stormCoat(T,torso)];
 // Move the existing seat dot plate out from inside the rear mail roll.
 const band=torso.getObjectByName('angel_seat_wearable');
 const badge=band?.children.find(n=>n.name.startsWith('seat_mark_')&&n.position.z<0);
 const old=badge?.position.clone();
 if(badge)badge.position.set(0,1.414,-.365);
 let disposed=false;
 function setQuality(q){if(!disposed)for(const m of meshes)m.visible=q!=='speed';}
 setQuality(quality);
 return {setQuality,triangles:meshes.reduce((n,m)=>n+m.geometry.index.count/3,0),
  dispose(){
   if(disposed)return;disposed=true;
   for(const m of meshes){m.removeFromParent();m.geometry.dispose();m.material.dispose();}
   if(badge)badge.position.copy(old);
  }};
}
