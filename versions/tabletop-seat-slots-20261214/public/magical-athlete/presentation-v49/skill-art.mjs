const PI=Math.PI,TAU=2*PI;
const themes={
 alchemist:[0xffc858,'flask','bubble',0xfff5ab],baba:[0xc6a0f9,'broom','sweep',0x855aaa],
 banana:[0xffd34e,'peel','fling',0xfef2a4],blimp:[0xa2f2fc,'wind','gust',0xffffff],
 centaur:[0xffaf72,'hoof','kick',0xffecad],cheerleader:[0xff75ae,'ribbon','salute',0xffd0e4],
 coach:[0x93e0b2,'whistle','signal',0xffffb1],copycat:[0x81d6fa,'mirror','lens',0xddf7ff],
 dicemonger:[0xffd075,'coin','toss',0xffffb5],duelist:[0xbde8fb,'blade','clash',0xff9793],
 egg:[0xfff0bc,'shell','hatch',0xffbe85],flipflop:[0x75e0ce,'return','exchange',0xffaf88],
 genius:[0xffe278,'bulb','idea',0xfff6c7],gunk:[0x8bc55e,'slime','ooze',0xd1f68a],
 hare:[0xffb06f,'carrot','dash',0xc0ee8f],heckler:[0xff9a63,'speech','shout',0xffe19b],
 hugebaby:[0xff9eac,'rattle','shock',0xffdec9],hypnotist:[0xaf94ff,'spiral','hypnotize',0xf4c7ff],
 inchworm:[0xb8e475,'segment','crawl',0xeeffc0],lackey:[0xdeb5ff,'footprint','trail',0xffdd9e],
 leaptoad:[0x95e673,'lily','vault',0xeaffb2],legs:[0xd5b9ff,'step','stride',0x93ebf6],
 loser:[0xf7929a,'patch','comfort',0xffefc5],magician:[0xdbaaef,'wand','conjure',0xffd16b],
 mastermind:[0x9ed4ff,'crown','forecast',0xfbe6a4],mouth:[0xff956a,'fang','snap',0xffe3a3],
 party:[0xff7ba8,'confetti','party',0x83eacf],rocket:[0xff9a4f,'flame','jet',0xffe07c],
 romantic:[0xff7d9e,'heart','bloom',0xffd4d8],scoocher:[0x9fe8ab,'skid','scoot',0xe9fdae],
 sisyphus:[0xcb996d,'stone','tumble',0xf6daa4],skipper:[0x96deff,'anchor','wake',0xe3faff],
 stickler:[0xff8c6a,'gate','barrier',0xffffbc],suckerfish:[0x79cccf,'suction','latch',0xd2ffdc],
 thirdwheel:[0xffdc70,'lamp','spot',0xfff1ba],twin:[0xe0a8f7,'double','prism',0x89e9eb],
 star:[0xffcf4a,'star','score',0xfff8b2],slip:[0xffd087,'skid','fling',0xffffff],recover:[0x8fdfc2,'rise','lift',0xddfff0],
};
export const skillArtIds=Object.freeze(Object.keys(themes));
const polygon=(n,fn)=>Array.from({length:n},(_,i)=>fn(i,i*TAU/n));
const radial=(n,r,inner=r)=>polygon(n,(i,a)=>[Math.sin(a)*(i%2?inner:r),Math.cos(a)*(i%2?inner:r)]);
const drawings={
 flask:[[-.27,.5],[.27,.5],[.20,.34],[.13,.34],[.13,.09],[.46,-.38],[.23,-.56],[-.23,-.56],[-.46,-.38],[-.13,.09],[-.13,.34],[-.20,.34]],
 broom:[[-.44,-.52],[-.53,-.26],[.24,.44],[.37,.55],[.47,.45],[-.15,-.24],[-.12,-.48],[-.32,-.35],[-.29,-.59]],
 peel:[[-.05,-.14],[.05,.49],[.18,.50],[.22,.13],[.52,.27],[.46,.05],[.18,-.27],[-.05,-.36],[-.45,-.33],[-.53,-.14],[-.38,-.06]],
 wind:[[-.49,.47],[.06,.47],[.57,0],[.06,-.47],[-.49,-.47],[.04,0]],
 hoof:[[-.48,.12],[-.23,.50],[.24,.50],[.47,.12],[.36,-.45],[.08,-.37],[0,-.09],[-.08,-.37],[-.36,-.45]],
 ribbon:[[-.54,.22],[-.32,.55],[.47,.39],[.23,.08],[.49,-.34],[.19,-.51],[-.08,-.02],[-.36,-.43],[-.57,-.21],[-.35,.03],[-.02,.27]],
 whistle:[[-.45,-.18],[-.45,.24],[.08,.28],[.25,.47],[.54,.41],[.51,-.13],[.17,-.35]],
 mirror:radial(4,.57),coin:radial(16,.48), blade:[[-.45,-.40],[-.30,-.26],[-.42,-.10],[-.31,0],[-.17,-.10],[.38,.47],[.51,.54],[.44,.35],[-.04,-.24],[.05,-.36],[-.04,-.43],[-.18,-.34],[-.35,-.53]],
 shell:[[-.51,.15],[-.36,-.39],[-.16,-.54],[.24,-.54],[.47,-.33],[.53,.2],[.23,.03],[.08,.23],[-.10,.02],[-.30,.24]],
 return:[[-.48,-.31],[-.45,.22],[-.31,.44],[.03,.45],[.03,.60],[.54,.32],[.03,.04],[.03,.20],[-.21,.20],[-.22,-.31]],
 bulb:[[-.16,-.54],[.16,-.54],[.18,-.31],[.40,-.08],[.43,.20],[.28,.43],[0,.54],[-.28,.43],[-.43,.20],[-.40,-.08],[-.18,-.31]],
 slime:radial(12,.58,.43),carrot:[[-.46,-.51],[-.13,.36],[.07,.22],[.12,.54],[.27,.40],[.22,.21],[.47,.31],[.50,.14],[.39,-.02]],
 speech:[[-.52,-.20],[-.52,.32],[-.35,.48],[.40,.48],[.54,.26],[.54,-.18],[.32,-.35],[.15,-.35],[-.12,-.58],[-.13,-.35],[-.38,-.35]],
 rattle:[[-.15,-.54],[.14,-.54],[.14,-.10],[.41,.02],[.49,.28],[.31,.52],[-.24,.52],[-.45,.29],[-.39,.02],[-.15,-.10]],
 segment:radial(10,.48),footprint:[[-.34,-.49],[-.48,-.25],[-.28,.09],[-.16,.44],[.07,.51],[.33,.34],[.39,.15],[.31,-.10],[.09,-.28],[.02,-.49]],
 lily:[[-.02,-.51],[-.36,-.40],[-.53,-.10],[-.44,.23],[-.22,.47],[.17,.51],[.35,.38],[.06,.06],[.51,.23],[.53,-.14],[.30,-.42]],
 step:[[-.53,-.37],[.53,-.37],[.53,-.02],[.29,-.02],[.29,.43],[-.17,.43],[-.17,-.13],[-.53,-.13]],
 patch:[[-.53,-.24],[-.33,-.43],[.51,.21],[.34,.43]],wand:[[-.51,-.36],[-.37,-.53],[.52,.35],[.37,.52]],
 crown:[[-.49,-.39],[-.55,.31],[-.23,.11],[0,.57],[.23,.11],[.55,.31],[.49,-.39]],
 fang:[[-.41,.41],[.41,.41],[.25,-.10],[.03,-.57],[-.13,-.29]],confetti:radial(6,.53,.29),
 flame:[[-.37,.13],[-.15,.40],[.16,.56],[.33,.27],[.42,-.01],[.26,-.25],[.00,-.58],[-.07,-.27],[-.28,-.40],[-.43,-.14]],
 heart:polygon(36,(_,a)=>[Math.sin(a)**3*.56,(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))*.037]),
 skid:[[-.54,-.36],[.25,.53],[.52,.52],[-.23,-.54]],stone:[[-.50,-.29],[-.38,.31],[-.09,.52],[.42,.35],[.52,-.13],[.31,-.49],[-.16,-.53]],
 anchor:[[-.48,.02],[-.34,-.05],[-.33,-.28],[-.11,-.35],[-.11,.27],[-.31,.27],[-.31,.44],[.31,.44],[.31,.27],[.11,.27],[.11,-.35],[.33,-.25],[.34,-.05],[.49,.02],[.48,-.34],[.23,-.53],[-.23,-.53],[-.48,-.34]],
 gate:[[-.50,-.50],[-.50,.45],[.50,.45],[.50,-.50],[.31,-.50],[.31,.15],[-.31,.15],[-.31,-.50]],
 suction:radial(20,.50),lamp:[[-.55,-.23],[-.21,.46],[.21,.46],[.55,-.23],[.14,-.23],[.14,-.53],[-.14,-.53],[-.14,-.23]],
 double:[[-.62,-.06],[-.27,.52],[0,.13],[.27,.52],[.62,-.06],[.27,-.56],[0,-.22],[-.27,-.56]],
 star:radial(10,.57,.24),rise:[[-.50,-.12],[0,.47],[.50,-.12],[.22,-.12],[.22,-.51],[-.22,-.51],[-.22,-.12]],
};
const clamp=x=>Math.min(1,Math.max(0,x));
const fade=p=>Math.sin(PI*clamp(p));
export function createSkillArt(T,parent){
 const source=new Map(),layers=[[],[],[],[],[],[]],up=new T.Vector3(0,1,0),axis=new T.Vector3();
 const geometryFor=shape=>{
  if(source.has(shape))return source.get(shape);
  let geometry;
  if(shape==='jet-core')geometry=new T.ConeGeometry(.5,1,12,1,true);
  else if(shape==='segment'||shape==='slime')geometry=new T.SphereGeometry(.5,12,8);
  else if(shape==='suction'||shape==='spiral')geometry=new T.TorusGeometry(.34,.07,8,28,shape==='spiral'?TAU*.86:TAU);
  else{
   const path=new T.Shape(),points=drawings[shape];
   points.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));
   path.closePath();
   geometry=new T.ExtrudeGeometry(path,{depth:.075,bevelEnabled:false});
  }
  source.set(shape,geometry);return geometry;
 };
 const create=()=>{
  const material=new T.MeshStandardMaterial({roughness:.36,metalness:.08,emissiveIntensity:.36,transparent:true,depthWrite:false});
  const mesh=new T.Mesh(geometryFor('star'),material);
  parent.add(mesh);mesh.visible=false;
  return mesh;
 };
 function meshAt(layer,i,shape,color,x,y,z,size,tilt,yaw,spin,opacity=1){
  const list=layers[layer];
  if(!list[i])list[i]=create();
  const mesh=list[i];
  mesh.visible=true;mesh.geometry=geometryFor(shape);
  mesh.position.set(x,y,z);mesh.scale.set(...size);mesh.rotation.set(tilt,yaw,spin);
  mesh.material.color.setHex(color);mesh.material.emissive.setHex(color);
  mesh.material.opacity=opacity;
  return mesh;
 }
 function place(theme,point,p,{heading=0,direction=1}={}){
  const [ink,shape,behavior,light]=themes[theme]??themes.star,c=Math.sin(heading),s=Math.cos(heading);
  const pulse=fade(p);
  for(let i=0;i<9;i++){
   const f=i/8,q=clamp(p*1.22-f*.28),a=i*2.4+p*TAU,r=.28+q*1.35;
   let x=Math.cos(a)*r,z=Math.sin(a)*r,y=.4+q*.83,scale=.22+pulse*.32,tilt=0,spin=a*.36;
   switch(behavior){
    case 'bubble':y=.34+q*2.12;x*=.47;z*=.47;scale=.22+f*.3;break;
    case 'sweep':x=(q*2.7-1.2);z=Math.sin(q*PI)*.8-f*.8;y=.3+f;spin=-q*3;break;
    case 'fling':x*=1.04;y=.16+fade(q)*(1.2+f*.63);spin=q*6+i;break;
    case 'gust':x=(q*3.1-1.35)*c*direction+Math.cos(heading)*(f-.5)*1.9;z=(q*3.1-1.35)*s*direction-Math.sin(heading)*(f-.5)*1.9;y=.33+(i%3)*.49;tilt=-PI/2;spin=-heading+(direction<0?0:PI);scale=.32+f*.18;break;
    case 'kick':x=q*1.8;z=(f-.5)*.96;y=.29+fade(q)*.86;tilt=-q;break;
    case 'salute':x=(i%2?1:-1)*(.28+q*.77);z=f*.35;y=.44+fade(q)*(1.7+f*.25);spin=(i%2?1:-1)*q*3;break;
    case 'signal':y=.74+f*1.36;ripple();break;
    case 'lens':x=(i%3-1)*.55;z=(i%2?1:-1)*(.48+q*.40);y=.45+q*1.34;spin=q*PI;scale=.31+f*.1;break;
    case 'toss':x=(f-.5)*1.35;z=q*.42;y=.39+fade(q)*1.92;spin=q*TAU;break;
    case 'clash':x=(i%2?1:-1)*Math.abs(1-2*q);z=(i%3-1)*.26;y=.56+f*.48;spin=(i%2?1:-1)*q*3;break;
    case 'hatch':y=.29+fade(q)*(.7+f);spin=(i%2?1:-1)*q*4;scale=.49-f*.28;break;
    case 'exchange':x=(q*3-1.5)*(i%2?1:-1);z=(i%2?1:-1)*(.33+f*.28);y=.31+fade(q)*.64;spin=i%2?PI:0;break;
    case 'idea':x*=.55;z*=.55;y=.65+q*1.75;scale=i===0?.91:.18+f*.1;break;
    case 'ooze':y=.06+fade(q)*.50;tilt=-PI/2;scale=.24+q*.39;break;
    case 'dash':x=-q*1.76;z=(f-.5)*.88;y=.22+q*.42;spin=1+q*.8;break;
    case 'shout':x*=.77;z+=q*.84;y=.74+q*1.35;scale=q*.55+.17;break;
    case 'shock':y=.20+fade(q)*(.52+f*.35);spin=fade(p*3)*.69;scale=.40+q*.13;break;
    case 'hypnotize':x=Math.cos(f*TAU)*.21;z=Math.sin(f*TAU)*.21;y=.44+f*1.25;spin=q*TAU*1.4;scale=.22+q*.48;break;
    case 'crawl':x=(f-.5)*1.65;z=Math.sin(f*TAU)*.25;y=.18+Math.max(0,Math.sin(q*TAU+f*5))*.56;break;
    case 'trail':x=(i%2?1:-1)*.20;z=(f-.50)*2.30;y=.08;tilt=-PI/2;spin=-.18*(i%2?1:-1);break;
    case 'vault':x=(f-.5)*1.74;z=q*.62;y=.25+fade(q)*(1.18+f*.8);tilt=-PI/2;break;
    case 'stride':x=(f-.5)*2.6;z=(i%2?1:-1)*.28;y=.09+fade(q)*.44;tilt=-PI/2;break;
    case 'comfort':x*=.71;z*=.71;y=.34+q*1.80;spin=-(i%2?1:-1)*.45;break;
    case 'conjure':y=.38+q*1.55;spin=i*2+q*6;scale=i===0?.86:.28;break;
    case 'forecast':x=(f-.5)*.9;z=q*.57;y=.72+f*.96;scale=i===0?.90:.31;break;
    case 'snap':x=(f-.5)*1.5;z=(q-.5)*.8;y=.28+Math.abs(.5-q)*2.1;spin=i%2?PI:0;break;
    case 'party':x*=1.26;z*=1.26;y=.16+fade(q)*2.45;spin=i+q*9;break;
    case 'jet':x=-c*q*2.15+Math.cos(heading)*(f-.5)*.57;z=-s*q*2.15-Math.sin(heading)*(f-.5)*.57;y=.15+Math.abs(q-.45)*.63;scale=.64-.42*q;spin=q*1.7;break;
    case 'bloom':y=.48+fade(q)*(1.57+f*.45);scale=.37+q*.24;spin=(i%2?-1:1)*q*.7;break;
    case 'scoot':x=(q-.70)*2.30;z=(f-.45)*.74;y=.12;tilt=-PI/2;spin=-q*.5;break;
    case 'tumble':x=(q-.46)*2.55;z=(i%3-1)*.53;y=.22+fade(q)*.68;spin=q*TAU;scale=.64-f*.33;break;
    case 'wake':x=(q-.4)*1.49;z=Math.sin(i)*.63;y=.32+fade(q)*1.12;spin=q*1.29;break;
    case 'barrier':x=(f-.5)*1.7;z=0;y=.35+q*.39;scale=.39;break;
    case 'latch':y=.28+f*1.17;x=Math.sin(a)*.36;z=Math.cos(a)*.36;tilt=-PI/2;break;
    case 'spot':y=.25+q*1.74;x*=.41;z*=.41;scale=i===0?.80:.35;break;
    case 'prism':x=(i%2?1:-1)*(.27+q*.43);z*=.45;y=.35+q*1.56;spin=q*PI;break;
    case 'score':y=.39+q*2.15;x*=.68;z*=.68;scale=i===0?.96:.27+q*.17;spin=q*2;break;
    case 'lift':x*=.61;z*=.61;y=.46+q*1.16;break;
   }
   const color=i%3===0?light:ink;
   const actual=theme==='magician'&&i>2?'star':theme==='party'&&i%2?'ribbon':shape;
   meshAt(0,i,actual,color,point.x+x,point.y+y,point.z+z,[scale,scale,scale],tilt,heading*.28,spin,Math.min(1,pulse*2.5));
   function ripple(){x=Math.sin(a)*q*.9;z=Math.cos(a)*q*.9;}
  }
 }
 function trail(points,time){
  points.forEach((point,i)=>{
   if(point.axis){
    axis.set(point.axis.x,point.axis.y,point.axis.z).normalize();
    const power=point.power??1,length=(.25+2.35*power)*(.92+.08*Math.sin(time*45));
    for(let shell=0;shell<2;shell++){
     const reach=length*(shell===0?1:.63),width=(shell===0?.65:.34)*(.45+.55*power);
     const mesh=meshAt(4,i*2+shell,'jet-core',shell===0?0xff6a22:0xfff4a9,
      point.x+axis.x*reach*.48,point.y+axis.y*reach*.48,point.z+axis.z*reach*.48,
      [width,reach,width],0,0,0,shell===0?.81:.98);
     mesh.quaternion.setFromUnitVectors(up,axis);
     mesh.material.emissiveIntensity=shell===0?1.5:2.4;
    }
   }
   const wind=point.trail==='blimp',direction=wind&&point.wind<0?-1:1;
   const f=(time*(wind?1.4:3.6)+i*.18)%1,yaw=point.yaw,s=Math.sin(yaw),c=Math.cos(yaw);
   for(let j=0;j<7;j++){
    const p=(f+j/7)%1,k=(wind?1.38:-1.95)*p*direction;
    const axis=point.axis;
    const y=point.y+(axis?axis.y*p*2:wind?.24+(j%3)*.26:-.03-p*.20);
    const side=wind?(j%3-1)*.49:Math.sin(j*4.1)*p*.23;
    const scale=wind?.31+.16*p:.57-p*.39;
    meshAt(2,i*7+j,wind?'wind':'flame',wind?0xb9f1ff:j%2?0xffffab:0xff7c31,
      point.x+(axis?axis.x*p*1.25:s*k)+c*side,y,point.z+(axis?axis.z*p*1.25:c*k)-s*side,
      [scale,scale*(wind?1:1.42),scale],wind?-PI/2:PI/2,yaw,wind?(direction<0?0:PI):j*.86,.87-p*.55);
   }
  });
 }
 return {
  warm(point,render){
   const flying=[{...point,y:1,trail:'blimp',yaw:0,wind:-1},{...point,y:1,trail:'rocket',yaw:0,axis:{x:0,y:0,z:1}}];
   this.draw({flying,markers:[{...point,major:true,color:0xffad72}],trails:[{...point,yaw:0}]},.4);
   for(const id of skillArtIds){
    place(id,point,.45);
    meshAt(1,0,'suction',themes[id][0],point.x,.04,point.z,[1,1,.44],-PI/2,0,0,.75);
    render();
   }
   this.draw({flying:[],targets:[]},0);
  },
  draw({cue,point,targets,flying,markers=[],trails=[]},time){
   layers.forEach(layer=>layer.forEach(mesh=>{mesh.visible=false;}));
   trail(flying,time);
   markers.forEach((mark,i)=>{
    const width=mark.major?2.0:1.04;
    meshAt(3,i,'suction',mark.color,mark.x,.15,mark.z,[width,width,.60],-PI/2,0,0,mark.major?.93:.51);
   });
   trails.forEach((mark,i)=>{
    for(let j=0;j<3;j++){
     const distance=.33+j*.37;
     meshAt(5,i*3+j,'wind',0xff9c75,mark.x-Math.sin(mark.yaw)*distance,.21+j*.045,mark.z-Math.cos(mark.yaw)*distance,
      [.75-j*.12,.62-j*.08,.4],-PI/2,0,-mark.yaw+PI/2,.92-j*.19);
    }
   });
   if(!cue||!point||cue.ability==='gunk')return;
   if(cue.label==='火箭推进')return;
   const theme=cue.kind==='skill'?cue.ability:cue.kind==='swallow'?'mouth':cue.kind==='slip'?'slip':cue.kind;
   place(theme,point,cue.progress,{heading:cue.heading,direction:cue.label==='逆风减速'?-1:1});
   const ink=(themes[theme]??themes.star)[0];
   targets.forEach((at,i)=>{
    const p=cue.progress,scale=.88+fade(p)*.36;
    meshAt(1,i,'suction',ink,at.x,.039,at.z,[scale,scale,.44],-PI/2,0,0,fade(p)*.94);
   });
  },
  dispose(){
   for(const geometry of source.values())geometry.dispose();
   for(const mesh of layers.flat())mesh.material.dispose();
  },
 };
}
