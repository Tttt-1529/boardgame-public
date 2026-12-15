import { SQLAIStore, preserveJobs } from './ai-store.mjs';
import {prepareRoomReplay,roomExpired} from './replay.mjs';
export class D1RoomStore extends SQLAIStore{
 constructor(db){super();this.db=db;}
 async runAI(sql,args){return (await this.db.prepare(sql).bind(...args).run()).meta.changes===1;}
 async read(code){const r=await this.db.prepare('SELECT payload, updated_at FROM rooms WHERE code = ?').bind(code).first();if(!r)return null;const room=JSON.parse(r.payload);if(room.game?.phase==='finished'&&!room.replay?.finishedAt)room.finishedAt??=r.updated_at;return roomExpired(room)?null:room;}
 async create(room){const r=await this.db.prepare('INSERT OR IGNORE INTO rooms (code, version, payload, updated_at) VALUES (?, ?, ?, ?)').bind(room.code,room.version,JSON.stringify(room),Date.now()).run();return r.meta.changes===1;}
 async readReplayEvents(code,after=0,limit=60,through=Number.MAX_SAFE_INTEGER){const result=await this.db.prepare('SELECT payload FROM room_replay_events WHERE code=? AND seq>? AND seq<=? ORDER BY seq LIMIT ?').bind(code,after,through,limit).all();return result.results.map(r=>JSON.parse(r.payload));}
 async persistReplay(room,expected,sql,args){
  const previous=await this.read(room.code);if(previous?.version!==expected)return false;const prepared=prepareRoomReplay(previous,room),statements=[this.db.prepare(sql).bind(...args(prepared.room))];
  if(prepared.events.length)statements.push(this.db.prepare("INSERT INTO room_replay_events(code,seq,payload) SELECT ?,json_extract(value,'$.seq'),value FROM json_each(?) WHERE EXISTS (SELECT 1 FROM rooms WHERE code=? AND version=? AND json_extract(payload,'$.replay.writeId')=?)").bind(room.code,JSON.stringify(prepared.events),room.code,room.version,prepared.room.replay.writeId));
  const result=await this.db.batch(statements);return result[0].meta.changes===1;
 }
 async save(room,expected){return this.persistReplay(room,expected,`UPDATE rooms SET version=?,payload=${preserveJobs},updated_at=? WHERE code=? AND version=?`,r=>[r.version,JSON.stringify(r),Date.now(),r.code,expected]);}
 async commitAI(room,expected,id,token,record){
  const path=`$.aiJobs.${JSON.stringify(id)}`,clean={...record};delete clean.lease;delete clean.leaseUntil;
  return this.persistReplay(room,expected,`UPDATE rooms SET version=?,payload=json_set(${preserveJobs}, ?, json(?), '$.aiRevision', COALESCE(json_extract(payload,'$.aiRevision'),0)+1),updated_at=? WHERE code=? AND version=? AND json_extract(payload,?)=?`,r=>[r.version,JSON.stringify(r),path,JSON.stringify(clean),Date.now(),r.code,expected,path+'.lease',token]);
 }
}
export class MemoryRoomStore{
 constructor(){this.rooms=new Map();this.replayEvents=new Map();}
 async read(code){const r=this.rooms.get(code);return roomExpired(r)?null:structuredClone(r??null);}
 async create(room){if(this.rooms.has(room.code))return false;this.rooms.set(room.code,structuredClone(room));return true;}
 async readReplayEvents(code,after=0,limit=60,through=Number.MAX_SAFE_INTEGER){return structuredClone((this.replayEvents.get(code)??[]).filter(r=>r.seq>after&&r.seq<=through).slice(0,limit));}
 async save(room,expected){const old=this.rooms.get(room.code);if(old?.version!==expected||roomExpired(old))return false;const prepared=prepareRoomReplay(old,room);this.rooms.set(room.code,structuredClone({...prepared.room,aiJobs:old.aiJobs??{},aiRevision:old.aiRevision??0}));this.replayEvents.set(room.code,[...(this.replayEvents.get(room.code)??[]),...prepared.events]);return true;}
 async claimAI(code,id,version,token,until){const room=this.rooms.get(code);if(!room||room.version!==version||(room.aiJobs?.[id]?.leaseUntil??0)>=Date.now())return false;(room.aiJobs??={})[id]={...room.aiJobs?.[id],lease:token,leaseUntil:until};room.aiRevision=(room.aiRevision??0)+1;return true;}
 async writeAI(code,id,token,record){const room=this.rooms.get(code);if(room?.aiJobs?.[id]?.lease!==token)return false;const clean=structuredClone(record);delete clean.lease;delete clean.leaseUntil;room.aiJobs[id]=clean;room.aiRevision=(room.aiRevision??0)+1;return true;}
 async commitAI(room,expected,id,token,record){const old=this.rooms.get(room.code);if(old?.version!==expected||old.aiJobs?.[id]?.lease!==token||roomExpired(old))return false;const prepared=prepareRoomReplay(old,room),clean=structuredClone(record);delete clean.lease;delete clean.leaseUntil;this.rooms.set(room.code,structuredClone({...prepared.room,aiJobs:{...old.aiJobs,[id]:clean},aiRevision:(old.aiRevision??0)+1}));this.replayEvents.set(room.code,[...(this.replayEvents.get(room.code)??[]),...prepared.events]);return true;}
}
