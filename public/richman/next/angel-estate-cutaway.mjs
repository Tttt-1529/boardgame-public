// World-space selective crop for the actual instanced estate and pressure
// layers. No transparency sorting, custom pass, room state, or per-frame mesh
// rebuild. The fixed 4x4 coverage pattern stays deterministic while scrubbed.
export const ANGEL_ESTATE_CUT_MAX=4;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const valid=n=>Number.isFinite(n);
const V_OUT='varying vec3 vAngelEstateWorld;';
const V_WORLD=`
 vec4 angelEstateWorld = vec4(transformed, 1.0);
 #ifdef USE_BATCHING
  angelEstateWorld = batchingMatrix * angelEstateWorld;
 #endif
 #ifdef USE_INSTANCING
  angelEstateWorld = instanceMatrix * angelEstateWorld;
 #endif
 vAngelEstateWorld = (modelMatrix * angelEstateWorld).xyz;
`;
const F_IN=`
 varying vec3 vAngelEstateWorld;
 uniform int uAngelEstateCuts;
 uniform vec4 uAngelEstateArea[${ANGEL_ESTATE_CUT_MAX}];
 uniform vec4 uAngelEstateHeight[${ANGEL_ESTATE_CUT_MAX}];
`;
const F_CLIP=`
 if (uAngelEstateCuts > 0) {
  float angelEstateHide = 0.0;
  for (int i=0; i<${ANGEL_ESTATE_CUT_MAX}; ++i) {
   if (i >= uAngelEstateCuts) break;
   vec4 area = uAngelEstateArea[i];
   vec4 height = uAngelEstateHeight[i];
   vec2 dist = abs(vAngelEstateWorld.xz - area.xy);
   if (dist.x <= area.z && dist.y <= area.w && vAngelEstateWorld.y > height.x) {
    float cover = smoothstep(height.x, height.x + height.y, vAngelEstateWorld.y) * height.z;
    angelEstateHide = max(angelEstateHide,cover);
   }
  }
  if (angelEstateHide > 0.0) {
   vec2 cell = mod(floor(gl_FragCoord.xy), 4.0);
   float bayer = mod(cell.x + 2.0 * cell.y, 4.0) * 4.0 + mod(2.0 * cell.x + cell.y, 4.0);
   if (angelEstateHide > (bayer + 0.5) / 16.0) discard;
  }
 }
`;
export function normalizeAngelEstateCut(r){
 if(!r||![r.x,r.z,r.halfX,r.halfZ,r.floor,r.cutY].every(valid)||r.halfX<=0||r.halfZ<=0)return null;
 const strength=valid(r.strength)?clamp(r.strength,0,1):1;
 if(strength===0)return null;
 // Includes tray, door step and the low main ownership plate even for a
 // malformed camera request below ground. A high gable plate crops alongside
 // its roof, so exact-colour geometry is never left floating.
 const lower=Math.max(r.floor+.195,r.cutY);
 return {x:r.x,z:r.z,halfX:r.halfX,halfZ:r.halfZ,lower,
  feather:valid(r.feather)?clamp(r.feather,.012,.45):.105,strength};
}
export function angelEstateCutCoverage(x,y,z,regions){
 let hide=0,used=0;
 for(const value of regions??[]){
  const r=normalizeAngelEstateCut(value);if(!r)continue;if(++used>ANGEL_ESTATE_CUT_MAX)break;
  if(![x,y,z].every(valid)||Math.abs(x-r.x)>r.halfX||Math.abs(z-r.z)>r.halfZ)continue;
  const u=clamp((y-r.lower)/r.feather,0,1);hide=Math.max(hide,u*u*(3-2*u)*r.strength);
 }
 return hide;
}
export function createAngelEstateCutaway(T,{enabled=true}={}){
 const count={value:0},area={value:Array.from({length:ANGEL_ESTATE_CUT_MAX},()=>new T.Vector4())};
 const height={value:Array.from({length:ANGEL_ESTATE_CUT_MAX},()=>new T.Vector4())};
 const originals=new Map(),active=new Map();let dead=false;
 function set(regions=[]){
  count.value=0;
  if(dead||!enabled)return 0;
  for(const value of regions??[]){
   if(count.value>=ANGEL_ESTATE_CUT_MAX)break;
   const r=normalizeAngelEstateCut(value);if(!r)continue;
   const i=count.value++;area.value[i].set(r.x,r.z,r.halfX,r.halfZ);height.value[i].set(r.lower,r.feather,r.strength,0);
  }
  return count.value;
 }
 function cloneMaterial(source){
  if(originals.has(source))return originals.get(source);
  const patched=source.clone(),hook=source.onBeforeCompile;
  const key=source.customProgramCacheKey();
  patched.onBeforeCompile=function(shader,renderer){
   hook?.call(this,shader,renderer);
   const v='#include <worldpos_vertex>',f='#include <clipping_planes_fragment>';
   // Non-standard shader/chunk versions fall through unaltered.
   if(!shader.vertexShader.includes(v)||!shader.fragmentShader.includes(f))return;
   shader.vertexShader=V_OUT+'\n'+shader.vertexShader.replace(v,v+V_WORLD);
   shader.fragmentShader=F_IN+'\n'+shader.fragmentShader.replace(f,f+F_CLIP);
   shader.uniforms.uAngelEstateCuts=count;shader.uniforms.uAngelEstateArea=area;shader.uniforms.uAngelEstateHeight=height;
  };
  patched.customProgramCacheKey=()=>key+'|angel-estate-cut-v1';
  originals.set(source,patched);return patched;
 }
 function attach(...layers){
  let added=0;if(dead||!enabled)return added;
  for(const layer of layers){
   if(!layer?.traverse)continue;
   layer.traverse(mesh=>{
    if(!mesh.isInstancedMesh||active.has(mesh)||Array.isArray(mesh.material))return;
    const source=mesh.material;
    if(!(source?.isMeshStandardMaterial||source?.isMeshBasicMaterial))return;
    const patched=cloneMaterial(source);
    active.set(mesh,{source,patched});mesh.material=patched;added++;
   });
  }
  return added;
 }
 function restore(mesh){
  const rec=active.get(mesh);if(!rec)return;
  if(mesh.material===rec.patched)mesh.material=rec.source;
  active.delete(mesh);
 }
 function detach(...layers){for(const layer of layers)layer?.traverse?.(restore);}
 function dispose(){if(dead)return;set();dead=true;for(const mesh of active.keys())restore(mesh);for(const material of originals.values())material.dispose();originals.clear();}
 return {attach,detach,set,clear:()=>set(),dispose,maxRegions:ANGEL_ESTATE_CUT_MAX};
}
