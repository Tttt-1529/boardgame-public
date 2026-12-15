import {CITIES, EDGES, RESOURCES} from './data.mjs';
import {mapData} from './maps.mjs';

// Classic board slots, cheapest first. Occupied slots refill from the expensive end.
export const RESOURCE_PRICES = Object.fromEntries(RESOURCES.map(resource => [resource,
  resource === 'uranium' ? [1,2,3,4,5,6,7,8,10,12,14,16]
    : Array.from({length:24}, (_, index) => Math.floor(index / 3) + 1)
]));
export function resourceSlots(resource, stock) {
  const prices = RESOURCE_PRICES[resource];
  return prices.map((price, index) => ({price, occupied:index >= prices.length - stock}));
}

// Mirror the purchase order in game.mjs: take the cheapest occupied slots first.
export function resourcePreviewSlots(resource, stock, quantity) {
  const capacity = RESOURCE_PRICES[resource]?.length;
  if (!Number.isSafeInteger(capacity) || !Number.isSafeInteger(stock) || !Number.isSafeInteger(quantity) ||
      quantity < 1 || stock < quantity || stock > capacity) return [];
  return Array.from({length:quantity}, (_, index) => capacity - stock + index);
}

// Keep north at the top and the original relative city positions. Region selection
// never moves a city, so players can rely on the same geography between games.
export function mapDiagram(regions,map='germany') {
  // Open the short German links just enough for straight, unambiguous prices.
  const yNudge=map==='germany'?{FL:-15,OS:-2,DO:25,ES:8,DD:10,WU:5,LE:-5}:{};
  const xNudge=map==='germany'?{DO:20,DD:-20,KA:12,MD:-16,FU:-55}:{};
  const source=mapData(map);
  const cities=source.cities.filter(city=>regions.includes(city.region)).map(city=>({...city,x:52+city.x*(map==='germany'?1.25:1)+(xNudge[city.id]??0),y:45+city.y*(map==='china'?.85:map==='germany'?.95:.76)+(yNudge[city.id]??0)}));
  const ids=new Set(cities.map(city=>city.id));
  const edges=source.edges.filter(([a,b])=>ids.has(a)&&ids.has(b));
  const labels=placeLabels(cities,edges,{straight:true,precise:map==='germany'});
  if(!cities.length)return {cities,edges,labels,viewBox:'0 0 1100 845'};
  const left=Math.min(...cities.map(c=>c.x-52),...labels.map(l=>l.x-19))-12;
  const top=Math.min(...cities.map(c=>c.y-28),...labels.map(l=>l.y-19))-12;
  const right=Math.max(...cities.map(c=>c.x+52),...labels.map(l=>l.x+19))+12;
  const bottom=Math.max(...cities.map(c=>c.y+28),...labels.map(l=>l.y+19))+12;
  return {cities,edges,labels,viewBox:`${left} ${top} ${right-left} ${bottom-top}`};
}

export function placeLabels(cities,edges,{straight=false,precise=false}={}){
  const byId=new Map(cities.map(c=>[c.id,c])),placed=[];
  return edges.map(([a,b,w])=>{
    const from=byId.get(a),to=byId.get(b),dx=to.x-from.x,dy=to.y-from.y,distance=Math.hypot(dx,dy)||1;
    const nx=-dy/distance,ny=dx/distance;
    let best=null;
    for(const t of straight?[.5,.38,.62,.27,.73,.18,.82]:[.5,.4,.6,.3,.7,.2,.8])for(const offset of straight?[0]:[0,10,-10,20,-20,28,-28,38,-38]){
      const anchorX=from.x+dx*t,anchorY=from.y+dy*t;
      const x=anchorX+nx*offset,y=anchorY+ny*offset;
      // For Germany, test the entire 10px cost badge against the 92×40
      // city box. A center-only test allowed badges underneath city borders.
      const cityHits=cities.reduce((n,c)=>{
        if(!precise)return n+(Math.abs(c.x-x)<(straight?42:54)&&Math.abs(c.y-y)<(straight?23:28)?1:0);
        const gapX=Math.max(0,Math.abs(c.x-x)-46),gapY=Math.max(0,Math.abs(c.y-y)-20);
        return n+(Math.hypot(gapX,gapY)<13?1:0);
      },0);
      const labelHits=placed.reduce((n,l)=>n+(Math.abs(l.x-x)<(precise?24:straight?20:24)&&Math.abs(l.y-y)<(precise?22:straight?18:22)?1:0),0);
      const outside=!straight&&(x<18||x>1082||y<18||y>827);
      const score=cityHits*10000+labelHits*2500+(outside?5000:0)+Math.abs(offset)*12+Math.abs(t-.5)*30;
      if(!best||score<best.score)best={x,y,anchorX,anchorY,offset,t,score,cityHits};
    }
    // Bend the connection itself through a displaced cost marker.  A detached
    // badge (even with a leader) is ambiguous where several routes meet.
    const {t,x,y}=best,denominator=2*t*(1-t);
    const controlX=(x-(1-t)**2*from.x-t**2*to.x)/denominator;
    const controlY=(y-(1-t)**2*from.y-t**2*to.y)/denominator;
    const label={a,b,w,x,y,t,controlX,controlY,anchorX:best.anchorX,anchorY:best.anchorY,offset:best.offset,cityOverlap:best.cityHits>0};placed.push(label);return label;
  });
}

export function connectionLabel(a,b,cities){return placeLabels(cities,[[a.id,b.id,0]])[0];}
