import test from'node:test';import assert from'node:assert/strict';import{fitNetwork}from'../app/power-grid/map-layout.mjs';import{publicGridCues}from'../app/power-grid/physical-events.mjs';import{mapDiagram}from'../engine/power-grid/presentation.mjs';import{mapData}from'../engine/power-grid/maps.mjs';import{createGrid,applyGrid,gridView,actor,actualMarket,powerPlans,buildCost}from'../engine/power-grid/game.mjs';import{PLANTS,PAYMENT}from'../engine/power-grid/data.mjs';
const seats=Array.from({length:6},(_,i)=>({id:'company'+i,name:'公司'+i}));const room=(g,version=0)=>({code:'PG123456',version,game:gridView(g)});
function displayPoints(path){
 const points=[...path.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(match=>match.slice(1).map(Number));
 assert(points.length>=2);
 assert.equal(path,points.map(([x,y],i)=>(i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)).join(' '));
 return points;
}

test('responsive network preserves the native graph, compass and both drawn path directions',()=>{
 for(const map of ['germany','china','north-america'])for(let n=2;n<=6;n++){
  const game=createGrid(seats.slice(0,n),{seed:4342,map});
  const raw=mapDiagram(game.regions,map),copy=structuredClone(raw);
  for(const ratio of [.4,.7,1.4,2]){
   const diagram=fitNetwork(raw,ratio),[x,y,w,h]=diagram.viewBox.split(' ').map(Number);
   const cities=new Map(diagram.cities.map(city=>[city.id,city]));
   assert.deepEqual(diagram.edges,raw.edges);
   assert.deepEqual(diagram.cities.map(c=>[c.id,c.name,c.region]),raw.cities.map(c=>[c.id,c.name,c.region]));
   assert.deepEqual(diagram.labels.map(l=>[l.a,l.b,l.w]),raw.labels.map(l=>[l.a,l.b,l.w]));
   for(const [i,city] of diagram.cities.entries()){
    assert(city.x-66>=x&&city.x+66<=x+w&&city.y-38>=y&&city.y+38<=y+h);
    for(const axis of ['x','y']){
     assert.equal(Math.sign(city[axis]-diagram.cities[0][axis]),Math.sign(raw.cities[i][axis]-raw.cities[0][axis]),map+' '+city.name+' '+axis);
    }
   }
   for(const label of diagram.labels){
    assert(Number.isFinite(label.x)&&Number.isFinite(label.y));
    const points=displayPoints(label.path);
    assert.deepEqual(displayPoints(label.reversePath),points.slice().reverse());
    const [first,last]=[points[0],points.at(-1)];
    for(const [point,city] of [[first,cities.get(label.a)],[last,cities.get(label.b)]]){
     assert(Math.abs(point[0]-city.x)<.051&&Math.abs(point[1]-city.y)<.051);
    }
    if(label.inline){
     assert(points.slice(1).some(([bx,by],i)=>{
      const [ax,ay]=points[i],dx=bx-ax,dy=by-ay,size=Math.hypot(dx,dy);
      const along=((label.x-ax)*dx+(label.y-ay)*dy)/size;
      return along>=-.05&&along<=size+.05&&Math.abs((label.x-ax)*dy-(label.y-ay)*dx)/size<.08;
     }),'内嵌费用必须位于所属管线上');
    }
   }
  }
  assert.deepEqual(raw,copy);
 }
});
function auctions(){let g=createGrid(seats.slice(0,2),{seed:5543});while(g.phase==='auction'){const id=actor(g);g=applyGrid(g,id,g.auction?{type:'pass'}:{type:'auction',plant:actualMarket(g)[0]});}return g;}
test('bid and won plant cues follow native ownership, not the last bidder or local player',()=>{const g=createGrid(seats.slice(0,2),{seed:5543}),id=actor(g),a=applyGrid(g,id,{type:'auction',plant:actualMarket(g)[0]}),bid=publicGridCues(room(g),room(a,1));assert.equal(bid.length,1);assert.equal(bid[0].actor,id);assert.equal(bid[0].kind,'bid');const b=applyGrid(a,actor(a),{type:'pass'}),won=publicGridCues(room(a,1),room(b,2)).find(e=>e.kind==='plant');assert.equal(won.actor,id);assert.equal(won.plant,a.auction.plant);assert.equal(won.amount,a.auction.bid);assert.equal(b.players.find(p=>p.id===id).plants.includes(won.plant),true);});
test('native fuel and construction commits yield exact quantities and cities without hidden deck input',()=>{let g=auctions(),id=actor(g),p=g.players.find(p=>p.id===id),resource=PLANTS[p.plants[0]].type;if(resource==='hybrid')resource='coal';const next=applyGrid(g,id,{type:'buy',resource,quantity:1}),cue=publicGridCues(room(g),room(next,1)).find(e=>e.kind==='fuel');assert.equal(cue.actor,id);assert.equal(cue.quantity,1);assert.equal(cue.resource,resource);assert.deepEqual(publicGridCues({...room(g),game:{...gridView(g),deck:['private-A'],rng:1}},{...room(next,1),game:{...gridView(next),deck:['private-B'],rng:999}}),publicGridCues(room(g),room(next,1)));g=next;while(g.phase==='resources')g=applyGrid(g,actor(g),{type:'pass'});id=actor(g);p=g.players.find(p=>p.id===id);const c=mapData(g.map).cities.find(c=>buildCost(g,p,c.id)?.total<=p.cash),after=applyGrid(g,id,{type:'build',city:c.id}),build=publicGridCues(room(g,5),room(after,6)).find(e=>e.kind==='build');assert.equal(build.actor,id);assert.equal(build.city,c.id);});
test('supply reset and undo cannot counterfeit purchases or replay settled actions',()=>{const g=auctions(),r=room(g,3);assert.deepEqual(publicGridCues(r,r),[]);assert.deepEqual(publicGridCues(r,{...r,code:'PG999999',version:4}),[]);assert.deepEqual(publicGridCues(r,{...r,version:4,game:{...r.game,resources:{coal:24,oil:24,garbage:24,uranium:12}}}),[]);const old=room(createGrid(seats.slice(0,2),{seed:5543}),1);assert.deepEqual(publicGridCues(r,{...old,version:4}),[]);});
test('zero-generation payment still animates the native ten income and leaves the payment table intact',()=>{let g=auctions();while(g.phase==='resources'||g.phase==='building')g=applyGrid(g,actor(g),{type:'pass'});const id=actor(g),p=g.players.find(p=>p.id===id),next=applyGrid(g,id,{type:'power',units:[]}),cue=publicGridCues(room(g,8),room(next,9)).find(e=>e.kind==='power');assert.equal(cue.actor,id);assert.equal(cue.cities,0);assert.equal(cue.amount,10);assert.equal(next.players.find(p=>p.id===id).cash-p.cash,PAYMENT[0]);assert.equal(PAYMENT.length,21);assert.equal(PAYMENT.at(-1),150);});
