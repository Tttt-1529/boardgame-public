export const ROWS=3,COLS=4;
export const GLAZES=Object.freeze(['霁青','绛霞','麦金']);
export const RIMS=Object.freeze(['弧口','折口']);
export const INLAYS=Object.freeze(['素面','嵌纹']);
export const ITEMS=Object.freeze(Object.fromEntries(GLAZES.flatMap((_,h)=>RIMS.flatMap((_,r)=>INLAYS.map((_,d)=>{
 const id='p'+h+r+d;return [id,Object.freeze({id,h,r,d,name:GLAZES[h]+RIMS[r]+INLAYS[d]})];
})))));
const central=new Set([5,6]);
const check=(p,m)=>{if(!p)throw Error(m);};
const idx=(x,y)=>y*COLS+x;
const fits=(x,y)=>x>=0&&x<COLS&&y>=0&&y<ROWS;
export const LINES=Object.freeze(Array.from({length:ROWS*COLS},(_,i)=>i).flatMap(i=>[[1,0],[0,1],[1,1],[-1,1]].flatMap(([dx,dy])=>{
 const x=i%COLS,y=Math.floor(i/COLS);
 if(!fits(x+2*dx,y+2*dy))return [];
 const cells=[i,idx(x+dx,y+dy),idx(x+2*dx,y+2*dy)];
 return [Object.freeze({key:cells.join('-'),cells:Object.freeze(cells)})];
})));
function mix(pool,seed){
 const u=new Uint32Array(1);let s=seed>>>0;
 const next=seed===undefined?()=>crypto.getRandomValues(u)[0]:()=>{
  let k=s=(s+0x6D2B79F5)>>>0;k=Math.imul(k^k>>>15,k|1);k^=k+Math.imul(k^k>>>7,k|61);return (k^k>>>14)>>>0;
 };
 for(let i=pool.length-1;i>0;i--){
  const v=i+1,m=0x100000000-(0x100000000%v);let x;do{x=next();}while(x>=m);
  const j=x%v;[pool[j],pool[i]]=[pool[i],pool[j]];
 }
}
export function initial({seed,first=0,names=['青砚','麦纹']}={}){
 check((first===0||first===1)&&names.length===2,'两席即可开匣。');
 const stock=Object.keys(ITEMS);mix(stock,seed);
 return {phase:'playing',step:'gift',first,active:first,n:0,board:Array(ROWS*COLS).fill(null),stock,held:null,
  players:names.map(name=>({name,score:0,seals:0,swapped:false})),lines:[],notes:[],finish:null};
}
export function trio(ids){
 check(Array.isArray(ids)&&ids.length===3&&new Set(ids).size===3&&ids.every(i=>Object.hasOwn(ITEMS,i)),'三联需要三个有效且不同的棋。');
 const q=ids.map(i=>ITEMS[i]);const first=q[0];
 const sameRim=q.every(t=>t.r===first.r),sameInlay=q.every(t=>t.d===first.d);
 if(sameRim&&sameInlay)return {style:'craft',value:3};
 if(q.every(t=>t.h===first.h))return {style:'glaze',value:2};
 if(sameRim||sameInlay)return {style:'detail',value:1};
 return null;
}
export function placement(g,at){
 if(g.step!=='place'||!g.held||!Number.isInteger(at)||at<0||at>=g.board.length||g.board[at])return null;
 const hits=LINES.filter(l=>l.cells.includes(at)).map(l=>{
  const ids=l.cells.map(x=>x===at?g.held:g.board[x]?.id);
  if(!ids.every(Boolean))return null;
  const pick=trio(ids);return pick?{key:l.key,cells:l.cells.slice(),...pick}:null;
 }).filter(Boolean);
 return {hits,points:hits.reduce((sum,l)=>sum+l.value,0),seal:central.has(at)};
}
export function actions(g,i){
 if(g.phase!=='playing'||i!==g.active)return [];
 if(g.step==='gift')return g.stock.map(id=>({kind:'gift',id}));
 const p=g.players[i];
 return [...g.board.flatMap((q,at)=>q?[]:[{kind:'place',at}]),
 ...(!p.swapped?g.stock.filter(id=>ITEMS[id].h===ITEMS[g.held].h).map(id=>({kind:'swap',id})):[])];
}
export function move(g,i,a){
 check((i===0||i===1)&&g.phase==='playing'&&g.active===i&&a,'现在不能替这个席位操作。');
 const out=structuredClone(g),n={seat:i,kind:a.kind};
 if(a.kind==='gift'){
  check(g.step==='gift'&&typeof a.id==='string'&&g.stock.includes(a.id),'请从余棋中选一枚交给对方。');
  out.stock.splice(out.stock.indexOf(a.id),1);out.held=a.id;
  out.active=1-i;out.step='place';n.id=a.id;
 }else if(a.kind==='swap'){
  check(g.step==='place'&&!g.players[i].swapped&&g.stock.includes(a.id)&&ITEMS[a.id].h===ITEMS[g.held].h,'仅能用一次同釉余棋换掉待摆棋。');
  const prev=g.held;out.stock[out.stock.indexOf(a.id)]=prev;out.held=a.id;out.players[i].swapped=true;
  n.id=a.id;n.prior=prev;
 }else if(a.kind==='place'){
  const p=placement(g,a.at);check(p,'请把待摆棋放在未占用的格内。');
  out.board[a.at]={id:g.held,seat:i};out.held=null;
  out.lines.push(...p.hits.map(hit=>({...hit,seat:i})));
  out.players[i].score+=p.points;out.players[i].seals+=Number(p.seal);
  Object.assign(n,{id:g.held,at:a.at,points:p.points,hits:p.hits,seal:p.seal});
  if(out.board.every(Boolean)){
   const scores=out.players.map(q=>q.score),seals=out.players.map(q=>q.seals);
   const d=scores[0]-scores[1]||seals[0]-seals[1];
   out.finish={scores,seals,winner:d===0?null:d>0?0:1};out.phase='finished';out.step='closed';
  }else out.step='gift';
 }else throw Error('请选择交棋、落棋或一次换棋。');
 out.n++;out.notes=[...out.notes,n].slice(-9);return out;
}
export function visible(g,i){
 check(i===0||i===1,'没有这个席位。');
 return {...structuredClone(g),legal:actions(g,i)};
}
