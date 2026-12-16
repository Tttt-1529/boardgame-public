// Original, cloth/paint/leather finish for the four Angel GLBs.
// Slot names come from the glTF author nodes (GLTFLoader userData.name), not
// color matching. They remain distinct in the production rigid batch.
// Facial meshes and ownership wearables intentionally have no entries.
const slots={
 'char-courier':[
  ['tailored coat','petrol','cloth'],['fitted sleeve','seafoam','cloth'],['fitted sleeve.001','seafoam','cloth'],
  ['diagonal satchel harness','wood','leather'],['side postbag','amber','leather'],['leather bag flap','champagne','leather'],
  ['ridged tall messenger cap','petrol','cloth']
 ],
 'char-fox':[
  ['pear torso','clay','cloth'],['fitted sleeve.002','clay','cloth'],['fitted sleeve.003','clay','cloth'],
  ['front body panel','champagne','cloth'],['scout mini camera','berry','paint']
 ],
 'char-pilot':[
  ['fitted sleeve.004','steel','cloth'],['fitted sleeve.005','steel','cloth'],
  ['lift trolley arc nose','brightPurple','paint'],['wheel pod deck','steel','metal'],
  ['harness console','plum','paint'],['aviator fuselage cap','steel','paint'],
  ['front visor aluminum housing','shell','metal'],['wide boiler vest','iris','paint'],
  ['rubber wheel','night','rubber'],['rubber wheel.001','night','rubber'],['rubber wheel.002','night','rubber'],['rubber wheel.003','night','rubber']
 ],
 'char-garden':[
  ['scalloped fabric parasol','pink','cloth'],['trumpet shaped skirt','jade','cloth'],['round torso','teal','cloth'],
  ['fitted sleeve.006','sunshine','cloth'],['fitted sleeve.007','sunshine','cloth'],
  ['belt','redbean','leather'],['parasol shaft','wood','leather']
 ]
};
const data={
 cloth:{roughness:.89,metalness:0,coat:0,coatRoughness:1},
 leather:{roughness:.55,metalness:0,coat:.16,coatRoughness:.60},
 paint:{roughness:.42,metalness:.03,coat:.27,coatRoughness:.38},
 metal:{roughness:.38,metalness:.38,coat:.11,coatRoughness:.43},
 rubber:{roughness:.90,metalness:0,coat:0,coatRoughness:1}
};
const slotMaps=Object.fromEntries(Object.entries(slots).map(([role,rows])=>[role,new Map(rows.map(([node,mat,kind])=>[node,{material:'雾港_'+mat,kind}]))]));
function weave(T){
 // Periodic warp/weft relief: straight warp dominates, staggered weft is
 // weaker. No color map, random source, image URL, canvas or shader override.
 const size=32,pixels=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=2*Math.PI*(x+.5)/size,v=2*Math.PI*(y+.5)/size;
  const h=Math.round(128+23*Math.cos(4*u)+8*Math.cos(2*v+.52*Math.sin(4*u)));
  const i=4*(y*size+x);pixels.set([h,h,h,255],i);
 }
 const t=new T.DataTexture(pixels,size,size,T.RGBAFormat,T.UnsignedByteType);
 t.name='Angel original woven thread relief';t.colorSpace=T.NoColorSpace;
 t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(4,5);
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
 t.generateMipmaps=true;t.unpackAlignment=1;t.needsUpdate=true;
 return t;
}
export function createAngelCastFinish(T,root,role,{quality='standard'}={}){
 const map=slotMaps[role],bound=[],owned=new Map(),woven=new Set(),stats={};let thread,disposed=false;
 if(map&&root)root.traverse(node=>{
  if(!node.isMesh||!node.material?.isMeshStandardMaterial||Array.isArray(node.material))return;
  const rule=map.get(node.userData.name??node.name),material=node.material;
  if(!rule||material.name!==rule.material)return;
  const textured=rule.kind==='cloth'&&!!node.geometry?.getAttribute('uv')&&!material.bumpMap&&!material.normalMap;
  const key=material.uuid+'/'+rule.kind+'/'+textured;
  if(!owned.has(key)){
   const props=data[rule.kind],finish=material.clone();
   finish.roughness=props.roughness;finish.metalness=props.metalness;
   if(finish.isMeshPhysicalMaterial){
    finish.clearcoat=props.coat;finish.clearcoatRoughness=props.coatRoughness;
   }
   if(textured)woven.add(finish);
   finish.needsUpdate=true;owned.set(key,finish);
  }
  const finish=owned.get(key);node.material=finish;bound.push({node,material,finish});
  stats[rule.kind]=(stats[rule.kind]??0)+1;
 });
 const setQuality=next=>{
  if(disposed)return;
  const textured=next!=='speed'&&next!=='low'&&woven.size>0;
  if(textured)thread??=weave(T);
  for(const finish of woven){
   const bump=textured?thread:null;
   if(finish.bumpMap===bump)continue;
   finish.bumpMap=bump;finish.bumpScale=.039;finish.needsUpdate=true;
  }
 };
 setQuality(quality);
 return {count:bound.length,stats:Object.freeze(stats),setQuality,dispose(){
  if(disposed)return;
  disposed=true;
  for(const {node,material,finish} of bound)if(node.material===finish)node.material=material;
  for(const m of owned.values())m.dispose();
  thread?.dispose();thread=undefined;bound.length=0;owned.clear();woven.clear();
 }};
}
