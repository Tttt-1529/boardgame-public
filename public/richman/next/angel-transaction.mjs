import {sideBoardEnabled} from './side-board-scope.mjs';
// Presentation of completed property actions. Uses only the room's existing
// authoritative receipt and final property; no new flag in the save schema.
export const ANGEL_CONSTRUCTION_CONTACT=.69;
const ease=t=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u);};
const ramp=(t,a,b)=>ease((t-a)/(b-a));
const roles={
 'char-courier':{lift:1.55},'char-fox':{lift:1.80},
 'char-pilot':{lift:1.62},'char-garden':{lift:1.55}
};
export function angelTransaction(g,cue,{reduced,quality}={}){
 const m=g?.motion;
 const valid=m?.kind==='build'||g?.mapId!=='angel'&&m?.kind==='effect'&&m.card==='build';
 if(!sideBoardEnabled(g?.mapId)||reduced||quality==='speed'||!valid||
    cue?.id!==m.serial||cue?.actor!==m.actor||!['purchase','build'].includes(cue?.key)||
    !Number.isInteger(cue.tile)||!Number.isFinite(cue.phase)||cue.phase<0||cue.phase>=1)return null;
 const property=g.properties?.[cue.tile],player=g.players?.find(p=>p.id===cue.actor);
 if(property?.owner!==cue.actor||!player||player.bankrupt)return null;
 const type=cue.key==='build'?'raise':'deed';
 if(type==='raise'&&(!Number.isInteger(property.level)||property.level<1))return null;
 // Never briefly shrink a two-storey upgrade below the previous tier's
 // roof height. A rebuilt park settles only the lighter ground-level pieces.
 const min=property.building==='park'?.78:[1,.0,.76,.72,.83][Math.min(4,property.level)]??.74;
 const t=cue.phase;
 return {type,tile:cue.tile,actor:cue.actor,phase:t,
  stage:t<.25?'prepare':t<.72?(type==='raise'?'build':'receive'):'settle',
  lens:.177*ramp(t,.10,.46)*(1-ramp(t,.62,.98)),
  height:type==='raise'?min+(1-min)*ramp(t,.13,ANGEL_CONSTRUCTION_CONTACT)-.022*ramp(t,.71,.78)*(1-ramp(t,.80,.94)):1};
}
export function sampleAngelTransactionPose(beat,role,{riding=false}={}){
 if(!beat||riding||!roles[role])return null;
 const {phase:t,type}=beat,clamp=Math.max(0,ramp(t,.06,.32)*(1-ramp(t,.66,.97)));
 const read=ramp(t,.24,.52)*(1-ramp(t,.68,.91));
 const hit=type==='raise'?ramp(t,.38,.54)*(1-ramp(t,.55,.77)):0;
 return {lift:-roles[role].lift*clamp+.16*hit,reach:-.19*clamp+.14*hit,
  pitch:.28*read,yaw:-.31*read,tilt:-.11*read,
  paperScale:(.70+.30*ramp(t,.21,.37))*(1-.45*ramp(t,.70,.91)),
  show:t>=.19&&t<.86,scroll:type==='raise',stage:beat.stage};
}

const key=o=>String(o.userData?.name??o.name).replace(/[._]?0\d{2}$/,'').replaceAll(' ','_');
export function bindAngelTransaction(T,object,role){
 if(!roles[role]||!object?.traverse)return null;
 let arm,head;
 object.traverse(n=>{if(key(n)==='pivot_arm_0')arm=n;if(key(n)==='pivot_head')head=n;});
 const hand=arm?.children.find(n=>key(n)==='expressive_hand'&&n.isMesh);
 if(!hand||!head)return null;
 const armQ=arm.quaternion.clone(),headQ=head.quaternion.clone(),delta=new T.Quaternion(),rot=new T.Euler();
 const paper=new T.Group();paper.name='palm-coast-fold';
 // Lazily build a one-batch miniature: actual thick folder, corner fold,
 // pen lines, printed squares. The stamped, exact ownership receipt stays separate.
 const materials=[],geometries=[],grip=new T.Vector3();
 let plate=null,active=false;
 function prop(){
  const box=new T.BoxGeometry(),plain=new T.MeshStandardMaterial({color:0xffffff,roughness:.84,metalness:.06});
  const rows=[
   [0,.17,0,.76,.46,.052,0xf8ddb0],[0,.16,.033,.704,.39,.018,0xffedc5],
   [.258,.312,.047,.148,.088,.01,0xc7975f],[-.205,.260,.048,.16,.050,.008,0x875e4c],
   [-.051,.174,.048,.398,.021,.008,0x9b7e62],[-.102,.106,.048,.291,.019,.008,0x9b7e62],
   [.181,.084,.048,.117,.072,.01,0xb96f57],[0,-.049,0,.75,.041,.063,0xab733e]
  ];
  const neutral=rows.map(r=>r.at(-1)),navy=[0x547385,0x8AC0D4,0x40586c,0x253748,0xf2e0bb,0xe9dfa7,0x4c708a,0xbd9763];
  const batch=new T.InstancedMesh(box,plain,rows.length),dummy=new T.Object3D(),color=new T.Color();
  rows.forEach(([x,y,z,w,h,d],i)=>{
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix);
  });
  batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();paper.add(batch);object.add(paper);geometries.push(box);materials.push(plain);
  let scheme;
  plate={set(scroll){if(scheme===scroll)return;scheme=scroll;(scroll?navy:neutral).forEach((c,i)=>batch.setColorAt(i,color.set(c)));batch.instanceColor.needsUpdate=true;},dispose(){batch.dispose();}};
 }
 function restore(){
  if(active){arm.quaternion.copy(armQ);head.quaternion.copy(headQ);active=false;}
  paper.visible=false;
 }
 function apply(pose){
  restore();if(!pose)return false;
  armQ.copy(arm.quaternion);headQ.copy(head.quaternion);active=true;
  arm.quaternion.multiply(delta.setFromEuler(rot.set(pose.reach,.14*pose.reach,pose.lift,'YXZ')));
  head.quaternion.multiply(delta.setFromEuler(rot.set(pose.pitch,pose.yaw,pose.tilt,'YXZ')));
  if(!pose.show)return true;
  if(!plate)prop();plate.set(pose.scroll);
  // Contact expressed in the cloned model's root frame; the paper is not a
  // child of a scaled hand mesh. Anchor its folded seam slightly inside palm.
  paper.position.copy(object.worldToLocal(hand.getWorldPosition(grip)));
  paper.rotation.set(-.36,pose.scroll?.32:.21,-.17);
  paper.scale.setScalar(pose.paperScale);
  paper.visible=true;return true;
 }
 return {apply,restore,visible:()=>paper.visible&&!!plate,dispose(){restore();plate?.dispose();paper.removeFromParent();materials.forEach(m=>m.dispose());geometries.forEach(g=>g.dispose());}};
}
