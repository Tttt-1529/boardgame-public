import * as T from '../../sports/vendor/three.module.min.js';
import {ball,block,group,tube} from '../../sports/model.mjs';
import {RACERS} from './roster.mjs';
import {GLTFLoader} from './GLTFLoader.js';
const textures=new Map(),loader=new T.TextureLoader();
const modelLoader=new GLTFLoader(),assets=new Map();
const compactRacers=new Set(['gunk','loser','egg','inchworm']);

function loadFigure(role){
 if(!assets.has(role.id)){
  const url='/magical-athlete/model-only-v43/models/'+role.slug+'.glb';
  assets.set(role.id,modelLoader.loadAsync(url).then(({scene})=>{
   const bounds=new T.Box3().setFromObject(scene),size=bounds.getSize(new T.Vector3());
   const [height,width]=role.id==='hugebaby'?[1.86,1.68]:compactRacers.has(role.id)?[1.20,1.45]:[1.72,1.52];
   const scale=Math.min(height/size.y,width/Math.max(size.x,size.z));
   if(!Number.isFinite(scale)||scale<=0)return null;
   const center=bounds.getCenter(new T.Vector3());
   scene.scale.setScalar(scale);
   scene.position.set(-center.x*scale,.055-bounds.min.y*scale,-center.z*scale);
   scene.traverse(part=>{
    if(!part.isMesh)return;
    const source=part.material;
    part.material=new T.MeshLambertMaterial({color:source.color,side:source.side,
      vertexColors:source.vertexColors,opacity:source.opacity,transparent:source.transparent});
   });
   return scene;
  }).catch(()=>null));
 }
 return assets.get(role.id);
}

export function athleteModel(parent,id){
 const role=RACERS[id],root=group(parent),body=group(root),color=Number.parseInt(role.color.slice(1),16);
 root.userData.role=role.id;root.userData.portrait=role.image;
 const standee=group(body);
 tube(standee,0x875f4b,0,.16,0,.19,.31,.19);
 block(standee,color,0,1.03,0,1.35,1.43,.12).castShadow=true;
 block(standee,0xffedc6,0,1.03,.064,1.30,1.38,.025);
 block(standee,0xffedc6,0,1.03,-.064,1.30,1.38,.025);
 if(!textures.has(role.id)){
  const texture=loader.load(role.image);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=2;textures.set(role.id,texture);
 }
 const material=new T.MeshBasicMaterial({map:textures.get(role.id),toneMapped:false});
 for(const side of [-1,1]){
  const face=new T.Mesh(new T.PlaneGeometry(1.25,1.32),material);
  face.position.set(0,1.03,side*.080);if(side<0)face.rotation.y=Math.PI;
  standee.add(face);
 }
 void loadFigure(role).then(scene=>{
  if(!scene)return;
  body.add(scene.clone(true));
  standee.visible=false;
  root.userData.modelSource='approved-glb';
 });
 const shadow=ball(parent,0x375954,0,-.02,0,.46,.012,.35);
 return {root,body,shadow,id,legs:[],arms:[]};
}
export function poseAthlete(model,time,motion='idle',progress=0,winner=false){
 const moving=motion!=='idle';
 model.body.position.y=winner?Math.abs(Math.sin(time*5))*.20:moving?Math.abs(Math.sin(time*13))*.08:Math.sin(time*2+model.id)*.015;
 model.body.rotation.x=motion==='lift'?-.17:moving?.10:0;
 model.body.rotation.z=winner?Math.sin(time*5)*.13:moving?Math.sin(time*13)*.045:Math.sin(time*2+model.id)*.012;
}
