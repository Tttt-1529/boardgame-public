import {T,duplicate,loadModels} from './model-pack.mjs';
import {EFFECTS,cueLabel,reducedMotion} from './effect-style.mjs';
import {effectRenderer} from './effect3d.mjs';
const by=i=>document.getElementById(i), stage=by('stage'),caption=by('caption'),choices=by('choices'),slider=by('position'),less=by('lite'),block=by('block');
const path=new URLSearchParams(location.search);let key=Object.hasOwn(EFFECTS,path.get('fx'))?path.get('fx'):'launch';
let phase=Number(path.get('at')??0),base=performance.now(),running=!path.has('at'),guard=path.get('guard')==='1';
if(!Number.isFinite(phase))phase=0;phase=Math.max(0,Math.min(1,phase));
less.checked=reducedMotion();slider.value=Math.round(phase*100);
const map={tiles:[{id:0,x:-3.0,z:.55},{id:1,x:3.0,z:.28},{id:2,x:0,z:-.35}]};
const coords=p=>[p.x,p.z];
const players=[{id:'actor',position:0},{id:'target',position:1}];
const room={players};
let render,world,cam,apply,cast,react,bindTime=0,nowLabel='';
function kit(pack,id,x,z,scale){
 const a=duplicate(pack,id);a.object.position.set(x,.01,z);a.object.scale.setScalar(scale);world.add(a.object);return a;
}
function create(pack){
 render=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});render.setPixelRatio(Math.min(devicePixelRatio||1,1.5));render.toneMapping=T.ACESFilmicToneMapping;render.toneMappingExposure=1.28;render.setClearColor(0x1c2f58);
 render.domElement.dataset.fxStage='true';stage.prepend(render.domElement);
 world=new T.Scene();cam=new T.PerspectiveCamera(33,1,.1,60);cam.position.set(0,9.7,12.1);cam.lookAt(0,.5,0);
 world.add(new T.HemisphereLight(0xffdda8,0x5364bd,2.10));
 for(const [x,y,z,color,k] of [[-5,9,8,0xffcb77,3.68],[6,5,-7,0x83cfff,2.18]]){const l=new T.DirectionalLight(color,k);l.position.set(x,y,z);world.add(l);}
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.48});
 const plinth=new T.Mesh(new T.CylinderGeometry(6.4,6.7,.35,80),mat(0x2f426c));plinth.position.y=-.35;world.add(plinth);
 const platform=new T.Mesh(new T.CylinderGeometry(5.9,6.0,.17,80),mat(0x5361a7));platform.position.y=-.22;world.add(platform);
 for(const t of map.tiles)kit(pack,'tile-plot',t.x,t.z,1.16);
 kit(pack,'landmark-cart',-4.4,-1.55,.73);kit(pack,'landmark-buoy',-5.3,1.15,1.1);kit(pack,'landmark-flowerbed',3.8,-2.01,.88);
 kit(pack,'build-magic',4.3,-1.47,.76);kit(pack,'spirit-sun',-.7,-2.7,1.18);
 const a=kit(pack,'char-courier',-3.19,.41,1.13),b=kit(pack,'char-fox',3.11,.26,1.15);a.object.rotation.y=.19;b.object.rotation.y=-.18;
 const drive=(item,names)=>{const mixer=new T.AnimationMixer(item.object);return Object.fromEntries(names.map(n=>[n,{mixer,a:mixer.clipAction(item.clips.find(c=>c.name===n)).play()}]));};
 cast=drive(a,['Cast']).Cast;react=drive(b,['Flinch']).Flinch;
 apply=effectRenderer(world,pack);requestAnimationFrame(loop);
}
function note(){
 let fx=key,at=phase;if(key==='launch'&&guard&&phase>.58){fx='block';at=(phase-.58)/.42;}
 const info=EFFECTS[fx],self=['remote','shield','trap','reverse','fortune','fog','dice'].includes(fx);
 const cue={id:'demo',key:fx,phase:at,...(fx==='tide'?{variant:'open'}:{}),from:0,tile:self?0:fx==='launch'||fx==='block'||fx==='trap-hit'?1:2,actor:'actor',target:'target',
  ...(fx==='launch'?{variant:guard?'blocked':'hit',amount:guard?0:2400}:{}),...(fx==='remote'||fx==='dice'?{value:5}:{}),...(fx==='reward'?{amount:950}:{})};
 if(fx==='debit')cue.to=0;
 return cue;
}
function loop(ms){
 if(running){phase=Math.min(1,(ms-base)/2100);slider.value=Math.round(phase*100);if(phase>=1)running=false;}
 const w=stage.clientWidth,h=stage.clientHeight;
 if(w&&h&&(render._w!==w||render._h!==h)){render._w=w;render._h=h;render.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();}
 const cue=note(),lite=less.checked;
 apply([cue],room,map,coords,lite);
 if(lite){cast.mixer.setTime(0);react.mixer.setTime(0);}
 else {cast.mixer.setTime(phase*cast.a.getClip().duration*.999);react.mixer.setTime(key==='launch'&&!guard&&phase>.60?(phase-.60)*2.49*react.a.getClip().duration:0);}
 const label=cueLabel(cue);
 if(nowLabel!==label){caption.textContent=EFFECTS[cue.key].icon+' '+label;caption.style.setProperty('--glow',EFFECTS[cue.key].color);nowLabel=label;}
 render.render(world,cam);render.domElement.dataset.fxReady='true';render.domElement.dataset.fx=cue.key;
 requestAnimationFrame(loop);
}
function configure(){
 choices.replaceChildren();
 for(const k of ['remote','build','reverse','shield','launch','trap','fortune','dice','trap-hit','block','debit','reward','supply','ticket','victory','fog','tide','sprout']){
  const b=document.createElement('button');b.textContent=EFFECTS[k].icon+' '+EFFECTS[k].label;b.dataset.previewFx=k;
  b.classList.toggle('selected',k===key);b.onclick=()=>{key=k;base=performance.now();running=true;configure();};choices.append(b);
 }
}
by('replay').onclick=()=>{base=performance.now();running=true;};
block.setAttribute('aria-pressed',String(guard));
block.onclick=()=>{guard=!guard;block.setAttribute('aria-pressed',String(guard));key='launch';base=performance.now();running=true;configure();};
slider.oninput=()=>{running=false;phase=Number(slider.value)/100;};
configure();
try{const p=await loadModels((n,total)=>caption.textContent='已解析 '+n+' / '+total+' 件模型');create(p);}
catch(e){caption.textContent='无法显示 3D：'+e.message+'。请检查网络和浏览器的硬件加速设置，刷新页面重试。';}
