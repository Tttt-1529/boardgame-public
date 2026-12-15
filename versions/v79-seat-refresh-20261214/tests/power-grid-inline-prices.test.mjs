import assert from 'node:assert/strict';
import {mapData} from '../engine/power-grid/maps.mjs';
import {validRegions} from '../engine/power-grid/game.mjs';
import {mapDiagram} from '../engine/power-grid/presentation.mjs';
import {fitNetwork,routeBadge} from '../app/power-grid/map-layout.mjs';

const overlaps=(a,b,x,y)=>Math.abs(a.x-b.x)<x&&Math.abs(a.y-b.y)<y;
let checked=0;
for(const name of ['germany','china','north-america']){
  const regions=mapData(name).regions.map(r=>r.id);
  const subsets=Array.from({length:2**regions.length},(_,mask)=>regions.filter((_,i)=>(mask>>i)&1));
  const allowed=subsets.filter(ids=>[2,3,4,5,6].some(seats=>validRegions(ids,seats,name)));
  for(const ids of [...allowed,regions]){
    const input=mapDiagram(ids,name);
    for(const aspect of [.48,.53,.7,.95,1.3,1.6,1.85,2.2,2.6,3]){
      const board=fitNetwork(input,aspect),context=[name,ids.join(','),aspect].join(' ');
      assert.deepEqual(board.labels.map(({a,b,w})=>[a,b,w]),input.edges,context);
      const [left,top,width,height]=board.viewBox.split(' ').map(Number);
      const byId=new Map(board.cities.map(c=>[c.id,c]));
      for(const [i,city] of board.cities.entries()){
        assert.ok(!board.cities.slice(i+1).some(c=>overlaps(c,city,132,76)),context+' city '+city.id);
      }
      for(const [i,label] of board.labels.entries()){
        assert.ok(!board.labels.slice(i+1).some(b=>overlaps(b,label,routeBadge.x*2,routeBadge.y*2)),context+' duplicate charge position');
        assert.ok(!board.cities.some(city=>overlaps(city,label,66+routeBadge.x,38+routeBadge.y)),context+' hidden charge');
        assert.ok(label.x-routeBadge.x>=left&&label.x+routeBadge.x<=left+width&&label.y-routeBadge.y>=top&&label.y+routeBadge.y<=top+height,context);
        assert.ok(label.inline,context+' '+label.a+' '+label.b+' has no inline price');
        const points=[...label.path.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(match=>[+match[1],+match[2]]);
        assert.ok(points.slice(1).some(([x,y],j)=>{
          const [px,py]=points[j],dx=x-px,dy=y-py,d=dx*dx+dy*dy;
          const t=d?((label.x-px)*dx+(label.y-py)*dy)/d:0;
          return t>=0&&t<=1&&Math.hypot(label.x-px-t*dx,label.y-py-t*dy)<.12;
        }),context+' price must sit on its own pipe');
        assert.equal(label.path.split(' ')[0],'M'+byId.get(label.a).x.toFixed(1),context);
        assert.equal(label.reversePath.split(' ')[0],'M'+byId.get(label.b).x.toFixed(1),context);
      }
      checked++;
    }
  }
}
console.log(JSON.stringify({maps:3,layouts:checked,routeCostsPreserved:true,routePricesClear:true,cityPlaquesClear:true}));
