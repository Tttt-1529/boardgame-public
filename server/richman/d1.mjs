import {assertRichmanSnapshot,richmanCode} from './handler.mjs';

// Exact RM namespace plus version compare-and-swap; unrelated games are never written.
const namespace="length(code)=10 AND substr(code,1,2)='RM' AND substr(code,3) NOT GLOB '*[^0-9A-F]*'";
const validCode=code=>{if(!richmanCode(code))throw new Error('Invalid richman code');};
export function createRichmanD1Store(db){
 return {
  async count(){
   return (await db.prepare(`SELECT COUNT(*) AS n FROM rooms WHERE ${namespace}`).first()).n;
  },
  async read(code){
   validCode(code);
   const row=await db.prepare('SELECT version,payload FROM rooms WHERE code=?').bind(code).first();
   if(!row)return null;
   if(typeof row.payload!=='string'||row.payload.length>=2_000_000)throw Error('Invalid richman payload');
   const state=JSON.parse(row.payload);
   assertRichmanSnapshot(state,code);
   if(row.version!==state.version)throw Error('Invalid richman version');
   return state;
  },
  async create(state){
   validCode(state.code);assertRichmanSnapshot(state,state.code);
   const result=await db.prepare('INSERT INTO rooms (code,version,payload,updated_at) VALUES (?,?,?,?) ON CONFLICT(code) DO NOTHING')
    .bind(state.code,state.version,JSON.stringify(state),Date.now()).run();
   return result.meta.changes===1;
  },
  async save(state,version){
   validCode(state.code);assertRichmanSnapshot(state,state.code);
   if(!Number.isSafeInteger(version)||state.version!==version+1)throw Error('Nonsequential richman write');
   const result=await db.prepare('UPDATE rooms SET version=?,payload=?,updated_at=? WHERE code=? AND version=?')
    .bind(state.version,JSON.stringify(state),Date.now(),state.code,version).run();
   return result.meta.changes===1;
  }
 };
}
