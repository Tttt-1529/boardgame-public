import test from 'node:test';
import assert from 'node:assert/strict';
import {isPool,initial,move,legal,flips,visible} from '../public/avian-tide-mirrors/engine.mjs';
import {pilot} from './pilot.mjs';
const act=(at,shield=null)=>({kind:'reflect',at,shield});
function fixture(s,active=0){
 const g=initial({first:active,seed:0});
 assert.equal(s.length,36,s);
 g.board=[...s].map(x=>x==='-'?null:Number(x));g.n=g.board.filter(x=>x!==null).length-4;
 return g;
}
function empty(own,opp,active=0){
 const g=fixture('-'.repeat(36),active);g.n=0;
 for(const i of own)g.board[i]=active;for(const i of opp)g.board[i]=1-active;
 return g;
}
function independent(g,seat,at){
 if(g.board[at]!==null)return [];
 const captured=new Set();
 // Consider each opposing disk as a potential endpoint; the two vectors must align.
 for(let i=0;i<36;i++)if(g.board[i]===1-seat){
  const dx=i%6-at%6,dy=Math.floor(i/6)-Math.floor(at/6);
  if(dx!==0&&dy!==0&&Math.abs(dx)!==Math.abs(dy))continue;
  const x=Math.sign(dx),y=Math.sign(dy);let a=at%6+x,b=Math.floor(at/6)+y;
  const ray=[];
  while(a>=0&&a<6&&b>=0&&b<6&&g.board[b*6+a]===1-seat&&!(g.shield?.seat===1-seat&&g.shield.at===b*6+a)){
   ray.push(b*6+a);a+=x;b+=y;
  }
  if(a>=0&&a<6&&b>=0&&b<6&&g.board[b*6+a]===seat)for(const j of ray)captured.add(j);
 }
 return [...captured].sort((a,b)=>a-b);
}
test('integer placement and both center layouts; row edges cannot wrap',()=>{
 for(const seed of [0,1]){
  const g=initial({first:seed,seed});
  assert.deepEqual(g.tally,{raw:[2,2],pools:[0,0],score:[2,2]});
  assert.equal(legal(g,seed).length,4);assert(!legal(g,1-seed).length);
  assert.equal(g.board.filter(x=>x===null).length,32);
  assert.throws(()=>move(g,seed,act(-1)));assert.throws(()=>move(g,seed,act(8.2)));assert.throws(()=>move(g,seed,act(14)));
 }
 const g=empty([7],[6]);
 assert.deepEqual(flips(g,0,5),[]);
 assert.deepEqual(flips(g,0,37),[]);
 assert.deepEqual(flips(g,0,8),[]);
});
test('multiray no partial flip through shield, accepted nonblocked rays continue, no preview mutation',()=>{
 const g=empty([10,21,19],[8,9,13,14]);
 assert.deepEqual(flips(g,0,7),[[8,9],[13],[14]]);
 g.shield={seat:1,at:9};
 assert.deepEqual(flips(g,0,7),[[13],[14]]);
 assert.throws(()=>move(g,0,act(7,8)));
 const before=JSON.stringify(g);const s=move(g,0,act(7,14));
 assert.equal(before,JSON.stringify(g));assert.equal(s.board[8],1);assert.equal(s.board[9],1);assert.equal(s.board[13],0);assert.equal(s.board[14],0);
 assert(s.players[0].spent);assert(!s.players[1].spent);
 if(s.shield)assert.deepEqual(s.shield,{at:14,seat:0});
 const reuse=empty([10],[8,9]);reuse.players[0].spent=true;
 assert.throws(()=>move(reuse,0,act(7,8)));assert.equal(move(reuse,0,act(7)).board[8],0);
});
test('shield expires on automatic pass; both logical passes cannot falsely end a still playable board',()=>{
 const entirely=fixture('0000000-011-000000001000110000100000',1);
 const s=move(entirely,1,act(7,8));assert.deepEqual(s.notes.at(-1).passes,[0,1]);assert.equal(s.shield,null);
 assert.equal(s.phase,'playing');assert.equal(s.active,0);assert.deepEqual(legal(s,0).map(x=>x.at),[11]);
 const one=fixture('-10001-11111010010010000001100000000',0);
 const t=move(one,0,act(0,7));assert.deepEqual(t.notes.at(-1).passes,[1]);
 assert.equal(t.phase,'playing');assert.equal(t.active,0);assert.equal(t.shield,null);
 const g=initial({seed:0,first:0}),a=legal(g,0)[0],first=move(g,0,act(a.at,a.flips[0]));
 assert.equal(first.shield?.at,a.flips[0]);
 if(first.active===1){const b=legal(first,1)[0];assert.equal(move(first,1,act(b.at)).shield,null);}
});
test('real end states: early natural stall, weighted majority can differ from raw pieces, equal score remains tie',()=>{
 const g=fixture('000000101101001011000111001111--0000',1),s=move(g,1,act(30));
 assert.deepEqual(s.finish,{reason:'no-pincer',raw:[17,18],pools:[3,1],score:[20,19],winner:0});
 assert.equal(legal(s,0).length,0);assert.throws(()=>move(s,0,act(31)));
 const t=fixture('-11111001011000111110011100000000000',1),a=move(t,1,act(0));
 assert.deepEqual(a.finish,{reason:'full',raw:[17,19],pools:[3,1],score:[20,20],winner:null});
 assert.deepEqual(Array.from({length:36},(_,i)=>i).filter(isPool),[7,10,25,28]);
});
test('128 full games, ordinary/pool scores exact, all legal turn rays compared independently',()=>{
 let actions=0,lines=0,skips=0,caps=0;
 for(let k=0;k<128;k++){
  let g=initial({first:k%2,seed:k>>1});
  while(g.phase==='playing'){
   const i=g.active,r=visible(g,i);
   for(let j=0;j<36;j++){
    const expected=independent(g,i,j);
    const got=flips(g,i,j).flat().sort((a,b)=>a-b);assert.deepEqual(got,expected);
    assert.equal(r.legal.some(a=>a.at===j),expected.length>0);
   }
   assert(!legal(g,1-i).length);
   const a=pilot(r,k+1),s=move(g,i,a);actions++;const n=s.notes.at(-1);
   assert.equal(s.n,g.n+1);
   assert.equal(s.board.filter((v,j)=>v!==g.board[j]).length,n.flips.length+1);
   assert(s.tally.raw.every((n,j)=>s.board.filter(x=>x===j).length===n));
   assert(s.tally.pools.every((n,j)=>s.board.filter((x,i)=>x===j&&isPool(i)).length===n));
   assert.deepEqual(s.tally.score,s.tally.raw.map((n,j)=>n+s.tally.pools[j]));
   assert(s.n<=32);
   skips+=n.passes.length;lines+=n.rays.length;if(n.shield!==null)caps++;
   g=s;
  }
  assert(g.finish&&g.n>2);
 }
 assert(skips>0&&caps===256&&lines>actions);
 console.log(JSON.stringify({games:128,actions,lines,skips,caps}));
});
