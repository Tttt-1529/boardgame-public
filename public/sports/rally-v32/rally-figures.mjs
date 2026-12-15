import {ball,block,group,hoop,spike,tube} from '../model.mjs';

const ink=0x27354b,cream=0xffedcd, blush=0xf4988b;
const builders=[rabbit,robot,octopus,mole,squirrel,crane,cactus,turtle,kangaroo,owl,fish,otter,bat,fox,ostrich,chipmunk,jellyfish,seal,tern,rhino,firefly,penguin,goat,stoat,bootFrog,yak,civet,snail,beaver,crab,cheetah,gecko,dog,hummingbird,llama,elephant];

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

function kangaroo(body){
  const ochre=0xd99662,light=0xffd3a2;
  const tail=ball(body,ochre,0,.36,-.55,.16,.14,.66);tail.rotation.x=-.44;
  ball(body,ochre,0,.71,-.045,.355,.49,.37);
  ball(body,light,0,.66,.237,.27,.31,.13);
  ball(body,ochre,0,1.30,.12,.338,.31,.29);
  ball(body,light,0,1.18,.375,.205,.123,.17);
  ball(body,ink,0,1.24,.509,.084,.044,.046);
  const ears=[-1,1].map(side=>{
    const ear=group(body,side*.194,1.51,.085);
    ear.rotation.z=-side*.23;
    ball(ear,ochre,0,.25,0,.112,.325,.09);
    ball(ear,0xda8e82,0,.25,.065,.07,.251,.035);
    eye(body,side*.148,1.35,.375,.061);
    return ear;
  });
  for(const side of [-1,1])for(let i=0;i<4;i++)hoop(body,0xf1c765,side*.24,.16+i*.043,.02,.121,.121,.121).rotation.x=Math.PI/2;
  return {legs:shoes(body,0x768e96,.25),arms:arms(body,ochre,.29,.92,.22),ears};
}
function owl(body){
  const indigo=0x62579a,lavender=0xb29be3;
  ball(body,indigo,0,.67,0,.454,.62,.411);
  ball(body,lavender,0,.62,.32,.32,.35,.17);
  ball(body,indigo,0,1.29,.013,.46,.35,.37);
  const wings=[-1,1].map(s=>{
    const wing=group(body,s*.32,.92,.003);
    ball(wing,0x8c77bc,s*.13,-.23,.035,.18,.36,.16);
    eye(body,s*.17,1.38,.374,.09);
    ball(body,cream,s*.18,1.301,.318,.17,.15,.076);
    eye(body,s*.16,1.343,.397,.069);
    spike(body,indigo,s*.242,1.586,-.047,.132,.28,.109).rotation.z=-s*.27;
    return wing;
  });
  spike(body,0xf4bc54,0,1.151,.429,.086,.137,.092).rotation.x=2.8;
  for(let i=0;i<4;i++)ball(body,0xffdc96,(i%2-.5)*.22,.49-i*.064,.469,.047,.045,.021);
  return {wings,legs:shoes(body,0xe4aa5d,.19),arms:[]};
}
function fish(body){
  const aqua=0x48a9ae,green=0x89dbba;
  ball(body,aqua,0,.66,0,.46,.368,.522);
  ball(body,green,0,.50,.318,.372,.227,.269);
  const upper=group(body,0,.78,-.394);
  for(const s of [-1,1]){
    ball(upper,aqua,s*.217,.007,-.233,.29,.112,.29).rotation.y=s*.65;
    ball(body,0x5acfc2,s*.397,.60,.058,.212,.064,.218).rotation.z=s*.4;
    eye(body,s*.236,.758,.416,.084);
  }
  const rod=block(body,0x338e95,.06,1.136,.169,.043,.402,.043);rod.rotation.x=.58;
  ball(body,0xfff190,.06,1.293,.30,.12,.12,.12);
  smile(body,0,.55,.569);
  return {upper,legs:[],arms:[]};
}
function otter(body){
  const brown=0x9a6956,cocoa=0xc59872,creamFur=0xffe2b8;
  block(body,0xe2795e,0,.139,0,.54,.09,1.198);
  for(const x of [-.22,.22])for(const z of [-.38,.38])tube(body,0x406177,x,.093,z,.094,.095,.09).rotation.z=Math.PI/2;
  ball(body,brown,0,.47,-.46,.157,.099,.41).rotation.x=-.24;
  ball(body,brown,0,.66,0,.291,.423,.305);
  ball(body,0x72bfb4,0,.76,.162,.311,.264,.21);
  ball(body,cocoa,0,1.19,.092,.351,.289,.318);
  for(const s of [-1,1]){
    ball(body,brown,s*.25,1.41,.045,.123,.114,.084);
    eye(body,s*.146,1.224,.367,.064);
    ball(body,creamFur,s*.082,1.099,.394,.106,.084,.096);
  }
  ball(body,ink,0,1.155,.475,.089,.05,.046);
  tube(body,0x366e7d,0,1.405,.078,.31,.067,.29).rotation.z=-.14;
  return {legs:[],arms:arms(body,cocoa,.248,.85,.248)};
}
function bat(body){
  const navy=0x4b5590,blue=0x7c86bd;
  ball(body,navy,0,.72,0,.303,.377,.268);
  ball(body,blue,0,1.20,.074,.34,.272,.281);
  const wings=[-1,1].map(s=>{
    const wing=group(body,s*.252,.95,-.032);
    ball(wing,navy,s*.37,-.092,0,.56,.225,.069).rotation.z=s*.21;
    for(let i=0;i<3;i++)ball(wing,navy,s*(.19+i*.207),-.209+i*.061,.007,.124,.139,.071);
    spike(body,navy,s*.213,1.469,.055,.119,.389,.088).rotation.z=-s*.18;
    eye(body,s*.13,1.214,.328,.065);
    return wing;
  });
  const receiver=block(body,0x353b5c,0,.698,.279,.316,.291,.118);receiver.rotation.z=.09;
  ball(body,0xfed775,.064,.729,.349,.056,.059,.027);
  block(body,0xa9dedd,-.058,.699,.348,.089,.093,.018);
  block(body,cream,.124,.923,.277,.029,.284,.027).rotation.z=-.24;
  return {wings,legs:shoes(body,navy,.17),arms:[]};
}
function fox(body){
  const tawny=0xdd925a,pale=0xffe8ca;
  ball(body,tawny,0,.62,.007,.339,.422,.317);
  ball(body,pale,0,.645,.246,.241,.26,.115);
  ball(body,tawny,0,1.243,.075,.373,.30,.32);
  for(const s of [-1,1]){
    const ear=spike(body,tawny,s*.255,1.527,.048,.148,.391,.127);ear.rotation.z=-s*.29;
    spike(body,pale,s*.26,1.541,.135,.082,.225,.047).rotation.z=-s*.29;
    ball(body,pale,s*.129,1.153,.342,.149,.106,.113);
    eye(body,s*.15,1.251,.347,.062);
  }
  ball(body,ink,0,1.166,.451,.074,.046,.046);
  const upper=group(body,0,.49,-.217);
  ball(upper,tawny,-.21,.061,-.371,.259,.213,.479).rotation.y=.45;
  ball(upper,pale,-.38,.075,-.636,.191,.161,.24).rotation.y=.47;
  const timer=group(body,.266,.691,.244);timer.rotation.z=-.21;
  for(const side of [-1,1]){
    tube(timer,0x86705a,0,side*.151,0,.141,.049,.128);
    spike(timer,0xe5b35b,0,side*.064,0,.097,.144,.086).rotation.z=side===1?Math.PI:0;
  }
  return {upper,legs:shoes(body,0x725f75,.22),arms:arms(body,tawny,.276,.836,.232)};
}


