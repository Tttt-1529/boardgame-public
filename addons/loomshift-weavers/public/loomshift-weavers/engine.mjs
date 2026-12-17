export const SIDE=7, END=32, SHIFTS=Object.freeze([7,14,21,28]);
export const COLORS=Object.freeze(['玫瑰染','靛青染','麦金染','苔绿染']);
export const KNOT=Object.freeze({id:'knot',name:'线结补角',h:4,shape:[[0,0]],pay:1,time:2,income:0});
const data=[
 ['晨光','XX',0,1,2,0],['浅浪','XX',1,1,2,0],['柳线','XXX',3,2,3,1],['雾尺','XXX',1,1,3,0],
 ['麦穗','XXXX',2,2,3,0],['玫梗','XXXX',0,3,4,1],
 ['鸡冠','XX/X',0,1,3,0],['纸燕','XX/X',2,2,2,0],
 ['望塔','XXX/X',1,3,4,1],['芦岸','XXX/X',3,2,4,1],
 ['茧窗','XX/XX',2,4,4,2],['青瓷','XX/XX',1,3,3,1],
 ['花心','XXX/.X',0,4,5,2],['灯沿','XXX/.X',2,2,4,1],
 ['卷潮','.XX/XX',1,3,4,1],['苔阶','.XX/XX',3,2,3,0],
 ['鹤羽','XXXX/.X',0,4,5,2],['老栈','XXXX/X',1,3,5,1],
 ['灯笼','XXX/X.X',2,4,5,2],['苔拱','XXX/X.X',3,3,4,1],
 ['园门','XX/XX/X',3,3,4,1],['石榴','XX/XX/X',0,4,5,2],
 ['三浪','XX/.XX/..X',1,2,4,1],['田陌','XX/.XX/..X',2,2,5,2],
 ['桂冠','.X/XXX/.X',2,3,4,1],['松针','.X/XXX/.X',3,4,5,2],
 ['絮桥','XXX/X.. /X',0,2,4,1],['归桨','XXX/X../X',1,2,4,1],
 ['翎角','XXX/.XX',0,3,5,2],['碎穗','XXX/.XX',2,2,4,1]
];
function parse(rows){return Object.freeze(rows.split('/').flatMap((r,y)=>[...r.trim()].flatMap((x,i)=>x==='X'?[Object.freeze([i,y])]:[])));}
export const TILES=Object.freeze(Object.fromEntries(data.map(([name,shape,h,pay,time,income],j)=>{
 const id='f'+(j+1);return [id,Object.freeze({id,name,h,shape:parse(shape),pay,time,income})];
 })));
