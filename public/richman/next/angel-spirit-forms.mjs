import {mergeGeometries} from '../../magical-athlete/presentation-v49/BufferGeometryUtils.js';

export const ANGEL_NEW_SPIRITS=Object.freeze({
 wealth:Object.freeze({name:'财神',form:'copper-purse'}),
 poor:Object.freeze({name:'穷神',form:'patched-sail'}),
});
const ink=0x324854,pearl=0xffebce,warm=0xca906d,deep=0x6b5572,moss=0x517b70;
const pumpkin=0xca914d,brass=0xd8ad72,cape=0x76919d,cloth=0x735565,soot=0x546171,flax=0xd7c79b;
const soft=t=>Number.isFinite(t)?Math.max(0,Math.min(1,t)):0;
const swell=t=>Math.sin(Math.PI*soft(t));
// Original little dolls; they do not impersonate the generic Sun or Fog
// spirit and have no dependency on the server's rules or a user's camera.
export function createAngelSpiritForm(T,kind,{quality='standard'}={}){
 if(!Object.hasOwn(ANGEL_NEW_SPIRITS,kind))return null;
 const info=ANGEL_NEW_SPIRITS[kind],root=new T.Group(),body=new T.Group(),face=new T.Group(),eyes=new T.Group(),hands=new T.Group(),bits=new T.Group(),sleeve=new T.Group();
 root.name='Angel original spirit · '+info.form;root.add(body,face);face.add(eyes,hands,bits,sleeve);
 const groups=[],geos=[],owned=[],mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.66,metalness:.035});
 function add(group,g,c,x,y,z,rx=0,ry=0,rz=0){
  const v=new T.Color(c);g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
  const rgb=new Float32Array(g.getAttribute('position').count*3);for(let i=0;i<rgb.length;i+=3){rgb[i]=v.r;rgb[i+1]=v.g;rgb[i+2]=v.b;}
  g.setAttribute('color',new T.BufferAttribute(rgb,3));groups.push({group,g});return g;
 }
 const ball=(gp,w,h,d,x,y,z,c,rx=0,ry=0,rz=0)=>add(gp,new T.SphereGeometry(1,12,8).scale(w,h,d),c,x,y,z,rx,ry,rz);
 const cube=(gp,w,h,d,x,y,z,c,rz=0)=>add(gp,new T.BoxGeometry(w,h,d),c,x,y,z,0,0,rz);
 const bell=(gp,up,down,h,x,y,z,c,sides=12,mul=1,rx=0,rz=0)=>add(gp,new T.CylinderGeometry(up,down,h,sides).scale(1,1,mul),c,x,y,z,rx,0,rz);
 const eyeshape=(eyeR,top,scl,front)=>{
  for(const side of [-1,1]){
   ball(eyes,eyeR*1.46,top*.98,.029,side*.118,0,front,pearl);
   ball(eyes,eyeR,top*.84,.026,side*.111,-.007,front+.022,ink);
   ball(bits,.016,.020,.010,side*.110-.014,eyes.position.y+.03,front+.044,pearl);
  }
  ball(eyes,.032,.019,.027,0,-.082*scl,front+.026,warm);
  ball(eyes,.065,.023,.014,0,-.124*scl,front+.029,ink,0,0,-.045);
  for(const side of [-1,1])ball(eyes,.042,.022,.011,side*.177,-.086,front,warm);
 };
 if(kind==='wealth'){
  root.scale.setScalar(.91);
  bell(body,.25,.38,.47,0,.28,.02,pumpkin,14,.83);
  bell(body,.39,.39,.07,0,.098,.02,brass,14,.84);
  bell(body,.29,.30,.063,0,.28,.016,moss,12,.91);
  ball(body,.340,.289,.249,0,.734,.010,0xefbb91);
  ball(body,.269,.169,.224,0,.946,-.006,moss);
  bell(body,.309,.327,.080,0,.864,.014,deep,16,.86);
  cube(body,.64,.095,.077,0,.898,.045,brass,.034);
  for(const side of [-1,1])ball(body,.140,.076,.073,side*.332,.909,.063,pumpkin,0,0,side*.13);
  bell(body,.083,.083,.030,0,.847,.243,brass,18,1,Math.PI*.50);
  bell(body,.058,.058,.036,0,.847,.264,moss,16,1,Math.PI*.50);
  cube(bits,.034,.034,.017,0,.849,.290,pearl,.785);
  eyes.position.set(0,.754,0);
  eyeshape(.044,.083,1,.240);
  ball(body,.129,.119,.122,-.321,.48,.21,0xefbb91);
  hands.position.set(.278,.435,.198);
  ball(hands,.075,.078,.073,-.013,-.029,.041,0xefbb91);
  ball(hands,.144,.142,.115,.023,.100,.025,ink);
  bell(hands,.082,.124,.168,.022,.080,.064,flax,12,.90);
  bell(hands,.052,.079,.073,.023,.178,.053,brass,10,.84);
  cube(hands,.029,.118,.031,.02,.072,.167,moss,.19);
  for(const d of [-1,1])cube(bits,.028,.170,.020,d*.075,.38,.329,brass,.14*d);
 }else{
  root.scale.set(.85,1.05,.87);
  bell(body,.218,.332,.53,-.036,.315,.014,cape,11,.94);
  bell(body,.298,.305,.057,-.032,.10,.016,soot,11,.92);
  ball(body,.267,.285,.208,-.026,.748,.014,0xd3a98c);
  ball(body,.270,.133,.224,-.044,.918,-.036,deep,0,.09,-.20);
  bell(body,.073,.299,.046,-.032,.858,.035,ink,11,.97,0,-.105);
  ball(body,.095,.154,.119,-.161,.958,-.070,cloth,0,0,.196);
  cube(body,.142,.104,.035,.088,.941,.189,flax,-.122);
  cube(body,.132,.133,.036,.029,.265,.278,0x9d8b82,.128);
  cube(bits,.035,.17,.021,.131,.281,.269,flax,.43);
  cube(bits,.119,.036,.016,.028,.278,.306,ink,.12);
  eyes.position.set(-.026,.763,0);
  eyeshape(.040,.073,.98,.204);
  ball(body,.109,.098,.101,-.233,.447,.194,0xd3a98c);
  hands.position.set(.188,.468,.184);
  ball(hands,.068,.073,.066,-.022,-.024,.035,0xd3a98c);
  bell(hands,.072,.099,.167,.033,-.002,.067,soot,9,.90);
  cube(hands,.139,.122,.045,.042,.015,.148,flax,.13);
  cube(hands,.015,.095,.029,.037,.025,.174,cape,.12);
  bell(hands,.110,.093,.042,.031,-.095,.068,deep,8,.91);
  ball(hands,.074,.028,.035,.027,.105,.069,brass,0,0,.18);
 }
 bell(sleeve,.070,.087,1,0,0,0,kind==='wealth'?pumpkin:cape,11,.89);
 const shoulder=new T.Vector3(kind==='wealth'?.198:.140,kind==='wealth'?.438:.432,.148),nearHand=new T.Vector3(),knuckle=new T.Vector3(-.025,-.025,.010),axis=new T.Vector3(0,1,0),fwd=new T.Vector3();
 const by=new Map();
 for(const slot of groups){
  let a=by.get(slot.group);if(!a){a=[];by.set(slot.group,a);}a.push(slot.g);
 }
 for(const [role,g] of by){
  const p=g.length===1?g[0]:mergeGeometries(g);if(p!==g[0])g.forEach(x=>x.dispose());
  geos.push(p);const m=new T.Mesh(p,mat);m.castShadow=false;m.receiveShadow=false;role.add(m);owned.push(m);
 }
 const setQuality=q=>{bits.visible=q!=='speed'&&q!=='low';};
 setQuality(quality);
 function tick(time,{reduced=false,quality,beat=null}={}){
  const clock=Number.isFinite(time)?time:0,motion=reduced||quality==='speed'?0:1,k=Number.isFinite(beat)?swell(beat):0;
  const h=Math.sin(clock*2.1)*.09*motion;
  body.position.y=h;face.position.y=h;
  eyes.scale.y=1-.65*motion*Math.pow(Math.max(0,Math.cos(clock*2.20)),46)*(1-.70*k);
  hands.rotation.z=(kind==='wealth'?.53:-.38)*k*motion+.16*Math.sin(clock*2.38)*motion;
  // Fan the object out from the cheek so the lips and eyes remain readable.
  hands.position.x=(kind==='wealth'?.278:.188)+k*(kind==='wealth'?.13:.10)*motion;
  hands.position.y=(kind==='wealth'?.435:.468)+k*.095*motion;
  nearHand.copy(hands.position).add(knuckle);
  fwd.subVectors(nearHand,shoulder);
  sleeve.position.copy(shoulder).lerp(nearHand,.5);sleeve.scale.y=fwd.length();
  sleeve.quaternion.setFromUnitVectors(axis,fwd.normalize());
 }
 tick(0,{reduced:true});
 return {root,info,draws:owned.length,tick,setQuality,dispose(){root.removeFromParent();geos.forEach(x=>x.dispose());mat.dispose();}};
}
