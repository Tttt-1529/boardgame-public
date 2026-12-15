import {ball,block,group,hoop,spike,tube} from '../sports/model.mjs';
import {athleteModel as original,poseAthlete} from '../sports/rally-v33/rally-figures.mjs';
import {RACERS} from './roster.mjs';
export {poseAthlete};
const ink=0x27354b,cream=0xffedcd;
const animalMap={coach:31,copycat:26,flipflop:24,genius:9,hare:0,heckler:17,hypnotist:16,lackey:32,leaptoad:24,legs:14,loser:32,mastermind:26,party:2,rocket:1,scoocher:17,sisyphus:28,skipper:11,stickler:21,suckerfish:10};
function eyes(b,x=.16,y=1.35,z=.33){for(const sign of [-1,1]){ball(b,cream,sign*x,y,z,.10,.13,.045);ball(b,ink,sign*x,y,z+.045,.046,.067,.028);}}
function limbs(b,color){const legs=[-1,1].map(sign=>{const p=group(b,sign*.23,.33);block(p,ink,0,-.05,0,.12,.4,.13);ball(p,cream,0,-.23,.12,.19,.09,.27);return p;});const arms=[-1,1].map(sign=>{const p=group(b,sign*.4,.94);ball(p,color,0,-.12,0,.12,.3,.12);return p;});return{legs,arms};}
function human(b,color){ball(b,color,0,.76,0,.37,.48,.29);ball(b,cream,0,1.38,0,.34,.32,.31);eyes(b,.14,1.41,.28);return limbs(b,color);}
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
  }else Object.assign(model,human(b,color));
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
 b.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true;}});
 return model;
}
