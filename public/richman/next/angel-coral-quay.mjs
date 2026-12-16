// Coral Bay: an original low limestone quay on the EXISTING coast links.
// The route substrate keeps its original thickness, ends, and center.
// All parts enter the ordinary road batch; no new draw call or collision.
export const CORAL_QUAY_STONE=0x9a9281;
const bed=-.756, curb=.380;
const spans=new Set(['23-24','24-25','25-26','26-27']);
const stone=[0xbfbaa7,0xcac2af,0xbab5a5,0xd0c7af];
const blocks=[0x817d76,0x928a79,0x878276,0x99917d,0x857e71];
const point=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);

export function coralQuay({kind,a,b,mapId,start,end,width=.82}={}){
 if(mapId!=='angel'||kind!=='coast'||!point(start)||!point(end)||
    !(width>.65&&width<.95)||!spans.has(Math.min(a,b)+'-'+Math.max(a,b)))return null;
 const [dx,dy,dz]=end.map((v,i)=>v-start[i]),run=Math.hypot(dx,dz),length=Math.hypot(run,dy);
 if(run<1.55||run>4.8||Math.abs(dy)>.18||Math.min(start[1],end[1])<-.20||
    Math.max(start[1],end[1])>.45)return null;
 // The seaward face of this south waterfront faces positive z.
 const face=dx<0?1:-1,side=[face*dz/run,0,-face*dx/run];
 const spread=width/.82,seed=Math.min(a,b),parts=[];
 function add(kind,s,lane,lift,scale,color){
  const t=s/length;
  const pos=[start[0]+t*dx+lane*side[0],start[1]+t*dy+lift,start[2]+t*dz+lane*side[2]];
  parts.push({kind,position:pos,scale,color});
 }
 // Face masonry finishes two way: beneath the walkway and inside it.
 // Cross-section descends toward the sea, and the dark plinth starts just
 // below water. The bench coping rises no higher than the old narrow kerb.
 const reach=length-.30,center=length/2,avg=(start[1]+end[1])/2;
 const dryDepth=Math.min(.29,avg-bed-.24),plinth=avg-dryDepth-bed;
 add('dark-plinth',center,0,-dryDepth-plinth/2,[width+spread*.025,plinth,reach],0x6a776a);
 add('tide-bench',center,.34*spread,-dryDepth+.008,[.235*spread,.061,reach-.038],0x878477);
 add('mortar-body',center,0,-.031-dryDepth*.42,[width*.89,dryDepth*.93,reach],0x8a8274);
 // Rather than a second route or raised railing, the coping reads as the
 // single pale edge of the quay. Inner, lower edging encloses the stones.
 add('coping',center,curb*spread,.051,[.078*spread,.035,length-.089],0xe0cead);
 add('inner-kerb',center,-.375*spread,.050,[.064*spread,.030,length-.106],0xc7bba0);
 // Broad, staggered rows, with soft contrast and fewer fine joints at
 // 808px. Nothing extends into the playable landing areas as extra tiles.
 const n=Math.round(reach/.51),span=reach/n;
 for(let i=0;i<n;i++){
  const s=.15+(i+.50)*span,split=(i%2===0?-.074:.079)*spread;
  for(const j of [-1,1]){
   const min=j<0?-.333*spread:split,max=j<0?split:.333*spread;
   const pale=(seed*5+(i>>1)+j+4)%stone.length;
   add('paver',s,(min+max)/2,.039,[max-min-.018*spread,.005,span-.021],stone[pale]);
  }
 }
 // Jointed stone cladding, not just a solid uniformly extruded platform.
 // The lower row is pushed out slightly and has staggered vertical seams.
 for(let row=0;row<2;row++){
  const start=.17,end=length-.17,block=(end-start)/Math.max(4,n);
  let j=0;
  for(let lo=start;lo<end-1e-6;){
   const hi=Math.min(end,lo+block*(j===0&&row===1?.56:1));
   if(hi-lo>.055){
    add('facing-'+row,(lo+hi)*.5,(row===0?.387:.411)*spread,
     -.044-(row===0?.07:.192),[.084*spread,.114,hi-lo-.014],blocks[(seed+2*j+row)%blocks.length]);
   }
   j++;lo=hi;
  }
 }
 return {name:'coral-quay',parts};
}

// Stone footings join the spans below their real tile platforms. Their tops
// stay below the existing tile foundations, including the large parcel.
export function coralQuayFooting(id,center){
 if(![23,24,25,26,27].includes(id)||!point(center))return [];
 const [x,y,z]=center;
 const outer=id===25?1.55:1.24,depth=id===25?1.10:.91;
 const top=y+.020,course=.244,base=top-course;
 if(base<=bed+.1||top>.48)return [];
 return [
  {position:[x,(bed+base)/2,z+.030],scale:[outer+.015,base-bed,depth],color:0x6a776a},
  {position:[x,base+course/2,z],scale:[outer,course,depth-.068],color:0x938b7b},
  {position:[x,top-.032,z+.012],scale:[outer+.053,.038,depth-.005],color:0xc1af93},
 ];
}
