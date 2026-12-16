// Additive seated fit used only while the original character owns a mounted
// gameplay vehicle. GLB pose and mesh visibility restore on the same clone.
const clean=n=>n.replaceAll(' ','_').replace(/\.?0\d{2}$/,'');
const roleData={
 'char-courier':{hip:.83,mount:'tall',factor:.91,leg:.92,arm:.37},
 'char-fox':{hip:.37,mount:'short',factor:.96,leg:1.05,arm:.48},
 'char-pilot':{hip:.76,mount:'neutral',factor:.87,leg:.82,arm:.34},
 'char-garden':{hip:.72,mount:'neutral',factor:.83,leg:.63,arm:.28}
};
export function riderFit(key,kind){
 const d=roleData[key]??roleData['char-fox'],scale=d.factor*(kind==='bike'?.72:.68),bike=kind==='bike';
 const posture={
  'char-courier':[.53,.075,.16,.028],
  'char-fox':[.65,.133,.18,.037],
  'char-pilot':[.50,.095,.22,.038],
  'char-garden':[.54,.128,.21,.043]
 }[key]??[.58,.09,.17,.03];
 const lean=posture[bike?0:2],forward=posture[bike?1:3];
 return {...d,scale,lean,forward,rootY:-d.hip*scale,rootZ:bike?.05:.015};
}
export function riderSeatOrigin(fit,pitch=fit.lean){
 const y=fit.hip*fit.scale;
 return [0,-y*Math.cos(pitch),fit.forward-y*Math.sin(pitch)];
}
export function bindAngelRider(T,root,key){
 const find=new Map();root?.traverse?.(n=>find.set(clean(n.name),n));
 const legs=[find.get('pivot_leg_-1'),find.get('pivot_leg_1')].filter(Boolean);
 const arms=[find.get('pivot_arm_0'),find.get('pivot_arm_1')].filter(Boolean);
 const oldTrolley=find.get('pivot_trolley');
 let skirt=null;
 if(key==='char-garden'){
  const trim=[];
  root.traverse(n=>{if(n.isMesh&&/^(?:dress_edge|trumpet_shaped_skirt|embroidered_skirt_pleat|leaf_petticoat_border)$/.test(clean(n.userData?.name??n.name)))trim.push(n);});
  const torso=trim[0]?.parent;
  if(trim.length>=7&&trim.every(n=>n.parent===torso)){
   skirt=new T.Group();skirt.name='angel adjustable saddle skirt';torso.add(skirt);skirt.add(...trim);
  }
 }
 const axis=new T.Vector3(1,0,0),rotor=new T.Quaternion();
 const saved=[...legs,...arms].map(n=>[n,n.quaternion.clone()]);
 let mounted=false,oldVisible=true;
 return {
  restore(){
   if(!mounted)return;mounted=false;
   for(const [n,value] of saved)n.quaternion.copy(value);
   if(oldTrolley)oldTrolley.visible=oldVisible;
   if(skirt){skirt.scale.set(1,1,1);skirt.position.set(0,0,0);}
  },
  apply(kind,move,{seat=1,grip=1}={}){
   if(mounted)return;
   const d=riderFit(key,kind);mounted=true;
   for(const [n,value] of saved)value.copy(n.quaternion);
   if(oldTrolley){oldVisible=oldTrolley.visible;if(seat>.20)oldTrolley.visible=false;}
   if(skirt&&kind==='bike'){
    const k=Math.max(0,Math.min(1,seat));skirt.scale.set(1-.24*k,1-.24*k,1-.19*k);skirt.position.y=.68*(1-skirt.scale.y);
   }
   legs.forEach((leg,i)=>leg.quaternion.multiply(rotor.setFromAxisAngle(axis,(-d.leg+(i===0?.07:-.07))*seat)));
   if(move==='ride'||move==='boarding')arms.forEach(arm=>arm.quaternion.multiply(rotor.setFromAxisAngle(axis,-d.arm*grip)));
  },
 };
}
