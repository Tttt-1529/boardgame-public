import {ground} from './movement.mjs';
import {T,duplicate} from './model-pack.mjs';
import {EFFECTS} from './effect-style.mjs';
const TAU=Math.PI*2;
const frame=(x,from,to)=>Math.max(0,Math.min(1,(x-from)/(to-from)));
const lerp=(a,b,f)=>a+(b-a)*f;
const ease=(t)=>1-Math.pow(1-t,3);
function createRing(){
 const mat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false});
 const k=new T.Mesh(new T.RingGeometry(.84,1,64),mat);k.rotation.x=-Math.PI/2;k.renderOrder=5;return k;
}
export function effectRenderer(scene,pack){
 const anchor=new T.Group();scene.add(anchor);
 const mechanics=new T.Group();anchor.add(mechanics);
 const rings=[createRing(),createRing(),createRing()];anchor.add(...rings);
 const points=new T.InstancedMesh(new T.OctahedronGeometry(.15,0),new T.MeshBasicMaterial({color:0xffe296,transparent:true,opacity:.88,toneMapped:false,depthWrite:false}),32);
 points.frustumCulled=false;points.renderOrder=6;anchor.add(points);
 const silk=new T.Mesh(new T.SphereGeometry(1,24,12),new T.MeshBasicMaterial({color:0xaff4ff,transparent:true,depthWrite:false,wireframe:true,toneMapped:false}));
 silk.renderOrder=6;anchor.add(silk);
 const beam=new T.Mesh(new T.CylinderGeometry(.034,.057,1,10),new T.MeshBasicMaterial({color:0xff8156,transparent:true,depthWrite:false,toneMapped:false}));
 beam.renderOrder=5;anchor.add(beam);
 const faces=[[0,0,1],[0,-1,0],[-1,0,0],[1,0,0],[0,1,0],[0,0,-1]].map(v=>new T.Vector3(...v));
 const faceUp=new T.Quaternion(),spin=new T.Quaternion();
 const saved=new Map(),tmp=new T.Object3D(),scratch=new T.Vector3(),vertical=new T.Vector3(0,1,0);
 let shown=null;
 return function render(cues,g,map,coord,reduced,sites=null){
  const cue=cues.at(-1);
  anchor.visible=!!cue;if(!cue)return;
  const s=EFFECTS[cue.key],p=cue.phase,F=cue.key==='launch'&&p<.64;
  if(!s){anchor.visible=false;return;}
  const pos=id=>g.players.find(p=>p.id===id)?.position;
  const aim=map.tiles[cue.tile??pos(cue.target??cue.actor)],origin=map.tiles[cue.from??pos(cue.actor)],to=map.tiles[cue.to];
  if(!aim){anchor.visible=false;return;}
  const place=['build','purchase'].includes(cue.key)?sites?.get(aim.id):null;
  const model=place?.role==='plot'?place:null;
  const [x,z]=model?[model.x,model.z]:coord(aim),[ox,oz]=origin?coord(origin):[x,z],center=[x,z],f=reduced?1:frame(p,.10,.64);
  const h=model?.y??ground(aim),originH=ground(origin);
  let [px,pz]=center,y=.60,pop=1;
  if(s.shape==='shot'&&F&&!reduced){px=lerp(ox,x,f);pz=lerp(oz,z,f);y=.73+2.9*Math.sin(Math.PI*f);}
  else if(s.shape==='transfer'&&to&&!reduced){const [tx,tz]=coord(to);px=lerp(x,tx,f);pz=lerp(z,tz,f);y=.83+1.45*Math.sin(Math.PI*f);}
  else if(s.shape==='build'&&!reduced){y=.76+2.1*Math.abs(Math.cos(3.2*p))*(1-p);}
  else if(s.shape==='dice'&&!reduced){y=.63+3.0*Math.sin(Math.PI*p);}
  else if(['blessing','gift','coins','confetti'].includes(s.shape)&&!reduced){y=.69+1.1*Math.sin(Math.PI*p)*(.85+Math.abs(Math.sin(p*TAU)));pop=.65+.47*Math.sin(Math.PI*p);}
  y+=F&&s.shape==='shot'?lerp(originH,h,f):s.shape==='transfer'&&to?lerp(h,ground(to),f):h;
  const work=cue.key==='launch'&&p>.68&&!reduced;
  if(shown!==s.prop){
   if(shown)mechanics.remove(saved.get(shown));
   if(!saved.has(s.prop)){const item=duplicate(pack,s.prop);if(s.shape==='dice')item.object.position.y=-.46;saved.set(s.prop,item.object);}
   mechanics.add(saved.get(s.prop));shown=s.prop;
  }
  mechanics.visible=!work;
  mechanics.position.set(px,y,pz);
  const size=s.shape==='dice'?1.26:s.shape==='guard'?1.24:s.shape==='confetti'?1.7:1.41;
  mechanics.scale.setScalar(size*pop);
  mechanics.rotation.set(reduced?0:s.shape==='dice'?p*6.9:s.shape==='build'?-.49+p*1.7:0,reduced?0:s.shape==='shot'?Math.atan2(x-ox,z-oz):p*(s.shape==='turn'?TAU*1.1:1.74),reduced?0:s.shape==='dice'?p*8.2:0);
  if(s.shape==='dice'){
   const face=faces[(cue.values?.[0]??cue.value??1)-1]??faces[0];
   faceUp.setFromUnitVectors(face,vertical);
   if(reduced)mechanics.quaternion.copy(faceUp);
   else{spin.setFromEuler(new T.Euler(p*17.4,p*10.1,p*13.6));mechanics.quaternion.copy(spin).slerp(faceUp,ease(frame(p,.51,.86)));mechanics.position.y=h+.57+3.0*Math.sin(Math.PI*Math.min(1,p/.77))+.17*Math.sin(Math.PI*frame(p,.77,.90));}
  }
  const impact=(s.shape==='shot'?frame(p,.57,1):p),l=reduced?.55:impact;
  const energy=(1-l)*.79+.09;
  const radiusByKind={target:1.25,guard:1.29,shot:2.5,trap:1.65,blessing:2.05,mist:1.28,build:1.56,coins:1.45,confetti:2.8};
  const R=radiusByKind[s.shape]??1.31;
  rings.forEach((ring,i)=>{
   ring.visible=(reduced?i===0:s.shape!=='shot'||p>.58)&&!(s.shape==='dice'&&i===2);
   const k=(i===0?1:i===1?.71:.43)*(.65+ease(l)*R);
   ring.material.color.set(i%2?s.accent:s.color);ring.material.opacity=reduced?.52:Math.max(.055,energy*(1-i*.25));
   ring.position.set(x,h+.342+i*.015,z);ring.scale.set(k,k,k);
   if(s.shape==='target'&&i===2)ring.position.y=h+.76;
  });
  silk.visible=!reduced&&s.shape==='guard';
  if(silk.visible){const q=.72+ease(frame(p,0,.4))*.68;silk.position.set(x,h+.84,z);silk.scale.set(q,q*1.16,q);silk.material.color.set(s.color);silk.material.opacity=(1-p)*.32+.08;}
  beam.visible=F&&!reduced&&Math.hypot(px-ox,pz-oz)>.3;
  if(beam.visible){scratch.set(px-ox,y-.51-originH,pz-oz);beam.position.set((px+ox)/2,(y+.51+originH)/2,(pz+oz)/2);beam.quaternion.setFromUnitVectors(vertical,scratch.clone().normalize());beam.scale.set(1,scratch.length(),1);beam.material.color.set(s.color);beam.material.opacity=.49;}
  points.visible=!reduced;
  if(points.visible){
   const population=s.shape==='confetti'?32:s.shape==='mist'?15:22;
   const base=s.shape==='shot'&&F?[px,pz]:center;
   points.material.color.set(s.accent);points.material.opacity=Math.max(.12,1-l*.83);
   for(let i=0;i<population;i++){
    const angle=i*2.399+(s.shape==='turn'?-p*7:0);
    const pulse=((i*53)%23)/23,lift=((i*71)%21)/21;
    const travel=s.shape==='mist'?.22+1.02*l:s.shape==='shot'&&F?.17+f*.28:.35+ease(l)*(R*(.55+pulse*.65));
    const liftY=s.shape==='confetti'?Math.max(.02,4.8*l-4.9*l*l)*(1+lift*.62):.34+Math.sin(Math.PI*l)*(.544+lift*(s.shape==='blessing'?2.0:1.3));
    tmp.position.set(base[0]+Math.cos(angle)*travel,liftY+(F&&s.shape==='shot'?y:h),base[1]+Math.sin(angle)*travel);
    tmp.rotation.set(.02+i*.21+p*3.4,.23+i*1.3,p*4);
    tmp.scale.setScalar(Math.max(.034,(1-l*.57)*(.45+pulse*.83)));
    tmp.updateMatrix();points.setMatrixAt(i,tmp.matrix);
   }
   points.count=population;points.instanceMatrix.needsUpdate=true;
  }
  scene.userData.fx=cue.key;
 };
}
