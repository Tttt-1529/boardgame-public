import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtemp, rm } from 'node:fs/promises';
import { TILES, createGame, preview, meld, takeTurn, handPoints, suggest } from '../public/engine.mjs';
import { roomServer } from '../server.mjs';
import { verifyRoom } from '../../../../room-contract/verify.mjs';

const t = (v, c = 0, copy = 0) => c * 26 + (v - 1) * 2 + copy;
const sequence = (a, b, c = 0) => Array.from({ length: b - a + 1 }, (_, i) => t(a + i, c));
const row = (v, colors = [0, 1, 2]) => colors.map(c => t(v, c));
function shuffle(seed) {
  let x = seed >>> 0;
  return max => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return Math.floor(x / 0x100000000 * max);
  };
}

test('all 106 identities are conserved across deals and identical faces are separate pieces', () => {
  for (const seats of [2, 3, 4]) {
    const s = createGame(seats, shuffle(30), seats - 1);
    assert.equal(s.turn, seats - 1);
    assert.ok(s.racks.every(r => r.length === 14));
    assert.equal(s.pool.length, 106 - 14 * seats);
    assert.equal(new Set([...s.racks.flat(), ...s.pool]).size, 106);
  }
  assert.equal(TILES.filter(x => x.color === null).length, 2);
  assert.deepEqual(TILES.filter(x => x.color === 1 && x.value === 9).map(x => x.id), [t(9, 1), t(9, 1, 1)]);
});

