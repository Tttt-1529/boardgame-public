export const SIDE=5, HALF_LIMIT=30;
export const FLOWERS=['露铃','绯萼','金盏'];
export const CELL_COUNT=SIDE*SIDE;
export const validCell=i=>Number.isInteger(i)&&i>=0&&i<CELL_COUNT;
export const flower=i=>(Math.floor(i/SIDE)+2*(i%SIDE))%3;
export function neighbors(i){
 if(!validCell(i))return [];
 const r=Math.floor(i/SIDE),c=i%SIDE,out=[];
 for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++)
  if((dr||dc)&&r+dr>=0&&r+dr<SIDE&&c+dc>=0&&c+dc<SIDE)out.push((r+dr)*SIDE+c+dc);
 return out;
}
const ADJ=Array.from({length:CELL_COUNT},(_,i)=>neighbors(i));
const blocked=(g,i)=>g.crews.some(c=>c.includes(i));
const blooms=(g,seat)=>g.players[seat].blooms;
const freshFlower=(g,seat,to)=>g.ground[to].h===3&&!blooms(g,seat).includes(flower(to));
const drains=(g,seat,i)=>!g.players[seat].gated&&g.ground[i].h>=2&&!g.ground[i].gate;
export function cultivations(g,seat,to,from=null){
 if(!validCell(to))return [];
 const occupied=i=>i===from&&from!==null?false:blocked(g,i);
 const out=[];
 for(const at of ADJ[to]){
  if(occupied(at)||g.ground[at].gate)continue;
  if(g.ground[at].h<3)out.push({kind:'raise',at});
  if(drains(g,seat,at))out.push({kind:'gate',at});
 }
 return out;
}
export function walks(g,seat){
 const out=[];
 for(const from of g.crews[seat])for(const to of ADJ[from]){
  if(blocked(g,to)||g.ground[to].gate||g.ground[to].h>g.ground[from].h+1)continue;
  // Completing the flower set immediately closes the garden; otherwise a two-stage turn must be possible.
  if((freshFlower(g,seat,to)&&blooms(g,seat).length===2)||cultivations(g,seat,to,from).length)
   out.push({kind:'walk',from,to});
 }
 return out;
}
export function legal(g,seat){
 if(!g||g.phase!=='playing'||g.active!==seat)return [];
 return g.step==='walk'?walks(g,seat):cultivations(g,seat,g.moved);
}
function startPattern(seed){
 const n=Number.isInteger(seed)?Math.abs(seed)%2:Math.floor(Math.random()*2);
 // Both patterns are invariant under seat exchange (180-degree rotation).
 const raised=n===0?[[6,1],[8,1],[11,2],[12,1],[13,2],[16,1],[18,1]]:
 [[2,1],[6,1],[7,2],[10,1],[14,1],[17,2],[18,1],[22,1]];
 return {n,ground:Array.from({length:CELL_COUNT},(_,i)=>({h:raised.find(([j])=>j===i)?.[1]??0,gate:false}))};
}
export function initial({first=0,seed=undefined,names=['青砾','铜露']}={}){
 const {n,ground}=startPattern(seed);
 return {v:1,layout:n,phase:'playing',step:'walk',active:first,first,moved:null,n:0,turns:0,ground,
  crews:[[5,15],[19,9]],players:[0,1].map(i=>({name:names[i],blooms:[],gated:false})),notes:[],finish:null};
}
function stop(g,reason,winner=null){
 const scores=g.players.map(p=>p.blooms.length), elevations=g.crews.map(crew=>crew.reduce((n,c)=>n+g.ground[c].h,0));
 if(reason==='rain'){
  winner=scores[0]===scores[1]?(elevations[0]===elevations[1]?null:elevations[0]>elevations[1]?0:1):scores[0]>scores[1]?0:1;
 }
 g.finish={reason,winner,scores,elevations};g.phase='finished';g.step='closed';g.moved=null;
}
export function move(g,seat,action){
 const p=legal(g,seat).find(x=>x.kind===action?.kind&&(x.kind==='walk'?x.from===action.from&&x.to===action.to:x.at===action.at));
 if(!p)throw Error('当前不能这样行动，请选择标亮的位置。');
 const s=structuredClone(g);s.n++;
 const note={...p,seat,n:s.n};
 if(p.kind==='walk'){
  const pos=s.crews[seat].indexOf(p.from);s.crews[seat][pos]=p.to;s.moved=p.to;
  if(freshFlower(s,seat,p.to)){note.bloom=flower(p.to);s.players[seat].blooms.push(note.bloom);}
  if(s.players[seat].blooms.length===3){s.turns++;stop(s,'bouquet',seat);}
  else s.step='cultivate';
 }else{
  if(p.kind==='raise')s.ground[p.at].h++;
  else{s.ground[p.at].gate=true;s.players[seat].gated=true;}
  note.height=s.ground[p.at].h;s.turns++;s.moved=null;
  if(s.turns>=HALF_LIMIT)stop(s,'rain');
  else{
   s.active=1-seat;s.step='walk';
   if(!walks(s,s.active).length)stop(s,'no-path',seat);
  }
 }
 s.notes.push(note);
 if(s.notes.length>14)s.notes.shift();
 return s;
}
export function visible(g,seat){
 return {...structuredClone(g),legal:legal(g,seat)};
}
