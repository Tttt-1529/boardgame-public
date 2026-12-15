import * as T from './vendor/three.module.min.js';
import {CAST, EVENTS, laneX} from './race.mjs';
import {group,ball,block,tube,spike,hoop,athlete,animateAthlete} from './model.mjs';

const ivory=0xffefd0, blue=0x274b60, coral=0xef765d, yellow=0xffcb53;
function faceLabel(parent,text,x,y,z,width,height){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fff0c9';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='900 62px system-ui, sans-serif';ctx.fillText(text,256,66,490);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,side:T.FrontSide});
  const label=new T.Mesh(new T.PlaneGeometry(width,height),material);
  label.position.set(x,y,z);parent.add(label);
  const rear=label.clone();rear.position.z=-z;rear.rotation.y=Math.PI;parent.add(rear);
}
function arch(parent,z,finish){
  const gate=group(parent,0,.04,z);
  for(const side of [-1,1]){
    const x=side*4.33;
    block(gate,blue,x,.21,0,.92,.42,.96);
    tube(gate,finish?yellow:0x65bdac,x,1.85,0,.27,3.25,.27);
    for(let k=0;k<3;k++) tube(gate,ivory,x,1.18+k*.86,0,.29,.26,.29);
    ball(gate,finish?0xffd765:coral,x,3.7,0,.38,.38,.38);
    const flag=group(gate,x,4.62);
    tube(flag,ivory,0,-.16,0,.025,.97,.025);
    block(flag,side<0?coral:0x55baaf,side*.28,.18,0,.57,.35,.045);
  }
  const header=group(gate);
  block(header,finish?0x39436d:blue,0,3.51,0,8.75,.66,.38);
  block(header,finish?yellow:0x89debf,0,3.86,0,8.84,.12,.46);
  faceLabel(header,finish?'★  终点  ★':'★  起点  ★',0,3.52,.205,6.7,1.15);
  if(finish) for(let row=0;row<2;row++)for(let col=0;col<16;col++)
    block(gate,(row+col)%2?ivory:blue,(col-7.5)*.503,.006,(row-.5)*.42,.505,.026,.425);
  else block(gate,ivory,0,.008,0,8.04,.024,.16);
  return header;
}

function tree(parent,x,z,theme,j){
  const tree=group(parent,x,0,z);
  const s=.83+(j%4)*.12;
  tree.scale.setScalar(s);
  tube(tree,0xa76f50,0,.49,0,.12,.98,.12);
  if(theme==='coast'){
    for(let k=0;k<5;k++){
      const leaf=group(tree,0,1.09);
      leaf.rotation.y=k*1.256+j;
      const blade=ball(leaf,k%2?0x5ca77a:0x75b679,.47,0,0,.64,.093,.17);
      blade.rotation.z=-.31;
    }
    for(let k=0;k<3;k++)ball(tree,0xefd36a,(k-1)*.14,.99,.09,.086,.09,.091);
  } else {
    const green=theme==='garden'?[0xe589a8,0xe5a1bf,0xf0becc]:[0x60a875,0x72b382,0x92c281];
    ball(tree,green[0],0,1.13,0,.63,.66,.52);
    ball(tree,green[1],-.28,1.42,.03,.43,.48,.42);
    ball(tree,green[2],.24,1.52,.03,.36,.43,.37);
    if(theme==='garden')for(let k=0;k<5;k++)
      ball(tree,ivory,Math.cos(k*1.26)*.42,1.23+Math.sin(k*1.26)*.28,.4,.072,.07,.064);
  }
  return tree;
}

