export const ROWS=5, COLS=6, SQUARES=ROWS*COLS, BEATS=3, MAX_ROUNDS=12;
export const DIR=Object.freeze({N:'上',E:'右',S:'下',W:'左',H:'停'});
export const ARROWS=Object.freeze({N:'↑',E:'→',S:'↓',W:'←',H:'•'});
const delta={N:[-1,0],E:[0,1],S:[1,0],W:[0,-1],H:[0,0]};
const opposite={N:'S',S:'N',W:'E',E:'W'};
const mirror={N:'N',S:'S',W:'E',E:'W'};
const card=['N','E','S','W'];
const command=x=>typeof x==='string'&&Object.hasOwn(DIR,x);
const rect=i=>[Math.floor(i/COLS),i%COLS];
const id=(r,c)=>r*COLS+c;
const flip=i=>{const [r,c]=rect(i);return id(r,COLS-1-c);};
const cell=i=>Number.isInteger(i)&&i>=0&&i<SQUARES;
const palette={
 walls:[4,7,13,16,22,25],
 belts:{1:'E',3:'W',9:'E',11:'S',18:'N',20:'W',26:'E',28:'W'},
 homes:[6,23],
 marks:[[8,14],[21,15]]
};
function layout(n){
 return n===0?structuredClone(palette):{
  walls:palette.walls.map(flip).sort((a,b)=>a-b),
  belts:Object.fromEntries(Object.entries(palette.belts).map(([i,d])=>[flip(Number(i)),mirror[d]])),
  homes:palette.homes.map(flip),marks:palette.marks.map(q=>q.map(flip))
 };
}
export const stage=g=>g.phase==='run'?'G'+g.round:null;
export function initial({seed=undefined,first=0,names=['青铜机匠','银釉机匠']}={}){
 const pick=(Number.isInteger(seed)?Math.abs(seed)%2:crypto.getRandomValues(new Uint8Array(1))[0]%2)^first;
 const map=layout(pick);
 return {v:1,first,layout:pick,map,phase:'run',round:0,seq:0,positions:[...map.homes],stamps:[[],[]],
  pending:[null,null],players:names.map(name=>({name})),history:[],last:null,finish:null};
}
function step(map,i,d){
 if(!cell(i)||!command(d))throw Error('指令或起点不对。');
 if(d==='H')return i;
 const [r,c]=rect(i),[dy,dx]=delta[d],nr=r+dy,nc=c+dx,p=id(nr,nc);
 return nr<0||nr>=ROWS||nc<0||nc>=COLS||map.walls.includes(p)?i:p;
}
export function belt(map,i,round){
 const turn=map.belts[i];return !turn?'H':round%2===0?turn:opposite[turn];
}
export function pair(map,starts,dirs){
 const wants=starts.map((p,i)=>step(map,p,dirs[i]));
 const blocks=wants.map((p,i)=>p===starts[i]&&dirs[i]!=='H'?'wall':null);
 if(wants[0]===starts[1]&&wants[1]===starts[0])
  return {cells:[...starts],blocks:['swap','swap']};
 if(wants[0]===wants[1]){
  if(wants[0]===starts[0])blocks[1]='occupied';
  else if(wants[1]===starts[1])blocks[0]='occupied';
  else blocks[0]=blocks[1]='same';
  return {cells:[...starts],blocks};
 }
 return {cells:wants,blocks};
}
export function forecast(map,start,round,cmds){
 let from=start;
 return cmds.map(d=>{
  const mid=step(map,from,d),bd=belt(map,mid,round),to=step(map,mid,bd);
  const p={from,mid,to,command:d,belt:bd};from=to;return p;
 });
}
function distance(map,at,targets){
 let t=0,wave=[at],seen=new Set(wave);
 while(wave.length){
  if(wave.some(i=>targets.includes(i)))return t;
  const a=[];
  for(const i of wave)for(const d of card){
   const p=step(map,i,d);if(seen.has(p))continue;
   seen.add(p);a.push(p);
  }
  wave=a;t++;
 }
 return null;
}
const missing=(g,i)=>g.map.marks[i].filter(q=>!g.stamps[i].includes(q));
function close(g,reason,winning=[]){
 const counts=g.stamps.map(x=>x.length);
 const distances=g.positions.map((x,i)=>distance(g.map,x,missing(g,i).length?missing(g,i):[g.map.homes[i]]));
 const d=distances.map(x=>x===null?999:x);
 const winner=reason==='returned'?(winning.length===1?winning[0]:null):
  counts[0]!==counts[1]?(counts[0]>counts[1]?0:1):d[0]===d[1]?null:d[0]<d[1]?0:1;
 g.phase='finished';g.finish={reason,winner,counts,distances,rounds:g.round};
}
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
export function move(g,seat,a){
 const cards=a?.cmds;
 if(g.phase!=='run'||a?.kind!=='program'||a.stage!==stage(g)||!Array.isArray(cards)||cards.length!==BEATS||!cards.every(command))throw Error('需要为这一轮排列三拍有效指令。');
 if(g.pending[seat]!==null){
  if(same(g.pending[seat],cards))return g;
  throw Error('这一轮已封签，须等双方运行后才可重编。');
 }
 const s=structuredClone(g);s.pending[seat]=[...cards];s.seq++;
 if(!s.pending.every(Boolean))return s;
 const frame={round:s.round,commands:structuredClone(s.pending),starts:[...s.positions],beats:[]};
 for(let i=0;i<BEATS;i++){
  const starts=[...s.positions],commanded=s.pending.map(q=>q[i]);
  const driven=pair(s.map,starts,commanded),mid=driven.cells;
  const beltDirs=mid.map(x=>belt(s.map,x,s.round)),rolled=pair(s.map,mid,beltDirs);
  s.positions=rolled.cells;
  const stamp=s.positions.map((p,j)=>{
   if(!s.map.marks[j].includes(p)||s.stamps[j].includes(p))return null;
   s.stamps[j].push(p);return p;
  });
  frame.beats.push({starts,mid:[...mid],ends:[...s.positions],commanded,beltDirs,blocked:driven.blocks,beltBlocked:rolled.blocks,stamp});
  if(s.positions.some((p,j)=>s.stamps[j].length===s.map.marks[j].length&&p===s.map.homes[j]))break;
 }
 const winning=s.positions.flatMap((p,i)=>s.stamps[i].length===s.map.marks[i].length&&p===s.map.homes[i]?[i]:[]);
 s.pending=[null,null];s.round++;s.last=frame;
 s.history.push({round:frame.round,stamps:s.stamps.map(x=>x.length),beats:frame.beats.length});
 if(winning.length)close(s,'returned',winning);
 else if(s.round>=MAX_ROUNDS)close(s,'timeout');
 return s;
}
export function visible(g,seat){
 return {phase:g.phase,stage:stage(g),round:g.round,layout:g.layout,seq:g.seq,positions:[...g.positions],
  map:structuredClone(g.map),stamps:structuredClone(g.stamps),players:structuredClone(g.players),
  ready:g.pending.map(x=>x!==null),ownPending:g.pending[seat]===null?null:[...g.pending[seat]],
  last:structuredClone(g.last),finish:structuredClone(g.finish),history:structuredClone(g.history)};
}
