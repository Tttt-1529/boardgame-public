// Original tabletop foley. Editable modal banks and noise envelopes below.
// Pure mono render: no DOM, global PRNG, audio context, playback or music.
const tone=(at,d,level,hz,fall,hit=.005,slide=0)=>({shape:'modal',at,d,level,hz,fall,hit,slide});
const noise=(at,d,level,cut,body,fall,hit=.007,flutter=0)=>({shape:'surface',at,d,level,cut,body,fall,hit,flutter});
const wood=(at,level,detune=1)=>[
 tone(at,.080,level*.71,214*detune,32,.004,-10),tone(at,.065,level*.36,440*detune,51,.003),
 tone(at,.039,level*.16,755*detune,83,.002),noise(at,.036,level*.48,1700,280,90,.003)
];
const designs={
 dice:{label:'骰子敲桌',seconds:.235,layers:[...wood(.004,.44),...wood(.066,.28,1.15),...wood(.120,.17,1.09)]},
 purchase:{label:'纸契落印',seconds:.350,layers:[
  noise(.005,.123,.31,2100,610,15,.015,31), noise(.030,.108,.13,1270,405,18,.020,18),
  ...wood(.112,.39,.79),tone(.112,.10,.15,137,26,.005,-17),noise(.146,.112,.12,1050,270,24,.012,23)
 ]},
 fortune:{label:'晴铃短铃',seconds:.450,layers:[
  tone(.011,.42,.31,790,9,.008),tone(.011,.34,.115,1238,12,.008),
  tone(.013,.23,.041,1771,17,.010),tone(.013,.10,.030,2281,31,.008),
  noise(.007,.035,.075,1420,500,64,.010)
 ]},
 block:{label:'护盾轻挡',seconds:.280,layers:[
  tone(.009,.170,.20,431,20,.005,-12),tone(.009,.130,.115,658,29,.005,-20),
  tone(.012,.118,.085,990,29,.008,-30),noise(.006,.055,.17,1780,390,47,.006),
  tone(.068,.117,.21,166,25,.007,-19),noise(.065,.057,.10,990,190,40,.007)
 ]},
 launch:{label:'碰撞轻击',seconds:.260,layers:[
  tone(.006,.18,.32,128,22,.009,-42),tone(.006,.12,.167,222,38,.007,-41), tone(.009,.078,.088,430,42,.007,-52),
  noise(.004,.074,.42,1100,155,43,.009),noise(.043,.071,.13,850,98,34,.011)
 ]},
 sprout:{label:'芽芽展叶',seconds:.330,layers:[
  noise(.003,.150,.25,1940,290,12,.029,17),noise(.034,.110,.17,2570,730,24,.013,24),
  tone(.097,.134,.19,535,18,.010,-47),tone(.100,.083,.06,876,34,.008,-60),
  noise(.151,.145,.17,1750,510,20,.020,15)
 ]},
 fog:{label:'雾伞雨珠',seconds:.365,layers:[
  noise(.005,.315,.19,1230,198,8,.043,7),tone(.040,.107,.115,659,24,.012,-210),
  tone(.114,.097,.09,776,30,.010,-240),tone(.183,.079,.077,581,31,.008,-145),
  noise(.037,.083,.073,1250,230,24,.012)
 ]},
 remote:{label:'拨盘短扣',seconds:.194,layers:[
  noise(.008,.044,.094,1970,500,74,.007),tone(.009,.075,.112,580,30,.004,-65),
  ...wood(.047,.26,1.31),tone(.059,.105,.14,858,22,.008,-190),
  noise(.063,.075,.107,2310,580,39,.008)
 ]},
 debit:{label:'划出账筹',seconds:.205,layers:[
  noise(.002,.093,.210,1200,365,27,.007,17),tone(.003,.092,.20,343,23,.009,-325),
  ...wood(.061,.26,.92),tone(.069,.093,.121,198,23,.009,-40)
 ]},
 reward:{label:'补给铜珠',seconds:.258,layers:[
  tone(.005,.14,.21,478,16,.007,14),tone(.006,.094,.12,802,26,.007),
  tone(.081,.139,.18,625,16,.008,20),tone(.083,.10,.079,1160,23,.009),
  noise(.013,.055,.117,1760,610,65,.010)
 ]},
 build:{label:'微缩木檐到位',seconds:.189,layers:[
  ...wood(.004,.36,.70),tone(.011,.137,.16,173,23,.007,-66),
  noise(.039,.117,.192,985,326,18,.013),tone(.073,.072,.084,282,29,.014)
 ]}
};
for(const d of Object.values(designs)){d.layers.forEach(Object.freeze);Object.freeze(d.layers);Object.freeze(d);}
export const ANGEL_TABLE_FOLEY=Object.freeze(designs);
const alias=Object.freeze({'trap-hit':'launch',hit:'launch',shield:'block',sun:'fortune'});
const TAU=2*Math.PI;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function h(str){
 let x=2166136261;
 for(let i=0;i<str.length;i++)x=Math.imul(x^str.charCodeAt(i),16777619);
 return (x>>>0)||1;
}
const coeff=(hz,sr)=>1-Math.exp(-TAU*Math.max(5,Math.min(hz,sr*.38))/sr);
const soft=t=>t*t*(3-2*t);
const env=(t,l)=>{
 const a=soft(clamp(t/l.hit,0,1)),fade=soft(clamp((l.d-t)/Math.min(.028,l.d*.38),0,1));
 return a*fade*Math.exp(-l.fall*t);
};
export function renderAngelFoley(kind,{sampleRate=44100}={}){
 if(typeof kind!=='string')return new Float32Array(0);
 const key=Object.hasOwn(alias,kind)?alias[kind]:kind;
 if(!Object.hasOwn(designs,key))return new Float32Array(0);
 if(!Number.isFinite(sampleRate)||sampleRate<8000||sampleRate>192000)throw RangeError('Unsupported tabletop foley sample rate');
 const sr=Math.round(sampleRate),spec=designs[key],count=Math.round(sr*spec.seconds);
 const out=new Float32Array(count);
 for(const [n,l] of spec.layers.entries()){
  const start=Math.round(l.at*sr),end=Math.min(count,Math.ceil((l.at+l.d)*sr));
  let x=h(key+':'+n),cut=0,body=0;
  if(l.shape==='modal'){
   const f=Math.min(l.hz,sr*.4),cycle=(n%3)*.38;
   for(let i=start;i<end;i++){
    const t=(i-start)/sr,p=cycle+f*t+.5*l.slide*t*t;
    out[i]+=Math.sin(TAU*p)*l.level*env(t,l);
   }
  }else{
   const top=coeff(l.cut,sr),bottom=coeff(l.body,sr);
   for(let i=start;i<end;i++){
    x^=x<<13;x^=x>>>17;x^=x<<5;const white=(x>>>0)/2147483648-1;
    cut+=top*(white-cut);body+=bottom*(cut-body);
    const t=(i-start)/sr,print=l.flutter?(.75+.25*Math.sin(TAU*l.flutter*t)):1;
    out[i]+=(cut-body*.90)*l.level*env(t,l)*print;
   }
  }
 }
 // Cabinet coupling attenuates subsonic DC drift; smoothed terminal taper
 // ends in silence even after the filter. A gain cap (not sample clipping)
 // retains the transient's shape and amplitude ratios at every sample rate.
 let coupling=0,peak=0;const filter=coeff(24,sr),tail=Math.ceil(sr*.019);
 for(let i=0;i<count;i++){
  const raw=out[i];coupling+=filter*(raw-coupling);
  out[i]=(raw-coupling)*soft(clamp((count-1-i)/tail,0,1));
  peak=Math.max(peak,Math.abs(out[i]));
 }
 if(peak>.69){const gain=.69/peak;for(let i=0;i<out.length;i++)out[i]*=gain;}
 return out;
}
