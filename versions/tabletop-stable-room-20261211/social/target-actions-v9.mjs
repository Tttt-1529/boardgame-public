// Build affordances solely from the requesting player's already-sanitised view.
export function targetAction(v,id,mode){
 const other=v.players.filter(p=>p.id!==id&&p.alive!==false).map(p=>p.id),living=v.players.filter(p=>p.alive!==false).map(p=>p.id),s=(label,targets=other,type='target',count=1,optional=false,extra={})=>({label,targets,type,count,optional,...extra});
 if(v.phase==='finished'||v.phase==='table-reveal'||v.phase==='reveal')return null;
 if(mode==='explode'&&v.kind==='werewolf'&&v.myRole==='whitewolf'&&v.players.find(p=>p.id===id)?.alive&&['speech','election-signup','election-withdraw','choose-order'].includes(v.phase))return s('确认自爆并带走',other,'explode');
 if(mode==='duel'&&v.canDuel)return s('确认翻牌决斗',other,'duel');
 if(v.kind==='avalon'&&v.phase==='assassinate'&&v.myRole==='assassin')return s('确认刺杀',other.filter(x=>!v.allies?.includes(x)));
 if(v.kind==='werewolf'){
  if(v.actions?.length&&!v.hasNightAction){const a=v.actions[0];if(a.type==='spare')return null;return s(a.label,a.targets,a.type,a.count??1,!!a.optional,a.skills?{skills:a.skills}:{});}
  if(v.phase==='night-guard'&&!v.hasNightAction)return s('确认守护',living.filter(x=>x!==v.lastGuard),'target',1,true);
  if(v.phase==='night-seer'&&!v.hasNightAction)return s('确认查验');
  if(v.phase==='night-wolves'&&v.wolfChat)return s('确认袭击',living,'target',1,true);
  if(v.phase==='hunter'&&v.hunter===id)return s('确认开枪',living,'target',1,true);
  if(v.phase==='badge-transfer'&&v.badgeOwner===id)return s('确认移交警徽',living,'target',1,true);
  if(['day-vote','election-vote'].includes(v.phase)&&v.eligibleVoters?.includes(id)&&!v.hasVoted)return s('确认投票',other.filter(x=>(v.phase==='election-vote'?v.electionCandidates:v.pk??living).includes(x)),'target',1,true);
 }
 if(v.kind==='werewords'){
  if(v.actions?.length){const a=v.actions[0];if(a.type==='target')return s(a.label,a.targets);}
  if(v.phase==='find-seer'&&(v.canAccuse??v.myRole==='wolf')&&!v.hasAccused)return s('确认指认先知');
  if(v.phase==='word-vote'&&!v.hasVoted)return s('确认指认狼人');
 }
 if(v.kind==='cheese-thief'){
  if(v.phase==='night'&&v.peekAvailable)return s('确认查看骰子',other,'peek');
  if((v.phase==='recruit'||v.phase==='night'&&v.players.length===5&&v.stolen&&!v.followers?.length&&v.recruitCandidates?.length>1)&&v.myRole==='thief')return s('确认共犯',v.recruitCandidates,'followers',v.followersNeeded);
  if(v.phase==='accuse'&&!v.hasVoted)return s('确认指认');
 }
 return null;
}
export function buildAction(spec,ids,skill){return spec.type==='couple'||spec.type==='followers'?{type:spec.type,ids:[...ids]}:{type:spec.type,target:ids[0]??null,...(spec.type==='gift'?{skill:skill??'seer'}:{})};}
