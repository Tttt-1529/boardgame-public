import {PLAYERS} from './catalog.mjs';
import {loadModels,loadAngelModels,duplicate,T} from './model-pack.mjs';
const $=id=>document.getElementById(id), $status=$('status'), $view=$('view'), $retry=$('retry'), $catalog=$('catalog'), $current=$('current'),$clips=$('clips');
const angel=new URLSearchParams(location.search).get('pack')==='angel',modelDir=angel?'angel-cast':'models';
const cats={character:'可玩人物',spirit:'神仙',map:'地图构件',prop:'道具实体'};
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const casts=['char-courier','char-fox','char-pilot','char-garden'];
let renderer,world,camera,group,mixer,models,chosen,clipSet=[],clock=0,angle=.50,high=.39,distance=4.7,drag=null;
function init(){
 renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});
 renderer.setClearColor(0xc1dbc4);renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.8));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.20;
 $view.append(renderer.domElement);
 world=new T.Scene();camera=new T.PerspectiveCamera(36,1,.05,45);
 const hemi=new T.HemisphereLight(0xffedca,0x7a8d88,2.46),sun=new T.DirectionalLight(0xffe1a6,3.25),fill=new T.DirectionalLight(0xaddbff,1.3);
 sun.position.set(-4,5,5);fill.position.set(4,3,-4);world.add(hemi,sun,fill);
 const base=new T.Mesh(new T.CylinderGeometry(1.3,1.4,.18,72),new T.MeshStandardMaterial({color:0xffe7b8,roughness:.76}));
 base.position.y=-.11;world.add(base);
 const e=renderer.domElement;
 e.addEventListener('pointerdown',p=>{e.setPointerCapture(p.pointerId);drag=[p.clientX,p.clientY];});
 e.addEventListener('pointerup',()=>drag=null);e.addEventListener('pointercancel',()=>drag=null);
 e.addEventListener('pointermove',p=>{if(drag){angle-=(p.clientX-drag[0])*.010;high=Math.min(1.24,Math.max(.09,high+(p.clientY-drag[1])*.008));drag=[p.clientX,p.clientY];}});
 e.addEventListener('wheel',p=>{p.preventDefault();distance=Math.min(9,Math.max(2.4,distance+p.deltaY*.003));},{passive:false});
 requestAnimationFrame(frame);
}
function frame(ms){
 if(!renderer)return;
 const w=$view.clientWidth,h=$view.clientHeight;if(w&&h&&(renderer._w!==w||renderer._h!==h)){renderer._w=w;renderer._h=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 camera.position.set(Math.sin(angle)*Math.cos(high)*distance,(Math.sin(high)*distance)+.72,Math.cos(angle)*Math.cos(high)*distance);camera.lookAt(0,.72,0);
 if(mixer&&clock)mixer.update(Math.min(.050,(ms-clock)/1000));clock=ms;
 renderer.render(world,camera);requestAnimationFrame(frame);
}
function choose(id){
 chosen=id;const {object,clips,spec}=duplicate(models,id);
 if(group){mixer?.stopAllAction();world.remove(group);}
 group=new T.Group();const box=new T.Box3().setFromObject(object),size=box.getSize(new T.Vector3()),mid=box.getCenter(new T.Vector3());
 object.position.set(-mid.x,-box.min.y,-mid.z);group.add(object);
 group.scale.setScalar(1.85/Math.max(size.x,size.y,size.z));world.add(group);
 mixer=new T.AnimationMixer(object);clipSet=clips;
 const actor=PLAYERS[casts.indexOf(id)];
 $current.innerHTML='<p class="name">'+esc(spec.label)+'</p><p class="spec">'+esc(spec.id)+'<br>'+spec.triangles.toLocaleString()+' 三角面 · '+Math.ceil(spec.bytes/1024)+' KB · '+spec.nodes+' 节点<br>Y 轴向上 · 地面中心锚点</p>'+
 (actor?'<p class="spec">'+esc(actor.gender)+' · '+esc(actor.home)+' · '+esc(actor.style)+'</p>':'')+
 '<div class="chips" aria-label="观察角度"><button data-angle="0">正面</button><button data-angle="1.57">侧面</button><button data-angle="3.14">背面</button></div><p><a href="./'+modelDir+'/'+esc(spec.url)+'" download>下载本件 GLB</a></p>';
 $clips.innerHTML=clips.length?'<button type="button" data-clip="">静态</button>'+clips.map(c=>'<button type="button" data-clip="'+esc(c.name)+'">'+esc(c.name)+'</button>').join(''):'<span class="tag">地图静态模块</span>';
 for(const b of $catalog.querySelectorAll('button'))b.classList.toggle('selected',b.dataset.model===chosen);
 const idle=clips.find(c=>c.name==='Idle'||c.name==='Hover')??clips[0];if(idle&&!matchMedia('(prefers-reduced-motion: reduce)').matches)mixer.clipAction(idle).play();
}
$current.onclick=e=>{const a=e.target.closest('[data-angle]')?.dataset.angle;if(a!==undefined){angle=Number(a);high=.23;}};
$catalog.onclick=e=>{const id=e.target.closest('[data-model]')?.dataset.model;if(id)choose(id);};
$clips.onclick=e=>{const clip=e.target.closest('[data-clip]')?.dataset.clip;if(clip===undefined||!mixer)return;mixer.stopAllAction();const a=clipSet.find(c=>c.name===clip);if(a)mixer.clipAction(a).play();for(const b of $clips.querySelectorAll('button'))b.classList.toggle('selected',b.dataset.clip===clip);};
async function start(){
 $retry.hidden=true;
 try{
  models=angel?await loadAngelModels():await loadModels((n,total)=>$status.textContent='已读取 '+n+' / '+total);
  if(!models)throw Error('天使岛角色模型未加载。请检查网络后点击“重试加载”。');
  const rows=Object.entries(cats).map(([id,name])=>'<strong>'+name+'</strong><div class="chips">'+models.manifest.models.filter(m=>m.category===id).map(m=>'<button data-model="'+esc(m.id)+'">'+esc(m.label)+'</button>').join('')+'</div>').filter((_,i)=>!angel||i===0);
  $catalog.innerHTML=rows.join('');
  try{renderer??=null;if(!renderer)init();const requested=new URLSearchParams(location.search).get('model');choose(models.models.has(requested)?requested:models.manifest.models[0].id);$status.textContent='全部 '+models.manifest.models.length+' 件已加载';}
  catch{renderer=undefined;$status.textContent='此浏览器缺少 WebGL；仍可选择模型名称下载原件。';$catalog.onclick=e=>{const row=models.models.get(e.target.closest('[data-model]')?.dataset.model)?.spec;if(row)$current.innerHTML='<p class="name">'+esc(row.label)+'</p><p><a download href="./'+modelDir+'/'+esc(row.url)+'">下载 GLB</a></p>';};}
 }catch(e){$status.textContent=e.message;$retry.hidden=false;}
}
$retry.onclick=start;start();
