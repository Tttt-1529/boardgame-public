// Local staged reactions to an actual spirit cue. No root transform, new draws,
// gameplay flag, receipt, collision or authoritative timing is ever changed.
const names=['courier','fox','pilot','garden'];
const styles=Object.freeze({
 courier:{gesture:'hand-over-heart',wind:.15,accent:.43,tail:.65,torso:[.19,.16,-.045],left:[-.47,.065,-.37],right:[-.24,-.24,.31],follow:.10},
 fox:{gesture:'quick-two-step-greeting',wind:.13,accent:.36,tail:.68,torso:[-.17,.26,.15],left:[-.78,-.14,-.38],right:[-.42,.12,.49],follow:.18},
 pilot:{gesture:'visor-salute',wind:.10,accent:.41,tail:.72,torso:[0,0,0],left:[-.09,.18,-.12],right:[-.91,-.19,.31],follow:.05},
 garden:{gesture:'parasol-curtsy',wind:.19,accent:.53,tail:.75,torso:[.23,.21,-.12],left:[-.40,.25,-.53],right:[-.33,-.27,.41],follow:.12}
});
const spirits=new Set(['sun','fog','sprout']);
const limit=x=>Math.min(1,Math.max(0,x));
const smooth=t=>{t=limit(t);return t*t*(3-2*t);};
const ramp=(t,a,b)=>smooth((t-a)/(b-a));
function angle([x,y,z],w,side){return [x*w,y*w*side,z*w];}
const variant={sun:[1,1],fog:[-.52,.73],sprout:[.76,.86]};
export function sampleAngelSpiritGesture({cue,id,role,side=1,reduced=false,riding=false}={}){
 role=String(role??'').replace(/^char-/,'');const p=styles[role];
 if(reduced||!p||!cue||!spirits.has(cue.spirit)||(cue.target??cue.actor)!==id||!Number.isFinite(cue.phase))return null;
 const t=limit(cue.phase);if(t<=.015||t>=.995)return null;
 const a=side<0?-1:1,[face,amp]=variant[cue.spirit];
 const raise=ramp(t,p.wind,p.accent)*(1-ramp(t,p.tail,1));
 const prepare=ramp(t,.015,p.wind)*(1-ramp(t,p.wind,p.accent));
 const bow=(raise-.22*prepare)*amp,hand=(raise+prepare*.12)*amp;
 const second=role==='fox'?ramp(t,.45,.63)*(1-ramp(t,.63,.94))*.23:0;
 const response=role==='pilot'?hand:bow;
 const armWeight=riding?0:hand;
 const pulse=role==='fox'&&!riding?second:0;
 const torso=angle(p.torso,bow*(riding?.47:1),a*face);
 if(role!=='pilot'){torso[0]*=cue.spirit==='fog'?.68:1;torso[2]+=a*second*-.124;}
 return {role,gesture:p.gesture,spirit:cue.spirit,phase:t,stage:t<p.wind?'notice':t<p.accent?'greet':t<p.tail?'hold':'release',
  torso,left:angle(p.left,armWeight-pulse,a*face),right:angle(p.right,armWeight+pulse,a*face),response,
  faceAim:a*(.22+p.follow)*face*raise};
}
const key=o=>String(o.userData?.name??o.name).replace(/[._]?\d{3}$/,'').replaceAll(' ','_');
export function bindAngelSpiritGesture(T,object,role){
 role=String(role??'').replace(/^char-/,'');
 if(!names.includes(role)||!object?.traverse)return null;
 const by=new Map();object.traverse(o=>{const n=key(o);if(!by.has(n))by.set(n,o);});
 const options=[role==='pilot'?null:by.get('pivot_performance'),by.get('pivot_arm_0'),by.get('pivot_arm_1')];
 if(options.slice(1).every(x=>!x))return null;
 const saved=options.map(o=>o?.quaternion.clone()),e=new T.Euler(0,0,0,'YXZ'),spin=new T.Quaternion();
 let active=false;
 function restore(){if(!active)return;options.forEach((o,i)=>{if(o)o.quaternion.copy(saved[i]);});active=false;}
 function apply(v){
  if(!v||v.role!==role)return false;
  if(active)restore();
  options.forEach((o,i)=>{if(o){saved[i].copy(o.quaternion);o.quaternion.multiply(spin.setFromEuler(e.set(...[v.torso,v.left,v.right][i],'YXZ')));}});
  active=true;return true;
 }
 return {apply,restore,role,slots:options.map(Boolean)};
}
const skipBlocked=new Set(['dice','purchase','victory','launch','trap-hit','block']);
export function presentableAngelEncounter(list,cue){
 return cue&&(!list?.length||!skipBlocked.has(list.at(-1).key))?cue:null;
}
