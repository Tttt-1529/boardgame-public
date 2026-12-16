export const COLORS=[
 {id:'blue',name:'深蓝',icon:'◆'}, {id:'yellow',name:'明黄',icon:'✦'}, {id:'red',name:'朱红',icon:'●'},
 {id:'dark',name:'墨黑',icon:'▦'}, {id:'cyan',name:'浅蓝',icon:'≈'}];
export const PENALTIES=[1,1,2,2,2,3,3], FACTORIES={2:5,3:7,4:9}, MARKER='first';
const ids=COLORS.map(c=>c.id);
const allTiles=()=>ids.flatMap(id=>Array(20).fill(id));
const blank=()=>Array.from({length:5},()=>Array(5).fill(null));
export const fixedColor=(row,col)=>ids[(col-row+5)%5];
function rand(s) {
 let x = s.rng || 0xa5316f5b;
 x ^= x << 13;
 x ^= x >>> 17;
 x ^= x << 5;
 s.rng = x >>> 0;
 return s.rng / 0x100000000;
}
function shuffle(s,x){for(let i=x.length-1;i>0;i--){const j=Math.floor(rand(s)*(i+1));[x[i],x[j]]=[x[j],x[i]];}return x;}
export function fillFactories(s){
 for(const plate of s.factories){
  for(let i=0;i<4;i++){
   if(!s.bag.length&&s.discard.length){s.bag=shuffle(s,s.discard.splice(0));}
   if(s.bag.length)plate.push(s.bag.pop());
  }
 }
}
export function createGame(names,seed,first=0,variant='color'){
 if(!Array.isArray(names)||!FACTORIES[names.length]||!Number.isSafeInteger(first)||first<0||first>=names.length)throw Error('只支持2–4席及有效先手');
 if(!['color','gray'].includes(variant))throw Error('不支持的墙面');
 const s={seats:names.map(()=>({points:0,patterns:Array.from({length:5},()=>[]),wall:blank(),floor:[]})),
  phase:'playing',stage:'draft',variant,grayWork:null,round:1,turn:first,starter:first,markerOwner:null,
  factories:Array.from({length:FACTORIES[names.length]},()=>[]),center:[],bag:[],discard:[],rng:seed>>>0,
  sequence:0,last:null,roundResult:null,rounds:[],trimmedRounds:0,ranking:null,endReason:null};
 s.bag=shuffle(s,allTiles());fillFactories(s);
 return s;
}
const tileSource=(s,src)=>src==='center'?s.center:(Number.isSafeInteger(src)&&src>=0&&src<s.factories.length?s.factories[src]:null);
export function rowIssue(p,row,color){
 if(!Number.isInteger(row)||row<0||row>4)return'不是图案行';
 const pattern=p.patterns[row];
 if(pattern.length===row+1)return'此行已填满';
 if(pattern.length&&pattern[0]!==color)return'此行只收已有的颜色';
 if(p.wall[row].includes(color))return'墙面同一行已有这色';
 return null;
}
export function legalActions(s,seat=s.turn){
 if(s.phase==='playing'&&s.stage==='tiling'&&s.variant==='gray'){
  const w=s.grayWork?.[seat],p=s.seats[seat];
  return w&&!w.done?graySlots(p,w.row).map(col=>({kind:'wall',row:w.row,col})):[];
 }
 if(s.phase!=='playing'||s.stage!=='draft'||s.turn!==seat)return[];
 const out=[],p=s.seats[seat];
 for(const source of s.factories.map((_,i)=>i).concat('center')){
  const tiles=tileSource(s,source);
  for(const color of new Set(tiles)){
   for(let row=0;row<5;row++)if(!rowIssue(p,row,color))out.push({kind:'draft',source,color,row});
   out.push({kind:'draft',source,color,row:null});
  }
 }
 return out;
}
export function preview(s,seat,action){
 if(s.stage==='tiling'){
  if(!action||typeof action!=='object'||Array.isArray(action)||Object.keys(action).some(k=>!['kind','row','col'].includes(k)))return null;
  const a=legalActions(s,seat).find(a=>a.kind===action.kind&&a.row===action.row&&a.col===action.col);
  if(!a)return null;
  const p=s.seats[seat],color=p.patterns[a.row][0],mock=p.wall.map(x=>[...x]);mock[a.row][a.col]=color;
  return{...a,color,gain:adjScore(mock,a.row,a.col)};
 }
 if(!action||typeof action!=='object'||Array.isArray(action)||action.kind!=='draft'||Object.keys(action).some(k=>!['kind','source','color','row'].includes(k)))return null;
 const {source,color,row}=action,p=s.seats[seat],tiles=tileSource(s,source);
 if(!p||s.phase!=='playing'||s.stage!=='draft'||s.turn!==seat||!tiles||!ids.includes(color)||!tiles.includes(color))return null;
 if(row!==null&&rowIssue(p,row,color))return null;
 const takes=tiles.filter(t=>t===color).length, left=source==='center'?[]:tiles.filter(t=>t!==color);
 const marker=source==='center'&&s.markerOwner===null;
 const markerOccupies=marker&&p.floor.length<PENALTIES.length;
 const place=row===null?0:Math.min(row+1-p.patterns[row].length,takes);
 const floor=Math.min(PENALTIES.length-p.floor.length-(markerOccupies?1:0),takes-place);
 const filled=row!==null&&place+p.patterns[row].length===row+1;
 const before=PENALTIES.slice(0,p.floor.length).reduce((a,b)=>a+b,0);
 const after=PENALTIES.slice(0,p.floor.length+(markerOccupies?1:0)+floor).reduce((a,b)=>a+b,0);
 return{kind:'draft',source,color,row,takes,left,marker,markerOccupies,place,floor,outside:takes-place-floor,filled,extraPenalty:after-before};
}
export function adjFactors(w,r,c){
 let h=1,v=1;
 for(let x=c-1;x>=0&&w[r][x]!==null;x--)h++;
 for(let x=c+1;x<5&&w[r][x]!==null;x++)h++;
 for(let y=r-1;y>=0&&w[y][c]!==null;y--)v++;
 for(let y=r+1;y<5&&w[y][c]!==null;y++)v++;
 return {horizontal:h>1?h:0,vertical:v>1?v:0,isolated:h===1&&v===1?1:0};
}
export function adjScore(w,r,c){const a=adjFactors(w,r,c);return a.horizontal+a.vertical+a.isolated;
}
function attach(s,p,row,col){
 const line=p.patterns[row],color=line.pop();
 p.wall[row][col]=color;
 const lines=adjFactors(p.wall,row,col),gain=lines.horizontal+lines.vertical+lines.isolated;p.points+=gain;
 s.discard.push(...line.splice(0));
 return{row,col,color,gain,...lines};
}
function settleSeat(s,p){
 const before=p.points,placed=[];
 for(let r=0;r<5;r++){
  if(p.patterns[r].length!==r+1)continue;
  const color=p.patterns[r][0],c=(ids.indexOf(color)+r)%5;
  placed.push(attach(s,p,r,c));
 }
 return{before,placed,blocked:[],...clearFloor(s,p)};
}
function clearFloor(s,p){
 const floor=[...p.floor],penalty=PENALTIES.slice(0,p.floor.length).reduce((a,b)=>a+b,0);
 const deducted=Math.min(p.points,penalty);p.points-=deducted;
 s.discard.push(...p.floor.splice(0).filter(x=>x!==MARKER));
 return{floor,penalty,deducted,after:p.points};
}
export function goals(p){
 const rows=p.wall.filter(row=>row.every(x=>x!==null)).length,
 cols=p.wall[0].map((_,c)=>p.wall.every(r=>r[c]!==null)).filter(Boolean).length;
 const flat=p.wall.flat(),colors=ids.filter(id=>flat.filter(t=>t===id).length===5).length;
 return{rows,cols,colors,bonus:rows*2+cols*7+colors*10};
}
function finish(s,reason){
 s.phase='finished';s.stage='finished';s.endReason=reason;
 const ranked=s.seats.map((p,seat)=>({seat,points:p.points,...goals(p)}))
 .map(row=>({...row,total:row.points+row.bonus}))
 .sort((a,b)=>b.total-a.total||b.rows-a.rows||a.seat-b.seat);
 s.ranking=ranked.map(x=>({...x,winner:reason==='wall-row'&&x.total===ranked[0].total&&x.rows===ranked[0].rows}));
}
export function settleRound(s){
 if(s.variant==='gray'){
  s.stage='tiling';s.grayWork=s.seats.map(p=>({before:p.points,placed:[],blocked:[],row:null,done:false}));
  for(let i=0;i<s.seats.length;i++)advanceGray(s,i);
  continueGray(s);return;
 }
 finishRound(s,s.seats.map(p=>settleSeat(s,p)));
}
function finishRound(s,seats){
 const recap={round:s.round,sequence:s.sequence,seats,nextStarter:s.markerOwner??s.starter};
 s.roundResult=recap;
 (s.rounds??=[]).push(recap);
 if(s.rounds.length>24){s.rounds.shift();s.trimmedRounds=(s.trimmedRounds??0)+1;}
 if(s.seats.some(p=>goals(p).rows)){finish(s,'wall-row');return;}
 const next=recap.nextStarter;
 fillFactories(s);
 if(!s.factories.some(x=>x.length)){
  finish(s,'no-draw-possible');return;
 }
 s.round++;s.stage='draft';s.starter=next;s.turn=next;s.markerOwner=null;
}
export function apply(s,seat,action){
 const w=preview(s,seat,action);
 if(!w)throw Error('选择不合法：检查当前图案行、墙面及轮次');
 const p=s.seats[seat];
 if(w.kind==='wall'){
  const placed=attach(s,p,w.row,w.col);
  s.grayWork[seat].placed.push(placed);
  s.last={kind:'wall',...placed,seat,round:s.round,sequence:++s.sequence};
  advanceGray(s,seat);continueGray(s);return s.last;
 }
 const source=tileSource(s,w.source);
 if(w.source==='center')s.center=s.center.filter(x=>x!==w.color);
 else {s.center.push(...w.left);source.length=0;}
 if(w.marker){s.markerOwner=seat;if(w.markerOccupies)p.floor.push(MARKER);}
 if(w.place)p.patterns[w.row].push(...Array(w.place).fill(w.color));
 if(w.floor)p.floor.push(...Array(w.floor).fill(w.color));
 if(w.outside)s.discard.push(...Array(w.outside).fill(w.color));
 s.last={...w,seat,round:s.round,sequence:++s.sequence};
 if(!s.center.length&&!s.factories.some(x=>x.length))settleRound(s);
 else s.turn=(s.turn+1)%s.seats.length;
 return s.last;
}
export function publicGame(s){
 if(!s)return null;
 const {bag,discard,rng,...visible}=s;
 return {...visible,bagCount:bag.length,discardCount:discard.length};
}
export function pickBot(s,level='standard',seat=s.turn){
 const p=s.seats[seat],opts=legalActions(s,seat);
 return opts.map((a,i)=>{
  const d=preview(s,seat,a);if(d.kind==='wall')return{a,i,v:d.gain};
let v=d.place*1.4-d.extraPenalty*.6-d.outside*.25;
  if(d.filled){
   const wall=p.wall.map(x=>[...x]),cs=s.variant==='color'?[(ids.indexOf(a.color)+a.row)%5]:p.wall[a.row].flatMap((t,c)=>t===null&&!p.wall.some(x=>x[c]===a.color)?[c]:[]);
   const col=cs[0];if(col===undefined)return{a,i,v:v-3};wall[a.row][col]=a.color;
   v+=2.1+adjScore(wall,a.row,col)*(level==='planner'?1.0:.52);
   if(level==='planner'){
    const a0=goals(p),a1=goals({wall});v+=(a1.bonus-a0.bonus)*.73;
    v+=wall[a.row].filter(x=>x!==null).length*.27;
   }
  }
  if(d.marker)v+=.12;
  return{a,i,v};
 }).sort((a,b)=>b.v-a.v||a.i-b.i)[0]?.a;
}

