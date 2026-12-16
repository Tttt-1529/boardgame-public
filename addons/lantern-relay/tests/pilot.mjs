import {choices,visible,MESSAGE_MAX} from '../public/lantern-relay/engine.mjs';
const valid=(g,i)=>g.qaView?choices(g.qaView,i):choices(visible(g,i),i);
export function pilot(g,turn=g.active){
 const list=valid(g,turn),h=g.hands[turn];
 if(!g.beaconUsed&&g.turn>=3&&g.messages<=3){const t=h.find(c=>c.n===g.towers[c.s]+1);if(t)return {kind:'beacon',s:t.s};}
 const k=h.find(c=>c.n===g.towers[c.s]+1);
 if(k)return list.find(a=>a.kind==='signal'&&a.id===k.id);
 const salvage=h.find(c=>c.n<=g.towers[c.s]||g.hands.flat().filter(q=>q.n===c.n&&q.s===c.s).length>1);
 if(salvage&&g.messages<MESSAGE_MAX)return list.find(a=>a.kind==='salvage'&&a.id===salvage.id);
 const other=g.hands[1-turn].find(c=>c.n===g.towers[c.s]+1);
 if(g.messages>1&&other){
  const a=list.find(a=>a.kind==='hint'&&((a.axis==='n'&&a.value===other.n)||(a.axis==='s'&&a.value===other.s)));if(a)return a;
 }
 return list.find(a=>a.kind==='salvage')??list.find(a=>a.kind==='hint')??list[0];
}

export function browserAction(v0,v1){
 const i=v0.active, v=[v0,v1][i], list=choices(v,i);
 const hands=[v1.hands[0],v0.hands[1]].map(h=>h.map(q=>({...q,
  ks:q.motifs.reduce((a,s)=>a|(1<<s),0),kn:q.steps.reduce((a,n)=>a|(1<<(n-1)),0)
 })));
 const g={...v, hands, first:v.first,active:i,qaView:v};
 const a=g.turn===0?list.find(x=>x.kind==='hint'&&x.axis==='n'&&x.value===1)??list.find(x=>x.kind==='hint'):pilot(g);
 const index=list.findIndex(x=>JSON.stringify(x)===JSON.stringify(a));
 if(index<0)throw new Error('QA action not available in projected view');
 return {a,index};
}