function ostrich(body){
  const plumage=0x847491,legTint=0xd3a267,gold=0xeec37d;
  ball(body,plumage,0,.86,-.18,.41,.35,.54);
  const upper=group(body,0,1.07,.17);
  ball(upper,gold,0,.28,.017,.139,.42,.146).rotation.x=.17;
  ball(upper,cream,0,.635,.097,.242,.226,.227);
  ball(upper,0xe9956f,0,.575,.31,.139,.074,.128);
  const legs=[-1,1].map(side=>{
    const leg=group(body,side*.22,.76,-.041);
    tube(leg,legTint,0,-.30,0,.056,.59,.057);
    ball(leg,gold,0,-.587,.076,.138,.075,.252);
    eye(upper,side*.105,.681,.295,.052);
    const wing=ball(body,0xb299ad,side*.31,.919,-.32,.18,.177,.34);
    wing.rotation.z=side*.44;
    spike(upper,plumage,side*.116,.845,.052,.067,.188,.061).rotation.z=-side*.38;
    return leg;
  });
  const clock=tube(body,gold,-.312,1.022,.128,.158,.052,.151);
  clock.rotation.x=Math.PI/2;
  ball(body,cream,-.312,1.022,.175,.108,.1,.033);
  block(body,ink,-.312,1.059,.201,.017,.075,.016).rotation.z=-.41;
  return {upper,legs,arms:[]};
}
function chipmunk(body){
  const cinnamon=0xa26f81,light=0xfadbc4,coat=0x7564a8;
  ball(body,coat,0,.661,.028,.306,.417,.277);
  ball(body,light,0,.633,.238,.244,.277,.107);
  ball(body,cinnamon,0,1.209,.105,.351,.291,.28);
  for(const side of [-1,1]){
    ball(body,cinnamon,side*.249,1.426,.051,.129,.136,.098);
    ball(body,0xeeb1bc,side*.257,1.43,.129,.082,.079,.044);
    eye(body,side*.14,1.253,.350,.063);
    ball(body,light,side*.12,1.122,.363,.158,.105,.092);
  }
  ball(body,ink,0,1.172,.455,.074,.049,.053);
  const upper=group(body,0,.46,-.324);
  ball(upper,cinnamon,.11,.358,-.17,.239,.464,.219).rotation.z=-.28;
  ball(upper,light,.099,.379,-.341,.081,.37,.054).rotation.z=-.28;
  const box=group(body,0,.689,.352);box.rotation.x=.20;
  block(box,0x585181,0,0,0,.486,.296,.135);
  block(box,0xa4dec9,0,.009,.082,.371,.207,.048);
  block(box,0xf2efff,-.089,.044,.111,.11,.036,.014).rotation.z=.43;
  return {upper,legs:shoes(body,coat,.207),arms:arms(body,cinnamon,.264,.803,.216)};
}
function jellyfish(body){
  const aqua=0x8fdac9,mint=0xc9f3cc,teal=0x54a8aa;
  const upper=group(body,0,1.038);
  ball(upper,mint,0,.209,0,.48,.335,.43);
  tube(upper,aqua,0,-.022,0,.49,.12,.427);
  for(const side of [-1,1])eye(upper,side*.145,.159,.392,.06);
  smile(upper,0,.037,.438,.073);
  for(let i=0;i<6;i++){
    const axis=i*Math.PI/3,tubelet=group(body,.299*Math.cos(axis),1.006,.302*Math.sin(axis));
    tubelet.rotation.y=axis;
    for(let j=0;j<7;j++)
      ball(tubelet,i%2?aqua:teal,.064*Math.sin(j*.91+i),-.076*j,.054*Math.sin(j*.8),.078,.1,.076);
  }
  for(let i=0;i<3;i++)ball(body,mint,(i-1)*.247,.39+.139*(i%2),.495,.061,.066,.055);
  return {upper,legs:[],arms:[]};
}
function seal(body){
  const slate=0x839ebf,snow=0xd9edf1,hat=0x4f78a1;
  ball(body,slate,0,.506,-.09,.403,.327,.554);
  ball(body,snow,0,.568,.271,.306,.239,.27);
  const head=group(body,0,.877,.278);
  ball(head,slate,0,.13,0,.312,.285,.268);
  for(const side of [-1,1]){
    ball(head,snow,side*.091,.057,.233,.135,.111,.097);
    eye(head,side*.132,.189,.241,.064);
    for(let i=0;i<2;i++)ball(head,hat,side*(.13+.053*i),.039-.028*i,.305,.017,.017,.012);
  }
  ball(head,ink,0,.107,.317,.078,.05,.052);
  const cap=group(head,0,.332,-.016);cap.rotation.z=.27;
  tube(cap,hat,0,.078,0,.25,.155,.221);
  ball(cap,0xf1a176,0,.167,0,.069,.059,.062);
  block(cap,hat,0,.021,.179,.32,.047,.259);
  const whistle=tube(body,0xf0c184,0,.665,.529,.079,.207,.076);
  whistle.rotation.z=Math.PI/2;
  const arms=[-1,1].map(side=>{
    const flipper=group(body,side*.302,.534);
    ball(flipper,slate,side*.171,-.11,.163,.198,.088,.223).rotation.y=side*.58;
    ball(body,slate,side*.194,.282,-.528,.172,.085,.242).rotation.y=side*.37;
    return flipper;
  });
  return {upper:head,legs:[],arms};
}


