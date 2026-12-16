// Controlled single-material-zone diffuse bounce for the original Angel cast.
// It does not emit light, alter original pigment, add meshes/lights, mutate
// a shared material, or change any dark/neutral seat badge or swatch.
const key='angel-portrait-diffuse-wrap-v1';
const SKIN=Object.freeze({
 'char-courier':['peach'],'char-fox':['umber','peach'],'char-pilot':['peach'],'char-garden':['brownskin']
});
const MATERIAL_SPIRIT=Object.freeze({
 'spirit-sun':{gold:.37,cocoa:.12},
 'spirit-fog':{lavender:.56,violet:.37,lilac:.17},
 'spirit-sprout':{sprout:.40,champagne:.32,jade:.12}
});
const CLOTH=new Set(['tailored coat','pear torso','front body panel','wide boiler vest','trumpet shaped skirt','round torso','fitted sleeve']);
const ACCESSORIES=/^(socket|seat|angel_seat|angel_face_sculpt|angel_visor|rig_ui)\b/;
const sourceName=o=>String(o?.userData?.name??o?.name??'');
const strip=o=>sourceName(o).replace(/\.?\d{3}$/,'');
function descendant(o,pat){for(let n=o.parent;n;n=n.parent)if(pat.test(sourceName(n)))return true;return false;}
function scope(node,role){
 const mat=node.material;
 if(!node.isMesh||!mat?.isMeshStandardMaterial||Array.isArray(mat)||mat.transparent||mat.toneMapped===false||mat.opacity!==1||ACCESSORIES.test(sourceName(node)))return null;
 const color=mat.name?.startsWith('雾港_')?mat.name.slice(3):null;
 if(!color)return null;
 if(role.startsWith('spirit-')){
  const bounce=MATERIAL_SPIRIT[role]?.[color];
  // Do not override orbit, rim, textures on ritual props or eye pupils. Sun
  // gold is the front relief only, never the matching external brass orbit.
  if(!bounce||!descendant(node,/^pivot_(?:sun_relief|spirit)[._]?\d*$/))return null;
  if(role==='spirit-sun'&&color==='gold'&&!descendant(node,/^pivot_sun_relief[._]?\d*$/))return null;
  return {zone:'spirit',bounce};
 }
 if(!Object.hasOwn(SKIN,role))return null;
 if(SKIN[role].includes(color)&&descendant(node,/^pivot_head[._]?\d*$/))
  return {zone:'skin',bounce:role==='char-garden'?.69:role==='char-fox'?.58:.52};
 // The selected eye socket bevel receives only a small amount. Do not soften
 // pupils, lash, catchlight or the new J visor indicators.
 if(role!=='char-pilot'&&color==='oceanNight'&&descendant(node,/^actuated_eye_[+-]?\d+(?:[._]\d+)?$/))
  return {zone:'socket',bounce:.27};
 if(CLOTH.has(strip(node))&&descendant(node,/^pivot_performance[._]?\d*$/))
  return {zone:'cloth',bounce:color==='petrol'||color==='jade'?.36:.24};
 return null;
}
const injection=`
 #include <lights_fragment_end>
 // Bounded, diffuse-only bounced daylight computed from local surface normal
 // and irradiance already present in this material, in linear light.
 float pLum=dot(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,vec3(.2126,.7152,.0722));
 float pShadow=1.0-smoothstep(.17,.57,pLum);
 float pTurn=1.0-smoothstep(.35,.98,abs(normal.z));
 float pDown=1.0-smoothstep(-.50,.42,normal.y);
 float pMask=pShadow*(.26+.49*pDown+.25*pTurn);
 reflectedLight.indirectDiffuse+=diffuseColor.rgb*(uAngelPortraitBounce*pMask);
`;
const disabled=q=>q==='low'||q==='speed'||q==='off'||q===false;
export function applyAngelPortraitLight(T,root,{role='',quality='standard'}={}){
 role=typeof role==='string'?role:'';
 const puppet=root&&typeof root.traverse==='function',records=[],cache=new Map(),stats={};let active=false,disposed=false;
 if(puppet)root.traverse(node=>{
  const rule=scope(node,role),base=node.material;
  if(!rule||base.onBeforeCompile!==T.Material.prototype.onBeforeCompile)return;
  const id=base.uuid+'/'+rule.bounce;
  let item=cache.get(id);
  if(!item){
   const current={value:rule.bounce},clone=base.clone();
   clone.name=base.name;clone.userData={...base.userData,portraitDiffuseOnly:true};
   clone.onBeforeCompile=shader=>{
    const tag='#include <lights_fragment_end>';
    if(!shader.fragmentShader.includes(tag))return;
    shader.uniforms.uAngelPortraitBounce=current;
    shader.fragmentShader='uniform float uAngelPortraitBounce;\n'+shader.fragmentShader.replace(tag,injection);
   };
   clone.customProgramCacheKey=()=>key;
   item={clone,current,bounce:rule.bounce};cache.set(id,item);
  }
  records.push({node,base,item});stats[rule.zone]=(stats[rule.zone]??0)+1;
 });
 function setQuality(q){
  if(disposed)return;
  const enabled=!disabled(q);
  for(const a of cache.values())a.current.value=a.bounce*(q==='cinematic'?1:q==='balanced'?.84:.91);
  if(enabled===active)return;
  if(enabled){for(const {node,base,item} of records)if(node.material===base)node.material=item.clone;}
  else for(const {node,base,item} of records)if(node.material===item.clone)node.material=base;
  active=enabled;
 }
 setQuality(quality);
 return {count:records.length,stats:Object.freeze(stats),setQuality,dispose(){
  if(disposed)return;setQuality('off');disposed=true;
  for(const {clone} of cache.values())clone.dispose();cache.clear();records.length=0;
 }};
}
