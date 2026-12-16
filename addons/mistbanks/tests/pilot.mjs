import {COLS,ROWS,shortest} from '../public/mistbanks/engine.mjs';
export function pilot(g,seat,variant=0){
 const target=seat===0?0:ROWS-1,enemy=1-seat,n=g.n;
 if(n===0)return g.legal.find(a=>a.kind==='gate'&&a.o==='h'&&a.y===4&&a.x===2);
 if(n===2&&variant!==3){
  const a=g.legal.find(a=>a.kind==='turn');if(a)return a;
 }
 const g0=g.legal.filter(a=>a.kind==='gate');
 if([5,6,10].includes(n)||variant===2&&n>=11&&n%5===0&&g.players[seat].stock>3){
  const now=g.shortest.map(p=>p.length-1);
  const sorted=g0.map(a=>[2*(a.d[enemy]-now[enemy])-1.7*(a.d[seat]-now[seat]),a]).sort((a,b)=>b[0]-a[0]);
  if(sorted[0]?.[0]>.4)return sorted[0][1];
 }
 const paths=g.legal.filter(a=>a.kind==='cross').map(a=>{
  const d=shortest(g.walls,a.to,target).length;
  return [d+(variant%2?Math.abs(a.to%COLS-3):Math.abs(a.to%COLS-1))/30,a];
 });
 return paths.sort((a,b)=>a[0]-b[0])[0]?.[1];
}