function stand(parent,x,z,side,theme){
  const seating=group(parent,x,.08,z);
  for(let step=0;step<3;step++){
    const at=side*step*.38;
    block(seating,[0xfce4c2,0xeeb995,0xeaa58d][step],at,.19+step*.18,0,1.26,.38+step*.36,4.4);
    for(let i=0;i<6;i++){
      const tint=[0xf68a75,0x8f86d3,0x53b49f,0xf8cc71,0x659fba][(i+step*2)%5];
      ball(seating,tint,at,.48+step*.36,-1.85+i*.70,.17,.22,.16);
      ball(seating,i%3?0xffe6c9:0xb67855,at,.73+step*.36,-1.85+i*.70,.145,.143,.138);
    }
  }
  if(theme!=='stadium') return;
  const canopy=group(seating,side*.43,2.5);
  for(const depth of [-2.15,2.15])tube(seating,ivory,side*.65,1.42,depth,.075,2.82,.075);
  for(let i=0;i<8;i++)block(canopy,i%2?ivory:0xeb816a,0,0,-2.2+i*.625,2.42,.17,.63);
  block(canopy,0xf4ac87,0,-.13,0,2.42,.17,5.02);
}

function obstacle(parent,mark){
  const node=group(parent,laneX(mark.lane),.02,-mark.at);
  if(mark.kind==='hurdle'){
    for(const side of [-1,1]){
      block(node,ivory,side*.68,.084,.17,.24,.15,.57);
      block(node,0x654885,side*.68,.37,0,.12,.69,.12);
    }
    for(let i=0;i<7;i++)block(node,i%2?ivory:0xf0ad57,(i-3)*.21,.67,0,.214,.16,.14);
  }else if(mark.kind==='cone'){
    tube(node,ivory,0,.045,0,.70,.09,.64);
    spike(node,0xf77f57,0,.45,0,.51,.87,.51);
    tube(node,ivory,0,.30,0,.344,.092,.344);
    ball(node,0xffdf9b,0,.87,0,.088,.067,.088);
  }else{
    block(node,0xfce39a,0,.018,0,1.68,.039,2.25);
    for(let i=0;i<3;i++)for(const side of [-1,1]){
      const arrow=block(node,0xeaa133,side*.24,.044,.62-i*.61,.58,.027,.105);
      arrow.rotation.y=side*.56;
    }
  }
}

