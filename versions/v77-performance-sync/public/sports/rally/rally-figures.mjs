import {ball,block,group,hoop,spike,tube} from '../model.mjs';

const ink=0x27354b,cream=0xffedcd, blush=0xf4988b;
const builders=[rabbit,robot,octopus,mole,squirrel,crane,cactus,turtle];

function eye(owner,x,y,z,size=.076){
  ball(owner,ink,x,y,z,size,size*1.18,size*.49);
  ball(owner,0xffffff,x-size*.25,y+size*.34,z+size*.41,size*.245,size*.245,size*.19);
}
function smile(parent,x,y,z,size=.10){
  ball(parent,0x92505a,x,y,z,size,size*.30,size*.27);
}
function shoes(parent,tint,spread=.34){
  return [-1,1].map(sign=>{
    const foot=group(parent,sign*spread,.25);
    ball(foot,tint,0,-.09,.08,.20,.15,.30);
    ball(foot,cream,0,-.177,.095,.20,.064,.29);
    return foot;
  });
}
function arms(parent,tint,spread,y,length){
  return [-1,1].map(side=>{
    const hinge=group(parent,side*spread,y);
    hinge.rotation.z=side*.27;
    ball(hinge,tint,0,-length*.44,0,.13,length*.73,.13);
    return hinge;
  });
}

