import {createAngelStudioControls} from './angel-studio-controls.mjs';
import {T} from './model-pack.mjs';
import {ANGEL_NEW_SPIRITS,createAngelSpiritForm} from './angel-spirit-forms.mjs';

const by=s=>document.querySelector(s),modelBox=by('[data-stage]'),slider=by('[data-timeline]'),pct=by('[data-progress]'),play=by('[data-play]');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const text={
 wealth:'财神的铜囊跟手抬起，铜帽两侧和宽袍形成圆轮廓。',
 poor:'穷神的补帆外衣与旧袖袋形成瘦高轮廓，手腕转向自己的袋子。',
};
const views={front:[0,.34],near:[.30,.68],quarter:[-.77,.76]};
let role='wealth',view='near',progress=.35,frame=0,ticking=false,model,render,scene,camera,resize;
const lighting=()=>{
 scene=new T.Scene();
 camera=new T.OrthographicCamera(-1.58,1.58,1.58,-1.58,.05,50);
 const ambient=new T.HemisphereLight(0xe4f3f0,0xbaa48d,2.18),warm=new T.DirectionalLight(0xffe3bc,2.2),rim=new T.DirectionalLight(0x9fd2dc,1.33);
 warm.position.set(-3,4,7);rim.position.set(4,4,-5);scene.add(ambient,warm,rim);
 function ring(radius,depth,height,col){
  const g=new T.CylinderGeometry(radius*.99,radius,depth,44),m=new T.MeshStandardMaterial({color:col,roughness:.70,metalness:.15});
  const a=new T.Mesh(g,m);a.position.y=height;scene.add(a);
 }
 ring(.83,.102,-.053,0x446a73);ring(.855,.045,.012,0xad8d57);ring(.811,.063,.058,0xd4bd9c);
 const d=new T.Mesh(new T.CircleGeometry(.73,48),new T.MeshStandardMaterial({color:0x839f99,roughness:.85}));
 d.rotation.x=-Math.PI*.5;d.position.y=.10;scene.add(d);
};
function stop(){
 ticking=false;cancelAnimationFrame(frame);frame=0;play.textContent=progress>0&&progress<1?'播放动作':'从头播放';
}
function project(){
 if(!camera||!render)return;
 const w=modelBox.clientWidth||400,h=modelBox.clientHeight||270,[yaw,dy]=views[view],r=4.2;
 camera.position.set(Math.sin(yaw)*r,.69+dy,Math.cos(yaw)*r);camera.lookAt(0,.68,0);
 const ratio=w/h,span=ratio<1?.94:1.02;
 camera.top=span;camera.bottom=-span;camera.left=-span*ratio;camera.right=span*ratio;camera.updateProjectionMatrix();
 render.setSize(w,h,false);
}
function seek(n){
 progress=Math.max(0,Math.min(1,n));slider.value=String(Math.round(progress*1000));
 pct.value=Math.round(progress*100)+'%';slider.setAttribute('aria-valuetext',pct.value);
 const stage=progress<.26?'准备动作':progress<.74?'抬手展示':'收势';
 by('[data-phase]').textContent=stage+' · 展台定格不触发真实得失。';
 modelBox.dataset.pose=String(Math.round(progress*1000));modelBox.dataset.beat=stage;
 if(model&&render){
  // Same local, time-derived hand and eye pose as the game's actual cameo.
  model.tick(progress*1.2,{beat:progress});
  render.render(scene,camera);
 }
}
function choose(k){
 if(!Object.hasOwn(ANGEL_NEW_SPIRITS,k))return;
 stop();role=k;modelBox.dataset.form=k;by('[data-title]').textContent=ANGEL_NEW_SPIRITS[k].name;by('[data-desc]').textContent=text[k];
 document.querySelectorAll('button[data-form]').forEach(e=>{
  if(e.tagName==='BUTTON')e.setAttribute('aria-pressed',String(e.dataset.form===k));
 });
 if(scene){model?.dispose();model=createAngelSpiritForm(T,k);model.root.position.y=.16;scene.add(model.root);}
 seek(progress);
}
function start(){
 if(ticking){stop();return;}
 if(!render||reduce.matches)return;
 const from=progress>=1?0:progress,at=performance.now();
 ticking=true;play.textContent='暂停';
 const run=()=>{if(!ticking)return;seek(from+(performance.now()-at)/1320);if(progress<1)frame=requestAnimationFrame(run);else stop();};
 frame=requestAnimationFrame(run);
}
function updateReduced(){play.disabled=!render||reduce.matches;if(reduce.matches)stop();}
try{
 render=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 render.outputColorSpace=T.SRGBColorSpace;render.toneMapping=T.ACESFilmicToneMapping;render.toneMappingExposure=1.22;
 render.setClearColor(0,0);render.setPixelRatio(Math.min(1.75,window.devicePixelRatio||1));modelBox.append(render.domElement);
 render.domElement.setAttribute('aria-label','天使岛神仙三维模型');
 render.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();stop();render=null;modelBox.querySelector('[data-unavailable]').hidden=false;updateReduced();},{once:true});
 lighting();project();
 resize=new ResizeObserver(()=>{project();seek(progress);});resize.observe(modelBox);
}catch(_){render=null;modelBox.querySelector('[data-unavailable]').hidden=false;}
choose(role);updateReduced();
document.querySelectorAll('button[data-form]').forEach(b=>b.addEventListener('click',()=>choose(b.dataset.form)));
document.querySelectorAll('button[data-view]').forEach(b=>b.addEventListener('click',()=>{
 view=b.dataset.view;
 document.querySelectorAll('button[data-view]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
 modelBox.dataset.view=view;project();seek(progress);
}));
play.addEventListener('click',start);
slider.addEventListener('input',()=>{stop();seek(slider.valueAsNumber/1000);});
reduce.addEventListener('change',updateReduced);
const stagePad=createAngelStudioControls(document.querySelector('main'),{active:()=>!document.hidden,back:stop,play:start});
let padFrame=0;
function pollStage(time){stagePad.poll(navigator.getGamepads?.()??[],time);padFrame=requestAnimationFrame(pollStage);}
padFrame=requestAnimationFrame(pollStage);
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();stagePad.clear();}});
window.addEventListener('pagehide',e=>{stop();cancelAnimationFrame(padFrame);stagePad.clear();if(!e.persisted){resize?.disconnect();model?.dispose();scene?.traverse(x=>{x.geometry?.dispose();x.material?.dispose?.();});render?.dispose();}});
window.addEventListener('pageshow',e=>{if(e.persisted)padFrame=requestAnimationFrame(pollStage);});
