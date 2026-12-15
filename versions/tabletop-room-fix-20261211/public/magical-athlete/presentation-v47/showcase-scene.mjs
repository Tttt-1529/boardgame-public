import * as T from '../../sports/vendor/three.module.min.js';
import {RACERS} from './roster.mjs';
import {athleteModel,poseAthlete} from './figures.mjs';

export function createShowcaseScene(canvas){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
 renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));
 renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.1,20);
 camera.position.set(.95,1.75,5.2);camera.lookAt(0,.81,0);
 const lamp=new T.DirectionalLight(0xffe5bb,2.5);lamp.position.set(-3,4,5);
 const rim=new T.DirectionalLight(0xaeeffe,2);rim.position.set(3,2,-3);
 scene.add(new T.HemisphereLight(0xfff5d1,0x53607b,1.9),lamp,rim);
 const models=new Map();
 let current,w=0,h=0,lastDraw=0;
 return {
  setModel(id){
   if(current?.root.userData.role===id)return;
   if(current){current.root.visible=false;current.shadow.visible=false;}
   if(!models.has(id))models.set(id,athleteModel(scene,RACERS.findIndex(role=>role.id===id)));
   current=models.get(id);current.root.visible=true;current.shadow.visible=false;
   lastDraw=-1;
  },
  draw(elapsed,award){
   if(!current||current.root.userData.modelSource!=='approved-glb')return false;
   const width=canvas.clientWidth,height=canvas.clientHeight;
   if(!width||!height)return false;
   if(w!==width||h!==height){w=width;h=height;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
   if(elapsed-lastDraw<.025)return true;
   lastDraw=elapsed;
   const p=Math.max(0,Math.min(1,(elapsed-.27)/.64));
   current.root.rotation.y=-.56+.62*(1-(1-p)**3);
   poseAthlete(current,elapsed,'idle',0,false);
   if(award){const lift=Math.max(0,1-Math.abs(elapsed-.91)*5);
    current.body.position.y+=lift*.18;current.body.rotation.x=-lift*.17;}
   renderer.render(scene,camera);
   return true;
  },
 };
}
