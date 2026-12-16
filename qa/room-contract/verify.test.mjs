import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { verifyRoom } from './verify.mjs';

// A disposable counter, not a game implementation. Each seat increments twice.
async function fixture(t, profile = 'rooms', fault) {
  const split = profile === 'split';
  const version = split ? 'rev' : 'revision';
  const route = '/trial';
  const code = 'LOCAL1';
  const room = route + '/' + code;
  let state = { keys: [], capacity: 0, revision: 0, match: 0, count: 0, votes: [] };
  let server;

  function view(seat) {
    return {
      code, seat, capacity: state.capacity, match: state.match, [version]: state.revision,
      game: state.match ? {
        count: state.count, turn: state.count % state.capacity, over: state.count === state.capacity * 2
      } : null
    };
  }

  async function serve(req, res) {
    const data = [];
    for await (const chunk of req) data.push(chunk);
    const body = data.length ? JSON.parse(Buffer.concat(data)) : {};
    const reply = (status, payload) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(payload));
    };
    const at = endpoint => req.url === endpoint && req.method === 'POST';
    if (at(route + (split ? '/create' : '')) || at((split ? route : room) + '/join')) {
      const seat = state.keys.length;
      if (!seat) state.capacity = body.capacity;
      if (seat && (body.code !== code || seat >= state.capacity)) return reply(400, {});
      const token = randomBytes(24).toString('hex');
      state.keys.push(token);
      state.revision++;
      return reply(seat ? 200 : 201, { code, seat, token });
    }

    const seat = state.keys.findIndex(key => req.headers.authorization === 'Bearer ' + key);
    if (seat < 0) return reply(401, {});
    if (req.method === 'GET' && req.url === room + (split ? '/state' : '')) {
      const result = view(seat);
      if (fault === 'wrong-seat') result.seat = 0;
      if (fault === 'lag' && seat === 1) result[version]--;
      if (fault === 'leak') result.extra = { note: state.keys.at(-1) };
      return reply(200, result);
    }

    if (body[version] !== state.revision) {
      if (fault === 'ghost-move') state.count++;
      return reply(fault === 'accept-replay' ? 200 : 409, {});
    }
    if (at(room + '/start') && seat === 0 && !state.match) {
      if (!split && state.votes.length !== state.capacity - 1) return reply(409, {});
      state.votes = [];
      state.match++;
    } else if (!state.match && !split && at(room + '/ready') && seat && body.ready) {
      state.votes.push(seat);
    } else if (at(room + (split ? '/action' : '/act')) && body.action?.add === 1 &&
               seat === state.count % state.capacity && (split || body.match === state.match)) {
      state.count++;
    } else if (at(room + (split ? '/ready' : '/again')) && body.ready &&
               view(seat).game?.over && (split || body.match === state.match)) {
      state.votes.push(seat);
      if (fault === 'early-rematch' || new Set(state.votes).size === state.capacity) {
        state.match++;
        state.count = 0;
      }
    } else return reply(400, {});
    state.revision++;
    return reply(200, view(seat));
  }

  async function start() {
    server = createServer(serve);
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    return 'http://127.0.0.1:' + server.address().port;
  }

  const close = () => new Promise(resolve => server.close(resolve));
  t.after(close);
  return {
    origin: await start(), route, profile, capacity: 3,
    async restart() {
      await close();
      state = JSON.parse(JSON.stringify(state));
      if (fault === 'restore') state.count--;
      return start();
    },
    finished: view => view.game.over,
    select: views => ({ seat: views[0].game.turn, action: { add: 1 } })
  };
}

for (const profile of ['rooms', 'split']) {
  test(profile + ': every seat, replay, restart on a fresh listener and rematch', async t => {
    const report = await verifyRoom(await fixture(t, profile));
    assert.deepEqual(report, {
      seats: 3, moves: 6, bySeat: [2, 2, 2], replayRejected: true, restored: true, rematch: true
    });
  });
}

test('no restart adapter means no restart claim', async t => {
  const options = await fixture(t);
  const report = await verifyRoom({ ...options, restart: undefined });
  assert.equal(report.restored, false);
});

for (const [fault, expected] of [
  ['accept-replay', /Expected HTTP 409/],
  ['ghost-move', /Stale action changed/],
  ['wrong-seat', /Unexpected seat view/],
  ['lag', /Seat versions diverged/],
  ['leak', /^Error: Seat credential reflected in response$/],
  ['restore', /Seat view changed across restart/],
  ['early-rematch', /Unexpected room transition/]
]) {
  test('reject ' + fault, async t => {
    const options = await fixture(t, 'rooms', fault);
    await assert.rejects(verifyRoom(options), expected);
  });
}

test('an unfinished match is not a pass', async t => {
  const options = await fixture(t);
  await assert.rejects(verifyRoom({ ...options, maxMoves: 4 }), /Move budget exhausted/);
});

test('a restart at the end is not a mid-match checkpoint', async t => {
  const options = await fixture(t);
  await assert.rejects(verifyRoom({ ...options, restartAfter: 6 }), /mid-match/);
});

test('reject a non-local URL before any network request, including after restart', async t => {
  const options = await fixture(t);
  const external = 'http://example.invalid:4000';
  await assert.rejects(verifyRoom({ ...options, origin: external }), /loopback/);
  await assert.rejects(verifyRoom({ ...options, route: '//other' }), /route/);
  await assert.rejects(verifyRoom({ ...options, restart: async () => external }), /loopback/);
});
