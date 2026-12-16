// The garden GLB animates its shaft and right sleeve on sibling tracks.
// Resolve the finished arm pose, not the decorative socket near her hip.
// Everything here lives in the performance pivot's local frame: board tilt,
// nonuniform body scale and the studio camera cannot change the constraint.
const key=o=>String(o.userData?.name??o.name).replace(/[._]?0\d{2}$/,'').replaceAll(' ','_');
const clamp=(v,a,b)=>Math.min(b,Math.max(v,a));

function handle(T,shaft){
 // A turned lacquer grip with a jade seed, brass ferrules and a warm leather
 // wrap. One small draw per enhanced garden figure, no texture or scene pass.
 const brass=0xffcb67,jade=0x69d1bd,leather=0x682b30;
 const profile=[
  [0,-.625,jade],[.033,-.614,jade],[.048,-.589,jade],[.046,-.565,jade],
  [.029,-.546,brass],[.042,-.54,brass],[.042,-.524,brass],[.034,-.518,leather],
  [.036,-.464,leather],[.041,-.459,brass],[.041,-.448,brass],[.036,-.443,leather],
  [.035,-.236,leather],[.042,-.226,brass],[.043,-.207,brass],[.032,-.198,brass],
  [.031,-.188,jade],[.031,-.17,jade],[.019,-.163,brass]
 ];
 const g=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),14),colors=[];
 for(let i=0;i<g.attributes.position.count;i++)colors.push(...new T.Color(profile[i%profile.length][2]).toArray());
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.39,metalness:.19});
 const mesh=new T.Mesh(g,mat);mesh.name='garden_seed_handle';shaft.add(mesh);
 return {mesh,dispose(){mesh.removeFromParent();g.dispose();mat.dispose();}};
}

export function bindAngelParasolGrip(T,root,role,{quality='standard'}={}){
 if(role!=='char-garden'||!root?.traverse)return null;
 let pivot,arm;
 root.traverse(n=>{if(key(n)==='pivot_parasol')pivot=n;if(key(n)==='pivot_arm_1')arm=n;});
 const hand=arm?.children.find(n=>key(n)==='expressive_hand'&&n.isMesh);
 const shaft=pivot?.children.find(n=>key(n)==='parasol_shaft'&&n.isMesh);
 if(!hand||!shaft||arm.parent!==pivot.parent||!shaft.geometry?.attributes?.position)return null;
 const up=new T.Vector3(0,1,0),axis=up.clone().applyQuaternion(shaft.quaternion);
 if(axis.y<.8||Math.abs(shaft.scale.y-1)>.001)return null;
 const palm=new T.Vector3(),actual=new T.Vector3(),desired=new T.Vector3(),turn=new T.Quaternion();
 const savedQ=pivot.quaternion.clone(),savedP=pivot.position.clone(),decor=handle(T,shaft);
 // Pick the centre of the leather between the two ferrules, not the pivot
 // itself. Leave a small sideways offset within the original mitten.
 const grip=shaft.position.clone().addScaledVector(axis,-.337);
 let active=false,disposed=false;
 function restore(){
  if(!active)return;
  pivot.quaternion.copy(savedQ);pivot.position.copy(savedP);active=false;
 }
 function apply({riding=false}={}){
  restore();
  if(disposed||riding)return false; // The existing rider system stows the whole parasol.
  savedQ.copy(pivot.quaternion);savedP.copy(pivot.position);active=true;
  arm.updateMatrix();palm.copy(hand.position).applyMatrix4(arm.matrix);
  actual.copy(axis).applyQuaternion(savedQ);
  // Preserve authored twist and forward sweep. Guide the canopy *outside*
  // her flower brim instead of dragging its petals across her eyes on Cast.
  const x=clamp(.32+(.45-palm.x)*.96+.24*(actual.x-.13),.24,.65);
  const z=clamp(actual.z,-.30,.26);
  desired.set(x,Math.sqrt(1-x*x-z*z),z);
  pivot.quaternion.premultiply(turn.setFromUnitVectors(actual,desired));
  palm.x+=.018;
  pivot.position.copy(palm).sub(actual.copy(grip).multiply(pivot.scale).applyQuaternion(pivot.quaternion));
  return true;
 }
 function setQuality(next){decor.mesh.visible=next!=='speed';}
 setQuality(quality);
 return {apply,restore,setQuality,dispose(){if(!disposed){restore();decor.dispose();disposed=true;}}};
}
