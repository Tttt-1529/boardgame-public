import * as T from '../sports/vendor/three.module.min.js';
import {COURSES,RACERS,coordinate,tileAt} from './scene-config.mjs';
import {ball,block,tube,hoop,spike,group} from '../sports/model.mjs';
import {athleteModel,poseAthlete} from './figures.mjs';

const cream=0xffebca,ink=0x26344b;
const PALETTES={
  meadow:{sky:0x9ad9db,lawn:0x7dbb7f,edge:0x2b786d,plain:0xffe8b9,dirt:0x996e55},
  canyon:{sky:0xebb4ad,lawn:0xe29a86,edge:0xaf536b,plain:0xffe5ca,dirt:0x8b5269},
  harbor:{sky:0x8dcfe4,lawn:0x9ac5a9,edge:0x427598,plain:0xdaece3,dirt:0x376183},
};
const FACECOLORS={start:0x4bb5a8,finish:0xffbd55,boost:0x67cbd2,mud:0xcf83a5,star:0xffce66,relay:0x9db2f2};
const SIGNS={start:'起点',finish:'终点',boost:'↑',mud:'−',star:'★',relay:'绊倒'};
const dotPatterns=[
  [[0,0]],[[-1,1],[1,-1]],[[-1,1],[0,0],[1,-1]],
  [[-1,-1],[-1,1],[1,-1],[1,1]],[[-1,-1],[-1,1],[0,0],[1,-1],[1,1]],
  [[-1,-1],[-1,0],[-1,1],[1,-1],[1,0],[1,1]],
];
const faceNormals=[
  new T.Vector3(0,1,0),new T.Vector3(0,0,1),new T.Vector3(1,0,0),
  new T.Vector3(-1,0,0),new T.Vector3(0,0,-1),new T.Vector3(0,-1,0),
];
function badge(parent,text,x,y,z,fg='#354258'){
  const canvas=document.createElement('canvas');canvas.width=192;canvas.height=96;
  const c=canvas.getContext('2d');
  c.fillStyle=fg;c.font='900 49px Microsoft YaHei, system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(text,96,48);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const plane=new T.Mesh(new T.PlaneGeometry(1.82,.92),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  plane.rotation.x=-Math.PI/2;plane.position.set(x,y,z);parent.add(plane);
}
function timberTree(parent,x,z,tint=0x66a77c){
  const tree=group(parent,x,0,z);
  tube(tree,0x9f6e51,0,.45,0,.12,.94,.12);
  ball(tree,tint,0,1.06,0,.53,.58,.49);
  ball(tree,tint,-.24,1.38,.12,.32,.33,.32);
  return tree;
}
function windmill(parent,x,z){
  const house=group(parent,x,.075,z);
  tube(house,cream,0,1,0,.83,2,.83);
  spike(house,0xd47165,0,2.32,0,1.13,.92,1.13);
  block(house,ink,0,.52,.800,.43,.75,.05);
  const rotor=group(house,0,1.61,.88);ball(rotor,0xba795f,0,0,0,.19,.19,.13);
  for(let i=0;i<4;i++){
    const wing=group(rotor);wing.rotation.z=i*Math.PI/2;
    block(wing,0xaf7152,0,.61,0,.10,1.34,.1);
    block(wing,0xffdd93,.22,.83,.026,.37,.82,.08);
    for(let j=0;j<3;j++)block(wing,0xf4ae79,.22,.54+j*.28,.08,.37,.045,.03);
  }
  return rotor;
}
function crystal(parent,x,z,i){
  const rock=group(parent,x,0,z);
  const tones=[0xb967a1,0x9b79c8,0xefacbc];
  for(let j=0;j<4;j++){
    const h=.53+(j+i)%3*.32;
    const gem=spike(rock,tones[(i+j)%3],(j%2-.5)*.65,h/2,(Math.floor(j/2)-.5)*.53,.24,h,.23);
    gem.rotation.z=(j%2-.5)*.49;
  }
}
function lighthouse(parent,x,z){
  const tower=group(parent,x,0,z);
  for(let i=0;i<6;i++)tube(tower,i%2?cream:0xd76e63,0,.25+i*.38,0,.58-i*.027,.38,.58-i*.027);
  tube(tower,ink,0,2.47,0,.66,.13,.66);
  tube(tower,0xffd98b,0,2.73,0,.37,.48,.37);
  spike(tower,0x3d6783,0,3.18,0,.61,.57,.61);
  const lantern=group(tower,0,2.74);
  for(let side=0;side<4;side++){
    const post=group(lantern);post.rotation.y=side*Math.PI/2;
    block(post,ink,.37,0,0,.045,.47,.045);
  }
  const beam=new T.PointLight(0xffdc84,13,9,2);
  beam.position.set(.58,.06,0);lantern.add(beam);
  return lantern;
}
function makeDice(parent){
  const root=group(parent), shell=group(root);
  block(shell,0xfff0c9,0,0,0,1.44,1.44,1.44).castShadow=true;
  for(const side of [-1,1])for(const b of [-1,1])for(const a of [-1,1])
    ball(shell,0xfff0c9,a*.647,b*.647,side*.647,.114,.114,.114);
  for(const [index,pattern] of dotPatterns.entries()){
    const normal=faceNormals[index],face=group(shell,normal.x*.729,normal.y*.729,normal.z*.729);
    face.quaternion.setFromUnitVectors(faceNormals[0],normal);
    for(const [x,z] of pattern)ball(face,index===0?0xe2765f:ink,x*.265,0,z*.265,.106,.019,.106);
  }
  root.visible=false;
  return root;
}
export function createBoardScene(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.65));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.16;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-17,17,12,-12,.1,150);
  const ambient=new T.HemisphereLight(0xfaf2da,0x889bb4,2.15);
  const sun=new T.DirectionalLight(0xffe4c1,2.8);
  sun.position.set(-10,25,12);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-19,right:19,top:17,bottom:-17,near:.5,far:72});
  sun.shadow.bias=-.001;sun.shadow.normalBias=.035;
  scene.add(ambient,sun);
  let courseIndex=-1,map,dice,beacon,models=[],rotating=[],effects=[],markers=[],traps=[];
  let mode=0;
  const desired=new T.Vector3(),current=new T.Vector3(4,26,27),focus=new T.Vector3(0,-.45,0),target=new T.Vector3();
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    renderer.setSize(w,h,false);
    const aspect=w/h,width=Math.max(16.7,9.15*aspect);
    Object.assign(camera,{left:-width,right:width,top:width/aspect,bottom:-width/aspect});camera.updateProjectionMatrix();
  }
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize();

  function createCourse(index){
    if(map){
      scene.remove(map);
      map.traverse(node=>{
        if(node.material?.map){node.material.map.dispose();node.material.dispose();node.geometry.dispose();}
      });
    }
    courseIndex=index;
    const course=COURSES[index],palette=PALETTES[course.theme];
    scene.background=new T.Color(palette.sky);
    map=group(scene);models=[];rotating=[];effects=[];markers=[];traps=[];
    block(map,palette.edge,0,-1.38,0,29.2,.72,20.3);
    block(map,palette.dirt,0,-.93,0,29.1,.38,20.2);
    const ground=block(map,palette.lawn,0,-.65,0,29.2,.27,20.25);ground.receiveShadow=true;
    for(const sign of [-1,1])for(let j=0;j<11;j++){
      block(map,cream,sign*14.45,-.48,(j-5)*1.78,.19,.10,.9);
      block(map,cream,(j-5)*2.56,-.47,sign*9.87,1.4,.10,.18);
    }
    for(let i=0;i<=course.finish;i++){
      const here=coordinate(i),kind=tileAt(course,i);
      if(i>0){
        const back=coordinate(i-1),dx=here.x-back.x,dz=here.z-back.z;
        const join=block(map,0xd9ab89,(here.x+back.x)/2,-.45,(here.z+back.z)/2,Math.hypot(dx,dz),.1,.75);
        join.rotation.y=-Math.atan2(dz,dx);
      }
      block(map,0xa47d71,here.x,-.39,here.z,2.56,.34,2.21);
      const tile=block(map,FACECOLORS[kind]??palette.plain,here.x,-.18,here.z,2.53,.16,2.18);
      tile.receiveShadow=true;
      badge(map,course.arrows?.[i] ? (course.arrows[i]>0?'+':'')+course.arrows[i] : SIGNS[kind]??String(i),here.x,-.093,here.z+.63);
      if(kind==='star'){
        const star=spike(map,0xffdf7a,here.x+.91,.15,here.z-.58,.16,.32,.16);
        rotating.push({mesh:star,type:'gem',base:.15,rate:1.7,phase:i});
      }
      if(kind==='mud'){
        for(const [n,z] of [[0,-.59],[1,.12],[2,-.24]])
          ball(map,0xb57197,here.x+.61-n*.47,-.077,here.z+z,.51,.035,.29);
      }
    }
    const start=coordinate(0),finish=coordinate(course.finish);
    for(const [pos,color,label] of [[start,0x437c83,'START'],[finish,0xfab95e,'GOAL']]){
      for(const side of [-1,1])tube(map,color,pos.x+side*1.33,.83,pos.z-.77,.09,1.82,.09);
      block(map,color,pos.x,1.76,pos.z-.77,2.79,.28,.2);
      if(label==='GOAL')for(let j=0;j<7;j++)block(map,j%2?cream:ink,pos.x+(j-3)*.36,1.785,pos.z-.644,.35,.17,.02);
    }
    if(course.theme==='meadow'){
      rotating.push({mesh:windmill(map,-7.7,.5),type:'mill',rate:.8},{mesh:windmill(map,7.63,-1),type:'mill',rate:-.56});
      for(let i=0;i<24;i++){
        const x=-11.2+i*.57,z=7.26+Math.sin(i*1.48)*.76,h=.19+(i%3)*.08;
        const colors=[0xffde76,0xf5a7a3,0xffedd0],garden=group(map,x,-.46,z);
        tube(garden,0x54836a,0,h*.45,0,.038,h,.041);
        for(let j=0;j<4;j++){
          const a=j*Math.PI/2;
          ball(garden,colors[i%3],Math.sin(a)*.088,h,Math.cos(a)*.088,.08,.05,.08);
        }
        ball(garden,0xe5ac71,0,h+.023,0,.068,.05,.068);
      }
      for(let i=0;i<10;i++){
        const x=(i%2?1:-1)*(8.5+(i%3)*.48),z=-2.5+(i%6)*.9;
        if(Math.abs(x)<13.3||i%4===0)timberTree(map,x,z);
        ball(map,i%2?0xffcb69:0xef8a97,x,.06,z+.48,.15,.16,.15);
      }
    }else if(course.theme==='canyon'){
      for(let i=0;i<13;i++){
        crystal(map,i%2?13.3:-13.3,-8+i*1.45,i);
        crystal(map,-12.4+i*2,8.65,i+1);
      }
      for(let i=0;i<9;i++)ball(map,0xeea387,-12+i*3,-.32,-8.65,1.08,.19,.64);
      for(let i=0;i<5;i++){
        const outcrop=group(map,-10+i*2.05,-.50,7.8+Math.sin(i*1.63)*.52);
        tube(outcrop,0xbd776e,0,.24,0,.77,.48,.55);
        tube(outcrop,0xe29c80,.08,.54,.07,.64,.16,.46);
        tube(outcrop,0xf6bf9e,.17,.69,.09,.49,.161,.36);
        crystal(outcrop,.12,.05,i);
      }
    }else{
      rotating.push({mesh:lighthouse(map,-12.7,7.6),type:'lantern',rate:1.9});
      for(const side of [-1,1]){
        for(let i=0;i<8;i++){
          const post=tube(map,0xa87959,side*13.7,.21,-7.7+i*2.1,.12,.48,.12);
          block(map,cream,post.position.x,.49,post.position.z,.23,.08,.23);
        }
        for(let i=0;i<3;i++){
          const buoy=group(map,side*(16+i*.8),-.94,-5+i*4.9);
          tube(buoy,0xffdd8e,0,0,0,.30,.4,.30);
          ball(buoy,0xeb7f61,0,.21,0,.235,.215,.235);
          rotating.push({mesh:buoy,type:'gem',base:-.94,rate:1.4,phase:i});
        }
      }
      const sailboat=group(map,7.6,-.86,12.3);
      ball(sailboat,0xb96163,0,0,0,1.2,.23,.47);
      ball(sailboat,0xffd69c,0,.12,0,.94,.15,.35);
      tube(sailboat,ink,0,.82,0,.041,1.42,.041);
      const sail=spike(sailboat,0xfff1cc,.23,.85,0,.47,1.10,.052);sail.rotation.z=-.22;
      rotating.push({mesh:sailboat,type:'boat',base:-.86});
      const dock=group(map,6.2,-.53,10.04);
      for(let i=0;i<9;i++)block(dock,i%2?0xe1bc84:0xcba070,(i-4)*.49,0,.12,.46,.19,2.05);
    }

    beacon=group(map);
    tube(beacon,0x9d7555,0,.22,0,.035,.44,.035);
    ball(beacon,0xffd67a,0,.52,0,.17,.22,.17);
    hoop(beacon,0xe6a45d,0,.532,0,.17,.17,.17).rotation.x=Math.PI/2;
    traps=Array.from({length:4},()=>{
      const puddle=group(map);
      for(let i=0;i<3;i++)ball(puddle,0x673a8e,(i-1)*.22,0,(i%2)*.2-.32,.27,.039,.24);
      return puddle;
    });
    dice=makeDice(map);
    effects=Array.from({length:18},(_,i)=>block(map,[0xffd881,0x82edcf,0xf4aeac][i%3],0,0,0,.14,.11,.17));
  }

  function figure(id){
    if(models[id])return models[id];
    const model=athleteModel(map,id),color=Number.parseInt(RACERS[id].color.slice(1),16);
    model.root.scale.setScalar(.83);
    tube(model.root,color,0,.032,0,.52,.064,.48);
    const marker=hoop(map,color,0,.02,0,.49,.49,.49);
    marker.rotation.x=Math.PI/2;
    markers[id]=marker;
    models[id]=model;
    return model;
  }
  function draw(frame,time){
    const {cup,walk,roll,effect,previewId}=frame;
    if(courseIndex!==cup.course)createCourse(cup.course);
    for(const part of rotating){
      if(part.type==='mill')part.mesh.rotation.z=time*part.rate;
      if(part.type==='lantern')part.mesh.rotation.y=time*part.rate;
      if(part.type==='boat'){part.mesh.rotation.x=Math.sin(time*1.3)*.08;part.mesh.position.y=part.base+Math.sin(time*1.5)*.14;}
      if(part.type==='gem'){part.mesh.rotation.y=time*part.rate;part.mesh.position.y=part.base+Math.sin(time*2+part.phase)*.11;}
    }
    const active=cup.racers[cup.turn];
    const subject=walk??coordinate(active?.position??0);
    const close=mode===1;
    if(close&&!roll){
      desired.set(subject.x+4,13,subject.z+13);
      target.set(subject.x,previewId==null?.05:.7,subject.z);
    }else if(close){
      desired.set(4,10,12);target.set(0,.14,0);
    }else{
      desired.set(mode===2?-6.8:5.2,25.6,27);
      target.set(0,-.45,0);
    }
    current.lerp(desired,.15);focus.lerp(target,.15);
    const zoom=camera.zoom+((close?(previewId==null?1.95:3.85):1)-camera.zoom)*.15;
    if(Math.abs(zoom-camera.zoom)>.001){camera.zoom=zoom;camera.updateProjectionMatrix();}
    camera.position.copy(current);camera.lookAt(focus);
    const visible=new Set(cup.racers.map(r=>r.id));
    const stack=new Map();
    for(const entry of cup.racers){
      const model=figure(entry.id),present=entry.id===walk?.id;
      const here=present?walk:coordinate(entry.position);
      const count=present?0:stack.get(entry.position)??0;
      if(!present)stack.set(entry.position,count+1);
      const dx=present?walk.offsetX:(count%2-.5)*.90,dz=present?walk.offsetZ:(Math.floor(count/2)-.5)*.76;
      model.root.position.set(here.x+dx,present?walk.height:0,here.z+dz);
      model.root.rotation.y=present?walk.yaw:.18;
      model.shadow.position.set(here.x+dx,.02,here.z+dz);
      model.shadow.scale.set(.31,.013,.25);
      const celebrating=cup.over&&cup.order[0]===entry.id;
      poseAthlete(model,time,present?walk.style:'idle',present?walk.progress:0,celebrating);
      if(entry.tripped&&!present){model.body.rotation.z=-1.25;model.body.position.y=.13;}
      const marker=markers[entry.id];
      marker.position.set(here.x+dx,.022,here.z+dz);
      marker.visible=!cup.over&&(cup.racers[cup.turn]?.id===entry.id||previewId===entry.id||entry.shield);
    }
    models.forEach((model,id)=>{model.root.visible=visible.has(id);model.shadow.visible=visible.has(id);if(!visible.has(id))markers[id].visible=false;});
    traps.forEach((puddle,i)=>{
      const trap=cup.traps?.[i];
      puddle.visible=!!trap;
      if(trap){const point=coordinate(trap.at);puddle.position.set(point.x,-.062,point.z);}
    });
    beacon.visible=!!cup.beacon;
    if(cup.beacon){const lamp=coordinate(cup.beacon.position);beacon.position.set(lamp.x+.53,0,lamp.z-.43);}
    const landing=effect?.at==null?null:coordinate(effect.at);
    const age=effect?(performance.now()-effect.start)/790:1;
    effects.forEach((particle,i)=>{
      particle.visible=!!landing&&age<1;
      if(!particle.visible)return;
      const angle=i*2.399,spread=age*(1.25+(i%4)*.57);
      particle.position.set(landing.x+Math.cos(angle)*spread,.09+Math.sin(age*Math.PI)*(1.6+i%3*.21),landing.z+Math.sin(angle)*spread);
      particle.rotation.set(i,age*7,i*2);particle.scale.setScalar(.17*(1-age*.77));
    });
    dice.visible=!!roll;
    if(roll){
      const p=Math.max(0,Math.min(1,(performance.now()-roll.start)/roll.duration));
      const finish=new T.Quaternion().setFromUnitVectors(faceNormals[roll.value-1],faceNormals[0]);
      const upright=new T.Quaternion().setFromAxisAngle(faceNormals[0],-.25).multiply(finish);
      const tumble=new T.Quaternion().setFromEuler(new T.Euler(p*14+.4,p*13,p*12+.4));
      dice.quaternion.copy(tumble).slerp(upright,Math.max(0,(p-.67)/.33));
      dice.position.set(-2.3+(1-(1-p)**2)*3.8,.81+Math.abs(Math.sin(p*3*Math.PI))*1.47*(1-p),-.05);
    }
    canvas.dataset.renderMode='3d';
    renderer.render(scene,camera);
  }
  return {draw,flip(){mode=(mode+1)%3;return ["全图","跟随","反向"][mode];},dispose(){observer.disconnect();renderer.dispose();}};
}







