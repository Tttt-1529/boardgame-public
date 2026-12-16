// Original reaction designs, solely presentation. Adds to existing character
// expression/pose state. No material, GLB, property/seat, game state or timing edits.
import {angelCastRole} from './angel-expressive-rig.mjs';
const clip=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const n=(x,f=0)=>Number.isFinite(x)?x:f;
const smooth=x=>{const t=clip(x);return t*t*(3-2*t);};
const step=(p,a,b)=>smooth((p-a)/(b-a));
const beat=(p,a,b,c,d=b)=>step(p,a,b)*(1-step(p,d,c));
const mix=(a,b,t)=>a+(b-a)*t;
const types=new Set(['sun','fog','sprout']);
export const SPIRIT_FACE_STYLES=Object.freeze(['quiet-bow','quick-side-grin','visor-confirm','garden-side-smile']);
export function angelSpiritPlayerFace(base,{id,avatar,motion,effect,phase,bearing=0,reduced=false}={}){
 if(!base||reduced||!id||!effect||!types.has(effect.spirit)||(effect.target??effect.actor)!==id)return base;
 const p=clip(n(effect.phase,n(phase,0)));
 if(p===0||p===1)return base;
 const role=angelCastRole(avatar),heading=clip(n(bearing),-.96,.96);
 const facing=Math.abs(heading)>.07?Math.sign(heading):role===1?-1:1;
 const dusk=effect.spirit==='fog',gift=effect.spirit==='sprout';
 // Keep the signature but distinguish rain wariness and a more playful gift.
 const tone=dusk?.63:gift?.91:1,cheer=dusk?.36:gift?1.05:1;
 const r={...base,spiritFace:SPIRIT_FACE_STYLES[role],visorPulse:0};
 if(role===0){
  // Signal acceptance: first catches the outline, then has a long gentle,
  // symmetrical closed-eye dimple and dipped head before looking up again.
  const see=beat(p,.04,.19,.43,.29),bow=beat(p,.22,.42,.79,.56);
  r.nod=n(base.nod)+tone*.25*bow;
  r.yaw=n(base.yaw)+heading*.13*see;
  r.gaze=n(base.gaze)+heading*.22*see;
  r.lid=mix(n(base.lid,1),dusk?.55:.235,tone*bow);
  r.wink=n(base.wink)*(1-bow*.95);
  r.brow=n(base.brow)-.20*tone*bow;
  r.mouthX=n(base.mouthX,1)+.12*cheer*bow;
  r.mouthY=mix(n(base.mouthY,1),.78,cheer*bow*.85);
 }else if(role===1){
  // One brisk blink, a double-take, then a teasing wink/diagonal open grin.
  const blink=beat(p,.08,.14,.224,.169),peek=beat(p,.13,.31,.49,.38),grin=beat(p,.30,.52,.86,.66),wink=beat(p,.421,.503,.659,.55);
  r.nod=n(base.nod)-.13*tone*peek+.05*grin;
  r.yaw=n(base.yaw)+facing*.19*tone*peek;
  r.tilt=n(base.tilt)-facing*.24*tone*grin;
  r.gaze=n(base.gaze)+facing*.40*peek-facing*.32*grin;
  r.lid=mix(n(base.lid,1),.30,tone*blink)+.064*peek;
  r.wink=n(base.wink)+1.10*cheer*wink;
  r.brow=n(base.brow)+.29*tone*peek;
  r.mouthX=n(base.mouthX,1)+.23*cheer*grin;
  r.mouthY=n(base.mouthY,1)+.27*cheer*grin;
 }else if(role===2){
  // Visor lock: focus narrowly, open for a two-tick confirmation, give a short
  // mechanical nod. The pulse is exposed only as an optional local light knob.
  const focus=beat(p,.09,.31,.57,.44),tick1=beat(p,.34,.408,.489,.44),tick2=beat(p,.50,.561,.655,.592),affirm=beat(p,.47,.57,.78,.635);
  r.yaw=n(base.yaw)+heading*.22*focus;
  r.nod=n(base.nod)-.09*focus+.22*tone*affirm;
  r.gaze=n(base.gaze)+heading*.42*focus;
  r.lid=n(base.lid,1)-.22*tone*focus+.34*(tick1+tick2);
  r.wink=n(base.wink)*.30;r.brow=n(base.brow)+.10*affirm;
  r.mouthX=n(base.mouthX,1)+.05*cheer*affirm;
  r.mouthY=mix(n(base.mouthY,1),.83,affirm*.72);
  r.visorPulse=clip((.78*tick1+.98*tick2)*tone);
 }else {
  // Read in profile: an oblique, slow look into the pocket, a shallow
  // folded smile and a soft late squint (not the courier's closed eyes).
  const side=beat(p,.10,.35,.87,.63),smile=beat(p,.25,.56,.94,.72),agree=beat(p,.52,.69,.92,.80);
  r.yaw=n(base.yaw)+facing*.31*tone*side;
  r.tilt=n(base.tilt)+facing*.12*tone*side;
  r.nod=n(base.nod)+.075*tone*agree;
  r.gaze=n(base.gaze)+facing*.33*tone*side;
  r.lid=mix(n(base.lid,1),.61,smile*.88*tone);
  r.wink=n(base.wink)+.35*cheer*smile;
  r.brow=n(base.brow)+.13*side-.08*agree;
  r.mouthX=n(base.mouthX,1)+.17*cheer*smile;r.mouthY=mix(n(base.mouthY,1),.74,smile*.80*cheer);
 }
 r.yaw=clip(r.yaw,-.68,.68);r.gaze=clip(r.gaze,-1,1);r.nod=clip(r.nod,-.42,.47);r.tilt=clip(r.tilt,-.36,.36);
 r.lid=clip(r.lid,.21,1.14);r.wink=clip(r.wink,-.56,1.55);r.brow=clip(r.brow,-.42,.62);
 r.mouthX=clip(r.mouthX,.60,1.62);r.mouthY=clip(r.mouthY,.64,1.60);
 return r;
}
