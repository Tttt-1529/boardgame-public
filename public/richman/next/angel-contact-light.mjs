// Soft anchored contact atlas for the Angel Island figurines. No dynamic shadow
// maps, render target, additional context or lights. Dawn lighting remains the
// scene's baked hemisphere + key; seat swatches are never modified.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const num=(x,f=0)=>Number.isFinite(x)?x:f;
export const SOFT_SHADOW_SIDE=48;
export function contactAtlas(size=SOFT_SHADOW_SIDE){
 const pixels=new Uint8Array(size*size*4);
 for(let z=0;z<size;z++)for(let x=0;x<size;x++){
  const dx=(x+.5-size*.5)/(size*.5),dz=(z+.5-size*.5)/(size*.5),d=Math.hypot(dx,dz);
  const p=(z*size+x)*4;
  pixels[p]=pixels[p+1]=pixels[p+2]=255;
  pixels[p+3]=Math.round(255*clamp(1-d*d)**2.75);
 }
 return pixels;
}
export function contactLook({x,y,z,angle=0,lift=0,scale=1,feet,kind='walker'},out=[]){
 scale=clamp(num(scale,1),.75,1.12);lift=clamp(num(lift),0,1);
 const stem=kind==='pilot'?.61:.46,soft=1+lift*.74,op=.50-.27*lift;
 out.push({x:num(x),y:num(y)+.008,z:num(z),angle:num(angle),rx:stem*soft*scale,rz:.34*soft*scale,opacity:op});
 for(const f of feet??[]){
  if(f.planted)out.push({x:num(f.x),y:num(f.y)+.011,z:num(f.z),angle:num(angle),rx:.16*scale,rz:.128*scale,opacity:.70});
 }
 return out;
}
export function makeContactLight(T,count=18){
 const tex=new T.DataTexture(contactAtlas(),SOFT_SHADOW_SIDE,SOFT_SHADOW_SIDE);
 tex.needsUpdate=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearFilter;
 const m=new T.MeshBasicMaterial({color:0x172d3b,map:tex,opacity:.56,transparent:true,depthWrite:false,toneMapped:false,
  polygonOffset:true,polygonOffsetFactor:-1});
 const g=new T.PlaneGeometry(2,2);g.rotateX(-Math.PI*.5);
 const custom=new Float32Array(count);const attribute=new T.InstancedBufferAttribute(custom,1);g.setAttribute('contactAlpha',attribute);
 m.onBeforeCompile=s=>{
  s.vertexShader='attribute float contactAlpha; varying float vContactAlpha;\n'+s.vertexShader;
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvContactAlpha=contactAlpha;');
  s.fragmentShader='varying float vContactAlpha;\n'+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.a*=vContactAlpha;');
 };
 m.customProgramCacheKey=()=> 'angel-floor-contact-v1';
 const inst=new T.InstancedMesh(g,m,count);inst.name='angel soft contact atlas';inst.count=0;inst.visible=false;inst.renderOrder=1;inst.frustumCulled=false;
 const v=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),up=new T.Vector3(0,1,0),mtx=new T.Matrix4();
 return {inst,update(looks){
  inst.count=Math.min(looks.length,count);inst.visible=inst.count>0;
  for(let i=0;i<inst.count;i++){
   const a=looks[i];v.set(a.x,a.y,a.z);q.setFromAxisAngle(up,a.angle);s.set(a.rx,1,a.rz);mtx.compose(v,q,s);
   inst.setMatrixAt(i,mtx);attribute.setX(i,a.opacity);
  }
  if(inst.visible){inst.instanceMatrix.needsUpdate=true;attribute.needsUpdate=true;}
 },dispose(){inst.removeFromParent();g.dispose();m.dispose();tex.dispose();}};
}
