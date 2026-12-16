import {createAngelRoundPlot,createAngelDashedPlot} from './angel-rounded-boundaries.mjs';
// Original modular Angel Island street architecture, editable in dimensions/tables below.
// Axis: X across the façade, Y upwards, +Z toward the board's camera.
const OWNER=/^#[0-9a-f]{6}$/i,neutral='#8d7565';
export const ANGEL_ESTATE_MATERIALS=Object.freeze({
 plot:'#e2c9a5',plaster:'#fff2d5',cap:'#d8ba94',trim:'#f6dec0',glass:'#455461',
 window:'#a78e6d',leaf:'#829777',owner:'#ffffff',plaque:'#ffffff'
});
const levels=Object.freeze([
 Object.freeze({name:'plot',w:1.42,d:.98,h:0,stories:0,eave:0}),
 Object.freeze({name:'cottage',w:1.14,d:.77,h:.48,stories:1,eave:.048}),
 Object.freeze({name:'duplex',w:1.21,d:.83,h:.73,stories:2,eave:.064}),
 Object.freeze({name:'tower',w:1.28,d:.89,h:1.16,stories:3,eave:.081}),
 Object.freeze({name:'villa',w:1.42,d:.94,h:1.48,stories:4,eave:.100})
]);
export function angelEstateTier(level){
 const n=Number.isFinite(Number(level))?Math.trunc(Number(level)):0;
 return levels[Math.min(4,Math.max(0,n))];
}
const between=(x,a,b)=>Math.min(b,Math.max(a,x));
// Simple gable profile with half-width=.50, eaves height=0, ridge=.50.
// Front and rear use distinct coplanar triangles for a crisp miniature silhouette.
function gable(T){
 const points=[[-.5,0,.5],[.5,0,.5],[0,.5,.5],[-.5,0,-.5],[.5,0,-.5],[0,.5,-.5]];
 const tris=[[0,1,2],[4,3,5],[0,2,5],[0,5,3],[1,4,5],[1,5,2],[0,3,4],[0,4,1]];
 const pos=tris.flatMap(tri=>tri.flatMap(i=>points[i]));
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.computeVertexNormals();
 return geo;
}
function paint(T,color,roughness=.85){return new T.MeshStandardMaterial({color,roughness});}
// Use the same dimensions in the 3-D mosaic and the board's labelled elevation.
export function describeAngelEstate(spec,push){
  const n=between(Number.isFinite(Number(spec.level))?Math.trunc(Number(spec.level)):0,0,4);
  const s=angelEstateTier(n),built=n>0,owned=OWNER.test(spec.color??''),owner=owned?spec.color:neutral;
  const large=spec.tileType==='large',reg=((Number(spec.region)||0)%3+3)%3;
  const purpose=String(spec.building??'house');
  const x=Number(spec.x)||0,y=Number(spec.y)||0,z=Number(spec.z)||0,k=between(Number(spec.scale)||1,.1,3);
  // Local part list is raster-free; grouped by geometry and material globally at build time.
  let zz=0,structure=false;
  const part=(shape,material,px,py,pz,w,h,d,rz=0,rx=0,color=undefined)=>
   push(shape,material,[x+px*k,y+py*k,z+(pz+zz)*k],[w*k,h*k,d*k],rz,rx,color,structure?spec.tile:null,y+.13*k,material==='owner'&&shape==='gable');
  const boardW=large?1.88:1.70,boardD=large?1.37:1.20;
  if(!spec.structureOnly){
   part(spec.sideLot?'round-plot':'box','plot',0,.035,0,boardW,.12,boardD);
   if(spec.sideLot){
    if(!built){
     // A genuine open property uses separated rounded dashes, never a
     // solid roadmap border or a colored room/ownership override.
     part('round-plot','lot-floor',0,.105,0,boardW,.048,boardD);
     part('dash-plot','lot-mark',0,.135,0,boardW,.018,boardD);
    }else part('round-plot','trim',0,.105,0,boardW-.08,.05,boardD-.08);
   }else part('box','trim',0,.105,0,boardW-.08,.05,boardD-.08);
   if(owned){
    for(const face of [-1,1])part('box','plaque',0,.094,face*boardD*.501,.38,.087,.018,0,0,owner);
    part('box','plaque',-.54,.145,boardD*.407,.24,.026,.105,0,0,owner);
   }
  }
  if(!built){
   if(spec.structureOnly||spec.sideLot)return;
   part('box','plot',0,.134,-.022,boardW-.32,.023,boardD-.25);
   for(const side of [-1,1]){
    part('box','cap',side*(boardW*.42),.154,0,.036,.042,boardD*.70);
    part('box','cap',0,.154,side*(boardD*.39),boardW*.84,.042,.034);
    for(const near of [-1,1])part('box','plaster',side*boardW*.42,.184,near*boardD*.39,.079,.105,.079);
   }
   return;
  }
  structure=true;
  if(purpose==='park'){
   part('box','leaf',0,.141,0,s.w,.055,s.d);
   part('barrel','cap',0,.20,0,.28,.145,.28);
   part('barrel','owner',0,.28,0,.22,.066,.22,0,0,owner);
   for(const side of [-1,1]){
    part('box','plaster',side*.48,.236,.03,.085,.18,.38);
    part('box','cap',side*.48,.34,.03,.12,.039,.41);
   }
   return;
  }
  zz=-.33;
  const w=s.w+(large&&n<4?.08:0),d=s.d,h=s.h,base=.13,top=base+h;
  const retail=['mall','bookstore'].includes(purpose),pitch=n===1?.38:n===2?.35:.29;
  // All levels and uses share the same architectural kit. The neutral plinth
  // reads as solid stone; the near-black glazing preserves contrast on mobile.
  part('box','cap',0,base+.05,0,w+.07,.10,d+.06);
  part('box','plaster',0,base+h*.5,0,w,h,d);
  const eave=s.eave,trimDepth=.038;
  part('box','owner',0,top-eave*.34,0,w+.132,eave,d+.105,0,0,owner);
  part('box','trim',0,top-eave*.84,0,w+.076,.026,d+.055);
  // Fixed height ratios make the two facades and every camera agree on the
  // count: one band of lit windows per level, dark jambs, brighter inner glass.
  const storyYs=n===1?[.51]:n===2?[.31,.68]:n===3?[.21,.48,.73]:[.17,.36,.56,.75];
  for(const [i,f] of storyYs.entries()){
   if(i>0)part('box','trim',0,base+h*f-.107,0,w+.029,.030,d+.035);
   for(const face of [-1,1]){
    const sy=base+h*f,facade=d*.50;
    const ww=w*(retail&&i===0&&face===1?.238:reg===1?.173:.184),wh=n===1?.136:.151;
    for(const side of [-1,1]){
     const cx=side*w*.263;
     part('box','glass',cx,sy,face*(facade+.013),ww,wh,trimDepth);
     // A sheltered neutral amber pane reads as window light, not player color.
     part('box','window',cx,sy+.009,face*(facade+.035),ww*.69,wh*.65,.015);
    }
   }
  }
  for(const face of [-1,1]){
   const facade=d*.50,doorH=.224,doorW=w*.17;
   part('box','trim',0,base+.112,face*(facade+.009),doorW+.05,doorH+.039,.038);
   part('box','glass',0,base+.112,face*(facade+.035),doorW,doorH,.021);
   part('box','cap',0,base+.020,face*(facade+.045),doorW+.08,.049,.105);
   // Accents are architectural, not scenery: a near-black lintel with n
   // castellated cream incisions visible without identifying any seat hue.
   // It rides just below the eave so a roof doesn't occlude it at board yaw.
   const lintelY=top-eave*.80-.083,lintelD=facade+.040;
   part('box','glass',0,lintelY,face*lintelD,.334,.091,.031);
   for(let mark=0;mark<n;mark++)part('box','plaster',(mark-(n-1)/2)*.067,lintelY,face*(lintelD+.018),.034,.057,.012);
   if(owned)part('box','plaque',0,top+pitch*.204,face*(d*.5+.094),.204,.085,.016,0,0,owner);
  }
  part('gable','owner',0,top+.029,0,w+.172,pitch*2,d+.170,0,0,owner);
  part('box','owner',0,top+pitch+.026,0,.066,.040,d+.162,0,0,owner);
  if(purpose==='energy'){
   part('barrel','cap',w*.38,top+.153,-d*.19,.052,.35,.052);
   part('barrel','owner',w*.38,top+.337,-d*.19,.068,.066,.068,0,0,owner);
  }
 };