function rabbit(body){
  const light=0xffe8d0;
  ball(body,0xed725f,0,.72,0,.39,.48,.31);
  ball(body,light,0,1.34,.045,.43,.367,.38);
  const ears=[-1,1].map(s=>{
    const pivot=group(body,s*.22,1.54);
    pivot.rotation.z=-s*.22;
    ball(pivot,light,0,.31,0,.127,.41,.12);
    ball(pivot,0xe694a3,0,.33,.09,.074,.32,.034);
    return pivot;
  });
  for(const s of [-1,1]){eye(body,s*.166,1.385,.365);ball(body,blush,s*.257,1.28,.327,.076,.044,.041);}
  ball(body,0xce887b,0,1.255,.42,.07,.052,.045);smile(body,0,1.19,.396);
  const satchel=group(body,-.29,.66,.24);satchel.rotation.z=-.18;
  block(satchel,0x3d7183,0,0,0,.448,.36,.19);
  block(satchel,0xffd98f,0,.036,.106,.314,.208,.046);
  const band=block(body,0x427286,0,.83,.307,.090,.57,.044);band.rotation.z=-.73;
  ball(body,light,0,.48,-.348,.149,.15,.147);
  return {legs:shoes(body,0x497989,.24),arms:arms(body,light,.35,1.02,.27),ears};
}
function robot(body){
  const orange=0xe69851,teal=0x567989;
  for(const s of [-1,1]){
    const tread=block(body,ink,s*.46,.247,0,.24,.46,1.27);
    ball(body,ink,s*.46,.24,.54,.119,.22,.18);
    for(let k=0;k<3;k++){
      const wheel=group(body,s*.585,.235,(k-1)*.41);wheel.rotation.z=Math.PI/2;
      tube(wheel,0xb1c2b3,0,0,0,.145,.041,.145);
      tube(wheel,orange,0,.028,0,.071,.04,.071);
    }
  }
  block(body,orange,0,.58,0,.816,.40,1.15);
  const boiler=tube(body,0xffbc65,0,.88,.105,.335,.83,.335);boiler.rotation.x=Math.PI/2;
  const rim=tube(body,teal,0,.89,.57,.319,.10,.319);rim.rotation.x=Math.PI/2;
  const head=group(body,0,1.24,-.09);
  block(head,teal,0,0,0,.81,.406,.58);
  block(head,0xc4e7d6,0,.009,.294,.59,.229,.038);
  eye(head,-.167,.01,.321,.061);eye(head,.167,.01,.321,.061);
  tube(head,ink,.248,.345,-.085,.037,.27,.037);
  ball(head,0xffdf7d,.248,.504,-.085,.105,.10,.10);
  for(const s of [-1,1])tube(body,0x5d6972,s*.30,1.109,-.45,.095,.51,.099);
  return {upper:head,legs:[],arms:[]};
}
function octopus(body){
  const violet=0xac78d3;
  const legs=Array.from({length:8},(_,i)=>{
    const foot=group(body,0,.23);
    foot.rotation.y=i*Math.PI/4;
    ball(foot,violet,0,-.04,.38,.155,.14,.39);
    ball(foot,0xef99c0,0,.06,.69,.121,.143,.14);
    for(let j=0;j<2;j++)ball(foot,0xffcbdf,0,.084,.48+j*.13,.064,.034,.058);
    return foot;
  });
  ball(body,violet,0,.70,0,.59,.53,.50);
  ball(body,0xd8a4de,0,.51,.367,.43,.261,.192);
  for(const s of [-1,1])eye(body,s*.206,.786,.462,.089);
  smile(body,0,.62,.546,.135);
  const cap=group(body,-.16,1.175);cap.rotation.z=.19;
  tube(cap,0x435680,0,-.028,0,.291,.077,.27);
  ball(cap,0x5976a2,0,.061,0,.238,.135,.22);
  ball(cap,0xffdc80,0,.055,.224,.076,.073,.045);
  return {legs,arms:[]};
}
function mole(body){
  const brown=0xa36558;
  ball(body,brown,0,.65,0,.48,.53,.41);
  ball(body,0x3a6270,0,.59,.285,.347,.35,.20);
  ball(body,brown,0,1.12,.086,.44,.324,.39);
  ball(body,0xdb9f83,0,1.049,.437,.256,.14,.168);
  ball(body,0xdd846e,0,1.112,.588,.09,.066,.046);
  for(const s of [-1,1])eye(body,s*.196,1.163,.403,.060);
  ball(body,0xeebb63,0,1.384,.038,.453,.194,.372);
  block(body,0xeebb63,0,1.338,.401,.63,.066,.228);
  const lamp=group(body,0,1.499,.296);
  block(lamp,0x5e7283,0,0,0,.19,.178,.161);
  ball(lamp,0xfff1cc,0,0,.092,.064,.064,.035);
  const hands=arms(body,brown,.42,.90,.24);
  const shovel=group(hands[1],.128,-.231,.14);shovel.rotation.z=-.42;
  tube(shovel,0xd69d64,0,.01,0,.043,.79,.044);
  ball(shovel,0x6b8fa1,0,-.413,.018,.189,.208,.073);
  return {legs:shoes(body,0x3b6171,.31),arms:hands};
}
function squirrel(body){
  const tawny=0xbf744c,wing=0xe9ad78;
  ball(body,tawny,0,.72,0,.35,.42,.30);
  ball(body,0xf3d6a9,0,.79,.269,.257,.31,.093);
  ball(body,tawny,0,1.285,.082,.336,.29,.36);
  const ears=[-1,1].map(s=>{
    const hinge=group(body,s*.22,1.50,.04);
    spike(hinge,tawny,0,.085,0,.117,.28,.093);
    spike(hinge,0xe5a082,0,.060,.065,.068,.163,.043);
    return hinge;
  });
  for(const s of [-1,1])eye(body,s*.146,1.315,.386,.062);
  ball(body,ink,0,1.225,.459,.067,.061,.048);
  const tail=group(body,.19,.69,-.29);tail.rotation.x=-.41;
  ball(tail,tawny,.11,.38,-.192,.261,.56,.222);
  ball(tail,0xe4a170,.17,.80,-.256,.212,.222,.205);
  const wings=[-1,1].map(s=>{
    const hinge=group(body,s*.28,1.02);
    const membrane=ball(hinge,wing,s*.31,-.17,-.026,.491,.118,.37);
    membrane.rotation.z=s*.36;
    ball(hinge,tawny,s*.65,-.135,.08,.138,.13,.133);
    return hinge;
  });
  ball(body,0x77c4cc,0,.966,.304,.262,.14,.054);
  return {legs:shoes(body,0x3c8190,.20),wings,ears,upper:tail};
}
function crane(body){
  const paper=0xffe7b7;
  const hull=ball(body,paper,0,.659,0,.316,.253,.441);
  hull.rotation.x=.21;
  const neck=group(body,0,.735,.229);neck.rotation.x=-.20;
  tube(neck,paper,0,.372,0,.085,.767,.087);
  ball(neck,paper,0,.795,.056,.191,.168,.223);
  const bill=spike(neck,0xe99c69,0,.76,.261,.117,.393,.11);bill.rotation.x=Math.PI/2;
  for(const s of [-1,1])eye(neck,s*.095,.834,.206,.042);
  const wings=[-1,1].map(s=>{
    const hinge=group(body,s*.264,.725);
    const shape=block(hinge,paper,s*.32,.04,-.073,.764,.075,.413);shape.rotation.y=s*.36;
    const stripe=block(hinge,0xe7927d,s*.49,.083,-.155,.469,.023,.113);stripe.rotation.y=s*.36;
    spike(hinge,0xfacb99,s*.67,.015,-.143,.263,.52,.109).rotation.z=-s*Math.PI/2;
    return hinge;
  });
  for(let i=0;i<3;i++)block(body,0xeeb898,(i-1)*.112,.68,-.49,.087,.087,.49).rotation.x=-.33;
  const legs=[-1,1].map(s=>{
    const leg=group(body,s*.161,.521);
    tube(leg,0xc4805e,0,-.216,0,.046,.447,.048);
    ball(leg,0xdc9268,0,-.42,.10,.10,.062,.19);
    return leg;
  });
  return {legs,wings,upper:neck,arms:[]};
}
function cactus(body){
  const green=0x76bb6c,dark=0x4c9d74;
  tube(body,0xcc795e,0,.266,0,.361,.492,.349);
  tube(body,0xf2a27c,0,.482,0,.401,.144,.390);
  ball(body,green,0,.97,0,.318,.596,.306);
  for(let i=0;i<7;i++){
    const t=i*Math.PI*2/7;
    ball(body,dark,Math.cos(t)*.234,1.003,Math.sin(t)*.237,.090,.43,.089);
  }
  for(const s of [-1,1]){
    eye(body,s*.147,1.125,.289,.062);
    ball(body,blush,s*.211,1.035,.282,.064,.035,.04);
  }
  smile(body,0,1.010,.309);
  const sides=[-1,1].map(s=>{
    const arm=group(body,s*.236,.886);
    arm.rotation.z=-s*.85;
    ball(arm,green,s*.16,.034,0,.218,.122,.13);
    ball(arm,green,s*.306,.16,0,.137,.252,.134);
    return arm;
  });
  const blossom=group(body,0,1.504);
  for(let j=0;j<5;j++){const a=j*1.256;ball(blossom,0xf3a1b2,Math.cos(a)*.11,0,Math.sin(a)*.11,.105,.074,.104);}
  ball(blossom,0xffdc7f,0,.053,0,.09,.07,.09);
  const drum=tube(body,0xda8666,0,.782,.349,.183,.211,.178);drum.rotation.x=.25;
  tube(body,0xffe2a5,0,.891,.318,.187,.059,.183).rotation.x=.25;
  return {legs:[],arms:sides};
}
function turtle(body){
  const blue=0x5499ac,green=0x83b9a2;
  ball(body,green,0,.463,.052,.525,.295,.62);
  ball(body,0x466c9b,0,.687,-.095,.547,.416,.583);
  for(let i=0;i<5;i++){
    const a=i*1.256;
    ball(body,0x79abd0,Math.cos(a)*.289,.929,Math.sin(a)*.296-.081,.171,.036,.156);
  }
  ball(body,0x9bd6cd,0,1.036,-.093,.19,.034,.19);
  ball(body,green,0,.609,.573,.278,.232,.285);
  const goggles=group(body,0,.695,.793);
  for(const s of [-1,1]){
    ball(goggles,0xffb96e,s*.124,0,0,.142,.103,.075);
    ball(goggles,0x385f82,s*.124,0,.052,.109,.076,.041);
    ball(goggles,0xd9f5df,s*.149,.017,.082,.036,.026,.012);
  }
  smile(body,0,.534,.839);
  const legs=[-1,1].flatMap(s=>[-1,1].map(z=>{
    const flipper=group(body,s*.36,.27,z*.34);
    const pad=ball(flipper,blue,s*.139,-.064,.05,.235,.116,.151);pad.rotation.y=s*.28;
    return flipper;
  }));
  return {legs,arms:[]};
}
export function athleteModel(parent,id){
  const root=group(parent),body=group(root);
  const rig=builders[id](body);
  body.traverse(node=>{if(node.isMesh){node.castShadow=true;node.receiveShadow=true;}});
  const shadow=ball(parent,0x375954,0,.020,0,.40,.015,.39);
  return{root,body,shadow,id,...rig};
}

