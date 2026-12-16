/** Original, deterministic rules; only visible() may cross the seat boundary. */
export const MOTIFS=Object.freeze(['潮','帆','星','礁']);
export const STEPS=4, HAND=4, MESSAGE_MAX=5, FOG_MAX=3, TARGET=12;
const COPIES=[2,2,2,1], ALL=15;
const bit=i=>1<<i, other=i=>1-i;
const check=(b,text)=>{if(!b)throw new Error(text);};
function shuffle(arr,seed){
 let rng=seed>>>0;
 const next=()=>{rng=(rng+0x6D2B79F5)>>>0;let n=Math.imul(rng^rng>>>15,1|rng);n^=n+Math.imul(n^n>>>7,61|n);return (n^n>>>14)>>>0;};
 const word=new Uint32Array(1), secure=()=>crypto.getRandomValues(word)[0];
 for(let i=arr.length-1;i>0;i--){
  const n=i+1, ceiling=0x100000000-(0x100000000%n);
  const generator=seed===undefined?secure:next;
  let value;do{value=generator();}while(value>=ceiling);
  const j=value%n;[arr[j],arr[i]]=[arr[i],arr[j]];
 }
}
function draw(g,i){
 const face=g.deck.pop();
 if(face)g.hands[i].push({id:g.next++,s:face.s,n:face.n,ks:ALL,kn:ALL});
}
export function initial({seed,first=0,names=['操灯员','观潮员']}={}){
 check(first===0||first===1,'没有这个座位。');
 const deck=MOTIFS.flatMap((_,s)=>COPIES.flatMap((q,n)=>Array.from({length:q},()=>({s,n:n+1}))));
 shuffle(deck,seed);
 const g={phase:'playing',active:first,first,names:names.slice(0,2),turn:0,deck,hands:[[],[]],next:1,towers:[0,0,0,0],messages:3,fog:0,
  beacon:null,beaconUsed:false,discard:[],trail:[],finalTurns:null,result:null};
 for(let j=0;j<HAND;j++)for(let i=0;i<2;i++)draw(g,i);
 return g;
}
const face=q=>({s:q.s,n:q.n});
function end(g,reason){
 const lit=g.towers.reduce((a,b)=>a+b,0);
 g.phase='finished';g.result={reason,lit,goal:TARGET,limit:STEPS*MOTIFS.length,won:reason!=='fog'&&lit>=TARGET};
}
export function move(g,i,a){
 check((i===0||i===1)&&g.phase==='playing'&&g.active===i,'此时不能操作。');
 check(a&&typeof a==='object'&&!Array.isArray(a),'请选择一个操作。');
 const out=structuredClone(g), partner=other(i), previousFinal=g.finalTurns;
 const item={kind:a.kind,seat:i}, idx=out.hands[i].findIndex(c=>c.id===a.id);
 if(a.kind==='hint'){
  check(out.messages>0,'已经没有传讯格了。');
  check((a.axis==='s'||a.axis==='n')&&Number.isInteger(a.value)&&a.value>=(a.axis==='s'?0:1)&&a.value<=(a.axis==='s'?3:4),'提示的类别或值无效。');
  const target=out.hands[partner], flag=bit(a.axis==='s'?a.value:a.value-1), k='k'+a.axis;
  const positions=target.flatMap((q,j)=>q[a.axis]===a.value?[j+1]:[]);
  check(positions.length>0,'搭档没有符合的牌。');
  check(target.some(q=>q[a.axis]===a.value?q[k]!==flag:(q[k]&flag)!==0),'这些线索已经透露过了。');
  for(const q of target)q[k]=q[a.axis]===a.value?flag:q[k]&~flag;
  out.messages--;Object.assign(item,{axis:a.axis,value:a.value,positions});
 }else if(a.kind==='beacon'){
  check(!out.beaconUsed&&Number.isInteger(a.s)&&a.s>=0&&a.s<MOTIFS.length&&out.towers[a.s]<STEPS,'此时不能设置返讯信标。');
  out.beaconUsed=true;out.beacon=a.s;item.s=a.s;
 }else{
  check((a.kind==='signal'||a.kind==='salvage')&&idx>=0,'请选择自己当前手上的一张牌。');
  const [c]=out.hands[i].splice(idx,1);item.card=face(c);item.position=idx+1;
  if(a.kind==='salvage'){
   check(out.messages<MESSAGE_MAX,'传讯格已满，暂不能回收。');
   out.messages++;out.discard.push({...item.card,why:'salvage'});
  }else if(out.towers[c.s]+1===c.n){
   out.towers[c.s]++;item.lit=true;
   const reward=(c.n===STEPS?1:0)+(out.beacon===c.s?2:0);
   item.returned=Math.min(MESSAGE_MAX-out.messages,reward);
   if(out.beacon===c.s){out.beacon=null;item.beacon=true;}
   out.messages+=item.returned;
  }else{
   out.fog++;item.lit=false;out.discard.push({...item.card,why:'fog'});
  }
  if(out.fog<FOG_MAX&&!out.towers.every(n=>n===STEPS)){
   const hasCards=out.deck.length>0;draw(out,i);
   if(hasCards&&out.deck.length===0)out.finalTurns=2;
  }
 }
 out.turn++;out.trail=[...g.trail,item].slice(-8);out.active=partner;
 if(out.fog===FOG_MAX)end(out,'fog');
 else if(out.towers.every(n=>n===STEPS))end(out,'complete');
 else if(previousFinal!==null&&--out.finalTurns===0)end(out,'deck');
 return out;
}
const maskIndices=(mask,offset)=>[0,1,2,3].filter(i=>mask&bit(i)).map(i=>i+offset);
export function visible(g,i){
 check(i===0||i===1,'没有这个座位。');
 const shown=(q,j)=>({id:q.id,...(j===i?{}:face(q)),motifs:maskIndices(q.ks,0),steps:maskIndices(q.kn,1)});
 return {phase:g.phase,active:g.active,first:g.first,names:g.names.slice(),turn:g.turn,towers:g.towers.slice(),
  hands:g.hands.map((h,j)=>h.map(q=>shown(q,j))),deckCount:g.deck.length,messages:g.messages,fog:g.fog,
  beacon:g.beacon,beaconUsed:g.beaconUsed,discard:g.discard.map(q=>({...q})),trail:structuredClone(g.trail),
  finalTurns:g.finalTurns,result:g.result?{...g.result}:null};
}
export function choices(v,i){
 if(!v||v.phase!=='playing'||v.active!==i)return [];
 const plays=v.hands[i].flatMap(c=>[{kind:'signal',id:c.id},...(v.messages<MESSAGE_MAX?[{kind:'salvage',id:c.id}]:[])]);
 const partner=v.hands[other(i)];
 if(v.messages>0)for(const axis of ['s','n'])for(const value of [0,1,2,3].map(n=>n+(axis==='n'?1:0))){
  const k=axis==='s'?'motifs':'steps';
  if(partner.some(q=>q[axis]===value)&&partner.some(q=>q[axis]===value?q[k].length>1:q[k].includes(value)))plays.push({kind:'hint',axis,value});
 }
 if(!v.beaconUsed)for(let s=0;s<MOTIFS.length;s++)if(v.towers[s]<STEPS)plays.push({kind:'beacon',s});
 return plays;
}
