import {mergeGeometries} from '../../magical-athlete/presentation-v49/BufferGeometryUtils.js';

const ease=x=>{const p=Math.max(0,Math.min(1,x));return p*p*(3-2*p);};
export function angelCardCounterSignal(g,map,now,{reduced=false,quality='standard'}={}){
 if(g?.mapId!=='angel'||g.phase!=='playing'||!Number.isFinite(now))return null;
 const p=g.players?.find(p=>p.id===g.actor&&!p.bankrupt),tile=p?.position;
 if(map?.tiles?.[tile]?.type!=='shop')return null;
 const low=reduced||quality==='speed',m=g.motion;
 if(!m&&g.stage==='choice'&&g.pending?.kind==='shop'){
  const entered=Number.isFinite(g.deadline)&&Number.isFinite(g.settings?.turnSeconds)?g.deadline-g.settings.turnSeconds*1000:null;
  const p=low||entered===null?1:ease((now-entered)/480);
  return {tile,stage:p<1?'opening':'ready',open:p,light:0};
 }
 if(m?.kind==='settle'&&m.actor===p.id&&m.fx?.key==='supply'&&m.fx.tile===tile&&now>=m.start&&now<m.end){
  const t=(now-m.start)/Math.max(1,m.end-m.start),v=1-ease((t-.42)/.58);
  return {tile,stage:'sale',open:low?0:v,light:low?0:ease(t/.18)*(1-ease((t-.53)/.38))};
 }
 return null;
}
export function createAngelCardCounters(T,parent){
 const root=new T.Group();root.name='Angel | gull-card shops';parent.add(root);
 const shared=[];
 function colored(geometry,n){
  const c=new T.Color(n),vals=new Float32Array(geometry.getAttribute('position').count*3);
  for(let i=0;i<vals.length;i+=3){vals[i]=c.r;vals[i+1]=c.g;vals[i+2]=c.b;}
  geometry.setAttribute('color',new T.BufferAttribute(vals,3));return geometry;
 }
 const box=(w,h,d,x,y,z,c,roll=0)=>colored(new T.BoxGeometry(w,h,d).rotateZ(roll).translate(x,y,z),c);
 const wedge=(shape,depth,x,y,z,c)=>{const p=new T.Shape();shape.forEach(([u,v],i)=>i?p.lineTo(u,v):p.moveTo(u,v));return colored(new T.ExtrudeGeometry(p,{depth,bevelEnabled:false,curveSegments:1}).translate(x,y,z),c);};
 const sage=0x73a396,trim=0x476978,oat=0xe4bf9e,ivory=0xf9e6bd,wood=0x997456,ink=0x304b55,brass=0xd6ae70,wine=0xad725e;
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.79,metalness:0});
 function merge(list){
  if(list.length===1){shared.push(list[0]);return list[0];}
  const g=mergeGeometries(list);
  for(const box of list)box.dispose();
  shared.push(g);return g;
 }
 const structure=[
  box(1.48,.15,1.13,0,.074,0,wood),
  box(1.53,.047,1.19,0,.155,0,ivory),
  box(1.27,.90,.16,0,.61,-.42,oat),
  box(.155,.91,.85,-.59,.62,0,sage),box(.155,.91,.85,.59,.62,0,sage),
  box(1.22,.22,.089,0,.335,.43,trim),box(1.32,.059,.28,0,.481,.49,wood),
  box(1.24,.083,.06,0,.253,.476,oat),
  box(1.57,.14,1.12,0,1.095,0,trim),
  box(1.18,.082,.04,0,.973,.48,brass),
  box(.13,.65,.123,-.50,.753,.47,wood),box(.13,.65,.123,.50,.753,.47,wood),
  box(.61,.203,.049,0,1.10,.583,ink),
  box(.084,.11,.019,-.085,1.102,.613,ivory,-.28),
  box(.084,.112,.022,0,1.102,.616,brass,.018),
  box(.083,.11,.019,.084,1.102,.613,ivory,.28),
  box(.22,.07,.227,-.34,.54,.46,ink),
  box(.17,.078,.144,-.34,.59,.45,oat,.11),
  box(.22,.076,.198,.22,.54,.44,wood),
  box(.18,.080,.145,.22,.59,.46,ivory,-.10),
  box(.09,.064,.09,.34,.66,.43,wine),
  box(.13,.055,.14,-.12,.54,.48,brass),
 ];
 for(let i=0;i<7;i++){
  const x=(i-3)*.219;
  structure.push(box(.211,.064,1.19,x,1.172,-.021,i%2===0?sage:0x759c91));
  structure.push(box(.201,.091,.095,x,1.147,.578,i%2===0?0xd4ad78:ivory));
 }
 const skeleton=merge(structure),roof=wedge([[-.85,0],[-.72,.18],[-.36,.29],[.27,.29],[.73,.19],[.85,0]],.94,0,1.172,-.49,sage);
 shared.push(roof);
 function leaf(side){
  const h=-side*.195;
  return merge([
   box(.39,.44,.062,h,.23,0,oat),
   box(.36,.049,.076,h,.443,0,wood),
   box(.36,.049,.076,h,.037,0,wood),
   box(.066,.404,.069,h-.147,.223,0,sage),
   box(.066,.404,.069,h+.148,.223,0,sage),
   box(.247,.043,.012,h,.288,.040,ivory),
   box(.247,.031,.011,h,.189,.039,ivory),
   box(.049,.079,.034,h-side*.12,.239,.051,brass),
  ]);
 }
 const doors=[leaf(-1),leaf(1)];
 const awning=merge([
  box(1.40,.29,.040,0,-.142,.038,0x9c6953),
  ...Array.from({length:7},(_,j)=>box(.19,.286,.018,(j-3)*.197,-.143,.063,j%2?0xf4dcad:0xd8a066)),
  box(1.44,.043,.053,0,-.306,.039,brass),
 ]);
 const litGeom=box(.21,.052,.03,0,1.012,.608,ivory);shared.push(litGeom);
 const sites=new Map();
 function place(t,anchor){
  const g=new T.Group(),front=[new T.Group(),new T.Group()],valance=new T.Group();
  g.name='Gull card counter '+t;g.position.set(...anchor.position);g.rotation.y=anchor.yaw??0;g.scale.setScalar(anchor.scale??1);
  const lid=new T.Mesh(roof,mat);g.add(new T.Mesh(skeleton,mat),lid);
  const wet=new T.MeshBasicMaterial({vertexColors:true,color:0xf4ca86,transparent:true,opacity:0,depthWrite:false});
  const lamp=new T.Mesh(litGeom,wet);lamp.visible=false;g.add(lamp);
  front.forEach((r,i)=>{r.position.set(i===0?-.392:.392,.510,.490);r.add(new T.Mesh(doors[i],mat));g.add(r);});
  valance.position.set(0,1.035,.523);valance.add(new T.Mesh(awning,mat));g.add(valance);
  root.add(g);return {g,front,valance,lamp,wet,lid,scale:anchor.scale??1,fold:0,open:0,closedAt:null,closedFrom:0};
 }
 function update(locations,signal,now,{snap=false}={}){
  const alive=new Set(locations.map(l=>l.tile));
  for(const [k,v] of sites)if(!alive.has(k)){v.g.removeFromParent();v.wet.dispose();sites.delete(k);}
  for(const a of locations){
   if(!sites.has(a.tile))sites.set(a.tile,place(a.tile,a));
   const h=sites.get(a.tile);h.g.position.set(...a.position);h.g.rotation.y=a.yaw??0;h.scale=a.scale??1;h.g.scale.set(h.scale,h.scale*(1-.82*h.fold),h.scale);
   const s=signal?.tile===a.tile?signal:null;
   if(s){h.open=s.open;h.closedAt=null;}
   else{
    if(h.open>0&&h.closedAt===null){h.closedAt=now;h.closedFrom=h.open;}
    h.open=snap||h.closedAt===null?0:h.closedFrom*(1-ease((now-h.closedAt)/300));
   }
   h.front[0].rotation.y=-1.57*h.open;h.front[1].rotation.y=1.57*h.open;h.valance.rotation.x=-1.58*h.open;
   h.wet.opacity=.40*(s?.light??0);h.lamp.visible=h.wet.opacity>.015;
  }
 }
 // The booth telescopes under its same solid lid. The lower stop keeps
 // the apron in place; the lid keeps its arched profile above the fascia.
 // No separate draw pass, cloned material or animation timer.
 function passage(rows){
  for(const [tile,s] of sites){
   const u=rows.find(r=>r.tile===tile)?.strength??0;
   if(s.fold===u)continue;
   s.fold=u;
   const h=1-.82*u,cap=(1-.30*u)/h;
   s.g.scale.y=h*s.scale;
   s.lid.scale.y=cap;
   s.lid.position.y=1.172*(1-cap);
  }
 }
 function reset(){
  passage([]);
  for(const x of sites.values()){x.open=0;x.closedAt=null;x.closedFrom=0;x.lamp.visible=false;x.front[0].rotation.y=0;x.front[1].rotation.y=0;x.valance.rotation.x=0;}
 }
 return {root,update,passage,reset,dispose(){root.removeFromParent();for(const x of sites.values())x.wet.dispose();sites.clear();for(const g of shared)g.dispose();mat.dispose();}};
}
