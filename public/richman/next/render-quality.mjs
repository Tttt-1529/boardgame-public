// Client choice only; never changes game state or 2D SVG resolution.
export const GRAPHICS_KEY='richman-graphics';
export const GRAPHICS_NAMES=Object.freeze({auto:'自动平衡',standard:'标准（原生）',sharp:'清晰优先',speed:'性能优先'});
const LEVELS=[.68,.80,.92,1,1.12,1.25];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const cleanGraphics=key=>Object.hasOwn(GRAPHICS_NAMES,key)?key:'auto';
export function renderRatio(mode,dpr=1,scale=1,w=0,h=0){
 const density=clamp(Number.isFinite(dpr)&&dpr>0?dpr:1,.65,4);
 const budget=w*h>0?Math.sqrt(4_200_000/(w*h)):2.2;
 const target=mode==='sharp'?Math.min(2.2,density*1.55):mode==='speed'?Math.min(1.05,density*.80):mode==='standard'?Math.min(density,1.6):Math.min(1.85,density*scale);
 return Math.min(target,budget);
}
export function autoQuality(){
 let tier=3,samples=[],epoch=null,down=0,up=0,streakAt=-Infinity,queued=0;
 const quantile=(a,q)=>a[Math.max(0,Math.ceil(a.length*q)-1)];
 return {
  get scale(){return LEVELS[tier];},
  reset(){tier=3;samples=[];epoch=null;down=up=queued=0;streakAt=-Infinity;},
  sample(ms,eligible=true,safe=true){
   if(!eligible||!Number.isFinite(ms)||ms<5||ms>1600){samples=[];epoch=null;down=up=queued=0;return false;}
   if(safe&&queued&&tier+queued>=0&&tier+queued<LEVELS.length){
    tier+=queued;queued=0;samples=[];epoch=null;down=up=0;streakAt=-Infinity;return true;
   }
   if(epoch==null)epoch=0;
   ms=Math.min(ms,140);
   epoch+=ms;samples.push(ms);
   if(epoch<660||samples.length<7)return false;
   const a=samples.slice().sort((a,b)=>a-b),median=quantile(a,.5),p75=quantile(a,.75);
   streakAt=streakAt===-Infinity?0:streakAt+epoch;
   samples=[];epoch=null;
   if(median>20&&p75>24){down++;up=0;}
   else if(median<=17.5&&p75<=19){up++;down=0;}
   else{down=up=queued=0;}
   if(down>=2&&tier>0&&streakAt>=620)queued=-1;
   if(up>=4&&tier<LEVELS.length-1&&streakAt>=2400)queued=1;
   return false;
  }
 };
}
