import {bindAngelBrush} from './angel-brush.mjs';
import {bindCourierStand} from './angel-courier-stand.mjs';
import {studioStride,strideMs} from './angel-stride-studio.mjs';
import {bindAngelPerformance} from './angel-performance.mjs';
import {angelCastBodyScale,angelStudioSeat} from './angel-cast-fit.mjs';
import {applyAngelSeatCostume} from './angel-seat-costume.mjs';
import {createAngelStudioControls} from './angel-studio-controls.mjs';
import {bindAngelAliasCardActing,composeAngelAliasCardFace,sampleAngelAliasCardActing} from './angel-alias-card-acting.mjs';
import {buildExpressiveRig,expressiveFace} from './angel-expressive-rig.mjs';
import {ANGEL_COSTUME_CAST,applyAngelAliasCostume} from './angel-alias-costume.mjs';
// Optional viewer on a short-lived scene. Never edits a live model, game
// result or clock; all four signature poses use the gameplay choreography.
import {T,duplicate} from './model-pack.mjs';
import {applyAngelCharacterLook} from './angel-character-look.mjs';
import {bindAngelParasolGrip} from './angel-parasol-grip.mjs';
import {bindAngelVictoryFinish,sampleAngelSignaturePose,ANGEL_VICTORY_MS} from './angel-victory-finish.mjs';
import {makeStudioStage,studioCamera} from './angel-studio-stage.mjs';

