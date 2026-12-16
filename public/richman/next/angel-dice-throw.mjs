const cap=x=>Math.max(0,Math.min(1,x));
const ramp=(t,a,b)=>{const x=cap((t-a)/(b-a));return x*x*(3-2*x);};
export const ANGEL_DICE_RELEASE=.14;
const profiles={
 'char-courier':{gather:.54,lift:1.91,follow:.47},
 'char-fox':{gather:.64,lift:2.04,follow:.66},
 'char-pilot':{gather:.31,lift:1.72,follow:.32},
 'char-garden':{gather:.43,lift:1.92,follow:.52}
};
export function sampleAngelDiceThrow(game,cue,role,{riding,reduced,quality,side=-1}={}){
 const m=game?.motion,p=profiles[role];
 if(!p||game?.mapId!=='angel'||riding||reduced||quality==='speed'||m?.kind!=='dice'||cue?.key!=='dice'||
    cue.id!==m.serial||cue.actor!==m.actor||!Number.isFinite(cue.phase)||cue.phase<0||cue.phase>=1)return null;
 const t=cue.phase,grip=ramp(t,0,.064)*(1-ramp(t,.073,ANGEL_DICE_RELEASE));
 const lift=ramp(t,.055,ANGEL_DICE_RELEASE)*(1-ramp(t,.24,.63));
 const follow=ramp(t,.19,.37)*(1-ramp(t,.43,.86));
 const hand=role==='char-garden'?-1:side===1?1:-1;
 return {hand,bias:ramp(t,0,.046)*(1-ramp(t,.64,.91)),wrist:-p.lift*lift+.12*grip,pitch:.18*grip-p.gather*.64*lift+.38*follow,
  tracking:-.29*grip-.24*lift+p.follow*.20*follow,chin:.20*grip-.18*lift+.15*follow,
  stage:t<ANGEL_DICE_RELEASE?'palm':t<.46?'throw':'follow'};
}

const key=n=>String(n.userData?.name??n.name).replace(/[._]?0\d{2}$/,'').replaceAll(' ','_');
export function bindAngelDiceThrow(T,object,role){
 if(!profiles[role]||!object?.traverse)return null;
 let head;const arms=[];
 object.traverse(n=>{const id=key(n);if(id==='pivot_arm_0'||id==='pivot_arm_1')arms[+id.at(-1)]=n;if(id==='pivot_head')head=n;});
 const hands=arms.map(arm=>arm.children.find(n=>n.isMesh&&key(n)==='expressive_hand'));
 if(!hands[0]||!head)return null;
 let active=null;
 const a=arms[0].quaternion.clone(),h=head.quaternion.clone(),r=new T.Euler(),spin=new T.Quaternion(),origin=new T.Vector3();
 function restore(){if(active){active.quaternion.copy(a);head.quaternion.copy(h);active=null;}}
 function apply(pose){
  restore();if(!pose)return null;
  const i=pose.hand>0&&hands[1]?1:0,sign=i===1?-1:1,arm=arms[i];
  a.copy(arm.quaternion);h.copy(head.quaternion);active=arm;
  arm.quaternion.multiply(spin.setFromEuler(r.set(pose.pitch,-.16*pose.bias*sign,sign*(-.12*pose.bias+pose.wrist),'YXZ')));
  head.quaternion.multiply(spin.setFromEuler(r.set(pose.chin,pose.tracking*sign,-.06*pose.bias*sign,'YXZ')));
  hands[i].getWorldPosition(origin);
  // The cube's lower edge meets the actual mitten at the release size.
  return {x:origin.x,y:origin.y+.214,z:origin.z+.08};
 }
 return {apply,restore};
}
