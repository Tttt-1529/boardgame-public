// Blank input is intentional: each relay book starts with a player-authored phrase.
export const COLORS=Object.freeze(['#28394d','#a53e48','#19806f','#bd751d','#6845a0']);
export const WIDTHS=Object.freeze([3,6,11]);
export const MAX_STROKES=28, MAX_POINTS=56;
const BAD_CONTROL=/[\u0000-\u001f\u007f\u202A-\u202E\u2066-\u2069]/u;
export function cleanText(value, max=60) {
  if (typeof value!=='string') return null;
  const s=value.trim().normalize('NFC');
  if (!s || BAD_CONTROL.test(s) || [...s].length>max) return null;
  return s;
}
const index=(n,low,high)=>Number.isInteger(n) && n>=low && n<=high;
export function cleanDrawing(input) {
  if(!Array.isArray(input) || !index(input.length,1,MAX_STROKES)) return null;
  const result=[];
  for(const s of input) {
    if(!s || !index(s.c,0,COLORS.length-1) || !index(s.w,0,WIDTHS.length-1) ||
       !Array.isArray(s.p) || !index(s.p.length,1,MAX_POINTS)) return null;
    if(!s.p.every(p=>Array.isArray(p) && p.length===2 && p.every(x=>index(x,0,1000)))) return null;
    result.push({c:s.c,w:s.w,p:s.p.map(p=>[...p])});
  }
  return result;
}
export const kind=step=>step===0?'prompt':step%2===1?'draw':'guess';
export function bookFor(capacity, seat, step) { return (seat+capacity-step%capacity)%capacity; }
export function newRelay(capacity) {
  if(!index(capacity,2,6)) throw new RangeError('Unsupported seats');
  return { capacity, phase:'writing', step:0, length:capacity===2?4:capacity,
    books:Array.from({length:capacity},()=>[]), submitted:Array(capacity).fill(false), votes:Array(capacity).fill('pending'), final:null };
}
const failure=reason=>({ok:false,reason});
export function submit(g,seat,payload) {
  if(!g||g.phase!=='writing') return failure('stage');
  if(!index(seat,0,g.capacity-1)||g.submitted[seat]) return failure('already');
  const type=kind(g.step);
  if(payload?.kind!==type) return failure('kind');
  const value=type==='draw'?cleanDrawing(payload.value):cleanText(payload.value);
  if(!value) return failure(type==='draw'?'drawing':'text');
  const next=structuredClone(g);
  next.books[bookFor(g.capacity,seat,g.step)].push({kind:type,seat,value});
  next.submitted[seat]=true;
  if(next.submitted.every(Boolean)){
    next.step++;
    if(next.step===next.length) next.phase='gallery';
    else next.submitted.fill(false);
  }
  return {ok:true,state:next};
}
export function vote(g,seat,pick) {
  if(!g||g.phase!=='gallery') return failure('stage');
  if(!index(seat,0,g.capacity-1)||g.votes[seat]!=='pending') return failure('already');
  if(pick!==null && (!index(pick,0,g.capacity-1)||pick===seat)) return failure('vote');
  const next=structuredClone(g);
  next.votes[seat]=pick;
  if(next.votes.every(v=>v!=='pending')){
    const stars=Array(g.capacity).fill(0);
    for(const v of next.votes) if(v!==null) stars[v]++;
    const max=Math.max(...stars);
    next.phase='finished';next.final={stars,winners:max?stars.flatMap((n,i)=>n===max?[i]:[]):[]};
  }
  return {ok:true,state:next};
}
export function publicRelay(g,seat) {
  if(!g)return null;
  const base={phase:g.phase,step:g.step,length:g.length,submitted:[...g.submitted]};
  if(g.phase==='writing'){
    const item=g.step>0 ? g.books[bookFor(g.capacity,seat,g.step)][g.step-1] : null;
    return {...base,kind:kind(g.step),input:item?{kind:item.kind,value:item.value}:null};
  }
  return {...base,books:g.books,hasVoted:g.votes[seat]!=='pending',
    voteCount:g.votes.filter(v=>v!=='pending').length,final:g.final};
}
