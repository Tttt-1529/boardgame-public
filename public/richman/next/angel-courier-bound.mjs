// The messenger crosses a board square in 250 ms. The old treadmill could
// cycle six or seven shoes in that interval. Alternate one running stride
// per tile instead. All coordinates here are local presentation data.
const sat=t=>Math.min(1,Math.max(t,0));
const lerp=(a,b,t)=>a+(b-a)*t;
const arc=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const smooth=(v,a,b)=>{const t=sat((v-a)/(b-a));return t*t*(3-2*t);};
const windowed=(v,a,b,c,d)=>smooth(v,a,b)*(1-smooth(v,c,d));
const mid=(a,b)=>a+arc(a,b)*.5;

export function courierEdge(m,map,pos,point,from,to){
 if(!m?.path||!pos?.step||!from||!to||from.row||to.row||from.crowdScale!==1||to.crowdScale!==1)return null;
 const at=i=>map.tiles[i<0?m.fromPrevious:i===0?m.from:m.path[i-1]];
 const i=pos.step-1,a=at(i),b=at(i+1),pre=at(i-1),post=at(i+2);
 if(!a||!b)return null;
 const p=point(a),r=point(b),angle=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1]),yaw=angle(p,r);
 const entry=!pre?yaw:i===0?angle(point(pre),p):mid(angle(point(pre),p),yaw);
 const exit=post?mid(yaw,angle(r,point(post))):yaw;
 return {a:[p[0]+from.x,(a.elevation??0)+from.rise,p[1]+from.z,entry],
         b:[r[0]+to.x,(b.elevation??0)+to.rise,r[1]+to.z,exit]};
}

export function courierBound(frame,pos,edge,root,{avatar,reduced=false,riding=false,quality='standard'}={}){
 if(!edge||!root||frame?.kind!=='courier'||avatar!==0||reduced||riding||quality==='speed'||!Number.isFinite(pos?.q))return frame;
 const {a,b}=edge,scale=frame.scale,d=Math.hypot(b[0]-a[0],b[2]-a[2])/scale;
 if(d<1||d>5.6||![...a,...b,...root,d,pos.rot].every(Number.isFinite))return frame;
 const q=sat(pos.q),step=pos.step,hand=step%2?1:-1;
 // A foot stays at a fixed world location, not a local pose scaled with
 // progress. The ankle opens later on short edges; release sooner on ramps.
 const leave=Math.min(.225,.045+.262/Math.sqrt(d)),land=1-leave;
 const load=windowed(q,0,.094,.11,.26),catching=windowed(q,.69,.895,.91,1);
 const launch=windowed(q,.05,.30,.45,.87),stride=windowed(q,.07,.44,.58,.94);
 const flight=windowed(q,leave,.49,.51,land),press=.047*load+.087*catching
  +.067*windowed(q,.065,.188,.264,.373)+.063*windowed(q,.574,.715,.772,.872);
 const feet=frame.feet.map(({side},i)=>{
  const lead=(i===0)===(hand>0),release=lead?.025:leave,contact=lead?land:.975;
  const liftOff=smooth(q,release,release+.086),fall=smooth(q,contact-.086,contact);
  const anchor=q<=release?a:q>=contact?b:null;
  const toe=lead?.205*windowed(q,.13,.39,.63,contact):-.44*windowed(q,release,.44,.68,contact);
  const up=lead?.321*windowed(q,release,.345,.405,contact):.306*windowed(q,release,.55,.625,contact);
  const fore=lead?.394*windowed(q,.061,.47,.615,.93):-.403*windowed(q,.04,.305,.51,.914);
  const out=side*(1+.235*stride);
  function socket([x,y,z,r],s=side,f=.045){
   return [x+scale*(Math.cos(r)*s+Math.sin(r)*f),y,z+scale*(Math.cos(r)*f-Math.sin(r)*s),r];
  }
  const world=anchor?socket(anchor):socket([root[0],root[1]+up*scale,root[2],pos.rot],out,fore+.045);
  if(!anchor&&(liftOff<1||fall>0)){
   const e=liftOff<1?a:b,w=liftOff<1?1-liftOff:fall,plant=socket(e);
   for(let k=0;k<3;k++)world[k]=lerp(world[k],plant[k],w);
   world[3]+=arc(world[3],plant[3])*w;
  }
  return {side,fore,lift:up,toe,planted:!!anchor,anchored:!!anchor,world};
 });
 // Retain the existing curve anticipation and landing response, but not
 // the old high-frequency forearm and hip phase. One-way scarf drag is
 // applied at the existing cloth pivot after the shoulder turn.
 return {...frame,feet,grounded:feet.some(f=>f.planted),weight:hand*stride,
  torsoPitch:frame.torsoPitch+.094*launch+.04*load+.056*catching,
  torsoRoll:frame.torsoRoll-.077*frame.weight+hand*(.11*stride-.055*catching),
  torsoYaw:frame.torsoYaw-.077*.23*frame.weight-hand*.22*stride,
  torsoDrop:frame.torsoDrop-press,rootLift:.088*flight,
  bound:{release:1-smooth(pos.land??0,.08,.9),swing:hand*.87*stride,splay:.19*stride,drag:windowed(q,.11,.54,.64,.97),hand,leave,land}};
}
