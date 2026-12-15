import * as T from '../../sports/vendor/three.module.min.js';
import {poseAthlete} from './figures.mjs?v=76';

export function createShowcaseScene(renderer,canvas,boardSlot,restoreBoard){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.1,20);
 camera.position.set(.95,1.75,5.2);camera.lookAt(0,.81,0);
 const lamp=new T.DirectionalLight(0xffe5bb,2.5);lamp.position.set(-3,4,5);
 const rim=new T.DirectionalLight(0xaeeffe,2);rim.position.set(3,2,-3);
 scene.add(new T.HemisphereLight(0xfff5d1,0x53607b,1.9),lamp,rim);
 let lastDraw=-Infinity,w=0,h=0;
 function render(model,elapsed,award){
  const {root}=model,parent=root.parent;
  const visible=root.visible;
  scene.add(root);root.visible=true;
  const p=Math.min(1,elapsed/.51);
  const angle=model.rig.id==='centaur'?-.18+.39*(1-(1-p)**3):-.46+.92*(1-(1-p)**3);
  root.position.set(0,0,0);root.rotation.y=model.profile.heading+model.profile.portrait+angle;
  root.scale.setScalar(model.fit);
  poseAthlete(model,elapsed,'idle',0,false);
  if(award){const lift=Math.max(0,1-Math.abs(elapsed-.31)*5);
   model.body.position.y+=lift*.18;model.body.rotation.x=-lift*.17;}
  renderer.setClearColor(0,0);
  renderer.render(scene,camera);
  if(parent)parent.add(root);else root.removeFromParent();
  root.visible=visible;
 }
 return {
  warm(model){
   camera.aspect=4/3;camera.updateProjectionMatrix();
   render(model,.25,false);
  },
  mount(art){
   if(canvas.parentElement===art)return;
   art.prepend(canvas);
   w=h=0;lastDraw=-Infinity;
  },
  draw(model,elapsed,award,time){
   if(!model?.rig)return 'unavailable';
   const width=canvas.clientWidth,height=canvas.clientHeight;
   if(!width||!height)return 'loading';
   if(w!==width||h!==height){
    w=width;h=height;renderer.setPixelRatio(Math.min(Math.max(1.4,devicePixelRatio||1),2));
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
   }
   if(time-lastDraw>=25){lastDraw=time;render(model,elapsed,award);}
   return 'ready';
  },
  unmount(){
   if(canvas.parentElement===boardSlot)return;
   boardSlot.prepend(canvas);
   restoreBoard();
  },
 };
}
