// Both D1 and native SQLite execute these same bound, single-statement updates.
// AI progress never changes the game version and never replaces another job.
const path=id=>`$.aiJobs.${JSON.stringify(id)}`;
export const preserveJobs=`json_set(?, '$.aiJobs', json(COALESCE(json_extract(payload,'$.aiJobs'),'{}')), '$.aiRevision', COALESCE(json_extract(payload,'$.aiRevision'),0))`;
const revision=`COALESCE(json_extract(payload,'$.aiRevision'),0)+1`;
export class SQLAIStore{
 async claimAI(code,id,version,token,until){
  const p=path(id);return this.runAI(`UPDATE rooms SET payload=json_set(payload, ?, ?, ?, ?, '$.aiRevision', ${revision}) WHERE code=? AND version=? AND COALESCE(json_extract(payload,?),0)<?`,[p+'.lease',token,p+'.leaseUntil',until,code,version,p+'.leaseUntil',Date.now()]);
 }
 async writeAI(code,id,token,record){
  const p=path(id),clean={...record};delete clean.lease;delete clean.leaseUntil;
  return this.runAI(`UPDATE rooms SET payload=json_set(payload, ?, json(?), '$.aiRevision', ${revision}),updated_at=? WHERE code=? AND json_extract(payload,?)=?`,[p,JSON.stringify(clean),Date.now(),code,p+'.lease',token]);
 }
 async commitAI(room,expected,id,token,record){
  const p=path(id),clean={...record};delete clean.lease;delete clean.leaseUntil;
  return this.runAI(`UPDATE rooms SET version=?,payload=json_set(${preserveJobs}, ?, json(?), '$.aiRevision', ${revision}),updated_at=? WHERE code=? AND version=? AND json_extract(payload,?)=?`,[room.version,JSON.stringify(room),p,JSON.stringify(clean),Date.now(),room.code,expected,p+'.lease',token]);
 }
}
