import {ball,block,group,hoop,spike,tube} from '../../sports/model.mjs';
import {athleteModel as original,poseAthlete} from '../../sports/rally-v33/rally-figures.mjs';
import {RACERS} from './roster.mjs';
export {poseAthlete};
const ink=0x27354b,cream=0xffedcd;
const animalMap={coach:31,copycat:26,flipflop:24,genius:9,hare:0,heckler:17,hypnotist:16,lackey:32,leaptoad:24,legs:14,loser:32,mastermind:26,party:2,rocket:1,scoocher:17,sisyphus:28,skipper:11,stickler:21,suckerfish:10};
function eyes(b,x=.16,y=1.35,z=.33){for(const sign of [-1,1]){ball(b,cream,sign*x,y,z,.10,.13,.045);ball(b,ink,sign*x,y,z+.045,.046,.067,.028);}}
function limbs(b,color){const legs=[-1,1].map(sign=>{const p=group(b,sign*.23,.33);block(p,ink,0,-.05,0,.12,.4,.13);ball(p,cream,0,-.23,.12,.19,.09,.27);return p;});const arms=[-1,1].map(sign=>{const p=group(b,sign*.4,.94);ball(p,color,0,-.12,0,.12,.3,.12);return p;});return{legs,arms};}
function human(b,color,shape={}){
 const {width=1,height=1,skin=cream,hair=ink,coat=color}=shape;
 const torso=group(b,0,.76);
 ball(torso,coat,0,0,0,.35*width,.47*height,.28);
 ball(torso,0xf8dcb0,0,.13,.253,.18,.25,.044);
 block(torso,hair,0,-.17,.02,.50*width,.083,.54);
 ball(torso,0xffce73,0,-.17,.305,.083,.070,.045);
 const head=group(b,0,1.36);
 ball(head,skin,0,0,0,.32*width,.33*height,.31);
 ball(head,hair,0,.14,-.066,.324*width,.20,.269);
 for(const sign of [-1,1]){
   ball(head,skin,sign*.32*width,-.005,0,.075,.102,.078);
   ball(head,0xe59580,sign*.179,-.075,.28,.064,.036,.033);
 }
 ball(head,skin,0,-.029,.315,.065,.045,.048);
 ball(head,0x844c46,0,-.131,.293,.073,.027,.030);
 eyes(head,.135,.062,.276);
 return {...limbs(b,coat),upper:head};
}
const personStyle={
 alchemist:{width:.93,height:.99,skin:0xb87556,hair:0xe6d1ba,coat:0x478476},
 cheerleader:{width:.9,skin:0xecae84,hair:0x9e493f,coat:0xc65077},
 dicemonger:{width:1.17,height:.92,skin:0x936149,hair:0x392c4f,coat:0xb97143},
 duelist:{width:.86,height:1.09,skin:0xe3b093,hair:0x713951,coat:0x4762a5},
 hugebaby:{width:1.27,skin:0xf3c3aa,hair:0xdb9568,coat:0xa4cddd},
 magician:{width:.93,height:1.08,skin:0xad7253,hair:0x472956,coat:0x654487},
 romantic:{width:.86,skin:0xcd8861,hair:0x2b292d,coat:0xb93d67},
};
function shield(b,x,y,z,tone){
 const g=group(b,x,y,z);
 ball(g,0xe6b763,0,0,0,.25,.31,.054);
 ball(g,tone,0,0,.035,.206,.26,.048);
 ball(g,cream,0,0,.086,.075,.081,.035);
 return g;
}
function flag(b,x,y,z,tone){
 const g=group(b,x,y,z);
 tube(g,0xd5aa71,0,.16,0,.04,.98,.04);
 const banner=spike(g,tone,.21,.53,0,.203,.46,.038);
 banner.rotation.z=-Math.PI/2;
 return g;
}
export function athleteModel(parent,id){
 const role=RACERS[id].id,color=Number.parseInt(RACERS[id].color.slice(1),16);
 let model;
 if(role in animalMap){model=original(parent,animalMap[role]);model.id=id;}
 else{const root=group(parent),body=group(root),shadow=ball(parent,0x375954,0,.02,0,.4,.015,.39);model={root,body,shadow,id,legs:[],arms:[]};}
 const b=model.body;
 if(!(role in animalMap)){
  if(role==='banana'){
   for(let i=0;i<8;i++){const a=-.9+i*.25;ball(b,i===0||i===7?0x7b6840:0xffd25e,Math.cos(a)*.55-.3,.35+(a+.9)*.77,0,.19,.21,.18);}eyes(b,.10,1.15,.18);Object.assign(model,limbs(b,0xffd25e));
  }else if(role==='egg'){
   ball(b,cream,0,.9,0,.49,.75,.43);eyes(b,.17,1.06,.405);Object.assign(model,limbs(b,cream));
  }else if(role==='blimp'){
   ball(b,0xf5ab88,0,1.23,0,.8,.46,.41);for(const x of [-.32,.32])block(b,ink,x,.76,0,.03,.44,.03);block(b,0xb37358,0,.54,0,.49,.24,.29);eyes(b,.18,1.25,.39);model.legs=[];
  }else if(role==='baba'){
   block(b,0x9b705e,0,.89,0,.85,.73,.7);spike(b,0x658275,0,1.58,0,.75,.8,.62);block(b,cream,0,.93,.365,.25,.32,.045);Object.assign(model,limbs(b,0xc58d65));
  }else if(role==='gunk'){
   ball(b,0x9ed58b,0,.6,0,.64,.63,.5);for(let i=0;i<5;i++)ball(b,0x9ed58b,(i-2)*.24,.18,.1,.25,.23,.32);eyes(b,.18,.87,.46);
  }else if(role==='inchworm'){
   for(let i=0;i<6;i++)ball(b,0xb5d975,(i-2.5)*.22,.38+Math.sin(i*.7)*.21,0,.22,.25,.23);ball(b,0xc8e88c,.62,.78,0,.31,.34,.3);const h=group(b,.62,-.45);eyes(h,.10,1.3,.27);
  }else if(role==='mouth'){
   ball(b,0xab91cc,0,.82,0,.66,.73,.49);ball(b,ink,0,.83,.439,.47,.43,.08);for(let i=0;i<5;i++){spike(b,cream,(i-2)*.16,1.12,.50,.09,.19,.06).rotation.z=Math.PI;spike(b,cream,(i-2)*.16,.50,.50,.09,.19,.06);}eyes(b,.28,1.37,.35);Object.assign(model,limbs(b,0xab91cc));
  }else if(role==='thirdwheel'){
   hoop(b,0x7ab4ad,0,.82,0,.52,.52,.52).rotation.x=Math.PI/2;ball(b,cream,0,1.58,0,.28,.28,.27);eyes(b,.10,1.59,.25);Object.assign(model,limbs(b,color));
  }else if(role==='twin'){
   for(const x of [-.29,.29]){const twin=group(b,x,0);twin.scale.setScalar(.72);human(twin,0xeea3ac);}model.legs=[];
  }else if(role==='centaur'){
   ball(b,0xbd8769,0,.58,0,.44,.35,.64);for(const x of [-.28,.28])for(const z of [-.37,.37]){const leg=group(b,x,.3,z);block(leg,0xbd8769,0,-.08,0,.13,.5,.13);model.legs.push(leg);}const upper=group(b,0,.47,.23);upper.scale.setScalar(.7);human(upper,0xddb5a5);
  }else Object.assign(model,human(b,color,personStyle[role]));
 }
 if(role==='alchemist'){tube(b,0x89d4bb,.36,1.23,.28,.14,.38,.24);ball(b,0x65bbb3,.36,1.07,.28,.22,.2,.2);}
 if(role==='cheerleader'){for(const x of [-.53,.53])for(let i=0;i<6;i++)spike(b,0xffcc75,x+Math.sin(i)*.13,1+Math.cos(i)*.13,.1,.08,.3,.08);}
 if(role==='coach'){block(b,0x2c6879,0,.92,.35,.24,.28,.03);ball(b,cream,.28,1.16,.39,.07,.07,.08);}
 if(role==='dicemonger'){block(b,cream,.37,1.17,.33,.38,.38,.38);for(const x of [-.1,.1])for(const y of [-.1,.1])ball(b,ink,.37+x,1.17+y,.53,.035,.035,.02);}
 if(role==='duelist'){tube(b,cream,.47,1.44,.12,.025,.91,.025);block(b,0xe7bb64,.47,1.04,.12,.38,.05,.10);}
 if(role==='genius'||role==='stickler'){for(const x of [-.13,.13]){const o=hoop(b,ink,x,1.42,.39,.13,.13,.13);o.rotation.x=Math.PI/2;}}
 if(role==='hugebaby'){ball(b,cream,0,1.48,0,.47,.44,.4);block(b,0xa4cddd,0,.87,.28,.28,.31,.04);ball(b,0xe9a5a5,0,1.34,.44,.10,.10,.05);}
 if(role==='magician'){tube(b,ink,0,1.74,0,.26,.46,.26);tube(b,ink,0,1.53,0,.42,.055,.42);block(b,0xe3a1bc,0,1.62,.24,.48,.09,.04);}
 if(role==='mastermind'){ball(b,0xb39be4,.40,.92,.31,.24,.24,.24);hoop(b,cream,.40,.92,.31,.25,.25,.25);}
 if(role==='rocket'){for(const x of [-.22,.22]){tube(b,0xcc6c57,x,.9,-.33,.16,.65,.16);spike(b,0xffc967,x,.42,-.33,.12,.35,.12).rotation.z=Math.PI;}}
 if(role==='romantic'){for(const x of [-.12,.12])ball(b,0xef8d9f,x,1.85,0,.19,.19,.12);spike(b,0xef8d9f,0,1.65,0,.26,.36,.12).rotation.z=Math.PI;}
 if(role==='sisyphus')ball(b,0x9b9a95,.48,.63,.20,.49,.49,.49);
 if(role==='skipper'){block(b,cream,0,1.6,0,.51,.13,.42);block(b,0x536b9b,0,1.68,0,.28,.07,.28);}
 if(role==='stickler')block(b,0xe5be71,.45,.92,.25,.11,1.2,.07);
 if(role==='party'){spike(b,0xffc367,0,1.6,0,.29,.71,.29);ball(b,0xf2a5bd,0,1.99,0,.10,.10,.10);}
 if(role==='alchemist'){
   const belt=group(b,-.34,.73,.22);belt.rotation.z=-.27;
   tube(belt,0xdfbd86,0,.08,0,.10,.16,.09);
   ball(belt,0x80d5bf,0,-.034,0,.13,.16,.12);
 }
 if(role==='copycat'){
   const mirror=shield(b,.44,1.08,.28,0x82c8c6);
   mirror.rotation.y=-.45;
 }
 if(role==='flipflop')flag(b,-.36,.93,-.23,0xe0ad54);
 if(role==='leaptoad'){
   for(const sign of [-1,1])ball(b,0x6ab889,sign*.30,.095,.17,.24,.072,.34);
   ball(b,0xffc14f,0,1.49,0,.28,.094,.25);
 }
 if(role==='hypnotist'){
   const ring=hoop(b,0xe1bbed,0,1.53,0,.38,.38,.38);
   ring.rotation.x=Math.PI/2;
   for(let i=0;i<6;i++)ball(b,0xe8bb70,Math.sin(i*Math.PI/3)*.38,1.53,Math.cos(i*Math.PI/3)*.38,.056,.056,.056);
 }
 if(role==='heckler'){
   const speaker=spike(b,0xc88959,.37,1.11,.28,.19,.38,.19);
   speaker.rotation.z=-1.03;
 }
 if(role==='lackey'){
   const broom=group(b,-.43,.75,.11);broom.rotation.z=-.26;
   tube(broom,0x9b6848,0,.17,0,.052,1.15,.052);
   for(let i=0;i<7;i++)spike(broom,0xd39e52,(i-3)*.045,-.4,.01,.043,.32,.065);
 }
 if(role==='loser'){
   ball(b,0xf0bf88,0,1.50,.10,.35,.14,.29);
   ball(b,0xf7d695,.13,1.48,.34,.21,.049,.19);
   shield(b,-.35,.77,.28,0x7695be).rotation.z=.31;
 }
 if(role==='scoocher'){
   const board=block(b,0xf7b95d,0,.048,.03,.81,.065,.45);board.rotation.y=.22;
   for(const x of [-.23,.23])for(const z of [-.16,.23])ball(b,ink,x,.065,z,.10,.10,.10);
 }
 if(role==='suckerfish'){
   for(const x of [-.25,.25])ball(b,0x70e4d1,x,.73,.34,.14,.061,.14);
   for(let i=0;i<4;i++)ball(b,0x96e3d4,.26,.42+i*.17,-.21,.055,.057,.07);
 }
 if(role==='blimp'){
   for(const s of [-1,1]){
     ball(b,0xfcdf9b,0,1.24,s*.35,.62,.23,.074);
     block(b,0xc86163,-.62,1.28,s*.30,.25,.085,.29);
   }
   hoop(b,0xf7bf79,0,.48,0,.27,.27,.27).rotation.x=Math.PI/2;
 }
 if(role==='inchworm'){
   for(const s of [-1,1]){
     const feeler=group(b,.64+s*.095,1.03,.035);feeler.rotation.z=s*.26;
     tube(feeler,0x547350,0,.126,0,.023,.30,.023);
     ball(feeler,0xffd571,0,.278,0,.057,.053,.055);
   }
 }
 if(role==='egg'){
   for(let i=0;i<7;i++)ball(b,0xf3ba90,Math.cos(i*2.4)*.39,.53+(i%3)*.23,Math.sin(i*2.4)*.36,.056,.073,.022);
 }
 if(role==='banana')block(b,0x68a486,.19,.69,.20,.235,.087,.08).rotation.z=.31;
 if(role==='centaur')shield(b,-.27,.95,.36,0xa65564).scale.setScalar(.69);
 if(role==='duelist')shield(b,-.39,.84,.27,0x5e8aa3).scale.setScalar(.8);
 if(role==='skipper')flag(b,.42,1.04,-.03,0x55aeb0);
 if(role==='sisyphus'){
   for(let i=0;i<3;i++)ball(b,0xbbb7a9,.42+Math.cos(i*2)*.24,.63+Math.sin(i*2)*.24,.61,.095,.054,.031);
 }
 b.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true;}});
 return model;
}
