// Mistbanks: original navigation game; graph positions are 0-based internally.
export const ROWS=9,COLS=7,STOCK=7,TOTAL=ROWS*COLS,LIMIT=160;
const rays=[[-1,0],[0,1],[1,0],[0,-1]];
const sideFor=seat=>seat===0?0:ROWS-1;
const r=p=>Math.floor(p/COLS),c=p=>p%COLS;
const cell=(y,x)=>y>=0&&y<ROWS&&x>=0&&x<COLS?y*COLS+x:-1;
const id=(u,v)=>Math.min(u,v)*TOTAL+Math.max(u,v);
const opposite=o=>o==='h'?'v':'h';
const hub=(y,x)=>y*(COLS-1)+x;
function gateOK(g){return Number.isInteger(g.y)&&g.y>=0&&g.y<ROWS-1&&Number.isInteger(g.x)&&g.x>=0&&g.x<COLS-1&&['h','v'].includes(g.o);}
function gateEdges(g){
 const a=cell(g.y,g.x);
 return g.o==='h'?[id(a,a+COLS),id(a+1,a+1+COLS)]:[id(a,a+1),id(a+COLS,a+COLS+1)];
}
export function graph(walls){
 const used=new Set(),blocked=new Set();
 for(const g of walls){
  if(!gateOK(g))return null;
  const at=hub(g.y,g.x);if(used.has(at))return null;used.add(at);
  for(const k of gateEdges(g)){if(blocked.has(k))return null;blocked.add(k);}
 }
 return blocked;
}
const neighbors=Array.from({length:TOTAL},(_,u)=>rays.map(([dy,dx])=>cell(r(u)+dy,c(u)+dx)).filter(v=>v>=0).map(v=>[v,id(u,v)]));
export function shortest(walls,from,goal,preblocked=graph(walls)){
 if(!preblocked||from<0||from>=TOTAL)return null;
 const prev=new Int16Array(TOTAL);prev.fill(-1);prev[from]=from;
 const queue=[from];
 for(let i=0;i<queue.length;i++){
  const u=queue[i];
  if(r(u)===goal){const line=[u];let v=u;while(v!==from){v=prev[v];line.unshift(v);}return line;}
  for(const [v,k] of neighbors[u])if(prev[v]===-1&&!preblocked.has(k)){prev[v]=u;queue.push(v);}
 }
 return null;
}
const distances=(p,w,blocked=graph(w))=>p.map((u,seat)=>shortest(w,u,sideFor(seat),blocked)?.length??0).map(n=>n?n-1:null);
export function slips(positions,walls,seat){
 const first=positions[seat],enemy=positions[1-seat],blocked=graph(walls),found=new Map();
 const add=(to,via)=>found.set(to,{kind:'cross',to,via});
 for(const [dy,dx] of rays){
  const y=r(first)+dy,x=c(first)+dx,v=cell(y,x);
  if(v<0||blocked.has(id(first,v)))continue;
  if(v!==enemy){add(v,'step');continue;}
  const behind=cell(y+dy,x+dx);
  if(behind>=0&&!blocked.has(id(enemy,behind))){add(behind,'jump');continue;}
  for(const turn of [-1,1]){
   const alt=cell(y+turn*dx,x-turn*dy);
   if(alt>=0&&!blocked.has(id(enemy,alt)))add(alt,'bend');
  }
 }
 return [...found.values()];
}
const stateKey=s=>JSON.stringify([s.active,s.positions,s.players.map(p=>[p.stock,p.hinge]),s.walls.map(g=>[g.y,g.x,g.o,g.seat]).sort((a,b)=>a[0]-b[0]||a[1]-b[1])]);
export function initial({seed=2,first=0,names=['北雾','南汐']}={}){
 if(![0,1].includes(first)||!Array.isArray(names)||names.length!==2)throw Error('bad setup');
 const s={schema:1,layout:'ebb',phase:'play',first,active:first,n:0,seed:seed>>>0,
  positions:[cell(ROWS-1,(COLS-1)/2),cell(0,(COLS-1)/2)],walls:[],log:[],repeat:{},finish:null,
  players:names.map(name=>({name,stock:STOCK,hinge:true}))};
 s.repeat[stateKey(s)]=1;return s;
}
function checkGate(s,a,seat){
 const w={y:a.y,x:a.x,o:a.o,seat},a2=s.walls.findIndex(g=>g.x===a.x&&g.y===a.y);
 if(!gateOK(w))return null;
 if(a.kind==='gate'&&a2!==-1)return null;
 if(a.kind==='turn'&&(a2===-1||s.walls[a2].seat!==seat||opposite(s.walls[a2].o)!==a.o))return null;
 const next=a.kind==='turn'?s.walls.map((g,i)=>i===a2?w:g):[...s.walls,w];
 const d=distances(s.positions,next);
 return d.every(v=>v!==null)?{next,d}:null;
}
function options(s,seat,showPaths=false){
 if(s.phase!=='play'||s.active!==seat||![0,1].includes(seat))return [];
 const p=s.players[seat],a=slips(s.positions,s.walls,seat);
 const append=x=>{
  const test=checkGate(s,x,seat);
  if(test)a.push(showPaths?{...x,d:test.d}:x);
 };
 if(p.stock)for(let y=0;y<ROWS-1;y++)for(let x=0;x<COLS-1;x++)for(const o of ['h','v'])append({kind:'gate',y,x,o});
 if(p.hinge)for(const g of s.walls)if(g.seat===seat)append({kind:'turn',y:g.y,x:g.x,o:opposite(g.o)});
 return a;
}
export const legal=(s,seat)=>options(s,seat);
function equal(a,b){
 return b&&typeof b==='object'&&!Array.isArray(b)&&Object.keys(a).length===Object.keys(b).length&&Object.entries(a).every(([k,v])=>v===b[k]);
}
export function move(before,seat,wanted){
 const a=legal(before,seat).find(z=>equal(z,wanted));if(!a)throw Error('这不在本手的合法选择里。');
 const s=structuredClone(before);s.n++;
 if(a.kind==='cross')s.positions[seat]=a.to;
 else{
  s.walls=checkGate(s,a,seat).next;
  if(a.kind==='gate')s.players[seat].stock--;
  else s.players[seat].hinge=false;
 }
 s.log.push({seat,n:s.n,...a});if(s.log.length>18)s.log.shift();
 if(r(s.positions[seat])===sideFor(seat)){
  s.phase='finished';s.finish={winner:seat,reason:'arrived',n:s.n};
 }else{
  s.active=1-seat;
  const key=stateKey(s),same=(s.repeat[key]??0)+1;s.repeat[key]=same;
  if(same>=3||s.n>=LIMIT){s.phase='finished';s.finish={winner:null,reason:same>=3?'echo':'limit',n:s.n};}
 }
 assertState(s);return s;
}
export function assertState(s){
 if(s.positions[0]===s.positions[1]||s.positions.some(x=>!Number.isInteger(x)||x<0||x>=TOTAL)||!graph(s.walls)||
    s.players.some((p,i)=>p.stock+s.walls.filter(w=>w.seat===i).length!==STOCK||p.stock<0)||distances(s.positions,s.walls).some(x=>x===null))throw Error('棋盘守恒或到岸线路无效');
}
export function visible(s,seat){
 return {phase:s.phase,first:s.first,active:s.active,n:s.n,positions:[...s.positions],walls:s.walls.map(g=>({...g})),
   players:s.players.map(p=>({...p})),shortest:s.positions.map((v,i)=>shortest(s.walls,v,sideFor(i))),legal:options(s,seat,true),
   last:s.log.length?{...s.log.at(-1)}:null,finish:s.finish?{...s.finish}:null};
}
