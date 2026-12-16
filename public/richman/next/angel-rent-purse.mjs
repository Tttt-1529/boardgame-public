const cast=new Set(['courier','fox','pilot','garden']);
const curve=x=>{const v=Math.min(1,Math.max(0,x));return v*v*(3-2*v);};
const swell=(t,a,b,c,d)=>curve((t-a)/(b-a))*(1-curve((t-c)/(d-c)));
export function angelRentPursePose(receipt,id,role,t,{reduced=false,quality='standard',riding=false,bankrupt=false,result=false}={}){
 role=String(role).replace(/^char-/,'');
 if(receipt?.kind!=='rent'||receipt.from?.id!==id||receipt.to?.id===id||!Number.isFinite(receipt.amount)||receipt.amount<=0||
  !cast.has(role)||reduced||quality==='speed'||riding||bankrupt||result||!Number.isFinite(t)||t<=.052||t>=.91)return null;
 // The garden rig carries a parasol with the right hand. A small, steady
 // gesture in its other hand leaves that signed-in grip and feet grounded.
 const side=role==='garden'?0:1;
 const rise=swell(t,.06,.28,.40,.58),take=swell(t,.25,.42,.57,.77),tuck=swell(t,.55,.71,.82,.91);
 const lift=role==='pilot'?.61:role==='fox'?.82:role==='garden'?.78:1;
 const arm=[(-.75*rise-.34*take-.13*tuck)*lift,side===0?.13*take:-.13*take,
  (side===0?-1:1)*(.81*rise+1.27*take-.24*tuck)*lift];
 const other=[.12*tuck,.064*rise,(side===0?.15:-.25)*rise];
 return {role,side,gesture:'rent-purse',phase:t,stage:t<.30?'grasp':t<.61?'offer':'fold',
  left:side===0?arm:other,right:side===1?arm:other,head:[.205*rise-.14*take,.16*take*(side===0?-1:1),-.09*rise],
  lift:Math.max(.0,curve((t-.13)/.18)*(1-curve((t-.66)/.24))),lean:.11*rise-.38*take,
  payer:id,payee:receipt.to?.id,amount:receipt.amount,serial:receipt.id};
}
export function createAngelRentPurse(T,parent){
 const root=new T.Group();root.name='Angel | folded rent pouch';root.visible=false;parent.add(root);
 const skin=new T.MeshStandardMaterial({color:0x8e6747,roughness:.87,metalness:.012});
 const hem=new T.MeshStandardMaterial({color:0xcda373,roughness:.66,metalness:.15});
 const brass=new T.MeshStandardMaterial({color:0xe4b963,roughness:.42,metalness:.24});
 const seam=new T.MeshStandardMaterial({color:0xe5d0a0,roughness:.88});
 const parts=[];
 function add(g,m,x,y,z){parts.push(g);const o=new T.Mesh(g,m);o.position.set(x,y,z);root.add(o);return o;}
 const outline=[[0,-.51],[.127,-.478],[.221,-.391],[.243,-.294],[.208,-.196],[.113,-.093],[.084,-.061],[.041,-.039],[0,-.030]];
 const sack=add(new T.LatheGeometry(outline.map(([r,y])=>new T.Vector2(r,y)),14),skin,0,0,.008);sack.scale.z=.70;
 const brim=add(new T.CylinderGeometry(.105,.156,.112,12),hem,0,-.087,.0);brim.scale.z=.68;
 const cord=add(new T.TorusGeometry(.088,.013,7,14),brass,0,-.016,.005);cord.rotation.x=Math.PI*.5;
 const seal=add(new T.BoxGeometry(.092,.043,.023),hem,.064,-.261,.160);seal.rotation.z=.24;
 const fold=add(new T.BoxGeometry(.013,.167,.024),seam,-.068,-.291,.153);fold.rotation.z=.136;
 const tail=add(new T.BoxGeometry(.016,.128,.019),seam,.077,-.084,.068);tail.rotation.z=.43;
 const h=new T.Vector3(),tip=new T.Vector3();
 function draw(pose,hand,camera){
  root.visible=false;
  if(!pose||!hand?.isObject3D||pose.lift<.14||!camera)return null;
  // Top knot is placed on the actual rendered hand, not a decorative socket.
  hand.getWorldPosition(h);
  root.position.copy(h);
  root.quaternion.copy(camera.quaternion);
  root.rotateZ(pose.lean*(pose.side===0?-1:1));root.scale.setScalar(.62+.52*pose.lift);
  root.visible=true;
  cord.getWorldPosition(tip);
  return {stage:pose.stage,phase:+pose.phase.toFixed(3),side:pose.side,serial:pose.serial,actor:pose.payer,payee:pose.payee,
   amount:pose.amount,rightAtHand:+tip.distanceTo(h).toFixed(4)};
 }
 return {root,draw,clear(){root.visible=false;},dispose(){root.removeFromParent();parts.forEach(g=>g.dispose());[skin,hem,brass,seam].forEach(m=>m.dispose());}};
}
