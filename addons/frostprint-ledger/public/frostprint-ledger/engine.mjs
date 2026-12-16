export const ROWS=4,COLS=5,TILES=ROWS*COLS;
export const STAMPS=Object.freeze(['雪松','回风','晨星','冰铃','山窗','白鹿','雁阵','月杏','溪涡','织叶']);
const inside=x=>Number.isInteger(x)&&x>=0&&x<TILES;
const row=i=>Math.floor(i/COLS);
export const adjacent=(a,b)=>inside(a)&&inside(b)&&Math.abs(row(a)-row(b))+Math.abs(a%COLS-b%COLS)===1;
const generator=seed=>{
 let value=Number.isInteger(seed)?(seed>>>0):crypto.getRandomValues(new Uint32Array(1))[0];
 return ()=>{value=(value+0x6D2B79F5)>>>0;let x=Math.imul(value^(value>>>15),value|1);x^=x+Math.imul(x^(x>>>7),x|61);return ((x^(x>>>14))>>>0)/4294967296;};
};
export function initial({first=0,seed=undefined,names=['青霜印师','墨杏印师']}={}){
 const deck=Array.from({length:TILES},(_,i)=>i%STAMPS.length),r=generator(seed);
 for(let i=deck.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
 return {v:1,first,phase:'playing',step:'lift',active:first,n:0,turns:0,deck,taken:Array(TILES).fill(null),open:[],
  players:names.map(name=>({name,count:0,bonus:0,shifted:false,collection:[]})),shifts:[],last:null,finish:null};
}
const down=(g,i)=>inside(i)&&g.taken[i]===null&&!g.open.includes(i);
export function legal(g,seat){
 if(g.phase!=='playing'||g.active!==seat)return [];
 if(g.step==='study')return [{kind:'fold'}];
 const ids=g.taken.flatMap((_,i)=>down(g,i)?[i]:[]);
 const out=ids.map(at=>({kind:'lift',at}));
 if(!g.players[seat].shifted&&g.open.length===0){
  for(const a of ids)for(const b of ids)if(a<b&&adjacent(a,b))out.push({kind:'shift',a,b});
 }
 return out;
}
function close(g){
 const counts=g.players.map(p=>p.count),bonus=g.players.map(p=>p.bonus),score=counts.map((n,i)=>n+bonus[i]);
 g.phase='finished';g.step='closed';g.finish={counts,bonus,score,winner:score[0]===score[1]?null:score[0]>score[1]?0:1};
}
export function move(g,seat,action){
 const word=action?.kind;
 const args=word==='shift'&&inside(action.a)&&inside(action.b)?[Math.min(action.a,action.b),Math.max(action.a,action.b)]:null;
 const a=legal(g,seat).find(x=>x.kind===word&&(word==='lift'?x.at===action.at:word==='shift'?args&&x.a===args[0]&&x.b===args[1]:true));
 if(!a)throw Error('这一步不能提交，请查看当前展册可操作的笺。');
 const s=structuredClone(g);s.n++;
 if(a.kind==='fold'){
  s.open=[];s.step='lift';s.last={kind:'fold',seat,n:s.n};return s;
 }
 if(a.kind==='shift'){
  const {a:from,b:to}=a;
  [s.deck[from],s.deck[to]]=[s.deck[to],s.deck[from]];
  s.players[seat].shifted=true;
  const note={kind:'shift',a:from,b:to,seat,n:s.n};s.shifts.push(note);s.last=note;return s;
 }
 const i=a.at;s.open.push(i);
 if(s.open.length===1){s.last={kind:'lift',at:i,seat,n:s.n};return s;}
 const [one,two]=s.open;
 s.turns++;
 if(s.deck[one]!==s.deck[two]){
  s.step='study';s.active=1-seat;s.last={kind:'miss',a:one,b:two,seat,n:s.n};return s;
 }
 s.taken[one]=seat;s.taken[two]=seat;s.open=[];
 const win=s.players[seat],bonus=row(one)===row(two)?1:0;
 win.count++;win.bonus+=bonus;win.collection.push({stamp:s.deck[one],bonus,positions:[one,two]});
 s.last={kind:'pair',a:one,b:two,stamp:s.deck[one],bonus,seat,n:s.n};
 if(s.taken.every(x=>x!==null))close(s);
 return s;
}
export function visible(g,seat){
 const cells=g.taken.map((x,i)=>x!==null?{mode:'gone',by:x}:g.open.includes(i)?{mode:'up',stamp:g.deck[i]}:{mode:'down'});
 const {phase,active,step,first,n,turns,open,last,shifts,players,finish}=g;
 return structuredClone({phase,active,step,first,n,turns,open,last,shifts,cells,players,finish,legal:legal(g,seat)});
}
