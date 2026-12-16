import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRoomSnapshotGate } from '../../shared/room-snapshot-gate.mjs';

const view = (revision, variants = {}) => ({ code: 'DEMO11', seat: 0, revision, ...variants });

test('a slow poll cannot replace the action receipt', async () => {
  const g = createRoomSnapshotGate();
  g.enter('DEMO11', 0);
  const ticket = g.capture();
  let deliver;
  const slow = new Promise(resolve => { deliver = resolve; }).then(r => g.accept(ticket, r));
  assert.equal(g.accept(ticket, view(10)), true);
  deliver(view(9));
  assert.equal(await slow, false);
  assert.equal(g.accept(ticket, view(10)), false);
  assert.equal(g.accept(ticket, view(11)), true);
});

test('leaving closes the scope even with requests in flight', () => {
  const g = createRoomSnapshotGate();
  g.enter('DEMO11', 0);
  const t = g.capture();
  g.leave();
  assert.equal(g.isCurrent(t), false);
  assert.equal(g.accept(t, view(999)), false);
  assert.equal(g.accept(g.capture(), view(999)), false);
});

test('old work cannot restore even the same room and seat', () => {
  const g = createRoomSnapshotGate();
  g.enter('DEMO11', 0);
  const old = g.capture();
  assert.equal(g.accept(old, view(9)), true);
  g.leave();
  g.enter('DEMO11', 0);
  const next = g.capture();
  assert.notEqual(next, old);
  assert.equal(g.isCurrent(next), true);
  assert.equal(g.accept(old, view(900)), false);
  assert.equal(g.accept(next, view(9)), true);
});

test('foreign room, foreign seat, invalid revisions and empty poll summaries do not advance the watermark', () => {
  const g = createRoomSnapshotGate();
  g.enter('DEMO11', 0);
  const ticket = g.capture();
  const duds = [null, { unchanged: true, revision: 99 }, view(99, { unchanged: true }),
    view(99, { code: 'OTHER1' }), view(99, { seat: 1 }), view(-1), view(Infinity), view(2.5), view('80')];
  for (const bad of duds) assert.equal(g.accept(ticket, bad), false);
  assert.equal(g.accept(ticket, view(0)), true);
});

test('supports an explicit alternate counter field', () => {
  const g = createRoomSnapshotGate('rev');
  g.enter('DEMO11', 2);
  const ticket = g.capture();
  assert.equal(g.accept(ticket, view(99, { seat: 2 })), false);
  assert.equal(g.accept(ticket, view(2, { seat: 2, rev: 1 })), true);
  assert.equal(g.accept(ticket, view(3, { seat: 2, rev: 1 })), false);
  assert.throws(() => createRoomSnapshotGate('match'), /Unknown/);
  assert.throws(() => g.enter('', 0), /Invalid/);
  assert.throws(() => g.enter('DEMO11', -1), /Invalid/);
});
