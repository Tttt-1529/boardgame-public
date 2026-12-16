// The three scouts have their own cut and momentum. Bind to the true GLB
// pivot so the authored pose, hit, victory and card layers still carry it.
// A single indexed surface, with two length-weighted local bend targets;
// no per-frame geometry rebuild and no mutable material shared with the GLB.
const cuts=Object.freeze({
 1:{name:'squirrel-crest',title:'蓬尾快步',curves:[
  [[0,-.045,-.018,.073],[.10,-.024,-.23,.130],[.33,-.012,-.41,.203],[.58,.035,-.56,.221],[.78,.109,-.60,.177],[.93,.218,-.59,.093],[.97,.375,-.57,0]]]},
 5:{name:'ink-quill',title:'墨笔探步',curves:[
  [[0,0,0,.061],[.18,.04,-.20,.075],[.42,.06,-.32,.085],[.64,.07,-.46,.128],[.84,.16,-.51,.155],[1.01,.28,-.47,.094],[1.14,.43,-.39,0]]]},
 8:{name:'festival-pair',title:'双翎舞步',curves:[
  [[0,0,0,.068],[.15,.03,-.23,.081],[.39,.25,-.39,.106],[.51,.52,-.52,.143],[.66,.73,-.50,.097],[.85,.83,-.40,0]],
  [[0,0,0,.055],[.18,.00,-.20,.052],[.46,.04,-.39,.099],[.71,.11,-.43,.121],[.86,.24,-.38,.084],[.99,.42,-.30,0]]]}
});
const clamp=x=>Math.min(1,Math.max(0,x));
const bell=(x,a,b)=>x<=a||x>=b?0:Math.sin(Math.PI*(x-a)/(b-a))**2;
export function brushMotion(avatar,pos,edge,{reduced=false,riding=false}={}){
 if(!cuts[avatar]||reduced||riding||!edge||!pos||!Number.isFinite(pos.q))return null;
 const q=clamp(pos.q),k=clamp(pos.land||0),step=pos.step||1;
 if(pos.anim!=='Step'&&pos.phase!=='settle')return null;
 // The tip trails the shoulders by a fraction of a tile. Both limbs and
 // bends land at exact zero on every join, even after a skipped frame.
 const hand=step%2===1?1:-1;
 const push=bell(q,.025,.67),sway=bell(q,.12,.91),trail=bell(q,.41,.99);
 const rebound=pos.phase==='settle'?bell(k,0,1):0;
 if(avatar===1){
  const corner=Number.isFinite(edge.turn)?Math.max(-1,Math.min(1,edge.turn/.94)):0;
  return {rise:.27,flick:.71*trail-.48*push-.27*rebound,fan:hand*.69*sway-.54*corner*trail,
   tailYaw:(-.23*corner*trail+.095*hand*sway)||0,
   pitch:.095*push,roll:.075*sway*hand,lift:.028*push,swing:.21*push*hand};
 }

 if(avatar===5)return {rise:.12,flick:.56*sway-.22*trail,fan:-.7*hand*trail,
  pitch:-.068*push,roll:-.03*sway*hand,lift:-.036*push,swing:-.14*sway*hand};
 return {rise:.18,flick:.83*push-.48*trail+.24*rebound,fan:.83*hand*(push-trail),
  pitch:-.074*trail,roll:.18*hand*(push-trail),lift:.048*sway,swing:.27*hand*trail};
}
export function addBrushMotion(stance,motion){
 if(!stance||!motion||stance.kind!=='fox')return stance;
 return {...stance,// The GLB already bows on contact; do not stack a full second bow
  // and a third landing lean over its original forward rotation.
  torsoPitch:.32*stance.torsoPitch+motion.pitch,torsoDrop:.40*stance.torsoDrop,
  torsoRoll:stance.torsoRoll+motion.roll,armSwing:stance.armSwing+motion.swing,
  // The old keyframed hop and the actual shoe solver each lifted the
  // same pelvis. Keep a fraction of that hop rather than stretching the legs.
  authoredRise:motion.rise,rootLift:Math.max(0,stance.rootLift*.58+motion.lift*.6)};
}
function pigment(id,i,u,a){
 const cut=u+.031*Math.cos(5*a+u*3);
 if(id===1)return cut>.70?'#FFF1CF':cut>.63?'#FFB56D':u<.2?'#973248':'#E64A3D';
 if(id===5)return u<.31?'#863F39':u<.39||u>.51&&u<.57?'#F9BB53':u<.52?'#456E75':
  cut<.69?'#F5DAB3':cut<.81?'#61A5AF':'#253951';
 if(i===0)return cut>.79?'#FFECB0':cut>.68?'#FFAB58':u<.34?'#A82553':'#E34B72';
 return cut>.78?'#FFF7DC':cut>.65?'#F8B94F':'#3DBCB4';
}
function plume(T,id,quality){
 const data=[],indices=[],colors=[],bend=[],fan=[],tiny=quality==='speed',cols=tiny?8:14,rows=tiny?16:32;
 const vec=(x,y,z)=>new T.Vector3(x,y,z);
 for(const [n,points] of cuts[id].curves.entries()){
  const start=data.length/3,curve=new T.CatmullRomCurve3(points.map(p=>vec(...p)));
  const frames=curve.computeFrenetFrames(rows,false);
  for(let j=0;j<=rows;j++){
   const t=j/rows,c=curve.getPointAt(t),param=curve.getUtoTmapping(t)*(points.length-1);
   const k=Math.min(points.length-2,Math.floor(param)),f=param-k;
   const radius=Math.max(.002,points[k][3]*(1-f)+points[k+1][3]*f);
   for(let i=0;i<cols;i++){
    const a=i*Math.PI*2/cols,normal=frames.normals[j],binormal=frames.binormals[j];
    const r=radius*(1+(id===1?.061:.042)*Math.cos(a*5-4*t)*Math.sin(Math.PI*t));
    const v=c.clone().addScaledVector(normal,r*Math.cos(a)).addScaledVector(binormal,r*Math.sin(a));
    data.push(...v.toArray());
    const light=.86+.15*Math.cos(a*4-3*t)+.17*(v.y-c.y)/radius;
    colors.push(...new T.Color(pigment(id,n,t,a)).multiplyScalar(light).toArray());
    // Keep the cuff locked while the two tips counter-swing.
    const w=t*t*(n?-.72:1);
    bend.push((id===1?-.09:-.14)*w,(id===1?.155:.204)*w,(id===1?-.115:-.07)*w);
    fan.push((id===1?.153:.106)*w,.025*w,(id===1?-.183:-.229)*w);
    if(j<rows){
     const l=start+j*cols+i,h=start+j*cols+(i+1)%cols;
     indices.push(l,h,l+cols,l+cols,h,h+cols);
    }
   }
  }
 }
 const g=new T.BufferGeometry(),attr=a=>new T.Float32BufferAttribute(a,3);
 g.setIndex(indices);g.setAttribute('position',attr(data));g.setAttribute('color',attr(colors));
 g.computeVertexNormals();
 g.morphTargetsRelative=true;g.morphAttributes.position=[attr(bend),attr(fan)];
 g.computeBoundingSphere();g.boundingSphere.radius+=.55;
 return g;
}
export function bindAngelBrush(T,root,avatar,{quality='standard'}={}){
 if(!Number.isInteger(avatar)||!cuts[avatar])return null;
 const pivot=root?.getObjectByName?.('pivot_scarf_tail');
 const originals=pivot?.children.filter(o=>o.isMesh&&['soft_hood_styling_tail','white_hood_tail_tip'].includes(o.name));
 if(originals?.length!==2)return null;
 const saved=originals.map(m=>m.visible),profile=cuts[avatar];
 const rest=pivot.quaternion.clone(),carry=new T.Quaternion(),follow=new T.Quaternion(),up=new T.Vector3(0,1,0);
 const mesh=new T.Mesh(plume(T,avatar,quality),new T.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:.02}));
 mesh.name='angel_brush_'+profile.name;pivot.add(mesh);
 let closed=false;
 function apply(motion,riding=false){
  if(closed)return;
  // The old short profile is a known fit on vehicle seats.
  originals.forEach((m,i)=>m.visible=riding&&saved[i]);mesh.visible=!riding;
  // A tail parent authored for a short cord swings through -27 degrees.
  // A long quill would drag through the ground. Counter-rotate with the rig
  // rather than clipping or clamping world Y after the sole solve.
  const oppose=Math.max(0,-pivot.rotation.z-.12);
  if(avatar===1){
   // The same hip pivot authored a short tail with an almost complete
   // forward whip. Keep the true pivot and carry a softer trailing
   // quaternion: the longer silhouette must not rake the actor's hood.
   carry.copy(rest).slerp(pivot.quaternion,.38);
   follow.setFromAxisAngle(up,riding?0:motion?.tailYaw??0);
   mesh.quaternion.copy(pivot.quaternion).invert().multiply(carry).multiply(follow);
  }else mesh.rotation.z=(avatar===5?.21:.08)+oppose*(avatar===5?1.25:.8);
  mesh.scale.setScalar(avatar===5?.835:.92);
  mesh.morphTargetInfluences[0]=riding?0:motion?.flick??0;
  mesh.morphTargetInfluences[1]=riding?0:motion?.fan??0;
 }
 apply(null);
 return {name:profile.name,title:profile.title,mesh,apply,dispose(){
  if(closed)return;closed=true;
  originals.forEach((m,i)=>m.visible=saved[i]);mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();
 }};
}
