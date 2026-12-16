// Deterministic transparent play, not a claim of game balance.
import {flower,neighbors} from '../public/rainstep-terraces/engine.mjs';
export function pilot(g,variant=0){
 const i=g.active, you=g.players[i], other=g.crews[1-i], team=g.crews[i], cell=g.ground;
 const hash=(x,n)=>(((x+19)*(variant*67+79))^(n*157+variant*71))%277/277;
 const points=a=>{
  if(a.kind==='walk'){
   const bloom=cell[a.to].h===3&&!you.blooms.includes(flower(a.to));
   const target=neighbors(a.to).filter(j=>!cell[j].gate&&cell[j].h<=cell[a.to].h+1&&cell[j].h>=2&&!you.blooms.includes(flower(j))&&!other.includes(j)).length;
   return (bloom?120:0)+cell[a.to].h*5+target*2.5-neighbors(a.to).filter(j=>other.includes(j)).length+hash(a.to+2*a.from,g.n);
  }
  if(a.kind==='gate')return 24+other.filter(k=>neighbors(k).includes(a.at)).length*3-team.filter(k=>neighbors(k).includes(a.at)).length+hash(a.at,g.n);
  return 5+cell[a.at].h*4+(!you.blooms.includes(flower(a.at))?5:0)+team.filter(k=>neighbors(k).includes(a.at)).length*2-other.filter(k=>neighbors(k).includes(a.at)).length*6+hash(a.at,g.n);
 };
 return g.legal.reduce((best,a)=>!best||points(a)>points(best)?a:best,null);
}
