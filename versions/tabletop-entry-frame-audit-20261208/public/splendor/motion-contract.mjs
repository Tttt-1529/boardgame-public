import {CARDS} from './data.mjs';
import {choreography} from './choreography.mjs';
export const BLIND_RESERVE_SYNC_MS=650;
export const MOTION_MS=Object.freeze(Object.fromEntries(['take','double','buy','reserve','reserveBlind','return','noble','pass'].map(kind=>[kind,choreography({kind,chips:kind==='take'?['white','blue','green'].map(color=>({color,count:1,direction:'to-player'})):kind==='double'?[{color:'white',count:2,direction:'to-player'}]:[]}).duration])));
export function createMotion(before,after,id,action,now,serial){
 if(!MOTION_MS[action.type])return null;
 const a=before.players.find(p=>p.id===id),b=after.players.find(p=>p.id===id);if(!a||!b)return null;
 // This envelope is public to every seat. Blind reservations never carry a face.
 const card=action.type==='buy'&&b.cards.includes(action.card)?action.card:action.type==='reserve'&&Object.values(before.market).flat().includes(action.card)?action.card:null;
 const chips=['white','blue','green','red','black','gold'].flatMap(color=>{const delta=b.tokens[color]-a.tokens[color];return delta?[{color,count:Math.abs(delta),direction:delta>0?'to-player':'to-bank'}]:[];});
 const tier=card?CARDS[card].tier:null,index=tier?before.market[tier].indexOf(card):-1,refill=index>=0&&after.market[tier][index]?{tier,index,card:after.market[tier][index]}:null;
 const duration=choreography({kind:action.type,chips,refill}).duration;
 return{id:String(serial),actor:id,kind:action.type,card,tier:card?CARDS[card].tier:action.type==='reserveBlind'?action.tier:null,refill,noble:action.type==='noble'?action.noble:null,chips,startedAt:now,endsAt:now+duration,duration};
}
export function remainingMotion(motion,serverNow){return motion?Math.max(0,Math.min(motion.duration,motion.endsAt-serverNow)):0;}
export function trimTimeline(frames,fraction){
 const t=Math.max(0,Math.min(.999999,fraction));let i=0;while(i+1<frames.length&&frames[i+1].offset<=t)i++;
 const a=frames[i],b=frames[Math.min(i+1,frames.length-1)],p=b.offset===a.offset?0:(t-a.offset)/(b.offset-a.offset),first={offset:0};
 for(const k of ['x','y','scale','rotate','opacity'])if(a[k]!==undefined)first[k]=a[k]+((b[k]??a[k])-a[k])*p;
 return[first,...frames.filter(f=>f.offset>t).map(f=>({...f,offset:(f.offset-t)/(1-t)}))];
}
