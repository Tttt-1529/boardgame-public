import{evil}from'./config-v6.mjs';
export const ballotKey=g=>[g.phase,g.round,g.quest,g.hour,g.sceneSeq,g.speech?.index].join(':');
export function ballotSpec(g,v){
 const living=v.players.filter(p=>p.alive!==false).map(p=>p.id),all=v.players.map(p=>p.id),s=(type,eligibleIds,ms=10000,clockIds=living)=>({type,eligibleIds,clockIds,ms});
 if(g.kind==='werewolf'){
  if(g.phase==='election-signup')return s('signup',living);
  if(g.phase==='election-withdraw')return s('withdraw',v.electionCandidates);
  if(['day-vote','election-vote'].includes(g.phase))return s('target',v.eligibleVoters);
 }
 if(g.kind==='avalon'){
  if(g.phase==='team-vote'&&g.settings.teamVote==='named')return s('vote',all,15000,all);
  if(g.phase==='quest-vote')return s('quest',v.team,10000,v.team);
 }
 if(g.kind==='cheese-thief'&&g.phase==='accuse'||g.kind==='werewords'&&g.phase==='word-vote')return s('target',all,10000,all);
 return null;
}
export function finishAccusation(g,actions,now){
 g.votes=Object.fromEntries(g.players.map(p=>[p.id,actions[p.id]?.target??null]));const counts={};for(const id of Object.values(g.votes))if(id)counts[id]=(counts[id]??0)+1;const max=Math.max(0,...Object.values(counts)),top=max?Object.keys(counts).filter(id=>counts[id]===max):[];g.accused=top;
 const r=p=>p.copiedRole??p.role,cheese=g.kind==='cheese-thief',trickster=cheese&&top.some(id=>g.tricksterIds?.includes(id)),allOne=max===1&&top.length===g.players.length,hit=cheese?top.some(id=>g.players.find(p=>p.id===id).role==='thief'):!allOne&&top.some(id=>r(g.players.find(p=>p.id===id))==='wolf');
 g.winner=trickster?'trickster':hit?'good':'evil';g.winners=trickster?top.filter(id=>g.tricksterIds.includes(id)):g.players.filter(p=>(g.winner==='evil')===(g.kind==='werewords'&&g.advancedRules==='werewords-deluxe-v6'?['wolf','wordminion'].includes(r(p)):evil(p.role))).map(p=>p.id);
 g.log.push({at:now,text:trickster?'捣蛋鼠被投为最高票，捣蛋鼠独自获胜（优先于大盗与帮凶结算）。':hit?'最高票中命中目标，村民阵营获胜。':max?'投票未能抓到目标，隐藏阵营获胜。':'所有玩家弃票，隐藏阵营获胜。'});
 g.targetDrafts={};g.skillModes={};g.sceneResume={phase:'finished',duration:null};g.scene={id:++g.sceneSeq,kind:'vote-result',cards:Object.entries(g.votes).map(([id,target])=>({id,target})),details:{title:'指认结果',accused:top,counts},at:now,until:now+5000};g.phase='table-reveal';g.deadline=now+5000;g.phaseStartedAt=now;g.phaseDurationMs=5000;g.eventSeq=(g.eventSeq??0)+1;
}
