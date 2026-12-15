import * as T from '../../sports/vendor/three.module.min.js';
import {ball,block,group,tube} from '../../sports/model.mjs';
import {RACERS} from './roster.mjs';
const textures=new Map(),loader=new T.TextureLoader();
export function athleteModel(parent,id){
 const role=RACERS[id],root=group(parent),body=group(root),color=Number.parseInt(role.color.slice(1),16);
 root.userData.role=role.id;root.userData.portrait=role.image;
 // Real base-set portraits on solid, double-sided standees. This preserves the
 // diorama, camera and movement rig without substituting unrelated animals.
 tube(body,0x875f4b,0,.16,0,.19,.31,.19);
 block(body,color,0,1.03,0,1.35,1.43,.12).castShadow=true;
 block(body,0xffedc6,0,1.03,.064,1.30,1.38,.025);
 block(body,0xffedc6,0,1.03,-.064,1.30,1.38,.025);
 if(!textures.has(role.id)){
  const texture=loader.load(role.image);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=2;textures.set(role.id,texture);
 }
 const material=new T.MeshBasicMaterial({map:textures.get(role.id),toneMapped:false});
 for(const side of [-1,1]){
  const face=new T.Mesh(new T.PlaneGeometry(1.25,1.32),material);
  face.position.set(0,1.03,side*.080);if(side<0)face.rotation.y=Math.PI;
  body.add(face);
 }
 const shadow=ball(parent,0x375954,0,-.02,0,.46,.012,.35);
 return {root,body,shadow,id,legs:[],arms:[]};
}
export function poseAthlete(model,time,motion='idle',progress=0,winner=false){
 const moving=motion!=='idle';
 model.body.position.y=winner?Math.abs(Math.sin(time*5))*.20:moving?Math.abs(Math.sin(time*13))*.08:Math.sin(time*2+model.id)*.015;
 model.body.rotation.x=motion==='lift'?-.17:moving?.10:0;
 model.body.rotation.z=winner?Math.sin(time*5)*.13:moving?Math.sin(time*13)*.045:Math.sin(time*2+model.id)*.012;
}
