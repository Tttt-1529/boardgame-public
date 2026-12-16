export const LANES=Object.freeze(['朝云','燕渡','冠风','柳岸','归帆']);
export const WEIGHTS=Object.freeze([1,1,2,1,1]);
export const FAMILIES=Object.freeze(['绛鸢','靛燕','金蝶','翠鲤']);
export const HAND=4;
export const IDS=Object.freeze(Object.fromEntries(FAMILIES.flatMap((_,f)=>Array.from({length:8},(_,i)=>{
 const rank=i+1,id='k'+f+rank;return [id,Object.freeze({id,f,n:rank})];
}))));
const QUALITIES=Object.freeze(['','平飞','顺号','同纹','同阶','并翼']);
const assert=(b,s)=>{if(!b)throw Error(s);};
const checkLane=x=>Number.isInteger(x)&&x>=0&&x<LANES.length;
const tieCompare=(a,b)=>a.kind-b.kind||a.sum-b.sum;
export function rank(ids){
 assert(Array.isArray(ids)&&ids.length===3&&new Set(ids).size===3&&ids.every(id=>Object.hasOwn(IDS,id)),'阵型需要三张不同的有效纸鸢。');
 const cards=ids.map(id=>IDS[id]);
 const values=cards.map(t=>t.n).sort((a,b)=>a-b), [a,b,c]=values;
 const suit=cards.every(t=>t.f===cards[0].f), straight=b===a+1&&c===b+1;
 const kind=suit&&straight?5:a===c?4:suit?3:straight?2:1;
 return {kind,label:QUALITIES[kind],sum:a+b+c};
}
function shuffle(deck,seed){
 let state=seed>>>0;const buf=new Uint32Array(1);
 const next=seed===undefined?()=>crypto.getRandomValues(buf)[0]:()=>{
  let z=state=(state+0x6D2B79F5)>>>0;
  z=Math.imul(z^z>>>15,z|1);z^=z+Math.imul(z^z>>>7,z|61);return (z^z>>>14)>>>0;
 };
 for(let i=deck.length-1;i>=1;i--){
  const m=i+1, cap=0x100000000-(0x100000000%m);let k;do{k=next();}while(k>=cap);
  const j=k%m;[deck[j],deck[i]]=[deck[i],deck[j]];
 }
}
export function initial({seed,first=0,names=['燕引','松风']}={}){
 assert((first===0||first===1)&&names.length===2,'须有两个席位。');
 const deck=Object.keys(IDS);shuffle(deck,seed);
 const players=names.map(name=>({name,hand:[],shift:false}));
 for(let j=0;j<HAND;j++)for(let i=0;i<2;i++)players[i].hand.push(deck.pop());
 return {phase:'playing',first,active:first,turn:0,players,deck,lanes:LANES.map(()=>({sides:[[],[]],fullAt:[null,null],winner:null,ranks:null})),notes:[],finish:null};
}
const open=l=>l.winner===null;
function getPlayable(g,i){
 const p=g.players[i],legal=[];
 for(let j=0;j<g.lanes.length;j++){
  const target=g.lanes[j];if(!open(target)||target.sides[i].length===3)continue;
  for(const id of p.hand)legal.push({kind:'launch',id,lane:j});
  if(!p.shift)for(let from=0;from<g.lanes.length;from++){
   if(from===j||!open(g.lanes[from]))continue;
   for(const id of g.lanes[from].sides[i])legal.push({kind:'shift',id,from,lane:j});
  }
 }
 return legal;
}
function tally(g){
 const points=[0,0],count=[0,0];
 for(const [idx,l] of g.lanes.entries())if(l.winner!==null){
  points[l.winner]+=WEIGHTS[idx];count[l.winner]++;
 }
 return {points,count};
}
function result(g,why){
 const t=tally(g),diff=t.points[0]-t.points[1]||t.count[0]-t.count[1];
 g.phase='finished';g.finish={...t,winner:diff===0?null:diff>0?0:1,why};
}
export function move(g,i,a){
 assert((i===0||i===1)&&g.phase==='playing'&&i===g.active,'现在不能替这个席位行动。');
 assert(a&&checkLane(a.lane)&&typeof a.id==='string'&&Object.hasOwn(IDS,a.id),'请选择有效纸鸢和赛道。');
 const out=structuredClone(g), p=out.players[i], dst=out.lanes[a.lane],seq=out.turn+1;
 assert(open(dst)&&dst.sides[i].length<3,'这个赛道已裁定或你的三个位置已满。');
 const n={kind:a.kind,id:a.id,to:a.lane,seat:i,movedFrom:null,verdict:null};
 if(a.kind==='launch'){
  const k=p.hand.indexOf(a.id);assert(k>=0,'只能放自己的手牌。');
  p.hand.splice(k,1);
  if(out.deck.length)p.hand.push(out.deck.pop());
 }else if(a.kind==='shift'){
  assert(!p.shift&&checkLane(a.from)&&a.from!==a.lane,'你只能换一次到另一条未裁赛道。');
  const src=out.lanes[a.from],from=src.sides[i],k=from.indexOf(a.id);
  assert(open(src)&&k>=0,'只能换自己尚未裁定的纸鸢。');
  from.splice(k,1);src.fullAt[i]=null;p.shift=true;n.movedFrom=a.from;
 }else throw Error('请选择放飞或换列。');
 dst.sides[i].push(a.id);
 if(dst.sides[i].length===3)dst.fullAt[i]=seq;
 if(dst.sides.every(side=>side.length===3)){
  dst.ranks=dst.sides.map(rank);
  const d=tieCompare(...dst.ranks);
  dst.winner=d===0?(dst.fullAt[0]<dst.fullAt[1]?0:1):d>0?0:1;
  n.verdict={winner:dst.winner,weight:WEIGHTS[a.lane],ranks:structuredClone(dst.ranks)};
 }
 out.turn=seq;out.notes=[...out.notes,n].slice(-8);
 const t=tally(out);
 if(t.points.some(x=>x>=4))result(out,'four');
 else if(out.lanes.every(l=>!open(l)))result(out,'board');
 else if(getPlayable(out,1-i).length)out.active=1-i;
 else if(getPlayable(out,i).length)out.active=i;
 else result(out,'closed');
 return out;
}
export function visible(g,i){
 assert(i===0||i===1,'没有这个席位。');
 return {phase:g.phase,first:g.first,active:g.active,turn:g.turn,deckCount:g.deck.length,
  players:g.players.map((p,j)=>({name:p.name,count:p.hand.length,shift:p.shift,...(i===j?{hand:p.hand.slice()}:{})})),
  lanes:structuredClone(g.lanes),notes:structuredClone(g.notes),score:tally(g),
  finish:g.finish?structuredClone(g.finish):null,legal:g.phase==='playing'&&g.active===i?getPlayable(g,i):[]};
}
