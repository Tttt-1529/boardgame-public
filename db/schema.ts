// Intentionally empty by default.
// Add Drizzle tables here when the site actually needs a database.
// See examples/d1/db/schema.ts for an opt-in example.
import { sqliteTable, text, integer, primaryKey } from 'drizzle-orm/sqlite-core';
export const rooms=sqliteTable('rooms',{
  code:text('code').primaryKey(),
  version:integer('version').notNull(),
  payload:text('payload').notNull(),
  updatedAt:integer('updated_at').notNull(),
});
export const roomReplayEvents=sqliteTable('room_replay_events',{
  code:text('code').notNull(),
  seq:integer('seq').notNull(),
  payload:text('payload').notNull(),
},table=>[primaryKey({columns:[table.code,table.seq]})]);