export function poseAthlete(model,time,motion='idle',progress=0,winner=false){
  const moving=motion!=='idle',cycle=time*(model.id===1?20:13),swing=Math.sin(cycle);
  const lift=motion==='lift',recoil=motion==='recoil',dig=motion==='dig';
  model.body.position.y=winner?.26*Math.abs(Math.sin(time*5)):(moving?.05*Math.abs(swing):.023*Math.sin(time*2+model.id));
  model.body.rotation.x=moving?(lift?-.18:dig?.27:recoil?-.28:.10):0;
  model.body.rotation.z=winner?Math.sin(time*5)*.16:(recoil?.25*Math.sin(progress*Math.PI):swing*(moving?.055:.018));
  model.body.scale.set(1,dig?1-.24*Math.sin(progress*Math.PI):1,1);
  model.legs.forEach((leg,i)=>{leg.rotation.x=(i%2?1:-1)*(moving?.67*swing:.045*Math.sin(time*3+i));});
  model.arms?.forEach((arm,i)=>{
    arm.rotation.x=(i?1:-1)*(winner?Math.sin(time*6)*.50:moving?.67*swing:0);
    if(model.id!==6)arm.rotation.z=(i?1:-1)*(winner?2.12:lift?1.22:.24);
  });
  model.wings?.forEach((wing,i)=>{wing.rotation.z=(i?1:-1)*(moving?(lift?.58:.33)*swing:.10*Math.sin(time*3));});
  model.ears?.forEach((ear,i)=>{ear.rotation.x=(moving?.21:.07)*Math.sin(time*8+i);});
  if(model.upper)model.upper.rotation.y=Math.sin(time*3+model.id)*(moving?.20:.10);
}