const cell=(x,y)=>y*SIDE+x;
const within=(x,y)=>x>=0&&y>=0&&x<SIDE&&y<SIDE;
export function orientation(piece,turn=0){
 let pts=piece.shape.map(([x,y])=>[(turn&4)?-x:x,y]);
 for(let j=0;j<(turn&3);j++)pts=pts.map(([x,y])=>[-y,x]);
 const a=Math.min(...pts.map(z=>z[0])),b=Math.min(...pts.map(z=>z[1]));
 return pts.map(([x,y])=>[x-a,y-b]).sort((x,y)=>x[1]-y[1]||x[0]-y[0]);
}
const randomBound=(n,seed)=>{
 const max=0x100000000-(0x100000000%n),word=new Uint32Array(1);let r;
 do{if(seed){let x=seed.val=(seed.val+0x6D2B79F5)>>>0;x=Math.imul(x^x>>>15,x|1);x^=x+Math.imul(x^x>>>7,x|61);r=(x^x>>>14)>>>0;}else r=crypto.getRandomValues(word)[0];}while(r>=max);
 return r%n;
};
export function initial({seed,first=0,names=['纹坊主','织匠']}={}){
 if(first!==0&&first!==1)throw Error('没有这一个席位。');
 const deck=Object.keys(TILES),prng=seed===undefined?null:{val:seed>>>0};
 for(let i=deck.length-1;i>0;i--){const j=randomBound(i+1,prng);[deck[i],deck[j]]=[deck[j],deck[i]];}
 return {phase:'playing',first,active:first,n:0,deck,market:deck.splice(0,4),notes:[],finishOrder:[],result:null,
   players:names.slice(0,2).map(name=>({name,board:Array(SIDE*SIDE).fill(null),time:0,yarn:5,yield:0,knot:false,count:0}))};
}
const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
function positioned(board,t,turn,x,y){
 const coords=orientation(t,turn).map(([i,j])=>[x+i,y+j]);
 if(coords.some(([i,j])=>!within(i,j)||board[cell(i,j)]))return null;
 const adj=new Set();
 if(t.h!==KNOT.h)for(const [i,j] of coords)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
  if(!within(i+dx,j+dy))continue;
  const next=board[cell(i+dx,j+dy)];if(next?.h===t.h)adj.add(next.p);
 }
 return {cells:coords.map(([i,j])=>cell(i,j)),rebate:Math.min(2,adj.size)};
}
export function placement(g,seat,id,turn,x,y){
 const p=g.players[seat], t=id==='knot'?KNOT:TILES[id];
 if(!p||!t||!Number.isInteger(turn)||turn<0||turn>7||!Number.isInteger(x)||!Number.isInteger(y)||!within(x,y)||
    p.yarn<t.pay||(id==='knot'?p.knot:!g.market.includes(id)))return null;
 return positioned(p.board,t,turn,x,y);
}
export function fits(g,i,id){
 const p=g.players[i],t=id==='knot'?KNOT:TILES[id];
 if(!p||!t||p.yarn<t.pay||(id==='knot'?p.knot:!g.market.includes(id)))return false;
 for(let turn=0;turn<8;turn++)for(let y=0;y<SIDE;y++)for(let x=0;x<SIDE;x++)if(positioned(p.board,t,turn,x,y))return true;
 return false;
}
export function tally(p){
 const filled=p.board.filter(Boolean).length, empty=p.board.length-filled;
 let ribbons=0;
 for(let k=0;k<SIDE;k++){
  if(Array.from({length:SIDE},(_,x)=>p.board[cell(x,k)]).every(Boolean))ribbons++;
  if(Array.from({length:SIDE},(_,y)=>p.board[cell(k,y)]).every(Boolean))ribbons++;
 }
 return {yarn:p.yarn,filled,empty,ribbons,total:p.yarn+filled-empty+3*ribbons};
}
export function move(g,i,a){
 assert((i===0||i===1)&&g.active===i&&g.phase==='playing'&&g.players[i].time<END,'现在不是你的织造时段。');
 const out=structuredClone(g),p=out.players[i],q=out.players[1-i],before=p.time;
 const note={kind:a?.kind,seat:i,before,rebate:0,pay:0,earned:0};
 if(a?.kind==='wind'){
  p.time=Math.min(END,Math.max(p.time+1,q.time+1));note.earned=p.time-before;p.yarn+=note.earned;
 }else if(a?.kind==='weave'){
  const t=a.id==='knot'?KNOT:TILES[a.id], laid=placement(g,i,a.id,a.turn,a.x,a.y);
  assert(laid&&t,'织片放不进这里、未上架或线轴不足。');
  note.name=t.name;note.id=t.id;note.cells=laid.cells;note.rebate=laid.rebate;note.pay=t.pay;
  p.yarn+=laid.rebate-t.pay;p.yield+=t.income;p.count++;
  for(const c of laid.cells)p.board[c]={id:t.id,h:t.h,p:p.count};
  p.time=Math.min(END,p.time+t.time);
  if(t.id==='knot')p.knot=true;
  else{const k=out.market.indexOf(t.id);if(out.deck.length)out.market[k]=out.deck.shift();else out.market.splice(k,1);}
 }else throw Error('请选择织片或绕线。');
 note.income=SHIFTS.filter(v=>v>before&&v<=p.time).length*p.yield;
 p.yarn+=note.income;note.after=p.time;out.notes.push(note);out.notes=out.notes.slice(-8);out.n++;
 if(p.time===END)out.finishOrder.push(i);
 if(q.time===END&&p.time===END){
  const scores=out.players.map(tally);
  const d=scores[0].total-scores[1].total||scores[1].empty-scores[0].empty;
  out.phase='finished';out.result={scores,winner:d>0?0:d<0?1:out.finishOrder[0],tie:d===0};
 }else{out.active=p.time<=q.time?i:1-i;}
 return out;
}
export function visible(g){
 return {phase:g.phase, first:g.first,active:g.active,n:g.n,market:g.market.slice(),pile:g.deck.length,
  notes:structuredClone(g.notes),players:structuredClone(g.players),result:structuredClone(g.result)};
}