const variants=[
 {id:'char-courier',name:'岚舟',tag:'潮汐信使',finish:'投递致礼',color:0x3e6170,glow:'#39758a'},
 {id:'char-fox',name:'绒团',tag:'赤尾向导',finish:'鞠躬展尾',color:0x794b53,glow:'#995f55'},
 {id:'char-pilot',name:'阿墨',tag:'轨舵技师',finish:'双臂确认',color:0x3b496a,glow:'#585e96'},
 {id:'char-garden',name:'蒲公英',tag:'花伞园艺师',finish:'倾伞致意',color:0x58664f,glow:'#467864'},
 ...ANGEL_COSTUME_CAST
];
const actions=[['Idle','待机'],['Cast','施放'],['Flinch','受击'],['Celebrate','庆祝'],['Signature','招牌动作'],['Step','走格']];
const angles=[['front','正面',0],['quarter','斜前方',.58],['side','侧面',Math.PI*.50],['back','背面',Math.PI]];
function button(text,name,value){
 const b=document.createElement('button');b.type='button';b.textContent=text;b.dataset[name]=String(value);return b;
}
export function makeAngelCastStudio(assets,{reduced=false,quality='standard',enableFinish=true,seat=null}={}){
 if(!assets?.angel?.models?.size)throw new Error('增强角色资源未加载');
 const dialog=document.createElement('dialog');dialog.className='angel-cast-studio';dialog.setAttribute('aria-labelledby','angel-studio-title');
 dialog.innerHTML=`
 <header><h2 id="angel-studio-title">角色近看</h2><span class="angel-studio-kicker">天使岛</span></header>
 <div class="angel-studio-cast" role="group" aria-label="选择角色"></div>
 <div class="angel-studio-stage">
  <svg class="angel-studio-chart" viewBox="0 0 660 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
   <g stroke="currentColor" fill="none">
    <circle cx="330" cy="177" r="154" opacity=".32"/><circle cx="330" cy="177" r="163" stroke-dasharray="1 9" stroke-width="4" opacity=".43"/>
    <path d="M-10 235 Q75 217 145 239 T330 234 T532 231 T681 228 M-10 243 Q75 225 145 247 T330 242 T532 239 T681 236" opacity=".17"/>
    <path d="M95 110h24m-12-12v24m415 41h32m-16-16v32m-412 20h12m-6-6v12m295-107h12m-6-6v12" opacity=".5"/>
   </g>
  </svg>
 </div>
 <div class="angel-studio-caption"><b></b><span></span></div>
 <div class="angel-studio-actions" role="group" aria-label="动作及视角"></div>
 <div class="angel-studio-transport"><input type="range" min="0" max="1000" step="1" value="0" aria-label="查看动作进度"><span></span></div>
 <p class="angel-studio-hint"></p>`;
 const get=s=>dialog.querySelector(s),caster=get('.angel-studio-cast'),act=get('.angel-studio-actions'),stage=get('.angel-studio-stage');
 caster.dataset.dense=String(variants.length>8);
 const exit=button('关闭','closeStudio',1),play=button('播放','studioPlay',1),seatToggle=button('对局席位色','studioSeatToggle',1);
 seatToggle.hidden=true;
 let useSeat=true;
 const transport=get('.angel-studio-transport'),slider=transport.querySelector('input'),clock=transport.querySelector('span');
 transport.prepend(play);play.hidden=reduced;
 get('.angel-studio-hint').textContent=(reduced?'轻量模式，拖动查看静帧。':'拖动进度条可定格查看。')+'对局计时照常。手柄用方向键选择，A 确认，B 关闭。';
 get('header').append(seatToggle,exit);
 variants.forEach((x,i)=>{const b=button(x.name,'castRole',i);b.disabled=!assets.angel.models.has(x.id);caster.append(b);});
 const visualActions=document.createElement('div'),cameraActions=document.createElement('div');
 actions.forEach(([id,text])=>visualActions.append(button(text,'castAction',id)));
 angles.forEach(([id,text])=>cameraActions.append(button(text,'castAngle',id)));
 act.append(cameraActions,visualActions);
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.07;
 renderer.setClearColor(0,0);stage.append(renderer.domElement);
 const data=renderer.domElement.dataset;
 data.studioModel='true';renderer.domElement.setAttribute('aria-label','原创角色三维预览');
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,2,-2,.1,40);
 const hemi=new T.HemisphereLight(0xd6edf2,0x8f7265,2.24),key=new T.DirectionalLight(0xffe2c1,2.10),rim=new T.DirectionalLight(0x9cddfb,1.60);
 key.position.set(-4,5,6);rim.position.set(4,4,-6);scene.add(hemi,key,rim);
 const dock=makeStudioStage(T,scene);
 let current,angle='quarter',aspect=1.6,fr=0,disposed=false,observer,progress=0,playing=false;
 function draw(){
  if(disposed||!current)return;
  studioCamera(camera,current.role.id,angles.find(x=>x[0]===angle)[2],aspect);
  renderer.render(scene,camera);
 }
 function geometry(){
  const w=stage.clientWidth||360,h=stage.clientHeight||230;
  renderer.setPixelRatio(Math.min(quality==='speed'?1:1.75,window.devicePixelRatio||1));renderer.setSize(w,h,false);
  aspect=w/h;
 }
 function stop(){
  cancelAnimationFrame(fr);fr=0;playing=false;data.studioPlaying='false';
  play.textContent=progress>=1?'重播':progress>0?'继续':'播放';
 }
 function restore(){
  current?.stand?.restore();current?.contacts?.restore();current?.brush?.apply(null);
  if(current){current.root.position.y=0;current.body.position.y=0;current.body.rotation.set(0,0,0);current.body.scale.setScalar(1);}
  current?.parasol?.restore();current?.signature?.restore();current?.cardActing?.restore();
 }
 function reset(){
  stop();restore();
  if(!current)return;
  current.brush?.dispose();current.contacts?.dispose();current.parasol?.dispose();current.mixer.stopAllAction();current.mixer.uncacheRoot(current.root);
  current.disposeSeat?.();current.alias?.dispose?.();current.look?.dispose?.();current.body.removeFromParent();current=null;
 }
 function seek(t){
  if(!current||!Number.isFinite(t))return;
  progress=Math.max(0,Math.min(1,t));
  restore();
  const {root,mixer,clip,name,span,role,signature,parasol,expressive,cardActing}=current;
  const special=name==='Signature';
  const walk=name==='Step'?studioStride(current.avatar,progress,quality):null;
  const sample=walk?Math.min(.99999,walk.pos.stridePhase)*clip.duration:special?progress*span%clip.duration:Math.min(.99999,progress)*clip.duration;
  mixer.setTime(sample);
  if(walk){
   const {body,stance,motion}=walk;
   const s=stance?.bound?0:body.squash*(stance?.38:1);
   current.body.position.y=stance?.rootLift??walk.pos.hop;
   current.body.rotation.set(body.pitch,0,body.roll);
   current.body.scale.set(1+s*.42,1-s,1+s*.42);
   current.contacts?.apply(stance,{floorY:0,rootX:0,rootZ:0,pathYaw:0,bodyYaw:0,scale:1});
   current.brush?.apply(motion);
  }else current.stand?.place();
  data.studioBrush=current.brush?.name??'';
  data.studioGait=walk?.pos.move??'';
  const cast=name==='Cast'&&cardActing?sampleAngelAliasCardActing(role.avatar,progress,{reduced,quality}):null;
  if(expressive)expressive.apply(composeAngelAliasCardFace(expressiveFace(walk?{avatar:current.avatar,pos:walk.pos}:{}),cast));
  data.studioCardActing=cast&&cardActing.apply(cast)?cast.gesture:'';
  const gesture=special?sampleAngelSignaturePose(role.id,progress):null;
  data.studioSignature=gesture&&signature.apply(gesture)?gesture.gesture:'';
  data.parasolGrip=parasol?.apply()?'held':'';
  data.studioLift=dock.pose(root).toFixed(4);
  data.studioProgress=slider.value=String(Math.round(progress*1000));
  clock.textContent=Math.round(progress*100)+'%';
  slider.setAttribute('aria-valuetext',clock.textContent);
  draw();
 }
 function start(){
  if(!current||reduced||disposed)return;
  stop();if(progress>=1)seek(0);
  const at=performance.now(),origin=progress,duration=current.span*1000;
  playing=true;data.studioPlaying='true';play.textContent='暂停';
  function run(){
   if(!playing||disposed||!current)return;
   seek(origin+(performance.now()-at)/duration);
   if(progress<1)fr=requestAnimationFrame(run);else stop();
  }
  fr=requestAnimationFrame(run);
 }
 function chooseAction(name,auto=true,position=null){
  if(!current)return;
  const {mixer,clips,role,signature}=current,special=name==='Signature';
  const clip=clips.find(c=>c.name===(special?'Idle':name));
  if(!clip||special&&!signature)return;
  stop();restore();mixer.stopAllAction();
  const a=mixer.clipAction(clip);a.reset().setLoop(T.LoopOnce,1);a.clampWhenFinished=true;a.play();
  current.clip=clip;current.name=name;current.span=name==='Step'?strideMs(current.avatar)/1000:special?ANGEL_VICTORY_MS/1000:clip.duration;
  data.studioAction=name;
  get('.angel-studio-caption span').textContent=name==='Step'?(current.brush?.title??'走格')+' · 5 格':special?role.finish:actions.find(x=>x[0]===name)[1];
  for(const b of visualActions.children)b.setAttribute('aria-pressed',String(b.dataset.castAction===name));
  seek(position??(reduced&&name!=='Idle'?.46:0));stop();
  if(auto&&!reduced)start();
 }
 function setAngle(value){
  if(!angles.some(x=>x[0]===value))return;angle=value;data.studioAngle=angle;
  for(const b of cameraActions.children)b.setAttribute('aria-pressed',String(b.dataset.castAngle===angle));
  draw();
 }
 function displayRole(i){
  const role=variants[i];if(disposed||!role||!assets.angel.models.has(role.id))return;
  const old=current?.name??'Idle',at=progress;
  reset();
  const {object,clips}=duplicate(assets.angel,role.id);
  const avatar=role.avatar??i,fit=angelCastBodyScale(avatar),mark=angelStudioSeat(seat,avatar);
  object.scale.set(...fit);
  const kind=['char-courier','char-fox','char-pilot','char-garden'].indexOf(role.id);
  const disposeSeat=mark&&useSeat?applyAngelSeatCostume(T,object,{avatar:kind,color:mark.color,seatIndex:mark.index}):null;
  seatToggle.hidden=!mark;seatToggle.setAttribute('aria-pressed',String(!!disposeSeat));
  seatToggle.textContent=disposeSeat?'已显示 · '+(mark.index+1)+'号席色':'看对局席位色';
  if(disposeSeat)seatToggle.style.setProperty('--studio-seat',mark.color);else seatToggle.style.removeProperty('--studio-seat');
  data.studioSeatColor=disposeSeat?mark.color:'';
  data.studioScale=fit.join(',');
  const look=enableFinish?applyAngelCharacterLook(T,object,role.id,quality,avatar):null;
  const alias=role.avatar===undefined?null:applyAngelAliasCostume(T,object,role.avatar,{quality});
  const signature=bindAngelVictoryFinish(object,role.id),cardActing=alias?bindAngelAliasCardActing(object,role.avatar):null;
  const expressive=buildExpressiveRig(T,object);
  const body=new T.Group();body.add(object);scene.add(body);
  const contacts=bindAngelPerformance(T,object,role.id),brush=bindAngelBrush(T,object,avatar,{quality});
  current={root:object,body,avatar,brush,contacts,stand:bindCourierStand(object,avatar),role,poseIndex:i,look,alias,disposeSeat,mixer:new T.AnimationMixer(object),clips,signature,cardActing,expressive,parasol:bindAngelParasolGrip(T,object,role.id,{quality})};
  data.studioContacts=String(dock.bind(object,role.color));
  stage.style.setProperty('--studio-glow',role.glow);
  get('.angel-studio-caption b').textContent=role.name+' · '+role.tag;
  data.studioRole=role.id;data.studioAvatar=String(role.avatar??i);data.studioAlias=alias?.style??'';data.studioFace=look?.face??'';data.studioFinish=String(look?.finished??0);
  for(const b of caster.children)b.setAttribute('aria-pressed',String(+b.dataset.castRole===i));
  for(const b of visualActions.children)b.disabled=b.dataset.castAction==='Signature'?!signature:!clips.some(c=>c.name===b.dataset.castAction);
  const previous=Array.from(visualActions.children).find(b=>b.dataset.castAction===old&&!b.disabled);
  chooseAction(previous?old:'Idle',false,previous?at:0);
 }
 const controls=createAngelStudioControls(dialog,{active:()=>dialog.open&&!disposed,back:()=>dialog.close(),play:()=>{if(playing)stop();else start();}});
 const api={dialog,displayRole,pollPad:controls.poll,dispose(){
  if(disposed)return;disposed=true;controls.clear();reset();observer?.disconnect();dock.dispose();
  renderer.dispose();renderer.forceContextLoss();dialog.remove();
 }};
 slider.addEventListener('input',()=>{stop();seek(slider.valueAsNumber/1000);stop();});
 dialog.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b===exit)dialog.close();
  else if(b===seatToggle&&current){useSeat=!useSeat;displayRole(current.poseIndex);seatToggle.focus();}
  else if(b===play)playing?stop():start();
  else if(b.dataset.castRole!==undefined)displayRole(+b.dataset.castRole);
  else if(b.dataset.castAction)chooseAction(b.dataset.castAction);
  else if(b.dataset.castAngle)setAngle(b.dataset.castAngle);
 });
 dialog.addEventListener('close',()=>api.dispose());
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();dialog.close();},{once:true});
 document.body.append(dialog);dialog.showModal();
 observer=new ResizeObserver(()=>{if(!disposed){geometry();draw();}});observer.observe(stage);
 try{
  geometry();setAngle(angle);
  const initial=variants.findIndex((x,i)=>angelStudioSeat(seat,x.avatar??i)&&assets.angel.models.has(x.id));
  displayRole(initial>=0?initial:variants.findIndex(x=>assets.angel.models.has(x.id)));
  if(!current)throw new Error('角色资源不完整');exit.focus();
 }catch(err){api.dispose();throw err;}
 return api;
}
