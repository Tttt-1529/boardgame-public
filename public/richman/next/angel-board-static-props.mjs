// Island scenery batching. Only the code path that previously instanced static
// board props consumes this view; author GLB and the animated pawn pack are untouched.
import {mergeGeometries} from '../../magical-athlete/presentation-v49/BufferGeometryUtils.js';
const cache=new WeakMap();
const signature=g=>Object.entries(g.attributes).sort(([a],[b])=>a.localeCompare(b)).map(([key,v])=>
 [key,v.itemSize,v.normalized,v.array.constructor.name].join(':')).join('/')+(g.index?'/i':'/v');
const eligible=(o,asset)=>!asset.animations?.length&&!o.isSkinnedMesh&&!o.isInstancedMesh&&o.material?.isMeshStandardMaterial&&
 !o.material.transparent&&o.material.opacity===1&&!o.material.alphaTest&&!o.material.alphaHash&&!o.material.alphaToCoverage&&o.material.depthWrite!==false&&
 !o.material.transmission&&!o.material.wireframe&&(o.material.blending??1)===1&&o.visible&&
 !o.material.morphTargets&&!o.geometry?.groups?.length&&o.geometry?.drawRange.start===0&&o.geometry?.drawRange.count===Infinity&&
 !Object.keys(o.geometry?.morphAttributes??{}).length&&!Object.values(o.geometry?.attributes??{}).some(a=>a.isInterleavedBufferAttribute||a.isInstancedBufferAttribute)&&
 o.matrixWorld.determinant()>0;
export function staticIslandParts(T,asset){
 if(cache.has(asset))return cache.get(asset);
 const entries=[],groups=new Map(),identity=new T.Matrix4();
 asset.model.updateMatrixWorld(true);
 let input=0,batches=0,collapsed=0;
 asset.model.traverse(o=>{
  if(!o.isMesh||!o.geometry||!o.material||Array.isArray(o.material))return;
  input++;const entry={geometry:o.geometry,material:o.material,matrix:o.matrixWorld};
  if(!eligible(o,asset)){entries.push(entry);return;}
  const id=o.material.uuid+'/'+signature(o.geometry);
  if(!groups.has(id))groups.set(id,[]);
  groups.get(id).push(entry);
 });
 for(const set of groups.values()){
  if(set.length<2){entries.push(...set);continue;}
  const temporary=set.map(x=>x.geometry.clone().applyMatrix4(x.matrix));
  let geo;
  try{geo=mergeGeometries(temporary,false);}catch{geo=null;}
  finally{temporary.forEach(x=>x.dispose());}
  if(!geo){entries.push(...set);continue;}
  geo.computeBoundingSphere();entries.push({geometry:geo,material:set[0].material,matrix:identity});
  batches++;collapsed+=set.length-1;
 }
 const result={entries,stats:{input,output:entries.length,batches,collapsed}};
 cache.set(asset,result);return result;
}

// Color-only differences among opt-in sheets can be batched in one draw.
// Keep exact material baselines available for legacy maps, unsupported
// inputs, and geometric regressions. No animation, decal, map, or effect
// comes through this palette pass.
const paletteCache=new WeakMap();
function packable(T,e){
 const {material:m,geometry:g,matrix:a}=e;
 return ['MeshStandardMaterial','MeshPhysicalMaterial'].includes(m?.type)&&(!m.isMeshPhysicalMaterial||[m.sheen,m.iridescence,m.transmission,m.anisotropy,m.dispersion].every(x=>!x))&&m.opacity===1&&!m.transparent&&!m.alphaTest&&!m.alphaHash&&!m.alphaToCoverage&&m.depthWrite&&m.depthTest&&m.colorWrite&&
  !m.vertexColors&&!m.wireframe&&!m.flatShading&&m.fog===true&&m.blending===1&&!m.clippingPlanes&&
  !m.stencilWrite&&!m.polygonOffset&&m.toneMapped&&m.onBeforeCompile===T.Material.prototype.onBeforeCompile&&
  !Object.keys(m).some(k=>(k==='map'||/Map$/.test(k))&&m[k])&&
  !g.getAttribute('color')&&!Object.keys(g.morphAttributes??{}).length&&!g.groups?.some(x=>x.materialIndex!==0)&&
  g.drawRange.start===0&&g.drawRange.count===Infinity&&a.determinant()>0;
}
// Only differences in uniform albedo are factored out. Every relevant
// non-albedo lighting and raster parameter has to stay the same.
const finish=m=>JSON.stringify([m.type,m.ior,m.specularIntensity,m.specularColor?.toArray(),m.clearcoat,m.clearcoatRoughness,m.clearcoatNormalScale?.toArray(),m.roughness,m.metalness,m.emissive.toArray(),m.emissiveIntensity,m.envMapIntensity,
 m.lightMapIntensity,m.aoMapIntensity,m.normalMapType,m.normalScale.toArray(),m.bumpScale,m.displacementScale,m.displacementBias,
 m.side,m.shadowSide,m.depthFunc,m.dithering,m.stencilFunc,m.blendSrc,m.blendDst,m.blendEquation,m.forceSinglePass,m.premultipliedAlpha]);
export function staticIslandPaletteParts(T,asset){
 if(paletteCache.has(asset))return paletteCache.get(asset);
 const warm=staticIslandParts(T,asset),entries=[],matrices=new Map(),identity=new T.Matrix4();
 for(const e of warm.entries){
  if(asset.animations?.length||!packable(T,e)){entries.push(e);continue;}
  const key=finish(e.material)+'//'+signature(e.geometry);
  if(!matrices.has(key))matrices.set(key,[]);
  matrices.get(key).push(e);
 }
 let groups=0,drop=0;
 for(const parts of matrices.values()){
  if(parts.length<2||new Set(parts.map(p=>p.material.uuid)).size<2){entries.push(...parts);continue;}
  const copies=parts.map(({geometry,material,matrix})=>{
   const g=geometry.clone();if(!matrix.equals(identity))g.applyMatrix4(matrix);const count=g.getAttribute('position').count,colors=new Float32Array(count*3),c=material.color;
   for(let i=0;i<colors.length;i+=3){colors[i]=c.r;colors[i+1]=c.g;colors[i+2]=c.b;}
   g.setAttribute('color',new T.BufferAttribute(colors,3));return g;
  });
  let out;
  try{out=mergeGeometries(copies,false);}catch{out=null;}
  finally{copies.forEach(g=>g.dispose());}
  if(!out){entries.push(...parts);continue;}
  const m=parts[0].material.clone();m.color.set(0xffffff);m.vertexColors=true;
  out.computeBoundingSphere();entries.push({geometry:out,material:m,matrix:identity});
  groups++;drop+=parts.length-1;
 }
 const result={entries,stats:{source:warm.entries.length,output:entries.length,paletteBatches:groups,paletteCollapsed:drop}};
 paletteCache.set(asset,result);
 return result;
}
