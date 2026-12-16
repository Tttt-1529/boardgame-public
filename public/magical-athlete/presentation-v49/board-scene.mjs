import * as T from '../../sports/vendor/three.module.min.js';
import {COURSES,RACERS,coordinate,tileAt,arrowHeading} from './scene-config.mjs?v=45';
import {ball,block,tube,hoop,spike,group} from '../../sports/render-primitives.mjs';
import {boardPose} from './board-skills.mjs';
import {boardHeading} from './model-profile.mjs?v=76';
import {createSkillArt} from './skill-art.mjs?v=72';
import {poseTripBody,tripPose} from './motion.mjs?v=76';
import {athleteModel,cloneAthlete,poseAthlete,openMouth,groundContacts,groundFall} from './figures.mjs?v=76';
import {createStickyGel} from './sticky-gel.mjs';
import {duelField,duelDieStates} from './duel-field.mjs';
import {createShowcaseScene} from './showcase-scene.mjs?v=76';
import {yieldFrame} from './asset-loading.mjs';

import {drawTrackMark} from './presentation-icons.mjs?v=76';

const cream=0xffefd3,ink=0x26334b;
const particleColors=[0xffdc83,0xcdf6e0,0xfaac9e,0xcbb3f0];
const themes={
  garden:{sky:0x9ed6d3,ground:0x689e7c,rim:0x397266,soil:0xb78361,road:0xc9a37d,tile:0xffe4b0,water:0x65b9bf,light:0xffe5bc},
  storm:{sky:0x9291b7,ground:0x735978,rim:0x493e63,soil:0xbf706f,road:0xaa7778,tile:0xffd5b2,water:0xe67c58,light:0xffcbac},
};
const kinds={start:0x5bc6ae,finish:0xf9bc56,boost:0x6acdc7,mud:0xf1869b,star:0xffce63,relay:0xbaa3eb};
const normals=[[0,1,0],[0,0,1],[1,0,0],[-1,0,0],[0,0,-1],[0,-1,0]].map(p=>new T.Vector3(...p));
const faces=[[[0,0]],[[-1,1],[1,-1]],[[-1,1],[0,0],[1,-1]],[[-1,-1],[-1,1],[1,-1],[1,1]],[[-1,-1],[-1,1],[0,0],[1,-1],[1,1]],[[-1,-1],[-1,0],[-1,1],[1,-1],[1,0],[1,1]]];

