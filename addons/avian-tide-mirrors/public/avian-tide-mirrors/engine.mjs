export const SIDE=6, CELLS=SIDE*SIDE;
export const POOLS=Object.freeze([7,10,25,28]);
const IS_POOL=new Set(POOLS);
export const isPool=i=>IS_POOL.has(i);
const rays8=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
const cell=i=>Number.isInteger(i)&&i>=0&&i<CELLS;
const geometry=Array.from({length:CELLS},(_,i)=>rays8.map(([dy,dx])=>{
 const out=[];
 let y=Math.floor(i/SIDE)+dy,x=i%SIDE+dx;
 while(y>=0&&y<SIDE&&x>=0&&x<SIDE){out.push(y*SIDE+x);y+=dy;x+=dx;}
 return out;
}));
export function flips(g,seat,at){
 if(!cell(at)||g.board[at]!==null)return [];
 const opponent=1-seat,out=[];
 for(const ray of geometry[at]){
  const group=[];
  for(const i of ray){
   const c=g.board[i];
   if(c===opponent){
    if(g.shield?.at===i&&g.shield.seat===opponent)break;
    group.push(i);continue;
   }
   if(c===seat&&group.length)out.push(group);
   break;
  }
 }
 return out;
}
export function plays(g,seat){
 return g.board.flatMap((x,at)=>{
  if(x!==null)return [];
  const result=flips(g,seat,at);
  return result.length?[{kind:'reflect',at,rays:result,flips:result.flat()}]:[];
 });
}
export function legal(g,seat){return g.phase==='playing'&&g.active===seat?plays(g,seat):[];}
function counts(board){
 const raw=[0,0], pools=[0,0];
 for(let i=0;i<CELLS;i++)if(board[i]!==null){raw[board[i]]++;if(isPool(i))pools[board[i]]++;}
 return {raw,pools,score:raw.map((x,i)=>x+pools[i])};
}
export function initial({first=0,seed=undefined,names=['青翎','赤羽']}={}){
 const pattern=Number.isInteger(seed)?Math.abs(seed)%2:Math.floor(Math.random()*2);
 const board=Array(CELLS).fill(null);
 board[14]=pattern;board[15]=1-pattern;board[20]=1-pattern;board[21]=pattern;
 return {v:1,pattern,board,active:first,first,n:0,phase:'playing',players:[0,1].map(i=>({name:names[i],spent:false})),shield:null,notes:[],tally:counts(board),finish:null};
}
function settle(g,reason){
 const {raw,pools,score}=g.tally;
 g.phase='finished';g.shield=null;
 g.finish={reason,raw,pools,score,winner:score[0]===score[1]?null:score[0]>score[1]?0:1};
}
export function move(g,seat,action){
 const a=legal(g,seat).find(p=>action?.kind==='reflect'&&action.at===p.at);
 if(!a)throw Error('这枚棋夹不住对方，请选高亮空位。');
 const pick=action.shield??null;
 if(pick!==null&&(g.players[seat].spent||!a.flips.includes(pick)))throw Error('羽匣只能保护本次翻过的一枚棋，每席仅一次。');
 const s=structuredClone(g);
 s.n++;s.board[a.at]=seat;for(const i of a.flips)s.board[i]=seat;
 s.shield=pick===null?null:{at:pick,seat};
 if(pick!==null)s.players[seat].spent=true;
 s.active=1-seat;s.tally=counts(s.board);
 const note={...a,seat,shield:pick,passes:[],n:s.n};
 if(s.tally.raw[0]+s.tally.raw[1]===CELLS)settle(s,'full');
 else{
  // An automatic pass also consumes a shield's protected interval. A two-sided natural
  // stall closes the board, not a temporary shield that just expired.
  if(!plays(s,s.active).length){
   note.passes.push(s.active);s.active=1-s.active;s.shield=null;
   if(!plays(s,s.active).length){
    note.passes.push(s.active);s.active=1-s.active;
    if(!plays(s,s.active).length)settle(s,'no-pincer');
   }
  }
 }
 s.notes.push(note);if(s.notes.length>16)s.notes.shift();
 return s;
}
export function visible(g,seat){return {...structuredClone(g),legal:legal(g,seat)};}
