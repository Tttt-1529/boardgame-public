import {mergeGeometries} from '../../magical-athlete/presentation-v49/BufferGeometryUtils.js';

// One recognizable public-building family for both call sites. This does
// not define the property, clickable tile, price, seat, or banking actions.
export const ANGEL_BANK_SCALE=.81*.82;
const palette={
 foot:0x68635b,rust:0xa28b6c,stone:0xeee6ce,light:0xfbf0d7,shadow:0xb1a787,
 wall:0xd7c9a5,roof:0x285157,roofEdge:0x537c7a,door:0x263947,glass:0x537875,
 gold:0xe7b35d,sun:0xffdc89,deepGold:0x9d693d,brass:0xbc8648,
};
export function angelBankSites(game,map,coord,ground){
 if(game?.mapId!=='angel'||!Array.isArray(map?.tiles))return [];
 return map.tiles.filter(t=>t.type==='bank'&&!game.properties?.[t.id]).map(t=>{
  const [x,z]=coord(t),cove=t.id===24;
  // The second storefront sits in the east side of its quay landing.
  // Keep the pawn/path coordinate available; only the backdrop moves.
  return {tile:t.id,x:x+(cove?.52:.28),z:z+(cove?-.17:.12),anchor:[x,z],y:ground(t)+.27*.82};
 });
}
export function createAngelBankFront(T,scene){
 const parts=[];
 function paint(g,c,x=0,y=0,z=0){
  if(g.index){const h=g.toNonIndexed();g.dispose();g=h;}
  g.translate(x,y,z);
  const data=new Float32Array(g.attributes.position.count*3),color=new T.Color(palette[c]);
  for(let i=0;i<data.length;i+=3){data[i]=color.r;data[i+1]=color.g;data[i+2]=color.b;}
  g.setAttribute('color',new T.BufferAttribute(data,3));parts.push(g);
 }
 function box(c,x,y,z,w,h,d){if(w>0&&h>0&&d>0)paint(new T.BoxGeometry(w,h,d),c,x,y,z);}
 function cylinder(c,x,y,z,r,h){paint(new T.CylinderGeometry(r,r,h,14,1,false).rotateX(Math.PI/2),c,x,y,z);}
 function extruded(c,points,depth,x,y,z,holes=[]){
  const ring=values=>{const path=new T.Path();values.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));path.closePath();return path;};
  const s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();
  s.holes.push(...holes.map(ring));
  paint(new T.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:1}),c,x,y,z);
 }
 // Side elevations read as one continuous limestone plinth. Keep clear of
 // the original walking plane, with the roof and emblem behind the entry.
 box('foot',0,.055,.012,1.71,.06,1.14);
 box('shadow',0,.106,.02,1.64,.062,1.08);
 box('stone',0,.16,-.035,1.52,.052,.94);
 box('wall',0,.52,-.13,1.38,.67,.73);
 box('shadow',0,.84,-.12,1.54,.10,.80);
 box('roofEdge',0,.909,-.15,1.59,.072,.85);
 box('roof',0,.97,-.17,1.56,.094,.77);
 const arch=(rx,ry,sill,loops=10)=>[
  [-rx,sill],[rx,sill],...Array.from({length:loops+1},(_,i)=>[rx*Math.cos(Math.PI*i/loops),ry*Math.sin(Math.PI*i/loops)]),
 ];
 // Flat vertical portico with a genuinely arched opening, not a decal.
 const entrance=arch(.29,.283,-.40);
 extruded('stone',arch(.406,.408,-.445),.096,0,.626,.246,[entrance]);
 extruded('door',entrance,.027,0,.626,.252);
 box('brass',0,.475,.289,.049,.081,.026);
 box('light',0,.19,.515,.573,.063,.223);
 box('stone',0,.134,.562,.636,.061,.161);
 box('shadow',0,.076,.598,.715,.056,.104);
 // Lower front windows on each wing, upper glazing across rear.
 for(const x of [-.519,.519]){
  box('shadow',x,.483,.244,.263,.394,.061);
  box('glass',x,.496,.279,.162,.282,.029);
  box('stone',x,.288,.289,.234,.042,.051);
  box('roofEdge',x,.510,.296,.181,.033,.017);
  box('shadow',x,.61,-.501,.27,.27,.02);
  box('glass',x,.618,-.518,.16,.16,.023);
 }
 // A deep, readable horizontal silhouette under the coin. Facing the 44°
 // camera is preferred to front text that would be 3 pixels high on phone.
 extruded('roof',[[-.50,0],[.50,0],[.40,.151],[.28,.198],[-.28,.198],[-.40,.151]],.79,0,.997,-.53);
 box('gold',.31,1.069,.282,.477,.059,.121);
 // A bronze island coin: square perforation, pale raised rim, warmer body.
 // There is actual negative space through the emblem, not an emoji/label.
 const cx=.43,cy=1.459,cz=.217;
 const outline=(r,n)=>Array.from({length:n},(_,i)=>[r*Math.cos(i*Math.PI*2/n),r*Math.sin(i*Math.PI*2/n)]);
 const hole=[[-.100,-.100],[-.100,.100],[.100,.100],[.100,-.100]];
 extruded('deepGold',outline(.335,24),.071,cx,cy,cz,[hole]);
 extruded('gold',outline(.309,24),.037,cx,cy,cz+.068,[hole]);
 extruded('sun',outline(.329,24),.014,cx,cy,cz+.105,[outline(.277,24).reverse()]);
 for(const x of [-.219,.219])cylinder('deepGold',cx+x,cy,cz+.113,.029,.014);
 box('deepGold',cx,1.132,.257,.288,.077,.20);
 const geo=mergeGeometries(parts);parts.forEach(p=>p.dispose());geo.computeBoundingBox();geo.computeBoundingSphere();
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.69,metalness:.055});
 const mesh=new T.InstancedMesh(geo,mat,8);mesh.name='Angel Island | Seashell Savings bank family';
 mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;scene.add(mesh);
 const matrix=new T.Object3D();let key='';
 function update(sites){
  const code=sites.map(s=>[s.tile,s.x,s.y,s.z,s.scale].join(':')).join('/');
  if(code===key)return;key=code;mesh.count=Math.min(sites.length,8);mesh.visible=mesh.count>0;
  for(let i=0;i<mesh.count;i++){
   const s=sites[i];matrix.position.set(s.x,s.y,s.z);matrix.scale.setScalar(s.scale??ANGEL_BANK_SCALE);matrix.updateMatrix();
   mesh.setMatrixAt(i,matrix.matrix);
  }
  mesh.instanceMatrix.needsUpdate=true;
 }
 return {mesh,update,triangles:geo.attributes.position.count/3,dispose(){mesh.removeFromParent();mesh.dispose();geo.dispose();mat.dispose();}};
}