export function graySlots(p,row){
 const line=p.patterns[row],color=line?.[0];
 if(!color||line.length!==row+1||p.wall[row].includes(color))return[];
 return p.wall[row].flatMap((t,c)=>t===null&&!p.wall.some(x=>x[c]===color)?[c]:[]);
}
function grayNext(p){return p.patterns.findIndex((x,i)=>x.length===i+1);}
function advanceGray(s,seat){
 const p=s.seats[seat],work=s.grayWork[seat];
 for(let r=grayNext(p);r>=0;r=grayNext(p)){
  const slots=graySlots(p,r);
  if(slots.length){work.row=r;return;}
  const line=p.patterns[r],tile=line[0],floor=Math.min(PENALTIES.length-p.floor.length,line.length),over=line.length-floor;
  p.floor.push(...line.slice(0,floor));s.discard.push(...line.slice(floor));line.length=0;
  work.blocked.push({row:r,color:tile,floor,outside:over});
 }
 Object.assign(work,clearFloor(s,p),{row:null,done:true});
}
function continueGray(s){
 const next=s.grayWork.findIndex(x=>!x.done);
 if(next>=0){s.turn=next;return;}
 const seats=s.grayWork.map(({row,done,...data})=>data);
 s.grayWork=null;
 finishRound(s,seats);
}
