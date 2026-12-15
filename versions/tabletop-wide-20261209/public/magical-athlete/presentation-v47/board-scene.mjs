import * as T from '../../sports/vendor/three.module.min.js';
import {COURSES,RACERS,coordinate,tileAt,arrowHeading} from './scene-config.mjs?v=45';
import {ball,block,tube,hoop,spike,group} from '../../sports/model.mjs';
import {athleteModel,poseAthlete} from './figures.mjs';

import {drawTrackMark} from './presentation-icons.mjs?v=45';

const cream=0xffefd3,ink=0x26334b;
const themes={
  garden:{sky:0x9ed6d3,ground:0x689e7c,rim:0x397266,soil:0xb78361,road:0xc9a37d,tile:0xffe4b0,water:0x65b9bf,light:0xffe5bc},
  storm:{sky:0x9291b7,ground:0x735978,rim:0x493e63,soil:0xbf706f,road:0xaa7778,tile:0xffd5b2,water:0xe67c58,light:0xffcbac},
};
const kinds={start:0x5bc6ae,finish:0xf9bc56,boost:0x6acdc7,mud:0xf1869b,star:0xffce63,relay:0xbaa3eb};
const normals=[[0,1,0],[0,0,1],[1,0,0],[-1,0,0],[0,0,-1],[0,-1,0]].map(p=>new T.Vector3(...p));
const faces=[[[0,0]],[[-1,1],[1,-1]],[[-1,1],[0,0],[1,-1]],[[-1,-1],[-1,1],[1,-1],[1,1]],[[-1,-1],[-1,1],[0,0],[1,-1],[1,1]],[[-1,-1],[-1,0],[-1,1],[1,-1],[1,0],[1,1]]];

