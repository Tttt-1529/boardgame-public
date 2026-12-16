import { randomInt } from 'node:crypto';
import { items } from './public/items.mjs';

function mix(src, rng) {
  const out = [...src];
  for (let i = out.length - 1; i > 0; i--) {
    const j=rng(i+1);
    [out[i],out[j]]=[out[j],out[i]];
  }
  return out;
}

function perms(ids) {
  if(!ids.length) return [[]];
  return ids.flatMap((id,i)=>perms(ids.filter((_,j)=>i!==j)).map(t=>[id,...t]));
}

export function fits(order,{kind,a,b}) {
  const i=order.indexOf(a), j=(kind==='at'||kind==='not') ? b : order.indexOf(b);
  if(i<0||j<0) return false;
  switch(kind){
    case 'at': return i===j;
    case 'not': return i!==j;
    case 'left': return i<j;
    case 'next': return Math.abs(i-j)===1;
    case 'apart': return Math.abs(i-j)===2;
    case 'rightOf': return i===j+1;
    default: return false;
  }
}
export function solve(ids, clues) {
  return perms(ids).filter(p=>clues.every(c=>fits(p,c)));
}

export function newCase(seats, difficulty, previous=null, rng=randomInt) {
  if(![2,3,4].includes(seats)||!['harbor','fog'].includes(difficulty)) throw new RangeError('case parameters');
  const length = difficulty==='fog'?6:5;
  for(let turn=0;turn<64;turn++){
    const solution=mix(items.map((_,i)=>i),rng).slice(0,length);
    if(previous?.join(',')===solution.join(',')) continue;
    const ids=[...solution].sort((a,b)=>a-b);
    const pool=[];
    for (const a of ids){
      for(const b of ids) if(a!==b){
        for(const kind of ['left','next','apart','rightOf']){
          if((kind==='next'||kind==='apart')&&a>b) continue;
          if(fits(solution,{a,b,kind}))pool.push({kind,a,b});
        }
      }
      for(let b=0;b<length;b++){
        const kind=solution[b]===a?'at':'not';
        pool.push({kind,a,b});
      }
    }
    let viable=perms(ids), chosen=[];
    for(const c of mix(pool,rng)){
      if(c.kind==='at') continue; // Position of an item is never given outright.
      const partial=viable.filter(p=>fits(p,c));
      if(partial.length===viable.length)continue;
      // Early facts eliminate a modest portion of the search rather than solving it for the group.
      if(chosen.length<seats-1 && partial.length*3<viable.length)continue;
      chosen.push(c);
      viable=partial;
      if(viable.length===1) break;
    }
    if(viable.length!==1)continue;
    // Remove weaker clues that add nothing when all other facts are public.
    for(let i=chosen.length-1;i>=0;i--){
      const reduced=chosen.filter((_,j)=>j!==i);
      if(solve(ids,reduced).length===1)chosen=reduced;
    }
    if(chosen.length<seats||chosen.length>12)continue;
    if(chosen.filter(c=>['left','next','apart','rightOf'].includes(c.kind)).length<3)continue;
    return {
      difficulty, ids, solution,
      clues:mix(chosen,rng).map((c,id)=>({...c,id,seat:id%seats})),
      pins:[], board:Array(length).fill(null), boardVersion:0,
      seals:[], trial:1, checks:[], phase:'investigate', last:null
    };
  }
  throw new Error('could not generate a unique case');
}
export function publicCase(g,seat) {
  if(!g)return null;
  const {difficulty,ids,pins,board,boardVersion,seals,trial,checks,phase,last}=g;
  return {
    difficulty,ids,pins,board,boardVersion,seals,trial,checks,phase,last,
    total:g.clues.length,
    mine:g.clues.filter(c=>c.seat===seat),
    evidence:pins.map(id=>g.clues[id]),
    solution:phase==='investigate'?null:g.solution
  };
}
const fail=reason=>({ok:false,reason});
export function play(g, seat, action, seats) {
  if(g.phase!=='investigate'||!action||typeof action!=='object'||Array.isArray(action)) return fail('stage');
  const {kind,id,slot,version,trial}=action;
  if(trial!==g.trial)return fail('trial');
  if(kind==='pin') {
    if(!Number.isInteger(id)||g.clues[id]?.seat!==seat)return fail('foreign-clue');
    if(g.pins.includes(id))return fail('already');
    return {ok:true,state:{...g,pins:[...g.pins,id],last:{kind,seat,id}}};
  }
  if(version!==g.boardVersion)return fail('board-changed');
  if(kind==='move'||kind==='clear') {
    if(!Number.isInteger(slot)||slot<0||slot>=g.board.length)return fail('slot');
    const board=[...g.board];
    if(kind==='clear'){
      if(board[slot]===null)return fail('already');
      board[slot]=null;
    }else{
      if(!g.ids.includes(id))return fail('item');
      const from=board.indexOf(id);
      if(from===slot)return fail('already');
      if(from!==-1)board[from]=board[slot];
      board[slot]=id;
    }
    return {ok:true,state:{...g,board,boardVersion:version+1,seals:[],last:{kind,seat,slot,id}}};
  }
  if(kind!=='seal')return fail('action');
  if(g.pins.length!==g.clues.length||g.board.includes(null))return fail('unfinished');
  if(g.seals.includes(seat)||seat<0||seat>=seats)return fail('already');
  const seals=[...g.seals,seat];
  if(seals.length<seats)return {ok:true,state:{...g,seals,last:{kind,seat}}};
  const matches=g.board.reduce((n,item,i)=>n+Number(item===g.solution[i]),0);
  const checks=[...g.checks,{trial,matches}];
  if(matches===g.solution.length||trial===3){
    return {ok:true,state:{...g,seals,checks,phase:matches===g.solution.length?'solved':'archived',last:{kind:'finish',seat}}};
  }
  return {ok:true,state:{...g,seals:[],checks,trial:trial+1,last:{kind:'check',seat}}};
}