function splitWings(body,height,color,reach){
  return [-1,1].map(side=>{
    const wing=group(body,side*.21,height);
    ball(wing,color,side*reach*.50,0,-.067,reach,.081,.201).rotation.y=side*.32;
    return wing;
  });
}
function hoof(body,color,x,z,height=.43){
  const leg=group(body,x,height,z);
  ball(leg,color,0,-height*.38,0,.098,height*.49,.111);
  block(leg,ink,0,-height*.75,.015,.176,height*.29,.22);
  return leg;
}
function sideEyes(head,y,z,spread,size=.059){
  for(const side of [-1,1])eye(head,side*spread,y,z,size);
}
function badgeStar(body,x,y,z,r=.09){
  for(let i=0;i<5;i++){
    const petal=group(body,x,y,z);
    petal.rotation.z=i*Math.PI*2/5;
    spike(petal,0xffd47a,0,r*.87,0,r*.47,r*1.33,.035);
  }
  ball(body,0xffd47a,x,y,z,r*.61,r*.61,.037);
}
function tern(body){
  ball(body,0xf3e5d6,0,.811,-.07,.25,.25,.50);
  ball(body,0x57949d,0,1.081,.282,.237,.225,.231);
  sideEyes(body,1.101,.499,.085,.045);
  spike(body,0xe3a85d,0,1.006,.514,.092,.365,.096).rotation.x=Math.PI/2;
  for(const s of [-1,1])spike(body,0x415b70,s*.096,.783,-.62,.081,.355,.096).rotation.x=-1.45;
  const wings=splitWings(body,1.03,0xa5cbd0,.51);
  for(const wing of wings)ball(wing,0xf3f4df,Math.sign(wing.position.x)*.68,.008,-.114,.212,.071,.123);
  const chart=group(body,0,.597,.383);chart.rotation.x=-.43;
  block(chart,0xeac885,0,0,0,.357,.215,.082);
  block(chart,0x65a6a6,0,0,.054,.265,.139,.019);
  badgeStar(chart,.058,.03,.078,.05);
  return {legs:shoes(body,0x577682,.121),arms:[],wings};
}
function rhino(body){
  const hide=0x927a83;
  ball(body,hide,0,.654,-.121,.482,.406,.536);
  const barrel=tube(body,0xb48162,0,.719,-.21,.438,.659,.422);barrel.rotation.x=Math.PI/2;
  for(const z of [-.378,-.05])hoop(body,0xefbf85,0,.738,z,.413,.413,.413);
  ball(body,hide,0,.817,.384,.349,.308,.33);
  const snout=ball(body,0xb19592,0,.667,.622,.306,.171,.218);
  spike(body,cream,0,.833,.78,.102,.363,.104).rotation.x=.50;
  sideEyes(body,.92,.646,.153,.057);
  for(const s of [-1,1])ball(body,hide,s*.22,1.075,.354,.101,.172,.087).rotation.z=-s*.55;
  return {legs:[-.28,.28].flatMap(x=>[-.36,.36].map(z=>hoof(body,hide,x,z,.421))),arms:[],upper:snout};
}
function firefly(body){
  ball(body,0x4b7692,0,.685,.09,.264,.317,.346);
  ball(body,0xd1d567,0,.607,-.377,.343,.263,.391);
  ball(body,0xf8ed8c,0,.617,-.560,.241,.195,.242);
  ball(body,0x535875,0,1.085,.231,.264,.218,.278);
  sideEyes(body,1.096,.486,.117,.057);
  for(const side of [-1,1]){
    block(body,0x4d6480,side*.13,1.295,.234,.029,.258,.029).rotation.z=-side*.49;
    ball(body,0xffe699,side*.187,1.411,.241,.065,.065,.065);
  }
  const wings=splitWings(body,.918,0xa9e1c9,.411);
  return {wings,legs:shoes(body,0x667484,.16),arms:[]};
}
function penguin(body){
  const navy=0x3e5b77;
  ball(body,navy,0,.67,0,.338,.537,.303);
  ball(body,cream,0,.668,.231,.268,.375,.12);
  ball(body,navy,0,1.278,0,.323,.282,.281);
  for(const s of [-1,1])ball(body,cream,s*.125,1.256,.214,.129,.182,.08);
  sideEyes(body,1.306,.298,.117,.061);
  spike(body,0xe8b065,0,1.177,.318,.1,.229,.087).rotation.x=Math.PI/2;
  tube(body,0xe48b75,0,.994,0,.293,.093,.268);
  block(body,0xe48b75,.218,.829,.21,.14,.306,.057).rotation.z=.19;
  for(const s of [-1,1])ball(body,navy,s*.307,.733,-.017,.094,.251,.114).rotation.z=-s*.44;
  return {legs:shoes(body,0xe2ac5c,.15),arms:[]};
}
function goat(body){
  const granite=0x8c819f;
  ball(body,granite,0,.622,-.173,.337,.39,.477);
  for(let i=0;i<4;i++)spike(body,[0x9b889e,0xb0a5ad,0x896f98,0xbeaeb4][i],(i%2-.5)*.39,.985,(i-1.7)*.128,.183,.361,.18);
  ball(body,0xc4b4bf,0,1.014,.273,.27,.318,.24);
  sideEyes(body,1.037,.484,.135);
  ball(body,0x62596c,0,.862,.499,.139,.075,.073);
  for(const s of [-1,1]){
    const horn=hoop(body,0xeed4b0,s*.238,1.267,.077,.174,.171,.171);
    horn.rotation.y=s*.44;
    spike(body,cream,s*.265,1.382,.21,.071,.194,.065).rotation.z=s*.36;
  }
  return {legs:[-.206,.206].flatMap(x=>[-.32,.28].map(z=>hoof(body,granite,x,z,.47))),arms:[]};
}
function stoat(body){
  ball(body,0xd58d63,0,.567,-.143,.262,.306,.569);
  ball(body,cream,0,.521,.041,.247,.188,.424);
  ball(body,0xde9f77,0,.917,.315,.229,.226,.237);
  sideEyes(body,.949,.515,.103,.056);
  for(const s of [-1,1])ball(body,0xbf785b,s*.154,1.107,.288,.083,.104,.074);
  ball(body,ink,0,.864,.551,.072,.048,.049);
  ball(body,0xb87054,0,.42,-.751,.105,.089,.414).rotation.x=.25;
  const clock=tube(body,0xf1c77c,.22,.652,.253,.143,.078,.14);clock.rotation.x=Math.PI/2;
  ball(body,cream,.22,.652,.3,.108,.103,.028);
  block(body,0xae6b60,.232,.689,.327,.025,.081,.016).rotation.z=-.28;
  return {legs:shoes(body,0x905768,.15),arms:[]};
}
function bootFrog(body){
  const green=0x8abb62,amber=0xf5bf65;
  ball(body,green,0,.623,0,.411,.3,.36);
  ball(body,0xd5eb9a,0,.584,.282,.313,.186,.121);
  const legs=[-1,1].map(s=>{
    ball(body,green,s*.25,.941,.112,.194,.217,.187);
    ball(body,cream,s*.251,.948,.276,.141,.154,.07);
    eye(body,s*.25,.948,.346,.066);
    const boot=group(body,s*.28,.268,.133);
    tube(boot,amber,0,.083,0,.146,.21,.142);
    ball(boot,amber,0,-.052,.101,.171,.127,.251);
    return boot;
  });
  smile(body,0,.698,.351,.151);
  block(body,amber,0,.712,-.203,.456,.404,.096);
  return {legs,arms:[]};
}
function yak(body){
  const wool=0xa37263;
  ball(body,wool,0,.692,-.144,.482,.421,.512);
  for(let i=0;i<5;i++)for(const s of [-1,1])
    ball(body,i%2?0xb88769:0x8e666c,s*.354,.57+.13*(i%2),(i-2)*.146,.174,.295,.161);
  ball(body,0x895e55,0,.93,.355,.327,.319,.301);
  for(const s of [-1,1])spike(body,cream,s*.339,1.159,.369,.082,.334,.082).rotation.z=-s*.665;
  sideEyes(body,1.027,.607,.132,.056);
  ball(body,0xd49e7d,0,.8,.622,.261,.144,.133);
  tube(body,0x637789,0,.645,.375,.216,.075,.203);
  spike(body,0xeec578,0,.489,.531,.13,.24,.126);
  return {legs:[-.27,.27].flatMap(x=>[-.34,.27].map(z=>hoof(body,wool,x,z,.43))),arms:[]};
}
function civet(body){
  const ochre=0xc68690,light=0xffdbc4;
  ball(body,ochre,0,.677,0,.315,.431,.295);
  ball(body,light,0,.634,.241,.249,.295,.117);
  ball(body,ochre,0,1.205,.053,.334,.303,.292);
  for(const s of [-1,1]){
    spike(body,ochre,s*.22,1.454,.025,.119,.206,.107).rotation.z=-s*.33;
    ball(body,0x76556a,s*.153,1.222,.302,.128,.122,.074);
    eye(body,s*.141,1.238,.371,.052);
  }
  ball(body,light,0,1.104,.349,.161,.084,.09);
  const upper=group(body,0,.48,-.347);
  for(let i=0;i<5;i++)
    ball(upper,i%2?0x82586c:ochre,.22*Math.sin(i*.6),.083*i,-.13*i,.156-i*.012,.147-i*.009,.148);
  ball(body,0xa6657d,.235,.585,.31,.183,.214,.115);
  badgeStar(body,.24,.601,.422,.067);
  return {upper,legs:shoes(body,0x765e7c,.194),arms:[]};
}
function snail(body){
  ball(body,0xd89a7e,0,.381,.043,.382,.228,.525);
  ball(body,0xca796c,0,.511,.48,.269,.257,.267);
  for(const s of [-1,1]){
    tube(body,0xdca382,s*.113,.741,.54,.045,.22,.045).rotation.z=-s*.26;
    eye(body,s*.148,.841,.583,.056);
  }
  const shell=group(body,0,.803,-.13);
  ball(shell,0xe1b284,0,0,0,.371,.425,.389);
  for(let i=0;i<28;i++){
    const a=i*Math.PI/10,r=.314-i*.0092;
    ball(shell,0xad7867,Math.cos(a)*r,Math.sin(a)*r,.347+(1-r)*.052,.033,.034,.05);
  }
  return {upper:shell,arms:[],legs:[]};
}
function beaver(body){
  const fur=0xae7b68;
  ball(body,fur,0,.657,0,.368,.497,.35);
  const tail=ball(body,0x835e67,0,.322,-.58,.247,.087,.521);tail.rotation.x=.14;
  block(body,0xb78b78,0,.407,-.61,.271,.032,.28).rotation.z=.13;
  ball(body,fur,0,1.207,.068,.35,.286,.299);
  for(const s of [-1,1])ball(body,fur,s*.233,1.418,.063,.109,.114,.077);
  sideEyes(body,1.251,.339,.151);
  ball(body,cream,0,1.11,.351,.186,.108,.122);
  ball(body,ink,0,1.164,.464,.075,.046,.045);
  for(const s of [-1,1])block(body,cream,s*.038,1.06,.456,.069,.102,.046);
  const lantern=group(body,.283,.666,.372);
  tube(lantern,0x68596d,0,-.131,0,.128,.045,.126);
  tube(lantern,0xf5d888,0,0,0,.102,.239,.103);
  spike(lantern,0x68596d,0,.175,0,.129,.152,.128);
  hoop(lantern,0xb39373,0,.256,0,.061,.061,.061);
  return {legs:shoes(body,0x895d67,.239),arms:[]};
}
function crab(body){
  const red=0xd67d75;
  ball(body,red,0,.583,0,.45,.285,.404);
  for(const s of [-1,1])for(let i=0;i<3;i++)
    ball(body,0xe5a589,s*(.31+i*.037),.346,(i-1)*.218,.264,.079,.084).rotation.z=s*.31;
  const arms=[-1,1].map(s=>{
    const lever=group(body,s*.397,.51,.203);
    ball(lever,red,s*.151,.12,.03,.172,.185,.18);
    ball(lever,red,s*.229,.195,.205,.096,.14,.12).rotation.z=s*.29;
    ball(lever,cream,s*.126,.219,.208,.059,.076,.059);
    return lever;
  });
  for(const s of [-1,1])tube(body,red,s*.153,.815,.201,.047,.289,.047).rotation.z=-s*.30;
  sideEyes(body,.95,.248,.196,.072);
  tube(body,0xe4bd73,0,.855,-.186,.153,.083,.153);
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2;
    block(body,0xe4bd73,Math.cos(a)*.153,.861,-.186+Math.sin(a)*.153,.084,.062,.084);
  }
  return {legs:[],arms};
}
function cheetah(body){
  const amber=0xe7a664;
  ball(body,amber,0,.641,-.149,.269,.291,.526);
  ball(body,amber,0,1.006,.347,.271,.25,.248);
  for(const s of [-1,1]){
    ball(body,amber,s*.18,1.212,.325,.094,.092,.069);
    eye(body,s*.112,1.047,.562,.053);
    for(let i=0;i<4;i++)ball(body,0x9d684e,s*.263,.671+.084*(i%2),-.464+i*.189,.039,.051,.049);
    block(body,0x945b56,s*.118,.945,.575,.021,.102,.023).rotation.z=-s*.27;
  }
  ball(body,cream,0,.918,.556,.164,.093,.093);
  ball(body,ink,0,.961,.636,.06,.04,.037);
  ball(body,amber,0,.435,-.798,.076,.089,.431).rotation.x=-.35;
  block(body,0xe77869,.24,.803,-.072,.055,.33,.04).rotation.x=.4;
  return {legs:[-.183,.183].flatMap(x=>[-.376,.223].map(z=>hoof(body,amber,x,z,.49))),arms:[]};
}
function gecko(body){
  const olive=0x9eb568;
  ball(body,olive,0,.457,-.173,.326,.256,.546);
  ball(body,0xbcd084,0,.592,.395,.339,.214,.312);
  for(const s of [-1,1]){
    ball(body,olive,s*.215,.792,.391,.131,.138,.119);
    eye(body,s*.224,.802,.485,.057);
  }
  ball(body,olive,0,.322,-.691,.102,.089,.455).rotation.z=-.11;
  const legs=[-.33,.33].flatMap(x=>[-.22,.252].map(z=>{
    const toe=group(body,x,.307,z);
    ball(toe,olive,0,0,.15,.115,.097,.222);
    ball(toe,0xd9d89a,0,-.04,.29,.13,.066,.093);
    return toe;
  }));
  const sack=ball(body,0xc69d6d,0,.761,-.191,.253,.199,.218);
  ball(body,0xe3c198,0,.935,-.203,.089,.079,.08);
  return {legs,arms:[],upper:sack};
}
function dog(body){
  const tan=0xc28965,blue=0x6b93bf;
  ball(body,tan,0,.601,-.105,.31,.32,.433);
  ball(body,blue,0,.665,-.17,.329,.211,.291);
  ball(body,tan,0,1.051,.259,.301,.252,.269);
  for(const s of [-1,1]){
    ball(body,0x8f6058,s*.24,.992,.221,.122,.233,.115);
    eye(body,s*.125,1.108,.48,.057);
  }
  ball(body,cream,0,.987,.505,.181,.105,.113);
  ball(body,ink,0,1.019,.61,.075,.051,.055);
  const cart=group(body,0,.284,-.721);
  block(cart,0x527991,0,-.001,0,.447,.305,.43);
  block(cart,0xf2c98b,0,.176,0,.384,.064,.382);
  for(const s of [-1,1])tube(cart,ink,s*.25,-.058,0,.156,.091,.156).rotation.z=Math.PI/2;
  return {legs:[-.212,.212].flatMap(x=>[-.32,.16].map(z=>hoof(body,tan,x,z,.41))),arms:[]};
}
function hummingbird(body){
  ball(body,0xa66c9b,0,.862,-.049,.232,.214,.389);
  ball(body,0xf1a895,0,.823,.184,.196,.15,.166);
  ball(body,0x96739e,0,1.071,.267,.211,.184,.204);
  sideEyes(body,1.092,.461,.093,.05);
  spike(body,ink,0,1.027,.551,.052,.449,.049).rotation.x=Math.PI/2;
  const wings=splitWings(body,1.041,0xdbabd9,.493);
  for(const s of [-1,1])ball(body,0x956f9e,s*.071,.847,-.461,.059,.051,.238).rotation.y=s*.33;
  const spinner=group(body,0,.793,.245);
  hoop(spinner,0xf2d095,0,0,0,.128,.128,.128);
  for(let i=0;i<3;i++){const blade=group(spinner);blade.rotation.z=i*Math.PI*2/3;ball(blade,0xdb9f7d,0,.071,0,.038,.083,.024);}
  return {wings,upper:spinner,legs:[],arms:[]};
}
function llama(body){
  const wool=0xddb88d;
  ball(body,wool,0,.685,-.13,.327,.348,.457);
  const neck=group(body,0,.83,.249);
  ball(neck,wool,0,.246,0,.155,.413,.151);
  ball(neck,cream,0,.597,.127,.242,.213,.201);
  sideEyes(neck,.629,.314,.101,.051);
  for(const s of [-1,1])ball(neck,wool,s*.131,.82,.078,.073,.169,.064).rotation.z=-s*.24;
  ball(neck,0xb38373,0,.516,.32,.111,.071,.074);
  block(body,0xb66d74,0,.733,-.18,.666,.228,.234);
  const mirror=group(body,.326,.79,-.17);mirror.rotation.y=.79;
  block(mirror,0xe1b47d,0,0,0,.297,.291,.082);
  block(mirror,0x9fc4bd,0,0,.067,.201,.198,.036);
  block(mirror,cream,-.017,.039,.096,.077,.023,.011).rotation.z=.44;
  return {upper:neck,legs:[-.213,.213].flatMap(x=>[-.351,.248].map(z=>hoof(body,wool,x,z,.508))),arms:[]};
}
function elephant(body){
  const lavender=0x948bb6;
  ball(body,lavender,0,.653,-.154,.425,.383,.535);
  const head=group(body,0,.946,.348);
  ball(head,lavender,0,.055,0,.351,.316,.315);
  const ears=[-1,1].map(s=>{
    const flap=group(head,s*.271,.012,-.054);
    ball(flap,lavender,s*.116,0,0,.223,.301,.101);
    ball(flap,0xe3adb8,s*.14,-.025,.075,.139,.215,.041);
    return flap;
  });
  sideEyes(head,.107,.284,.126,.056);
  for(let i=0;i<6;i++)
    ball(head,lavender,0,-.096-i*.068,.291+i*.053,.106-i*.007,.096-i*.006,.117-i*.007);
  block(body,0xc89d7b,0,.707,-.241,.814,.243,.384);
  block(body,cream,0,.811,-.161,.376,.039,.165);
  return {upper:head,ears,legs:[-.26,.26].flatMap(x=>[-.361,.244].map(z=>hoof(body,lavender,x,z,.459))),arms:[]};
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



