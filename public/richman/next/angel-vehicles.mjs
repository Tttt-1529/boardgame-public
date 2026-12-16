// Original, editable Y-up Angel Island board miniatures. Forward is +Z.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=t=>t*t*(3-2*t);
const valid=/^#[a-f0-9]{6}$/i;
const defaultColor='#56C9FF';
const specs=Object.freeze({
 bike:{radius:.328,wheelBase:1.30,seat:[0,.90,-.23],seatShort:[0,.84,-.17],seatTall:[0,.93,-.26],riderScale:.75,maxLean:.19},
 car:{radius:.231,wheelBase:1.24,seat:[0,.55,-.20],seatShort:[0,.51,-.11],seatTall:[0,.58,-.26],riderScale:.71,maxLean:.052}
});
const kindOf=x=>x===2||x==='bike'?'bike':x===3||x==='car'?'car':null;
export function sampleAngelVehicle(kind,p={},opts={}){
 kind=kindOf(kind);if(!kind)return null;
 const d=specs[kind],meters=Number.isFinite(opts.distance)?Math.max(0,opts.distance):0;
 const reduced=!!opts.reduced,q=Number.isFinite(p.q)?clamp(p.q):1;
 const turn=Number.isFinite(opts.turn)?clamp(opts.turn,-1,1):0;
 const stop=p.phase==='settle'||p.phase==='idle',end=Number.isFinite(p.land)?clamp(p.land):1;
 const steering=(!reduced&&!stop?turn:0)*(kind==='bike'?.37:.32);
 const pitchIn=q<.24&&!stop?.045*Math.sin(Math.PI*q/.24):0;
 const pitchOut=stop?.085*Math.sin(Math.PI*end)*(1-end):q>.73?.066*Math.sin(Math.PI*(q-.73)/.27):0;
 const leaned=(kind==='bike'?-1:1)*steering*d.maxLean/(kind==='bike'?.37:.32);
 const angle=meters/d.radius;
 const offset=(opts.radiusScale??1)>0?(opts.radiusScale??1):1;
 // Steering changes orientation, not the authoritative distance travelled.
 // Right/left rolling (mean = distance/radius), stationary state leaves accumulated angle intact.
 const stepCenters=kind==='bike'?[['rear',0],['front',0]]:[['rear-left',-1],['rear-right',1],['front-left',-1],['front-right',1]];
 const phaseBrake=p.phase==='settle'?1-end:p.phase==='contact'?.81*smooth(clamp((q-.72)/.19)):p.phase==='idle'?.10:0;
 const yawTravel=Number.isFinite(opts.yawTravel)?opts.yawTravel:0;
 return {kind,distance:meters,roll:reduced?0:angle/offset,crank:reduced?0:angle*.42/offset,controlSteer:steering*(kind==='car'?2.35:1),reduced,steer:steering,lean:reduced?0:leaned,pitch:reduced?0:pitchOut-pitchIn,brake:phaseBrake,
  wheels:stepCenters.map(([id,side])=>({id,angle:reduced?0:(meters-side*.54*yawTravel)/(d.radius*offset),steer:id.startsWith('front')?steering*(side>0?.94:side<0?1.06:1):0}))};
}
export function createAngelVehicle(T,{kind='bike',color=defaultColor}={}){
 kind=kindOf(kind);if(!kind)throw RangeError('Angel vehicle kind must be bike/car or 2/3');
 color=valid.test(color)?color.toUpperCase():defaultColor;
 const s=specs[kind],root=new T.Group(),chassis=new T.Group(),mount=new T.Group(),wheels=new Map();
 root.name='angel-vehicle-'+kind;chassis.name='vehicle-coachwork';mount.name='vehicle-rider-mount';
 root.add(chassis);chassis.add(mount);mount.position.set(...s.seat);
 mount.userData={forward:'+Z',up:'+Y',recommendedPawnScale:s.riderScale,
  rider:{neutral:[...s.seat],short:[...s.seatShort],tall:[...s.seatTall]},note:'Place animated rider hips at mount; do not add standing pawn Y offset again. Original models do not ship a seated clip.'};
 const mats={},shapes={cube:new T.BoxGeometry(1,1,1),sphere:new T.SphereGeometry(1,14,9),ring:new T.TorusGeometry(1,.14,10,26),cyl:new T.CylinderGeometry(1,1,1,12)};
 const standard=(name,h,rough=.61,extra={})=>mats[name]=new T.MeshStandardMaterial({color:h,roughness:rough,...extra});
 standard('owner',color,.44);standard('shell','#f5edd9',.53);standard('dark','#344552',.8);
 standard('tire','#253341',.91);standard('metal','#8fa5ae',.46,{metalness:.28});
 standard('wood','#ac785d',.67);standard('leather','#625250',.71);standard('glass','#9fdae0',.28,{metalness:.14});
 standard('rubber','#242d37',.93);standard('head','#fee7a4',.51,{emissive:0xf9c968,emissiveIntensity:.20});
 standard('tail','#e56b55',.57,{emissive:0xfd513d,emissiveIntensity:.13});
 mats.badge=new T.MeshBasicMaterial({color,toneMapped:false});
 const scratch=new T.Object3D(),axisY=new T.Vector3(0,1,0),axisX=new T.Vector3(1,0,0),axisZ=new T.Vector3(0,0,1),a=new T.Vector3(),b=new T.Vector3();
 const byParent=new Map(),controls=new Map(),pedals=[];
 let handle=null,crankshaft=null,driveWheel=null;
 function anchor(parent,name,xyz,surface){
  const node=new T.Group();node.name='control-'+name;node.position.set(...xyz);
  node.userData={vehicleControl:name,surface};parent.add(node);controls.set(name,node);return node;
 }
 function add(parent,shape,m,xyz,scale,angles=[0,0,0]){
  if(!byParent.has(parent))byParent.set(parent,new Map());
  const key=shape+':'+m,batches=byParent.get(parent);
  if(!batches.has(key))batches.set(key,{shape,m,matrices:[]});
  scratch.position.set(...xyz);scratch.scale.set(...scale);scratch.rotation.set(...angles);scratch.updateMatrix();
  batches.get(key).matrices.push(scratch.matrix.clone());
 }
 function bar(parent,m,one,two,r){
  a.fromArray(one);b.fromArray(two);const d=b.clone().sub(a),p=a.clone().lerp(b,.5);
  const q=new T.Quaternion().setFromUnitVectors(axisY,d.clone().normalize()),e=new T.Euler().setFromQuaternion(q);
  add(parent,'cyl',m,p.toArray(),[r,d.length()+.006,r],[e.x,e.y,e.z]);
 }
 function wheel(id,x,z,r,wide,isCar=false){
  const fork=new T.Group(),spin=new T.Group();fork.name='steer-'+id;spin.name='roll-'+id;
  root.add(fork);fork.add(spin);fork.position.set(x,r,z);wheels.set(id,{fork,spin});
  add(spin,'ring','tire',[0,0,0],[r*.876,r*.876,isCar?.43:.24],[0,Math.PI/2,0]);
  add(spin,'ring','metal',[0,0,0],[r*.710,r*.710,wide*.48],[0,Math.PI/2,0]);
  if(isCar)add(spin,'cyl','shell',[0,0,0],[r*.54,wide*.19,r*.54],[0,0,Math.PI/2]);
  else for(let j=0;j<10;j++){
   const q=j*Math.PI/5;bar(spin,'metal',[0,0,0],[0,Math.sin(q)*r*.696,Math.cos(q)*r*.696],.009);
  }
  add(spin,'cyl','badge',[0,0,0],[r*.24,wide+.023,r*.24],[0,0,Math.PI/2]);
  // Eccentric marker makes physical roll readable even with round tires.
  add(spin,'sphere','owner',[isCar?Math.sign(x)*wide*.65:wide*.44,r*.46,0],[.026,.024,.028]);
 }
 let adjustableStem=null;
 function setControlFit(role){
  if(!handle||!adjustableStem)return;
  const pull=({'char-pilot':.256,'char-garden':.263,'char-fox':.068,'char-courier':.015})[role]??0;
  const drop=({'char-pilot':.050,'char-garden':.036,'char-fox':.033})[role]??0;
  handle.position.set(0,1.046-drop,.481-pull);
  const low=new T.Vector3(0,.64,.42),high=handle.position,dir=new T.Vector3().subVectors(high,low);
  const distance=dir.length();
  adjustableStem.position.copy(low).lerp(high,.5);
  adjustableStem.quaternion.setFromUnitVectors(axisY,dir.divideScalar(distance));
  adjustableStem.scale.set(.042,distance+.014,.042);
 }
 function bike(){
  wheel('rear',0,-.65,s.radius,.24);wheel('front',0,.65,s.radius,.24);
  const crank=[0,.44,-.08],seat=[0,.77,-.24],head=[0,.73,.43],hub=[0,.329,-.65];
  for(const [a,b] of [[crank,seat],[seat,head],[head,crank],[crank,hub],[hub,seat]])bar(chassis,'owner',a,b,.047);
  handle=new T.Group();handle.name='bike-bar-steering';handle.position.set(0,1.046,.481);chassis.add(handle);
  crankshaft=new T.Group();crankshaft.name='bike-crankshaft';crankshaft.position.set(0,.432,-.081);chassis.add(crankshaft);
  for(const sign of [-1,1]){
   bar(chassis,'metal',[0,.78,.44],[sign*.099,.33,.647],.031);
   const side=sign<0?'left':'right';
   bar(handle,'metal',[0,0,0],[sign*.181,.045,-.016],.030);
   // Actual cylindrical grip (its y+ radius is the animated contact point).
   bar(handle,'rubber',[sign*.168,.045,-.016],[sign*.302,.045,-.016],.039);
   add(handle,'sphere','metal',[sign*.306,.045,-.016],[.013,.036,.036]);
   anchor(handle,side+'Hand',[sign*.233,.084,-.016],'bike-grip-top');
   // Clearance: frame tube radius .047 at center, crank arms swing entirely
   // outside ±.137. A level spindle counter-rotates around the drive phase.
   const armX=sign*.162,stroke=.151,dz=sign*stroke;
   bar(crankshaft,'metal',[armX,0,0],[armX,0,dz],.028);
   bar(crankshaft,'metal',[armX,0,dz],[sign*.225,0,dz],.025);
   const pedal=new T.Group();pedal.name='bike-pedal-'+side;pedal.position.set(sign*.244,0,dz);
   crankshaft.add(pedal);pedals.push({pedal,side});
   add(pedal,'cube','rubber',[0,0,0],[.132,.046,.14]);
   for(const k of [-1,0,1])add(pedal,'cube','metal',[k*.031,.025,0],[.014,.008,.122]);
   anchor(pedal,side+'Foot',[0,.029,0],'bike-pedal-tread');
  }
  adjustableStem=new T.Mesh(shapes.cyl,mats.metal);adjustableStem.name='bike-adjustable-steering-stem';chassis.add(adjustableStem);setControlFit();
  bar(chassis,'metal',[0,.69,-.21],[0,.94,-.25],.044);
  add(chassis,'sphere','leather',[0,.944,-.271],[.163,.055,.235]);
  add(chassis,'sphere','owner',[0,.584,.076],[.069,.175,.213],[.45,0,0]);
  add(chassis,'cube','badge',[0,.618,.303],[.088,.097,.020],[.34,0,0]);
  add(chassis,'sphere','head',[0,.932,.569],[.094,.095,.086]);
  add(chassis,'sphere','tail',[0,.796,-.487],[.055,.055,.045]);
  add(chassis,'sphere','shell',[0,.642,-.68],[.081,.041,.37]);
  add(chassis,'cyl','metal',[0,.432,-.081],[.095,.22,.095],[0,0,Math.PI/2]);
 }
 function car(){
  for(const [id,x,z]of [['rear-left',-.54,-.62],['rear-right',.54,-.62],['front-left',-.54,.62],['front-right',.54,.62]])wheel(id,x,z,s.radius,.118,true);
  add(chassis,'cube','dark',[0,.224,0],[1.01,.125,1.75]);
  add(chassis,'sphere','owner',[0,.382,.069],[.656,.243,.947]);
  add(chassis,'cube','owner',[0,.447,.164],[1.168,.19,1.13]);
  add(chassis,'sphere','owner',[0,.465,.65],[.606,.142,.384]);
  add(chassis,'cube','shell',[0,.286,.899],[.916,.098,.24]);
  add(chassis,'cube','shell',[0,.283,-.843],[.887,.101,.18]);
  // Open cockpit: seat, backrest and short glass screen are readable without concealing rider.
  add(chassis,'cube','dark',[0,.560,-.186],[.64,.079,.563]);
  add(chassis,'sphere','leather',[0,.602,-.151],[.285,.056,.238]);
  add(chassis,'sphere','shell',[0,.706,-.430],[.347,.157,.065],[.22,0,0]);
  add(chassis,'cube','glass',[0,.719,.160],[.605,.216,.033],[-.31,0,0]);
  add(chassis,'cube','metal',[0,.826,.129],[.644,.035,.039]);
  for(const side of [-1,1]){
   add(chassis,'sphere','shell',[side*.621,.427,.033],[.063,.086,.566]);
   add(chassis,'cube','badge',[side*.604,.492,.040],[.032,.12,.28]);
   add(chassis,'sphere','head',[side*.389,.432,.879],[.129,.093,.077]);
   add(chassis,'sphere','tail',[side*.405,.423,-.776],[.117,.072,.065]);
   add(chassis,'sphere','dark',[side*.618,.596,.195],[.072,.052,.14]);
  }
  add(chassis,'cube','badge',[0,.386,.966],[.228,.083,.019]);
  add(chassis,'cube','glass',[0,.336,.974],[.265,.034,.011]);
  const column=new T.Group();column.name='car-steering-column';column.position.set(0,.721,.018);column.rotation.x=-.67;chassis.add(column);
  bar(chassis,'metal',[0,.689,.137],[0,.721,.018],.028);
  driveWheel=new T.Group();driveWheel.name='car-live-steering-wheel';column.add(driveWheel);
  // Torus major radius .145; hand anchors sit on its soft rear-facing grip surface.
  add(driveWheel,'ring','rubber',[0,0,0],[.145,.145,.158]);
  add(driveWheel,'cyl','metal',[0,0,0],[.047,.041,.047],[Math.PI/2,0,0]);
  for(const q of [Math.PI/2,Math.PI*7/6,Math.PI*11/6]){
   bar(driveWheel,'metal',[0,0,0],[Math.cos(q)*.128,Math.sin(q)*.128,0],.013);
  }
  for(const sign of [-1,1]){
   const side=sign<0?'left':'right',x=sign*.115,y=.088;
   const grip=anchor(driveWheel,side+'Hand',[x,y,-.0221],'steering-wheel-grip');
   grip.userData.majorRadius=.145;grip.userData.minorDepth=.0221;
   const pedal=new T.Group();pedal.name='car-pedal-'+side;pedal.position.set(sign*.151,.470,.025);chassis.add(pedal);
   const plateH=side==='left'?.113:.087;
   add(pedal,'cube','rubber',[0,0,0],[.072,.037,plateH]);
   for(const k of [-1,0,1])add(pedal,'cube','metal',[0,.019,k*plateH*.27],[.060,.007,.012]);
   anchor(pedal,side+'Foot',[0,.0225,0],side==='left'?'brake-pedal-tread':'throttle-pedal-tread');
   pedals.push({pedal,side});
  }
 }
 if(kind==='bike')bike();else car();
 const owned=[];
 for(const [parent,batches] of byParent)for(const {shape,m,matrices} of batches.values()){
  const inst=new T.InstancedMesh(shapes[shape],mats[m],matrices.length);inst.name=shape+':'+m;
  matrices.forEach((q,i)=>inst.setMatrixAt(i,q));inst.instanceMatrix.needsUpdate=true;inst.computeBoundingSphere();parent.add(inst);owned.push(inst);
 }
 root.userData={kind,ownerColor:color,wheelbase:s.wheelBase,wheelRadius:s.radius,wheelCount:wheels.size,drawBatches:owned.length};
 function update(pose={}) {
  if(pose.kind&&pose.kind!==kind)return;
  chassis.rotation.x=Number(pose.pitch)||0;chassis.rotation.z=Number(pose.lean)||0;
  for(const w of pose.wheels??[]){
   const ref=wheels.get(w.id);if(!ref)continue;
   ref.fork.rotation.y=Number(w.steer)||0;ref.spin.rotation.x=Number(w.angle)||0;
  }
  const brake=clamp(Number(pose.brake)||0);
  const steer=Number.isFinite(pose.controlSteer)?clamp(pose.controlSteer,-.86,.86):clamp(Number(pose.steer)||0,-.86,.86);
  if(handle)handle.rotation.y=steer;
  if(crankshaft){
   const angle=Number.isFinite(pose.crank)?pose.crank:(Number(pose.roll)||0)*.42;
   crankshaft.rotation.x=angle;
   for(const {pedal} of pedals)pedal.rotation.x=-angle;
  }
  if(driveWheel){
   driveWheel.rotation.z=-steer;
   for(const {pedal,side} of pedals)pedal.rotation.x=pose.reduced?0:side==='left'?-.24*brake:.17*(1-brake);
  }
  mats.tail.emissiveIntensity=.13+brake*1.08;
 }
 function dispose(){
  root.removeFromParent();for(const m of owned)m.dispose();
  for(const g of Object.values(shapes))g.dispose();for(const m of Object.values(mats))m.dispose();
 }
 function getControlObject(name){return controls.get(name)??null;}
 function getControlWorld(name,target=new T.Vector3()){
  const node=getControlObject(name);return node?node.getWorldPosition(target):null;
 }
 return {object:root,update,riderMount:mount,getControlObject,getControlWorld,setControlFit,dispose};
}