export function createAngelEstateSystem(T){
 const shapes={'round-plot':createAngelRoundPlot(T),'dash-plot':createAngelDashedPlot(T),box:new T.BoxGeometry(1,1,1),gable:gable(T),top:new T.CylinderGeometry(1,1,1,16),barrel:new T.CylinderGeometry(1,1,1,8)};
 const mats={
  'lot-floor':paint(T,'#AE9974'),'lot-mark':paint(T,'#FFF2CC'),plot:paint(T,ANGEL_ESTATE_MATERIALS.plot), plaster:paint(T,ANGEL_ESTATE_MATERIALS.plaster), cap:paint(T,ANGEL_ESTATE_MATERIALS.cap), trim:paint(T,ANGEL_ESTATE_MATERIALS.trim), glass:paint(T,ANGEL_ESTATE_MATERIALS.glass,.56),
  window:new T.MeshStandardMaterial({color:ANGEL_ESTATE_MATERIALS.window,roughness:.76,emissive:0x735630,emissiveIntensity:.16}),
  leaf:paint(T,ANGEL_ESTATE_MATERIALS.leaf), owner:paint(T,ANGEL_ESTATE_MATERIALS.owner,.69), plaque:new T.MeshBasicMaterial({color:ANGEL_ESTATE_MATERIALS.plaque,toneMapped:false})
 };
 const scratch=new T.Object3D(),hue=new T.Color();

 function build(entries){
  const out=new T.Group(),batched=new Map(),animated=new Map(),frame=new T.Matrix4();out.name='Angel Island modular estates';
  const push=(shape,mat,position,scale,rz,rx,color,tile,base,roof)=>{
   if(!Object.hasOwn(shapes,shape)||scale.some(s=>s<=0))return;
   const id=shape+':'+mat;if(!batched.has(id))batched.set(id,{shape,mat,rows:[]});
   scratch.position.set(...position);scratch.scale.set(...scale);scratch.rotation.set(rx,0,rz);scratch.updateMatrix();
   batched.get(id).rows.push({matrix:scratch.matrix.clone(),color,tile,base,roof});
  };
  for(const e of entries)describeAngelEstate(e,push);
  for(const {shape,mat,rows} of batched.values()){
   const m=new T.InstancedMesh(shapes[shape],mats[mat],rows.length);m.name=shape+':'+mat;
   rows.forEach(({matrix,color,tile,base,roof},i)=>{
    m.setMatrixAt(i,matrix);if(color)m.setColorAt(i,hue.set(color));
    if(Number.isInteger(tile)){if(!animated.has(tile))animated.set(tile,[]);animated.get(tile).push({m,i,matrix,base,roof});}
   });
   m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere();out.add(m);
  }
  let lastTile,lastHeight=1,lastRoof=1;
  out.userData.setConstruction=(tile,factor=1,roofFactor=factor)=>{
   const height=between(Number.isFinite(factor)?factor:1,0,1);
   const roofHeight=between(Number.isFinite(roofFactor)?roofFactor:height,0,1);
   if(lastTile===tile&&lastHeight===height&&lastRoof===roofHeight)return;
   const touched=new Set();
   const place=(id,h,r=h)=>{
    for(const {m,i,matrix,base,roof} of animated.get(id)??[]){
     const b=roof?r:h;
     frame.copy(matrix);const e=frame.elements;
     if(b===0){frame.makeScale(0,0,0);frame.setPosition(matrix.elements[12],base-.053,matrix.elements[14]);}
     else {e[1]*=b;e[5]*=b;e[9]*=b;e[13]=base+(e[13]-base)*b;}
     m.setMatrixAt(i,frame);touched.add(m);
    }
   };
   if(lastTile!==tile&&(lastHeight!==1||lastRoof!==1))place(lastTile,1);
   place(tile,height,roofHeight);
   for(const m of touched)m.instanceMatrix.needsUpdate=true;
   if((height<1||roofHeight<1)&&touched.size)lastTile=tile;else lastTile=null;
   lastHeight=height;lastRoof=roofHeight;
  };
  out.userData.dispose=()=>{for(const m of out.children)m.dispose();};
  out.userData.batchCount=batched.size;out.userData.plotCount=entries.length;
  return out;
 }
 return {build,dispose(){for(const g of Object.values(shapes))g.dispose();for(const m of Object.values(mats))m.dispose();}};
}
export function createAngelEstate(T,fields={}){
 const engine=createAngelEstateSystem(T),object=engine.build([fields]);
 return {object,dispose(){object.userData.dispose();engine.dispose();}};
}