export function createScene(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.55));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.45;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.15,180);
  const ambient=new T.HemisphereLight(0xfffae9,0x899eab,2.22);
  const sunlight=new T.DirectionalLight(0xffe2b7,2.55);
  sunlight.castShadow=true;sunlight.shadow.mapSize.set(1024,1024);
  Object.assign(sunlight.shadow.camera,{left:-14,right:14,top:17,bottom:-17,near:.5,far:62});
  sunlight.shadow.bias=-.001;sunlight.shadow.normalBias=.035;
  scene.add(ambient,sunlight,sunlight.target);
  let effectTime=0;
  let startHeader;
  let map,models,tiles,features,podium,confetti,previous=-1,previousPose='', playerMarker, sparks=[], burst=null;
  const look=new T.Vector3(),position=new T.Vector3(),nextLook=new T.Vector3(),nextPosition=new T.Vector3();
  const resize=new ResizeObserver(()=>{const {clientWidth:w,clientHeight:h}=canvas;renderer.setSize(Math.max(1,w),Math.max(1,h),false);camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix();});
  resize.observe(canvas);
  function setEvent(index){
    if(map){
      scene.remove(map);
      const disposed=new Set();
      map.traverse(node=>{
        if(node.isMesh&&node.material.map&&!disposed.has(node.material)){
          node.material.map.dispose();node.material.dispose();node.geometry.dispose();disposed.add(node.material);
        }
      });
    }
    const event=EVENTS[index];
    scene.background=new T.Color(event.sky);scene.fog=new T.Fog(event.sky,42,100);
    map=group(scene);tiles=[];features=[];
    const {finish,theme}=event;
    const water=theme==='coast'?0x62bdd4:theme==='garden'?0x84c6d0:0x90c9d6;
    block(map,water,0,-1.87,-finish*.48,250,.3,245);
    for(let i=-2;i<=Math.ceil(finish/9)+2;i++){
      const tile=group(map,0,0,-i*9);tiles.push(tile);
      block(tile,theme==='coast'?0xe8bc8e:0xb09869,0,-.87,0,14.5,1.5,9.02);
      block(tile,event.grass,0,-.145,0,14.8,.25,9.02);
      const road=block(tile,event.track,0,-.045,0,8.15,.095,9.02);road.receiveShadow=true;
      for(const side of [-1,1]){
        block(tile,event.edge,side*4.2,0,0,.2,.2,9.02);
        block(tile,ivory,side*3.99,.016,0,.055,.024,9.02);
        if(i>=0)for(let k=0;k<3;k++){
          const x=side*(4.64+(k%2)*.21);
          block(tile,(k+i)%2?ivory:event.edge,x,.043,2.7-k*2.6,.52,.10,.31);
        }
        if(i%3===1) stand(tile,side*5.81,0,side,theme);
        else{
          tree(tile,side*5.77,-1.6,theme,i+14);
          if(i%3===0)tree(tile,side*6.47,2.75,theme,i+16);
          for(let k=0;k<4;k++){
            const x=side*(5.04+k*.53),z=1.1+Math.sin(i*2.5+k)*1.6;
            if(theme==='coast') {
              ball(tile,0xe8d5ac,x,.03,z,.28,.15,.19);
              ball(tile,0xf9edc9,x,.12,z,.14,.09,.1);
            } else {
              const stem=tube(tile,0x459664,x,.15,z,.035,.31,.035);
              stem.rotation.z=(k-1.5)*.12;
              ball(tile,[0xffd26a,0xe7819e,0xfff2d2][k%3],x,.34,z,.13,.083,.13);
            }
          }
        }
      }
      for(let lane=1;lane<=3;lane++)for(let j=-1;j<=1;j++)
        block(tile,ivory,(lane-2)*2.02,.013,3*j,.052,.019,1.48);
      if(i%3===2)for(const side of [-1,1]){
        const shore=group(tile,side*(10+i%4),-1.42,-1.4);
        ball(shore,theme==='coast'?0xf3d19d:0x7aac8c,0,0,0,2.9,.65,3.3);
        if(i%2===0)tree(shore,.33,-.64,theme,i);
      }
    }
    startHeader=arch(map,-.65,false);arch(map,-finish,true);
    for(const mark of event.features){
      const anchor=group(map,0,0,-mark.at);
      obstacle(anchor,{...mark,at:0});
      features.push(anchor);
    }
    for(let i=0;i<17;i++){
      const x=Math.sin(i*7.37)*48,z=-i*8-8, y=9+(i%5)*3;
      const cloud=group(map,x,y,z);
      for(let j=0;j<4;j++)ball(cloud,0xfff5ec,j*1.8,Math.sin(j*1.9)*.32,0,2.3,1.05+j%2*.34,1.38);
    }
    models=CAST.map((_,id)=>athlete(map,id));
    playerMarker=spike(map,0xffdb67,0,0,0,.16,.24,.16);
    playerMarker.rotation.z=Math.PI;
    sparks=Array.from({length:12},(_,i)=>block(map,[0xffe398,0xf79d75,0xfff3cc][i%3],0,0,0,.12,.12,.12));
    burst=null;
    podium=group(map,0,0,-finish+3.65);podium.visible=false;
    for(const [i,h] of [[0,.7],[1,1.08],[2,.46]]){
      block(podium,[0xe1b0a0,0xf8cb5d,0xcdb3dc][i],(i-1)*2.05,h*.5,0,2.00,h,2.08);
      faceLabel(podium,String([2,1,3][i]),(i-1)*2.05,h*.50,1.047,.64,.42);
    }
    const cup=group(podium,0,3.5,.2);
    tube(cup,yellow,0,-.18,0,.13,.39,.13);
    tube(cup,yellow,0,-.37,0,.34,.13,.28);
    ball(cup,yellow,0,.10,0,.39,.31,.29);
    for(const side of [-1,1])hoop(cup,yellow,side*.36,.12,0,.17,.181,.15);
    confetti=Array.from({length:36},(_,i)=>block(podium,CAST[i%4].color,0,0,0,.09,.038,.25));
    previous=index;previousPose='';
  }
  function draw(race,phase,time,standings=[]){
    effectTime=race.time;
    if(previous!==race.eventIndex) setEvent(race.eventIndex);
    const racer=race.racers[race.playerId],mobile=camera.aspect<.83;
    const awards=phase==='results',preview=phase==='ready';
    const z=awards?-race.event.finish+3.65:-racer.z;
    for(const tile of tiles) tile.visible=Math.abs(tile.position.z-z)<44;
    for(const feature of features)feature.visible=Math.abs(feature.position.z-z)<43;
    if(preview){
      nextPosition.set(mobile?7.1:7.3,mobile?8.2:6.4,mobile?-14.6:-11.9);
      nextLook.set(0,.85,-.1);
    }else if(awards){
      nextPosition.set(mobile?4.2:6.8,mobile?7.5:6,z+11.7);
      nextLook.set(0,1.82,z);
    }else{
      nextPosition.set((mobile?7.2:8.4)+racer.x*.15,mobile?10.5:8.1,z+(mobile?12:9.4));
      nextLook.set(0,.53,z-(mobile?3.4:4.4));
    }
    const snap=previousPose===''||preview||phase==='countdown'&&previousPose==='ready';
    const blend=snap?1:.10;
    position.lerp(nextPosition,blend);look.lerp(nextLook,blend);
    camera.position.copy(position);camera.lookAt(look);
    sunlight.position.set(-7,17,z-7);sunlight.target.position.set(0,0,z);sunlight.target.updateMatrixWorld();
    podium.visible=awards;
    startHeader.visible=preview;
    playerMarker.visible=!awards;
    playerMarker.position.set(racer.x,racer.height+2.29+Math.sin(time*4)*.05,-racer.z);
    sparks.forEach((particle,i)=>{
      const elapsed=burst?race.time-burst.at:1;
      particle.visible=elapsed<.6&&!awards;
      if(!particle.visible)return;
      const angle=i*2.399,spread=elapsed*(1.5+i%3*.43);
      particle.position.set(burst.x+Math.cos(angle)*spread,burst.y+.16+Math.max(0,elapsed*3.5-elapsed*elapsed*5),burst.z+Math.sin(angle)*spread+elapsed*2);
      particle.rotation.set(i,elapsed*4,i*3);
      particle.scale.setScalar(.15*(1-elapsed/.65));
    });
    confetti.forEach((shape,i)=>{
      if(!awards) return;
      const height=(time*.85+i*.58)%5.5;
      shape.position.set(Math.sin(i*7.21+time*.28)*(3+i%3*.5),5.5-height,Math.cos(i*5.17+time*.16)*2);
      shape.rotation.set(time+i,time*.8+i*2,i);
    });
    for(const p of race.racers){
      const model=models[p.id],place=standings.indexOf(p.id);
      model.root.visible=(!awards||place<3)&&Math.abs(p.z-racer.z)<95;
      model.shadow.visible=model.root.visible;
      if(awards){
        const places=[[0,1.08],[-2.05,.7],[2.05,.46]];
        const [x,y]=places[place]??[0,0];
        model.root.position.set(x,y,z);
        model.root.rotation.y=.25;
      }else{
        model.root.position.set(p.x,p.height,-p.z);
        model.root.rotation.y=Math.PI+(laneX(p.lane)-p.x)*-.21;
      }
      model.shadow.position.set(model.root.position.x,model.root.position.y-p.height+.025,model.root.position.z);
      model.shadow.scale.set(.52/(1+p.height*.3),.017,.4/(1+p.height*.3));
      animateAthlete(model,p,time,awards?'celebrate':preview?'preview':p.finishTime!==null?'idle':'run');
    }
    canvas.dataset.renderMode='3d';
    renderer.render(scene,camera);
    previousPose=phase;
  }
  return {draw,effect(kind,racer){burst={at:effectTime,x:racer.x,y:racer.height,z:-racer.z};}};
}

