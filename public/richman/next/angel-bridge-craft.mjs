// Original material/structural language for the three actual Angel graph
// paths. Parts are boxes in the existing road InstancedMesh, not new props or
// graph edges. XY Z input positions include the parent's existing deck lift.
export const ANGEL_BRIDGE_PROFILES=Object.freeze({
 cloudwalk:Object.freeze({name:'云栈捷径',structure:'wood-caps',deck:0xaa7250,step:0xd9a477,seam:0x996448,edge:0xc19367,pier:0x806557}),
 'coral-rush':Object.freeze({name:'热斗珊瑚浮桥',structure:'floating-ribbons',deck:0x6d8e80,step:0xb6b095,seam:0x658575,edge:0xc9bb99,pier:0x55776f}),
 pearlgate:Object.freeze({name:'隐潮高桥',structure:'tide-bars',deck:0x9a9a86,step:0xc5bb9e,seam:0x888b7c,edge:0xb2a587,pier:0x737e78}),
});
const point=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const boxAxes=(x,y,z)=>{
 const [m11,m21,m31]=x,[m12,m22,m32]=y,[m13,m23,m33]=z,t=m11+m22+m33;
 let q,s;
 if(t>0){s=.5/Math.sqrt(t+1);q=[(m32-m23)*s,(m13-m31)*s,(m21-m12)*s,.25/s];}
 else if(m11>m22&&m11>m33){s=2*Math.sqrt(1+m11-m22-m33);q=[.25*s,(m12+m21)/s,(m13+m31)/s,(m32-m23)/s];}
 else if(m22>m33){s=2*Math.sqrt(1+m22-m11-m33);q=[(m12+m21)/s,.25*s,(m23+m32)/s,(m13-m31)/s];}
 else{s=2*Math.sqrt(1+m33-m11-m22);q=[(m13+m31)/s,(m23+m32)/s,.25*s,(m21-m12)/s];}
 return q;
};
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));

export function angelBridgeCraft(path,{a,b,open=true,width=.54}={}){
 if(!Object.hasOwn(ANGEL_BRIDGE_PROFILES,path)||!point(a)||!point(b)||!Number.isFinite(width)||width<.24)return null;
 const profile=ANGEL_BRIDGE_PROFILES[path],dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
 const run=Math.hypot(dx,dz),length=Math.hypot(run,dy);
 if(run<1e-5)return null;
 const side=[dz/run,0,-dx/run],dir=[dx/length,dy/length,dz/length];
 const up=[-side[2]*dir[1],side[2]*dir[0]-side[0]*dir[2],side[0]*dir[1]].map(x=>-x);
 // Columns side/up/dir are a right-handed orthonormal basis in world space.
 const quat=boxAxes(side,up,dir),yaw=boxAxes(side,[0,1,0],[dx/run,0,dz/run]);
 const parts=[],deckRise=.077/2,closed=path==='pearlgate'&&!open;
 const xyz=(t,lift,lane,alongUp)=>[
  a[0]+dx*t+side[0]*lane+(alongUp?up[0]*lift:0),
  a[1]+dy*t+(alongUp?up[1]*lift:lift),
  a[2]+dz*t+side[2]*lane+(alongUp?up[2]*lift:0),
 ];
 function add(kind,t,lane,lift,scale,color,follow=true){
  parts.push({kind,t,lane,lift,position:xyz(t,lift,lane,follow),scale,quaternion:[...(follow?quat:yaw)],color});
 }
 // Retains the original .077 slab thickness, width and +.23 landing overlap.
 add('deck',.5,0,0,[width,.077,length+.23],closed?0x687b7c:profile.deck);
 const edge=(kind,lane,lift,w,h,cut,color)=>add(kind,.5,lane,lift,[w,h,length*cut],color);
 const baseFoot=Math.min(width*.7,.43);
 for(const f of [.11,.88]){
  const p=xyz(f,0,0,false),bottom=-.835,reach=p[1]-bottom;
  if(reach>.06)add('pier',f,0,-reach*.5,[closed?.19:.165,reach,.17],profile.pier,false);
 }
 if(closed){
  // Every closed segment gets actual crossbars spanning the visible deck.
  // A porcelain mid band reads in silhouette (no emissive stop-light auras).
  for(const f of [.23,.50,.77]){
   add('bar',f,0,deckRise+.050,[width*.98,.105,.12],0x4a585b);
   add('bar-cap',f,0,deckRise+.105,[width*.84,.017,.10],0xd7c7a6);
  }
  for(const s of [-1,1])edge('coping',s*width*.44,.049,.044,.034,.86,0x8a9a96);
 }else if(path==='cloudwalk'){
  const n=clamp(Math.ceil(length/.47),4,9);
  for(let i=1;i<n;i++){
   add('wood-seam',i/n,0,deckRise+.003,[width*.86,.008,.040],i%3===0?profile.seam:profile.step);
  }
  // These parallel timber rails are outside the same walking lane. The
  // eye can follow the two wood lines over the open gap without mistaking
  // them for the stone tide bars that really signal closed routing.
  for(const s of [-1,1]){
   const lane=s*(width*.5+.024);
   edge('wood-rail',lane,deckRise+.172,.044,.047,.78,profile.edge);
   for(const f of [.18,.82])add('wood-post',f,lane,deckRise+.084,[.062,.173,.073],0x846149);
   add('wood-cap',.18,lane,deckRise+.190,[.074,.034,.079],0xceaf80);
   // A diagonal tie is under the longest wooden spans, not an extra track.
   // It meets both an end post and the bank-side lower stringer by geometry.
   if(run>=2.92){
    const a=xyz(.23,-.245,s*width*.385,false),b=xyz(.73,-.072,s*width*.385,false);
    const direction=b.map((v,i)=>v-a[i]),len=Math.hypot(...direction);
    const d=direction.map(v=>v/len),n=[side[2]*d[1],side[0]*d[2]-side[2]*d[0],-side[0]*d[1]];
    parts.push({kind:'wood-diagonal',t:.48,lane:s*width*.385,lift:-.1585,
     position:a.map((v,i)=>(v+b[i])*.5),scale:[.042,.055,len+.03],quaternion:boxAxes(side,n,d),color:0x785843});
   }
  }
 }else if(path==='coral-rush'){
  for(const s of [-1,1]){
   edge('reef-ribbon',s*width*.390,deckRise+.004,width*.112,.010,.89,profile.step);
   edge('reef-curb',s*width*.485,.058,.037,.048,.86,profile.edge);
   for(const f of [.23,.50,.77])add('reef-sleeve',f,s*width*.42,.007,[.14,.054,.18],profile.pier);
  }
  // Repeated ambient hoop silhouettes indicate modular floats without filling
  // the central lane; no passenger geometry reaches above the walking feet.
  for(const f of [.24,.75])add('raft-rib',f,0,-.054,[width+.064,.054,.145],profile.seam);
 }else{
  for(const s of [-1,1]){
   edge('stone-lip',s*width*.452,.054,.065,.047,.90,profile.edge);
   edge('stone-reveal',s*width*.366,deckRise+.004,width*.08,.009,.93,profile.seam);
  }
  const count=clamp(Math.ceil(length/.77),3,7);
  for(let i=1;i<count;i++)add('stone-joint',i/count,0,deckRise+.003,[width*.75,.008,.035],profile.step);
 }
 return {profile,open:!closed,parts,deckTop:{from:xyz(0,deckRise,0,true),to:xyz(1,deckRise,0,true)},footClearance:closed?0:baseFoot};
}
