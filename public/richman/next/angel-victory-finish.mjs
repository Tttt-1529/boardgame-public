// Short presentation of the recorded round outcome. No delay, state edit,
// fake victory, foot translation or mounting changes.
export const ANGEL_VICTORY_MS=2700;
const cast=new Set(['courier','fox','pilot','garden']);
const key=value=>String(value??'').replace(/^char-/,'');
const isolate=value=>String(value??'').replace(/[._]?\d{3}$/,'').replaceAll(' ','_');
const curve=t=>{const u=Math.min(1,Math.max(0,t));return u*u*(3-2*u);};
const ramp=(t,a,b)=>curve((t-a)/(b-a));
const swell=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d));

export function sampleAngelVictoryFinish({result,player,role,now,reduced=false,quality,riding=false}={}){
 role=key(role);
 if(reduced||quality==='speed'||!cast.has(role)||!player?.id||player.bankrupt||player.id==='lord'||
    !Array.isArray(result?.winners)||!result.winners.includes(player.id)||
    !Number.isFinite(now)||!Number.isFinite(result.at))return null;
 return sampleAngelSignaturePose(role,(now-result.at)/ANGEL_VICTORY_MS,{riding});
}

// Geometry only. The studio can inspect the same motion without inventing
// a winner, touching the live actor, or sending a synthetic result.
export function sampleAngelSignaturePose(role,t,{riding=false}={}){
 role=key(role);
 if(!cast.has(role)||!Number.isFinite(t)||t<=0||t>=1)return null;
 const full=riding?0:1,headScale=riding?.64:1;
 let gesture,start,accent,end,torso,left,right,head,prop;
 if(role==='courier'){
  gesture='delivery-salute';start=.13;accent=.38;end=.62;
  const salute=swell(t,.065,.34,.60,.92),settle=swell(t,.59,.74,.79,.98);
  // The original forward-only gesture was foreshortened head-on. Lead
  // with the sleeve in silhouette, give the hand a second short salute.
  const wave=swell(t,.33,.42,.44,.52)-.70*swell(t,.48,.56,.59,.69);
  torso=[-.09*salute,.13*salute,.035*salute];
  left=[-.29*salute,.11*salute,-2.23*salute-.23*wave];
  right=[-.34*settle,.10*settle,.38*settle+.21*salute];
  head=[.12*settle-.10*salute,.12*salute,-.08*salute];
 }else if(role==='fox'){
  gesture='scout-bow-snap';start=.10;accent=.28;end=.51;
  const bow=swell(t,.045,.23,.31,.47),snap=swell(t,.38,.52,.62,.88);
  // The fox's legs descend from the torso pivot. The bow lives above the
  // planted torso, so tilting it cannot rotate their sole contacts off the tile.
  left=[-.63*bow+.08*snap,.14*bow,-.42*bow-1.10*snap];
  right=[-.73*bow-.27*snap,-.16*bow,.55*bow+1.23*snap];
  head=[.41*bow-.16*snap,.16*snap,.17*snap];prop=[.30*bow-.35*snap,.18*snap,-.25*snap];
 }else if(role==='pilot'){
  gesture='mechanic-dual-check';start=.12;accent=.34;end=.68;
  const first=swell(t,.08,.26,.38,.50),both=swell(t,.29,.49,.69,.94);
  // This is the engineer on his built-in trolley, not a vehicle translation.
  // Existing four motor wheels remain untouched.
  torso=[-.045*both,.067*both,0];
  // Successive relay clicks: first one hand up, then a two-arm V lock.
  const latch=swell(t,.44,.49,.51,.57);
  left=[-.22*both,.17*both,-1.79*both-.16*latch];
  right=[-.35*first-.18*both,-.14*both,1.62*both+.86*first+.14*latch];
  head=[.24*first-.09*both,-.12*first,.13*both];
 }else{
  gesture='garden-parasol-incline';start=.17;accent=.43;end=.71;
  const incline=swell(t,.10,.40,.63,.91),wave=swell(t,.35,.56,.72,.98);
  // The dress shoes share the performance group: leave it upright.
  // The pitched head, open palm and turned canopy make the side curtsy.
  left=[-.38*wave,.15*wave,-.70*wave];right=[-.13*incline,0,.24*incline];
  head=[.22*incline,-.21*incline,-.22*incline];prop=[.10*incline,.82*wave,.26*incline];
 }
 const a=(xyz,w)=>xyz?.map(x=>x*w||0)??null;
 const tor=a(torso,full),face=a(head,headScale);
 return {role,gesture,phase:t,stage:t<start?'prepare':t<accent?'rise':t<end?'signature':'recover',
  torso:tor,left:a(left,full),right:a(right,full),head:face,prop:a(prop,full),
  torsoPitch:tor?.[0]??0,torsoYaw:tor?.[1]??0,torsoRoll:tor?.[2]??0,headPitch:face?.[0]??0};
}
export function bindAngelVictoryFinish(object,role){
 role=key(role);
 if(!cast.has(role)||!object?.isObject3D)return null;
 const by=new Map();
 object.traverse(o=>{const n=isolate(o.userData?.name??o.name);if(!by.has(n))by.set(n,o);});
 const entries={left:by.get('pivot_arm_0'),right:by.get('pivot_arm_1'),head:by.get('pivot_head'),
  torso:['courier','pilot'].includes(role)?by.get('pivot_performance'):null,
  prop:role==='fox'?by.get('pivot_scarf_tail'):role==='garden'?by.get('pivot_parasol'):null};
 if(!entries.left||!entries.right||!entries.head)return null;
 const slots=Object.entries(entries).filter(([,o])=>o).map(([name,o])=>({name,o,saved:o.quaternion.clone(),active:false}));
 const e=entries.head.rotation.clone(),q=entries.head.quaternion.clone();
 function restore(){
  for(const item of slots)if(item.active){item.o.quaternion.copy(item.saved);item.active=false;}
 }
 function apply(pose){
  restore();
  if(!pose||pose.role!==role)return false;
  for(const item of slots){
   const v=pose[item.name];
   if(v?.some(x=>x!==0&&Number.isFinite(x))){
    const {o}=item;item.saved.copy(o.quaternion);item.active=true;
    o.quaternion.multiply(q.setFromEuler(e.set(v[0],v[1],v[2],'YXZ')));
   }
  }
  return true;
 }
 return {role,slots:slots.map(({name})=>name),apply,restore};
}
