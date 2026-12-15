// Difficulty labels are not ratings. These gates only qualify a checkpoint
// against the specified frozen computer league, never against human masters.
export const RELEASE_GATE_SCHEMA=4;
export function checkpointGate(kind,evaluation){
 const e=evaluation,latency=kind==='fcm'?8000:3000;
 const reasons=[];
 if(e?.schema!==RELEASE_GATE_SCHEMA)reasons.push('evaluation-schema');
 if((e?.seedFamilies??0)<30)reasons.push('independent-families');
 if(!e?.frozenBeforeTest||!e?.baselineQualified)reasons.push('frozen-baseline');
 if(!e?.complete||e?.invalid!==0||e?.attempts!==e?.completed)reasons.push('complete-legal-games');
 if(!(e?.pairedFamily95Interval?.[0]>0)||!(e?.candidateCredits>e?.controlCredits))reasons.push('positive-held-out-improvement');
 const counts=kind==='fcm'?[2,3,4,5]:[2,3,4,5,6];
 if(!counts.every(n=>e?.perCount?.[n]?.pairs>=8&&e.perCount[n].candidateCredits>=e.perCount[n].controlCredits))reasons.push('player-count-nonregression');
 if(!Number.isFinite(e?.maxActionMs)||e.maxActionMs>latency)reasons.push('online-latency');
 if(kind==='fcm'&&e?.execution!=='server-work-turn')reasons.push('production-execution');
 if(kind==='power-grid'&&!['germany','china','north-america'].every(map=>(e?.perMap?.[map]?.pairs??0)>=8))reasons.push('map-coverage');
 return {passed:reasons.length===0,reasons};
}
