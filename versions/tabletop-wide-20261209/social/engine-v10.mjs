import*as Old from'./engine-v9.mjs';import{ballotKey,ballotSpec,finishAccusation}from'./shared-ballots-v10.mjs';import{buildAction}from'./target-actions-v9.mjs';import{req}from'./config-v6.mjs';import{recordSheriffWithdrawal}from'./werewolf-v6.mjs';
export const{CATALOG,ROLE_NAMES,ROLE_OPTIONS,roleList,validatePreset,TEST_BOTS_ENABLED,presets,canSpeak,voiceChannel}=Old;
const modern=g=>g.ballotVersion===10,window=g=>g.sharedBallot?.key===ballotKey(g)?g.sharedBallot:null;
function sync(g,now){if(!modern(g))return;const s=ballotSpec(g,Old.view(g,g.players[0].id,now));if(!s){g.sharedBallot=null;return;}if(!window(g)){g.sharedBallot={...s,key:ballotKey(g),at:now,deadline:now+s.ms,actions:{}};g.deadline=now+s.ms;g.phaseStartedAt=now;g.phaseDurationMs=s.ms;g.targetDrafts={};g.skillModes={};}}
export function create(...args){const g=Old.create(...args);g.ballotVersion=10;return g;}
function stage(g,id,a,host,now){const w=window(g);req(w.eligibleIds.includes(id)&&!Object.hasOwn(w.actions,id),'当前没有投票权或已经提交');let action=a;
 if(a.type==='confirm-target'){const v=Old.view(g,id,now),s=v.targetAction;req(s&&w.type==='target','当前不能确认目标');req(a.skip?w.type==='target':v.targetSelection.length===s.count,'请先点选头像');action=buildAction(s,a.skip?[]:v.targetSelection);}
 req(action.type===w.type,'请提交当前环节的选择');
 if(action.type==='target'&&action.target===null&&['cheese-thief','werewords'].includes(g.kind)){}else{const copy=structuredClone(g);Old.advance(copy,id,action,host,now);}
 if(w.type==='withdraw'&&action.yes&&g.kind==='werewolf'&&g.rulesVersion===6)recordSheriffWithdrawal(g,id);
 w.actions[id]={...action};if(g.targetDrafts)delete g.targetDrafts[id];
}
function flush(g,now){const w=window(g),phase=g.phase;g.targetDrafts={};g.skillModes={};if(g.kind==='cheese-thief'||g.kind==='werewords'){finishAccusation(g,w.actions,now);sync(g,now);return true;}
 // Native rules still resolve eligibility, ties, PK, sheriff weighting and wins.
 // The deadline is moved only during this atomic settlement to avoid the old
 // wrapper's late-client guard recursively consuming unconfirmed drafts.
 g.deadline=now+1;for(const id of w.eligibleIds){if(g.phase!==phase)break;let a=w.actions[id];if(!a)a=w.type==='target'?{type:'target',target:null}:w.type==='signup'?{type:'signup',yes:false}:w.type==='withdraw'?{type:'withdraw',yes:false}:w.type==='vote'?{type:'vote',yes:true}:{type:'quest',success:!Old.view(g,id,now).mustFail};Old.advance(g,id,a,null,now);}
 if(g.phase===phase){g.deadline=now;Old.tick(g,now);}sync(g,now);return true;
}
export function advance(g,id,a,host,now=Date.now()){
 if(!modern(g))return Old.advance(g,id,a,host,now);sync(g,g.phaseStartedAt??now);const w=window(g);
 if(w){if(g.kind==='werewolf'&&a.type==='withdraw-now'&&['signup','withdraw'].includes(w.type)){
  req(now<w.deadline&&w.eligibleIds.includes(id)&&(w.type==='withdraw'||w.actions[id]?.yes===true),'只有警上候选可以退水');
  w.actions[id]={type:w.type,yes:w.type==='withdraw'};
  if(g.rulesVersion===6)recordSheriffWithdrawal(g,id);
  return;
 }req(now<w.deadline,'投票时间已结束');if(['select-target','clear-target'].includes(a.type)){req(!Object.hasOwn(w.actions,id),'已提交，请等待统一揭票');Old.advance(g,id,a,host,now);return;}if(['confirm-target','target','signup','withdraw','vote','quest'].includes(a.type))return stage(g,id,a,host,now);}
 Old.advance(g,id,a,host,now);sync(g,now);
}
export function tick(g,now=Date.now()){if(!modern(g))return Old.tick(g,now);sync(g,g.phaseStartedAt??now);const w=window(g);if(w)return now>=w.deadline?flush(g,now):false;const changed=Old.tick(g,now);if(changed)sync(g,now);return changed;}
export function view(g,id,now=Date.now()){
 const v=Old.view(g,id,now);if(!modern(g)){const s=g.interactionVersion===9&&g.deadline?ballotSpec(g,v):null;if(s)v.synchronousBallot={...s,phase:g.phase,deadline:g.deadline,totalMs:g.phaseDurationMs??s.ms,ownSubmitted:s.type==='signup'?v.hasSignup:s.type==='withdraw'?v.hasWithdraw:s.type==='quest'?v.hasQuestCard:v.hasVoted,submittedCount:v.votedCount??0};return v;}v.ballotVersion=10;const w=window(g);if(!w)return v;const mine=w.actions[id],done=Object.hasOwn(w.actions,id);v.synchronousBallot={type:w.type,phase:g.phase,eligibleIds:[...w.eligibleIds],clockIds:[...w.clockIds],deadline:w.deadline,totalMs:w.ms,ownSubmitted:done,submittedCount:Object.keys(w.actions).length};v.deadline=w.deadline;v.phaseDurationMs=w.ms;v.activeIds=[...w.clockIds];
 if(w.type==='signup'){v.hasSignup=done;v.electionCandidates=w.eligibleIds.filter(id=>w.actions[id]?.yes===true);}if(w.type==='withdraw'){v.hasWithdraw=done;v.electionCandidates=v.electionCandidates.filter(id=>w.actions[id]?.yes!==true);}
 if(['target','vote'].includes(w.type)){v.hasVoted=done;v.votedCount=Object.keys(w.actions).length;}if(w.type==='vote')v.ownBallot=mine?.yes??null;if(w.type==='quest'){v.hasQuestCard=done;v.ownQuestCard=mine?.success??null;v.questCardsCount=Object.keys(w.actions).length;}
 if(done){v.targetAction=null;v.targetSelection=mine?.target?[mine.target]:[];}return v;
}
export function botAction(v,id){if(v.synchronousBallot?.ownSubmitted)return null;return Old.botAction(v,id);}
export function fastForward(g,now=Date.now()){if(modern(g)&&window(g)||g.interactionVersion===9&&ballotSpec(g,Old.view(g,g.players[0].id,now)))return false;const changed=Old.fastForward(g,now);if(changed)sync(g,now);return changed;}