function textPlate(parent,x,y,z,kind,position,arrow,owned){
  const canvas=document.createElement('canvas');
  canvas.width=144;canvas.height=144;
  const c=canvas.getContext('2d');
  drawTrackMark(c,kind,72,72,kind==='plain'?104:106,position,arrow,arrowHeading(position,arrow));
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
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
function makeDice(parent){
  const root=group(parent),shell=group(root);
  const c=0xffefd3,size=1.24;
  block(shell,c,0,0,0,size,size,size).castShadow=true;
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])ball(shell,c,x*.55,y*.55,z*.55,.10,.10,.10);
  faces.forEach((p,i)=>{
    const n=normals[i],face=group(shell,n.x*.628,n.y*.628,n.z*.628);
    face.quaternion.setFromUnitVectors(normals[0],n);
    for(const [x,z] of p)ball(face,i===0?0xd3645e:ink,x*.236,0,z*.236,.092,.025,.092);
  });
  return root;
}
const diceTarget=new T.Quaternion(),diceSpin=new T.Quaternion(),diceEuler=new T.Euler();
const formation=[[0,0],[-.47,.37],[.47,.39],[-.49,-.36],[.5,-.35],[0,-.70]];
export function createBoardScene(canvas,{reduced=false}={}){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.07;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-17,17,12,-12,.1,140);
  const sky=new T.HemisphereLight(0xfff1d8,0x8996b0,2.3);
  const sun=new T.DirectionalLight(0xffe4c5,2.55);sun.position.set(-9,24,13);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-20,right:20,top:17,bottom:-17,near:.5,far:75});
  sun.shadow.normalBias=.05;sun.shadow.bias=-.001;
  scene.add(sky,sun);
  let map,themeIndex=-1,dice,markers=new Map(),models=new Map(),parts=[],particles=[],slime=[],owned=[],mode=0;
  let lastDraw=-Infinity;
  const desired=new T.Vector3(),current=new T.Vector3(3,29,25),focus=new T.Vector3(),target=new T.Vector3();
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    renderer.setSize(w,h,false);
    const aspect=w/h,width=Math.max(w<520?18.2:17,9.6*aspect);
    Object.assign(camera,{left:-width,right:width,top:width/aspect,bottom:-width/aspect});
    camera.updateProjectionMatrix();lastDraw=-Infinity;
  }
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize();

  function build(index){
    if(map)scene.remove(map);
    for(const asset of owned)asset.dispose();
    themeIndex=index;map=group(scene);
    models=new Map();markers=new Map();parts=[];owned=[];
    const course=COURSES[index],theme=themes[course.theme],storm=index===1;
    scene.background=new T.Color(theme.sky);sun.color.setHex(theme.light);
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
      textPlate(map,x,-.038,z,kind,i,course.arrows[i],owned);
      if(kind==='star'){
        const gem=group(map,x+.55,.24,z-.61);
        spike(gem,0xffdf76,0,.11,0,.18,.30,.18);
        spike(gem,0xd99155,0,-.11,0,.18,.27,.18).rotation.z=Math.PI;
        parts.push({item:gem,gem:true,y:.24,rate:1.8});
      }
    }
    goal(map,0,course.finish,0x56bcaa);goal(map,course.finish,course.finish,0xf0ac51);
    dice=makeDice(map);
    slime=Array.from({length:8},(_,i)=>ball(map,i%2?0x80aa60:0xb4cf71,0,0,0,.14,.08,.12));
    particles=Array.from({length:22},(_,i)=>ball(map,[0xffdc83,0xcdf6e0,0xfaac9e,0xcbb3f0][i%4],0,0,0,.12,.12,.12));
  }
  function figure(id,original,form){
    if(models.has(id))return models.get(id);
    const model=athleteModel(map,form),color=Number.parseInt(RACERS[original].color.slice(1),16);
    tube(model.root,ink,0,.006,0,.47,.11,.45);
    tube(model.root,color,0,.069,0,.42,.051,.40);
    const ring=hoop(map,0xfff0ad,0,.02,0,.54,.54,.54);ring.rotation.x=Math.PI/2;
    markers.set(id,ring);models.set(id,model);
    return model;
  }
  function draw({cup,walks,roll,effect,previewId},time){
    if(themeIndex!==cup.course)build(cup.course);
    const motionTime=reduced?0:time;
    if(time-lastDraw<(canvas.clientWidth<650?.032:.021))return;
    lastDraw=time;
    for(const {item,flag,gem,mill,x,y,z,rate} of parts){
      if(mill)item.rotation.z=motionTime*rate;
      else if(flag)item.rotation.y=Math.sin(motionTime*rate)*.27;
      else if(gem){item.rotation.y=motionTime*rate;item.position.y=y+Math.sin(motionTime*3)*.10;}
      else{item.position.x=x+Math.sin(motionTime*rate)*.46;item.position.z=z;item.scale.x=.37+Math.sin(motionTime*rate)*.17;}
    }
    const active=cup.racers[cup.turn],watching=walks.values().next().value;
    const subject=watching??coordinate(active?.position??0),detail=mode===3&&previewId!=null;
    let wantedZoom=1;
    if(detail||mode===1){
      const point=roll?{x:0,z:0}:subject;
      desired.set(point.x+3.4,detail?7.4:12.8,point.z+(detail?10:13));
      target.set(point.x,detail?.76:.42,point.z);
      wantedZoom=detail?7.1:2.35;
    }else{
      desired.set(mode===2?-6.8:3.7,21.8,27.6);
      target.set(0,-.32,0);
    }
    const smoothing=reduced?1:.17;
    current.lerp(desired,smoothing);focus.lerp(target,smoothing);
    camera.zoom+=(wantedZoom-camera.zoom)*smoothing;camera.updateProjectionMatrix();
    camera.position.copy(current);camera.lookAt(focus);
    const visible=new Set(),stacks=new Map();
    const countBySpace=new Map();
    for(const entry of cup.racers)if(!walks.has(entry.id))countBySpace.set(entry.position,(countBySpace.get(entry.position)??0)+1);
    for(const entry of cup.racers){
      const id=entry.id;
      const key=id+':'+(entry.modelId??id);
      visible.add(key);
      const model=figure(key,id,entry.modelId??id),walk=walks.get(id),here=walk??coordinate(entry.position);
      const count=stacks.get(entry.position)??0;
      if(!walk)stacks.set(entry.position,count+1);
      const [dx,dz]=walk?[walk.offsetX,walk.offsetZ]:formation[count]??formation[0];
      const scale=detail?1:!walk&&countBySpace.get(entry.position)>1?.66:.91;
      model.root.position.set(here.x+dx,walk?.height??0,here.z+dz);
      model.root.rotation.y=walk?.yaw??(detail?Math.sin(motionTime*.44)*.49+.11:.26);
      model.root.scale.setScalar(scale*(walk?.scale??1));
      model.shadow.position.set(here.x+dx,-.025,here.z+dz);
      poseAthlete(model,motionTime,walk?.style==='warp'?'lift':walk?.style??'idle',walk?.progress??0,cup.over&&cup.order[0]===id&&!reduced);
      if(walk?.style==='walk')model.body.rotation.x=.15;
      if(walk?.style==='recoil')model.body.rotation.z=.11*Math.sin(Math.PI*walk.progress);
      if(entry.tripped&&!walk){
        const settle=entry.tripProgress??1,lean=1-(1-settle)**2;
        model.body.rotation.z=-1.24*lean;
        model.body.position.y=.33*lean+.11*Math.sin(Math.PI*settle);
      }
      if(RACERS[entry.modelId??id].id==='blimp')model.body.position.y+=.13+Math.sin(motionTime*3)*.065;
      const ring=markers.get(key);
      ring.position.set(here.x+dx,-.024,here.z+dz);
      ring.scale.setScalar(scale*(1+(reduced?0:Math.sin(motionTime*5)*.12)));
      ring.visible=!cup.over&&active?.id===id;
    }
    for(const [id,m] of models){
      m.root.visible=visible.has(id);m.shadow.visible=m.root.visible;
      if(!m.root.visible)markers.get(id).visible=false;
    }
    const drag=[...walks.values()].find(w=>w.style==='sticky');
    slime.forEach((drop,i)=>{
      drop.visible=Boolean(drag);
      if(!drag)return;
      const along=.12+i*.075,across=Math.sin(i*3.3)*.26;
      drop.position.set(drag.x-Math.sin(drag.yaw)*along+Math.cos(drag.yaw)*across,.02,
        drag.z-Math.cos(drag.yaw)*along-Math.sin(drag.yaw)*across);
      drop.scale.setScalar(.10+.065*Math.sin((drag.progress+i)*6)**2);
    });
    const at=effect?.visible?coordinate(effect.at):null;
    const tile=at?tileAt(COURSES[cup.course],effect.at):'plain';
    particles.forEach((part,i)=>{
      part.visible=!!at;
      if(!at)return;
      const p=effect.age,warp=effect.kind==='warp',finish=!warp&&tile==='finish';
      const angle=i*2.399+p*(warp?5:1),radius=warp?.65+p*.48:.20+p*(finish?1.68:1.16);
      part.visible=warp||finish||effect.push||tile!=='plain'||i<10;
      part.position.set(at.x+Math.cos(angle)*radius,.08+(warp?p*(.8+i%4*.22):Math.sin(p*Math.PI)*(finish?1.65+i%4*.31:.47+i%4*.13)),at.z+Math.sin(angle)*radius);
      part.scale.setScalar((warp?.09:.11)*(1-p*.71));
    });
    dice.visible=!!roll;
    if(roll){
      const p=Math.max(0,Math.min(1,roll.still?1:(performance.now()-roll.start)/roll.duration));
      diceTarget.setFromUnitVectors(normals[roll.value-1],normals[0]);
      diceSpin.setFromEuler(diceEuler.set(p*15+.4,p*17+.6,p*12));
      dice.quaternion.copy(diceSpin).slerp(diceTarget,Math.max(0,(p-.58)/.42));
      dice.position.set(-2.9+(1-(1-p)**2)*4.35,.62+Math.abs(Math.sin(p*3*Math.PI))*1.23*(1-p),.65);
    }
    canvas.dataset.renderMode='3d';
    renderer.render(scene,camera);
  }
  return {draw,flip(){mode=mode===3?0:(mode+1)%3;return ['全图','跟随','反向'][mode];},showcase(){mode=3;},clearShowcase(){if(mode!==3)return false;mode=0;return true;},
    dispose(){observer.disconnect();for(const asset of owned)asset.dispose();renderer.dispose();}};
}