function textPlate(parent,x,y,z,kind,position,arrow,owned,anisotropy){
  const canvas=document.createElement('canvas');
  canvas.width=256;canvas.height=256;
  const c=canvas.getContext('2d');
  c.scale(canvas.width/144,canvas.height/144);
  drawTrackMark(c,kind,72,72,kind==='plain'?104:106,position,arrow,arrowHeading(position,arrow));
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=anisotropy;
  const material=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  const geometry=new T.PlaneGeometry(1.38,1.38);
  const face=new T.Mesh(geometry,material);
  face.rotation.x=-Math.PI/2;face.position.set(x,y,z);parent.add(face);
  owned.push(texture,material,geometry);
}
function tileYaw(index,limit){
  const a=coordinate(Math.max(0,index-1)),b=coordinate(Math.min(limit,index+1));
  return -Math.atan2(b.z-a.z,b.x-a.x);
}
function banner(parent,x,z,side,color){
  const g=group(parent,x,-.45,z);
  tube(g,0x75524f,0,.49,0,.045,1.05,.045);
  ball(g,cream,0,1.05,0,.058,.058,.058);
  const pennant=spike(g,color,side*.15,.8,.015,.15,.30,.038);
  pennant.rotation.z=-side*Math.PI/2;
  return pennant;
}
function goal(parent,i,limit,color){
  const {x,z}=coordinate(i),g=group(parent,x,-.13,z);
  g.rotation.y=tileYaw(i,limit)+Math.PI/2;
  for(const side of [-1,1]){
    tube(g,color,side*1.06,.80,0,.11,1.62,.11);
    tube(g,cream,side*1.06,.095,0,.22,.19,.22);
    ball(g,cream,side*1.06,1.63,0,.16,.15,.16);
  }
  block(g,ink,0,1.5,0,2.2,.26,.18);
  for(let col=0;col<8;col++){
    for(let row=0;row<2;row++)block(g,(col+row)%2?cream:color,(col-3.5)*.258,1.447+row*.101,.101,.253,.098,.025);
  }
}
function tree(parent,x,z,n){
  const g=group(parent,x,-.48,z),h=.66+(n%4)*.18;
  tube(g,0xa47356,0,h*.45,0,.08,h,.08);
  const green=[0x709b61,0x75b985,0x457d69][n%3];
  ball(g,green,0,h,.04,.36,.43,.32).castShadow=true;
  ball(g,green,.22,h+.12,-.07,.32,.35,.28);
  ball(g,0x97ca88,-.19,h+.14,.06,.25,.28,.25);
}
function cliffs(parent,x,z,n){
  const g=group(parent,x,-.46,z),h=.6+(n%5)*.27;
  tube(g,0x95677e,0,h*.28,0,.63,h*.57,.49);
  tube(g,0xb57982,.07,h*.58,0,.51,h*.24,.40);
  tube(g,0xc09195,.04,h*.75,-.055,.38,h*.18,.32);
  for(let k=0;k<3;k++){
    const shard=spike(g,[0xe68ca2,0xa596d7,0xf4b4b1][k],(k-1)*.23,h*.9,0,.12,.56,.15);
    shard.rotation.z=(k-1)*.31;
  }
}
function gardenFeatures(parent,storm,theme,ambientParts){
  ball(parent,storm?0xb57979:0xb8cd91,-1,-.488,.10,8.48,.11,3.26);
  const pond=ball(parent,theme.water,-1,-.433,.10,8.0,.105,3.03);
  for(let i=0;i<18;i++){
    const a=i*Math.PI/9,x=-1+Math.cos(a)*8.10,z=.10+Math.sin(a)*3.02;
    if(Math.abs(x-3.46)<.9)continue;
    const stone=ball(parent,storm?0xc5888a:[0xd1c694,0xadbe91][i%2],x,-.395,z,.28,.13,.18);
    stone.castShadow=true;
  }
  for(const s of [-1,1])for(let i=0;i<14;i++){
    const x=-13.6+i*1.95,z=s*9.19;
    block(parent,storm?0xbf8294:0x93b882,x,-.41,z,1.57,.055,.21);
    if(i%2===0)block(parent,storm?0xd19295:0xe8ca99,x,-.19,z,.18,.48,.19).castShadow=true;
  }

  pond.receiveShadow=true;
  for(let n=0;n<16;n++){
    const x=-8+n*.9,z=Math.sin(n*1.31)*2.15;
    const shine=ball(parent,storm?0xffbd82:0xc6f4e4,x,-.31,z,.36+(n%3)*.16,.008,.055);
    ambientParts.push({item:shine,x,z,rate:.72+n*.05});
  }
  for(let n=0;n<12;n++){
    const x=-12+(n%6)*3.87+(n>=6?1:0),z=(n<6?-1:1)*(7.91+(n%3)*.36);
    if(storm)cliffs(parent,x,z,n);else tree(parent,x,z,n);
  }
  for(let n=0;n<14;n++){
    const x=-10+n*1.63,z=(n%2?1:-1)*3.62;
    const stone=ball(parent,storm?0x937087:0x9ab194,x,-.43,z,.37,.17,.23);
    stone.rotation.y=n*.61;
    if(!storm){
      const flowers=group(parent,x,-.34,z);
      for(let j=0;j<3;j++){
        const h=.17+j*.075;
        tube(flowers,0x457865,j*.16,h*.46,.11,.026,h,.026);
        ball(flowers,[0xffd877,0xffa9a6,cream][(n+j)%3],j*.16,h,.11,.079,.042,.077);
      }
    }
  }
  for(let n=0;n<8;n++)ambientParts.push({item:banner(parent,-11.7+n*3.14,-7.22,1,[0xf4937b,0xf4c971,0x83cbd5][n%3]),flag:true,rate:1.4+n*.16});
  const island=group(parent,-1.9,-.41,-.25);
  ball(island,storm?0x9a706e:0xaed395,0,.048,0,2.07,.24,1.28);
  if(storm){
    cliffs(island,0,0,9);cliffs(island,1.16,.26,7);
    const beacon=group(island,-1.32,.15,.32);
    tube(beacon,0x4a3a52,0,.31,0,.25,.60,.24);
    tube(beacon,0xc38678,0,.66,0,.29,.105,.29);
    ball(beacon,0xffbd70,0,.80,0,.17,.18,.16);
    tube(beacon,0x4a3a52,0,.97,0,.28,.13,.27);
  }else{
    tube(island,0xffe0a6,0,.81,0,.58,1.45,.50).castShadow=true;
    tube(island,0xa56b59,0,.31,0,.60,.13,.53);
    spike(island,0xd87963,0,1.66,0,.83,.70,.77).castShadow=true;
    block(island,0x916454,0,.41,.50,.28,.48,.078);
    ball(island,0xf0c784,.093,.42,.558,.041,.041,.041);
    const rotor=group(island,0,1.21,.58);
    tube(rotor,0xc1875c,0,0,0,.16,.15,.15).rotation.x=Math.PI/2;
    for(let i=0;i<4;i++){
      const blade=group(rotor);blade.rotation.z=i*Math.PI/2;
      block(blade,0xc18856,0,.46,0,.070,.97,.055);
      block(blade,0xf9d293,.13,.55,.023,.27,.61,.036);
      for(let j=0;j<3;j++)block(blade,0xe7b374,.13,.38+j*.17,.052,.27,.022,.019);
    }
    ambientParts.push({item:rotor,mill:true,rate:.76});
    for(const x of [-1.1,1.15])tree(island,x,.10,2);
  }
  for(let i=0;i<9;i++){
    const g=group(parent,-12+i*2.58,-.54,-9.49);
    const hill=ball(g,storm?[0x6d5477,0x805e81][i%2]:[0x84ad7c,0x679b75][i%2],0,0,0,1.36,.59+(i%3)*.36,.48);
    hill.castShadow=true;
  }
  for(let i=0;i<8;i++)block(parent,storm?0xbc7775:0xc99b6c,3.46,-.19,(i-3.5)*.69,1.38,.12,.62).castShadow=true;
}
function makeDice(parent,owned){
  const root=group(parent),shell=group(root);
  const c=0xffefd3,size=1.24;
  block(shell,c,0,0,0,size,size,size).castShadow=true;
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])ball(shell,c,x*.55,y*.55,z*.55,.10,.10,.10);
  faces.forEach((p,i)=>{
    const n=normals[i],face=group(shell,n.x*.628,n.y*.628,n.z*.628);
    face.quaternion.setFromUnitVectors(normals[0],n);
    for(const [x,z] of p)ball(face,i===0?0xd3645e:ink,x*.236,0,z*.236,.092,.025,.092);
  });
  const tones=new Map();
  shell.traverse(node=>{
   if(!node.isMesh)return;
   if(!tones.has(node.material)){
    const material=node.material.clone(),normal=material.color.clone(),dim=new T.Color(normal.getHSL({}).l>.6?0xaeb5bb:0x434b55);
    tones.set(node.material,{material,normal,dim});owned.push(material);
   }
   node.material=tones.get(node.material).material;
  });
  root.userData.shade=dim=>{for(const tone of tones.values())tone.material.color.copy(dim?tone.dim:tone.normal);};
  return root;
}
function rollDie(die,value,p,origin,forward,span,deck){
  diceTarget.setFromUnitVectors(normals[value-1],normals[0]);
  const travel=1-(1-p)**2;
  diceSpin.setFromEuler(diceEuler.set(p*15+.4,p*17+.6,p*12));
  die.quaternion.copy(diceSpin).slerp(diceTarget,Math.max(0,(p-.58)/.42));
  die.position.set(origin.x-forward.x*(1-travel)*span,deck+Math.abs(Math.sin(p*3*Math.PI))*.92*(1-p),origin.z-forward.z*(1-travel)*span);
}
const diceTarget=new T.Quaternion(),diceSpin=new T.Quaternion(),diceEuler=new T.Euler();
const formation=[[0,0],[-.47,.37],[.47,.39],[-.49,-.36],[.5,-.35],[0,-.70]];
function instanceTerrain(map,ambient,owned){
  const animated=new Set(ambient.map(part=>part.item)),groups=new Map();
  map.updateMatrixWorld(true);
  map.traverse(mesh=>{
    if(!mesh.isMesh||mesh.material.transparent)return;
    for(let node=mesh;node!==map;node=node.parent)if(animated.has(node))return;
    const key=[mesh.geometry.id,mesh.material.id,mesh.castShadow,mesh.receiveShadow].join(':');
    const batch=groups.get(key)??[];
    batch.push(mesh);groups.set(key,batch);
  });
  const local=new T.Matrix4(),inverse=map.matrixWorld.clone().invert();
  for(const batch of groups.values()){
    if(batch.length<2)continue;
    const first=batch[0],instances=new T.InstancedMesh(first.geometry,first.material,batch.length);
    instances.castShadow=first.castShadow;instances.receiveShadow=first.receiveShadow;
    for(const [i,mesh] of batch.entries()){
      instances.setMatrixAt(i,local.multiplyMatrices(inverse,mesh.matrixWorld));
      mesh.removeFromParent();
    }
    map.add(instances);owned.push(instances);
  }
}
export function createBoardScene(canvas,{reduced=false}={}){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
  const trackAnisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-17,17,12,-12,.1,140);
  const sky=new T.HemisphereLight(0xfff1d8,0x6476a4,1.67);
  const sun=new T.DirectionalLight(0xffe4c5,2.55);sun.position.set(-9,24,13);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-20,right:20,top:17,bottom:-17,near:.5,far:75});
  sun.shadow.normalBias=.05;sun.shadow.bias=-.001;
  const rim=new T.DirectionalLight(0xd8e8ff,.77);rim.position.set(8,7,-11);
  scene.add(sky,sun,rim);
  const courses=new Map(),models=new Map(),boardSlot=canvas.parentElement;
  let map,themeIndex=-1,dice,duelDice=[],tray,gel,parts=[],particles=[],dust=[],skillArt,clash,owned=[],mode=0,warming=false;
  let lastDraw=-Infinity,primedFigures=-1;
  const nozzle=new T.Vector3(),jetAxis=new T.Vector3(),jetRotation=new T.Quaternion(),mouthAnchor=new T.Vector3();
  const desired=new T.Vector3(),current=new T.Vector3(3,29,25),focus=new T.Vector3(),target=new T.Vector3();
  const fullEye=new T.Vector3(4.7,23,30),fullTarget=new T.Vector3(.7,0,0);
  const tileBounds=new T.Box2(),corner=new T.Vector3();
  camera.position.copy(fullEye);camera.lookAt(fullTarget);camera.updateMatrixWorld();
  for(let tile=0;tile<=COURSES[0].finish;tile++){
    const {x,z}=coordinate(tile);
    for(const dx of [-1.18,1.18])for(const dz of [-1.18,1.18])for(const y of [-.28,.76]){
      corner.set(x+dx,y,z+dz).applyMatrix4(camera.matrixWorldInverse);
      tileBounds.expandByPoint(corner);
    }
  }
  let aspect=1,width=17,fullView={};
  function resize(){
    if(warming||canvas.parentElement!==boardSlot)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    // Keep the oblique track markings sharp without using an unbounded drawing buffer.
    const compact=w<700;
    const pixelBudget=compact?2400000:5400000;
    const targetScale=Math.min(compact?2:2.25,Math.max(compact?1.5:1.8,devicePixelRatio||1));
    const scale=Math.max(1,Math.min(targetScale,Math.sqrt(pixelBudget/(w*h))));
    renderer.setDrawingBufferSize(w,h,scale);
    aspect=w/h;width=Math.max(w<520?18.2:17,9.6*aspect);
    const top=Math.min(.28,(canvas.parentElement.querySelector('.track-label')?.offsetHeight+15||60)/h);
    const bottom=Math.min(.24,(canvas.parentElement.querySelector('.live-note')?.offsetHeight+22||48)/h);
    const halfH=Math.max((tileBounds.max.x-tileBounds.min.x)/(2*aspect*.91),(tileBounds.max.y-tileBounds.min.y)/(2*(1-top-bottom)));
    const cx=(tileBounds.min.x+tileBounds.max.x)/2;
    const cy=(tileBounds.min.y+tileBounds.max.y)/2+(top-bottom)*halfH;
    fullView={left:cx-halfH*aspect,right:cx+halfH*aspect,top:cy+halfH,bottom:cy-halfH};
    lastDraw=-Infinity;
  }
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
  const display=createShowcaseScene(renderer,canvas,boardSlot,resize);

  function build(index){
    if(map)scene.remove(map);
    themeIndex=index;renderer.shadowMap.needsUpdate=true;
    const course=COURSES[index],theme=themes[course.theme],storm=index===1;
    scene.background=new T.Color(theme.sky);sun.color.setHex(theme.light);
    const cached=courses.get(index);
    if(cached){
      ({map,dice,duelDice,tray,gel,parts,particles,dust,skillArt,clash,owned}=cached);
      scene.add(map);
      return;
    }
    map=group(scene);parts=[];owned=[];
    block(map,theme.rim,0,-1.48,0,31.7,.51,20.4);
    block(map,theme.rim,0,-1.18,0,31.7,.11,20.35);
    block(map,theme.soil,0,-1.06,0,31.5,.59,20.2);
    block(map,theme.ground,0,-.634,0,31.5,.32,20.2).receiveShadow=true;
    gardenFeatures(map,storm,theme,parts);
    for(let i=0;i<=course.finish;i++){
      const {x,z}=coordinate(i),kind=tileAt(course,i);
      if(i){
        const a=coordinate(i-1),dX=x-a.x,dZ=z-a.z;
        block(map,theme.road,(x+a.x)/2,-.37,(z+a.z)/2,Math.hypot(dX,dZ),.21,1.04).rotation.y=-Math.atan2(dZ,dX);
      }
      const stand=group(map,x,0,z);stand.rotation.y=tileYaw(i,course.finish);
      block(stand,theme.soil,0,-.29,0,1.56,.27,1.73).castShadow=true;
      block(stand,kinds[kind]??theme.tile,0,-.114,0,1.51,.14,1.68).receiveShadow=true;
      textPlate(map,x,-.038,z,kind,i,course.arrows[i],owned,trackAnisotropy);
      if(kind==='star'){
        const gem=group(map,x+.55,.24,z-.61);
        spike(gem,0xffdf76,0,.11,0,.18,.30,.18);
        spike(gem,0xd99155,0,-.11,0,.18,.27,.18).rotation.z=Math.PI;
        parts.push({item:gem,gem:true,y:.24,rate:1.8});
      }
    }
    goal(map,0,course.finish,0x56bcaa);goal(map,course.finish,course.finish,0xf0ac51);
    instanceTerrain(map,parts,owned);
    dice=makeDice(map,owned);
    tray=group(map);
    block(tray,0x7b674a,0,-.085,0,1.66,.19,3.49);
    block(tray,0x283e40,0,.037,0,1.58,.07,3.37);
    for(const z of [-.85,.85])block(tray,0x416061,0,.08,z,1.35,.019,1.47);
    duelDice=[makeDice(map,owned),makeDice(map,owned)];
    for(const die of duelDice)die.scale.setScalar(.85);
    clash=group(map);
    const glint=new T.Mesh(new T.RingGeometry(.36,.43,28),new T.MeshBasicMaterial({color:0xffe9ad,transparent:true,side:T.DoubleSide,depthWrite:false}));
    clash.add(glint);owned.push(glint.geometry,glint.material);
    for(let i=0;i<9;i++){
      const spark=block(clash,i%3?0xffbe69:0xfff9e0,0,0,0,.056,.27,.07);
      spark.rotation.z=i*Math.PI*2/9;
    }
    clash.visible=false;
    skillArt=createSkillArt(T,map);
    gel=createStickyGel(T,map,groundContacts);
    dust=Array.from({length:18},()=>{
      const strand=ball(map,0xd0c392,0,0,0,.14,.08,.12);
      strand.material=strand.material.clone();owned.push(strand.material);return strand;
    });
    particles=Array.from({length:22},(_,i)=>{
      const part=ball(map,particleColors[i%4],0,0,0,.12,.12,.12);
      part.material=part.material.clone();
      owned.push(part.material);
      return part;
    });
    courses.set(index,{map,dice,duelDice,tray,gel,parts,particles,dust,skillArt,clash,owned});
  }
  function figure(form,tint=null){
    if(!models.has(form)){
      const model=athleteModel(scene,form);
      scene.remove(model.root,model.shadow);
      models.set(form,model);
    }
    const base=models.get(form);
    if(tint===null||!base.rig)return base;
    const key=form+':'+tint;
    if(!models.has(key))models.set(key,cloneAthlete(base,tint));
    return models.get(key);
  }
  function showFigure(model,visible){
    model.root.visible=model.shadow.visible=visible;
    if(visible){
      if(model.root.parent!==scene)scene.add(model.root,model.shadow);
    }else if(model.root.parent===scene)scene.remove(model.root,model.shadow);
  }
  function draw({cup,walks,roll,effect,previewId,casting=[],bite=null,cue=null,routes=[],slimed=[],duel=null},time){
    if(!warming&&(canvas.width<canvas.clientWidth||canvas.height<canvas.clientHeight))resize();
    if(themeIndex!==cup.course){build(cup.course);primedFigures=-1;}
    const visibleModels=cup.racers.map(entry=>figure(entry.modelId??entry.id,entry.tint??null));
    if(visibleModels.some(model=>model.loadFailed))throw Error('赛道选手模型加载失败');
    const readyCount=visibleModels.filter(model=>model.rig).length,complete=readyCount===visibleModels.length;
    if(canvas.dataset.rigs!==String(readyCount))canvas.dataset.rigs=readyCount;
    if(canvas.dataset.rigTotal!==String(visibleModels.length))canvas.dataset.rigTotal=visibleModels.length;
    if(!complete&&(canvas.dataset.renderMode==='3d'||primedFigures===readyCount))return false;
    const motionTime=reduced?0:time;
    const activeMotion=walks.size||cue||roll||effect?.visible;
    const mobile=canvas.clientWidth<650;
    if(time-lastDraw<(activeMotion?(mobile?.032:.021):(mobile?.065:.048)))return;
    lastDraw=time;
    primedFigures=complete?-1:readyCount;
    for(const {item,flag,gem,mill,x,y,z,rate} of parts){
      if(mill)item.rotation.z=motionTime*rate;
      else if(flag)item.rotation.y=Math.sin(motionTime*rate)*.27;
      else if(gem){item.rotation.y=motionTime*rate;item.position.y=y+Math.sin(motionTime*3)*.10;}
      else{item.position.x=x+Math.sin(motionTime*rate)*.46;item.position.z=z;item.scale.x=.37+Math.sin(motionTime*rate)*.17;}
    }
    const active=cup.racers[cup.turn];
    let watching=walks.values().next().value,groupSpan=0;
    if(walks.size>1){
      const walkers=[...walks.values()],xs=walkers.map(w=>w.x),zs=walkers.map(w=>w.z);
      const xMin=Math.min(...xs),xMax=Math.max(...xs),zMin=Math.min(...zs),zMax=Math.max(...zs);
      watching={...watching,x:(xMin+xMax)/2,z:(zMin+zMax)/2};
      groupSpan=Math.hypot(xMax-xMin,zMax-zMin);
    }
    const diceField=duel?duelField(duel.at,COURSES[cup.course].finish):null;
    const subject=bite?coordinate(bite.at):diceField?.center??watching??coordinate(cue?.at??active?.position??0),detail=mode===3&&previewId!=null;
    const full=mode===0;
    let wantedZoom=1;
    if(full){
      desired.copy(fullEye);target.copy(fullTarget);
    }else if(detail||mode===1){
      const subjects=[subject,...walks.values(),...routes.flatMap(route=>[coordinate(route.from),coordinate(route.to)]),...(cue?.impacts??[]).flatMap(impact=>{
        const runner=cup.racers.find(entry=>entry.key===impact.id);
        return runner?[coordinate(runner.position)]:[];
      })];
      const xs=subjects.map(point=>point.x),zs=subjects.map(point=>point.z);
      const xMin=Math.min(...xs),xMax=Math.max(...xs),zMin=Math.min(...zs),zMax=Math.max(...zs);
      const spread=Math.hypot(xMax-xMin,zMax-zMin);
      const point=roll&&!duel?{x:0,z:0}:{x:(xMin+xMax)/2,z:(zMin+zMax)/2};
      desired.set(point.x+3.4,detail?7.4:12.8,point.z+(detail?10:13));
      target.set(point.x,detail?.76:.42,point.z);
      wantedZoom=detail?7.1:Math.min(bite?2.9:2.35,Math.max(1,2.65-Math.max(spread,groupSpan)*.13));
    }else{
      desired.set(mode===2?-6.8:3.7,21.8,27.6);
      target.set(0,-.32,0);
    }
    const smoothing=reduced||full?1:bite?.16:.11;
    current.lerp(desired,smoothing);focus.lerp(target,smoothing);
    Object.assign(camera,full?fullView:{left:-width,right:width,top:width/aspect,bottom:-width/aspect});
    camera.zoom+=(wantedZoom-camera.zoom)*smoothing;camera.updateProjectionMatrix();
    camera.position.copy(current);camera.lookAt(focus);
    const audience=Math.atan2(camera.position.x-focus.x,camera.position.z-focus.z);
    canvas.dataset.camera=['full','follow','reverse','model'][mode];
    const visible=new Set(),stacks=new Map(),figuresByRunner=new Map();
    const countBySpace=new Map();
    for(const entry of cup.racers)if(!walks.has(entry.id))countBySpace.set(entry.position,(countBySpace.get(entry.position)??0)+1);
    for(const [index,entry] of cup.racers.entries()){
      const id=entry.id;
      const model=visibleModels[index];
      if(!model.rig)continue;
      visible.add(model);
      const walk=walks.get(id),here=walk??coordinate(entry.position);
      figuresByRunner.set(entry.key,model);
      const count=stacks.get(entry.position)??0;
      if(!walk)stacks.set(entry.position,count+1);
      const [dx,dz]=walk?[walk.offsetX,walk.offsetZ]:formation[count]??formation[0];
      const role=RACERS[entry.modelId??id].id;
      const crowded=!walk&&countBySpace.get(entry.position)>1;
      const scale=model.fit*(detail?1:crowded&&role!=='hugebaby'&&role!=='legs'?.81:1);
      model.root.position.set(here.x+dx,walk?.height??0,here.z+dz);
      const spell=casting.find(e=>e.id===entry.key),ignition=spell?.label==='火箭推进';
      let travel=walk?.style!=='warp'?walk?.yaw:null;
      if(walk?.style==='bump'&&walk.retreat)travel+=Math.PI;
      if(ignition&&travel==null){
        const edge=Math.min(entry.position,COURSES[cup.course].finish-1);
        const a=coordinate(edge),b=coordinate(edge+1);
        travel=Math.atan2(b.x-a.x,b.z-a.z);
      }
      const targetHeading=detail?model.profile.heading+model.profile.portrait-.40+Math.sin(motionTime*.44)*.58:boardHeading(model.profile,audience,travel);
      const last=model.heading??targetHeading,difference=Math.atan2(Math.sin(targetHeading-last),Math.cos(targetHeading-last));
      model.heading=last+difference*(detail?.24:travel==null?.28:.48);
      model.root.rotation.y=model.heading;
      model.root.scale.setScalar(scale*(walk?.scale??1));
      model.shadow.position.set(here.x+dx,-.039,here.z+dz);
      model.shadow.rotation.z=-model.heading;
      model.shadow.scale.set(1.08*scale,.8*scale,1);
      model.shadow.material.opacity=model.hover?.56:1;
      const action=ignition?Math.min(1,spell.progress*1.6):spell?Math.sin(Math.PI*spell.progress):0;
      poseAthlete(model,motionTime,ignition?'ignition':walk?.style??'idle',walk?.progress??0,entry.finished,walk,Math.max(action,walk?.contact??0),spell?.label==='炼金转化'?spell.progress:null);
      if(walk?.contact){model.body.rotation.x-=.25*walk.contact;model.body.position.y+=.18*walk.contact;}
      if(role==='banana'&&!walk&&model.rig){
        const ready=entry.moved||entry.position>0;
        if(ready){model.rig.container.scale.y*=.52;model.rig.container.rotation.x+=.68;}
      }
      const impact=cue?.id===entry.key||cue?.tripTargets?.includes(entry.key)?cue:null;
      const fall=walk?null:tripPose(entry.tripped,impact);
      poseTripBody(model.body,fall);
      if(fall&&model.fold){
        model.body.rotation.z=model.fold.axis===1?fall.lean*model.fold.sign:0;
        if(model.fold.axis===0)model.body.rotation.x=fall.lean*model.fold.sign;
      }
      if(spell){
       const pose=boardPose(spell.ability??spell.role,spell.progress);
       model.body.position.y+=pose.lift*.25;
       model.body.rotation.x+=pose.tilt*.56;
       model.body.rotation.z+=pose.roll*.53;
      }
      if(entry.key!==bite?.id)openMouth(model,0);
      if(fall){
        groundFall(model,fall,-.044);
        model.shadow.scale.x*=1+Math.abs(fall.lean)*.36;
        model.shadow.material.opacity=1-fall.hop;
      }
    }
    canvas.dataset.effect=cue?.kind==='skill'?cue.ability??cue.role:cue?.kind??'';
    canvas.dataset.slimed=slimed.join(' ');
    canvas.dataset.trail=[...walks.values()].find(walk=>walk.trail)?.trail??'';
    canvas.dataset.boardSkill=bite?'swallow':(casting[0]?.ability??casting[0]?.role??'');
    delete canvas.dataset.jawMoved;
    let hiddenShadow;
    if(bite){
      const jaw=figuresByRunner.get(bite.id),victim=figuresByRunner.get(bite.target);
      if(jaw&&victim){
        const p=bite.progress,dx=victim.root.position.x-jaw.root.position.x,dz=victim.root.position.z-jaw.root.position.z;
        jaw.root.rotation.y=Math.atan2(dx,dz);
        const open=Math.min(1,p/.30)*Math.min(1,Math.max(0,(.86-p)/.28));
        openMouth(jaw,open);
        if(jaw.rig?.mouthParts.length&&open>.2)canvas.dataset.jawMoved='true';
        jaw.body.rotation.x=-.23*open+.21*Math.max(0,1-Math.abs(p-.72)*10);
        jaw.root.scale.multiplyScalar(1+.18*open);
        const pull=Math.min(1,Math.max(0,(p-.26)/.51));
        const lip=jaw.rig?.mouthParts[0];
        if(lip)lip.localToWorld(mouthAnchor.set(0,.13,.30));
        else {mouthAnchor.copy(jaw.root.position);mouthAnchor.y+=.7;}
        victim.root.position.lerp(mouthAnchor,pull*pull);
        victim.root.position.y+=Math.sin(pull*Math.PI)*.39;
        victim.body.rotation.z=-pull*.85;
        victim.root.scale.multiplyScalar(Math.max(.001,1-pull*pull));
        if(pull>=.78)hiddenShadow=victim.shadow;
      }
    }
    for(const m of models.values()){
      showFigure(m,visible.has(m));
      if(m.shadow===hiddenShadow)m.shadow.visible=false;
    }
    const onBoard=id=>figuresByRunner.get(id)?.root.position??null;
    const winner=cue?.duel&&figuresByRunner.get(cue.duel.winner);
    const loser=cue?.duel&&figuresByRunner.get(cue.duel.loser);
    clash.visible=!!(winner&&loser);
    if(clash.visible){
      const t=cue.progress,a=winner.root.position,b=loser.root.position;
      const facing=Math.atan2(b.x-a.x,b.z-a.z),thrust=Math.sin(Math.PI*Math.min(t/.58,1))**2;
      winner.root.rotation.y=facing;loser.root.rotation.y=facing+Math.PI;
      winner.body.rotation.x+=.24*thrust;
      loser.body.rotation.z-=.42*Math.sin(Math.PI*Math.max(0,(t-.25)/.75));
      winner.body.position.z+=.52*thrust;
      loser.body.position.z-=.28*Math.sin(Math.PI*Math.max(0,(t-.35)/.65));
      clash.position.set((a.x+b.x)/2,.92,(a.z+b.z)/2);clash.rotation.y=facing;
      const burst=Math.max(0,1-Math.abs(t-.45)*3.5);
      clash.scale.setScalar(.25+burst*1.45);
      clash.children[0].material.opacity=burst*.83;
      for(let i=1;i<clash.children.length;i++){
       const spark=clash.children[i],angle=i*Math.PI*2/9;
       spark.visible=burst>.05;
       spark.position.set(Math.cos(angle)*(.28+(t-.35)*.48),Math.sin(angle)*(.28+(t-.35)*.48),0);
      }
    }
    canvas.dataset.duel=clash.visible?'impact':duel?'roll':'';
    canvas.dataset.rigs=[...figuresByRunner.values()].filter(m=>m.rig).length;
    canvas.dataset.slide=[...walks.values()].some(w=>w.style==='slide')?'active':'';
    const cuePoint=cue&&(onBoard(cue.id)??(Number.isFinite(cue.at)?{...coordinate(cue.at),y:0}:null));
    let heading=0;
    if(cuePoint&&Number.isFinite(cue.at)){
      const before=coordinate(Math.min(cue.at,29)),after=coordinate(Math.min(cue.at+1,30));
      heading=Math.atan2(after.x-before.x,after.z-before.z);
    }
    const markers=routes.flatMap((route,index)=>{
      const swap=route.kind==='warp',color=swap?(index%2?0xffba71:0x72e4ee):route.style==='rocket'?0xffa44d:route.sticky?0x9af46d:route.style==='kick'?0xff9971:0xd8b6ff;
      const points=[{...coordinate(route.from),major:true,color},{...coordinate(route.to),major:true,color}];
      if(swap){
        const walk=walks.get(RACERS.findIndex(role=>role.id===route.id));
        return [walk?.progress>=.5?points[1]:points[0]];
      }
      for(let i=Math.min(route.from,route.to)+1;i<Math.max(route.from,route.to);i++)points.push({...coordinate(i),color});
      return points;
    });
    const flying=cup.racers.flatMap(entry=>{
        const walk=walks.get(entry.id),model=figuresByRunner.get(entry.key);
        const ignition=cue?.id===entry.key&&cue?.label==='火箭推进'&&cue.progress>.46;
        if(!model||!ignition&&!['blimp','rocket'].includes(walk?.trail))return [];
        const point=model.root.position,rocket=(ignition||walk?.trail==='rocket')&&model.rig?.rocket;
        const power=ignition?.20+.8*(cue.progress-.46)/.54:walk?.trail==='rocket'?Math.min(1,.55+walk.progress*3,Math.max(0,(.96-walk.progress)*5)):1;
        if(power<.035)return [];
        if(rocket){
          rocket.localToWorld(nozzle.set(0,-1.02,0));
          rocket.getWorldQuaternion(jetRotation);
          jetAxis.set(0,-1,0).applyQuaternion(jetRotation);
        }
        return [{x:rocket?nozzle.x:point.x,y:rocket?nozzle.y:point.y,z:rocket?nozzle.z:point.z,
          axis:rocket?jetAxis.clone():null,trail:ignition?'rocket':walk.trail,yaw:walk?.yaw??model.heading,wind:walk?.wind,power}];
    });
    canvas.dataset.jet=flying.some(point=>point.axis)?'active':'';
    canvas.dataset.path=routes.map(route=>route.from+'→'+route.to).join(' ');
    skillArt.draw({cue:cue?{...cue,heading}:null,point:cuePoint,
      targets:[...new Set((cue?.impacts??[]).map(hit=>hit.id))].map(onBoard).filter(Boolean),
      flying,markers,trails:[...walks.values()].filter(walk=>walk.style==='kick')},time);
    const sticky=cup.racers.filter(entry=>slimed.includes(entry.key)&&figuresByRunner.has(entry.key))
      .map(entry=>({key:entry.key,model:figuresByRunner.get(entry.key),walk:walks.get(entry.id)}));
    canvas.dataset.gelAnchors=sticky.length*2;
    canvas.dataset.gelStrands=gel.draw(sticky,cue,motionTime);
    const drags=[...walks.values()].filter(w=>w.style==='slide');
    dust.forEach((drop,i)=>{
      const drag=drags[Math.floor(i/3)],part=i%3;
      drop.visible=Boolean(drag);
      if(!drag)return;
      const along=.11+part*.14,across=(part%2?1:-1)*(.16+part*.019);
      drop.position.set(drag.x-Math.sin(drag.yaw)*along+Math.cos(drag.yaw)*across,.019,
        drag.z-Math.cos(drag.yaw)*along-Math.sin(drag.yaw)*across);
      drop.scale.set(.75,.21,1.2);
    });
    const burst=effect?.visible?effect:null;
    const at=burst?coordinate(burst.at):null;
    const tile=at?tileAt(COURSES[cup.course],burst.at):'plain';
    particles.forEach((part,i)=>{
      part.visible=!!at;
      if(!at)return;
      part.material.color.setHex(particleColors[i%4]);
      const p=burst.age,warp=burst.kind==='warp',finish=!warp&&tile==='finish';
      const angle=i*2.399+p*(warp?5:1),radius=warp?.65+p*.48:.20+p*(finish?1.68:1.16);
      part.visible=warp||finish||burst.push||burst.kind==='skill'||tile!=='plain'||i<10;
      part.position.set(at.x+Math.cos(angle)*radius,.08+(warp?p*(.8+i%4*.22):Math.sin(p*Math.PI)*(finish?1.65+i%4*.31:.47+i%4*.13)),at.z+Math.sin(angle)*radius);
      part.scale.setScalar((warp?.09:.11)*(1-p*.71));
    });
    dice.visible=!!roll&&!roll.duel;
    if(dice.visible){
      const p=Math.max(0,Math.min(1,roll.still?1:(performance.now()-roll.start)/roll.duration));
      rollDie(dice,roll.value,p,{x:1.45,z:.65},{x:1,z:0},4.35,.62);
    }
    const states=duelDieStates(duel,roll);
    tray.visible=states.some(state=>state.shown);
    if(tray.visible){
      tray.position.set(diceField.center.x,0,diceField.center.z);
      tray.rotation.y=diceField.yaw;
    }
    duelDice.forEach((die,i)=>{
      const state=states[i];die.visible=!!state?.shown;
      if(!die.visible)return;
      die.userData.shade(state.lost);
      if(state.rolling){
        const p=Math.max(0,Math.min(1,roll.still?1:(performance.now()-roll.start)/roll.duration));
        rollDie(die,roll.value,p,diceField.slots[i],i?diceField.inward:diceField.forward,1.4,.631);
      }else rollDie(die,state.value,1,diceField.slots[i],diceField.forward,0,.631);
    });
    canvas.dataset.boardDice=states.map(s=>s.rolling&&!s.value?'rolling':s.value??'').join('|');
    canvas.dataset.grayDice=states.findIndex(s=>s.lost);
    renderer.render(scene,camera);
    if(complete)canvas.dataset.renderMode='3d';
    return complete;
  }
  function completeDraw(){
    const gl=renderer.getContext();
    gl.finish();
    if(gl.isContextLost())throw Error('图形连接中断');
  }
  async function warm(report,signal,{courses,roles}){
    async function ready(label){
      completeDraw();
      signal.throwIfAborted();
      report(label);
      await yieldFrame();
    }
    display.unmount();
    warming=true;
    renderer.setPixelRatio(1);
    renderer.setSize(320,240,false);
    const boardMode=mode;mode=0;
    const priorVisible=[...models.values()].filter(m=>m.root.visible);
    for(const model of priorVisible)showFigure(model,false);
    const state=course=>({cup:{course,racers:[],turn:0},walks:new Map()});
    const oldRenderMode=canvas.dataset.renderMode;
    try{
      for(const index of courses){
        const course=COURSES[index];
        const picture=state(index);
        const label=index?'狂野赛道':'温和赛道';
        lastDraw=-Infinity;
        draw({...picture,roll:{still:true,value:6}},1);
        await ready(label);
        lastDraw=-Infinity;
        draw({...picture,duel:{at:7,values:[6,3],challenger:'a',opponent:'b',loser:'b'},
          effect:{visible:true,at:course.finish,age:.4,kind:'warp'}},1.1);
        const point={...coordinate(7),y:0};
        const render=()=>renderer.render(scene,camera);
        const sticky=Array.from({length:6},(_,i)=>{
          const root=new T.Object3D();
          root.position.set(point.x+i*.35,.35,point.z);
          return {key:i,model:{root,fit:1},walk:{sticky:true}};
        });
        const slime={ability:'gunk',progress:.45};
        gel.draw(sticky,slime,1.1);
        for(const {model} of sticky)model.root.position.x+=.18;
        gel.draw(sticky,slime,1.2);
        clash.position.set(point.x,1,point.z);
        clash.visible=true;
        dust.forEach((drop,i)=>{drop.position.set(point.x+i*.10,.04,point.z);drop.visible=true;});
        skillArt.warm(point,render);
        gel.draw([],null,0);
        await ready(label+'特效');
      }
      map.visible=false;
      const point=coordinate(7);
      for(const index of roles){
        const role=RACERS[index];
        signal.throwIfAborted();
        const model=figure(index);
        if(!await model.ready)throw Error(role.name+'的模型加载失败');
        display.warm(model);
        model.root.position.set(point.x,0,point.z);
        model.root.scale.setScalar(model.fit);
        showFigure(model,true);
        model.shadow.position.set(point.x,.01,point.z);
        renderer.render(scene,camera);
        showFigure(model,false);
        await ready(role.name);
      }
    }finally{
      if(map)map.visible=true;
      mode=boardMode;warming=false;lastDraw=-Infinity;
      if(!oldRenderMode)delete canvas.dataset.renderMode;
      else canvas.dataset.renderMode=oldRenderMode;
      resize();
    }
  }
  return {draw,warm,flip(){mode=mode===3?0:(mode+1)%3;return ['全图','跟随','反向'][mode];},showcase(){mode=3;},clearShowcase(){if(mode!==3)return false;mode=0;return true;},
    showRole(art,id,elapsed,award,time,tint){
      const form=RACERS.findIndex(role=>role.id===id);
      if(!models.get(form)?.rig)return 'unavailable';
      const model=figure(form,tint?RACERS.findIndex(role=>role.id===tint):null);
      if(!model?.rig)return 'unavailable';
      display.mount(art);
      return display.draw(model,elapsed,award,time);
    },
    clearRole:display.unmount,
    dispose(){
      display.unmount();observer.disconnect();
      const assets=new Set();
      for(const model of models.values()){
        model.root.traverse(part=>{if(part.isMesh){assets.add(part.geometry);if(Array.isArray(part.material))part.material.forEach(m=>assets.add(m));else assets.add(part.material);}});
        model.shadow.material.dispose();
      }
      for(const asset of assets)asset.dispose();
      for(const entry of courses.values()){entry.skillArt.dispose();entry.gel.dispose();for(const asset of entry.owned)asset.dispose();}
      renderer.dispose();
    }};
}
