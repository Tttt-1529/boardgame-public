import {DatabaseSync, backup} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {D1RoomStore} from '../server/storage.mjs';
import {D1TableRoomStore} from '../server/table-rooms.mjs';

// Keep the existing bound SQL/replay commit protocol; only replace its host.
export class SQLiteBinding {
  constructor(filename) {
    if (filename !== ':memory:') mkdirSync(dirname(filename), {recursive:true});
    this.database = new DatabaseSync(filename);
    this.database.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
      PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY, version INTEGER NOT NULL,
        payload TEXT NOT NULL, updated_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS room_replay_events(code TEXT NOT NULL, seq INTEGER NOT NULL,
        payload TEXT NOT NULL, PRIMARY KEY(code,seq));`);
  }
  prepare(sql) {
    const statement = this.database.prepare(sql);
    const make = args => ({
      bind:(...values) => make(values),
      run:async () => ({meta:{changes:Number(statement.run(...args).changes)}}),
      first:async () => statement.get(...args) ?? null,
      all:async () => ({results:statement.all(...args)}),
      execute:() => ({meta:{changes:Number(statement.run(...args).changes)}}),
    });
    return make([]);
  }
  async batch(statements) {
    this.database.exec('BEGIN IMMEDIATE');
    try {
      const results = statements.map(statement => statement.execute());
      this.database.exec('COMMIT');
      return results;
    } catch (error) {
      this.database.exec('ROLLBACK');
      throw error;
    }
  }
  async backup(filename) { return backup(this.database, filename); }
  close() { this.database.close(); }
}

export class PrivateRoomStore extends D1RoomStore {
  constructor(binding, {leaseMs=65000}={}) { super(binding); this.leaseMs=leaseMs; }
  async save(room, expected) {
    return super.save(this.retain(room), expected);
  }
  async commitAI(room, expected, id, token, record) {
    return super.commitAI(this.retain(room), expected, id, token, record);
  }
  retain(room) {
    // A private host may be powered off for days: completed replays are saved
    // locally, rather than expiring while nobody can open the server.
    return room.game?.phase === 'finished'
      ? {...room,replay:{...room.replay,savedAt:room.replay?.savedAt ?? Date.now()}}
      : room;
  }
  async claimAI(code,id,version,token,until) {
    return super.claimAI(code,id,version,token,Math.max(until,Date.now()+this.leaseMs));
  }
  activeCodes() {
    return this.db.database.prepare(`SELECT code FROM rooms
      WHERE json_extract(payload,'$.game.phase') IS NOT NULL
      AND json_extract(payload,'$.game.phase') != 'finished'
      AND json_extract(payload,'$.kind') IS NULL
      AND json_extract(payload,'$.closed') IS NULL LIMIT 200`).all().map(row=>row.code);
  }
  activeTimedHoldemCodes() {
    return this.db.database.prepare(`SELECT code FROM rooms WHERE json_extract(payload,'$.kind')='holdem'
      AND (json_extract(payload,'$.game.actionClock.deadline') IS NOT NULL OR json_extract(payload,'$.game.nextHandAt') IS NOT NULL)
      AND json_extract(payload,'$.closed') IS NULL LIMIT 200`).all().map(row=>row.code);
  }
}

export class PrivateTableStore extends D1TableRoomStore {
  activeTimedCodes(){return this.db.database.prepare(`SELECT code FROM rooms WHERE json_extract(payload,'$.kind')='exploding-kittens' AND json_extract(payload,'$.game.phase')='playing' AND json_extract(payload,'$.game.rules.cinematic')=1 AND json_extract(payload,'$.closed') IS NULL LIMIT 200`).all().map(r=>r.code);}
  async create(room) { return super.create({...room,expiresAt:Number.MAX_SAFE_INTEGER}); }
  async save(room, expected) { return super.save({...room,expiresAt:Number.MAX_SAFE_INTEGER},expected); }
}
