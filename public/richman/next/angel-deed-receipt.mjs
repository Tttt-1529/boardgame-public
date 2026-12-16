import {SEAT_LOOK} from './ownership.mjs';
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
const between=(t,a,b)=>ease(clamp((t-a)/(b-a)));
const valid=/^#[0-9a-f]{6}$/i;
// Envelope expressed in the object's local coordinates (paper front is +Z).
export const ANGEL_DEED_BOUNDS=Object.freeze({
 min:Object.freeze([-.54,-.36,-.25]),max:Object.freeze([.52,.51,.48]),
 width:1.06,height:.87,depth:.73,
});
export function sampleAngelDeedReceipt(phase,reduced=false){
 const t=reduced?1:clamp(Number.isFinite(Number(phase))?Number(phase):0);
 const delivered=between(t,0,.34),press=between(t,.31,.52),lift=between(t,.58,.77);
 const reveal=between(t,.53,.69),settle=between(t,.69,.85);
 return {
  phase:t,cue:t<.34?'delivery':t<.55?'press':t<.81?'receipt':'settled',
  pos:[mix(-.185,0,delivered),mix(.176,0,delivered),mix(-.015,0,delivered)],
  rot:[mix(.23,0,delivered),mix(-.54,0,delivered),mix(-.241,0,delivered)],
  scale:mix(.66,1,delivered),fold:mix(.56,.13,delivered),
  tool:t>=.305&&t<.775,
  toolPos:[.251+.06*(1-press)+.04*lift,-.116+.40*(1-press)+.37*lift,.139+.127*(1-press)+.175*lift],
  toolScale:mix(.58,1,between(t,.305,.395))*(1-.47*between(t,.678,.775)),
  seal:t>=.532,sealScale:mix(.32,1.12,reveal)-.12*settle,
 };
}
function poly(T,points){const s=new T.Shape();for(const [i,x] of points.entries())i?s.lineTo(...x):s.moveTo(...x);s.closePath();return s;}
function strokes(T,sets,width){
 const shapes=[];
 for(const line of sets)for(let i=1;i<line.length;i++){
  const [a,b]=line[i-1],[x,y]=line[i],dx=x-a,dy=y-b,m=Math.hypot(dx,dy)||1;
  const u=-dy*width/2/m,v=dx*width/2/m;
  shapes.push(poly(T,[[a+u,b+v],[x+u,y+v],[x-u,y-v],[a-u,b-v]]));
 }
 return shapes;
}
function at(lines,x,y,s){return lines.map(l=>l.map(([a,b])=>[x+a*s,y+b*s]));}
const titleChao=[
 [[.04,.87],[.18,.77]],[[.01,.59],[.17,.51]],[[.03,.16],[.20,.39]],
 [[.26,.79],[.61,.79]],[[.42,.95],[.42,.66]],[[.28,.65],[.59,.65],[.59,.33],[.28,.33],[.28,.65]],
 [[.29,.49],[.59,.49]],[[.27,.23],[.63,.23]],[[.43,.34],[.43,.02]],
 [[.70,.06],[.73,.29],[.73,.87],[.96,.87],[.96,.09],[.90,.04],[.85,.16]],
 [[.74,.62],[.96,.62]],[[.74,.40],[.96,.40]],
];
const titleQi=[
 [[.04,.86],[.50,.86]],[[.06,.70],[.48,.70]],[[.04,.55],[.48,.61]],[[.27,.97],[.27,.49]],
 [[.56,.85],[.96,.85],[.94,.56],[.87,.49],[.80,.58]],[[.71,.85],[.67,.64],[.52,.52]],
 [[.03,.39],[.96,.39]],[[.50,.52],[.47,.28],[.32,.14],[.03,.03]],[[.51,.34],[.70,.15],[.96,.03]],
];
const numbers=[
 [[[.29,.74],[.51,.94],[.51,.12]],[[.25,.12],[.76,.12]]],
 [[[.19,.78],[.33,.94],[.68,.94],[.82,.79],[.79,.63],[.20,.12],[.83,.12]]],
 [[[.21,.89],[.72,.89],[.82,.75],[.70,.57],[.44,.54],[.72,.54],[.83,.39],[.77,.22],[.66,.12],[.20,.12]]],
 [[[.65,.92],[.17,.39],[.84,.39]],[[.66,.90],[.66,.10]]],
];
const paperContour=[[-.49,-.303],[-.455,-.343],[.452,-.343],[.49,-.302],[.49,.204],[.356,.34],[-.448,.34],[-.49,.302]];
const badgeContour=[
 Array.from({length:24},(_,i)=>[Math.cos(i*Math.PI/12)*.143,Math.sin(i*Math.PI/12)*.143]),
 [[-.118,-.135],[.118,-.135],[.141,-.112],[.141,.113],[.118,.135],[-.118,.135],[-.141,.112],[-.141,-.112]],
 [[0,-.161],[.159,0],[0,.161],[-.159,0]],
 [[-.151,-.127],[.151,-.127],[.014,.151],[-.014,.151]],
];
export function createAngelDeedReceipt(T){
 const object=new T.Group(),paper=new T.Group();object.name='angel-tide-deed';paper.name='tide-deed-paper';object.add(paper);
 const geometries=new Set(),materials=new Set();
 const geo=g=>(geometries.add(g),g),mat=m=>(materials.add(m),m);
 const flat=color=>mat(new T.MeshBasicMaterial({color,toneMapped:false}));
 const lit=(color,roughness=.84,metalness=0)=>mat(new T.MeshStandardMaterial({color,roughness,metalness}));
 function mesh(parent,g,m,x=0,y=0,z=0){const node=new T.Mesh(g,m);node.position.set(x,y,z);parent.add(node);return node;}
 const side=lit(0xc7a06b),face=lit(0xffe8b5),backInk=flat(0x644c31),ink=flat(0x193039),rules=flat(0x8d744e);
 mesh(paper,geo(new T.ExtrudeGeometry(poly(T,paperContour),{depth:.026,bevelEnabled:true,bevelThickness:.005,bevelSize:.006,bevelSegments:1,steps:1,curveSegments:1})),side,0,0,-.015);
 mesh(paper,geo(new T.ShapeGeometry(poly(T,paperContour))),face,0,0,.018);
 const foldPivot=new T.Group();foldPivot.position.set(.423,.27,.022);foldPivot.rotation.z=-Math.PI/4;paper.add(foldPivot);
 const turn=new T.Group();foldPivot.add(turn);
 mesh(turn,geo(new T.ShapeGeometry(poly(T,[[-.095,.002],[.095,.002],[0,.097]]))),lit(0xe1b776));
 const folds=strokes(T,[[[.328,.281],[.433,.175]],[[.334,.270],[.415,.188]]],.007);
 const border=[[-.449,.255],[-.449,-.263],[-.420,-.292],[.421,-.292],[.451,-.263],[.451,.157]];
 mesh(paper,geo(new T.ShapeGeometry([...folds,...strokes(T,[border],.007)])),rules,0,0,.022);
 const logo=[[[.05,.48],[.21,.70],[.36,.75],[.52,.63],[.62,.36],[.74,.39],[.98,.56]],[[.09,.28],[.26,.28],[.39,.22],[.60,.21],[.88,.30]]];
 const printed=strokes(T,[...at(titleChao,-.165,.108,.175),...at(titleQi,.043,.108,.175),...at(logo,-.349,.153,.154)],.0135);
 mesh(paper,geo(new T.ShapeGeometry(printed)),ink,0,0,.025);
 const receiptRules=[
  [[-.371,.068],[.352,.068]],[[-.364,-.035],[.015,-.035]],
  [[-.366,-.094],[-.145,-.094]],[[ -.365,-.164],[-.057,-.164]],
  [[-.367,-.222],[-.241,-.222]],[[-.212,-.222],[-.146,-.222]],
  [[-.114,-.222],[-.058,-.222]],[[-.029,-.222],[.018,-.222]],
 ];
 mesh(paper,geo(new T.ShapeGeometry(strokes(T,receiptRules,.010))),rules,0,0,.025);
 // The card has three distinct redundant ownership cues: exact slot colour,
 // a dark digit, and the matching circle/square/diamond/triangle outline.
 const seal=new T.Group();seal.position.set(.251,-.116,.036);paper.add(seal);seal.name='tide-deed-receipt-seal';
 const inkBadges=badgeContour.map(p=>geo(new T.ShapeGeometry(poly(T,p.map(([x,y])=>[x*1.115,y*1.115])))));
 const chips=badgeContour.map(p=>geo(new T.ShapeGeometry(poly(T,p))));
 const digitGeos=numbers.map((n,i)=>geo(new T.ShapeGeometry(strokes(T,at(n,-.087,i===3?-.090:-.096,.174),.022))));
 const key=flat(SEAT_LOOK[0].color);
 const rim=mesh(seal,inkBadges[0],backInk);
 const badge=mesh(seal,chips[0],key,0,0,.004);badge.name='tide-deed-exact-slot';
 const numeral=mesh(seal,digitGeos[0],ink,0,0,.009);numeral.name='tide-deed-number';
 const tool=new T.Group();tool.name='tide-deed-press';paper.add(tool);
 const brass=lit(0xa86f36,.55,.25),handle=lit(0x573a32,.70),rimMetal=lit(0xd0a16a,.58,.18);
 const cylinder=geo(new T.CylinderGeometry(1,1,1,20));
 const head=mesh(tool,cylinder,brass,0,0,-.005);head.rotation.x=Math.PI/2;head.scale.set(.134,.065,.134);
 const lip=mesh(tool,cylinder,rimMetal,0,0,.031);lip.rotation.x=Math.PI/2;lip.scale.set(.126,.017,.126);
 const shank=mesh(tool,cylinder,brass,0,0,.078);shank.rotation.x=Math.PI/2;shank.scale.set(.047,.085,.047);
 const knob=mesh(tool,geo(new T.SphereGeometry(1,14,9)),handle,0,0,.131);knob.scale.set(.086,.086,.075);
 // Stylised tide engraved on the visible brass face, seen while approaching.
 const cap=mesh(tool,geo(new T.ShapeGeometry(strokes(T,at(logo,-.056,-.045,.111),.011))),backInk,0,0,.044);
 cap.renderOrder=1;
 let disposed=false;
 function set({phase=0,color,slot=1,reduced=false}={}){
  if(disposed)return null;
  const f=sampleAngelDeedReceipt(phase,reduced);
  const n=Number.isFinite(Number(slot))?Math.trunc(Number(slot)):1,i=clamp(n-1,0,3);
  const hex=valid.test(color??'')?color:SEAT_LOOK[i].color;
  paper.position.set(...f.pos);paper.rotation.set(...f.rot);paper.scale.setScalar(f.scale);turn.rotation.x=f.fold;
  seal.visible=f.seal;seal.scale.setScalar(f.sealScale);
  rim.geometry=inkBadges[i];badge.geometry=chips[i];numeral.geometry=digitGeos[i];
  key.color.set(hex);
  tool.visible=f.tool;tool.position.set(...f.toolPos);tool.scale.setScalar(f.toolScale);
  tool.rotation.set(.18*(1-f.phase),.4*(1-f.phase),0);
  object.userData.receipt={cue:f.cue,phase:f.phase,slot:i+1,color:key.color.getHexString(),stamped:f.seal};
  return object.userData.receipt;
 }
 function dispose(){
  if(disposed)return;disposed=true;object.removeFromParent();
  for(const g of geometries)g.dispose();for(const m of materials)m.dispose();
 }
 set();
 return {object,set,bounds:ANGEL_DEED_BOUNDS,dispose};
}
