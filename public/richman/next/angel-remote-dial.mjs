// A physical lock-wheel, not a source of dice results. Only a matching
// authoritative on-card value can reveal pips and cause an audio detent.
export const ANGEL_REMOTE_CONTACT=.42;
const clamp=(x)=>Math.min(1,Math.max(0,x));
const ease=x=>{const k=clamp(x);return k*k*(3-2*k);};
const pips=Object.freeze([
 [],[[0,0]],[[1,-1],[-1,1]],[[1,-1],[0,0],[-1,1]],
 [[-1,-1],[-1,1],[1,-1],[1,1]],[[0,0],[-1,-1],[-1,1],[1,-1],[1,1]],
 [[-1,-1],[-1,0],[-1,1],[1,-1],[1,0],[1,1]],
].map(v=>Object.freeze(v.map(x=>Object.freeze(x)))));
export function angelRemoteSample(value,t){
 if(!Number.isInteger(value)||value<1||value>6||!Number.isFinite(t)||t<.058||t>=.91)return null;
 const seatAngle=(value-1)*Math.PI/3;
 const sweep=1-ease((t-.13)/(ANGEL_REMOTE_CONTACT-.13)),recoil=Math.sin(Math.PI*ease((t-.36)/.06))*.09;
 const angle=seatAngle-Math.PI*.57*sweep+recoil;
 return {angle,locked:t>=ANGEL_REMOTE_CONTACT,reveal:t>=.31,pips:pips[value],value};
}
export function createAngelRemoteDial(T){
 const root=new T.Group(),wheel=new T.Group(),dial=new T.Group();root.name='Brass | definite die selector';root.add(wheel,dial);
 const bronze=new T.MeshBasicMaterial({color:0x7f754b,toneMapped:false}),face=new T.MeshBasicMaterial({color:0xefdfad,toneMapped:false});
 const ink=new T.MeshBasicMaterial({color:0x284c52,toneMapped:false}),salt=new T.MeshBasicMaterial({color:0xfcf3d4,toneMapped:false});
 const gold=new T.MeshBasicMaterial({color:0xae7942,toneMapped:false});
 const geos=new Set();
 const mesh=(g,m,parent,x,y,z)=>{geos.add(g);const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o;};
 mesh(new T.CircleGeometry(.237,32),bronze,root,0,.023,.033);
 mesh(new T.RingGeometry(.182,.218,32),gold,root,0,.023,.037);
 mesh(new T.CircleGeometry(.162,32),face,dial,0,0,.042);
 const positions=new T.Object3D(),pipGeom=new T.CircleGeometry(.029,12),notchGeom=new T.PlaneGeometry(.026,.039);
 geos.add(pipGeom);geos.add(notchGeom);
 const spots=new T.InstancedMesh(pipGeom,ink,6),notches=new T.InstancedMesh(notchGeom,salt,6);
 spots.frustumCulled=false;notches.frustumCulled=false;dial.add(spots);root.add(notches);
 for(let i=0;i<6;i++){
  const t=i*Math.PI/3;
  positions.position.set(-Math.sin(t)*.206,Math.cos(t)*.206+.023,.039);positions.rotation.z=t;positions.updateMatrix();
  notches.setMatrixAt(i,positions.matrix);
 }
 notches.instanceMatrix.needsUpdate=true;
 let installed=0;
 const point=new T.Shape();point.moveTo(0,.224);point.lineTo(.029,.165);point.lineTo(-.029,.165);point.closePath();
 const arrow=mesh(new T.ShapeGeometry(point),ink,wheel,0,0,.047);
 wheel.position.y=dial.position.y=.023;
 root.visible=false;
 function pose(value,phase){
  const p=angelRemoteSample(value,phase);root.visible=!!p;
  if(!p)return null;
  wheel.rotation.z=p.angle;arrow.material=p.locked?ink:gold;dial.visible=p.reveal;
  if(p.value!==installed){
   installed=p.value;spots.count=p.pips.length;
   for(const [i,t] of p.pips.entries()){
    positions.position.set(t[0]*.078,t[1]*.098,.047);positions.rotation.z=0;positions.updateMatrix();
    spots.setMatrixAt(i,positions.matrix);
   }
   spots.instanceMatrix.needsUpdate=true;
  }
  return p;
 }
 return {root,pose,dispose(){root.removeFromParent();spots.dispose?.();notches.dispose?.();geos.forEach(g=>g.dispose());for(const m of [bronze,face,ink,salt,gold])m.dispose();}};
}
