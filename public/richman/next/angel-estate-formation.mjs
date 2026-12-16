import {parcelStand} from './angel-beat-runtime.mjs';
// Presentation on the real front stone apron. The four world slots do not
// change when a single player leaves a 4→3 crowd; this does not seat players
// on another tile or affect occupancy, hit testing or route choices.
const formation=Object.freeze([
 Object.freeze({x:-.57,z:.255,yaw:.22,row:'back'}),
 Object.freeze({x:-.216,z:.415,yaw:-.15,row:'front'}),
 Object.freeze({x:.212,z:.403,yaw:.17,row:'front'}),
 Object.freeze({x:.57,z:.263,yaw:-.22,row:'back'}),
]);
const MIN_STEP=1/240,MAX_STEP=.1;
const pilot=new Set([2,5,10,13]);
export function readableParcelStand(estate,players,tile,id,{reduced=false}={}){
 const fallback=parcelStand(estate,players,tile,id);
 if(reduced||!Number.isInteger(tile)||!(estate?.level>0)||players.length<3||players.length>4)return fallback;
 const peers=players.filter(p=>!p.bankrupt&&p.position===tile);
 const j=players.findIndex(p=>p.id===id),pilots=players.flatMap((p,i)=>pilot.has(p.avatar)?[i]:[]);
 if(pilots.length>1)return fallback;
 const index=pilots[0],inside=index===0?1:index===3?2:index;
 const adapted=j===index?inside:j===inside?index:j,place=formation[adapted];
 if(!place||peers.length<3||!peers.some(p=>p.id===id)||peers.some(p=>p.vehicle>=2||p.boss||p.id==='lord'))return fallback;
 return {...fallback,...place,...(j===index?{x:Math.sign(place.x)*.13,z:.308,yaw:-.10}:null)};
}
// On the same tile, resolve a harmless local shuffle without snapping when
// the formation collapses. On another tile or actual stride use the path.
export function blendAngelEstateStand(prior,next,tile,dt){
 if(!prior||prior.tile!==tile||(!prior.row&&!next.row&&!prior.blending)||!Number.isFinite(dt))return {...next,tile};
 const gap=Math.hypot(next.x-prior.x,next.z-prior.z);
 if(gap<.009)return {...next,tile};
 const k=Math.min(1,Math.max(MIN_STEP,Math.min(dt,MAX_STEP))*2.25/gap);
 return {...next,tile,x:prior.x+(next.x-prior.x)*k,z:prior.z+(next.z-prior.z)*k,blending:k<1};
}

export function angelPlotVisitors(g,tile){
 if(g?.mapId!=='angel'||g?.phase!=='playing'||g.motion||g.pending?.kind==='route'||g.pending?.kind==='robot'||!Number.isInteger(tile))return [];
 const rows=g.players.filter(p=>!p.bankrupt&&p.position===tile);
 return rows.length>=2?rows:[];
}
const intersects=(a,b)=>{
 if(!b||![b.x,b.y,b.width,b.height].every(Number.isFinite))return false;
 return a.x+a.width+3>b.x&&b.x+b.width+3>a.x&&a.y+a.height+3>b.y&&b.y+b.height+3>a.y;
};
export function placeAngelVisitorPing(point,viewport,protectedRects=[]){
 const {width:w,height:h}=viewport??{};
 if(!point||![point.x,point.y,w,h].every(Number.isFinite)||w<185||h<125||point.x<0||point.x>w||point.y<0||point.y>h)return null;
 const d=24,pref=point.x>w*.5?-1:1;
 for(const [x,y] of [[pref*25,-26],[-pref*25,-26],[pref*27,6],[-pref*27,6],[0,-38],[pref*35,-12],[-pref*35,-12],[pref*43,3],[-pref*43,3],[pref*39,-43],[-pref*39,-43],[pref*48,29],[-pref*48,29],[0,-52]]){
  const a={x:point.x+x-d/2,y:point.y+y-d/2,width:d,height:d};
  if(a.x<5||a.y<5||a.x+d>w-5||a.y+d>h-5||protectedRects.some(b=>intersects(a,b)))continue;
  const len=Math.hypot(x,y),f=Math.max(0,len-d*.5-3)/len;
  return {...a,wire:{x:point.x,y:point.y,angle:Math.atan2(y,x),length:len*f}};
 }
 return null;
}
