const plaque = {x:66,y:38};
export const routeBadge = {x:15,y:10.5};
const pointAt = (a,b,t) => ({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const contains = (a,b,x,y) => Math.abs(a.x-b.x)<x && Math.abs(a.y-b.y)<y;

function crosses(a,b,c,x,y){
  let lo=0,hi=1;
  for(const [start,end,min,max] of [[a.x,b.x,c.x-x,c.x+x],[a.y,b.y,c.y-y,c.y+y]]){
    const delta=end-start;
    if(delta===0){if(start<min||start>max)return false;continue;}
    const first=(min-start)/delta,last=(max-start)/delta;
    lo=Math.max(lo,Math.min(first,last));
    hi=Math.min(hi,Math.max(first,last));
    if(lo>hi)return false;
  }
  return true;
}

function routeBetween(a,b,cities){
  const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy)||1;
  const normal={x:-dy/length,y:dx/length};
  const nearby=cities.filter(c=>c!==a&&c!==b&&
    c.x>=Math.min(a.x,b.x)-160&&c.x<=Math.max(a.x,b.x)+160&&
    c.y>=Math.min(a.y,b.y)-135&&c.y<=Math.max(a.y,b.y)+135);
  let best;
  for(const offset of [0,28,-28,48,-48,70,-70,90,-90]){
    const inset=Math.min(.30,Math.abs(offset)/length);
    const points=[a];
    if(offset){
      for(const fraction of [inset,1-inset]){
        const p=pointAt(a,b,fraction);
        points.push({x:p.x+normal.x*offset,y:p.y+normal.y*offset});
      }
    }
    points.push(b);
    const segments=points.slice(1).map((p,i)=>({a:points[i],b:p,length:Math.hypot(p.x-points[i].x,p.y-points[i].y)}));
    const blocks=nearby.filter(c=>segments.some(s=>crosses(s.a,s.b,c,plaque.x+3,plaque.y+3))).length;
    const distance=segments.reduce((sum,s)=>sum+s.length,0);
    const score=blocks*3000+distance+Math.abs(offset)*.7;
    if(!best||score<best.score)best={points,segments,distance,score};
    if(offset===0&&blocks===0)break;
  }
  return best;
}

function locateBadge(route,cities,placed,otherSegments){
  let best;
  for(const segment of route.segments){
    const samples=Math.max(2,Math.ceil(segment.length/5));
    for(let i=1;i<samples;i++){
      const p=pointAt(segment.a,segment.b,i/samples);
      if(cities.some(c=>contains(c,p,plaque.x+routeBadge.x+2,plaque.y+routeBadge.y+2)))continue;
      if(placed.some(c=>contains(c,p,routeBadge.x*2+4,routeBadge.y*2+4)))continue;
      if(otherSegments.some(s=>crosses(s.a,s.b,p,routeBadge.x+2,routeBadge.y+2)))continue;
      const center=pointAt(route.points[0],route.points.at(-1),.5);
      const score=Math.hypot(p.x-center.x,p.y-center.y);
      if(!best||score<best.score)best={...p,score,inline:true};
    }
  }
  return best??{...pointAt(route.points[0],route.points.at(-1),.5),inline:false};
}

function spacePlaques(cities){
  const gapX=plaque.x*2+42,gapY=plaque.y*2+34;
  const anchor=cities[0];
  // Keep the compass reading relative to the first city as the plaques spread.
  const sides=cities.map(city=>['x','y'].map(axis=>Math.sign(city[axis]-anchor[axis])));
  for(let sweep=0;sweep<40;sweep++){
    let moved=false;
    for(let i=0;i<cities.length;i++){
      const a=cities[i];
      for(let j=i+1;j<cities.length;j++){
        const b=cities[j],dx=b.x-a.x,dy=b.y-a.y;
        const xOverlap=gapX-Math.abs(dx),yOverlap=gapY-Math.abs(dy);
        if(xOverlap<.1||yOverlap<.1)continue;
        const axis=xOverlap<yOverlap*1.25?'x':'y';
        const gap=axis==='x'?xOverlap:yOverlap;
        const shift=((b[axis]-a[axis])<0?-1:1)*gap/2;
        a[axis]-=shift;
        b[axis]+=shift;
        moved=true;
      }
    }
    if(!moved)break;
    for(const [i,city] of cities.entries()){
      for(const [j,axis] of ['x','y'].entries()){
        const side=sides[i][j];
        city[axis]=side===0?anchor[axis]:
          side>0?Math.max(city[axis],anchor[axis]+1):Math.min(city[axis],anchor[axis]-1);
      }
    }
  }
  return cities;
}

// Display geometry only. All route endpoints and prices come from the native graph.
export function fitNetwork(diagram,aspect=1.45){
  if(!diagram.cities.length)return diagram;
  const xs=diagram.cities.map(c=>c.x),ys=diagram.cities.map(c=>c.y);
  const cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
  const xSpan=Math.max(...xs)-Math.min(...xs),ySpan=Math.max(...ys)-Math.min(...ys);
  const padX=85,padY=57,ratio=Math.max(.48,Math.min(3,aspect));
  const sx=Math.max(1,((ySpan+2*padY)*ratio-2*padX)/Math.max(1,xSpan));
  const sy=Math.max(1,((xSpan+2*padX)/ratio-2*padY)/Math.max(1,ySpan));
  let cities,routes,scale;
  for(const spacing of [1,1.12,1.26,1.43,1.65,2,2.45]){
    scale=spacing;
    cities=spacePlaques(diagram.cities.map(c=>({...c,x:cx+(c.x-cx)*sx*scale,y:cy+(c.y-cy)*sy*scale})));
    const byId=new Map(cities.map(c=>[c.id,c]));
    routes=diagram.edges.map(([a,b,w])=>({a,b,w,...routeBetween(byId.get(a),byId.get(b),cities)}));
    const placed=[];
    for(const route of [...routes].sort((a,b)=>a.distance-b.distance)){
      const otherSegments=routes.filter(r=>r!==route).flatMap(r=>r.segments);
      Object.assign(route,locateBadge(route,cities,placed,otherSegments));
      if(route.inline)placed.push(route);
    }
    const separated=cities.every((city,i)=>cities.slice(i+1).every(other=>!contains(city,other,2*plaque.x,2*plaque.y)));
    if(placed.length===routes.length&&separated)break;
  }
  const allPoints=routes.flatMap(r=>[...r.points,{x:r.x,y:r.y}]);
  const left=Math.min(...cities.map(c=>c.x-padX),...allPoints.map(p=>p.x-18));
  const right=Math.max(...cities.map(c=>c.x+padX),...allPoints.map(p=>p.x+18));
  const top=Math.min(...cities.map(c=>c.y-padY),...allPoints.map(p=>p.y-18));
  const bottom=Math.max(...cities.map(c=>c.y+padY),...allPoints.map(p=>p.y+18));
  const path=points=>points.map((p,i)=>(i?'L':'M')+p.x.toFixed(1)+' '+p.y.toFixed(1)).join(' ');
  const labels=routes.map(({a,b,w,x,y,inline,points})=>({a,b,w,x,y,inline,path:path(points),reversePath:path([...points].reverse())}));
  return {...diagram,cities,labels,mapTransform:`translate(${cx*(1-sx*scale)} ${cy*(1-sy*scale)}) scale(${sx*scale} ${sy*scale})`,viewBox:`${left} ${top} ${right-left} ${bottom-top}`};
}