test('three and four colors qualify, duplicate color and two regular faces do not', () => {
  assert.equal(meld(row(11)).points, 33);
  assert.equal(meld(row(12, [0, 1, 2, 3])).kind, 'group');
  assert.equal(meld([t(9), t(9, 0, 1), t(9, 2)]), null);
  assert.equal(meld([t(9), t(9, 1)]), null);
});
test('runs do not wrap, need same color and count a wildcard as the missing position', () => {
  assert.equal(meld(sequence(1, 13)).points, 91);
  assert.equal(meld([t(12), t(13), t(1)]), null);
  assert.equal(meld([t(7), t(8, 1), t(9)]), null);
  assert.equal(meld([t(8), t(7), t(9)]), null);
  assert.deepEqual(meld([t(7), 104, t(9)]).wilds, [{ id: 104, color: 0, value: 8 }]);
});
test('opening uses multiple independent rack sets and scores the wild’s replacement', () => {
  const a = [t(7), 104, t(9)], b = row(2);
  assert.deepEqual(preview([], [...a, ...b], false, [a, b]).points, 30);
  assert.equal(preview([], a, false, [a]).code, 'opening-points');
  assert.equal(preview([a], b, false, [[t(7), 104, t(9), ...b]]).code, 'opening-board');
});
test('opening cannot change the assigned value of a wild already on the table', () => {
  const board = [[104, t(5), t(6)]], opening = row(11);
  const proposal = [[t(5), t(6), 104], opening];
  assert.equal(preview(board, opening, false, proposal).code, 'opening-board');
  assert.equal(preview(board, opening, true, proposal).ok, true);
  assert.equal(preview(board, opening, false, [...board, opening]).ok, true);
});
test('one physical tile cannot be reused; unknown, missing and silently reshuffled tiles are rejected', () => {
  const a = row(5), b = row(10);
  assert.equal(preview([a], b, true, [a, [...b, b[0]]]).code, 'duplicate');
  assert.equal(preview([a], b, true, [[...a, 900]]).code, 'ownership');
  assert.equal(preview([a], b, true, [b]).code, 'loss');
  assert.equal(preview([a], b, true, [a]).code, 'empty');
});
test('splitting an existing run and reusing a table wild still requires a hand contribution', () => {
  const old = [t(3), t(4), 104, t(6), t(7), t(8)], fit = [t(5), t(10, 1), t(12, 1)];
  const proposal = [[t(3), t(4), t(5)], [t(6), t(7), t(8)], [t(10, 1), 104, t(12, 1)]];
  assert.equal(preview([old], fit, true, proposal).ok, true);
  assert.equal(preview([old], fit, false, proposal).code, 'opening-board');
});
test('out-of-turn and illegal actions are rejected without touching authoritative state', () => {
  const s = createGame(2, shuffle(17)), old = structuredClone(s);
  assert.equal(takeTurn(s, 1, { kind: 'draw' }).code, 'turn');
  assert.equal(takeTurn(s, 0, { kind: 'play', rows: [] }).code, 'shape');
  assert.deepEqual(s, old);
  const q = takeTurn(s, 0, { kind: 'draw' }).state;
  assert.equal(q.turn, 1);
  assert.equal(q.racks[0].length, 15);
  assert.equal(q.pool.length, s.pool.length - 1);
});
test('rack out, joker liability and blocked table differential all balance', () => {
  const s = { ...createGame(2, shuffle(1)), board: [], racks: [row(11), [104, t(2)]], opened: [true, false] };
  const a = takeTurn(s, 0, { kind: 'play', rows: [row(11)] }).state;
  assert.deepEqual(a.result, { winner: 0, tied: [0], points: [0, 32], delta: [32, -32], reason: 'empty' });
  assert.equal(handPoints([104, 105]), 60);
  const blocked = { ...s, racks: [[t(3)], [t(5), t(4)]], pool: [], pass: 0 };
  const first = takeTurn(blocked, 0, { kind: 'draw' }).state;
  assert.equal(first.phase, 'playing');
  const final = takeTurn(first, 1, { kind: 'draw' }).state;
  assert.deepEqual(final.result.delta, [6, -6]);
  const tie = { ...first, racks: [[t(4)], [t(4, 2)]] };
  assert.deepEqual(takeTurn(tie, 1, { kind: 'draw' }).state.result.tied, [0, 1]);
});
test('binary-free helper suggests only legal rows while simulated 2/3/4-seat games reach a score', () => {
  let total = 0;
  for (const cap of [2, 3, 4]) for (const seed of [13, 22, 23, 24, 31, 74]) {
    let s = createGame(cap, shuffle(seed));
    for (let n = 0; s.phase === 'playing' && n < 230; n++) {
      const i = s.turn, rows = suggest(s.board, s.racks[i], s.opened[i]);
      const step = takeTurn(s, i, rows ? { kind: 'play', rows } : { kind: 'draw' });
      assert.ok(step.ok, JSON.stringify(step));
      s = step.state; total++;
      const all = [...s.board.flat(), ...s.pool, ...s.racks.flat()];
      assert.equal(all.length, 106);
      assert.equal(new Set(all).size, 106);
    }
    assert.equal(s.phase, 'finished');
    assert.equal(s.result.delta.reduce((a, b) => a + b, 0), 0);
  }
  assert.ok(total > 100);
});

for (const capacity of [2, 3, 4]) {
  test(capacity + ' real HTTP seats: stale action, restart and re-open', async tctx => {
    const where = await mkdtemp(join(tmpdir(), 'number-runs-rule-'));
    let server;
    async function start() {
      server = roomServer({ stateDir: where, chooseInt: shuffle(23) });
      server.listen(0, '127.0.0.1'); await once(server, 'listening');
      return 'http://127.0.0.1:' + server.address().port;
    }
    async function stop() { if (server?.listening) await new Promise(r => server.close(r)); }
    tctx.after(async () => { await stop(); await rm(where, { recursive: true, force: true }); });
    const result = await verifyRoom({
      origin: await start(), route: '/api/number-runs/rooms', capacity,
      finished: v => v.game.phase === 'finished',
      select: views => {
        const seat = views[0].game.turn, v = views[seat];
        const rows = suggest(v.game.board, v.game.rack, v.players[seat].opened);
        assert.ok(views.every(x => x.game.rack !== undefined && !Object.hasOwn(x.game, 'pool') && !Object.hasOwn(x.game, 'racks')));
        return { seat, action: rows ? { kind: 'play', rows } : { kind: 'draw' } };
      },
      restart: async () => { await stop(); return start(); }
    });
    tctx.diagnostic(JSON.stringify(result));
  });
}
